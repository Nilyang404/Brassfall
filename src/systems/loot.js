// Pure item generation. Base data lives in data/items/, affix rolling in ./affixes.js, item
// maths (weapon bundle, defences, sheet sources) in ./itemStats.js and save validation in
// ./itemSanitize.js; this module re-exports what the rest of the game imports.
//
// Item shape: { uid, slot, base (base name), name, rarity, ilvl, implicit: { stat: value },
//   affixes: [{ key, val, type, tier, locked? }], unique?, league?, corrupted?, styx? }
import { pick, weighted } from '../core/util.js';
import { LEAGUE_UNIQUES, UNIQUES } from '../data/uniques.js';
import { BASES, EQUIP_SLOTS, ITEM_SLOTS, SLOT_WEIGHTS, baseByName } from '../data/items/bases.js';
import { AFFIXES, affixDef, bestTier, rollAffixSet } from './affixes.js';
import { itemMods, weaponStats } from './itemStats.js';
import { uniqueDef } from './uniqueLookup.js';

export { AFFIXES, BASES, EQUIP_SLOTS, ITEM_SLOTS, LEAGUE_UNIQUES, UNIQUES, itemMods, uniqueDef, weaponStats };

export const RARITIES = ['normal', 'magic', 'rare', 'unique'];
export const INV_SIZE = 30;
export const MAX_ILVL = 100;

/** The two word lists a rare item's name is drawn from (see names.js for localised display). */
export const RARE_A = ['Grim', 'Bronze', 'Hollow', 'Storm', 'Cinder', 'Iron', 'Dread', 'Gilded', 'Ash', 'Ember', 'Styx', 'Wrath'];
export const RARE_B = ['Spindle', 'Maw', 'Coil', 'Ward', 'Thorn', 'Oath', 'Clasp', 'Shell', 'Gyre', 'Brand', 'Fang', 'Whorl'];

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
export const newUid = rng => `i${Date.now().toString(36)}${(uidCounter++).toString(36)}${Math.floor(rng() * 1e6).toString(36)}`;
export const clampLevel = ilvl => (Number.isFinite(ilvl) ? Math.min(MAX_ILVL, Math.max(1, Math.floor(ilvl))) : 1);

/** A base's implicit; a Styx-dipped implicit is half again as strong. */
export function implicitFor(base, styx = null) {
  const mult = styx === 'implicit' ? 1.5 : 1;
  return Object.fromEntries(Object.keys(base.imp).map(k => [k, Math.round(base.imp[k] * mult * 10) / 10]));
}

const RECENT_BASE = 15; // bases dropping within this many levels of the item level are favoured

/** Pick a base of a slot that can drop at this item level (recent bases three times as likely). */
export function rollBase(slot, ilvl, rng = Math.random) {
  const open = (BASES[slot] || []).filter(b => b.drop <= ilvl);
  const list = open.length ? open : (BASES[slot] || []).slice(0, 1);
  return weighted(list.map(b => ({ b, w: b.drop >= ilvl - RECENT_BASE ? 3 : 1 })), rng).b;
}

export const rollSlot = (rng = Math.random) => weighted(ITEM_SLOTS.map(s => ({ s, w: SLOT_WEIGHTS[s] })), rng).s;

export function uniqueItem(def, level, rng = Math.random) {
  const base = baseByName(def.base);
  const item = {
    uid: newUid(rng), slot: def.slot, base: base.name, name: def.name, rarity: 'unique', ilvl: level,
    implicit: implicitFor(base), affixes: [], unique: def.id,
  };
  return def.league ? { ...item, league: def.league } : item;
}

/** Create a new item. opts: { rarity, slot, base (name), rarityBonus, rng } */
export function rollItem(ilvl, opts = {}) {
  const rng = opts.rng || Math.random;
  const level = clampLevel(ilvl);
  let rarity = opts.rarity || rollRarity(opts.rarityBonus, rng);
  const forced = opts.base && baseByName(opts.base);
  const slot = forced ? forced.slot : opts.slot || rollSlot(rng);

  if (rarity === 'unique') {
    const candidates = UNIQUES.filter(u => u.slot === slot && (!forced || u.base === forced.name));
    if (candidates.length) return uniqueItem(pick(candidates, rng), level, rng);
    rarity = 'rare';
  }

  const base = forced || rollBase(slot, level, rng);
  const target = { slot, base: base.name };
  const affixes = rollAffixSet(target, level, rarity, rng);
  const name = rarity === 'magic' ? magicName(base.name, affixes) : rarity === 'rare' ? rareName(rng) : base.name;
  return { uid: newUid(rng), slot, base: base.name, name, rarity, ilvl: level, implicit: implicitFor(base), affixes };
}

/** A league-exclusive unique for the given league id, or null for an unknown league. */
export function rollLeagueUnique(leagueId, ilvl, rng = Math.random) {
  const def = LEAGUE_UNIQUES.find(u => u.league === leagueId);
  return def ? uniqueItem(def, clampLevel(ilvl), rng) : null;
}

/** Rough power score used to hint at upgrades: base tier, plus each affix by how close it is to a perfect roll. */
export function itemScore(item) {
  if (!item) return 0;
  const base = baseByName(item.base);
  const baseScore = base ? base.drop * 0.3 : 0;
  if (uniqueDef(item)) return 40 + item.ilvl * 0.5;
  let score = item.ilvl * 0.5 + baseScore;
  for (const a of item.affixes) {
    const def = affixDef(a.key);
    if (def && !def.meta) score += 2 + 10 * Math.min(1, Math.abs(a.val) / Math.max(1e-9, bestTier(def).hi));
  }
  return score;
}

export { sanitizeItem, validItem } from './itemSanitize.js';
