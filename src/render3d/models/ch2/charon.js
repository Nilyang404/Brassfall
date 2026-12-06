// Act II boss: Charon the ferryman, long black oar and green ship lantern.
import { G, drape, finish, glass, group, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, blinkScale, claws, ease, flame, flicker, phaseOf, poser, stride } from './common.js';

const BEARD = [[0, 0, 0], [2, -6, 0], [1.5, -14, 0], [3, -22, 0], [2, -29, 0]];
// torso lean, R shoulder, R elbow, R out, oar pitch, L shoulder, L elbow, L out, head, crouch
const POSE = {
  idle: [-0.4, 1.0, 1.15, 0.25, 1.08, 0.25, 0.5, 0.25, 0.3, 0],
  volley: [-0.25, 0.5, 0.9, 0.3, 0.6, 1.55, 0.2, 0.1, 0.2, 0],
  spiral: [-0.1, 2.85, 0.15, 0.1, HALF, 0.4, 0.8, 0.5, 0.1, 0],
  slam: [-0.15, 2.5, 0.3, 0.1, 2.7, 0.3, 0.6, 0.4, 0, 0],
  nova: [-0.05, 0.5, 1, 0.5, 0.5, 3, 0.1, 0.1, -0.2, 0],
  cone: [-0.5, 1.2, 0.3, 0.2, 1.5, 0.2, 0.9, 0.5, 0.35, 2],
  beam: [-0.2, 0.4, 1, 0.3, 0.5, 1.6, 0, 0, 0.15, 1],
  rain: [-0.1, 1.9, 0.6, 0.2, 0.25, 2.8, 0.2, 0.2, -0.3, 0],
  summon: [-0.3, 1.5, 0.9, 0.2, 0.2, 1.9, 0.9, 0.6, 0.1, 0],
  cast: [-0.2, 0.6, 0.9, 0.3, 0.7, 2.4, 0.3, 0.1, 0, 0],
  wind: [-0.6, -0.2, 1.4, 0.3, 1.45, 0.4, 1, 0.4, 0.5, 6],
  charge: [-0.65, 0.9, 0.5, 0.15, 1.45, 0.5, 1, 0.3, 0.75, 3],
  rest: [-0.8, 1.6, 0.9, 0.2, 0.3, 0.1, 0.3, 0.2, -0.2, 5],
};

export function charon() {
  const root = newRoot(), body = group(root);
  const skin = paint('skin', 0x7e7c80), shade = paint('skin', 0x58565c), cloak = paint('cloth', 0xa8702e), cap = paint('cloth', 0x6e685c);
  const beardM = paint('fur', 0x8e8e8c), wood = paint('wood', 0x56505a), iron = paint('steel', 0x5a5a62), silver = paint('steel', 0xc9cdd2);
  const bronze = paint('bronze', 0xffffff);
  const legs = [-1, 1].map(side => {
    const l = limb(body, [-3, 43, side * 7], { mat: skin, len: 21, r: 3.6 }, { mat: skin, len: 21, r: 2.8 });
    part(l.joint, G.sphere, shade, [1, 0, 0], 3.6);
    l.foot = group(l.end);
    part(l.foot, G.sphere, skin, [3.4, 1.4, 0], [8, 2.2, 4]);
    claws(l.foot, shade, 3, 3, 0.9, 1.9, 1.4, [8.4, 1.8, 0]);
    return l;
  });
  // coin skirt hangs plumb from the hips
  const skirt = group(body, -1, 43, 0);
  part(skirt, drape('charLoin', 15, 26, 0.05, 0.2, 1), cloak, [6.4, 1, 0], 1, [0, Math.PI, 0]);
  part(skirt, drape('charLoinB', 15, 20, 0.08, 0.2, 1), cloak, [-6.6, 1, 0]);
  part(skirt, G.ring, iron, [0, 1, 0], [7.6, 9.6, 7.6], [HALF, 0, 0]);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - (row > 2 ? 2 : 0); i++) {
    const z = (i - (row > 2 ? 1 : 2)) * 3.7 + (row % 2) * 1.8 - 0.9;
    part(skirt, G.plate, silver, [8.4 + row * 0.5, -3 - row * 5, z], 2.4, [0, 0, HALF]);
  }
  const torso = group(body, -3, 43, 0);
  part(torso, G.sphere, skin, [0, 2, 0], [6.4, 6, 9]);
  part(torso, G.cyl, skin, [0, 8, 0], [4.4, 8, 6]);
  part(torso, G.sphere, skin, [0, 18, 0], [8, 11, 11]);
  for (let i = 0; i < 3; i++) part(torso, G.torus, shade, [0.6, 12.5 + i * 4, 0], [8.2 - i * 0.3, 11.2 - i * 0.2, 5], [HALF, 0, 0]);
  for (const side of [-1, 1]) part(torso, G.sphere, shade, [0, 26, side * 12], 4.2);
  part(torso, G.ring, cloak, [0, 17, 0], [9.6, 15, 10.5], [0.55, 0, 0]);
  part(torso, G.dome, cloak, [-2, 26.5, -5], [8.4, 5, 9.6], [0.3, 0, 0.25]);
  const cape = group(torso, -8.4, 29, 0);
  part(cape, drape('charCloak', 27, 46, 0.08, 0.3, 1.1), cloak, [0, 0, 0]);
  for (let i = 0; i < 5; i++) part(cape, G.blade, cloak, [-4.2, -47 + (i % 2) * 4, (i - 2) * 6.6], [1.6, 7, 7], [0, HALF, (i - 2) * 0.1]);
  part(torso, G.cyl, skin, [3, 28, 0], [2.6, 6, 2.6], [0, 0, -0.5]);
  const head = group(torso, 6, 32, 0);
  part(head, G.sphere, skin, [0, 0, 0], [5.6, 6.4, 5.4]);
  part(head, G.box, skin, [3.6, 1.8, 0], [3.6, 1.8, 7.4]);
  part(head, G.wedge, skin, [5.6, -0.6, 0], [1.3, 4.4, 1.3], [0, 0, -2.3]);
  const eye = [-1, 1].map(side => {
    part(head, G.sphere, lit(0x0c120e), [4.5, 0.7, side * 2.3], [1, 1.2, 1.5]);
    return flame(head, [5, 0.7, side * 2.3], 0.9, 3.4, 0x7dff9a, 0xe4ffd0);
  });
  part(head, G.cone, cap, [-0.8, 9.5, 0], [6.4, 12, 6.4], [0, 0, 0.16]);
  part(head, G.ring, cap, [-0.2, 4.2, 0], [5.9, 5.7, 5.9], [HALF, 0.1, 0]);
  for (const side of [-1, 1]) part(head, G.sphere, beardM, [-1.4, -2, side * 4.6], [2.6, 5.4, 1.8]);
  const beard = part(head, sweep('charBeard', BEARD, [3.6, 3.1, 2.2, 2.5, 0.5]), beardM, [3.8, -4, 0]);
  part(head, G.sphere, beardM, [4.2, -3.6, 0], [2.6, 2.4, 4.6]);
  const arm = side => {
    const a = limb(torso, [1, 25, side * 12.6], { mat: skin, len: 20, r: 2.8 }, { mat: skin, len: 20, r: 2.3 });
    part(a.joint, G.sphere, shade, [-0.8, 0, 0], 2.9);
    part(a.end, G.sphere, skin, [0, -1.6, 0], [3.4, 3.6, 3]);
    return a;
  };
  const armR = arm(1), armL = arm(-1);
  // oar: blade on the -Y end, gripped a third of the way down
  const oar = group(armR.end, 0, -1.6, 0);
  part(oar, G.cyl, wood, [0, -1, 0], [1.4, 92, 1.4]);
  part(oar, G.sphere, wood, [0, 45.5, 0], 2.4);
  part(oar, G.slab, wood, [0, -60, 0], [2.2, 28, 10]);
  part(oar, G.wedge, wood, [0, -77, 0], [1.6, 7, 6.6], [Math.PI, 0, 0]);
  for (const y of [-47.5, -72]) part(oar, G.slab, iron, [0, y, 0], [2.9, 2.2, 10.7]);
  part(oar, G.ring, cloak, [0, -42, 0], 2, [HALF, 0, 0]);
  // lantern hangs plumb from the left hand
  const lantern = group(armL.end, 0, -2, 0);
  part(lantern, G.torus, bronze, [0, -3, 0], 2.6, [0, HALF, 0]);
  part(lantern, G.cone, bronze, [0, -7, 0], [5.4, 4, 5.4]);
  part(lantern, G.cyl, bronze, [0, -18.6, 0], [5.4, 1.6, 5.4]);
  part(lantern, G.spike, bronze, [0, -21, 0], [2.4, 3.6, 2.4], [Math.PI, 0, 0]);
  for (let i = 0; i < 4; i++) part(lantern, G.cyl, bronze, [Math.cos(i * HALF + 0.78) * 4.4, -13.5, Math.sin(i * HALF + 0.78) * 4.4], [0.6, 9.6, 0.6]);
  part(lantern, G.cyl, glass(0x7dff9a, 0.3), [0, -13.5, 0], [4.2, 9, 4.2]).castShadow = false;
  const wick = flame(lantern, [0, -17, 0], 2.4, 6.5, 0x7dff9a, 0xe4ffd0);
  const halo = part(lantern, G.sphere, glass(0x7dff9a, 0.16), [0, -13.5, 0], 9);
  halo.castShadow = false;
  const pose = poser(POSE);
  return finish(root, [skin, cloak], (e, rig) => {
    const t = e.anim, s = e.state, m = rig.move, ph = phaseOf(e), g = t * 6.4;
    const p = pose(s === 'chase' ? 'idle' : s, ease(e, 0.16));
    let lean = p[0] - ph * 0.04 + Math.sin(t * 1.5) * 0.03 - m * 0.1, A = p[1], P = p[4], yaw = 0, lift = 0;
    if (s === 'slam') { const f = (e.st * 1.25) % 1; if (f < 0.4) { A = 1.2; P = 1.35; lean = -0.7; } }
    if (s === 'spiral') yaw = t * 9;
    if (s === 'cone') yaw = Math.sin(t * 6) * 1.2;
    if (s === 'summon') lift = Math.abs(Math.sin(t * 6)) * 6;
    if (s === 'chase' || s === 'idle') { A += Math.sin(g) * 0.2 * m; P += Math.sin(g) * 0.12 * m + Math.max(0, (e.fireT || 0) - 0.6) * 1.4; }
    stride(legs, g, m, 0.5, 0.7, 0.25 + p[9] * 0.06, -0.5 - p[9] * 0.12);
    for (const l of legs) l.foot.rotation.z = -(l.root.rotation.z + l.joint.rotation.z) * 0.8;
    body.position.y = Math.abs(Math.cos(g)) * 2.6 * m - p[9] * 1.6 - 0.5;
    body.scale.setScalar(blinkScale(e));
    if (ph > 1) body.position.x = Math.sin(t * 31) * 0.5;
    torso.rotation.z = lean;
    torso.rotation.y = s === 'cone' ? Math.sin(t * 6) * 0.4 : 0;
    skirt.rotation.z = -m * 0.12 + Math.sin(t * 2.1) * 0.03;
    cape.rotation.z = 0.3 - lean * 0.4 + m * 0.2 + Math.sin(t * 1.9) * 0.04;
    head.rotation.z = p[8] + Math.sin(t * 1.2) * 0.05;
    head.rotation.y = Math.sin(t * 0.7) * 0.2;
    beard.rotation.z = -lean - p[8] - 0.1 + Math.sin(t * 2.2) * 0.07;
    armR.root.rotation.set(-p[3], 0, A);
    armR.joint.rotation.z = p[2];
    // keep the blade out of the ground
    const hand = body.position.y + 43 + 25 * Math.cos(lean) - 20 * Math.cos(lean + A) - 20 * Math.cos(lean + A + p[2]);
    const sink = Math.cos(P) > 0.2 ? Math.max(0, 81 * Math.cos(P) - hand) / Math.cos(P) : 0;
    oar.rotation.set(0, yaw, P - (lean + A + p[2]));
    oar.position.y = -1.6 + lift + sink;
    armL.root.rotation.set(p[7], 0, p[5]);
    armL.joint.rotation.z = p[6];
    lantern.rotation.z = -(lean + p[5] + p[6]) + Math.sin(t * 2.4) * 0.1 + m * Math.sin(g) * 0.15;
    const lit2 = s === 'nova' || s === 'beam' || s === 'volley' || s === 'cast' || s === 'rain' ? 1 : 0;
    const k = 1 + ph * 0.35 + lit2 * (0.9 + Math.sin(t * 24) * 0.25);
    flicker(wick, t, k);
    halo.scale.setScalar(9 * (0.7 + k * 0.3) + Math.sin(t * 5) * 0.6);
    eye.forEach(f => flicker(f, t, 1 + ph * 0.5 + lit2 * 0.5));
  });
}
