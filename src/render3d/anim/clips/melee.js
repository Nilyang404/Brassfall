// Melee clips. Timing beats: wind-up (anticipation, slow 'in') to 鈮?.3, smear ('snap') to the
// impact at 鈮?.38鈥?.48, a held impact frame, then an overshooting recovery.
import { defineClip } from '../clip.js';
import { armL, armR, arms, legL, legR, legsRest, lunge, torso } from './kit.js';

const REST = { ...torso(), ...armR(0.25, 0.12, 0, 0.5), ...armL(0.25, 0.12, 0, 0.5), drop: 0 };

const thrust = defineClip('thrust', { len: 0.55, impact: 0.42 }, [
  [0, { ...REST, wpn: -1.4 }],
  [0.3, { ...torso(-0.55, 0.1), ...armR(0.75, 0.15, -0.2, 1.75), ...armL(1.0, 0.2, 0.3, 1.0), ...lunge(0.3), drop: 0.4, wpn: -1.5 }, 'in'],
  [0.38, { ...torso(0.6, -0.3), ...armR(1.55, 0.02, 0.3, 0.02), ...armL(0.4, 0.3, 0, 0.8), ...lunge(1), drop: -1.8, wpn: -1.57 }, 'snap'],
  [0.46, { ...torso(0.7, -0.36), ...armR(1.62, 0, 0.32, -0.04), drop: -2.1 }, 'out'],
  [0.62, { ...torso(0.6, -0.3), ...armR(1.5, 0.02, 0.3, 0.1), drop: -1.8 }],
  [1, { ...REST, ...legsRest(), wpn: -1.45 }, 'back'],
]);

const slashA = defineClip('slashA', { len: 0.55, impact: 0.42 }, [
  [0, { ...REST, wpn: -0.8 }],
  [0.28, { ...torso(-0.6, 0.12, 0.1), ...armR(2.6, 0.45, -0.6, 1.3), ...armL(0.9, 0.3, 0.2, 1.2), ...lunge(0.2), drop: 0.5, wpn: 1.0 }, 'in'],
  [0.36, { ...torso(0.45, -0.2), ...armR(1.3, 0.1, 0.5, 0.2), ...armL(0.2, 0.4, 0, 0.6), ...lunge(1), drop: -1.6, wpn: -1.9 }, 'snap'],
  [0.44, { ...torso(0.7, -0.32), ...armR(0.95, 0, 0.95, 0.3), drop: -2.2, wpn: -2.5 }, 'out'],
  [0.6, { ...torso(0.55, -0.26), ...armR(1.0, 0, 0.8, 0.35), drop: -1.8, wpn: -2.2 }],
  [1, { ...REST, ...legsRest(), wpn: -1.2 }, 'back'],
]);

const slashB = defineClip('slashB', { len: 0.55, impact: 0.42 }, [
  [0, { ...REST, wpn: -0.8 }],
  [0.28, { ...torso(0.6, 0.08), ...armR(1.55, 0, 1.0, 1.8), ...armL(0.4, 0.3, 0, 0.9), ...lunge(0.2), drop: 0.3, wpn: -0.3 }, 'in'],
  [0.36, { ...torso(-0.4, -0.2), ...armR(1.5, 0.3, -0.6, 0.2), ...armL(0.9, 0.2, 0.3, 1.0), ...lunge(1), drop: -1.5, wpn: -1.5 }, 'snap'],
  [0.44, { ...torso(-0.62, -0.3), ...armR(1.35, 0.4, -1.05, 0.25), drop: -2, wpn: -1.8 }, 'out'],
  [0.6, { ...torso(-0.5, -0.25), ...armR(1.25, 0.35, -0.9, 0.3), drop: -1.7 }],
  [1, { ...REST, ...legsRest(), wpn: -1.2 }, 'back'],
]);

// two-handed overhead diagonal chop (staves, the heavy strike)
const cleave = defineClip('cleave', { len: 0.7, impact: 0.48 }, [
  [0, { ...REST, wpn: -0.6 }],
  [0.34, { ...torso(-0.3, 0.22, 0.25), ...armR(2.85, 0.1, 0.2, 0.9), ...armL(2.6, 0, 0.6, 1.2), ...lunge(0.3), drop: 1.2, wpn: 1.3 }, 'in'],
  [0.42, { ...torso(0.3, -0.4), ...armR(1.2, 0, 0.5, 0.1), ...armL(1.25, 0, 0.9, 0.4), ...lunge(1.1), drop: -3.4, wpn: -2.2 }, 'snap'],
  [0.5, { ...torso(0.35, -0.55, -0.15), ...armR(0.9, 0, 0.55, 0.05), ...armL(1.0, 0, 0.9, 0.35), drop: -4.4, wpn: -2.6 }, 'out'],
  [0.68, { ...torso(0.3, -0.5, -0.1), drop: -4 }],
  [1, { ...REST, ...legsRest(), wpn: -0.8 }, 'back'],
]);

// hooked sickle cut: reach out, hook, rip back across the body
const reap = defineClip('reap', { len: 0.6, impact: 0.46 }, [
  [0, { ...REST, wpn: -1.2 }],
  [0.3, { ...torso(0.5, -0.2), ...armR(1.7, 0.5, -0.7, 0.2), ...lunge(0.9), drop: -1.4, wpn: -1.4 }, 'out'],
  [0.4, { ...torso(0.6, -0.3), ...armR(1.6, 0.4, -0.6, 0.35), drop: -1.8, wpn: -2.4 }],
  [0.48, { ...torso(-0.5, -0.1), ...armR(1.0, 0, 0.9, 1.6), ...armL(0.5, 0.5, 0, 0.5), ...lunge(0.3), drop: -0.8, wpn: -2.9 }, 'snap'],
  [0.66, { ...torso(-0.45, -0.1), drop: -0.6 }],
  [1, { ...REST, ...legsRest(), wpn: -1.2 }, 'back'],
]);

const GUARD_UP = { ...armR(1.0, 0.15, 0.35, 2.0), ...armL(1.0, 0.15, 0.35, 2.0) };
const jab = defineClip('jab', { len: 0.35, impact: 0.4 }, [
  [0, { ...torso(), ...GUARD_UP, drop: 0 }],
  [0.3, { ...torso(-0.45), ...armR(0.85, 0.15, 0, 2.3), drop: -0.6 }, 'in'],
  [0.38, { ...torso(0.6, -0.15), ...armR(1.6, 0, 0.45, 0.05), ...lunge(0.6), drop: -1.4 }, 'snap'],
  [0.45, { ...torso(0.72, -0.2), ...armR(1.68, 0, 0.45, 0) }, 'out'],
  [0.6, { ...torso(0.6, -0.15), ...armR(1.6, 0, 0.45, 0.15) }],
  [1, { ...torso(), ...GUARD_UP, ...legsRest(), drop: 0 }, 'back'],
]);

const uppercut = defineClip('uppercut', { len: 0.45, impact: 0.44 }, [
  [0, { ...torso(), ...GUARD_UP, drop: 0 }],
  [0.32, { ...torso(-0.5, -0.3, -0.2), ...armR(0.2, 0.2, 0, 1.6), drop: -4 }, 'in'],
  [0.42, { ...torso(0.55, 0.25, 0.4), ...armR(2.7, 0, 0.4, 1.2), ...lunge(0.5), drop: 2.5 }, 'snap'],
  [0.5, { ...torso(0.6, 0.3, 0.45), ...armR(2.9, 0, 0.4, 1.1), drop: 3 }, 'out'],
  [0.66, { drop: 1 }],
  [1, { ...torso(), ...GUARD_UP, ...legsRest(), drop: 0 }, 'back'],
]);

// shield (left forearm) driven forward
const bash = defineClip('bash', { len: 0.55, impact: 0.42 }, [
  [0, { ...REST, wpn: -0.3 }],
  [0.3, { ...torso(0.45, 0.08), ...armL(0.5, 0.35, -0.3, 1.8), ...armR(0.3, 0.25, 0, 0.8), ...lunge(0.2), drop: 0.5 }, 'in'],
  [0.38, { ...torso(-0.55, -0.28), ...armL(1.45, 0.1, 0.4, 0.6), ...lunge(1.1), drop: -2, fwd: 3 }, 'snap'],
  [0.46, { ...torso(-0.62, -0.32), ...armL(1.5, 0.08, 0.45, 0.55), drop: -2.4, fwd: 3.6 }, 'out'],
  [0.6, { ...torso(-0.5, -0.28), drop: -2, fwd: 3 }],
  [1, { ...REST, ...legsRest(), fwd: 0 }, 'back'],
]);

const slam = defineClip('slam', { len: 0.75, impact: 0.52 }, [
  [0, { ...REST, wpn: -0.6, head: [0, 0, 0] }],
  [0.38, { ...torso(0, 0.3, 0.3), ...arms(3.0, 0.22, 0.25, 1.1), ...legsRest(), drop: 2.6, wpn: 1.3 }, 'in'],
  [0.46, { ...torso(0, -0.45, -0.2), ...arms(1.1, 0.15, 0.2, 0.1), drop: -4, wpn: -1.9 }, 'snap'],
  [0.52, { ...torso(0, -0.55, -0.3), ...arms(0.85, 0.2, 0.2, 0), ...legL(0.3, 0.6, 0.2), ...legR(-0.1, 0.4, 0.2), drop: -5.2, wpn: -2.45 }, 'out'],
  [0.78, { ...torso(0, -0.45, -0.2), ...arms(1.0, 0.2, 0.2, 0.15), drop: -4.2, wpn: -2.2 }],
  [1, { ...REST, ...legsRest(), wpn: -1.4 }, 'back'],
]);

// whirl: arms flung out; the animator turns the root (one turn per cast, or p.spin while held)
const spin = defineClip('spin', { len: 0.5, hold: [0.2, 1], spin: true }, [
  [0, { ...REST, wpn: -1.2 }],
  [0.2, { ...torso(0, -0.12), ...armR(1.4, 0.2, -1.1, 0.12), ...armL(1.4, 0.2, -1.1, 0.12), drop: -2, wpn: -1.57 }, 'snap'],
  [0.6, { ...torso(0, -0.16), ...armR(1.35, 0.25, -1.1, 0.12), ...armL(1.45, 0.2, -1.05, 0.12), drop: -2.3 }],
  [1, { ...torso(0, -0.12), ...armR(1.4, 0.2, -1.1, 0.12), ...armL(1.4, 0.2, -1.1, 0.12), drop: -2, wpn: -1.57 }],
]);

const leap = defineClip('leap', { len: 0.8, full: true, impact: 0.72 }, [
  [0, { ...REST, ...legsRest(), wpn: -0.8 }],
  [0.18, { ...torso(0, -0.45, 0.3), ...arms(-0.8, 0.3, 0, 0.4), drop: -5, wpn: -0.4 }, 'out'],
  [0.34, { ...torso(0, 0.2, 0.3), ...arms(2.8, 0.2, 0.2, 0.7), ...legL(1.1, 1.9), ...legR(0.7, 1.6), drop: 26, wpn: 1.2 }, 'snap'],
  [0.56, { ...torso(0, 0.25, 0.25), ...arms(3.0, 0.2, 0.2, 0.8), drop: 29, wpn: 1.4 }, 'out'],
  [0.68, { ...torso(0, -0.5, -0.2), ...arms(1.0, 0.2, 0.2, 0.1), ...legL(0.5, 1.0), ...legR(-0.2, 0.9), drop: -6, wpn: -2.4 }, 'in'],
  [0.84, { ...torso(0, -0.45, -0.2), drop: -5.4 }],
  [1, { ...REST, ...legsRest(), wpn: -1 }, 'back'],
]);

// shoulder-first charge behind the shield; the legs keep running while moving
const charge = defineClip('charge', { len: 0.7, impact: 0.3 }, [
  [0, { ...REST, wpn: -1 }],
  [0.15, { ...torso(-0.55, -0.5, 0.35), ...armL(1.25, 0, 0.5, 1.4), ...armR(0.2, 0.3, 0, 0.6), ...lunge(1), drop: -1.5, wpn: -1.5 }, 'snap'],
  [0.85, { ...torso(-0.6, -0.55, 0.38), drop: -1.8 }],
  [1, { ...REST, ...legsRest(), wpn: -1 }, 'back'],
]);

const guard = defineClip('guard', { len: 0.4, hold: [0.25, 1] }, [
  [0, { ...REST, wpn: -0.6 }],
  [0.2, { ...torso(-0.15, -0.14, 0.15), ...armR(1.4, 0, 0.4, 1.5), ...armL(1.45, 0.05, 0.45, 1.3), ...legL(0.3, 0.6, 0.15), ...legR(-0.2, 0.5, 0.15), drop: -2.6, wpn: 0.1 }, 'snap'],
  [0.3, { drop: -2.3 }, 'out'],
  [1, { ...torso(-0.15, -0.12, 0.15), drop: -2.4, wpn: 0 }],
]);

// blink / teleport dart: fold into a crouch, burst out, land
const blink = defineClip('blink', { len: 0.5, full: true, impact: 0.3 }, [
  [0, { ...REST, ...legsRest() }],
  [0.15, { ...torso(0, -0.5, -0.2), ...arms(0.8, 0, 0.8, 1.8), ...legL(0.6, 1.2), ...legR(0.5, 1.2), drop: -4 }, 'out'],
  [0.3, { ...torso(0, -0.35, 0.2), ...arms(-0.9, 0.4, 0, 0.3), ...legL(0.4, 0.2), ...legR(-0.6, 0.3), drop: 2.5, fwd: 4 }, 'snap'],
  [0.55, { ...torso(0, -0.25), ...legL(0.4, 0.9), ...legR(-0.1, 0.8), drop: -2.2, fwd: 0 }, 'out'],
  [1, { ...REST, ...legsRest() }, 'back'],
]);

export const MELEE_CLIPS = { thrust, slashA, slashB, cleave, reap, jab, uppercut, bash, slam, spin, leap, charge, guard, blink };
