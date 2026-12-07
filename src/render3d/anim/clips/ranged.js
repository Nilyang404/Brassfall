// Ranged clips: bow shots (bow in the left hand, string hand right), throws and placing.
import { defineClip } from '../clip.js';
import { armL, armR, legL, legR, legsRest, lunge, torso } from './kit.js';

const REST = { ...torso(), ...armR(0.25, 0.12, 0, 0.5), ...armL(0.25, 0.12, 0, 0.5), drop: 0, draw: 0 };

/**
 * A bow shot: raise (to `up`), draw to the cheek by `full`, hold, loose at `loose` (the string hand
 * flies back), recover. `aim` lifts the bow arm (1.5 level, ≈2.3 at the sky); `kneel` crouches.
 */
function bowClip(name, { len, up = 0.12, full = 0.5, loose = 0.6, aim = 1.5, kneel = 0, lift = 0 }) {
  const body = (tw, bend) => ({ ...torso(tw, bend - lift * 0.3, lift), drop: -kneel });
  const legs = kneel ? { ...legL(0.7, 1.4, 0.1), ...legR(-0.1, 1.5, 0.15) } : { ...legL(0.15, 0.1, 0.12), ...legR(-0.15, 0.1, 0.12) };
  return defineClip(name, { len, impact: loose }, [
    [0, { ...REST }],
    [up, { ...body(-0.45, 0), ...legs, ...armL(aim + 0.05, 0, 0, 0.05), ...armR(aim - 0.05, 0, 0.2, 0.4), draw: 0 }, 'out'],
    [full, { ...body(-0.55, 0), ...armR(aim - 0.15, 0, 0.45, 2.3), draw: 1 }, 'in'],
    [loose - 0.01, { ...body(-0.57, 0), ...armR(aim - 0.15, 0, 0.47, 2.32), draw: 1 }],
    [loose, { draw: 0 }, 'step'],
    [Math.min(0.97, loose + 0.06), { ...body(-0.3, 0.04), ...armR(aim - 0.55, 0.35, -0.2, 2.75), ...armL(aim + 0.1, 0, 0, 0.05) }, 'snap'],
    [Math.min(0.98, loose + 0.24), { ...body(-0.25, 0), ...armR(aim - 0.5, 0.3, -0.1, 2.4) }],
    [1, { ...REST, ...legsRest() }, 'back'],
  ]);
}

const bowQuick = bowClip('bowQuick', { len: 0.4, up: 0.1, full: 0.34, loose: 0.42 });
const bowShot = bowClip('bowShot', { len: 0.55, up: 0.12, full: 0.5, loose: 0.6 });
const heavyShot = bowClip('heavyShot', { len: 0.8, up: 0.14, full: 0.64, loose: 0.72, kneel: 5 });
const volley = bowClip('volley', { len: 0.6, full: 0.5, loose: 0.6, aim: 2.35, lift: 0.5 });
const bowArc = bowClip('bowArc', { len: 0.6, full: 0.5, loose: 0.6, aim: 1.95, lift: 0.25 });

/** Overhand throw with the right hand (mirrored for the left); `high` lifts the release (a lob). */
function throwClip(name, { high = 0, len = 0.55 }) {
  return defineClip(name, { len, gesture: true, impact: 0.44 }, [
    [0, { ...REST }],
    [0.32, { ...torso(-0.7, 0.15, 0.1 + high * 0.3), ...armR(3.8, 0.3, 0, 1.5), ...armL(1.4 + high * 0.5, 0.1, 0.2, 0.4), ...lunge(0.4), drop: 0.5 }, 'in'],
    [0.44, { ...torso(0.6, -0.25 + high * 0.2, high * 0.3), ...armR(1.4 + high * 0.9, 0.05, 0.2, 0), ...armL(0.3, 0.3, 0, 0.4), ...lunge(1), drop: -1.8 }, 'snap'],
    [0.55, { ...torso(0.72, -0.3 + high * 0.2), ...armR(1.0 + high * 0.8, 0, 0.6, 0.2), drop: -2 }, 'out'],
    [0.75, { ...torso(0.5, -0.2), ...armR(1.1 + high * 0.6, 0, 0.5, 0.3), drop: -1.4 }],
    [1, { ...REST, ...legsRest() }, 'back'],
  ]);
}
const throwOver = throwClip('throw', {});
const lob = throwClip('lob', { high: 1, len: 0.6 });

// discus: wind the whole body back, spin-release side-arm
const discus = defineClip('discus', { len: 0.65, impact: 0.5 }, [
  [0, { ...REST }],
  [0.36, { ...torso(-1.0, -0.1), ...armR(1.2, 0.7, -1.2, 0.1), ...armL(1.2, 0.2, 0.6, 0.6), ...legL(0.2, 0.7, 0.15), ...legR(-0.2, 0.8, 0.15), drop: -2.4 }, 'in'],
  [0.48, { ...torso(0.9, -0.2), ...armR(1.5, 0.1, 0.9, 0.05), ...armL(0.6, 0.6, -0.4, 0.4), ...lunge(1), drop: -1 }, 'snap'],
  [0.6, { ...torso(1.05, -0.25), ...armR(1.3, 0, 1.2, 0.2), drop: -1.2 }, 'out'],
  [1, { ...REST, ...legsRest() }, 'back'],
]);

// place a totem / mine / trap: lift, kneel and plant it
const place = defineClip('place', { len: 0.6, gesture: true, impact: 0.44 }, [
  [0, { ...REST }],
  [0.3, { ...torso(0.3, 0.12, 0.15), ...armR(2.4, 0.1, 0, 1.5), ...armL(0.5, 0.2, -0.3, 0.8), ...legsRest(), drop: 1.2 }, 'in'],
  [0.44, { ...torso(0.15, -0.5, -0.25), ...armR(0.9, 0.05, 0.1, 0), ...armL(-0.3, 0.3, 0, 0.2), ...legL(0.7, 1.4, 0.12), ...legR(-0.2, 1.6, 0.15), drop: -5.6 }, 'snap'],
  [0.5, { drop: -6 }, 'out'],
  [0.82, { ...torso(0.15, -0.42, -0.2), drop: -5 }],
  [1, { ...REST, ...legsRest() }, 'back'],
]);

export const RANGED_CLIPS = { bowQuick, bowShot, heavyShot, volley, bowArc, throw: throwOver, lob, discus, place };
