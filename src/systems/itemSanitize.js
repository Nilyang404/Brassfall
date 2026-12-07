// Strict validation of items read from untrusted data (save files). Every field is checked
// against the data: an unknown base, unique or affix, an affix the base could never roll, a
// duplicate, or more affixes than the item may hold all reject the whole item. Values are
// clamped into their tier, implicits are recomputed from the base, and names are rebuilt.
import { baseByName, ITEM_SLOTS } from '../data/items/bases.js';
import { affixDef, clampToTier, countType, inferTier, limitsFor, tierDef, weightFor } from './affixes.js';
import { clampLevel, implicitFor, magicName, newUid, rareName, RARITIES } from './loot.js';
import { uniqueById } from './uniqueLookup.js';

const UID_RE = /^[\w-]{1,48}$/;
const MAX_NAME = 48;
const MAX_AFFIXES = 8;
const STYX_OUTCOMES = ['implicit', 'prefix', 'suffix'];

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

/** One stored affix, cleaned; null when it cannot belong on this base and rarity. */
function sanitizeAffix(raw, base, rarity) {
  if (!isObj(raw) || typeof raw.key !== 'string' || !Number.isFinite(raw.val)) return null;
  const def = affixDef(raw.key);
  if (!def) return null;
  if (def.meta ? rarity !== 'rare' : weightFor(def, base) <= 0) return null;
  const tier = Number.isInteger(raw.tier) && tierDef(def, raw.tier) ? raw.tier : inferTier(def, raw.val);
  const clean = { key: def.key, val: clampToTier(def, tier, raw.val), type: def.type, tier };
  return raw.locked === true ? { ...clean, locked: true } : clean;
}

/** The cleaned affix list, or null if any entry is bad or the item would exceed its caps. */
function sanitizeAffixes(list, base, rarity, styx) {
  if (!Array.isArray(list) || list.length > MAX_AFFIXES) return null;
  const affixes = list.map(a => sanitizeAffix(a, base, rarity));
  if (affixes.some(a => a === null)) return null;
  const keys = new Set(affixes.map(a => a.key));
  if (keys.size !== affixes.length) return null;
  const lim = limitsFor({ rarity, styx });
  if (countType(affixes, 'prefix') > lim.prefix || countType(affixes, 'suffix') > lim.suffix) return null;
  if (affixes.filter(a => affixDef(a.key).meta).length > 1 || affixes.filter(a => a.locked).length > 1) return null;
  return affixes;
}

/** Corruption fields: { corrupted, styx } when present and valid, {} otherwise. */
function corruption(raw) {
  if (raw.corrupted !== true) return {};
  return STYX_OUTCOMES.includes(raw.styx) ? { corrupted: true, styx: raw.styx } : { corrupted: true };
}

function uniqueFromRaw(raw, core, base) {
  const def = uniqueById(raw.unique);
  if (!def || def.slot !== raw.slot || def.base !== base.name) return null;
  if (Array.isArray(raw.affixes) && raw.affixes.length) return null;
  const item = { ...core, name: def.name, rarity: 'unique', affixes: [], unique: def.id };
  return def.league ? { ...item, league: def.league } : item;
}

function nameFor(raw, base, rarity, affixes) {
  if (rarity === 'normal') return base.name;
  if (rarity === 'magic') return magicName(base.name, affixes);
  const given = typeof raw.name === 'string' ? raw.name.trim().slice(0, MAX_NAME) : '';
  return given || rareName();
}

/**
 * Rebuild an item from untrusted data. Returns a clean new item, or null if the data cannot be
 * a valid item.
 */
export function sanitizeItem(raw) {
  if (!isObj(raw) || !ITEM_SLOTS.includes(raw.slot) || !RARITIES.includes(raw.rarity)) return null;
  const base = baseByName(raw.base);
  if (!base || base.slot !== raw.slot) return null;
  const ilvl = clampLevel(raw.ilvl);
  const extra = corruption(raw);
  const core = {
    uid: typeof raw.uid === 'string' && UID_RE.test(raw.uid) ? raw.uid : newUid(Math.random),
    slot: raw.slot, base: base.name, ilvl, implicit: implicitFor(base, extra.styx), ...extra,
  };
  if (raw.unique !== undefined || raw.rarity === 'unique') {
    if (extra.styx === 'prefix' || extra.styx === 'suffix') return null;
    return uniqueFromRaw(raw, core, base);
  }
  const affixes = sanitizeAffixes(raw.affixes, { slot: base.slot, base: base.name }, raw.rarity, extra.styx);
  if (!affixes) return null;
  if (raw.rarity === 'normal' && affixes.length) return null;
  if (raw.rarity !== 'normal' && !affixes.length && !extra.corrupted) return null;
  return { ...core, name: nameFor(raw, base, raw.rarity, affixes), rarity: raw.rarity, affixes };
}

export const validItem = it => sanitizeItem(it) !== null;
