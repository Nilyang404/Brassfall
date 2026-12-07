// Shared hero anatomy, cloth and gait. Heroes face +X; left is -Z, right is +Z.
import * as THREE from 'three';
import { G, drape, eyes, group, lathe, newRoot, paint, part, sweep } from '../../modelkit.js';
import { bindSkeleton, bone, boneLimb } from '../../anim/skeleton.js';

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
  const root = newRoot(), body = bone(root, 'root');
  const { skin, w = 9.5, female = false, scale = 1.2 } = o;
  const lr = o.legR || (female ? 3 : 3.5), ar = o.armR || (female ? 2.2 : 2.9);
  const torso = bone(body, 'hips', 0, HIP_Y, 0);
  const legs = [-1, 1].map(side => {
    const s = side < 0 ? 'L' : 'R';
    const l = boneLimb(torso, [0, 0, side * (female ? 3.3 : 3.9)], [`thigh.${s}`, `shin.${s}`, `foot.${s}`], { mat: o.thighMat || skin, len: THIGH, r: lr }, { mat: o.shinMat || skin, len: SHIN, r: lr * 0.78 });
    part(l.end, G.box, skin, [1.9, -1.1, 0], [6.8, 2.7, lr * 1.2]);
    if (o.sole) {
      part(l.end, G.slab, o.sole, [1.9, -2.3, 0], [7.6, 0.9, lr * 1.36]);
      part(l.end, G.torus, o.sole, [2.6, -0.9, 0], [lr * 0.66, 1.9, 1.6], [0, HALF, 0]);
    }
    return l;
  });
  part(torso, G.sphere, o.hipMat || skin, [0, 0.4, 0], [4.9, 4.6, w * 0.74]);
  const spine = bone(torso, 'spine', 0, 2.2, 0);
  const chest = bone(spine, 'chest', 0, 2.3, 0);
  part(chest, lathe(female ? 'heroChestF' : 'heroChestM', female ? CHEST_F : CHEST_M), o.chestMat || skin, [0, 0, 0], [1, 1, (w - ar * 0.5) / (female ? 4.9 : 6)]);
  const arms = [-1, 1].map(side => {
    const s = side < 0 ? 'L' : 'R';
    const shoulder = bone(chest, `shoulder.${s}`, 0, 11.2, side * (w - 2));
    const a = boneLimb(shoulder, [0, 0, side * 2], [`upperArm.${s}`, `lowerArm.${s}`, `hand.${s}`], { mat: o.armMat || skin, len: 8, r: ar }, { mat: skin, len: 7.5, r: ar * 0.86 });
    a.shoulder = shoulder;
    a.hand = part(a.end, G.sphere, skin, [0.2, -1.7, 0], [ar * 0.9, ar, ar * 0.82]);
    part(a.end, G.sphere, skin, [1.6, -1.2, -side * 0.6], ar * 0.42);
    a.socket = bone(a.end, `socket.${s}`, 0.2, -1.7, 0);
    return a;
  });
  const neck = bone(chest, 'neck', 0.4, 13, 0);
  const head = bone(neck, 'head', 0, 1.2, 0);
  const hs = o.headScale || 1;
  head.scale.setScalar(hs);
  part(head, G.cyl, skin, [0, 0.6, 0], [2.1, 2.8, 2.1]);
  part(head, G.sphere, skin, [0.6, 6.2, 0], female ? [5, 5.4, 4.9] : [5.2, 5.6, 5.1]);
  part(head, G.sphere, skin, [1.7, 3.7, 0], female ? [3.6, 3, 3.5] : [3.9, 3.3, 4]);
  part(head, G.sphere, skin, [4.9, 4.9, 0], [1.3, 1.2, 1.1]);
  for (const side of [-1, 1]) part(head, G.sphere, skin, [0.2, 5.4, side * 5], [1.1, 1.5, 0.7]);
  eyes(head, [5.2, 6.4, 0], 0x17121a, 0.8, 2.1);
  body.scale.setScalar(scale);
  const { skeleton, bones } = bindSkeleton(body);
  return { root, body, torso, chest, head, legs, arms, armL: arms[0], armR: arms[1], scale, skeleton, bones };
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

/** A hand-held weapon on the hand's socket bone (the animator aims the socket): { rot, slide }. */
export function grip(arm) {
  return { rot: arm.socket, slide: group(arm.socket) };
}
