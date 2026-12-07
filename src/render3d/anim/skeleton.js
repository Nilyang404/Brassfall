// The shared humanoid skeleton every hero is built on. Bones are THREE.Bone objects; the toon
// parts (and their ink hulls) hang rigidly off them, so outlines follow the bones for free.
// Hero space: faces +X, up +Y, the hero's right is +Z. Every bone binds at zero rotation, so a
// clip value is the bone's local Euler rotation (order XYZ):
//   arms / legs  z swings forward (+) or back (−); x spreads the right limb out with −x, the left
//                with +x; y yaws a raised right arm across the chest with +y (left: −y).
//   elbows       lowerArm z > 0 folds the forearm forward.   knees  shin z < 0 bends the knee.
//   spine/chest  y > 0 turns the right shoulder forward; z < 0 bends forward.   head z > 0 looks up.
//   root         sits on the ground under the hips: z > 0 leans the whole body back.
import * as THREE from 'three';
import { G, part } from '../modelkit.js';

const SIDES = ['L', 'R'];
const ARM = ['shoulder', 'upperArm', 'lowerArm', 'hand', 'socket'];
const LEG = ['thigh', 'shin', 'foot'];

/** Every bone name, parents before children. `socket.*` carry hand-held weapons / off-hands. */
export const BONE_NAMES = [
  'root', 'hips', 'spine', 'chest', 'neck', 'head',
  ...SIDES.flatMap(s => ARM.map(b => `${b}.${s}`)),
  ...SIDES.flatMap(s => LEG.map(b => `${b}.${s}`)),
];
/** Bones the locomotion layer owns; a skill clip only drives them while standing (or when `full`). */
export const LOWER_BONES = ['root', 'hips', ...SIDES.flatMap(s => LEG.map(b => `${b}.${s}`))];
/** Thigh + shin length before the body scale (used to bend the knees under a drop). */
export const LEG_LENGTH = 20;

/** A named bone at a local position under `parent`. */
export function bone(parent, name, x = 0, y = 0, z = 0) {
  const b = new THREE.Bone();
  b.name = name;
  b.position.set(x, y, z);
  parent.add(b);
  return b;
}

/**
 * Two-segment limb of bones hanging down −Y (same shape as modelkit.limb): `names` are the
 * [upper, lower, end] bone names. Returns { root, joint, end } bones.
 */
export function boneLimb(parent, at, names, upper, lower) {
  const root = bone(parent, names[0], at[0], at[1], at[2]);
  part(root, G.sphere, upper.mat, [0, 0, 0], upper.r * 1.15);
  part(root, G.taper, upper.mat, [0, -upper.len / 2, 0], [upper.r, upper.len, upper.r], [Math.PI, 0, 0]);
  const joint = bone(root, names[1], 0, -upper.len, 0);
  part(joint, G.sphere, lower.mat, [0, 0, 0], lower.r * 1.1);
  part(joint, G.taper, lower.mat, [0, -lower.len / 2, 0], [lower.r, lower.len, lower.r], [Math.PI, 0, 0]);
  const end = bone(joint, names[2], 0, -lower.len, 0);
  return { root, joint, end };
}

/** Collect the bones under `rootBone` into a THREE.Skeleton; throws if a standard bone is missing. */
export function bindSkeleton(rootBone) {
  const list = [];
  rootBone.traverse(o => { if (o.isBone) list.push(o); });
  const bones = Object.fromEntries(list.map(b => [b.name, b]));
  const missing = BONE_NAMES.filter(n => !bones[n]);
  if (missing.length) throw new Error(`skeleton is missing bones: ${missing.join(', ')}`);
  return { skeleton: new THREE.Skeleton(list), bones };
}
