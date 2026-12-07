// Which weapon and offhand may be worn together. A two-handed weapon blocks the offhand, except
// that a bow takes a quiver; a quiver goes only with a bow (or with no weapon at all).
import { EQUIP_SLOTS, baseByName } from '../data/items/bases.js';

const kindOf = item => {
  const b = item ? baseByName(item.base) : null;
  return b ? { cls: b.cls, hands: b.hands || 1 } : null;
};

/** True when this weapon (or none) may be worn with this offhand (or none). */
export function offhandAllowed(weapon, offhand) {
  const w = kindOf(weapon), o = kindOf(offhand);
  if (!w || !o) return true;
  if (o.cls === 'quiver') return w.cls === 'bow';
  return w.hands !== 2;
}

const slotKind = slot => (slot === 'ring1' || slot === 'ring2' ? 'ring' : slot);

/** Whether `item` may go into the equipment slot `slot` given the rest of `equip`. */
export function canEquipInto(equip, slot, item) {
  if (!EQUIP_SLOTS.includes(slot) || !item || slotKind(slot) !== item.slot) return false;
  if (slot === 'weapon') return true; // a clashing offhand is moved to the bag (see settleOffhand)
  if (slot === 'offhand') return offhandAllowed(equip.weapon, item);
  return true;
}

/**
 * After a weapon change: if the worn offhand no longer fits, move it to the first free bag cell.
 * Takes and returns { inv, equip } (new objects); returns null when the bag has no room.
 */
export function settleOffhand(state) {
  if (offhandAllowed(state.equip.weapon, state.equip.offhand)) return state;
  const free = state.inv.indexOf(null);
  if (free < 0) return null;
  return {
    inv: state.inv.map((it, i) => (i === free ? state.equip.offhand : it)),
    equip: { ...state.equip, offhand: null },
  };
}

/** A copy of an equipment map with any offhand that clashes with the weapon removed (for loading saves). */
export function sanitizeEquip(equip) {
  return offhandAllowed(equip.weapon, equip.offhand) ? { ...equip } : { ...equip, offhand: null };
}
