// Unique item definitions, gathered from data/items/uniques*.js. `mods` is any source shape
// understood by systems/stats.js: a plain bundle, a scoped source, or an array mixing both.
// Every unique names the base it is made from; the base gives its implicit, defences and,
// for weapons, its damage, speed and critical chance.
import { GEAR_UNIQUES } from './items/uniquesGear.js';
import { LEAGUE_UNIQUE_DEFS, TRINKET_UNIQUES } from './items/uniquesTrinkets.js';

const freeze = u => Object.freeze({ ...u, ...(u.local ? { local: Object.freeze({ ...u.local }) } : {}) });

/** Uniques that drop anywhere. */
export const UNIQUES = Object.freeze([...GEAR_UNIQUES, ...TRINKET_UNIQUES].map(freeze));

/** League-exclusive uniques: never in the normal pool, only granted by rollLeagueUnique. */
export const LEAGUE_UNIQUES = Object.freeze(LEAGUE_UNIQUE_DEFS.map(freeze));
