// The Allies area's reactions to combat events, and its per-frame upkeep (called from
// updateMinions, once per frame):
//   hit   the player's last victim becomes the hounds' prey (g.prey)
//   kill  Dithyramb stretches and grants Fury; a marked enemy's death resets the mark's cooldown and
//         heals; Herald of Boreas and Herald of the Ferryman (skills/heralds.js)
//   tick  the mark wears off; reserved auras pulse a faint ring on the ground
import { AURAS, SKILLS } from '../../data/skills/index.js';
import { addFx } from '../../fx/effects.js';
import { on } from '../events.js';
import { gainCharge } from '../combat.js';
import { endMark } from './executors/allies.js';
import { heraldsOnKill } from './heralds.js';

const SELF = { player: true, trigger: true };
const AURA_PULSE = 2.4;   // seconds between an aura's ground rings

/** Subscribe this game's ally listeners, once. */
export function ensureAllyEvents(g) {
  if (g.allyEvents) return;
  g.allyEvents = true;
  on(g, 'hit', (gg, ev) => { if (ev && SELF[ev.source] && ev.target && !ev.target.dead) gg.prey = ev.target; });
  on(g, 'kill', (gg, ev) => onKill(gg, ev || {}));
}

function onKill(g, ev) {
  const p = g.player;
  if (p.dead) return;
  frenzyOnKill(g, p);
  markOnKill(g, p, ev.target);
  heraldsOnKill(g, ev);
}

/** A warcry with `onKill` (Dithyramb): each kill extends it and grants Fury, at most once per `furyEvery`. */
function frenzyOnKill(g, p) {
  for (const b of p.buffs) {
    const ok = SKILLS[b.id] && SKILLS[b.id].onKill;
    if (!ok) continue;
    p.buffs = p.buffs.map(o => (o === b ? { ...o, t: o.t + (ok.extend || 0) } : o));
    const last = (p.furyFrom && p.furyFrom[b.id]) ?? -Infinity;
    if (ok.fury && g.time - last >= (ok.furyEvery || 0)) {
      p.furyFrom = { ...p.furyFrom, [b.id]: g.time };
      gainCharge(g, 'fury', ok.fury);
    }
  }
}

/** The marked enemy died: the cooldown resets and the player recovers life. */
function markOnKill(g, p, target) {
  const m = g.mark;
  if (!m || !target || m.e !== target) return;
  const rule = (SKILLS[m.skill] && SKILLS[m.skill].onDeath) || {};
  g.mark = null;
  if (rule.reset) p.cds = { ...p.cds, [m.skill]: 0 };
  if (rule.heal > 0) p.life = Math.min(p.sheet.maxLife, p.life + p.sheet.maxLife * rule.heal / 100);
  addFx(g, { kind: 'allyMark', dur: 0.45, x: target.x, y: target.y, snap: true, seed: Math.random() * 6 });
}

function tickMark(g) {
  const m = g.mark;
  if (m && (m.e.dead || g.time >= m.until)) endMark(g);
}

/** Each reserved aura draws a faint ring at its radius every few seconds (no constant glow). */
function auraPulses(g) {
  const p = g.player, now = g.time;
  if (p.dead || !p.reserved || !p.reserved.length) return;
  g.auraPulse = g.auraPulse || {};
  p.reserved.forEach((id, i) => {
    const a = Object.hasOwn(AURAS, id) && AURAS[id];
    if (!a) return;
    const next = g.auraPulse[id] ?? now + i * 0.6;
    if (now < next) { g.auraPulse[id] = next; return; }
    g.auraPulse[id] = now + AURA_PULSE;
    addFx(g, { kind: 'allyAura', dur: 1.1, x: p.x, y: p.y, r: a.radius || 520, color: a.color, aura: id });
  });
}

export function tickAllyWorld(g) {
  ensureAllyEvents(g);
  tickMark(g);
  auraPulses(g);
}
