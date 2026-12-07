// Executor registry: a skill's `type` names one of these. Every executor is
// (g, caster, skill, aim) → void, where aim = { x, y, ang }. See docs/SKILLS.md → Executors.
import { PROJECTILE } from './projectile.js';
import { MELEE } from './melee.js';
import { AREA } from './area.js';
import { CHANNEL } from './channel.js';
import { BUFFS } from './buffs.js';
import { ALLIES } from './allies.js';
import { RANGED } from './ranged.js';
import { SPELLS } from './spells.js';
import { MELEE_CHANNEL, MELEE_MORE } from './meleeExtra.js';
import { summon } from '../minions.js';

export const EXECUTE = Object.freeze({ ...PROJECTILE, ...MELEE, ...AREA, ...CHANNEL, ...BUFFS, ...ALLIES, ...RANGED, ...SPELLS, ...MELEE_MORE, summon });
export const EXECUTOR_TYPES = Object.keys(EXECUTE);
/** Executors that run as the per-tick body of a channelled skill. */
export const CHANNEL_TYPES = [...Object.keys(CHANNEL), ...MELEE_CHANNEL];
export { CYCLONE_R } from './channel.js';
export { fireShafts } from './projectile.js';
