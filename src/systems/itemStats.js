// What an item contributes: its weapon stat bundle (for attack skills), its own defences after
// local affixes, and the modifier sources it feeds into the stat sheet.
import { baseByName } from '../data/items/bases.js';
import { WEAPON_FAMILY } from '../data/items/weapons.js';
import { affixDef, affixSource } from './affixes.js';
import { uniqueDef } from './uniqueLookup.js';

export const DAMAGE_ELEMENTS = ['fire', 'cold', 'lightning', 'styx'];

/** How an average added-damage value spreads into a min–max range, per damage type. */
const SPREAD = { phys: [0.65, 1.35], fire: [0.75, 1.25], cold: [0.75, 1.25], lightning: [0.2, 1.8], styx: [0.7, 1.3] };

/** The bundle attack skills use when no weapon is equipped. */
export const UNARMED = Object.freeze({
  weaponClass: 'unarmed', weaponFamily: 'unarmed', hands: 1,
  weaponDamage: Object.freeze({ min: 2, max: 6 }), weaponAdded: Object.freeze({}),
  attackSpeed: 1.2, baseCrit: 5,
});

/** Sum of every local stat an item carries: unique `local` values plus local affixes. */
export function localTotals(item) {
  const out = {};
  const add = (k, v) => { out[k] = (out[k] || 0) + v; };
  const u = uniqueDef(item);
  if (u && u.local) for (const k of Object.keys(u.local)) add(k, u.local[k]);
  for (const a of (item && Array.isArray(item.affixes) ? item.affixes : [])) {
    const def = affixDef(a.key);
    if (def && def.local) for (const s of def.grants) add(s, a.val);
  }
  return out;
}

const LOCAL_ADD = { phys: 'localAddPhys', fire: 'localAddFire', cold: 'localAddCold', lightning: 'localAddLightning', styx: 'localAddStyx' };
const spread = (type, avg) => ({ min: Math.round(avg * SPREAD[type][0]), max: Math.round(avg * SPREAD[type][1]) });
/** Local flat damage of one type: the 1h and 2h families feed the same total. */
const addedOf = (loc, type) => (loc[LOCAL_ADD[type]] || 0) + (loc[`${LOCAL_ADD[type]}2h`] || 0);

/**
 * The sheet-ready weapon bundle of a weapon item, or null for anything else:
 * { weaponClass, weaponFamily, hands, weaponDamage: { min, max } (physical, after local
 *   modifiers), weaponAdded: { fire|cold|lightning|styx: { min, max } }, attackSpeed (attacks
 *   per second), baseCrit (% critical strike chance) }.
 */
export function weaponStats(item) {
  const base = item && item.slot === 'weapon' ? baseByName(item.base) : null;
  if (!base || !base.wpn) return null;
  const loc = localTotals(item);
  const inc = 1 + (loc.localIncPhys || 0) / 100;
  const flat = spread('phys', addedOf(loc, 'phys'));
  const weaponAdded = {};
  for (const type of DAMAGE_ELEMENTS) {
    const avg = addedOf(loc, type);
    if (avg > 0) weaponAdded[type] = spread(type, avg);
  }
  return {
    weaponClass: base.cls, weaponFamily: WEAPON_FAMILY[base.cls] || base.cls, hands: base.hands,
    weaponDamage: { min: Math.round((base.wpn.min + flat.min) * inc), max: Math.round((base.wpn.max + flat.max) * inc) },
    weaponAdded,
    attackSpeed: Math.round(base.wpn.aps * (1 + (loc.localAttackSpeed || 0) / 100) * 100) / 100,
    baseCrit: Math.round(base.wpn.crit * (1 + (loc.localCrit || 0) / 100) * 10) / 10,
  };
}

/** The weapon bundle of an equipment map (falls back to UNARMED). */
export const equippedWeaponStats = equip => (equip && weaponStats(equip.weapon)) || UNARMED;

/** An armour piece's or offhand's own defences after local affixes: { armour?, evasion?, aegis?, block? }. */
export function itemDefences(item) {
  const base = item ? baseByName(item.base) : null;
  if (!base || !base.def) return {};
  const loc = localTotals(item);
  const out = {};
  const scale = (key, flatKey, incKey) => {
    if (!base.def[key]) return;
    out[key] = Math.round((base.def[key] + (loc[flatKey] || 0)) * (1 + (loc[incKey] || 0) / 100));
  };
  scale('armour', 'localArmour', 'localIncArmour');
  scale('evasion', 'localEvasion', 'localIncEvasion');
  scale('aegis', 'localAegis', 'localIncAegis');
  if (base.def.block) out.block = base.def.block;
  return out;
}

/** Mod sources an item contributes to the stat sheet (a unique's entry may itself be a nested source list). */
export function itemMods(item) {
  if (!item) return [];
  const u = uniqueDef(item);
  const own = u ? [u.mods] : (item.affixes || []).map(affixSource);
  return [item.implicit || {}, itemDefences(item), ...own];
}
