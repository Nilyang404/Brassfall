// Pure item generation and validation. Affix data and rolling live in ./affixes.js.
import { pick } from '../core/util.js';
import { LEAGUE_UNIQUES, UNIQUES } from '../data/uniques.js';
import {
  AFFIXES, AFFIX_LIMITS, affixDef, affixSource, bestTier, clampToTier, countType, inferTier, rollAffixSet, tierDef,
} from './affixes.js';

export { AFFIXES, LEAGUE_UNIQUES, UNIQUES };

export const EQUIP_SLOTS = ['weapon', 'helm', 'body', 'gloves', 'boots', 'ring1', 'ring2', 'amulet'];
export const ITEM_SLOTS = ['weapon', 'helm', 'body', 'gloves', 'boots', 'ring', 'amulet'];
export const RARITIES = ['normal', 'magic', 'rare', 'unique'];
export const INV_SIZE = 30;
export const MAX_ILVL = 999;

// imp: { stat: [valueAtLevel1, growthPerLevel] }
export const BASES = {
  weapon: [
    { name: 'Ash Spear', imp: { addPhys: [3, 0.2] } },
    { name: 'Storm Sceptre', imp: { addLightning: [3, 0.2] } },
    { name: 'Pyre Brand', imp: { addFire: [3, 0.2] } },
  ],
  helm: [{ name: 'Corinthian Helm', imp: { armour: [20, 0.22] } }],
  body: [{ name: 'Bronze Cuirass', imp: { armour: [36, 0.22] } }, { name: 'Linothorax', imp: { life: [18, 0.14] } }],
  gloves: [{ name: 'Bronze Gauntlets', imp: { armour: [12, 0.22] } }],
  boots: [{ name: 'Laced Sandals', imp: { moveSpeed: [6, 0] } }],
  ring: [{ name: 'Signet Ring', imp: { mana: [12, 0.08] } }, { name: 'Copper Band', imp: { life: [10, 0.1] } }],
  amulet: [{ name: 'Votive Charm', imp: { incDamage: [6, 0.03] } }],
};

const ALL_UNIQUES = [...UNIQUES, ...LEAGUE_UNIQUES];

/** The two word lists a rare item's name is drawn from (see names.js for localised display). */
export const RARE_A = ['Grim', 'Bronze', 'Hollow', 'Storm', 'Cinder', 'Iron', 'Dread', 'Gilded', 'Ash', 'Ember', 'Styx', 'Wrath'];
export const RARE_B = ['Spindle', 'Maw', 'Coil', 'Ward', 'Thorn', 'Oath', 'Clasp', 'Shell', 'Gyre', 'Brand', 'Fang', 'Whorl'];
const MAX_NAME = 48;

export const rareName = (rng = Math.random) => `${pick(RARE_A, rng)} ${pick(RARE_B, rng)}`;

/** Magic items are named after their affixes: "<Prefix> <Base> <of Suffix>". */
export function magicName(base, affixes) {
  const pre = affixes.find(a => a.type === 'prefix'), suf = affixes.find(a => a.type === 'suffix');
  const pn = pre && affixDef(pre.key), sn = suf && affixDef(suf.key);
  return `${pn ? pn.name + ' ' : ''}${base}${sn ? ' ' + sn.name : ''}`;
}

export function rollRarity(rarityBonus = 0, rng = Math.random) {
  const b = 1 + rarityBonus / 100;
  const u = rng();
  if (u < 0.012 * b) return 'unique';
  if (u < 0.142 * b) return 'rare';
  if (u < 0.142 * b + 0.38) return 'magic';
  return 'normal';
}

let uidCounter = 0;
const newUid = rng => `i${Date.now().toString(36)}${(uidCounter++).toString(36)}${Math.floor(rng() * 1e6).toString(36)}`;
const clampLevel = ilvl => (Number.isFinite(ilvl) ? Math.min(MAX_ILVL, Math.max(1, Math.floor(ilvl))) : 1);

function implicitFor(base, level) {
  const implicit = {};
  for (const k of Object.keys(base.imp)) {
    const [v, growth] = base.imp[k];
    implicit[k] = Math.round(v * (1 + growth * (level - 1)));
  }
  return implicit;
}

function uniqueItem(def, level, rng) {
  const base = pick(BASES[def.slot], rng);
  const item = {
    uid: newUid(rng), slot: def.slot, base: base.name, name: def.name, rarity: 'unique', ilvl: level,
    implicit: implicitFor(base, level), affixes: [], unique: def.id,
  };
  return def.league ? { ...item, league: def.league } : item;
}

/** Create a new item. opts: { rarity, slot, rarityBonus, rng } */
export function rollItem(ilvl, opts = {}) {
  const rng = opts.rng || Math.random;
  const level = clampLevel(ilvl);
  let rarity = opts.rarity || rollRarity(opts.rarityBonus, rng);
  let slot = opts.slot || pick(ITEM_SLOTS, rng);

  if (rarity === 'unique') {
    const candidates = UNIQUES.filter(u => !opts.slot || u.slot === opts.slot);
    if (candidates.length) return uniqueItem(pick(candidates, rng), level, rng);
    rarity = 'rare';
  }

  const base = pick(BASES[slot], rng);
  const affixes = rollAffixSet(slot, level, rarity, rng);
  const name = rarity === 'magic' ? magicName(base.name, affixes) : rarity === 'rare' ? rareName(rng) : base.name;
  return { uid: newUid(rng), slot, base: base.name, name, rarity, ilvl: level, implicit: implicitFor(base, level), affixes };
}

/** A league-exclusive unique for the given league id, or null for an unknown league. */
export function rollLeagueUnique(leagueId, ilvl, rng = Math.random) {
  const def = LEAGUE_UNIQUES.find(u => u.league === leagueId);
  return def ? uniqueItem(def, clampLevel(ilvl), rng) : null;
}

export const uniqueDef = item => (item && item.unique ? ALL_UNIQUES.find(u => u.id === item.unique) || null : null);

/** Mod sources an item contributes to the stat sheet (a unique's entry may itself be a nested source list). */
export function itemMods(item) {
  if (!item) return [];
  const u = uniqueDef(item);
  return [item.implicit, ...(u ? [u.mods] : item.affixes.map(affixSource))];
}

/** Rough power score used to hint at upgrades: each affix counts by how close it is to a perfect roll. */
export function itemScore(item) {
  if (!item) return 0;
  if (uniqueDef(item)) return 40 + item.ilvl * 0.5;
  let score = item.ilvl * 0.5;
  for (const a of item.affixes) {
    const def = affixDef(a.key);
    if (def) score += 2 + 10 * Math.min(1, a.val / bestTier(def).hi);
  }
  return score;
}

function sanitizeAffix(raw, slot, seen) {
  if (!raw || typeof raw !== 'object' || typeof raw.key !== 'string' || seen.has(raw.key)) return null;
  const def = affixDef(raw.key);
  if (!def || !def.slots.includes(slot) || !Number.isFinite(raw.val)) return null;
  const tier = tierDef(def, raw.tier) ? raw.tier : inferTier(def, raw.val);
  seen.add(def.key);
  const clean = { key: def.key, val: clampToTier(def, tier, raw.val), type: def.type, tier };
  return raw.locked === true ? { ...clean, locked: true } : clean;
}

function sanitizeAffixes(list, slot, rarity) {
  const seen = new Set();
  const all = (Array.isArray(list) ? list.slice(0, 16) : []).map(a => sanitizeAffix(a, slot, seen)).filter(Boolean);
  // items saved before prefixes existed may hold two of a kind on a magic item: keep them as a rare
  const over = t => countType(all, t) > AFFIX_LIMITS.magic[t];
  const grade = rarity === 'magic' && (over('prefix') || over('suffix')) ? 'rare' : rarity;
  const lim = AFFIX_LIMITS[grade];
  const used = { prefix: 0, suffix: 0 };
  let locked = false;
  const affixes = [];
  for (const a of all) {
    if (used[a.type] >= lim[a.type]) continue;
    used[a.type]++;
    const { locked: wasLocked, ...rest } = a;
    affixes.push(wasLocked && !locked ? a : rest);
    locked = locked || !!wasLocked;
  }
  return { affixes, rarity: affixes.length ? grade : 'normal' };
}

const UID_RE = /^[\w-]{1,48}$/;

/**
 * Rebuild an item from untrusted data (a save file). Implicits are recomputed from the base,
 * affixes are checked against their definitions and clamped to their tier. Returns a clean
 * new item, or null if the data cannot be an item.
 */
export function sanitizeItem(raw) {
  if (!raw || typeof raw !== 'object' || !ITEM_SLOTS.includes(raw.slot) || typeof raw.name !== 'string') return null;
  if (!Array.isArray(raw.affixes) || !raw.implicit || typeof raw.implicit !== 'object') return null;
  if (!RARITIES.includes(raw.rarity)) return null;
  const base = BASES[raw.slot].find(b => b.name === raw.base);
  if (!base) return null;
  const ilvl = clampLevel(raw.ilvl);
  const core = {
    uid: typeof raw.uid === 'string' && UID_RE.test(raw.uid) ? raw.uid : newUid(Math.random),
    slot: raw.slot, base: base.name, ilvl, implicit: implicitFor(base, ilvl),
  };
  if (raw.unique !== undefined || raw.rarity === 'unique') {
    const def = ALL_UNIQUES.find(u => u.id === raw.unique);
    if (!def || def.slot !== raw.slot) return null;
    const item = { ...core, name: def.name, rarity: 'unique', affixes: [], unique: def.id };
    return def.league ? { ...item, league: def.league } : item;
  }
  const { affixes, rarity } = sanitizeAffixes(raw.affixes, raw.slot, raw.rarity);
  const name = rarity === 'normal' ? base.name : rarity === 'magic' ? magicName(base.name, affixes)
    : (raw.name.trim().slice(0, MAX_NAME) || base.name);
  return { ...core, name, rarity, affixes };
}

export const validItem = it => sanitizeItem(it) !== null;
