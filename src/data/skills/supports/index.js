import { table } from '../schema.js';
import { GENERIC } from './generic.js';
import { FORM } from './form.js';
import { COMBAT } from './combat.js';
import { BEHAVIOUR } from './behaviour.js';

export const SUPPORTS = table({ ...GENERIC, ...FORM, ...COMBAT, ...BEHAVIOUR });
export const SUPPORT_IDS = Object.keys(SUPPORTS);

/** Cost multiplier a support applies (its `moreCost`, wherever it sits in the source list). */
export function supportCostMult(id) {
  const s = Object.hasOwn(SUPPORTS, id) ? SUPPORTS[id] : null;
  let mult = 1;
  const walk = src => {
    if (Array.isArray(src)) { src.forEach(walk); return; }
    if (!src || typeof src !== 'object') return;
    const mods = src.mods && typeof src.mods === 'object' ? src.mods : src;
    if (typeof mods.moreCost === 'number') mult *= Math.max(0, 1 + mods.moreCost / 100);
  };
  if (s) walk(s.mods);
  return mult;
}
