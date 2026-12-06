// Pure crafting. Every function returns new data; items passed in are never modified.
import { pick, weighted } from '../core/util.js';
import { t } from '../core/i18n.js';
import { isCurrency } from '../data/currency.js';
import {
  AFFIX_LIMITS, addRandomAffix, addableTypes, affixDef, affixPool, rollAffix, rollAffixSet, rollValue, tierDef,
} from './affixes.js';
import { magicName, rareName } from './loot.js';

const craftable = item => item.rarity === 'magic' || item.rarity === 'rare';
const unlocked = item => item.affixes.filter(a => !a.locked);
const locked = item => item.affixes.filter(a => a.locked);
const keysOf = item => item.affixes.map(a => a.key);
const NEEDS_MODS = 'Only magic or rare items can be worked this way.';

/** New item with the given affixes and rarity; the name follows the rarity. */
function rebuild(item, affixes, rarity, rng) {
  const name = rarity === 'normal' ? item.base : rarity === 'magic' ? magicName(item.base, affixes)
    : item.rarity === 'rare' ? item.name : rareName(rng);
  return { ...item, name, rarity, affixes };
}

const affixName = key => t(affixDef(key).name);
/** A recipe note is an English source, or [source, params] when it names something. */
const say = note => (Array.isArray(note) ? t(note[0], note[1]) : t(note));

const replaceAffix = (item, old, next) => item.affixes.map(a => (a === old ? next : a));

/** Modifiers the rift can swap: unlocked ones with at least one alternative of the same kind. */
const riftTargets = item => unlocked(item)
  .filter(a => affixPool(item.slot, item.ilvl, a.type, keysOf(item)).length > 0);

function addOne(item, rng, opts) {
  const affixes = addRandomAffix(item.affixes, item.slot, item.ilvl, item.rarity, rng, opts);
  return affixes ? rebuild(item, affixes, item.rarity, rng) : item;
}

// check(item) returns a failure reason or null; run(item, rng) returns { item, note }.
// Reasons and notes are English sources here; craftBlocker and applyCurrency translate them.
const RECIPES = {
  flux: {
    check: item => (item.rarity === 'normal' ? null : 'Only a normal item can be tempered.'),
    run: (item, rng) => ({ item: rebuild(item, rollAffixSet(item.slot, item.ilvl, 'magic', rng), 'magic', rng), note: 'Tempered into a magic item.' }),
  },
  gilding: {
    check: item => (item.rarity === 'magic' ? null : 'Only a magic item can be crowned.'),
    run: (item, rng) => {
      const affixes = addRandomAffix(item.affixes, item.slot, item.ilvl, 'rare', rng) || item.affixes;
      return { item: rebuild(item, affixes, 'rare', rng), note: 'Crowned as a rare item.' };
    },
  },
  catalyst: {
    check: item => (!craftable(item) ? NEEDS_MODS : unlocked(item).length || addableTypes(item.affixes, item.slot, item.ilvl, item.rarity).length
      ? null : 'Every modifier on this item is frozen.'),
    run: (item, rng) => ({
      item: rebuild(item, rollAffixSet(item.slot, item.ilvl, item.rarity, rng, { keep: locked(item) }), item.rarity, rng),
      note: 'Every modifier rerolled.',
    }),
  },
  rivet: {
    check: item => (!craftable(item) ? NEEDS_MODS
      : addableTypes(item.affixes, item.slot, item.ilvl, item.rarity).length ? null : 'This item has no open modifier slot.'),
    run: (item, rng) => ({ item: addOne(item, rng), note: 'A modifier was bestowed.' }),
  },
  solvent: {
    check: item => (!craftable(item) ? 'There is nothing to strip from this item.'
      : unlocked(item).length ? null : 'Only a frozen modifier remains.'),
    run: (item, rng) => {
      const keep = locked(item);
      return { item: rebuild(item, keep, keep.length ? 'magic' : 'normal', rng), note: keep.length ? 'Stripped to its frozen modifier.' : 'Stripped bare.' };
    },
  },
  prism: {
    check: item => (!craftable(item) ? NEEDS_MODS : unlocked(item).length ? null : 'Every modifier on this item is frozen.'),
    run: (item, rng) => {
      const affixes = item.affixes.map(a => (a.locked ? a : { ...a, val: rollValue(affixDef(a.key), a.tier, rng) }));
      return { item: rebuild(item, affixes, item.rarity, rng), note: 'Values weighed anew.' };
    },
  },
  rite: {
    check: item => (!craftable(item) ? NEEDS_MODS
      : item.affixes.length < 2 ? 'The rite needs at least two modifiers: one to give, one to keep.'
        : unlocked(item).length ? null : 'A frozen modifier cannot be sacrificed.'),
    run: (item, rng) => {
      const victim = pick(unlocked(item), rng);
      const affixes = item.affixes.filter(a => a !== victim)
        .map(a => (a.locked ? a : { ...a, val: tierDef(affixDef(a.key), a.tier).hi }));
      return { item: rebuild(item, affixes, item.rarity, rng), note: ['Sacrificed "{name}"; the rest are perfected.', { name: affixName(victim.key) }] };
    },
  },
  stasis: {
    check: item => (!craftable(item) || !item.affixes.length ? NEEDS_MODS
      : locked(item).length ? 'This item already holds a frozen modifier.' : null),
    run: (item, rng) => {
      const target = pick(item.affixes, rng);
      const affixes = replaceAffix(item, target, { ...target, locked: true });
      return { item: rebuild(item, affixes, item.rarity, rng), note: ['"{name}" is frozen in place.', { name: affixName(target.key) }] };
    },
  },
  rift: {
    check: item => (!craftable(item) ? NEEDS_MODS : riftTargets(item).length ? null : 'No modifier here can be exchanged.'),
    run: (item, rng) => {
      const target = pick(riftTargets(item), rng);
      const def = weighted(affixPool(item.slot, item.ilvl, target.type, keysOf(item)), rng);
      const affixes = replaceAffix(item, target, rollAffix(def, item.ilvl, rng));
      return { item: rebuild(item, affixes, item.rarity, rng), note: ['"{from}" became "{to}".', { from: affixName(target.key), to: t(def.name) }] };
    },
  },
  undercroft: {
    check: item => (!craftable(item) ? NEEDS_MODS
      : unlocked(item).some(a => a.tier > 1) ? null : 'Every modifier is already at its best tier.'),
    run: (item, rng) => {
      const pool = unlocked(item).filter(a => a.tier > 1);
      const worst = Math.max(...pool.map(a => a.tier));
      const target = pick(pool.filter(a => a.tier === worst), rng);
      const tier = target.tier - 1;
      const affixes = replaceAffix(item, target, { ...target, tier, val: rollValue(affixDef(target.key), tier, rng) });
      return { item: rebuild(item, affixes, item.rarity, rng), note: ['"{name}" rose to tier {tier}.', { name: affixName(target.key), tier }] };
    },
  },
  gauntlet: {
    check: item => (!craftable(item) ? NEEDS_MODS
      : addableTypes(item.affixes, item.slot, item.ilvl, item.rarity).length ? null : 'This item has no open modifier slot.'),
    run: (item, rng) => ({ item: addOne(item, rng, { best: true }), note: 'A top-tier modifier was earned.' }),
  },
  demolition: {
    check: item => (item.rarity === 'normal' ? null : 'Only a normal item can be unearthed.'),
    run: (item, rng) => ({
      item: rebuild(item, rollAffixSet(item.slot, item.ilvl, 'rare', rng, { min: 4 }), 'rare', rng),
      note: 'Unearthed as a rare item.',
    }),
  },
  contagion: {
    check: item => (!craftable(item) ? NEEDS_MODS
      : unlocked(item).some(a => a.type === 'suffix') ? null : 'This item has no suffix to overgrow.'),
    run: (item, rng) => {
      let affixes = item.affixes.filter(a => a.type === 'prefix' || a.locked);
      const kept = affixes.filter(a => a.type === 'suffix').length;
      const target = Math.max(kept + 1, 1 + Math.floor(rng() * AFFIX_LIMITS[item.rarity].suffix));
      for (let n = kept; n < target; n++) {
        const next = addRandomAffix(affixes, item.slot, item.ilvl, item.rarity, rng, { type: 'suffix' });
        if (!next) break;
        affixes = next;
      }
      return { item: rebuild(item, affixes, item.rarity, rng), note: 'The suffixes were overgrown.' };
    },
  },
};

export const CRAFT_IDS = Object.keys(RECIPES);

/** Why a currency cannot be used on an item, or null if it can. */
export function craftBlocker(item, currencyId) {
  if (!isCurrency(currencyId) || !Object.hasOwn(RECIPES, currencyId)) return t('That is not a crafting currency.');
  if (!item || typeof item !== 'object' || !Array.isArray(item.affixes)) return t('There is no item to work on.');
  if (item.rarity === 'unique' || item.unique) return t('Unique items resist every craft.');
  const reason = RECIPES[currencyId].check(item);
  return reason ? t(reason) : null;
}

/**
 * Apply a currency to an item.
 * Returns { ok, item, reason, note }: on success `item` is a new item and `note` says what
 * happened; on failure `item` is the untouched original and `reason` says why.
 */
export function applyCurrency(item, currencyId, rng = Math.random) {
  const reason = craftBlocker(item, currencyId);
  if (reason) return { ok: false, item, reason, note: null };
  const out = RECIPES[currencyId].run(item, rng);
  return { ok: true, item: out.item, reason: null, note: say(out.note) };
}

// Scrap table per rarity: chance to yield anything, then a weighted pick of what.
const SCRAP = {
  normal: { chance: 0.12, rolls: 1, pool: [{ id: 'flux', w: 3 }, { id: 'solvent', w: 1 }] },
  magic: { chance: 0.3, rolls: 1, pool: [{ id: 'flux', w: 3 }, { id: 'prism', w: 3 }, { id: 'solvent', w: 1 }] },
  rare: { chance: 0.6, rolls: 1, pool: [{ id: 'prism', w: 3 }, { id: 'catalyst', w: 3 }, { id: 'gilding', w: 2 }, { id: 'rivet', w: 1 }] },
  unique: { chance: 1, rolls: 3, pool: [{ id: 'gilding', w: 3 }, { id: 'catalyst', w: 2 }, { id: 'rivet', w: 2 }] },
};

/** Basic currency salvaged from scrapping an item, as a { currencyId: count } map (often empty). */
export function scrapYield(item, rng = Math.random) {
  const table = item && SCRAP[item.rarity];
  if (!table || rng() >= table.chance) return {};
  const out = {};
  for (let i = 0; i < table.rolls; i++) {
    const { id } = weighted(table.pool, rng);
    out[id] = (out[id] || 0) + 1;
  }
  return out;
}
