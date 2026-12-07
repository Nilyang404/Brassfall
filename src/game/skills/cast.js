// The player using skills: slot input, the tap buffer, cost, cast time, cooldowns, channelling,
// seals and the Detonate key. Everything after "the skill is paid for" lives in use.js.
import { slotDown, input } from '../../core/input.js';
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { DETONATE_KEY, SKILLS, SLOT_KEYS } from '../../data/skills/index.js';
import { emit } from '../events.js';
import { recompute } from '../state.js';
import { cursorAim, playerCaster, weaponOf } from './casters.js';
import { EXECUTE } from './executors/index.js';
import { schedule } from './hits.js';
import { payWithAegis } from './flags.js';
import { detonateMines, heldTotemRefused } from './placed.js';
import { startPose, updatePose } from './pose.js';
import { channelTriggers, ensureTriggers } from './triggers.js';
import { REPEAT_GAP, useSkill } from './use.js';

/** Movement multiplier while channelling, unless the skill sets `channelMove`. */
export const CHANNEL_MOVE = 0.85;

const BUFFER_TIME = 0.22;
/** Attack times in the data are written for a weapon with this many attacks per second. */
export const REFERENCE_ATTACK_SPEED = 1.3;
const SEAL_GAP = 0.16;

const castOf = (p, id) => p.loadout && p.loadout.casts[id];

/** Seconds one use of a skill takes before speed: weapon speed for attacks, throw / place speed for forms. */
export function useTime(p, def, cast, sheet) {
  let time = def.castTime;
  const w = def.kind === 'attack' ? weaponOf(p) : null;
  if (w && w.attackSpeed) time *= REFERENCE_ATTACK_SPEED / w.attackSpeed;
  const fam = cast && cast.form && sheet[cast.form];
  if (fam) time /= cast.form === 'totem' ? fam.placeSpeed || 1 : fam.throwSpeed || 1;
  return time / sheet.speed;
}

function spend(g, cost, sheet) {
  const p = g.player, blood = sheet.bloodCost;
  if (blood) {
    if (p.life > cost + 1) { p.life -= cost; return true; }
  } else if (payWithAegis(g, cost)) return true;
  else if (p.mana >= cost) { p.mana -= cost; return true; }
  if (p.noManaT <= 0) { p.noManaT = 0.6; sfx('deny'); g.toasts.push(blood ? t('Not enough life') : t('Not enough mana')); }
  return false;
}

export const costOf = (p, id) => Math.round(SKILLS[id].cost * p.skillSheets[id].costMult);

/** Break the seals a skill gathered: each repeats it at the seal multiplier. */
function breakSeals(g, id, def, aim, cast) {
  const p = g.player, n = Math.floor((p.seals && p.seals[id]) || 0), gr = cast.grants;
  p.seals = { ...p.seals, [id]: 0 };
  for (let i = 1; i <= n; i++) {
    schedule(g, SEAL_GAP * i, () => { if (!p.dead) useSkill(g, playerCaster(g, id, { mult: gr.sealMult || 0.5 }), def, aim, cast); });
  }
}

function tryCast(g, id) {
  const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id], cast = castOf(p, id);
  if (!spend(g, costOf(p, id), sheet)) return;
  const time = useTime(p, def, cast, sheet), repeats = cast && !cast.form ? sheet.repeat : 0;
  p.lockT = time + (cast && cast.grants.repeatLock ? Math.max(time * cast.grants.repeatLock, REPEAT_GAP) * repeats : 0);
  if (def.cd) p.cds[id] = def.cd / sheet.cdr;
  startPose(p, def, cast && cast.form, p.lockT);
  const aim = cursorAim(g);
  useSkill(g, playerCaster(g, id), def, aim, cast);
  if (cast && cast.grants.seals) breakSeals(g, id, def, aim, cast);
  emit(g, 'cast', { skillId: id, triggered: false, source: 'player', form: (cast && cast.form) || null }); // form: 'totem'|'mine'|'trap' → the rig plays the placing clip
}

function channel(g, id, dt) {
  const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id];
  if (p.dash) return false;
  p.tickT -= dt;
  if (def.type === 'spin') p.spin += dt * 24;
  if (p.tickT > 0) return true;
  if (!spend(g, Math.max(1, costOf(p, id)), sheet)) return false;
  p.tickT = def.castTime / sheet.speed;
  startPose(p, def, null, p.tickT);
  EXECUTE[def.type](g, playerCaster(g, id), def, cursorAim(g));
  channelTriggers(g, id);
  return true;
}

function denyTriggered(g) {
  const p = g.player;
  if (p.noManaT > 0) return;
  p.noManaT = 0.6;
  sfx('deny');
  g.toasts.push(t('This skill is triggered — it cannot be used by hand'));
}

/** Seals gather while a sealed skill is not on cooldown. */
function gatherSeals(p, dt) {
  for (const id of SLOT_KEYS.map(k => p.slots[k])) {
    const cast = id && castOf(p, id), gr = cast && cast.grants;
    if (!gr || !gr.seals) continue;
    const now = (p.seals && p.seals[id]) || 0;
    if (now < gr.seals) p.seals = { ...p.seals, [id]: Math.min(gr.seals, now + dt / (gr.sealTime || 1)) };
  }
}

function tickPlayer(p, dt, time) {
  p.lockT -= dt; p.noManaT -= dt;
  updatePose(p, dt, time);
  if (p.buffer && p.lockT <= 0 && !p.dash && (p.buffer.t -= dt) <= 0) p.buffer = null; // see bufferPresses
  for (const id of Object.keys(p.cds)) if (p.cds[id] > 0) p.cds[id] -= dt;
  if (p.buffs.length) {
    const before = p.buffs.length;
    for (const b of p.buffs) b.t -= dt;
    p.buffs = p.buffs.filter(b => b.t > 0);
    if (p.buffs.length !== before) recompute(p);
  }
  gatherSeals(p, dt);
}

/**
 * The input buffer: a slot pressed this frame is remembered for BUFFER_TIME. The time only runs
 * out while the player is free to act, so a key pressed during another use's recovery still
 * casts when that recovery ends. A buffered slot outranks every slot that is only held.
 */
function bufferPresses(p) {
  for (const slot of SLOT_KEYS) if (input.pressed.has(slot)) p.buffer = { slot, t: BUFFER_TIME };
}

/** A held totem skill at its limit does not churn totems (see heldTotemRefused). */
const totemHeldBack = (g, id, def, cast, buffered) =>
  !buffered && cast && cast.form === 'totem' && heldTotemRefused(g, playerCaster(g, id), def, cursorAim(g));

/** One slot this frame. Returns true while it is being channelled. */
function useSlot(g, slot, channeling, dt) {
  const p = g.player;
  const buffered = !!p.buffer && p.buffer.slot === slot;
  if (!slotDown(slot) && !buffered) return false;
  const id = p.slots[slot], def = id && SKILLS[id], cast = id && castOf(p, id);
  if (!def || !p.skillSheets[id]) { if (buffered) p.buffer = null; return false; }
  if (cast && !cast.manual) {
    if (input.pressed.has(slot)) denyTriggered(g);
    if (buffered) p.buffer = null;
    return false;
  }
  if (buffered && (p.cds[id] || 0) > Math.max(0, p.lockT) + p.buffer.t) p.buffer = null; // it would not come off cooldown in time
  if (p.buffer && !buffered) return false; // another slot was pressed: it goes first (this interrupts a channel)
  if (def.channel && !(cast && cast.form)) {
    if (p.lockT > 0) return false; // a channel resumes once the use that interrupted it has finished
    const on = channel(g, id, dt);
    if (on) p.channelMove = def.channelMove ?? CHANNEL_MOVE;
    return on;
  }
  if (p.lockT > 0 || channeling || (p.cds[id] || 0) > 0 || p.dash) return false;
  if (totemHeldBack(g, id, def, cast, buffered)) return false;
  tryCast(g, id);
  if (buffered) p.buffer = null;
  return false;
}

export function updateCasting(g, dt) {
  const p = g.player;
  ensureTriggers(g);
  tickPlayer(p, dt, g.time);
  bufferPresses(p);
  let channeling = false;
  for (const slot of SLOT_KEYS) channeling = useSlot(g, slot, channeling, dt) || channeling;
  p.channel = channeling;
  if (input.pressed.has(DETONATE_KEY)) detonateMines(g);
}
