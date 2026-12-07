// Support rules that act on a single hit, read from the caster's `grants` (summed over the skill's
// supports by systems/loadout.js; see data/skills/supports/behaviour.js and combat.js):
//   pointBlank     more damage up close, less far away
//   closeGrip      more damage at grappling range, and just after a movement skill
//   inspire        Inspiration stacks (gained per use in supportEvents.js)
//   thirdCut       every third hit cuts harder and stuns, the others are weaker
//   stokeRes       a burning enemy loses fire resistance to the skill
//   elementalMore  more fire, cold and lightning damage
//   physOnly       more physical damage; every other type is dropped
// hits.js calls `adjustHit` on every rolled hit and `extraTargets` after a single-target blow.
import { applyDebuff, applyFreeze } from '../combat/ailments.js';

export const POINT_BLANK = { near: 1.3, far: 0.8, range: 600 };
export const CLOSE_GRIP = { near: 60, far: 160, more: 0.25, moved: 0.15, movedFor: 2 };
export const INSPIRATION = { per: 0.05, idle: 3 };
export const THIRD_CUT = { every: 3, more: 0.8, less: 0.1, stun: 0.4 };
export const BRIAREOS_REACH = 100;
const ELEMENTS = ['fire', 'cold', 'lightning'];
const TYPES = ['phys', 'fire', 'cold', 'lightning', 'styx'];

/** Per-game state the support rules keep: Inspiration, hit counters, the last movement skill. */
export function supportState(g) {
  if (!g.supportState) g.supportState = { insp: {}, cuts: {}, surge: {}, lastMove: -99 };
  return g.supportState;
}

const lerpClamp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
const distTo = (caster, e) => Math.hypot(e.x - caster.x, e.y - caster.y);

/** Close Quarters: 1.3× at point blank, falling linearly to 0.8× at 600. */
export const pointBlankMult = d => lerpClamp(POINT_BLANK.near, POINT_BLANK.far, d / POINT_BLANK.range);

/** Embrace of Antaeus: up to 25% more within 60, nothing past 160; 15% more just after moving. */
export function closeGripMult(g, d) {
  const k = 1 + CLOSE_GRIP.more * lerpClamp(1, 0, (d - CLOSE_GRIP.near) / (CLOSE_GRIP.far - CLOSE_GRIP.near));
  const moved = g.time - supportState(g).lastMove < CLOSE_GRIP.movedFor;
  return k * (moved ? 1 + CLOSE_GRIP.moved : 1);
}

/** Inspiration stacks a skill holds right now (0 once it sat idle too long). */
export function inspirationOf(g, skillId) {
  const s = supportState(g).insp[skillId];
  return s && g.time - s.t <= INSPIRATION.idle ? s.n : 0;
}

/** Atropos' Shears: count the hit; every third is the cut. */
function thirdCutMult(g, skillId, e) {
  const st = supportState(g), n = (st.cuts[skillId] || 0) + 1;
  st.cuts = { ...st.cuts, [skillId]: n };
  if (n % THIRD_CUT.every !== 0) return 1 - THIRD_CUT.less;
  applyFreeze(e, THIRD_CUT.stun); // a stun: bosses shrug it off, as they do freezes
  return 1 + THIRD_CUT.more;
}

/** Stoke: an ignited enemy loses fire resistance for as long as it burns. */
function stoke(e, res) {
  if (!e.burn || !(e.burn.t > 0)) return;
  applyDebuff(e, { id: 'support:stoke', dur: Math.max(0.1, e.burn.t), res: { fire: -res } });
}

/** Overall multiplier of the grants that scale the whole hit. */
function hitMult(g, caster, gr, own, e) {
  let k = 1;
  if (gr.pointBlank) k *= pointBlankMult(distTo(caster, e));
  if (gr.closeGrip) k *= closeGripMult(g, distTo(caster, e));
  if (gr.inspire) k *= 1 + INSPIRATION.per * inspirationOf(g, own);
  if (gr.thirdCut) k *= thirdCutMult(g, own, e);
  return k;
}

/** Per-type multipliers of the grants that reshape the hit's damage types (null when none). */
function typeMults(gr) {
  if (!gr.elementalMore && !gr.physOnly) return null;
  const m = { phys: 1, fire: 1, cold: 1, lightning: 1, styx: 1 };
  if (gr.elementalMore) for (const t of ELEMENTS) m[t] *= 1 + gr.elementalMore;
  if (gr.physOnly) for (const t of TYPES) m[t] = t === 'phys' ? m[t] * (1 + gr.physOnly) : 0;
  return m;
}

/**
 * A rolled hit after the caster's support grants. Returns the same hit when nothing applies,
 * otherwise a new one (the rolled hit is never changed).
 */
export function adjustHit(g, caster, skill, e, hit) {
  const gr = caster && caster.grants;
  if (!gr || !e || !hit) return hit;
  if (gr.stokeRes) stoke(e, gr.stokeRes);
  const k = hitMult(g, caster, gr, caster.ownerSkill || skill.id, e), m = typeMults(gr);
  if (k === 1 && !m) return hit;
  const out = { ...hit, total: 0 };
  for (const t of TYPES) {
    out[t] = (hit[t] || 0) * k * (m ? m[t] : 1);
    out.total += out[t];
  }
  return out;
}

/** Arms of Briareos: up to `n` more live enemies near the one struck, nearest first. */
export function extraTargets(g, e, n, reach = BRIAREOS_REACH) {
  if (!(n > 0) || !e) return [];
  return g.enemies
    .filter(o => o !== e && !o.dead && !o.invuln && Math.hypot(o.x - e.x, o.y - e.y) <= reach + o.r)
    .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
    .slice(0, Math.floor(n));
}
