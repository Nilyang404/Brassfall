// Loot filter: pure rules deciding which dropped items are picked up automatically.
// Filtered items are not destroyed — they stay on the ground, dimmed, and can still be
// taken by hand. Items can be hidden by slot, by weapon class / offhand kind, and by the
// defence family of armour pieces.
import { ITEM_SLOTS, RARITIES, itemScore } from './loot.js';
import { FAMILY_IDS, FILTER_CLASSES, baseByName } from '../data/items/bases.js';
import { WEAPON_FAMILY } from '../data/items/weapons.js';
import { t } from '../core/i18n.js';

export const FILTER_RARITIES = ['normal', 'magic', 'rare', 'unique'];
export { FAMILY_IDS, FILTER_CLASSES };
export const DEFAULT_FILTER = Object.freeze({
  minRarity: 'normal', hideSlots: Object.freeze([]), hideClasses: Object.freeze([]), hideFamilies: Object.freeze([]), upgradesOnly: false,
});

const rank = rarity => RARITIES.indexOf(rarity);
const listOf = (raw, allowed) => (Array.isArray(raw) ? allowed.filter(s => raw.includes(s)) : []);

/** Coerce anything (e.g. data read from a save) into a valid filter. */
export function sanitizeFilter(raw) {
  const f = raw && typeof raw === 'object' ? raw : {};
  return {
    minRarity: FILTER_RARITIES.includes(f.minRarity) ? f.minRarity : DEFAULT_FILTER.minRarity,
    hideSlots: listOf(f.hideSlots, ITEM_SLOTS),
    hideClasses: listOf(f.hideClasses, FILTER_CLASSES),
    hideFamilies: listOf(f.hideFamilies, FAMILY_IDS),
    upgradesOnly: f.upgradesOnly === true,
  };
}

/** Score of the equipped item this one would replace (the weaker ring for rings). */
function wornScore(item, equip) {
  if (item.slot !== 'ring') return itemScore(equip[item.slot]);
  return Math.min(itemScore(equip.ring1), itemScore(equip.ring2));
}

/** The weapon class (two-handed variants count as their family) or offhand kind of an item, or null. */
export function itemClass(item) {
  const b = baseByName(item.base);
  if (!b || !b.cls) return null;
  return WEAPON_FAMILY[b.cls] || b.cls;
}

const itemFamily = item => {
  const b = baseByName(item.base);
  return b && b.fam ? b.fam : null;
};

/**
 * Why an item is filtered out, or null if it passes.
 * Uniques always pass: they are rare enough that hiding one is never what the player wants.
 */
export function filterReason(item, filter, equip = {}) {
  if (!item || item.rarity === 'unique') return null;
  const f = { ...DEFAULT_FILTER, ...filter };
  if (rank(item.rarity) < rank(f.minRarity)) return `below ${f.minRarity}`;
  if (f.hideSlots.includes(item.slot)) return `${item.slot} hidden`;
  const cls = itemClass(item);
  if (cls && f.hideClasses.includes(cls)) return `${cls} hidden`;
  const fam = itemFamily(item);
  if (fam && f.hideFamilies.includes(fam)) return `${fam} hidden`;
  if (f.upgradesOnly && itemScore(item) <= wornScore(item, equip)) return 'not an upgrade';
  return null;
}

export const passesFilter = (item, filter, equip) => filterReason(item, filter, equip) === null;

export const isDefaultFilter = f => f.minRarity === 'normal' && f.hideSlots.length === 0 && !f.upgradesOnly
  && !(f.hideClasses || []).length && !(f.hideFamilies || []).length;

/** One-line summary for the panel. */
export function describeFilter(f) {
  if (isDefaultFilter(f)) return t('Picking up everything.');
  const parts = [];
  if (f.minRarity !== 'normal') parts.push(t('{rarity} or better', { rarity: t(f.minRarity) }));
  const hidden = [...f.hideSlots.map(id => t(id)), ...(f.hideClasses || []).map(id => t(`class|${id}`))];
  if (hidden.length) parts.push(t('no {slots}', { slots: hidden.join(t(', ')) }));
  if ((f.hideFamilies || []).length) parts.push(t('no {families} armour', { families: f.hideFamilies.map(id => t(`family|${id}`)).join(t(', ')) }));
  if (f.upgradesOnly) parts.push(t('likely upgrades only'));
  return t('Picking up: {parts}. Uniques and currency always.', { parts: parts.join(' · ') });
}
