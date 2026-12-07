// Writing a sampled pose onto the skeleton: bone rotations, knee bend under a crouch, feet planted
// on the ground, the right-hand weapon aimed at its world pitch and the bow kept upright.
import { BONE_NAMES, LEG_LENGTH } from './skeleton.js';

const SEG = LEG_LENGTH / 2;
const POSED = BONE_NAMES.filter(n => !n.startsWith('socket.'));
const PITCH_R = ['root', 'spine', 'chest', 'shoulder.R', 'upperArm.R', 'lowerArm.R'];
const PITCH_L = ['root', 'spine', 'chest', 'shoulder.L', 'upperArm.L', 'lowerArm.L'];

/** Copy bone rotations from the pose. */
export function writeBones(bones, pose) {
  for (const n of POSED) { const v = pose[n]; bones[n].rotation.set(v[0], v[1], v[2]); }
}

/** Bend both knees so a crouch of `depth` (model units, after scale) keeps the feet down. */
export function kneel(pose, depth, scale) {
  if (!(depth > 0)) return;
  const a = Math.acos(Math.max(0.35, 1 - depth / (LEG_LENGTH * scale)));
  for (const s of ['L', 'R']) { pose[`thigh.${s}`][2] += a; pose[`shin.${s}`][2] -= 2 * a; pose[`foot.${s}`][2] += a; }
}

/** Hip height of one leg from its thigh / shin angles (before scale). */
function legHeight(pose, s) {
  const th = pose[`thigh.${s}`], sh = pose[`shin.${s}`];
  return SEG * (Math.cos(th[2]) + Math.cos(th[2] + sh[2])) * Math.cos(th[0]);
}

/** Root height: the longer leg stands on the ground; positive drop lifts (bob, jumps). */
export function plantHeight(pose, scale) {
  const h = Math.max(legHeight(pose, 'L'), legHeight(pose, 'R'));
  return (h - LEG_LENGTH) * scale + Math.max(0, pose.drop[0]);
}

const pitchOf = (pose, names) => names.reduce((s, n) => s + pose[n][2], 0);

/** Aim the right-hand socket at the pose's weapon world pitch; `tilt` is the resting cant. */
export function aimRight(bones, pose, tilt) {
  bones['socket.R'].rotation.set(tilt, 0, pose.wpn[0] - pitchOf(pose, PITCH_R));
}

/** Keep the bow upright (plus `tilt` when relaxed) and set its draw. */
export function holdBow(bones, pose, bow, tilt) {
  bones['socket.L'].rotation.set(0, 0, 0);
  if (!bow) return;
  bow.obj.rotation.set(tilt * 0.6, 0, -pitchOf(pose, PITCH_L) + tilt);
  bow.draw(Math.min(1, Math.max(0, pose.draw[0])));
}
