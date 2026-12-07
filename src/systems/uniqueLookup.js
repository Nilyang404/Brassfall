// Unique definitions by id (kept apart from loot.js so item maths can use it without a cycle).
import { LEAGUE_UNIQUES, UNIQUES } from '../data/uniques.js';

export const ALL_UNIQUES = Object.freeze([...UNIQUES, ...LEAGUE_UNIQUES]);
const BY_ID = new Map(ALL_UNIQUES.map(u => [u.id, u]));

/** The unique definition with this id, or null. */
export const uniqueById = id => (typeof id === 'string' && BY_ID.get(id)) || null;

/** The unique definition an item was made from, or null for a non-unique. */
export const uniqueDef = item => (item && item.unique ? uniqueById(item.unique) : null);
