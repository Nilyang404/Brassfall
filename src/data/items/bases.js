// Every item base, indexed by slot and by name. A base name is unique across all slots and is
// what an item stores in `item.base` (it doubles as the base's id and its English display name).
//
// Base schema: { name, slot, drop, tags[], imp: { stat: value }, cls?, fam?, hands?,
//   wpn?: { min, max, aps, crit }   weapons: physical damage range, attacks/second, base crit %
//   def?: { armour?, evasion?, aegis?, block? }   armour pieces and offhands }
// `tags` drive affix spawn weights (see data/items/affixes*.js); every base also has 'default'.
import { WEAPON_BASES, WEAPON_CLASSES, WEAPON_FAMILY } from './weapons.js';
import { ARMOUR_BASES, DEFENCE_FAMILIES, FAMILY_IDS, OFFHAND_BASES } from './armours.js';
import { JEWELLERY_BASES } from './jewellery.js';

export { WEAPON_CLASSES, WEAPON_FAMILY, DEFENCE_FAMILIES, FAMILY_IDS };

export const ITEM_SLOTS = ['weapon', 'offhand', 'helm', 'body', 'gloves', 'boots', 'belt', 'ring', 'amulet'];
export const EQUIP_SLOTS = ['weapon', 'offhand', 'helm', 'body', 'gloves', 'boots', 'belt', 'ring1', 'ring2', 'amulet'];
export const OFFHAND_KINDS = ['shield', 'quiver', 'focus'];

/** Relative chance of each slot when a drop does not name one. */
export const SLOT_WEIGHTS = { weapon: 12, offhand: 6, helm: 8, body: 8, gloves: 8, boots: 8, belt: 6, ring: 8, amulet: 5 };

const freezeBase = b => Object.freeze({
  ...b, tags: Object.freeze([...new Set([...b.tags, 'default'])]), imp: Object.freeze({ ...b.imp }),
  ...(b.wpn ? { wpn: Object.freeze({ ...b.wpn }) } : {}), ...(b.def ? { def: Object.freeze({ ...b.def }) } : {}),
});

export const ALL_BASES = Object.freeze([...WEAPON_BASES, ...OFFHAND_BASES, ...ARMOUR_BASES, ...JEWELLERY_BASES].map(freezeBase));

/** Bases grouped by slot, worst drop level first. */
export const BASES = Object.freeze(Object.fromEntries(ITEM_SLOTS.map(slot => [slot,
  Object.freeze(ALL_BASES.filter(b => b.slot === slot).sort((a, b) => a.drop - b.drop))])));

const BY_NAME = new Map(ALL_BASES.map(b => [b.name, b]));
/** The base with this name, or null. */
export const baseByName = name => (typeof name === 'string' && BY_NAME.get(name)) || null;

/** Tags of the base an item (or base name) is made from; [] when unknown. */
export const baseTags = itemOrName => {
  const b = baseByName(typeof itemOrName === 'string' ? itemOrName : itemOrName && itemOrName.base);
  return b ? b.tags : [];
};

/** Icon key for an item: its weapon class, offhand kind, or slot. Two-handed variants share their family's icon. */
export function itemIconKey(item) {
  const b = item && baseByName(item.base);
  if (!b) return (item && item.slot) || 'weapon';
  if (b.slot === 'weapon') return WEAPON_FAMILY[b.cls] || b.cls;
  return b.slot === 'offhand' ? b.cls : b.slot;
}

/** Every icon key itemIconKey can return. */
export const ICON_KEYS = [...new Set(ALL_BASES.map(b => itemIconKey({ base: b.name })))];

/** The weapon classes and offhand kinds the loot filter can hide, and the defence families. */
export const FILTER_CLASSES = [...Object.keys(WEAPON_CLASSES).filter(c => !WEAPON_FAMILY[c]), ...OFFHAND_KINDS];
