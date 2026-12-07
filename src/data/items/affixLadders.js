// Shared item-level gate ladders for affix families. The reference ladders run over item levels
// 1–86; ours run over 1–40 (campaign 1–30, endgame threads 31–40), so every gate is the
// reference gate × 40/86, rounded. Gates are listed worst tier first.

export const P = 'prefix';
export const S = 'suffix';

export const L11 = [1, 2, 5, 8, 11, 14, 17, 20, 25, 30, 34];   // maximum life: 13 reference tiers, top two body-only dropped
export const RES = [1, 6, 11, 17, 22, 28, 33, 39];              // single resistances
export const G9 = [1, 5, 9, 14, 19, 24, 29, 33, 38];            // flat defences, flat mana
export const G8 = [1, 6, 10, 14, 17, 21, 25, 30];               // local added damage
export const G7 = [1, 6, 11, 17, 23, 30, 37];                   // % damage, spell flat damage
export const G6 = [1, 7, 14, 21, 28, 35];
export const G5 = [1, 8, 16, 24, 32];
export const G4 = [1, 10, 20, 30];
export const G3 = [1, 14, 28];
export const LATE3 = [16, 28, 36];
export const LATE2 = [12, 30];

/**
 * One affix family. `w` maps item tags to spawn weights: the first key (in written order) that
 * the item's base carries decides the weight, 0 excludes; a family with no matching key never
 * rolls. `min`/`max` are the [lo, hi] rolls of the worst and the best tier; tiers in between
 * interpolate. extra: { grants: stats it feeds (default [key]), tag: skill-tag scope,
 * local: applies to the item itself (weapon damage, base defences), dec: decimals, tw: tier
 * weights worst→best (default: every tier 1000, the best 400 and the next 700 on long ladders) }.
 */
export const fam = (key, type, name, w, gates, min, max, extra = {}) => ({ key, type, name, w, gates, min, max, ...extra });

// Common weight sets.
export const RES_W = { weapon: 500, armourPiece: 1000, jewellery: 1000, belt: 1000, quiver: 1000, focus: 1000 };
export const CASTER_W = { twohand: 0, caster: 1000, amulet: 300 };
export const ONE_HAND = { twohand: 0, weapon: 1000 };
export const TWO_HAND = { twohand: 1000 };
