// Hoplite: Corinthian helm with a red crest, muscle cuirass, aspis and dory.
import { G, fan, group, lathe, lit, paint, part } from '../../modelkit.js';
import { HALF, detail, figure, gait, grip, setArm, skirt, swaySkirt, trimMetal } from './common.js';

const ASPIS = [[0.01, 3], [4, 2.7], [8, 1.8], [11, 0.6], [12.6, 0.3], [12.6, -0.5], [0.01, -0.5]];
const HELM = [[5.9, -2.2], [6.1, 0], [6, 2.6], [5, 5], [3, 6.3], [0.01, 6.7]];

export function hoplite() {
  const skin = paint('skin', 0xc4a08a), bronze = paint('bronze', 0xfff2dc), linen = paint('linen', 0xcdbf9f);
  const leather = paint('leather', 0x8a5a36), crestMat = paint('fur', 0x8e2424), wood = paint('wood', 0xd8c4a8);
  const steel = paint('steel', 0xdfe6f0), face = paint('cloth', 0xb8683a), dark = paint('cloth', 0x221a18);
  const metal = trimMetal(), accent = lit(0x3fd0c0), stud = detail(0xd9a441), slit = detail(0x1a1416), scratch = detail(0xc8ccd4);
  const f = figure({ skin, w: 10.2, armR: 3.1, legR: 3.7, chestMat: bronze, hipMat: linen, sole: leather });
  const { torso, chest, head, legs, armL, armR } = f;

  // greaves and sandal straps
  for (const l of legs) {
    part(l.joint, G.taper, bronze, [0.5, -5, 0], [3.5, 8.8, 3.5], [Math.PI, 0, 0]);
    part(l.joint, G.sphere, metal, [1.9, -0.6, 0], [2.2, 2.6, 2.7]);
    part(l.joint, G.torus, leather, [0, -7.4, 0], [3.3, 3.3, 3.3], [HALF, 0, 0]);
  }

  // muscle cuirass
  for (const side of [-1, 1]) {
    part(chest, G.sphere, bronze, [4.2, 8.6, side * 3.3], [2.6, 2.7, 3.5]);
    part(chest, G.sphere, bronze, [4.3, 4.4, side * 1.9], [1.8, 1.5, 1.9]);
    part(chest, G.sphere, bronze, [4, 1.8, side * 1.8], [1.7, 1.4, 1.8]);
    part(chest, G.box, leather, [0, 12.6, side * 6.6], [8.4, 1.6, 3.8], [side * 0.25, 0, 0]);
    part(chest, G.sphere, stud, [4, 12.4, side * 6.4], 0.9);
  }
  part(chest, G.torus, metal, [0, -0.6, 0], [5.3, 8.4, 5.3], [HALF, 0, 0]);
  part(chest, G.torus, metal, [0, 13.3, 0], [3.6, 5, 3.6], [HALF, 0, 0]);
  part(chest, G.torus, leather, [0.2, 6.4, 0], [6.6, 10.4, 6.6], [1.2, 0, 0.5]);
  // lightning burn
  part(chest, G.slab, accent, [5.9, 9.6, 1.4], [0.5, 3.4, 0.7], [0.5, 0, -0.15]);
  part(chest, G.slab, accent, [6.1, 7, 0.2], [0.5, 3.2, 0.7], [-0.6, 0, 0]);
  part(chest, G.slab, accent, [5.8, 4.6, 1.2], [0.5, 2.6, 0.6], [0.7, 0, 0.1]);

  // kilt and pteryges
  const kilt = skirt(torso, 3.6, linen, 'hopKilt', { rx: 4.9, rz: 6.6, len: 9.6, flare: 0.35 });
  const strip = (pivot, z) => {
    part(pivot.children[0], G.slab, leather, [0.9, -4.6, z], [0.9, 8.6, 2.5]);
    part(pivot.children[0], G.sphere, stud, [1.5, -7.6, z], 0.8);
  };
  for (const z of [-5.4, -1.8, 1.8, 5.4]) { strip(kilt.front, z); strip(kilt.back, z); }
  for (const z of [-2.6, 2.6]) { strip(kilt.left, z); strip(kilt.right, z); }
  part(torso, G.cyl, leather, [0, 3.4, 0], [5.4, 2, 7.6]);
  part(torso, G.sphere, metal, [5.4, 3.4, 0], [1, 1.6, 1.8]);
  // xiphos on the left hip
  const sword = group(torso, -1.5, 2.6, -7.8);
  sword.rotation.z = 0.5;
  part(sword, G.box, leather, [0, -5, 0], [2.2, 10, 1.3]);
  part(sword, G.cyl, wood, [0, 2, 0], [0.8, 3, 0.8]);
  part(sword, G.box, metal, [0, 0.4, 0], [3.6, 1, 1.5]);
  part(sword, G.sphere, metal, [0, 3.8, 0], 1.1);

  // helmet
  part(head, lathe('hopHelm', HELM), bronze, [0.4, 5.6, 0], [1, 1, 0.97]);
  part(head, G.slab, bronze, [6.3, 4.6, 0], [1.1, 4.4, 1.3]);
  for (const side of [-1, 1]) {
    part(head, G.slab, bronze, [4.6, 2.5, side * 2.9], [3.6, 4.6, 2.6], [0, side * -0.5, 0.12]);
    part(head, G.slab, slit, [5.5, 6.3, side * 2.2], [1.2, 1.7, 2.6]);
  }
  part(head, G.flare, bronze, [-2.6, 2.2, 0], [5.6, 2.8, 5.6], [0, 0, -0.3]);
  part(head, G.arc, metal, [0.2, 7.2, 0], [6.4, 5.6, 5]);
  part(head, G.slab, dark, [3.4, 10.6, -3], [0.5, 3.2, 0.5], [0.5, 0, 0.5]);
  const crest = fan(head, [0.2, 7.2, 0], crestMat, 11, 10.8, 3.8, 2.75, -0.42);
  crest.root.rotation.z = 0.32;

  // aspis on the left forearm
  const shield = group(armL.joint, 0, -4.4, -3);
  part(shield, lathe('aspis', ASPIS, 26), bronze, [0, 0, 0], 1, [-HALF, 0, 0]);
  part(shield, G.plate, leather, [0, 0, 0.1], [12.2, 6, 12.2], [HALF, 0, 0]);
  part(shield, G.plate, face, [0, 0, -1.3], [10.4, 12, 10.4], [HALF, 0, 0]);
  part(shield, G.torus, metal, [0, 0, -0.4], 12.4);
  part(shield, G.blade, dark, [0, 0.4, -2.9], [2.4, 4.6, 2]);
  part(shield, G.sphere, dark, [0.8, 5.2, -2.8], [1.4, 1.4, 0.6]);
  for (const s of [-1, 1]) part(shield, G.blade, dark, [s * 4.2, 1.6, -2.7], [4.4, 2.2, 2], [0, 0, s * 0.55]);
  part(shield, G.slab, scratch, [0.4, 0.6, -3.3], [0.7, 9, 0.5], [0, 0, 0.9]);
  part(shield, G.slab, scratch, [-0.4, 0.2, -3.3], [0.6, 7, 0.5], [0, 0, -0.7]);

  // dory in the right hand
  const spear = grip(armR);
  part(spear.slide, G.cyl, wood, [0, 9.5, 0], [0.9, 56, 0.9]);
  part(spear.slide, G.wedge, steel, [0, 42.6, 0], [2.4, 10, 1.3]);
  part(spear.slide, G.cyl, metal, [0, 37, 0], [1.3, 2.6, 1.3]);
  part(spear.slide, G.wedge, metal, [0, -19.6, 0], [1.3, 3.2, 1.3], [Math.PI, 0, 0]);
  part(spear.slide, G.cyl, leather, [0, 0, 0], [1.15, 4, 1.15]);

  return {
    root: f.root, metal, accent,
    anim(p, time) {
      const k = gait(f, p, time, { spread: 0.12, stagger: 0.12 });
      const e = k.ease, type = p.castType, bash = type === 'slam' ? e : 0, butt = type === 'nova' ? e : 0;
      const thrust = bash || butt ? 0 : e, spin = p.channel ? 1 : 0;
      // spear arm: carried upright, levelled to thrust
      const az = k.sw * 0.3 * k.walk + 0.25 + thrust * 1.25 + butt * 0.9 - k.dash * 0.6 - spin * 0.2;
      const el = 0.5 - thrust * 0.42 + butt * 0.5 + k.dash * 0.5;
      const pitch = setArm(armR, az, -0.22 - spin * 1.1, el);
      const level = Math.max(thrust, spin, k.dash * 0.8, k.walk * 0.22);
      spear.rot.rotation.z = -HALF * level - pitch;
      spear.rot.rotation.x = 0.22 * (1 - level);
      spear.slide.position.y = thrust * 9 - butt * 6;
      // shield arm
      setArm(armL, 0.35 - k.sw * 0.2 * k.walk + bash * 0.95, 0.2, 1.25 - bash * 0.5);
      armL.root.rotation.y = -0.4 + bash * 0.4 - thrust * 0.2;
      f.chest.rotation.y += thrust * 0.45 - bash * 0.55;
      f.body.rotation.z += -thrust * 0.16 - bash * 0.14;
      f.body.position.y -= butt * 2.4;
      if (spin) f.body.rotation.y = -p.spin;
      swaySkirt(kilt, f, k, time);
      crest.root.rotation.x = Math.sin(time * 6 + p.walk) * 0.05 * (1 + k.walk * 2);
      for (let i = 0; i < crest.feathers.length; i++) crest.feathers[i].rotation.y = Math.sin(time * 5 - i * 0.6) * 0.07 * (1 + k.walk + k.dash * 2) + k.dash * 0.1;
    },
  };
}
