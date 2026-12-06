// Helpers shared by the Act II (underworld) models.
import { G, fan, group, lit, part } from '../../modelkit.js';

export const HALF = Math.PI / 2;
export const sat = v => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Blend rate for pose smoothing; the very first frame snaps. */
export const ease = (e, rate = 0.2) => (e.anim < 0.02 ? 1 : rate);
/** Boss phase as a number, however the engine reports it. */
export const phaseOf = e => Math.max(e.phase || 0, e.enraged || e.life < e.maxLife * 0.35 ? 2 : 0);
/** Body scale for the `blink` state: away and back over the last 0.7 s. */
export const blinkScale = e => (e.state === 'blink' ? Math.max(0.03, Math.min(1, Math.abs(e.st - 0.35) / 0.35)) : 1);

/** Smoothed pose rows: table = { idle: [...], state: [...] }. Returns (state, rate) => current row. */
export function poser(table) {
  const idle = table.idle, cur = Float32Array.from(idle);
  return (state, rate) => {
    const to = table[state] || idle;
    for (let i = 0; i < cur.length; i++) cur[i] += (to[i] - cur[i]) * rate;
    return cur;
  };
}

/** Two-legged walk on limb() legs: g is the gait phase in radians. */
export function stride(legs, g, move, amp = 0.7, knee = 0.9, restHip = 0, restKnee = 0) {
  for (let i = 0; i < legs.length; i++) {
    const s = i ? -1 : 1;
    legs[i].root.rotation.z = restHip + Math.sin(g) * s * amp * move;
    legs[i].joint.rotation.z = restKnee - Math.max(0, s * Math.cos(g)) * knee * move;
  }
}

/** A toon part without the ink hull, for strands too thin to carry an outline. */
export function bare(parent, geo, mat, pos, s, rot) {
  const m = part(parent, geo, mat, pos, s, rot);
  m.remove(m.children[0]);
  return m;
}

/** Unlit flame: a main tongue, two side tongues and a bright base. dir -1 burns downward. */
export function flame(parent, at, r, h, outer, inner, dir = 1) {
  const root = group(parent, at[0], at[1], at[2]);
  const a = lit(outer), b = lit(inner);
  const spec = [[a, 0, 0, 1], [b, 0.5, 0.2, 0.7], [a, -0.5, -0.25, 0.62], [b, -0.15, 0.5, 0.5], [a, 0.2, -0.5, 0.45]];
  const tongues = spec.map(([m, x, z, k]) => {
    const t = part(root, G.cone, m, [x * r, 0, z * r], [r * (0.3 + k * 0.4), h * k, r * (0.3 + k * 0.4)], [(dir < 0 ? Math.PI : 0) + z * 0.5, 0, -x * 0.5]);
    t.castShadow = false;
    t.userData.h = h * k; t.userData.x = x * r;
    return t;
  });
  part(root, G.sphere, b, [0, 0, 0], [r * 0.8, r * 0.55, r * 0.8]).castShadow = false;
  const f = { root, tongues, dir, seed: at[0] * 1.7 + at[2] * 0.9, outer: a, inner: b };
  flicker(f, 0, 1);
  return f;
}

export function flicker(f, t, k = 1) {
  for (let i = 0; i < f.tongues.length; i++) {
    const m = f.tongues[i], h = m.userData.h * k * (1 + Math.sin(t * (13 + i * 5) + i * 2 + f.seed) * 0.24);
    m.scale.y = h;
    m.position.y = f.dir * h * 0.5;
    m.position.x = m.userData.x + Math.sin(t * 7 + i * 2.1 + f.seed) * h * 0.05;
  }
}

/** n claws under a hand or foot, pointing down and `fwd` radians forward. */
export function claws(parent, mat, n, len, r, gap, fwd = 0.6, at = [0, 0, 0]) {
  for (let i = 0; i < n; i++) {
    const z = (i - (n - 1) / 2) * gap;
    part(parent, G.wedge, mat, [at[0] + Math.sin(fwd) * len * 0.5, at[1] - Math.cos(fwd) * len * 0.5, at[2] + z], [r, len, r], [Math.PI, 0, -fwd]);
  }
}

/**
 * A wing on one side (side = +1 is +Z). Feathers fan from straight out downward by `spread`,
 * the whole fan tilted up by `tilt`. Rotate pivot.rotation.x = -side * a to raise it,
 * pivot.rotation.y = -side * a to sweep it back.
 */
export function wing(parent, at, side, mat, n, len, width, spread, tilt, taper = 0.45) {
  const pivot = group(parent, at[0], at[1], at[2]);
  const f = fan(pivot, [0, 0, 0], mat, n, len, width, -spread, taper);
  f.root.rotation.set(0, -side * HALF, tilt);
  return { pivot, fan: f.root, feathers: f.feathers, side };
}

export function flap(w, up, back = 0) {
  w.pivot.rotation.x = -w.side * up;
  w.pivot.rotation.y = -w.side * back;
}

/** Points on an ellipsoid surface from [[lon, lat], ...] (radians; lon 0 = +X, toward +Z). */
export const arcOn = (c, r, path) => path.map(([lon, lat]) => [
  c[0] + r[0] * Math.cos(lat) * Math.cos(lon), c[1] + r[1] * Math.sin(lat), c[2] + r[2] * Math.cos(lat) * Math.sin(lon)]);
