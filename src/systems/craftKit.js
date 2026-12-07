// Shared helpers for crafting recipes. Every helper returns new data; nothing is mutated.
import { t } from '../core/i18n.js';
import { addRandomAffix, affixDef, limitsFor } from './affixes.js';
import { magicName, rareName } from './loot.js';

export const NEEDS_MODS = 'Only magic or rare items can be worked this way.';
export const NO_OPEN_SLOT = 'This item has no open modifier slot.';
export const ALL_FROZEN = 'Every modifier on this item is frozen.';

export const craftable = item => item.rarity === 'magic' || item.rarity === 'rare';
export const isMeta = a => !!(affixDef(a.key) || {}).meta;
export const keysOf = item => item.affixes.map(a => a.key);

/** The affix type a seal on this item protects, or null. */
export function sealedType(item) {
  const seal = item.affixes.find(isMeta);
  return seal ? affixDef(seal.key).meta : null;
}

/** Affixes no reroll, strip or swap may touch: the frozen one and every affix of a sealed type. */
export function protectedAffixes(item) {
  const sealed = sealedType(item);
  return item.affixes.filter(a => a.locked || (!isMeta(a) && a.type === sealed));
}

/** Ordinary affixes a craft may change. */
export const changeable = item => {
  const keep = new Set(protectedAffixes(item));
  return item.affixes.filter(a => !keep.has(a) && !isMeta(a));
};

const fitsMagic = affixes => affixes.filter(a => a.type === 'prefix').length <= 1 && affixes.filter(a => a.type === 'suffix').length <= 1;

/** Rarity an item keeps after being stripped down to `kept`. */
export const strippedRarity = (item, kept) => (!kept.length ? 'normal' : fitsMagic(kept) ? 'magic' : item.rarity);

/** New item with the given affixes and rarity; the name follows the rarity. */
export function rebuild(item, affixes, rarity, rng) {
  const name = rarity === 'normal' ? item.base : rarity === 'magic' ? magicName(item.base, affixes)
    : item.rarity === 'rare' ? item.name : rareName(rng);
  return { ...item, name, rarity, affixes };
}

export const affixName = key => t(affixDef(key).name);

export const replaceAffix = (item, old, next) => item.affixes.map(a => (a === old ? next : a));

/** One more random affix within the item's caps (the item comes back unchanged if none fits). */
export function addOne(item, rng, opts) {
  const affixes = addRandomAffix(item.affixes, item, item.ilvl, limitsFor(item), rng, opts);
  return affixes ? rebuild(item, affixes, item.rarity, rng) : item;
}
