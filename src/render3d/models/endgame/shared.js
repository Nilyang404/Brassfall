// Local helpers shared by the endgame models (built on the kit, nothing here animates).
import * as THREE from 'three';
import { G, fan, group, lit, part, sweep } from '../../modelkit.js';

export const sin = Math.sin, cos = Math.cos, PI = Math.PI;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => a + (b - a) * k;
/** Wrap an angle to -PI..PI without allocating. */
export const wrap = a => Math.atan2(sin(a), cos(a));
/** Speed-0 bosses: the bulk always faces the camera (world +Z), whatever e.ang is. */
export const FACE_CAMERA = -PI / 2;

/** Deterministic 0..1 generator so scattered detail is identical on every build. */
export function rng(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

const UP = new THREE.Vector3(0, 1, 0), DIR = new THREE.Vector3();
/** Thin cylinder from point a to point b (threads, rods, chains of light). */
export function strand(parent, mat, a, b, r) {
  DIR.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = DIR.length();
  const m = part(parent, G.cyl, mat, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, len, r]);
  m.quaternion.setFromUnitVectors(UP, DIR.normalize());
  m.castShadow = false;
  return m;
}

/** Position of `obj` in the space of `ancestor` as [x, y, z] (build time only). */
export function posIn(obj, ancestor) {
  ancestor.updateMatrixWorld(true);
  const v = obj.getWorldPosition(new THREE.Vector3());
  ancestor.worldToLocal(v);
  return [v.x, v.y, v.z];
}

/** Tiny unlit specks (stars, sand, sparks). Returns the meshes. */
export function specks(parent, mat, pts, size) {
  return pts.map((p, i) => {
    const m = part(parent, G.octa, mat, p, size * (0.7 + ((i * 7) % 5) * 0.15));
    m.castShadow = false;
    return m;
  });
}

/**
 * sweep() for toon parts. Makes sure the tube's faces wind outward (checked against its own
 * normals, once per cached geometry) so the ink hull does not swallow it.
 */
export function tube(key, pts, radii, sides, steps) {
  const g = sweep(key, pts, radii, sides, steps);
  if (g.userData.wound) return g;
  g.userData.wound = true;
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index;
  const a = ix.getX(0), b = ix.getX(1), c = ix.getX(2);
  const ab = new THREE.Vector3().fromBufferAttribute(p, b).sub(DIR.fromBufferAttribute(p, a));
  const ac = new THREE.Vector3().fromBufferAttribute(p, c).sub(DIR);
  if (ab.cross(ac).dot(DIR.fromBufferAttribute(n, a)) < 0) {
    for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); }
    ix.needsUpdate = true;
  }
  return g;
}

/** Radius of a lathe profile at height y. */
function radiusAt(profile, y) {
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
    if (y >= y0 && y <= y1) return r0 + (r1 - r0) * ((y - y0) / (y1 - y0 || 1));
  }
  return profile[profile.length - 1][0];
}
/** Point on a lathe scaled [sx, 1, sz] at height y and angle a (0 = front, +X). */
export function onLathe(profile, sx, sz, y, a, lift = 0.5) {
  const r = radiusAt(profile, y) + lift;
  return [r * sx * cos(a), y, r * sz * sin(a)];
}
/** Glowing crack lying on a lathed body: path is [[y, angle], ...]. */
export function crack(parent, key, mat, profile, sx, sz, path, r, lift = 0.5) {
  const m = part(parent, sweep(key, path.map(([y, a]) => onLathe(profile, sx, sz, y, a, lift)), [r, r * 0.45], 5, 14), mat, [0, 0, 0]);
  m.castShadow = false;
  return m;
}

/**
 * Serpent / dragon head facing +X at the parent's origin, `s` = skull size.
 * Returns { head, jaw }: open with jaw.rotation.z = -angle.
 */
export function snakeHead(parent, skin, belly, bone, eye, s, horns = 0) {
  const head = group(parent);
  part(head, G.sphere, skin, [s * 0.9, 0, 0], [s * 1.35, s * 0.85, s * 1.05]);
  part(head, G.sphere, skin, [s * 2.2, s * 0.05, 0], [s * 1.25, s * 0.5, s * 0.78]);
  const jaw = group(head, s * 0.5, -s * 0.3, 0);
  part(jaw, G.sphere, belly, [s * 1.5, -s * 0.12, 0], [s * 1.5, s * 0.3, s * 0.72]);
  for (const side of [-1, 1]) {
    part(head, G.wedge, bone, [s * 2.9, -s * 0.5, side * s * 0.42], [s * 0.2, s * 0.85, s * 0.2], [PI, 0, 0]);
    part(head, G.sphere, lit(eye), [s * 1.7, s * 0.55, side * s * 0.72], s * 0.24).castShadow = false;
    if (horns) part(head, G.spike, bone, [-s * 0.2, s * 0.9, side * s * 0.6], [s * 0.26, s * horns, s * 0.26], [0, 0, 1.0]);
  }
  return { head, jaw };
}

/**
 * Feathered wing standing in the YZ plane on `side` (+1 / -1), leaning back by `lean`.
 * Returns { pivot, root, feathers }; fold with setFold(wing, side, f): f > 0 sweeps it back.
 */
export function wing(parent, at, side, mat, n, len, width, spread, lean, taper = 0.45) {
  const pivot = group(parent, at[0], at[1], at[2]);
  pivot.rotation.z = lean;
  const f = fan(pivot, [0, 0, 0], mat, n, len, width, spread, taper);
  f.root.rotation.y = -side * PI / 2;
  return { pivot, root: f.root, feathers: f.feathers, side };
}
export const setFold = (w, fold, lift = 0) => { w.root.rotation.y = -w.side * (PI / 2 + fold); w.root.rotation.z = lift; };

/** Hanging run of chain links going down from `at`. Returns the group. */
export function links(parent, mat, at, n, size) {
  const g = group(parent, at[0], at[1], at[2]);
  for (let i = 0; i < n; i++) part(g, G.ring, mat, [0, -i * size * 1.45, 0], [size * 0.7, size, size * 0.7], [0, i % 2 ? PI / 2 : 0, 0]);
  return g;
}
