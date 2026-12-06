// Lerna marsh: Lernaean spawn (swamp serpent) and Stymphalian bronze bird.
import { G, chain, drape, fan, finish, group, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, PI, clamp01, ease, wing } from './common.js';

const COIL = Array.from({ length: 13 }, (_, i) => {
  const a = (i / 12) * 3.2 * PI, r = 15 - i * 0.7;
  return [Math.cos(a) * r, 3 + i * 0.45, Math.sin(a) * r];
});
const COIL_R = [0.5, 2.6, 4, 4.6, 4.8, 4.8];
const NECK_CURL = [0, -0.15, -0.25, -0.3, -0.35, -0.45];
const BIRD_NECK = [1.5, -0.35, 0.25, -0.5];

export const LERNA = {
  // Rearing swamp snake: yellow-ringed coils, shovel head, orange frill that flares to spit.
  marshserpent() {
    const root = newRoot(), body = group(root);
    const scales = paint('scales', 0x3c6e4e), ring = paint('scales', 0xc8b23e), belly = paint('scales', 0xdadcc6), frill = paint('skin', 0xea6c2a);
    const back = paint('scales', 0x2c5038), scute = paint('rock', 0xa07e52), tooth = paint('bone', 0xf6f0de), weed = paint('cloth', 0x4c7e36);
    part(body, sweep('serpCoil', COIL, COIL_R, 10, 44), scales, [0, 0, 0]);
    for (const [i, r] of [[4, 3.6], [7, 4.7], [10, 5]]) {
      const a = (i / 12) * 3.2 * PI;
      part(body, G.torus, ring, COIL[i], r * 1.08, [0, -a, 0]);
    }
    part(body, drape('serpWeed', 3, 8, 0.1, 0.5, 0.5), weed, [9, 8.6, 9], 1, [0, 0.8, 0]);
    part(body, G.sphere, scales, [-5, 8, -3.6], 5.2);
    const neck = chain(body, [-5, 8.4, -3.6], 6, 6, 4.7, 3.3, scales);
    neck.joints.forEach((j, i) => {
      const r = 4.7 - i * 0.28;
      part(j, G.sphere, belly, [3, -r * 0.3, 0], [4.6, r * 0.82, r * 0.8]);
      if (i % 2 === 1) part(j, G.torus, ring, [2, 0, 0], r * 1.07, [0, HALF, 0]);
    });
    part(neck.joints[1], drape('serpWeed2', 3, 9, 0.1, 0.5, 0.5), weed, [3, 0, 4.6], 1, [0, 0, HALF]);
    const hoods = [-1, 1].map(side => {
      const g = group(neck.joints[4], 0, 0.6, side * 1.4);
      g.rotation.x = side * HALF;
      fan(g, [0, 0, 0], frill, 6, 14, 6.6, 2.3, 0.25);
      fan(g, [-0.5, 0, -side * 0.9], back, 6, 15.4, 7.4, 2.4, 0.25);
      return g;
    });
    const head = group(neck.tip);
    part(head, G.box, scales, [4.6, 0, 0], [10.4, 3.8, 8]);
    part(head, G.slab, scute, [5.2, 2.1, 0], [12, 1.3, 9.4]);
    part(head, G.slab, scute, [1.4, 2.9, 0], [4, 1.2, 6]);
    for (const side of [-1, 1]) {
      part(head, G.sphere, lit(0xf2d03a), [6.4, 0.8, side * 3.9], 0.95);
      part(head, G.wedge, tooth, [8.6, -2.3, side * 2.6], [0.7, 2.6, 0.7], [PI, 0, 0]);
      part(head, G.wedge, tooth, [5.6, -2.2, side * 3.2], [0.6, 2, 0.6], [PI, 0, 0]);
    }
    const jaw = group(head, 0.6, -1.6, 0);
    part(jaw, G.box, belly, [4.6, -0.8, 0], [9.6, 1.8, 7.2]);
    part(jaw, G.slab, lit(0xb04a6a), [4.8, 0.2, 0], [8.4, 0.4, 5.8]);
    for (const side of [-1, 1]) part(jaw, G.wedge, tooth, [8, 1, side * 2.4], [0.6, 2, 0.6]);
    const tongue = group(jaw, 8, 0.4, 0);
    const purple = lit(0x9a44c0);
    part(tongue, G.cyl, purple, [3, 0, 0], [0.45, 6, 0.8], [0, 0, HALF]);
    for (const side of [-1, 1]) part(tongue, G.cyl, purple, [7, 0, side * 0.8], [0.35, 3, 0.4], [0, side * -0.5, HALF]);
    let aim = 0;
    return finish(root, [scales, belly], (e, rig) => {
      const t = e.anim, s = e.state;
      aim = ease(aim, s === 'aim', 0.25);
      const spit = s === 'aim' ? clamp01(1 - e.st / 0.12) : 0;
      body.rotation.y = Math.sin(t * 7) * 0.16 * rig.move;
      body.position.x = Math.sin(t * 7 + 1) * 1.2 * rig.move;
      neck.root.rotation.z = 1.9 + aim * 0.45 - spit * 0.75 + Math.sin(t * 1.5) * 0.06 - rig.move * 0.25;
      neck.root.rotation.y = Math.sin(t * 1.1) * 0.15;
      for (let i = 1; i < 6; i++) {
        neck.joints[i].rotation.z = NECK_CURL[i] * (1 - aim * 0.25 + spit * 0.4);
        neck.joints[i].rotation.y = Math.sin(t * 2 + i * 0.8) * 0.1 * (1 + rig.move);
      }
      head.rotation.z = -0.4 - aim * 0.3 + spit * 0.35;
      jaw.rotation.z = -(0.12 + aim * 0.65 + Math.max(0, Math.sin(t * 1.3)) * 0.1);
      const flare = 0.55 + aim * 0.6 + Math.sin(t * 3) * 0.03;
      hoods[0].scale.setScalar(flare); hoods[1].scale.setScalar(flare);
      tongue.scale.x = 0.25 + Math.max(0, Math.sin(t * 6)) * 0.75 * (1 - aim);
    });
  },

  // Crane-sized wading bird plated in razor bronze feathers with a spearhead beak.
  stymphalian() {
    const root = newRoot(), body = group(root, 0, 18, 0);
    const bronze = paint('bronze', 0xffffff), verd = paint('steel', 0x4f8f78), beak = paint('gold', 0xffffff), shank = paint('bronze', 0xa89888), claw = paint('steel', 0xd8dce4);
    const legs = [-1, 1].map(side => {
      const l = limb(root, [-1, 15.5, side * 3], { mat: bronze, len: 7, r: 1.3 }, { mat: shank, len: 8.4, r: 0.8 });
      const foot = group(l.end);
      for (let i = -1; i <= 1; i++) part(foot, G.cone, claw, [2.4, 0.3, i * 1.5], [0.6, 4.6, 0.6], [0, i * -0.4, -HALF]);
      part(foot, G.cone, claw, [-1.4, 0.3, 0], [0.55, 2.6, 0.55], [0, 0, HALF]);
      return { root: l.root, joint: l.joint, foot };
    });
    part(body, G.sphere, bronze, [0, 0, 0], [9, 6.2, 6.2], [0, 0, 0.25]);
    for (let i = 0; i < 6; i++) part(body, G.blade, i % 3 === 1 ? verd : bronze, [5 - i * 2.7, 5.4 - i * 0.75, 0], [3.6, 3, 6], [HALF, 0, 0]);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) part(body, G.blade, i === 1 ? verd : bronze, [4 - i * 3.4, -1 - i * 0.4, side * 5.9], [3.8, 2.6, 4], [0, side * -0.2, -0.3]);
    part(body, G.sphere, verd, [6.4, -1.4, 0], [3.4, 3.4, 4]);
    const tailBase = group(body, -8, 0.6, 0);
    tailBase.rotation.z = PI + 0.5;
    const tail = fan(tailBase, [0, 0, 0], bronze, 5, 13, 3.6, 0.9, 0.1);
    tail.root.rotation.set(HALF, 0, -0.45);
    const neck = chain(body, [6, 3, 0], 4, 5, 2.3, 1.5, bronze);
    neck.joints.forEach((j, i) => part(j, G.blade, i % 2 ? verd : bronze, [2.6, 1.6 - i * 0.2, 0], [2.6, 1.2, 4.4], [0, 0, 0.3]));
    const head = group(neck.tip);
    part(head, G.sphere, bronze, [1.4, 0, 0], [3.1, 2.6, 2.6]);
    for (let i = 0; i < 3; i++) part(head, G.wedge, verd, [-0.6 - i * 0.9, 1.8 + i * 0.5, 0], [0.8, 3.4, 0.8], [0, 0, 0.7 + i * 0.25]);
    part(head, G.wedge, beak, [10, -0.3, 0], [1.4, 13.6, 1.4], [0, 0, -HALF]);
    for (const side of [-1, 1]) part(head, G.sphere, lit(0xe02f2f), [2.8, 0.8, side * 2.2], 0.8);
    const wings = [-1, 1].map(side => wing(body, [2, 3.6, side * 5.2], side, { mat: bronze, cover: verd, bone: bronze, span: 8, nIn: 4, lenIn: 11, nOut: 5, lenOut: 15, width: 3.6 }));
    let aim = 0;
    return finish(root, [bronze, verd], (e, rig) => {
      const t = e.anim, s = e.state, gait = t * 14;
      aim = ease(aim, s === 'aim', 0.28);
      const fling = s === 'aim' ? clamp01(1 - e.st / 0.12) : 0;
      legs.forEach((l, i) => {
        const d = i ? -1 : 1, sw = d * Math.sin(gait) * rig.move, lift = Math.max(0, d * Math.cos(gait)) * rig.move;
        l.root.rotation.z = 0.5 + sw * 0.6 + lift * 0.5;
        l.joint.rotation.z = -0.9 - lift * 0.8;
        l.foot.rotation.z = 0.4 - sw * 0.6 + lift * 0.3;
      });
      body.position.y = 18 + Math.abs(Math.cos(gait)) * 1.2 * rig.move + Math.sin(t * 2) * 0.3;
      body.rotation.z = aim * 0.25 - fling * 0.3;
      const bob = Math.sin(gait * 2) * 0.12 * rig.move;
      for (let i = 0; i < 4; i++) neck.joints[i].rotation.z = BIRD_NECK[i] + (i === 0 ? aim * 0.3 + bob + Math.sin(t * 1.4) * 0.05 : i === 3 ? -aim * 0.2 : 0);
      head.rotation.z = -1 - aim * 0.1 - bob + fling * 0.3;
      head.rotation.y = Math.sin(t * 2.2) > 0.6 ? 0.5 : 0;
      wings.forEach((w, i) => {
        const side = i ? 1 : -1, shiver = Math.sin(t * 5 + i) * 0.04;
        w.flap.rotation.x = -side * (0.5 + shiver + aim * 0.3 - fling * 0.3);
        w.plane.rotation.z = 0.2 - aim * 1.2 - fling * 0.5;
        w.hand.rotation.z = 0.35 - aim * 0.35;
      });
      tail.root.scale.y = 1 + aim * 0.5;
    });
  },
};
