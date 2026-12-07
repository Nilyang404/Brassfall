// Shared pieces of the melee executors (melee.js, meleeExtra.js, meleeMove.js, meleeCry.js):
// target shapes, a hit that can be reshaped before it lands, stun, taunt, per-caster combo
// counters and the comic effect records the renderer draws (render3d/vfxSkills/melee.js).
//
// Stun: monsters have no stun state of their own, so a stun holds them as a freeze does
// (`e.freeze`: no AI, no movement). Bosses are never stunned. A stun that lands together with a
// knockback starts a moment later, so the push still carries them.
import { addFx } from '../../../fx/effects.js';
import { hitEnemy } from '../../combat.js';
import { bridgeHit } from '../bridge.js';
import { curseOnHit, minionLeech } from '../flags.js';
import { angleOff, schedule, skillHit } from '../hits.js';

/** Anything this close is hit whatever the angle. */
export const CLOSE = 44;
/** A stun that follows a knockback waits this long, so the push is not cut short. */
export const STUN_AFTER_KNOCK = 0.14;
/** Knockback "force" is a starting speed; the slide covers about speed / KNOCK_DECAY units. */
export const KNOCK_DECAY = 9;
const STUN_CAP = 3;

/** Knockback force for a slide of roughly `units`. */
export const knockFor = units => units * KNOCK_DECAY;

/** True when an enemy stands in a line `len` long and `half` wide either side, starting at (x, y). */
export function inLine(x, y, ang, len, half, e) {
  const dx = e.x - x, dy = e.y - y, c = Math.cos(ang), s = Math.sin(ang);
  const along = dx * c + dy * s, across = Math.abs(-dx * s + dy * c);
  return along >= -e.r && along <= len + e.r && across <= half + e.r;
}

/** True when an enemy stands in a cone of half-angle `arc` and radius `R` around (x, y). */
export function inCone(x, y, ang, R, arc, e) {
  const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
  if (d > R + e.r) return false;
  return d < CLOSE || Math.abs(angleOff(dx, dy, ang)) < arc + e.r / Math.max(d, 1);
}

/** Live enemies matching a test, nearest to (x, y) first. */
export function enemiesWhere(g, x, y, test) {
  return g.enemies
    .filter(e => !e.dead && test(e))
    .map(e => ({ e, d: Math.hypot(e.x - x, e.y - y) }))
    .sort((a, b) => a.d - b.d)
    .map(o => o.e);
}

/**
 * One hit of a skill, like hits.js `strike`, but `shape(hit, sheet)` may return a changed hit
 * (conversion, added damage) before it lands. Returns the damage dealt.
 * o: { dx, dy, force, quiet, extra, shape }
 */
export function strikeHit(g, caster, skill, e, o = {}) {
  if (!e || e.dead || e.invuln) return 0;
  const sheet = caster.sheet, dx = o.dx || 0, dy = o.dy || 0, d = Math.hypot(dx, dy) || 1;
  const k = ((o.force || 0) * sheet.knockback) / d;
  const rolled = skillHit(g, caster, skill, e, o.extra ?? 1);
  const hit = o.shape ? o.shape(rolled, sheet) : rolled;
  const wasDead = e.dead;
  const dealt = hitEnemy(g, e, hit, { sheet, kx: dx * k, ky: dy * k, quiet: !!o.quiet, source: caster.kind, skillId: skill.id, ail: skill.ail });
  if (caster.kind === 'minion') minionLeech(g, sheet, dealt);
  if (dealt > 0) curseOnHit(g, sheet, e);
  bridgeHit(g, caster, skill, e, hit, wasDead);
  return dealt;
}

/** A hit with `share` of its physical damage turned into `type`. */
export const convertPhys = (share, type) => hit => {
  const moved = hit.phys * share;
  return { ...hit, phys: hit.phys - moved, [type]: (hit[type] || 0) + moved };
};

/** A hit with `amount` physical damage added (scaled by the sheet's physical increases and more). */
export const addPhys = (amount, mult = 1) => (hit, sheet) => {
  if (!(amount > 0)) return hit;
  const inc = Math.max(0, 1 + ((sheet.inc && sheet.inc.phys) || 0) / 100);
  const add = amount * inc * (sheet.damageMore || 1) * mult * (hit.critMult || 1);
  return { ...hit, phys: hit.phys + add, total: hit.total + add };
};

/** Stun a monster for `dur` seconds (after `delay`). Bosses shrug it off. */
export function stun(g, e, dur, delay = 0) {
  if (!e || e.dead || !(dur > 0) || (e.def && e.def.ai === 'boss')) return false;
  const apply = () => {
    if (e.dead) return;
    const t = Math.min(STUN_CAP, dur);
    e.freeze = Math.max(e.freeze || 0, t);
    if (!(e.stunFx > g.time)) addFx(g, { kind: 'meleeStun', dur: t, e, color: '#e8b04a' });
    e.stunFx = g.time + t;
  };
  if (delay > 0) schedule(g, delay, apply); else apply();
  return true;
}

/** Tell a monster to come for (x, y) for a while (monster AI reads `e.taunt`). */
export function taunt(g, e, x, y, dur, by) {
  if (!e || e.dead || (e.def && e.def.ai === 'boss')) return false;
  e.taunt = { x, y, until: g.time + dur, by };
  e.awake = true;
  addFx(g, { kind: 'meleeTaunt', dur: Math.min(dur, 1.2), e, color: '#c8282a' });
  return true;
}

/** The thing a caster's combo counters live on: the player, or the totem / minion using it. */
export function holderOf(g, caster) {
  if (caster.kind === 'player' || caster.kind === 'trigger') return g.player;
  return caster.entity || null;
}

/** Advance a per-skill counter on the holder; returns the new count (1 when there is no holder). */
export function countUse(holder, id) {
  if (!holder) return 1;
  const n = ((holder.combo && holder.combo[id]) || 0) + 1;
  holder.combo = { ...holder.combo, [id]: n };
  return n;
}

/** Number of live monsters a test holds for, at most `cap`. */
export const countWhere = (g, test, cap = Infinity) => Math.min(cap, g.enemies.filter(e => !e.dead && test(e)).length);

/** Add a melee effect record (the renderer draws kinds starting with 'melee'). */
export function meleeFx(g, kind, fields) {
  addFx(g, { kind, ...fields });
}

/** A caster whose sheet also gains a skill's own `gain` ({ physAsFire: 30 } …), without touching the original. */
export function withGain(caster, gain) {
  if (!gain) return caster;
  const sheet = { ...caster.sheet };
  for (const k of Object.keys(gain)) if (Number.isFinite(gain[k])) sheet[k] = (sheet[k] || 0) + gain[k];
  return { ...caster, sheet };
}
