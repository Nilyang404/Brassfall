// Shared rig helpers for the Act I models (local to this chapter).
import { G, fan, group, limb, part } from '../../modelkit.js';

export const PI = Math.PI, HALF = Math.PI / 2;
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mix = (a, b, k) => a + (b - a) * k;
/** Move `cur` a step toward 1 (on) or 0 (off): smooths pose changes between states. */
export const ease = (cur, on, rate = 0.22) => cur + ((on ? 1 : 0) - cur) * rate;
export const mirror = pts => pts.map(([x, y, z]) => [x, y, -z]);

/** Human arm with a fist. Swing root.rotation.z (forward +), splay with root.rotation.x. */
export function arm(parent, at, mat, len, r, handMat = mat) {
  const l = limb(parent, at, { mat, len, r }, { mat, len: len * 0.95, r: r * 0.85 });
  part(l.end, G.sphere, handMat, [0, -r * 0.5, 0], [r * 1.25, r * 1.35, r * 1.25]);
  return l;
}

/** Human leg with a foot; the hip sits about 2 * len + r above the ground. */
export function leg(parent, at, mat, len, r, footMat = mat) {
  const l = limb(parent, at, { mat, len, r }, { mat, len, r: r * 0.82 });
  part(l.end, G.box, footMat, [r * 0.7, -r * 0.45, 0], [r * 2.9, r * 1.15, r * 1.8]);
  return l;
}

/** Biped walk cycle on two limbs. */
export function stride(legs, gait, move, amp = 0.7, bend = 0.9) {
  for (let i = 0; i < legs.length; i++) {
    const dir = i ? -1 : 1;
    legs[i].root.rotation.z = dir * Math.sin(gait) * move * amp;
    legs[i].joint.rotation.z = -Math.max(0, dir * Math.cos(gait)) * bend * move;
  }
}

/** Digitigrade hoofed leg (thigh, shank, cannon, hoof); about 20.5 * s tall when posed. */
export function hoofLeg(parent, at, mat, hoofMat, s = 1, thick = 1) {
  const l = limb(parent, at, { mat, len: 8 * s, r: 3.4 * s * thick }, { mat, len: 8 * s, r: 2.3 * s * thick });
  const cannon = group(l.end);
  part(cannon, G.taper, mat, [0, -3 * s, 0], [1.6 * s * thick, 6 * s, 1.6 * s * thick], [PI, 0, 0]);
  part(cannon, G.sphere, mat, [0, -5.2 * s, 0], [2.3 * s * thick, 1.7 * s, 2.3 * s * thick]);
  part(cannon, G.taper, hoofMat, [0.5 * s, -7 * s, 0], [2.5 * s * thick, 2.6 * s, 2.3 * s * thick]);
  return { root: l.root, joint: l.joint, end: l.end, cannon };
}

/** Pose a hoofLeg: swing (radians, forward +) and lift (0..1 folds the leg up). */
export function poseHoofLeg(l, swing, lift) {
  l.root.rotation.z = 0.6 + swing;
  l.joint.rotation.z = -1.3 - lift * 0.7;
  l.cannon.rotation.z = 0.9 + lift * 0.5 - swing * 0.35;
}

/**
 * Feathered wing growing sideways (toward `side` on Z) from `at`, feathers trailing to -X.
 * Returns { flap, plane, hand }: flap.rotation.x = -side * a raises it, plane.rotation.z
 * sweeps it back (fold) or forward (negative), hand.rotation.z folds the primaries.
 */
export function wing(parent, at, side, o) {
  const { mat, cover = mat, bone = mat, span, nIn, lenIn, nOut, lenOut, width } = o;
  const r = o.r || width * 0.32, lift = -side * width * 0.28;
  const flap = group(parent, at[0], at[1], at[2]);
  const pivot = group(flap); pivot.rotation.y = -side * HALF;
  const plane = group(pivot); plane.rotation.x = side * HALF;
  part(plane, G.sphere, bone, [0, 0, 0], r * 1.35);
  part(plane, G.cyl, bone, [span / 2, 0, 0], [r, span, r], [0, 0, HALF]);
  for (let i = 0; i < nIn; i++) {
    const k = (i + 0.5) / nIn, l = lenIn * (0.78 + 0.22 * k), a = HALF - 0.3 * k, c = Math.cos(a), s = Math.sin(a);
    part(plane, G.blade, mat, [k * span + c * l / 2, s * l / 2, 0], [l / 2, width / 2, width * 1.6], [0, 0, a]);
    part(plane, G.blade, cover, [k * span + c * l * 0.27, s * l * 0.27, lift], [l * 0.3, width * 0.62, width * 1.6], [0, 0, a]);
  }
  const hand = group(plane, span, 0, 0);
  fan(hand, [0, 0, 0], mat, nOut, lenOut, width, HALF * 0.95, 0.3);
  fan(hand, [0, 0, lift], cover, Math.max(2, nOut - 2), lenOut * 0.42, width * 1.15, HALF * 0.9, 0.2);
  return { flap, plane, hand };
}
