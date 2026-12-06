// Affix definitions and pure rolling helpers.
// Every affix is a prefix or a suffix and comes in tiers (tier 1 is the best). A tier can
// only roll once the item level reaches its gate, and within the reachable window the
// better tiers are rarer.
import { weighted } from '../core/util.js';

const ARMOUR = ['helm', 'body', 'gloves', 'boots'];
const JEWEL = ['ring', 'amulet'];
const P = 'prefix', S = 'suffix';

// Item-level gates, worst tier first.
const G10 = [1, 2, 4, 6, 9, 12, 16, 20, 25, 30];
const G5 = [1, 5, 10, 17, 25];
const G3 = [1, 10, 22];

/** Per-rarity cap on prefixes and suffixes. */
export const AFFIX_LIMITS = {
  normal: { prefix: 0, suffix: 0 },
  magic: { prefix: 1, suffix: 1 },
  rare: { prefix: 3, suffix: 3 },
  unique: { prefix: 0, suffix: 0 },
};
export const AFFIX_TYPES = [P, S];

// min/max are the [lo, hi] rolls of the worst and best tier; tiers in between interpolate.
// A scoped affix has its own `key` but feeds another stat under a scope: `stat` names the stat
// it grants and `tag` the skill tag it is limited to (see affixSource).
const RAW = [
  { key: 'life', type: P, name: 'Sturdy', slots: [...ARMOUR, ...JEWEL], w: 10, gates: G10, min: [8, 14], max: [80, 120] },
  { key: 'mana', type: P, name: 'Charged', slots: [...JEWEL, 'helm'], w: 5, gates: G10, min: [6, 12], max: [45, 70] },
  { key: 'incLife', type: P, name: 'Vital', slots: ['body', 'amulet'], w: 3, gates: G5, min: [3, 5], max: [11, 15] },
  { key: 'armour', type: P, name: 'Plated', slots: ARMOUR, w: 7, gates: G10, min: [12, 24], max: [150, 230] },
  { key: 'incArmour', type: P, name: 'Tempered', slots: ARMOUR, w: 4, gates: G5, min: [8, 14], max: [40, 60] },
  { key: 'incDamage', type: P, name: 'Honed', slots: ['weapon', ...JEWEL], w: 7, gates: G5, min: [6, 10], max: [22, 30] },
  { key: 'incPhys', type: P, name: 'Brutal', slots: ['weapon', 'ring', 'gloves'], w: 5, gates: G5, min: [10, 16], max: [36, 50] },
  { key: 'incFire', type: P, name: 'Smouldering', slots: ['weapon', 'ring', 'amulet'], w: 5, gates: G5, min: [10, 16], max: [36, 50] },
  { key: 'incLightning', type: P, name: 'Crackling', slots: ['weapon', 'ring', 'amulet'], w: 5, gates: G5, min: [10, 16], max: [36, 50] },
  { key: 'addPhys', type: P, name: 'Jagged', slots: ['weapon', 'ring', 'gloves', 'amulet'], w: 6, gates: G10, min: [1, 3], max: [18, 26] },
  { key: 'addFire', type: P, name: 'Molten', slots: ['weapon', 'ring', 'gloves', 'amulet'], w: 5, gates: G10, min: [2, 4], max: [20, 30] },
  { key: 'addLightning', type: P, name: 'Arcing', slots: ['weapon', 'ring', 'gloves', 'amulet'], w: 5, gates: G10, min: [2, 4], max: [20, 30] },
  { key: 'physAsFire', type: P, name: 'Forgefired', slots: ['weapon'], w: 1.5, gates: [8, 16, 26], min: [6, 10], max: [16, 24] },
  { key: 'physAsLightning', type: P, name: 'Galvanic', slots: ['weapon'], w: 1.5, gates: [8, 16, 26], min: [6, 10], max: [16, 24] },
  { key: 'incProjDamage', stat: 'incDamage', tag: 'projectile', type: P, name: 'Ballistic', slots: ['weapon', 'gloves', 'ring'], w: 3, gates: G5, min: [8, 14], max: [30, 42] },
  { key: 'incAreaDamage', stat: 'incDamage', tag: 'area', type: P, name: 'Concussive', slots: ['weapon', 'amulet', 'ring'], w: 3, gates: G5, min: [8, 14], max: [30, 42] },
  { key: 'incMeleeDamage', stat: 'incDamage', tag: 'melee', type: P, name: "Pugilist's", slots: ['weapon', 'gloves', 'amulet'], w: 3, gates: G5, min: [8, 14], max: [30, 42] },
  { key: 'incConstructDamage', stat: 'incDamage', tag: 'construct', type: P, name: "Artificer's", slots: ['weapon', 'helm', 'amulet'], w: 3, gates: G5, min: [10, 16], max: [34, 46] },
  { key: 'incChannelDamage', stat: 'incDamage', tag: 'channel', type: P, name: 'Unrelenting', slots: ['weapon', 'gloves', 'ring'], w: 3, gates: G5, min: [10, 16], max: [34, 46] },
  { key: 'incChainDamage', stat: 'incDamage', tag: 'chain', type: P, name: 'Forked', slots: ['weapon', 'ring'], w: 2, gates: G5, min: [10, 16], max: [34, 46] },
  { key: 'dodge', type: P, name: 'Elusive', slots: ARMOUR, w: 3, gates: G5, min: [2, 3], max: [7, 10] },

  { key: 'allRes', type: S, name: 'of Insulation', slots: [...ARMOUR, ...JEWEL], w: 6, gates: G5, min: [4, 7], max: [14, 18] },
  { key: 'moveSpeed', type: S, name: 'of Haste', slots: ['boots'], w: 9, gates: G5, min: [6, 10], max: [22, 30] },
  { key: 'incSpeed', type: S, name: 'of Tempo', slots: ['weapon', 'gloves'], w: 6, gates: G5, min: [4, 6], max: [13, 18] },
  { key: 'critChance', type: S, name: 'of Precision', slots: ['weapon', 'amulet', 'gloves'], w: 5, gates: G5, min: [10, 18], max: [36, 50] },
  { key: 'critMulti', type: S, name: 'of Ruin', slots: ['weapon', 'amulet', 'ring'], w: 4, gates: G5, min: [8, 14], max: [30, 40] },
  { key: 'incArea', type: S, name: 'of Reach', slots: ['weapon', 'amulet'], w: 4, gates: G5, min: [6, 10], max: [20, 28] },
  { key: 'lifeRegen', type: S, name: 'of Mending', slots: [...ARMOUR, 'ring'], w: 4, gates: G10, min: [1, 2], max: [10, 16] },
  { key: 'lifeOnKill', type: S, name: 'of Salvage', slots: ['weapon', 'gloves', 'ring'], w: 4, gates: G10, min: [2, 4], max: [12, 20] },
  { key: 'manaOnKill', type: S, name: 'of Recovery', slots: ['weapon', 'ring', 'amulet'], w: 3, gates: G5, min: [1, 2], max: [6, 9] },
  { key: 'leech', type: S, name: 'of the Siphon', slots: ['weapon', 'ring', 'gloves'], w: 3, gates: G3, min: [0.3, 0.6], max: [1, 1.6], dec: 1 },
  { key: 'incHerald', type: S, name: 'of Heralding', slots: ['helm', 'amulet', 'ring'], w: 5, gates: G5, min: [10, 16], max: [32, 45] },
  { key: 'incRarity', type: S, name: 'of Fortune', slots: ['ring', 'amulet', 'helm', 'boots'], w: 4, gates: G5, min: [6, 10], max: [22, 30] },
  { key: 'incCdr', type: S, name: 'of Winding', slots: ['boots', 'helm'], w: 3, gates: G5, min: [5, 8], max: [16, 22] },
  { key: 'incManaRegen', type: S, name: 'of Circulation', slots: ['helm', 'body', 'ring', 'amulet'], w: 4, gates: G5, min: [10, 16], max: [40, 55] },
  { key: 'igniteChance', type: S, name: 'of Embers', slots: ['weapon', 'gloves'], w: 3, gates: G5, min: [6, 10], max: [18, 25] },
  { key: 'shockChance', type: S, name: 'of Sparks', slots: ['weapon', 'gloves'], w: 3, gates: G5, min: [6, 10], max: [18, 25] },
  { key: 'incProjSpeed', type: S, name: 'of Velocity', slots: ['weapon', 'gloves'], w: 3, gates: G5, min: [8, 14], max: [30, 42] },
  { key: 'pierce', type: S, name: 'of Piercing', slots: ['weapon'], w: 2, gates: [3, 18], min: [1, 1], max: [2, 2] },
  { key: 'projectiles', type: S, name: 'of Splitting', slots: ['weapon'], w: 1, gates: [4], min: [1, 1], max: [1, 1] },
  { key: 'incDuration', type: S, name: 'of Persistence', slots: ['helm', 'ring', 'amulet'], w: 3, gates: G5, min: [6, 10], max: [22, 30] },
  { key: 'incMoveCdr', stat: 'incCdr', tag: 'movement', type: S, name: 'of the Piston', slots: ['boots'], w: 3, gates: G5, min: [10, 15], max: [30, 40] },
  { key: 'lifeOnHit', type: S, name: 'of Transfusion', slots: ['weapon', 'gloves', 'ring'], w: 3, gates: G5, min: [1, 1], max: [4, 6] },
  { key: 'manaOnHit', type: S, name: 'of Induction', slots: ['weapon', 'ring', 'amulet'], w: 3, gates: G3, min: [1, 1], max: [2, 3] },
  { key: 'moreVsBurning', type: S, name: 'of the Pyre', slots: ['weapon', 'amulet'], w: 2, gates: G5, min: [4, 6], max: [12, 16] },
  { key: 'moreVsShocked', type: S, name: 'of the Surge', slots: ['weapon', 'amulet'], w: 2, gates: G5, min: [4, 6], max: [12, 16] },
  { key: 'moreVsElite', type: S, name: 'of the Hunt', slots: ['weapon', 'gloves', 'amulet'], w: 2, gates: G5, min: [4, 6], max: [12, 16] },
  { key: 'shockEffect', type: S, name: 'of Amplitude', slots: ['weapon', 'ring'], w: 2, gates: G5, min: [5, 8], max: [18, 25] },
  { key: 'incIgnite', type: S, name: 'of Cinders', slots: ['weapon', 'amulet'], w: 3, gates: G5, min: [8, 12], max: [30, 40] },
  { key: 'incKnockback', type: S, name: 'of Recoil', slots: ['weapon', 'gloves'], w: 2, gates: G5, min: [10, 15], max: [35, 50] },
];

const roundTo = (v, dec = 0) => { const k = 10 ** dec; return Math.round(v * k) / k; };

function buildTiers(raw) {
  const n = raw.gates.length;
  return raw.gates.map((ilvl, i) => {
    const f = n > 1 ? i / (n - 1) : 1;
    const at = j => roundTo(raw.min[j] + (raw.max[j] - raw.min[j]) * f, raw.dec || 0);
    return Object.freeze({ tier: n - i, ilvl, lo: at(0), hi: at(1) });
  });
}

/** Affix definitions. `tiers` is ordered worst (highest tier number) to best (tier 1). */
export const AFFIXES = Object.freeze(RAW.map(raw => Object.freeze({
  key: raw.key, stat: raw.stat || raw.key, tag: raw.tag || null, type: raw.type, name: raw.name, slots: Object.freeze([...raw.slots]),
  w: raw.w, dec: raw.dec || 0, tiers: Object.freeze(buildTiers(raw)),
})));

const BY_KEY = new Map(AFFIXES.map(a => [a.key, a]));
export const affixDef = key => BY_KEY.get(key) || null;

/**
 * The modifier source a stored affix `{ key, val }` contributes: a plain `{ stat: val }`, or a
 * scoped source for tag-limited affixes. Unknown keys fall back to a plain source.
 */
export function affixSource(affix) {
  const def = affixDef(affix.key);
  if (!def) return { [affix.key]: affix.val };
  const mods = { [def.stat]: affix.val };
  return def.tag ? { mods, tag: def.tag } : mods;
}

export const tierDef = (def, tier) => def.tiers.find(t => t.tier === tier) || null;
export const bestTier = def => def.tiers[def.tiers.length - 1];

/** Tiers an item of this level can roll, worst first. */
export const tiersForIlvl = (def, ilvl) => def.tiers.filter(t => t.ilvl <= ilvl);

const TIER_WINDOW = 4; // outdated tiers stop rolling once four better ones are unlocked

/** Pick a tier for an item level: the best reachable tier is the rarest. */
export function rollTier(def, ilvl, rng = Math.random) {
  const reachable = tiersForIlvl(def, ilvl).slice(-TIER_WINDOW);
  if (!reachable.length) return null;
  const n = reachable.length;
  return weighted(reachable.map((t, i) => ({ t, w: 2 ** (n - 1 - i) })), rng).t;
}

/** Roll a value inside a tier's range. */
export function rollValue(def, tier, rng = Math.random) {
  const t = tierDef(def, tier);
  if (!t) return null;
  return roundTo(t.lo + (t.hi - t.lo) * rng(), def.dec);
}

/** Roll one affix instance. opts.best forces the best tier the item level allows. */
export function rollAffix(def, ilvl, rng = Math.random, opts = {}) {
  const reachable = tiersForIlvl(def, ilvl);
  if (!reachable.length) return null;
  const t = opts.best ? reachable[reachable.length - 1] : rollTier(def, ilvl, rng);
  return { key: def.key, val: rollValue(def, t.tier, rng), type: def.type, tier: t.tier };
}

/** Affix definitions that may roll on a slot at an item level. */
export function affixPool(slot, ilvl, type, excludeKeys = []) {
  return AFFIXES.filter(a => a.type === type && a.slots.includes(slot)
    && a.tiers[0].ilvl <= ilvl && !excludeKeys.includes(a.key));
}

export const countType = (affixes, type) => affixes.filter(a => a.type === type).length;

/** How many more prefixes/suffixes fit on an item of the given rarity. */
export function openSlots(affixes, rarity) {
  const lim = AFFIX_LIMITS[rarity] || AFFIX_LIMITS.normal;
  return {
    prefix: Math.max(0, lim.prefix - countType(affixes, P)),
    suffix: Math.max(0, lim.suffix - countType(affixes, S)),
  };
}

/** Types that both have room and still have something left to roll. */
export function addableTypes(affixes, slot, ilvl, rarity) {
  const open = openSlots(affixes, rarity);
  const keys = affixes.map(a => a.key);
  return AFFIX_TYPES.filter(t => open[t] > 0 && affixPool(slot, ilvl, t, keys).length > 0);
}

/**
 * Return a new affix list with one more random affix, or null when nothing fits.
 * opts: { type: force prefix/suffix, best: force the best reachable tier }
 */
export function addRandomAffix(affixes, slot, ilvl, rarity, rng = Math.random, opts = {}) {
  const types = addableTypes(affixes, slot, ilvl, rarity).filter(t => !opts.type || t === opts.type);
  if (!types.length) return null;
  const type = types[Math.floor(rng() * types.length)];
  const def = weighted(affixPool(slot, ilvl, type, affixes.map(a => a.key)), rng);
  return [...affixes, rollAffix(def, ilvl, rng, opts)];
}

const RARE_COUNTS = [{ n: 3, w: 40 }, { n: 4, w: 35 }, { n: 5, w: 18 }, { n: 6, w: 7 }];

/** How many affixes a freshly rolled item of this rarity gets. */
export function rollAffixCount(rarity, rng = Math.random, min = 0) {
  if (rarity === 'magic') return Math.max(min, 1 + Math.floor(rng() * 2));
  if (rarity === 'rare') return Math.max(min, weighted(RARE_COUNTS, rng).n);
  return 0;
}

/**
 * Roll a full affix set. opts: { keep: affixes carried over untouched, min: minimum total }.
 * Stops early if the slot runs out of rollable affixes.
 */
export function rollAffixSet(slot, ilvl, rarity, rng = Math.random, opts = {}) {
  let out = [...(opts.keep || [])];
  const target = Math.max(out.length, rollAffixCount(rarity, rng, opts.min || 0));
  while (out.length < target) {
    const next = addRandomAffix(out, slot, ilvl, rarity, rng);
    if (!next) break;
    out = next;
  }
  return out;
}

/** Best-fitting tier for a bare value (used when migrating items saved without tiers). */
export function inferTier(def, val) {
  const hit = def.tiers.filter(t => val >= t.lo && val <= t.hi).pop();
  if (hit) return hit.tier;
  let best = def.tiers[0], gap = Infinity;
  for (const t of def.tiers) {
    const d = Math.abs(val - (t.lo + t.hi) / 2);
    if (d < gap) { gap = d; best = t; }
  }
  return best.tier;
}

export const clampToTier = (def, tier, val) => {
  const t = tierDef(def, tier);
  return roundTo(Math.min(t.hi, Math.max(t.lo, val)), def.dec);
};
