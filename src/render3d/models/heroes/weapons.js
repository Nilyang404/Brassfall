// Chunky hand-held weapons and off-hand items for every hero. Main-hand weapons are built along
// +Y from the grip at the origin (the hand); the bow stands upright with its string toward −X.
import { G, group, lathe, lit, newRoot, paint, part } from '../../modelkit.js';
import { HALF, tube } from './common.js';

export const WEAPON_CLASSES = ['spear', 'sword', 'axe', 'mace', 'dagger', 'bow', 'staff', 'wand', 'sceptre'];
export const OFFHAND_CLASSES = ['shield', 'quiver', 'focus'];
/** Two-handed classes leave no hand for an off-hand item (a bow still allows a quiver). */
export const TWO_HANDED = { bow: true, staff: true };
/** World pitch of each weapon at rest (0 = straight up, −π/2 = pointing forward). */
export const REST_PITCH = { spear: -0.15, sword: -1.1, axe: -0.9, mace: -0.9, dagger: -1.6, staff: -0.1, wand: -1.2, sceptre: -0.7 };
/** Classes that stab rather than swing. */
export const THRUSTING = { spear: true, dagger: true };

const BOW = [[1.8, -17, 0], [-0.8, -15, 0], [-3.2, -10, 0], [-1.8, -4.6, 0], [0, 0, 0], [-1.8, 4.6, 0], [-3.2, 10, 0], [-0.8, 15, 0], [1.8, 17, 0]];
const BOW_TIP = [1.8, 17], BOW_DRAW = 11;
const MACE = [[0.01, -1], [2.4, 0], [4.2, 2.6], [4.4, 4.6], [2.6, 7], [0.01, 7.6]];
const ASPIS = [[0.01, 2.6], [3.6, 2.3], [7, 1.4], [9.2, 0.4], [9.6, -0.4], [0.01, -0.4]];

function mats(metal) {
  return {
    metal, wood: paint('wood', 0xd8c0a0), steel: paint('steel', 0xe4eaf2), bronze: paint('bronze', 0xfff0d8),
    leather: paint('leather', 0x7a4a2a), bone: paint('bone', 0xeee4c8), dark: paint('cloth', 0x221a18),
  };
}

const grip = (g, m, len = 5) => {
  part(g, G.cyl, m.leather, [0, 0, 0], [1, len, 1]);
  part(g, G.sphere, m.metal, [0, -len / 2 - 0.6, 0], 1.3);
};

const BUILD = {
  spear(g, m) {
    part(g, G.cyl, m.wood, [0, 10, 0], [0.95, 52, 0.95]);
    part(g, G.wedge, m.steel, [0, 40.6, 0], [3, 12, 1.5]);
    part(g, G.cyl, m.metal, [0, 34, 0], [1.4, 2.6, 1.4]);
  },
  sword(g, m) {
    grip(g, m);
    part(g, G.slab, m.metal, [0, 3, 0], [3.2, 1.3, 7]);
    part(g, G.blade, m.steel, [0, 14, 0], [3.4, 11.5, 6.4]);
    part(g, G.slab, m.bronze, [0, 9, 0], [0.8, 8, 1.2]);
  },
  axe(g, m) {
    part(g, G.cyl, m.wood, [0, 7, 0], [1, 24, 1]);
    part(g, G.blade, m.steel, [4.4, 16.6, 0], [5.4, 6, 7]);
    part(g, G.slab, m.metal, [0.4, 16.6, 0], [3, 4.2, 2.2]);
    part(g, G.wedge, m.steel, [-3.6, 16.6, 0], [1.4, 4, 1.2], [0, 0, HALF]);
  },
  mace(g, m) {
    grip(g, m);
    part(g, G.cyl, m.wood, [0, 8, 0], [1, 12, 1]);
    part(g, lathe('wpnMace', MACE, 12), m.bronze, [0, 14, 0]);
    for (const a of [0, HALF, Math.PI, -HALF]) part(g, G.wedge, m.metal, [Math.cos(a) * 4.6, 18, Math.sin(a) * 4.6], [1.2, 3.2, 1.2], [Math.sin(a) * HALF, 0, -Math.cos(a) * HALF]);
  },
  dagger(g, m) {
    grip(g, m, 4);
    part(g, G.slab, m.metal, [0, 2.4, 0], [2.4, 1, 4.6]);
    part(g, G.blade, m.steel, [0, 8, 0], [2.4, 6.4, 5]);
  },
  staff(g, m) {
    part(g, G.cyl, m.wood, [0, 8, 0], [1, 50, 1]);
    part(g, G.torus, m.metal, [0, 31, 0], [2.6, 3.2, 2.6], [HALF, 0, 0]);
    part(g, G.arc, m.wood, [-2.6, 34, 0], [3, 3.4, 4]); // crook
    part(g, G.gem, lit(0xbfe9ff), [-2.6, 33.6, 0], 1.3);
  },
  wand(g, m) {
    part(g, G.taper, m.bone, [0, 5, 0], [1, 14, 1]);
    part(g, G.sphere, m.metal, [0, -2, 0], 1.4);
    part(g, G.torus, m.metal, [0, 9, 0], [1.4, 1.4, 1.4], [HALF, 0, 0]);
    part(g, G.cone, m.metal, [0, 13.4, 0], [1.4, 3, 1.4]);
  },
  sceptre(g, m) {
    part(g, G.cyl, m.metal, [0, 7, 0], [1, 20, 1]);
    part(g, G.sphere, m.bronze, [0, 18, 0], [3.4, 3, 3.4]);
    for (const s of [-1, 1]) part(g, G.blade, m.bronze, [0, 21.4, s * 2.4], [1.4, 3.6, 4.6], [s * 0.5, 0, 0]);
    part(g, G.gem, lit(0xffd27a), [0, 21.6, 0], 1.3);
    part(g, G.sphere, m.metal, [0, -3.4, 0], 1.6);
  },
};

/** Recurve bow with a drawable string: { root, draw(0..1) }. */
function bow(m) {
  const root = newRoot();
  part(root, tube('wpnBow', BOW, [0.6, 1, 1.3, 1.4, 1.5, 1.4, 1.3, 1, 0.6]), m.wood, [0, 0, 0]);
  part(root, G.cyl, m.leather, [0, 0, 0], [2, 4.6, 2]);
  const str = lit(0xd8cdb0);
  const halves = [1, -1].map(s => {
    const pivot = group(root, BOW_TIP[0], s * BOW_TIP[1], 0);
    part(pivot, G.cyl, str, [0, -s * 0.5, 0], [0.24, 1, 0.24]);
    return pivot;
  });
  const arrow = group(root);
  part(arrow, G.cyl, m.wood, [9, 0, 0], [0.34, 18, 0.34], [0, 0, HALF]);
  part(arrow, G.wedge, m.steel, [19, 0, 0], [1.2, 3.6, 0.7], [0, 0, -HALF]);
  const draw = k => {
    const d = BOW_DRAW * k, len = Math.hypot(d, BOW_TIP[1]), a = Math.atan2(d, BOW_TIP[1]);
    halves[0].rotation.z = -a; halves[1].rotation.z = a;
    halves[0].scale.y = halves[1].scale.y = len;
    arrow.visible = k > 0.05;
    arrow.position.x = BOW_TIP[0] - d;
  };
  draw(0);
  return { root, draw };
}

const OFF = {
  shield(g, m) {
    part(g, lathe('wpnAspis', ASPIS, 22), m.bronze, [0, 0, 0], 1, [-HALF, 0, 0]);
    part(g, G.torus, m.metal, [0, 0, -0.3], 9.8);
    part(g, G.plate, m.dark, [0, 0, -2.2], [5, 3, 5], [HALF, 0, 0]);
  },
  focus(g, m) {
    part(g, G.plate, m.bronze, [1.6, 0, 0], [5, 8, 5], [0, 0, HALF]); // bronze mirror
    part(g, G.torus, m.metal, [1.9, 0, 0], 5.1, [0, HALF, 0]);
    part(g, G.sphere, lit(0xbfe9ff), [2.4, 0, 0], [0.6, 1.4, 1.4]);
    part(g, G.cyl, m.metal, [0, -6, 0], [0.8, 4, 0.8]);
  },
  quiver(g, m) {
    part(g, G.cyl, m.leather, [0, 0, 0], [2.4, 15, 2.4]);
    part(g, G.torus, m.metal, [0, 7.4, 0], [2.5, 2.5, 2.5], [HALF, 0, 0]);
    for (let i = 0; i < 4; i++) part(g, G.cyl, m.wood, [Math.cos(i * 1.6), 9.6, Math.sin(i * 1.6)], [0.3, 6, 0.3]);
  },
};

/** Build a main-hand weapon: { root, cls, draw? }. Unknown classes return null. */
export function buildWeapon(cls, metal) {
  const m = mats(metal);
  if (cls === 'bow') return { cls, ...bow(m) };
  if (!BUILD[cls]) return null;
  const root = newRoot();
  BUILD[cls](root, m);
  return { cls, root };
}

/** Build an off-hand item: { root, cls }. Unknown classes return null. */
export function buildOffhand(cls, metal) {
  if (!OFF[cls]) return null;
  const root = newRoot();
  OFF[cls](root, mats(metal));
  return { cls, root };
}
