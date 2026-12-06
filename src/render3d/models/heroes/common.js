// Shared hero anatomy, cloth and gait. Heroes face +X; left is -Z, right is +Z.
import * as THREE from 'three';
import { G, drape, eyes, group, lathe, limb, newRoot, paint, part, sweep } from '../../modelkit.js';

export const HALF = Math.PI / 2;
const THIGH = 10, SHIN = 10, HIP_Y = 22.5;
const CHEST_M = [[4.4, -1.5], [4.7, 1], [5.5, 5], [6, 9], [5.5, 11.6], [3.4, 13.4], [2.1, 14.8]];
const CHEST_F = [[3.9, -1.5], [3.7, 1], [4.5, 5.5], [4.9, 9], [4.5, 11.6], [2.9, 13.4], [1.8, 14.8]];

/** Lit but un-inked material for details too small to carry an outline (studs, brows, scars). */
export const detail = color => new THREE.MeshLambertMaterial({ color });

/** Kit sweep() with its faces turned outward if they come out wound inward (else only the ink hull shows). */
export function tube(key, pts, radii, sides, steps) {
  const g = sweep(key, pts, radii, sides, steps);
  if (g.userData.wound) return g;
  g.userData.wound = true;
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, a = ix[0], b = ix[1], c = ix[2];
  const ux = p.getX(b) - p.getX(a), uy = p.getY(b) - p.getY(a), uz = p.getZ(b) - p.getZ(a);
  const vx = p.getX(c) - p.getX(a), vy = p.getY(c) - p.getY(a), vz = p.getZ(c) - p.getZ(a);
  const facing = (uy * vz - uz * vy) * n.getX(a) + (uz * vx - ux * vz) * n.getY(a) + (ux * vy - uy * vx) * n.getZ(a);
  if (facing < 0) {
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    g.index.needsUpdate = true;
  }
  return g;
}

/** The recolourable trim metal every hero returns as `metal`. */
export const trimMetal = () => paint('steel', 0xc9963c);

/**
 * Bare humanoid: legs, pelvis, chest, arms, head with a face. Options: skin, w (shoulder
 * half-width), female, scale, armR, legR, headScale, and materials chestMat, hipMat,
 * armMat, thighMat, shinMat, sole (sandal leather; omit for bare feet).
 */
export function figure(o) {
  const root = newRoot(), body = group(root);
  const { skin, w = 9.5, female = false, scale = 1.2 } = o;
  const lr = o.legR || (female ? 3 : 3.5), ar = o.armR || (female ? 2.2 : 2.9);
  const legs = [-1, 1].map(side => {
    const l = limb(body, [0, HIP_Y, side * (female ? 3.3 : 3.9)], { mat: o.thighMat || skin, len: THIGH, r: lr }, { mat: o.shinMat || skin, len: SHIN, r: lr * 0.78 });
    part(l.end, G.box, skin, [1.9, -1.1, 0], [6.8, 2.7, lr * 1.2]);
    if (o.sole) {
      part(l.end, G.slab, o.sole, [1.9, -2.3, 0], [7.6, 0.9, lr * 1.36]);
      part(l.end, G.torus, o.sole, [2.6, -0.9, 0], [lr * 0.66, 1.9, 1.6], [0, HALF, 0]);
    }
    return l;
  });
  const torso = group(body, 0, HIP_Y, 0);
  part(torso, G.sphere, o.hipMat || skin, [0, 0.4, 0], [4.9, 4.6, w * 0.74]);
  const chest = group(torso, 0, 4.5, 0);
  part(chest, lathe(female ? 'heroChestF' : 'heroChestM', female ? CHEST_F : CHEST_M), o.chestMat || skin, [0, 0, 0], [1, 1, (w - ar * 0.5) / (female ? 4.9 : 6)]);
  const arms = [-1, 1].map(side => {
    const a = limb(chest, [0, 11.2, side * w], { mat: o.armMat || skin, len: 8, r: ar }, { mat: skin, len: 7.5, r: ar * 0.86 });
    a.hand = part(a.end, G.sphere, skin, [0.2, -1.7, 0], [ar * 0.9, ar, ar * 0.82]);
    part(a.end, G.sphere, skin, [1.6, -1.2, -side * 0.6], ar * 0.42);
    return a;
  });
  const head = group(chest, 0.4, 14.2, 0);
  const hs = o.headScale || 1;
  head.scale.setScalar(hs);
  part(head, G.cyl, skin, [0, 0.6, 0], [2.1, 2.8, 2.1]);
  part(head, G.sphere, skin, [0.6, 6.2, 0], female ? [5, 5.4, 4.9] : [5.2, 5.6, 5.1]);
  part(head, G.sphere, skin, [1.7, 3.7, 0], female ? [3.6, 3, 3.5] : [3.9, 3.3, 4]);
  part(head, G.sphere, skin, [4.9, 4.9, 0], [1.3, 1.2, 1.1]);
  for (const side of [-1, 1]) part(head, G.sphere, skin, [0.2, 5.4, side * 5], [1.1, 1.5, 0.7]);
  eyes(head, [5.2, 6.4, 0], 0x17121a, 0.8, 2.1);
  body.scale.setScalar(scale);
  return { root, body, torso, chest, head, legs, arms, armL: arms[0], armR: arms[1], scale };
}

/** Brows over the eyes in the hair colour. */
export function brows(head, color, tilt = 0.25) {
  const mat = detail(color);
  for (const side of [-1, 1]) part(head, G.slab, mat, [5.25, 7.8, side * 2.1], [0.7, 0.5, 2.2], [side * tilt, 0, 0]);
}

/**
 * Skirt of four cloth panels hanging from pivots around the hips (so it can swing).
 * rx / rz are the hip half-depth and half-width. Returns { front, back, left, right } pivots.
 */
export function skirt(parent, y, mat, key, { rx = 4.6, rz = 6, len = 10, flare = 0.3, bend = 0.12, hem = null, thick = 0.7 }) {
  const mk = (name, w, px, pz, ry) => {
    const pivot = group(parent, px, y, pz);
    const m = part(pivot, drape(`${key}-${name}`, w, len, -bend, flare, thick), mat, [0, 0, 0], 1, [0, ry, 0]);
    if (hem) part(m, G.slab, hem, [bend * len + 0.1, -len + 0.9, 0], [thick + 0.5, 1.5, w * (1 + flare) * 0.99]);
    return pivot;
  };
  return {
    front: mk('f', rz * 2.1, rx, 0, 0), back: mk('b', rz * 2.1, -rx, 0, Math.PI),
    left: mk('s', rx * 2.3, 0, -rz, HALF), right: mk('s', rx * 2.3, 0, rz, -HALF),
  };
}

/** Swing a skirt with the legs. `amt` scales how far the panels follow the thighs. */
export function swaySkirt(sk, f, k, time, amt = 0.85) {
  const a = f.legs[0].root.rotation.z, b = f.legs[1].root.rotation.z;
  const flut = Math.sin(time * 7 + 1) * 0.04 * (k.walk + k.dash);
  sk.front.rotation.z = Math.max(a, b, 0) * amt + flut + k.dash * 0.2;
  sk.back.rotation.z = Math.min(a, b, 0) * amt - flut - k.dash * 0.4 - k.walk * 0.12;
  sk.left.rotation.x = 0.05 + flut + k.dash * 0.2;
  sk.right.rotation.x = -0.05 - flut - k.dash * 0.2;
  sk.left.rotation.z = sk.right.rotation.z = -k.dash * 0.5 - k.walk * 0.1;
}

/** Hung weapon that keeps a world-space pitch whatever the arm does: { rot, slide }. */
export function grip(arm) {
  const rot = group(arm.end, 0.2, -1.7, 0), slide = group(rot);
  return { rot, slide };
}

/** Pose an arm: swing z (forward +), spread x, elbow bend. Returns the summed pitch. */
export function setArm(arm, z, x, elbow) {
  arm.root.rotation.z = z;
  arm.root.rotation.x = x;
  arm.joint.rotation.z = elbow;
  return z + elbow;
}

const K = { walk: 0, dash: 0, idle: 1, sw: 0, cw: 0, cast: 0, ease: 0 };
const NONE = {};

/**
 * Legs, bob, lean, dash stretch and breathing shared by every hero. Stance options:
 * crouch, stagger (left foot forward), spread, stride, lean. Returns the shared phase record.
 */
export function gait(f, p, time, o = NONE) {
  const dash = p.dash ? 1 : 0, walk = p.moving && !dash ? 1 : 0, idle = 1 - Math.max(walk, dash);
  const sw = Math.sin(p.walk), cw = Math.cos(p.walk), stride = o.stride || 0.8;
  const cast = Math.max(0, Math.min(1, (p.castAnim || 0) / 0.12));
  const a = (o.crouch || 0) * idle;
  for (let i = 0; i < 2; i++) {
    const l = f.legs[i], side = i ? 1 : -1, s = i ? -sw : sw, c = i ? -cw : cw;
    const stag = -side * (o.stagger || 0) * idle;
    l.root.rotation.z = s * stride * walk + (dash ? (i ? 0.9 : -0.7) : 0) + a + stag;
    l.root.rotation.x = -side * (o.spread || 0.07) * idle;
    l.joint.rotation.z = -Math.max(0, c) * 1.1 * walk - dash * 0.8 - 2 * a;
    l.end.rotation.z = -(l.root.rotation.z + l.joint.rotation.z) * (idle ? 1 : 0.5);
  }
  const breath = Math.sin(time * 2.2);
  f.body.position.y = (walk ? Math.abs(cw) * 2.2 : breath * 0.35) - (THIGH + SHIN) * (1 - Math.cos(a) * Math.cos((o.stagger || 0) * idle) * Math.cos((o.spread || 0.07) * idle)) * f.scale;
  f.body.rotation.z = dash ? -0.6 : -(o.lean || 0.14) * walk;
  f.body.rotation.y = 0;
  const st = dash ? 1.2 : 1;
  f.body.scale.set(f.scale * st, f.scale / st, f.scale);
  f.chest.rotation.y = walk * sw * 0.16;
  f.chest.rotation.z = 0;
  f.chest.scale.y = 1 + breath * 0.016;
  f.head.rotation.z = walk * 0.08 + dash * 0.4;
  f.head.rotation.y = walk ? -sw * 0.1 : Math.sin(time * 0.7) * 0.12;
  K.walk = walk; K.dash = dash; K.idle = idle; K.sw = sw; K.cw = cw; K.cast = cast;
  K.ease = Math.sin(cast * HALF);
  return K;
}
