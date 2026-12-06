// Loot filter: pure rules deciding which dropped items are picked up automatically.
// Filtered items are not destroyed — they stay on the ground, dimmed, and can still be
// taken by hand.
import { ITEM_SLOTS, RARITIES, itemScore } from './loot.js';
import { t } from '../core/i18n.js';

export const FILTER_RARITIES = ['normal', 'magic', 'rare', 'unique'];
export const DEFAULT_FILTER = Object.freeze({ minRarity: 'normal', hideSlots: Object.freeze([]), upgradesOnly: false });

const rank = rarity => RARITIES.indexOf(rarity);

/** Coerce anything (e.g. data read from a save) into a valid filter. */
export function sanitizeFilter(raw) {
  const f = raw && typeof raw === 'object' ? raw : {};
  return {
    minRarity: FILTER_RARITIES.includes(f.minRarity) ? f.minRarity : DEFAULT_FILTER.minRarity,
    hideSlots: Array.isArray(f.hideSlots) ? ITEM_SLOTS.filter(s => f.hideSlots.includes(s)) : [],
    upgradesOnly: f.upgradesOnly === true,
  };
}

/** Score of the equipped item this one would replace (the weaker ring for rings). */
function wornScore(item, equip) {
  if (item.slot !== 'ring') return itemScore(equip[item.slot]);
  return Math.min(itemScore(equip.ring1), itemScore(equip.ring2));
}

/**
 * Why an item is filtered out, or null if it passes.
 * Uniques always pass: they are rare enough that hiding one is never what the player wants.
 */
export function filterReason(item, filter, equip = {}) {
  if (!item || item.rarity === 'unique') return null;
  if (rank(item.rarity) < rank(filter.minRarity)) return `below ${filter.minRarity}`;
  if (filter.hideSlots.includes(item.slot)) return `${item.slot} hidden`;
  if (filter.upgradesOnly && itemScore(item) <= wornScore(item, equip)) return 'not an upgrade';
  return null;
}

export const passesFilter = (item, filter, equip) => filterReason(item, filter, equip) === null;

export const isDefaultFilter = f => f.minRarity === 'normal' && f.hideSlots.length === 0 && !f.upgradesOnly;

/** One-line summary for the panel. */
export function describeFilter(f) {
  if (isDefaultFilter(f)) return t('Picking up everything.');
  const parts = [];
  if (f.minRarity !== 'normal') parts.push(t('{rarity} or better', { rarity: t(f.minRarity) }));
  if (f.hideSlots.length) parts.push(t('no {slots}', { slots: f.hideSlots.map(slot => t(slot)).join(t(', ')) }));
  if (f.upgradesOnly) parts.push(t('likely upgrades only'));
  return t('Picking up: {parts}. Uniques and currency always.', { parts: parts.join(' · ') });
}
