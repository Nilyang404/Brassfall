// Affix engine: definitions built from data/items/affixes*.js and pure rolling helpers.
// Every affix is a prefix or a suffix and comes in tiers (tier 1 is the best). A tier can only
// roll once the item level reaches its gate. Which families can roll on an item is decided by
// spawn weights keyed by the tags of the item's base (first matching tag wins, 0 excludes).
//
// Functions that take a `target` accept an item (its base decides the tags), a base, or a bare
// slot name (then a family counts if it could roll on any base of that slot).
import { weighted } from '../core/util.js';
import { BASES, ITEM_SLOTS, baseByName } from '../data/items/bases.js';
import { DEFENCE_AFFIXES } from '../data/items/affixesDefence.js';
import { OFFENCE_AFFIXES } from '../data/items/affixesOffence.js';
import { META_AFFIXES, UTILITY_AFFIXES } from '../data/items/affixesUtility.js';

const P = 'prefix', S = 'suffix';

/** Per-rarity cap on prefixes and suffixes. */
export const AFFIX_LIMITS = {
  normal: { prefix: 0, suffix: 0 },
  magic: { prefix: 1, suffix: 1 },
  rare: { prefix: 3, suffix: 3 },
  unique: { prefix: 0, suffix: 0 },
};
export const AFFIX_TYPES = [P, S];

const roundTo = (v, dec = 0) => { const k = 10 ** dec; return Math.round(v * k) / k; };

/** Default tier weights: every tier 1000, the best 400 and the second best 700 on long ladders. */
function tierWeight(raw, i, n) {
  if (raw.tw) return raw.tw[i] ?? 1000;
  if (n >= 4 && i === n - 1) return 400;
  if (n >= 6 && i === n - 2) return 700;
  return 1000;
}

function buildTiers(raw) {
  const n = raw.gates.length;
  return raw.gates.map((ilvl, i) => {
    const f = n > 1 ? i / (n - 1) : 1;
    const at = j => roundTo(raw.min[j] + (raw.max[j] - raw.min[j]) * f, raw.dec || 0);
    return Object.freeze({ tier: n - i, ilvl, lo: at(0), hi: at(1), w: tierWeight(raw, i, n) });
  });
}

const weightOn = (weights, tags) => {
  for (const k of Object.keys(weights)) if (tags.includes(k)) return weights[k];
  return 0;
};

function build(raw) {
  const grants = Object.freeze([...(raw.grants || [raw.key])]);
  const weights = Object.freeze({ ...raw.w });
  const slots = ITEM_SLOTS.filter(s => BASES[s].some(b => weightOn(weights, b.tags) > 0));
  const maxW = Math.max(0, ...Object.values(weights));
  return Object.freeze({
    key: raw.key, stat: grants[0], grants, tag: raw.tag || null, type: raw.type, name: raw.name,
    local: !!raw.local, meta: raw.meta || null, weights, slots: Object.freeze(slots), w: maxW / 1000,
    dec: raw.dec || 0, tiers: Object.freeze(buildTiers(raw)),
  });
}

/** Every naturally rolling affix family. `tiers` is ordered worst (highest tier number) to best (tier 1). */
export const AFFIXES = Object.freeze([...DEFENCE_AFFIXES, ...OFFENCE_AFFIXES, ...UTILITY_AFFIXES].map(build));
/** Seals: crafted only, never rolled. */
export const META_DEFS = Object.freeze(META_AFFIXES.map(build));

const BY_KEY = new Map([...AFFIXES, ...META_DEFS].map(a => [a.key, a]));
export const affixDef = key => (typeof key === 'string' && BY_KEY.get(key)) || null;

/** Tags of a target, or null for a bare slot. */
function targetTags(target) {
  if (!target || typeof target === 'string') return null;
  if (Array.isArray(target.tags)) return target.tags;
  const base = baseByName(target.base);
  return base ? base.tags : [];
}
const targetSlot = target => (typeof target === 'string' ? target : target && target.slot);

const slotCache = new Map();
/** Spawn weight of a family on a target (0 = cannot roll there). */
export function weightFor(def, target) {
  if (def.meta) return 0;
  const tags = targetTags(target);
  if (tags) return weightOn(def.weights, tags);
  const key = `${def.key}|${target}`;
  if (!slotCache.has(key)) slotCache.set(key, Math.max(0, ...(BASES[target] || []).map(b => weightOn(def.weights, b.tags))));
  return slotCache.get(key);
}

/**
 * The modifier source a stored affix `{ key, val }` contributes to the stat sheet: a plain
 * bundle, or a scoped source for tag-limited affixes. Local and meta affixes contribute nothing
 * here (local ones are folded into the item by systems/itemStats.js). Unknown keys fall back
 * to a plain source.
 */
export function affixSource(affix) {
  const def = affixDef(affix.key);
  if (!def) return { [affix.key]: affix.val };
  if (def.local || def.meta) return {};
  const mods = Object.fromEntries(def.grants.map(s => [s, affix.val]));
  return def.tag ? { mods, tag: def.tag } : mods;
}

export const tierDef = (def, tier) => def.tiers.find(t => t.tier === tier) || null;
export const bestTier = def => def.tiers[def.tiers.length - 1];

/** Tiers an item of this level can roll, worst first. */
export const tiersForIlvl = (def, ilvl) => def.tiers.filter(t => t.ilvl <= ilvl);

/** Pick a tier for an item level, by tier weight. opts.upper keeps only the better half. */
export function rollTier(def, ilvl, rng = Math.random, opts = {}) {
  let reachable = tiersForIlvl(def, ilvl);
  if (!reachable.length) return null;
  if (opts.upper) reachable = reachable.slice(Math.floor(reachable.length / 2));
  return weighted(reachable, rng);
}

/** Roll a value inside a tier's range. */
export function rollValue(def, tier, rng = Math.random) {
  const t = tierDef(def, tier);
  if (!t) return null;
  return roundTo(t.lo + (t.hi - t.lo) * rng(), def.dec);
}

/** Roll one affix instance. opts.best forces the best tier the item level allows; opts.upper the better half. */
export function rollAffix(def, ilvl, rng = Math.random, opts = {}) {
  const reachable = tiersForIlvl(def, ilvl);
  if (!reachable.length) return null;
  const t = opts.best ? reachable[reachable.length - 1] : rollTier(def, ilvl, rng, opts);
  return { key: def.key, val: rollValue(def, t.tier, rng), type: def.type, tier: t.tier };
}

/** Affix families that may roll on a target at an item level. */
export function affixPool(target, ilvl, type, excludeKeys = []) {
  return AFFIXES.filter(a => a.type === type && a.tiers[0].ilvl <= ilvl
    && !excludeKeys.includes(a.key) && weightFor(a, target) > 0);
}

/** Weighted pick of one family from the pool, or null when it is empty. */
export function pickAffixDef(target, ilvl, type, excludeKeys = [], rng = Math.random) {
  const pool = affixPool(target, ilvl, type, excludeKeys).map(d => ({ d, w: weightFor(d, target) }));
  return pool.length ? weighted(pool, rng).d : null;
}

export const countType = (affixes, type) => affixes.filter(a => a.type === type).length;

/** Prefix/suffix caps of an item: its rarity's, plus one extra slot granted by a Styx dip. */
export function limitsFor(item) {
  const lim = AFFIX_LIMITS[item && item.rarity] || AFFIX_LIMITS.normal;
  const extra = item && (item.styx === P || item.styx === S) ? item.styx : null;
  return extra ? { ...lim, [extra]: lim[extra] + 1 } : lim;
}

/** How many more prefixes/suffixes fit on an item of the given rarity (or limits object). */
export function openSlots(affixes, rarity) {
  const lim = typeof rarity === 'string' ? (AFFIX_LIMITS[rarity] || AFFIX_LIMITS.normal) : rarity;
  return {
    prefix: Math.max(0, lim.prefix - countType(affixes, P)),
    suffix: Math.max(0, lim.suffix - countType(affixes, S)),
  };
}

/** Types that both have room and still have something left to roll. */
export function addableTypes(affixes, target, ilvl, rarity) {
  const open = openSlots(affixes, rarity);
  const keys = affixes.map(a => a.key);
  return AFFIX_TYPES.filter(t => open[t] > 0 && affixPool(target, ilvl, t, keys).length > 0);
}

/**
 * Return a new affix list with one more random affix, or null when nothing fits.
 * opts: { type: force prefix/suffix, best / upper: tier bias (see rollAffix) }
 */
export function addRandomAffix(affixes, target, ilvl, rarity, rng = Math.random, opts = {}) {
  const types = addableTypes(affixes, target, ilvl, rarity).filter(t => !opts.type || t === opts.type);
  if (!types.length) return null;
  const type = types[Math.floor(rng() * types.length)];
  const def = pickAffixDef(target, ilvl, type, affixes.map(a => a.key), rng);
  return def ? [...affixes, rollAffix(def, ilvl, rng, opts)] : null;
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
 * Stops early if the target runs out of rollable affixes.
 */
export function rollAffixSet(target, ilvl, rarity, rng = Math.random, opts = {}) {
  let out = [...(opts.keep || [])];
  const goal = Math.max(out.length, rollAffixCount(rarity, rng, opts.min || 0));
  while (out.length < goal) {
    const next = addRandomAffix(out, target, ilvl, rarity, rng);
    if (!next) break;
    out = next;
  }
  return out;
}

/** Best-fitting tier for a bare value (used when an item arrives without a valid tier). */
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
