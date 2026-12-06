// Display names for generated things. The English name stays in state (and in saves); these
// helpers compose a localised one at render time from the parts the name was built from.
// A locale opts in by defining the composition entries below; without them the English name shows.
import { hasTranslation, t } from '../core/i18n.js';
import { affixDef } from './affixes.js';
import { RARE_A, RARE_B } from './loot.js';

const MAGIC_ITEM = 'item-name|magic';     // ({ prefix, base, suffix }) => name
const RARE_ITEM = 'item-name|rare';       // ({ a, b }) => name
const RARE_MONSTER = 'monster-name|rare'; // ({ a, b }) => name

/** A name-part word, translated under its own context so it cannot collide with ordinary strings. */
const part = (context, word) => {
  const key = `${context}|${word}`;
  return hasTranslation(key) ? t(key) : word;
};

function magicItemName(item) {
  if (!hasTranslation(MAGIC_ITEM) || !Array.isArray(item.affixes)) return item.name;
  const nameOf = type => {
    const affix = item.affixes.find(a => a.type === type);
    const def = affix && affixDef(affix.key);
    return def ? t(def.name) : '';
  };
  return t(MAGIC_ITEM, { prefix: nameOf('prefix'), base: t(item.base), suffix: nameOf('suffix') });
}

function rareItemName(item) {
  const words = item.name.split(' ');
  const known = words.length === 2 && RARE_A.includes(words[0]) && RARE_B.includes(words[1]);
  if (!known || !hasTranslation(RARE_ITEM)) return item.name;
  return t(RARE_ITEM, { a: part('item-name', words[0]), b: part('item-name', words[1]) });
}

/**
 * An item's name in the current locale. `item.name` is never changed: uniques and plain bases
 * translate whole, magic names are rebuilt from the affixes, rare names from their two words.
 */
export function itemDisplayName(item) {
  if (!item || typeof item.name !== 'string') return '';
  if (item.unique || item.rarity === 'unique' || item.rarity === 'normal') return t(item.name);
  if (item.rarity === 'magic') return magicItemName(item);
  return rareItemName(item);
}

/** A monster's name in the current locale: rare names are rebuilt from `e.nameParts`. */
export function enemyDisplayName(e) {
  if (!e || typeof e.name !== 'string') return '';
  const parts = e.nameParts;
  if (!Array.isArray(parts) || parts.length !== 2 || !hasTranslation(RARE_MONSTER)) return t(e.name);
  return t(RARE_MONSTER, { a: part('monster-name', parts[0]), b: part('monster-name', parts[1]) });
}
