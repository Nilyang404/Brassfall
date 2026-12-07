// Weapon switching for heroes: shows the class's own weapon by default, or a built weapon /
// off-hand item when the player passes `weaponClass` / `offhandClass`. Built items are cached.
import { group } from '../../modelkit.js';
import { grip } from './common.js';
import { OFFHAND_CLASSES, TWO_HANDED, WEAPON_CLASSES, buildOffhand, buildWeapon } from './weapons.js';

const isWeapon = c => WEAPON_CLASSES.includes(c);
const isOffhand = c => OFFHAND_CLASSES.includes(c);

/**
 * native: { main, grip, mainObj, bow: { obj, draw }, off, offObj } describing the class's own kit.
 * Returns { equip(p), state } where state = { main, off, right, rightCustom, bow, free }.
 */
export function armory(f, metal, native) {
  const R = grip(f.armR), L = f.armL.socket;
  const mounts = {
    shield: group(f.armL.joint, 0, -4.4, -3),
    focus: group(f.armL.end, 0.8, -2.4, -0.8),
    quiver: group(f.chest, -5.6, 6.5, 2.4),
  };
  mounts.quiver.rotation.set(0.35, 0, 0.3);
  const made = {}, madeOff = {};
  const state = { main: undefined, off: undefined, right: null, rightCustom: false, bow: null, free: 'L', L };

  function weapon(cls) {
    if (!made[cls]) {
      made[cls] = buildWeapon(cls, metal);
      (cls === 'bow' ? L : R.rot).add(made[cls].root);
    }
    return made[cls];
  }
  function offhand(cls) {
    if (!madeOff[cls]) { madeOff[cls] = buildOffhand(cls, metal); mounts[cls].add(madeOff[cls].root); }
    return madeOff[cls];
  }
  function pickOff(p, wc) {
    if (isOffhand(p.offhandClass)) return wc === 'bow' && p.offhandClass !== 'quiver' ? null : p.offhandClass;
    if (!isWeapon(p.weaponClass)) return native.off;
    if (TWO_HANDED[wc]) return wc === 'bow' && native.off === 'quiver' ? 'quiver' : null;
    return native.off;
  }

  function equip(p) {
    const wc = isWeapon(p.weaponClass) ? p.weaponClass : native.main;
    const oc = pickOff(p, wc);
    if (wc === state.main && oc === state.off) return state;
    state.main = wc; state.off = oc;
    if (native.mainObj) native.mainObj.visible = wc === native.main;
    if (native.offObj) native.offObj.visible = oc === native.off;
    const custom = wc !== native.main && !!wc;
    if (custom) weapon(wc);
    for (const k of Object.keys(made)) made[k].root.visible = custom && k === wc;
    const customOff = oc && oc !== native.off;
    if (customOff) offhand(oc);
    for (const k of Object.keys(madeOff)) madeOff[k].root.visible = customOff && k === oc;
    state.rightCustom = custom && wc !== 'bow';
    state.right = wc === 'bow' || !wc ? null : custom ? R.rot : native.grip || null;
    state.bow = wc !== 'bow' ? null : custom ? { obj: L, draw: made.bow.draw } : native.bow;
    state.free = wc === 'bow' ? 'R' : 'L';
    return state;
  }
  return { equip, state };
}
