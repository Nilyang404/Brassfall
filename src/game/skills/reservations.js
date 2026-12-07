// Reservations in play: heralds and auras hold back a share of mana while switched on.
// An aura is a modifier bundle that applies to you (it is one of your sheet sources) and to your
// totems and minions while they stand within its radius. Herald kill effects live in combat.
// The pure rules (costs, sanitising) are in systems/loadout.js.
import { AURAS, HERALDS, RESERVATIONS } from '../../data/skills/index.js';
import { activeReservations, canReserve, reservedFraction } from '../../systems/loadout.js';

const has = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);

/** Modifier sources of every reservation that is on (heralds and auras). */
export function reservationSources(p) {
  return activeReservations(p).map(id => RESERVATIONS[id].mods).filter(Boolean);
}

/** True when a point lies within the radius of one of the player's active auras. */
export function inAura(p, x, y) {
  for (const id of p.reserved || []) {
    const a = has(AURAS, id) && AURAS[id];
    if (a && Math.hypot(x - p.x, y - p.y) <= (a.radius || 0)) return true;
  }
  return false;
}

/** Maximum mana left after reservations. */
export const manaCapOf = (p, sheet) => Math.max(1, Math.round(sheet.maxMana * (1 - reservedFraction(p, sheet))));

/**
 * Switch a reservation on or off. Returns a new player-state patch { heralds, reserved } or null
 * when it cannot be switched on (locked, or not enough unreserved mana).
 */
export function toggleReservation(p, id) {
  if (!has(RESERVATIONS, id)) return null;
  const on = has(HERALDS, id) ? !!(p.heralds && p.heralds[id]) : (p.reserved || []).includes(id);
  if (!on && !canReserve(p, id)) return null;
  if (has(HERALDS, id)) return { heralds: { ...p.heralds, [id]: !on }, reserved: p.reserved || [] };
  const reserved = on ? (p.reserved || []).filter(x => x !== id) : [...(p.reserved || []), id];
  return { heralds: p.heralds, reserved };
}

/** Is this reservation on? */
export const isReserved = (p, id) => (has(HERALDS, id) ? !!(p.heralds && p.heralds[id]) : (p.reserved || []).includes(id));
