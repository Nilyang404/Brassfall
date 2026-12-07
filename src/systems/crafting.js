// Pure crafting. Every function returns new data; items passed in are never modified.
// Recipes live in ./craftRecipes.js (basic and league) and ./craftSpecial.js (essences, seals,
// the Styx dip); this module checks, applies and translates them.
import { weighted } from '../core/util.js';
import { t } from '../core/i18n.js';
import { isCurrency } from '../data/currency.js';
import { BASIC_RECIPES, LEAGUE_RECIPES } from './craftRecipes.js';
import { SPECIAL_RECIPES, UNIQUE_SAFE } from './craftSpecial.js';

const RECIPES = { ...BASIC_RECIPES, ...SPECIAL_RECIPES, ...LEAGUE_RECIPES };

/** Every currency id that works on an item. */
export const CRAFT_IDS = Object.keys(RECIPES);

/** A recipe note is an English source, or [source, params] when it names something. */
const say = note => (Array.isArray(note) ? t(note[0], note[1]) : t(note));

/** Why a currency cannot be used on an item, or null if it can. */
export function craftBlocker(item, currencyId) {
  if (!isCurrency(currencyId) || !Object.hasOwn(RECIPES, currencyId)) return t('That is not a crafting currency.');
  if (!item || typeof item !== 'object' || !Array.isArray(item.affixes)) return t('There is no item to work on.');
  if (item.corrupted) return t('This item has been dipped in the Styx and can never be changed.');
  if ((item.rarity === 'unique' || item.unique) && !UNIQUE_SAFE.includes(currencyId)) return t('Unique items resist every craft.');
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
  normal: { chance: 0.12, rolls: 1, pool: [{ id: 'castalia', w: 3 }, { id: 'lethe', w: 1 }] },
  magic: { chance: 0.3, rolls: 1, pool: [{ id: 'castalia', w: 3 }, { id: 'themis', w: 3 }, { id: 'lethe', w: 1 }] },
  rare: { chance: 0.6, rolls: 1, pool: [{ id: 'themis', w: 3 }, { id: 'knucklebone', w: 3 }, { id: 'laurel', w: 2 }, { id: 'ambrosia', w: 1 }] },
  unique: { chance: 1, rolls: 3, pool: [{ id: 'laurel', w: 3 }, { id: 'knucklebone', w: 2 }, { id: 'ambrosia', w: 2 }] },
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
