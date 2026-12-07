// Spell, song and command clips. `gesture` clips are authored for the right hand and mirrored when
// the right hand holds a weapon.
import { defineClip } from '../clip.js';
import { armL, armR, arms, legL, legR, legsRest, lunge, torso } from './kit.js';

const REST = { ...torso(), ...armR(0.25, 0.12, 0, 0.5), ...armL(0.25, 0.12, 0, 0.5), drop: 0 };

// forward projectile: palm drawn back by the ear, thrust at the target
const castBolt = defineClip('castBolt', { len: 0.5, gesture: true, impact: 0.42 }, [
  [0, { ...REST }],
  [0.3, { ...torso(-0.45, 0.1), ...armR(1.0, 0.1, -0.3, 2.1), ...armL(1.5, 0.1, 0, 0.6), ...lunge(0.3), drop: 0.6 }, 'in'],
  [0.42, { ...torso(0.5, -0.18), ...armR(1.65, 0, 0.45, 0), ...armL(0.6, 0.3, 0, 0.5), ...lunge(0.9), drop: -1.2 }, 'snap'],
  [0.48, { ...torso(0.55, -0.22), ...armR(1.8, 0, 0.45, -0.02) }, 'out'],
  [0.8, { ...torso(0.4, -0.15), ...armR(1.6, 0, 0.4, 0.1), drop: -0.8 }],
  [1, { ...REST, ...legsRest() }, 'back'],
]);

// the same with a staff / wand / sceptre: level the weapon's head at the target
const castStaff = defineClip('castStaff', { len: 0.5, impact: 0.42 }, [
  [0, { ...REST, wpn: -0.2 }],
  [0.3, { ...torso(-0.4, 0.12, 0.1), ...armR(0.6, 0.2, 0, 1.2), ...armL(1.4, 0, 0.3, 1.0), ...lunge(0.3), drop: 0.8, wpn: 0.45 }, 'in'],
  [0.42, { ...torso(0.4, -0.2), ...armR(1.5, 0.05, 0.3, 0.1), ...armL(0.7, 0.3, 0, 0.6), ...lunge(1), drop: -1.4, wpn: -1.45 }, 'snap'],
  [0.5, { ...torso(0.45, -0.24), ...armR(1.6, 0.05, 0.3, 0.05), wpn: -1.6 }, 'out'],
  [0.8, { ...torso(0.35, -0.18), wpn: -1.4, drop: -1 }],
  [1, { ...REST, ...legsRest(), wpn: -0.2 }, 'back'],
]);

// ground target: hand raised high, then palm (or staff) driven down at the spot
const castArea = defineClip('castArea', { len: 0.6, gesture: true, impact: 0.46 }, [
  [0, { ...REST, wpn: -0.3 }],
  [0.34, { ...torso(-0.25, 0.18, 0.35), ...armR(2.8, 0.25, 0, 0.6), ...armL(2.3, 0.45, 0, 0.8), ...legsRest(), drop: 1.2, wpn: 0.2 }, 'in'],
  [0.44, { ...torso(0.3, -0.4, -0.3), ...armR(1.0, 0, 0.25, 0.05), ...armL(0.3, 0.6, 0, 0.3), ...lunge(0.8), drop: -3.2, wpn: -2.3 }, 'snap'],
  [0.5, { ...torso(0.32, -0.45, -0.35), ...armR(0.9, 0, 0.25, 0), drop: -3.6 }, 'out'],
  [0.74, { ...torso(0.28, -0.4, -0.3), drop: -3.2 }],
  [1, { ...REST, ...legsRest(), wpn: -0.3 }, 'back'],
]);

// sweeping ground gesture (a wall): low reach across, swept out to the side
const sweep = defineClip('sweep', { len: 0.6, gesture: true, impact: 0.5 }, [
  [0, { ...REST }],
  [0.32, { ...torso(0.6, -0.3), ...armR(1.1, 0, 1.0, 0.3), ...armL(0.3, 0.4, 0, 0.5), ...legL(0.2, 0.9, 0.2), ...legR(-0.1, 1.0, 0.2), drop: -3 }, 'in'],
  [0.5, { ...torso(-0.6, -0.35), ...armR(1.0, 0.6, -1.2, 0.05), drop: -3.4 }, 'snap'],
  [0.58, { ...torso(-0.7, -0.38), ...armR(0.95, 0.65, -1.35, 0) }, 'out'],
  [0.8, { ...torso(-0.55, -0.3), drop: -3 }],
  [1, { ...REST, ...legsRest() }, 'back'],
]);

// call to the sky: arm thrust straight up, head thrown back
const skyCall = defineClip('skyCall', { len: 0.65, gesture: true, impact: 0.46 }, [
  [0, { ...REST }],
  [0.3, { ...torso(-0.2, -0.3, -0.3), ...armR(0.4, 0.2, 0.4, 2.0), ...armL(0.3, 0.3, 0, 0.6), ...legsRest(), drop: -2.4 }, 'in'],
  [0.44, { ...torso(0.15, 0.3, 0.6), ...armR(3.05, 0.1, 0, 0), ...armL(0.2, 0.7, 0, 0.3), drop: 2.4 }, 'snap'],
  [0.52, { ...torso(0.15, 0.34, 0.65), ...armR(3.1, 0.12, 0, -0.04), drop: 2.6 }, 'out'],
  [0.82, { ...torso(0.1, 0.28, 0.5), drop: 2 }],
  [1, { ...REST }, 'back'],
]);

// breath / push: both palms shoved forward from the chest
const push = defineClip('push', { len: 0.55, impact: 0.42 }, [
  [0, { ...REST }],
  [0.3, { ...torso(0, 0.15, 0.15), ...arms(0.7, 0.2, 0.3, 2.3), ...lunge(0.2), drop: 0.6 }, 'in'],
  [0.42, { ...torso(0, -0.3, 0), ...arms(1.55, 0.05, 0.25, 0.02), ...lunge(1), drop: -1.6, fwd: 2.5 }, 'snap'],
  [0.5, { ...torso(0, -0.34), ...arms(1.6, 0.05, 0.25, 0), fwd: 3 }, 'out'],
  [0.82, { ...torso(0, -0.28), fwd: 2 }],
  [1, { ...REST, ...legsRest(), fwd: 0 }, 'back'],
]);

// self-centred nova: curl in, burst open
const nova = defineClip('nova', { len: 0.55, impact: 0.42 }, [
  [0, { ...REST }],
  [0.32, { ...torso(0, -0.45, -0.3), ...arms(0.9, 0, 0.7, 2.0), ...legL(0.3, 1.0, 0.15), ...legR(0.3, 1.0, 0.15), drop: -4 }, 'in'],
  [0.42, { ...torso(0, 0.3, 0.45), ...arms(1.6, 1.1, -0.4, 0.1), ...legL(0, 0, 0.25), ...legR(0, 0, 0.25), drop: 2 }, 'snap'],
  [0.5, { ...torso(0, 0.34, 0.5), ...arms(1.7, 1.2, -0.45, 0.05), drop: 2.4 }, 'out'],
  [0.78, { ...torso(0, 0.26, 0.4), drop: 1.6 }],
  [1, { ...REST, ...legsRest() }, 'back'],
]);

// channelled cast: arms raised, a slow sway; holds [0.25, 1] while channelling
const channel = defineClip('channel', { len: 0.6, hold: [0.25, 1] }, [
  [0, { ...REST, wpn: -0.3, head: [0, 0, 0] }],
  [0.25, { ...torso(0, 0.1, 0.3), ...armR(2.5, 0.5, 0, 0.4), ...armL(2.5, 0.5, 0, 0.4), drop: 1.5, wpn: 0.25 }, 'out'],
  [0.62, { ...torso(0.12, 0.12, 0.34), ...armR(2.35, 0.55, 0.1, 0.5), ...armL(2.6, 0.45, -0.1, 0.35), drop: 1.8 }],
  [1, { ...torso(0, 0.1, 0.3), ...armR(2.5, 0.5, 0, 0.4), ...armL(2.5, 0.5, 0, 0.4), drop: 1.5, wpn: 0.25 }],
]);

const summon = defineClip('summon', { len: 0.7, impact: 0.55 }, [
  [0, { ...REST, wpn: -0.4 }],
  [0.3, { ...torso(0, -0.4, -0.25), ...arms(0.3, 0.4, 0, 0.4), ...legL(0.3, 1.0, 0.18), ...legR(0.3, 1.0, 0.18), drop: -3 }, 'in'],
  [0.55, { ...torso(0, 0.2, 0.35), ...arms(2.2, 0.6, 0, 0.5), ...legL(0, 0, 0.18), ...legR(0, 0, 0.18), drop: 1.6, wpn: 0.3 }, 'snap'],
  [0.62, { ...torso(0, 0.24, 0.4), ...arms(2.35, 0.62, 0, 0.45), drop: 1.9 }, 'out'],
  [0.86, { ...torso(0, 0.2, 0.32), drop: 1.5 }],
  [1, { ...REST, ...legsRest(), wpn: -0.4 }, 'back'],
]);

const warcry = defineClip('warcry', { len: 0.7, impact: 0.33, shake: [0.33, 0.8, 0.5] }, [
  [0, { ...REST, wpn: -0.9 }],
  [0.25, { ...torso(0, -0.3, -0.25), ...arms(0.9, 0.1, 0.2, 2.0), ...legL(0.15, 0.6, 0.2), ...legR(-0.1, 0.6, 0.2), drop: -1.8 }, 'in'],
  [0.33, { ...torso(0, 0.34, 0.3), ...arms(-0.3, 0.75, 0, 0.9), ...legL(0.2, 0.2, 0.3), ...legR(-0.2, 0.2, 0.3), drop: 1.4 }, 'snap'],
  [0.8, { ...torso(0, 0.3, 0.26), ...arms(-0.25, 0.7, 0, 0.8), drop: 1.1 }],
  [1, { ...REST, ...legsRest() }, 'back'],
]);

// curse / hex: hand drawn to the shoulder, flung out clawed at the target, trembling
const curse = defineClip('curse', { len: 0.6, gesture: true, impact: 0.38, shake: [0.42, 0.85, 0.15] }, [
  [0, { ...REST }],
  [0.25, { ...torso(-0.5, 0.08, 0.1), ...armR(0.3, 0, -0.6, 2.0), ...armL(0.6, 0.2, 0, 0.8), drop: 0.4 }, 'in'],
  [0.36, { ...torso(0.45, -0.16, -0.12), ...armR(1.62, 0, 0.45, 0), ...armL(-0.4, 0.3, 0, 0.3), ...lunge(0.7), drop: -1.2 }, 'snap'],
  [0.42, { ...torso(0.52, -0.2, -0.15), ...armR(1.78, 0, 0.45, -0.03) }, 'out'],
  [0.85, { ...torso(0.45, -0.16, -0.12), ...armR(1.6, 0, 0.42, 0.08) }],
  [1, { ...REST, ...legsRest() }, 'back'],
]);

// single-target mark: a slow deliberate point, held
const point = defineClip('point', { len: 0.5, gesture: true, impact: 0.4 }, [
  [0, { ...REST }],
  [0.25, { ...torso(-0.2, 0.1, 0.05), ...armR(0.9, 0.1, -0.3, 1.6), drop: 0.3 }, 'in'],
  [0.4, { ...torso(0.4, -0.05, 0), ...armR(1.65, 0, 0.42, 0), ...armL(0.1, 0.2, 0, 0.3), drop: 0 }, 'snap'],
  [0.85, { ...torso(0.42, -0.06, 0.02), ...armR(1.7, 0, 0.42, 0) }],
  [1, { ...REST }, 'back'],
]);

// aura / blessing: gather at the chest, open the arms upward
const aura = defineClip('aura', { len: 0.6, impact: 0.5 }, [
  [0, { ...REST }],
  [0.3, { ...torso(0, -0.1, -0.15), ...arms(1.1, 0, 0.6, 1.9), drop: -1 }, 'in'],
  [0.5, { ...torso(0, 0.14, 0.3), ...arms(1.5, 0, -1.0, 0.25), drop: 2 }, 'snap'],
  [0.85, { ...torso(0, 0.12, 0.25), ...arms(1.45, 0, -0.95, 0.3), drop: 1.6 }],
  [1, { ...REST }, 'back'],
]);

export const MAGIC_CLIPS = { castBolt, castStaff, castArea, sweep, skyCall, push, nova, channel, summon, warcry, curse, point, aura };
