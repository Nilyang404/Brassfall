// Triggered skills. The loadout (systems/loadout.js buildLoadout) lists every live trigger by
// event; this module listens to combat events and fires them.
//   crit     an attack's critical strike casts the linked spell        (cd per linked spell)
//   kill     a kill with the host casts the linked skill where the enemy fell
//   channel  while the host is channelled, the linked spell every `interval` seconds
//   hurt     the skill casts itself once enough damage was taken (threshold grows with level)
//   death    the skill casts itself, free, when the player dies
// Triggered casts cost nothing and use the target skill's own supports. Three caps keep them sane:
//   - each trigger support's internal cooldown (`trigger.icd`, seconds, per host → target link);
//   - MAX_TRIGGERS_PER_SEC triggered casts per second across every trigger (a sliding window);
//   - MAX_TRIGGERS_PER_FRAME per frame.
// A triggered cast never triggers anything (hits from it carry source 'trigger', which the
// listeners ignore), and it plays no hero animation: the cast event says `source: 'trigger'`.
import { SKILLS } from '../../data/skills/index.js';
import { addFx } from '../../fx/effects.js';
import { emit, on } from '../events.js';
import { watchEvents } from './bridge.js';
import { aimAt, makeCaster } from './casters.js';
import { nearestAwake } from './hits.js';
import { useSkill } from './use.js';
import { watchSupports } from './supportEvents.js';

/** At most this many triggered casts per frame: 150 enemies dying at once must not stall it. */
export const MAX_TRIGGERS_PER_FRAME = 6;
/** At most this many triggered casts in any one second, across every trigger support. */
export const MAX_TRIGGERS_PER_SEC = 8;
/** Internal cooldown of a trigger whose support names none. */
export const DEFAULT_ICD = 0.25;
const TRIGGER_AIM_RANGE = 600;
/** Comic tells drawn by render3d/vfxSkills/supports.js: an ink burst on a crit, a jagged outline when hurt. */
const PROC_FX = {
  crit: { kind: 'supInkFlash', dur: 0.32, r: 46, color: '#ffe169' },
  hurt: { kind: 'supJagged', dur: 0.4, r: 44, color: '#e0473a' },
  kill: { kind: 'supInkFlash', dur: 0.28, r: 34, color: '#3fd0c0' },
};

const triggersFor = (g, on) => (g.player.loadout ? g.player.loadout.triggers[on] : []);

/** Subscribe the trigger listeners to this game's events, once. */
export function ensureTriggers(g) {
  if (g.skillEvents) return;
  g.skillEvents = true;
  g.trig = { cd: {}, acc: {}, budget: MAX_TRIGGERS_PER_FRAME, recent: [], wasDead: false };
  watchEvents(g);
  watchSupports(g);
  on(g, 'crit', (gg, ev) => onHostEvent(gg, 'crit', ev));
  on(g, 'kill', (gg, ev) => onHostEvent(gg, 'kill', ev));
  on(g, 'hurt', (gg, ev) => onHurt(gg, ev));
}

/** Internal cooldown of a trigger (its support's `icd`; `cd` is the older name). */
export const icdOf = trig => (Number.isFinite(trig.icd) ? trig.icd : Number.isFinite(trig.cd) ? trig.cd : DEFAULT_ICD);

/**
 * Take one slot of the shared triggered-cast budget: the frame budget and the per-second window.
 * Returns false (taking nothing) when either is spent. Also used by totems casting linked spells.
 */
export function takeTriggerSlot(g) {
  const tr = g.trig;
  if (!tr || tr.budget <= 0) return false;
  tr.recent = (tr.recent || []).filter(t => g.time - t < 1);
  if (tr.recent.length >= MAX_TRIGGERS_PER_SEC) return false;
  tr.recent = [...tr.recent, g.time];
  tr.budget--;
  return true;
}

/** Cast a triggered skill now (if its cooldown, the shared caps and the player allow). */
export function fireTrigger(g, trig, at) {
  const p = g.player, tr = g.trig, skill = SKILLS[trig.target];
  if (!skill || !p.skillSheets[trig.target]) return false;
  if ((tr.cd[trig.key] || 0) > g.time) return false;
  if (p.dead && trig.on !== 'death') return false;
  if (!takeTriggerSlot(g)) return false;
  tr.cd[trig.key] = g.time + icdOf(trig);
  const cap = trig.levelCap ? Math.max(1, Math.round((p.level + p.skillSheets[trig.target].skillLevel) * trig.levelCap)) : undefined;
  const caster = makeCaster(g, 'trigger', trig.target, { x: p.x, y: p.y, level: cap });
  const target = at || nearestAwake(g, p.x, p.y, TRIGGER_AIM_RANGE);
  const aim = target ? aimAt(caster, target.x, target.y) : { x: p.x + Math.cos(p.ang) * 100, y: p.y + Math.sin(p.ang) * 100, ang: p.ang };
  caster.ang = aim.ang;
  useSkill(g, caster, skill, aim, p.loadout.casts[trig.target]);
  procFx(g, trig, target || p);
  emit(g, 'cast', { skillId: trig.target, triggered: true, source: 'trigger', by: trig.support, form: (p.loadout.casts[trig.target] || {}).form || null });
  return true;
}

/** The tell of a trigger firing: at the struck enemy for crits and kills, around the player when hurt. */
function procFx(g, trig, at) {
  const spec = PROC_FX[trig.on];
  if (!spec) return;
  const p = g.player, pos = trig.on === 'hurt' ? p : at;
  addFx(g, { ...spec, x: pos.x, y: pos.y, seed: Math.random() * 1000 });
}

function onHostEvent(g, kind, ev) {
  if (!ev || ev.source === 'trigger' || ev.source === 'herald') return; // depth 1: a triggered skill triggers nothing
  for (const trig of triggersFor(g, kind)) {
    if (trig.host !== ev.skillId) continue;
    if (kind === 'crit' && SKILLS[trig.host].kind !== 'attack') continue;
    const t = ev.target;
    fireTrigger(g, trig, t ? { x: t.x, y: t.y } : null);
  }
}

/** Damage-taken threshold of a hurt trigger at a character level. */
export const hurtThreshold = (trig, level) => (trig.threshold || 30) + (trig.thresholdPerLevel || 0) * (level - 1);

function onHurt(g, ev) {
  const amount = ev && Number.isFinite(ev.amount) ? ev.amount : 0;
  if (amount <= 0) return;
  const tr = g.trig, level = g.player.level;
  for (const trig of triggersFor(g, 'hurt')) {
    tr.acc[trig.key] = (tr.acc[trig.key] || 0) + amount;
    if (tr.acc[trig.key] < hurtThreshold(trig, level)) continue;
    if (fireTrigger(g, trig, null)) tr.acc[trig.key] = 0;
  }
}

/** While channelling `hostId`, fire its channel links on their interval. */
export function channelTriggers(g, hostId) {
  for (const trig of triggersFor(g, 'channel')) {
    if (trig.host !== hostId) continue;
    const at = { x: g.mouseW.x, y: g.mouseW.y };
    if ((g.trig.cd[trig.key] || 0) <= g.time) fireTrigger(g, { ...trig, icd: Math.max(trig.interval || 0.35, icdOf(trig)) }, at);
  }
}

/** Per-frame: refill the budget and notice the player's death. */
export function tickTriggers(g) {
  const tr = g.trig, p = g.player;
  tr.budget = MAX_TRIGGERS_PER_FRAME;
  if (p.dead && !tr.wasDead) for (const trig of triggersFor(g, 'death')) fireTrigger(g, trig, null);
  tr.wasDead = !!p.dead;
}
