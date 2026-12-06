// Act II boss: Hades, marble skin, obsidian scale armour, violet robe, bident.
import { G, TAU, drape, eyes, finish, ghost, group, lathe, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, blinkScale, ease, phaseOf, poser } from './common.js';

const ROBE = [[19.5, 0], [18.5, 4], [15.5, 20], [13, 38], [12, 47]];
const SCALES = [[12.4, 0], [14.6, 1.2], [13, 4.4], [15, 5.6], [13.4, 8.8], [15.2, 10], [13.4, 13.4]];
const RAM = [[0, 0, 0], [-5, 4, 2], [-9, 0, 5], [-6, -5, 8], [0, -4, 10], [2, 0, 11]];
// upper lean, R shoulder, R elbow, R out, bident pitch, bident lift, L shoulder, L elbow, L out, twist, head
const POSE = {
  idle: [0, 0.55, 0.9, 0.25, 0, 0, 0.2, 1.1, -0.15, 0, 0],
  volley: [-0.2, 1.35, 0.25, 0.1, 1.45, 0, 0.2, 1.1, -0.15, -0.3, 0.1],
  spiral: [0.05, 2.9, 0.15, 0.1, HALF, 0, 0.9, 0.5, 0.7, 0, -0.1],
  slam: [0.1, 2.3, 0.6, 0.1, 0, 26, 0.3, 1, 0, 0, -0.1],
  nova: [0.1, 2.8, 0.1, 0.5, 0, 14, 1.6, 0.2, 1.2, 0, -0.25],
  cone: [-0.15, 1.2, 0.4, 0.3, 1.35, 0, 0.3, 1, 0, 0, 0.1],
  beam: [-0.15, 1.5, 0.05, 0.05, 1.52, 0, 0.4, 1, 0.2, -0.35, 0.1],
  rain: [0.15, 3, 0.05, 0.1, 0, 10, 0.5, 0.8, 0.5, 0, -0.35],
  summon: [0.05, 0.55, 0.9, 0.25, 0, 0, 2.3, 0.4, 0.5, 0.2, -0.15],
  cast: [-0.05, 0.55, 0.9, 0.25, 0, 0, 1.6, 0.2, 0.1, 0.3, 0],
  wind: [0.15, -0.3, 1.5, 0.3, 1.5, 0, 0.3, 1.1, 0, 0.5, 0.1],
  charge: [-0.35, 1.3, 0.2, 0.1, 1.5, 0, 0.2, 1.1, 0, -0.2, 0.3],
  rest: [-0.25, 0.55, 0.9, 0.25, 0.05, 0, 0.1, 0.6, 0, 0, -0.35],
};

function sprig(parent, mat, at, s, rot) {
  const g = group(parent, at[0], at[1], at[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  g.scale.setScalar(s);
  part(g, G.cyl, mat, [0, 5, 0], [0.4, 11, 0.4]);
  for (let i = 0; i < 4; i++) part(g, G.blade, mat, [0, 3 + i * 2.6, (i % 2 ? 1 : -1) * 2.2], [0.8, 2.6, 2.4], [(i % 2 ? 1 : -1) * 0.7, HALF, 0]);
  part(g, G.blade, mat, [0, 12, 0], [0.8, 3, 2.4], [0, HALF, 0]);
}

function helm(parent, mat, trim, at, s) {
  const g = group(parent, at[0], at[1], at[2]);
  g.scale.setScalar(s);
  part(g, G.dome, mat, [0, 0, 0], [9, 10, 8.6]);
  part(g, G.cyl, mat, [0, -3.4, 0], [9, 7, 8.6]);
  part(g, G.slab, lit(0x08080c), [7.6, -2.4, 0], [3.4, 2.6, 9]);
  part(g, G.slab, mat, [8.4, -4.6, 0], [2.2, 8, 1.8]);
  for (const side of [-1, 1]) part(g, G.slab, mat, [6.6, -8, side * 4.6], [5.6, 6, 2.2], [0, -side * 0.5, 0]);
  part(g, G.arc, trim, [-0.5, 0.5, 0], [9.6, 10.6, 3]);
  return g;
}

export function hades() {
  const root = newRoot(), body = group(root);
  const marble = paint('marble', 0xb0b6bc), armour = paint('scales', 0x3e3e50), robe = paint('cloth', 0x54367c), robe2 = paint('cloth', 0x6a4496);
  const silver = paint('steel', 0xd4d8de), pelt = paint('fur', 0x2c2832), hair = paint('fur', 0x201e28), hornM = paint('bone', 0x5a4e58);
  const bronze = paint('bronze', 0xffffff), shaft = paint('steel', 0x3c3c48), prong = paint('steel', 0xe6ecf0), teal = ghost(0x3fd0c0, 0.4);
  // floor-length robe
  const skirt = group(body);
  part(skirt, lathe('hadesRobe', ROBE), robe, [0, 0, 0], [1, 1, 1.06]);
  part(skirt, G.torus, silver, [0, 3, 0], [18.9, 20, 18.9], [HALF, 0, 0]);
  part(skirt, drape('hadesTab', 13, 42, 0.05, 0.15, 1.2), robe2, [13.6, 47, 0], 1, [0, Math.PI, 0.06]);
  part(skirt, G.slab, silver, [18.4, 6.4, 0], [1, 1.6, 15]);
  sprig(skirt, silver, [18.2, 12, 0], 1.6, [0, 0, -0.14]);
  for (const side of [-1, 1]) {
    sprig(skirt, silver, [12, 8, side * 14.6], 1.5, [0, -side * 0.9, -0.14]);
    part(skirt, G.sphere, marble, [16.6, 2, side * 6.4], [6, 2.6, 4.4]);
  }
  const upper = group(body, 0, 47, 0);
  part(upper, lathe('hadesScales', SCALES), armour, [0, 0, 0], [1, 1, 1.08]);
  part(upper, G.ring, bronze, [0, 13.6, 0], [13.2, 15, 13.2], [HALF, 0, 0]);
  part(upper, G.plate, bronze, [13.4, 13.6, 0], [6.6, 6.6, 8.4], [0, 0, HALF]);
  part(upper, G.torus, bronze, [14.6, 13.6, 0], 3, [0, HALF, 0]);
  const keys = group(upper, 10.5, 10, 11);
  part(keys, G.torus, bronze, [0, -3, 0], 3.4, [0, 0.5, 0]);
  for (let i = 0; i < 2; i++) {
    part(keys, G.cyl, bronze, [i * 2 - 1, -11, i * 1.4], [0.7, 10, 0.7]);
    part(keys, G.slab, bronze, [i * 2, -15, i * 1.4], [3, 2.4, 0.8]);
  }
  part(upper, G.sphere, armour, [0, 25, 0], [13, 15, 17.4]);
  for (let i = 0; i < 3; i++) part(upper, G.torus, armour, [0.5, 19 + i * 5, 0], [13.6 - i * 0.4, 17.9 - i * 0.6, 9], [HALF, 0, 0]);
  part(upper, G.ring, robe2, [0, 25, 0], [14.4, 21, 15], [0.62, 0, 0]);
  part(upper, G.plate, bronze, [7, 37.5, -11], 3.4, [0.5, 0, HALF - 0.6]);
  for (const side of [-1, 1]) part(upper, G.sphere, marble, [0, 35, side * 18.6], 8);
  part(upper, G.dome, armour, [0, 36.5, 18.6], [9, 7, 9], [-0.3, 0, 0]);
  // black ram pelt and cape
  part(upper, G.sphere, pelt, [-4.5, 39, 0], [10, 6.4, 22.5]);
  for (let i = 0; i < 6; i++) part(upper, G.cone, pelt, [-9, 36 - (i % 2) * 2, (i - 2.5) * 7], [3.4, 8, 3.4], [Math.PI, 0, -0.3]);
  const ram = sweep('hadesRam', RAM, [3, 2.8, 2.3, 1.7, 1, 0.3], 8, 20);
  for (const side of [-1, 1]) part(upper, ram, hornM, [-6, 41, side * 16], [1, 1, side]);
  const cape = group(upper, -11, 39, 0);
  part(cape, drape('hadesCape', 36, 80, 0.07, 0.3, 1.3), robe, [0, 0, 0]);
  for (let i = 0; i < 3; i++) sprig(cape, silver, [-3 - i * 3.6 - (i === 2 ? 2 : 0), -34 - i * 17, (i - 1) * 12 * (i === 1 ? 0 : 1) + (i === 1 ? 5 : 0)], 2, [0, Math.PI, 0.12]);
  part(upper, G.cyl, marble, [0.5, 41, 0], [4.4, 6, 4.4]);
  const head = group(upper, 2, 48.5, 0);
  part(head, G.sphere, marble, [0, 0, 0], [7.6, 8.6, 7.4]);
  part(head, G.box, marble, [5, 2.4, 0], [4.4, 2, 10.4]);
  part(head, G.wedge, marble, [7.8, -0.4, 0], [1.7, 5, 1.7], [0, 0, -2.4]);
  const eye = eyes(head, [6.6, 0.8, 0], 0xd8f4ff, 0.9, 2.9);
  part(head, G.dome, hair, [-1.8, 1.6, 0], [8, 8.2, 8]);
  part(head, G.sphere, hair, [-5.4, -6, 0], [5, 13, 8]);
  part(head, G.sphere, hair, [4, -6.4, 0], [4.4, 4.2, 5.8]);
  for (let i = 0; i < 5; i++) part(head, G.sphere, hair, [5.6 - Math.abs(i - 2) * 1.6, -10 + Math.abs(i - 2), (i - 2) * 2.4], 1.9);
  const worn = helm(head, armour, bronze, [0.4, 2.6, 0], 1.02);
  const arm = side => {
    const a = limb(upper, [0, 35, side * 19.4], { mat: marble, len: 19, r: 5.6 }, { mat: marble, len: 18, r: 4.8 });
    part(a.joint, G.taper, armour, [0, -10, 0], [5.8, 11, 5.8], [Math.PI, 0, 0]);
    part(a.joint, G.ring, bronze, [0, -5, 0], [5.4, 5.4, 5.4], [HALF, 0, 0]);
    part(a.end, G.sphere, marble, [0, -2, 0], 5);
    return a;
  };
  const armR = arm(1), armL = arm(-1);
  const carried = helm(armL.end, armour, bronze, [4, -3, 5], 0.86);
  carried.rotation.set(0.3, 0.6, 1.2);
  // bident: prongs on the +Y end
  const bident = group(armR.end, 0, -2, 0);
  part(bident, G.cyl, shaft, [0, 4, 0], [1.7, 100, 1.7]);
  part(bident, G.spike, shaft, [0, -48, 0], [2, 6, 2], [Math.PI, 0, 0]);
  for (const y of [44, 51]) part(bident, G.ring, bronze, [0, y, 0], 2.6, [HALF, 0, 0]);
  part(bident, G.arc, prong, [0, 66, 0], [7, 11, 5], [0, HALF, Math.PI]);
  for (const side of [-1, 1]) part(bident, G.wedge, prong, [0, 77, side * 7], [2.2, 24, 2.2]);
  part(bident, G.octa, bronze, [0, 56, 0], [2.6, 4, 2.6]);
  // the dead who circle him in the last phase
  const dead = group(root);
  const shades = [0, 1, 2, 3, 4].map(() => {
    const g = group(dead);
    part(g, G.sphere, teal, [0, 0, 0], [4, 5, 4]);
    part(g, G.cone, teal, [-5, -1, 0], [3, 12, 3], [0, 0, -HALF - 0.3]);
    return g;
  });
  const veil = part(root, G.capsule, teal, [0, 55, 0], [24, 36, 24]);
  veil.castShadow = false;
  const pose = poser(POSE);
  let size = 1;
  return finish(root, [marble, armour, robe, robe2], (e, rig) => {
    const t = e.anim, s = e.state, m = rig.move, ph = phaseOf(e), p = pose(s === 'chase' ? 'idle' : s, ease(e, 0.15));
    let A = p[1], B = p[2], P = p[4], lift = p[5], yaw = 0, lean = p[0];
    if (s === 'slam') { const f = (e.st * 1.25) % 1; if (f < 0.4) { lift = -4; A = 1.5; B = 0.9; lean = -0.2; } }
    if (s === 'spiral') yaw = t * 8;
    if (s === 'cone') yaw = Math.sin(t * 5) * 1.1;
    if (s === 'volley') { const f = Math.max(0, Math.sin(t * 9)); A += f * 0.3; B -= f * 0.2; }
    // helm of invisibility: the body thins away from the head down and returns
    const vis = blinkScale(e);
    size += ((ph >= 2 ? 1.14 : 1) - size) * ease(e, 0.05);
    body.scale.set(size * (0.35 + vis * 0.65), size * vis, size * (0.35 + vis * 0.65));
    body.visible = vis > 0.04;
    veil.visible = vis < 0.98;
    veil.scale.set(24 * (1.1 - vis * 0.6), 36 * (0.4 + vis * 0.6), 24 * (1.1 - vis * 0.6));
    veil.position.y = 55 * (0.4 + vis * 0.6);
    teal.opacity = vis < 0.98 ? 0.55 * (1 - vis) + 0.12 : 0.4;
    body.position.y = Math.abs(Math.sin(t * 5)) * 1.4 * m;
    skirt.rotation.z = -m * 0.05 + Math.sin(t * 1.4) * 0.012;
    upper.rotation.z = lean + Math.sin(t * 1.3) * 0.015 - m * 0.05;
    upper.rotation.y = p[9] + (s === 'cone' ? Math.sin(t * 5) * 0.4 : 0);
    upper.scale.y = 1 + Math.sin(t * 1.8) * 0.012;
    cape.rotation.z = 0.12 - lean + m * 0.22 + Math.sin(t * 1.6) * 0.03;
    keys.rotation.z = Math.sin(t * 3) * 0.15 + m * Math.sin(t * 10) * 0.3;
    head.rotation.z = p[10];
    head.rotation.y = -p[9] * 0.8 + Math.sin(t * 0.6) * 0.12;
    armR.root.rotation.set(-p[3], 0, A);
    armR.joint.rotation.z = B;
    // keep the butt of the bident on the ground
    const hand = 82 + 19 * (1 - Math.cos(lean + A)) + 18 * (1 - Math.cos(lean + A + B)) - 37;
    const sink = Math.cos(P) > 0.3 ? Math.max(-14, (53 * Math.cos(P) - hand) / Math.cos(P)) : 0;
    bident.rotation.set(0, yaw, -P - (lean + A + B));
    bident.position.y = -2 + lift + sink;
    armL.root.rotation.set(p[8], 0, p[6]);
    armL.joint.rotation.z = p[7];
    const helmed = ph >= 1;
    worn.visible = helmed; carried.visible = !helmed;
    const stare = (helmed ? 1.5 : 0.9) + ph * 0.2;
    eye[0].scale.setScalar(stare); eye[1].scale.setScalar(stare);
    dead.visible = ph >= 2 || s === 'summon';
    for (let i = 0; i < shades.length; i++) {
      const a = t * 1.6 + (i / shades.length) * TAU, g = shades[i];
      g.position.set(Math.cos(a) * 34, 34 + i * 12 + Math.sin(t * 2 + i) * 6, Math.sin(a) * 34);
      g.rotation.y = -a - HALF;
    }
  });
}
