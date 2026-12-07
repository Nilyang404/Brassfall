// Shared pieces for placed casters (totems, mines, traps), minions and ground markers.
// Entities carry `state`, `t` (age, seconds), `dur`, `life / maxLife`, optional `stateT`
// (seconds in the current state), `shot` (counter, bumps on every cast), `aim` (world angle
// to the target), `element` and `color`. See tools/MODELLING.md → Placed casters.
import * as THREE from 'three';

export const PI = Math.PI, HALF = PI / 2, TAU = PI * 2;
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = v => { const t = clamp01(v); return t * t * (3 - 2 * t); };
/** Ease out with overshoot: snappy cartoon settle. */
export const backOut = (v, s = 2.2) => { const t = clamp01(v) - 1; return 1 + t * t * ((s + 1) * t + s); };
/** 0 → 1 → 0 pulse over 0..1 with a fast attack. */
export const pulse = (v, attack = 0.15) => (v <= 0 || v >= 1 ? 0 : v < attack ? v / attack : 1 - (v - attack) / (1 - attack));

/** Rune / accent colours and the tooth tint per damage element. */
export const ELEMENTS = {
  phys: { rune: 0xffc66a, tooth: 0xfff2dc, mound: 0x6a4a30 },
  fire: { rune: 0xff6a22, tooth: 0xffd2b0, mound: 0x5a3426 },
  cold: { rune: 0x8fe0ff, tooth: 0xd8f0ff, mound: 0x4a5a66 },
  lightning: { rune: 0xffe85a, tooth: 0xfff6c0, mound: 0x5a5034 },
  styx: { rune: 0xa070ff, tooth: 0x9a8aa8, mound: 0x2e2636 },
};
export const elementOf = id => ELEMENTS[id] || ELEMENTS.phys;

const cache = new Map();
/** Build once, share forever (materials and geometries reused by every mine / trap). */
export function shared(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

/** Square herm pillar, wider at the top, sides aligned to X / Z. */
export const PILLAR = new THREE.CylinderGeometry(0.72, 0.56, 1, 4).rotateY(PI / 4);

const KICKS = { cast: 1, trigger: 1, attack: 1, windup: 1 };

/** Per-model clock that notices state changes and one-shot actions without renderer help. */
export const lifeClock = () => ({ last: -1, prev: '', start: 0, kick: -99, shot: undefined, time: 0, stateT: 0 });

/** Advance the clock from the entity; returns it with `time`, `stateT` and `kick` (start of the last one-shot). */
export function tick(c, e) {
  const time = Number.isFinite(e.t) ? e.t : Number.isFinite(e.anim) ? e.anim : 0;
  if (time < c.last) { c.prev = ''; c.kick = -99; c.shot = undefined; } // model reused for a new entity
  c.last = time;
  const st = e.state || 'idle';
  if (st !== c.prev) {
    c.start = time;
    if (KICKS[st]) c.kick = time;
    c.prev = st;
  }
  if (e.shot !== undefined && e.shot !== c.shot) {
    if (c.shot !== undefined) c.kick = time;
    c.shot = e.shot;
  }
  c.time = time;
  c.stateT = Number.isFinite(e.stateT) ? e.stateT : time - c.start;
  return c;
}

/** Progress 0..1 of the last one-shot that lasts `len` seconds (≥ 1 once it is over). */
export const kickT = (c, len) => (c.time - c.kick) / len;

/** Spawn progress (rise from the ground) over `len` seconds of age. */
export const riseT = (c, len = 0.45) => clamp01(c.time / len);

/** Death progress over `len` seconds of the 'die' state (0 while alive). */
export const dieT = (c, e, len = 0.8) => (e.state === 'die' ? clamp01(c.stateT / len) : 0);

/** Set an unlit material's colour between a dim and a bright hex by k (no allocation). */
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
export function glowTo(mat, dimHex, brightHex, k) {
  tmpA.setHex(dimHex); tmpB.setHex(brightHex);
  mat.color.copy(tmpA).lerp(tmpB, clamp01(k));
}
