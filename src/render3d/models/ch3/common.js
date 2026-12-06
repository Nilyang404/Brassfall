// Shared anatomy for the Olympus set: a chunky biped, robes, hair, eased pose tables.
import { G, eyes, group, lathe, limb, part, sweep } from '../../modelkit.js';

export const PI = Math.PI;
const TRUNK = [[0.01, 0], [0.74, 0.03], [0.8, 0.16], [0.64, 0.42], [0.82, 0.7], [1, 0.88], [0.86, 0.98], [0.3, 1.03], [0.01, 1.04]];
const SKIRT = [[0.01, 0], [0.96, 0.01], [1, 0.07], [0.82, 0.45], [0.58, 0.88], [0.5, 1], [0.01, 1.02]];

/** Hips-to-shoulders body, `w` half-width on Z, `d` half-depth on X. */
export const trunk = (p, mat, h, w, d = w * 0.7, y = 0) => part(p, lathe('c3trunk', TRUNK), mat, [0, y, 0], [d, h, w]);
/** Bell skirt hanging from `top` down `h`, hem radius `r`. */
export const skirt = (p, mat, top, h, r, d = r) => part(p, lathe('c3skirt', SKIRT), mat, [0, top - h, 0], [d, h, r]);

/**
 * Chunky humanoid about 1.05 * H tall. Legs hang from `parent`, the upper body from
 * `body` (bobs) > `torso` (leans, origin at the hips). arms[0] is the left (-Z) arm.
 */
export function biped(parent, o) {
  const H = o.H, t = o.thick || 1, hipY = H * 0.46;
  const body = group(parent), torso = group(body, 0, hipY, 0);
  const legs = o.legs === false ? [] : [-1, 1].map(s => {
    const l = limb(parent, [0, hipY, s * H * 0.08 * t], { mat: o.thigh, len: H * 0.22, r: H * 0.06 * t }, { mat: o.shin || o.thigh, len: H * 0.2, r: H * 0.05 * t });
    part(l.end, G.box, o.foot || o.shin || o.thigh, [H * 0.04, -H * 0.015, 0], [H * 0.15, H * 0.05, H * 0.085 * t]);
    return l;
  });
  const arms = [-1, 1].map(s => {
    const a = limb(torso, [0, H * 0.33, s * H * 0.185 * t], { mat: o.arm, len: H * 0.16, r: H * 0.046 * t }, { mat: o.fore || o.arm, len: H * 0.15, r: H * 0.04 * t });
    part(a.end, G.sphere, o.hand || o.arm, [0, -H * 0.02, 0], H * 0.05 * t);
    return a;
  });
  return { H, R: H * 0.105, body, torso, legs, arms, head: group(torso, 0, H * 0.4, 0) };
}

/** Neck, skull and eyes in a head group; the skull is centred at y = 0.85 R. */
export function face(head, skin, R, eye = 0x1a1420) {
  part(head, G.cyl, skin, [0, -R * 0.1, 0], [R * 0.45, R * 0.6, R * 0.45]);
  part(head, G.sphere, skin, [0, R * 0.85, 0], [R * 0.95, R, R * 0.92]);
  return eye === null ? [] : eyes(head, [R * 0.84, R * 0.9, 0], eye, R * 0.14, R * 0.36);
}

/** Clumps of hair / cloud over the top and back of a skull centred at c. */
export function curls(parent, mat, c, R, n, r, low = -0.3) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * (1 - low), rad = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    if (x > 0.5 && y < 0.6) continue; // keep the face clear
    out.push(part(parent, G.sphere, mat, [c[0] + x * R, c[1] + y * R, c[2] + z * R], r));
  }
  return out;
}

/**
 * Kit sweep with outward-facing sides: flips the side winding (not the caps) when the first side triangle
 * disagrees with its vertex normal (checked once per cached geometry).
 */
export function tube(key, pts, radii, sides = 10, steps = 22) {
  const g = sweep(key, pts, radii, sides, steps);
  if (g.userData.c3checked) return g;
  g.userData.c3checked = true;
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, a = ix[0], b = ix[1], c = ix[2];
  const ux = p.getX(b) - p.getX(a), uy = p.getY(b) - p.getY(a), uz = p.getZ(b) - p.getZ(a);
  const vx = p.getX(c) - p.getX(a), vy = p.getY(c) - p.getY(a), vz = p.getZ(c) - p.getZ(a);
  const dot = (uy * vz - uz * vy) * n.getX(a) + (uz * vx - ux * vz) * n.getY(a) + (ux * vy - uy * vx) * n.getZ(a);
  if (dot < 0) {
    for (let i = 0; i < sides * steps * 6; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    g.index.needsUpdate = true;
  }
  return g;
}

/** Zigzag lightning along +Y, `len` long. */
export function jag(key, len, amp, n = 6, w = 0.7) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push([i % 2 ? amp : -amp, (i / n) * len, i % 3 === 1 ? amp * 0.6 : -amp * 0.4]);
  return tube(key, pts, [0.15 * w, w, w, 0.15 * w], 5, n * 3);
}

/** Leg cycle keyed to rig.move; returns the swing sine. */
export function stride(h, e, rig, rate = 9, amp = 0.7) {
  const g = e.anim * rate, sw = Math.sin(g), m = rig.move;
  h.legs.forEach((l, i) => {
    l.root.rotation.z = (i ? -sw : sw) * amp * m;
    l.joint.rotation.z = -Math.max(0, (i ? -1 : 1) * Math.cos(g)) * 0.9 * m;
  });
  h.body.position.y = Math.abs(Math.cos(g)) * h.H * 0.03 * m;
  return sw;
}

/**
 * Eased pose driver. A pose is [lShoulder, lElbow, lOut, rShoulder, rElbow, rOut, lean, twist, ...extras];
 * shoulders swing forward with +, lean is back with +. Returns the eased values.
 */
export function poser(h, n = 8) {
  const cur = new Float32Array(n);
  return (tgt, k = 0.3) => {
    for (let i = 0; i < n; i++) cur[i] += ((tgt[i] || 0) - cur[i]) * k;
    const L = h.arms[0], R = h.arms[1];
    L.root.rotation.z = cur[0]; L.joint.rotation.z = cur[1]; L.root.rotation.x = cur[2];
    R.root.rotation.z = cur[3]; R.joint.rotation.z = cur[4]; R.root.rotation.x = -cur[5];
    h.torso.rotation.z = cur[6]; h.torso.rotation.y = cur[7];
    return cur;
  };
}

/** Keep a hand-held item at a world pitch whatever the arm is doing (0 = upright, -PI/2 = levelled forward). */
export const hold = (item, cur, right, world) => { item.rotation.z = world - cur[right ? 3 : 0] - cur[right ? 4 : 1] - cur[6]; };
