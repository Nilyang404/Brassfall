// Rhapsode: teal peplos, grey travelling cloak, auburn curls, tortoise-shell lyre.
import { G, drape, group, lathe, lit, paint, part } from '../../modelkit.js';
import { HALF, brows, detail, figure, tube, gait, setArm, skirt, swaySkirt, trimMetal } from './common.js';

const FOLD = [[4, -3.2], [5.2, -2.4], [5.3, 0], [4.4, 2]];
const HORN = [[0, 0, 0], [-1.4, 4, 0], [-2.6, 8, 0], [-2, 12, 0], [-0.4, 14.4, 0], [-1.6, 15.8, 0]];
const CLOAK_W = 15, CLOAK_H = 18;

export function rhapsode() {
  const skin = paint('skin', 0xfbeae0), teal = paint('cloth', 0x3a98a0), tealDark = paint('cloth', 0x2a7078);
  const grey = paint('cloth', 0x9a968e), hair = paint('fur', 0xb04a22), shell = paint('scales', 0xb08a5a);
  const wood = paint('wood', 0xfff0d0), bone = paint('bone', 0xe6dcc2), leather = paint('leather', 0x8a5a36);
  const straw = paint('linen', 0xc2a25c), blackHair = lit(0x1c1418);
  const metal = trimMetal(), accent = lit(0x9fe8f0);
  const f = figure({ skin, w: 7, female: true, armR: 2, legR: 2.8, chestMat: teal, hipMat: teal, scale: 1.14, headScale: 1.04 });
  const { torso, chest, head, legs, armL, armR } = f;

  // peplos: long panelled skirt, overfold, short sleeves, shell brooches
  const gown = skirt(torso, 3.4, teal, 'rhaGown', { rx: 4.2, rz: 5, len: 19, flare: 0.32, bend: 0.07 });
  part(gown.front.children[0], G.slab, tealDark, [0.6, -9.6, -1.6], [0.6, 17.6, 1], [0.03, 0, -0.07]);
  part(gown.front.children[0], G.slab, tealDark, [0.6, -9.6, 2.2], [0.6, 17.6, 1], [-0.03, 0, -0.07]);
  part(chest, lathe('rhaFold', FOLD), teal, [0, 1, 0], [1.02, 1, 1.26]);
  part(torso, G.torus, leather, [0, 4.6, 0], [4.3, 5.4, 4.3], [HALF, 0, 0]);
  for (const a of [armL, armR]) part(a.root, G.flare, teal, [0, -2.4, 0], [3, 5, 3], [Math.PI, 0, 0]);
  for (const side of [-1, 1]) {
    part(chest, G.dome, metal, [3.3, 11.8, side * 4.4], [1.7, 0.9, 1.7], [0, 0, -1.1]);
    part(chest, G.sphere, accent, [3.9, 12, side * 4.4], 0.55);
  }

  // cloak, collar roll and the petasos hat slung on the back
  part(chest, G.torus, grey, [-0.6, 12.9, 0], [5.6, 7.4, 9], [HALF, 0.2, 0]);
  const cloak = group(chest, -4.2, 12.6, 0);
  part(cloak, drape('rhaCloak', CLOAK_W, CLOAK_H, -0.12, 0.2), grey, [0, 0, 0], 1, [0, Math.PI, 0]);
  const hat = group(cloak, -2.4, -4.6, 0);
  hat.rotation.z = 0.1;
  part(hat, G.plate, straw, [0, 0, 0], [7.6, 9, 7.6], [0, 0, HALF]);
  part(hat, G.dome, straw, [-0.4, 0, 0], [3.6, 3.2, 3.6], [0, 0, HALF]);
  part(hat, G.torus, leather, [-0.7, 0, 0], [3.6, 3.6, 3.6], [0, HALF, 0]);

  // auburn curls, half loose
  part(head, G.sphere, hair, [-0.8, 7.2, 0], [5.3, 5.1, 5.3]);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 1.6 + (i % 4) * 1.2, y = 11.8 - r * 0.6;
    part(head, G.sphere, hair, [-0.4 + Math.cos(a) * r, y, Math.sin(a) * r], 1.9);
  }
  part(head, G.sphere, hair, [-4.8, 9, 0], 3);
  brows(head, 0x8a3a1c, 0.05);
  const locks = [[1.6, -5], [1.6, 5], [-3.4, -4], [-3.4, 4], [-5.4, 0]].map(([x, z]) => {
    const g = group(head, x, 7, z);
    part(g, G.sphere, hair, [0, -1.6, 0], 1.7);
    part(g, G.sphere, hair, [-0.3, -4, 0], 1.5);
    part(g, G.sphere, hair, [0.1, -6.2, 0], 1.25);
    return g;
  });
  for (const side of [-1, 1]) part(head, G.sphere, detail(0xb08a9a), [5, 5.5, side * 2.1], [0.6, 0.6, 1.1]);

  // aulos, waterskin, ankle bells
  const flute = group(torso, 1.6, 2, 5.6);
  flute.rotation.z = -0.7;
  for (const z of [0, 1.1]) part(flute, G.cyl, wood, [0, -3, z], [0.5, 10, 0.5]);
  part(torso, G.sphere, leather, [-2, 0.6, -5.8], [2.4, 3.2, 2]);
  for (const l of legs) {
    part(l.end, G.torus, leather, [0, 0.8, 0], [2.3, 2.3, 2.3], [HALF, 0, 0]);
    part(l.end, G.sphere, metal, [0.4, 0.4, l === legs[0] ? -2.9 : 2.9], 1.1);
  }

  // seven-string lyre cradled on the left; one string is black hair
  const lyre = group(chest, 4.8, 3.4, -6.2);
  lyre.scale.setScalar(1.3);
  part(lyre, G.sphere, shell, [0, 0, -0.6], [5.2, 4.8, 2.6]);
  part(lyre, G.plate, wood, [0, 0, 0.8], [4.6, 5, 4.2], [HALF, 0, 0]);
  for (const s of [-1, 1]) {
    part(lyre, tube(`rhaHorn${s}`, HORN.map(([x, y, z]) => [x * s, y, z]), [1.2, 1.1, 1, 0.9, 0.8, 0.6]), wood, [s * 3.6, 2.6, 0.4]);
    part(lyre, G.sphere, metal, [s * 5.4, 16.6, 0.4], 0.8);
  }
  part(lyre, G.cyl, bone, [0, 16.6, 0.4], [0.9, 11.5, 0.9], [0, 0, HALF]);
  part(lyre, G.slab, bone, [0, -1.4, 1.6], [5.4, 0.8, 0.8]);
  const strings = [];
  for (let i = 0; i < 7; i++) strings.push(part(lyre, G.cyl, i === 4 ? blackHair : accent, [(i - 3) * 0.78, 7.6, 1.5], [0.2, 18, 0.2]));
  const plectrum = part(armR.end, G.blade, bone, [1.6, -3.6, 0], [1.4, 2.6, 4], [0, 0, 0.3]);

  return {
    root: f.root, metal, accent,
    anim(p, time) {
      const k = gait(f, p, time, { stride: 0.55, lean: 0.1 });
      const play = Math.max(k.ease, p.channel ? 1 : 0), strum = Math.sin(time * (p.channel ? 26 : 34));
      lyre.rotation.set(0.12 + play * 0.1, 1.05, -0.3 + Math.sin(p.walk) * 0.03 * k.walk);
      lyre.position.y = 3.4 + play * 1.6;
      setArm(armL, 0.55 + play * 0.1, 0.1, 1.45);
      armL.root.rotation.y = -0.3;
      // plectrum hand sweeps across the strings
      const reach = Math.max(play, k.idle * 0.75);
      setArm(armR, (k.sw * 0.5 * k.walk - k.dash * 0.8) * (1 - reach) + reach * (0.9 + strum * play * 0.16), 0.1 + reach * 0.7, 0.35 + reach * 0.9 + strum * play * 0.2);
      armR.root.rotation.y = reach * 0.5;
      plectrum.rotation.x = strum * play * 0.6;
      f.chest.rotation.y += play * 0.12 + (p.channel ? Math.sin(time * 3) * 0.12 : 0);
      f.chest.rotation.z = play * 0.06;
      f.head.rotation.x = -0.12 - play * 0.1;
      f.head.rotation.z += -0.06 + play * 0.14;
      f.body.position.y += p.channel ? Math.sin(time * 6) * 0.5 : 0;
      for (let i = 0; i < 7; i++) strings[i].position.z = 1.5 + Math.sin(time * 60 + i * 1.9) * 0.22 * play;
      swaySkirt(gown, f, k, time, 0.9);
      cloak.rotation.z = -0.04 - k.walk * 0.4 - k.dash * 0.6 + Math.sin(time * 5.4 + p.walk) * 0.06 * (k.walk + k.dash) + Math.sin(time * 1.5) * 0.02;
      for (let i = 0; i < locks.length; i++) {
        locks[i].rotation.z = -k.walk * 0.3 - k.dash * 0.7 + Math.sin(time * 3.1 + i) * 0.05 + Math.sin(p.walk * 2 + i) * 0.1 * k.walk;
        locks[i].rotation.x = Math.sin(time * 2.3 + i * 1.7) * 0.05;
      }
    },
  };
}
