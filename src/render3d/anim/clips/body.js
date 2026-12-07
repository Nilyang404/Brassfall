// Locomotion and reaction clips: idle, run, dash, hurt (additive flinch), die.
import { defineClip } from '../clip.js';
import { armL, armR, legL, legR, torso } from './kit.js';

const TAU = Math.PI * 2;

const idle = defineClip('idle', { len: 3.2, loop: true }, [
  [0, { ...torso(0, 0, 0), ...armR(0.12, 0.12, 0, 0.35), ...armL(0.12, 0.12, 0, 0.35), ...legL(0, 0, 0.07), ...legR(0, 0, 0.07), drop: 0, head: [0, 0.12, 0] }],
  [0.5, { ...torso(0, 0.04, 0.03), ...armR(0.17, 0.15, 0, 0.45), ...armL(0.15, 0.15, 0, 0.42), drop: -0.4, head: [0, -0.12, 0.03] }],
  [1, { ...torso(0, 0, 0), ...armR(0.12, 0.12, 0, 0.35), ...armL(0.12, 0.12, 0, 0.35), drop: 0, head: [0, 0.12, 0] }],
]);

/** Run cycle sampled from the gait formulas at 8 phases (t = phase / 2π, left leg forward at 0.25). */
function runKey(i, n) {
  const ph = (i / n) * TAU, s = Math.sin(ph), c = Math.cos(ph), stride = 0.85;
  const kneeL = Math.max(0, c) * 1.15, kneeR = Math.max(0, -c) * 1.15;
  return [i / n, {
    ...legL(s * stride, kneeL, 0.04), ...legR(-s * stride, kneeR, 0.04),
    'foot.L': [0, 0, kneeL * 0.5 - s * stride * 0.5], 'foot.R': [0, 0, kneeR * 0.5 + s * stride * 0.5],
    ...armR(s * 0.75 + 0.2, 0.1, 0.1, 1.2), ...armL(-s * 0.75 + 0.2, 0.1, 0.1, 1.2),
    spine: [0, s * 0.12, -0.16], chest: [0, s * 0.1, -0.06], hips: [0, -s * 0.12, 0],
    neck: [0, -s * 0.1, 0.05], head: [0, -s * 0.06, 0.08], drop: Math.abs(c) * 2.2,
  }, 'lin'];
}
const run = defineClip('run', { len: 0.62, loop: true }, Array.from({ length: 9 }, (_, i) => runKey(i, 8)));

const dashPose = (k) => ({
  ...legL(-0.75, 0.9), ...legR(0.95, 0.7), ...armR(-1.0 - k, 0.3, 0, 0.45), ...armL(-0.9 - k, 0.3, 0, 0.45),
  root: [0, 0, -0.55], ...torso(0, -0.1, 0.45), drop: 1.2,
});
const dash = defineClip('dash', { len: 0.4, loop: true }, [[0, dashPose(0)], [0.5, dashPose(0.15)], [1, dashPose(0)]]);

// Additive flinch: sampled at 1 − hurtAnim, so t = 0 is the moment of the hit.
const hurt = defineClip('hurt', { len: 0.3, additive: true }, [
  [0, { spine: [0, 0.18, 0.34], chest: [0, 0.1, 0.12], head: [0, 0, 0.4], ...armR(0.4, 0.1, 0, 0.55), ...armL(0.35, 0.1, 0, 0.5), drop: -1.6 }],
  [0.35, { spine: [0, 0.1, 0.16], chest: [0, 0.05, 0.05], head: [0, 0, 0.15], ...armR(0.2, 0.05, 0, 0.3), ...armL(0.18, 0.05, 0, 0.25), drop: -0.8 }, 'out'],
  [1, { spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], ...armR(0, 0, 0, 0), ...armL(0, 0, 0, 0), drop: 0 }],
]);

const die = defineClip('die', { len: 0.9, full: true }, [
  [0, { ...torso(0, 0, 0), ...armR(0.15, 0.12, 0, 0.35), ...armL(0.15, 0.12, 0, 0.35), ...legL(0, 0), ...legR(0, 0), root: [0, 0, 0], drop: 0 }],
  [0.14, { ...torso(-0.3, 0.35, 0.5), ...armR(1.2, 0.6, 0, 0.3), ...armL(1.0, 0.7, 0, 0.4), root: [0, 0, 0.12], drop: 0.6 }, 'snap'],
  [0.42, { ...torso(0.2, -0.45, -0.3), ...armR(0.4, 0.2, 0, 1.0), ...armL(0.3, 0.3, 0, 1.2), ...legL(0.3, 1.2), ...legR(0.4, 1.4), drop: -8 }, 'in'],
  [0.72, { ...torso(0.1, 0.2, 0.2), ...armR(2.4, 1.1, 0, 0.2), ...armL(2.2, 1.2, 0, 0.3), ...legL(0.5, 0.3), ...legR(0.3, 0.2), root: [0, 0, 1.62], drop: 2.6 }, 'in'],
  [0.84, { ...torso(0.1, 0.1, 0.12), root: [0, 0, 1.5], drop: 4.4 }, 'out'],
  [1, { ...torso(0.1, 0.14, 0.15), root: [0, 0, 1.55], drop: 4 }],
]);

export const BODY_CLIPS = { idle, run, dash, hurt, die };
