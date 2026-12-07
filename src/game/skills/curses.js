// Curses and marks: a debuff bundle laid on enemies. Built on combat's `applyDebuff`, which owns
// the rules: the same curse refreshes, `maxCurses` limits how many one enemy bears (the oldest is
// pushed out), `curseEffect` scales every number, bosses feel 60%. Damage taken, resistances and
// the slow are applied by combat (hitEnemy's taken multipliers, mitigation, monster movement).
//   debuff = { moreTaken %, slow %, res: { fire, cold, lightning, styx } (negative lowers), chill % }
// A mark (`type: 'mark'`) is a curse that only one enemy bears at a time (g.mark — see
// executors/allies.js); it counts against `maxCurses` like any other.
import { applyChill, applyDebuff } from '../combat.js';

const num = v => (Number.isFinite(v) ? v : 0);
/** Per-curse slow cap (fraction) before curse effect. */
const SLOW_CAP = 0.75;
/** Resistance a single curse may take away, per element. */
const RES_CAP = 60;
const RES_KEYS = ['fire', 'cold', 'lightning', 'styx'];

/** The curses on an enemy right now (debuffs marked as curses). */
export function cursesOn(g, e) {
  return (e.debuffs || []).filter(d => d.curse && d.t > 0);
}

/** Validated resistance changes of a debuff: known elements only, finite, capped. */
function resOf(d) {
  if (!d.res || typeof d.res !== 'object') return null;
  const out = {};
  for (const k of RES_KEYS) if (num(d.res[k])) out[k] = Math.max(-RES_CAP, Math.min(RES_CAP, d.res[k]));
  return Object.keys(out).length ? out : null;
}

/** The debuff a curse (or mark) skill lays → applyDebuff's fields. */
export function curseDebuff(skill, duration) {
  const d = skill.debuff || {}, mark = skill.type === 'mark';
  return {
    id: `${mark ? 'mark' : 'curse'}:${skill.id}`, dur: duration, curse: true,
    taken: num(d.moreTaken), slow: Math.min(SLOW_CAP, num(d.slow) / 100), res: resOf(d),
  };
}

/** Lay a curse skill's debuff on an enemy with the caster's curse effect and limit. */
export function applyCurse(g, e, skill, sheet, duration) {
  const effect = sheet.curseEffect || 1;
  applyDebuff(e, curseDebuff(skill, duration), effect, sheet.maxCurses || 1);
  const chill = num(skill.debuff && skill.debuff.chill);
  if (chill > 0) applyChill(e, Math.min(0.5, (chill / 100) * effect * (e.def.ai === 'boss' ? 0.6 : 1)), duration);
  e.awake = true;
  return cursesOn(g, e);
}
