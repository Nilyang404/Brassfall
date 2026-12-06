// Hierophant: gaunt shaved priest, scale cuirass, oxhide apron, machaira and chained censer.
import { G, chain, drape, ghost, group, lathe, lit, paint, part } from '../../modelkit.js';
import { HALF, brows, detail, figure, gait, grip, setArm, skirt, swaySkirt, trimMetal } from './common.js';

const CENSER = [[0.01, -4.6], [1.9, -4.4], [1.1, -3.6], [1.3, -2.8], [3.6, -1.8], [4.5, -0.4], [4.6, 0.3], [3.9, 0.5], [0.01, 0.2]];
const BLADE = [[0.01, 0], [1.1, 0.4], [1.5, 3], [2.6, 6.5], [3, 9.5], [2, 12.6], [0.01, 15]];
const PUFFS = 5;

export function hierophant() {
  const skin = paint('skin', 0xdcc4b4), robe = paint('linen', 0xc4b89c), robeDark = paint('linen', 0x9a8e74);
  const scale = paint('scales', 0xd09a56), hide = paint('leather', 0x6a4630), beard = paint('fur', 0xb6b2a8);
  const wool = paint('fur', 0x9a7a52), blood = detail(0x8a2424), steel = paint('steel', 0xdfe6f0);
  const wood = paint('wood', 0x8a6a4a), bronze = paint('bronze', 0xfff2dc), shade = detail(0x7a6258);
  const metal = trimMetal(), accent = lit(0xff8a3a), smoke = ghost(0x8b7fa0, 0.42);
  const f = figure({ skin, w: 7.8, armR: 2.3, legR: 2.8, chestMat: scale, hipMat: robe, sole: hide, scale: 1.3, headScale: 0.9 });
  const { torso, chest, head, armL, armR } = f;

  // smoke-stained robe, oxhide apron front and back
  const gown = skirt(torso, 3.4, robe, 'hieGown', { rx: 4.3, rz: 5.2, len: 19, flare: 0.3, bend: 0.06 });
  const apron = part(gown.front, drape('hieApron', 8.4, 14.5, -0.09, 0.12), hide, [0.9, 0.4, 0]);
  for (const [z, l] of [[-3, 2.6], [0.4, 3.6], [3.2, 2.2]]) part(apron, G.blade, hide, [1.4, -14.6, z], [0.9, l, 8], [0, 0, 0]);
  part(gown.back, drape('hieApronB', 9, 7, -0.1, 0.2), hide, [-0.9, 0.4, 0], 1, [0, Math.PI, 0]);
  part(gown.back.children[0], G.sphere, robeDark, [0.9, -15, 2], [0.5, 3.4, 3.2]);
  part(gown.front.children[0], G.sphere, robeDark, [0.9, -16, 4.4], [0.5, 2.6, 2.4]);
  for (const a of [armL, armR]) part(a.root, G.flare, robe, [0, -2.8, 0], [3.5, 5.6, 3.5], [Math.PI, 0, 0]);

  // scale cuirass: skirt of scales, layered pauldrons
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    part(chest, G.sphere, scale, [Math.cos(a) * 4.9, -1.6 - (i % 2) * 0.9, Math.sin(a) * 6.4], [1.4, 1.9, 1.6]);
  }
  for (const side of [-1, 1]) {
    part(chest, G.slab, bronze, [0, 13.2, side * 6.2], [7.4, 1.5, 5.8], [side * 0.5, 0, 0]);
    part(chest, G.slab, bronze, [0, 11.6, side * 8.7], [6.6, 1.4, 4.4], [side * 1, 0, 0]);
    for (const x of [-2.6, 2.6]) part(chest, G.sphere, detail(0xe0a850), [x, 14.2, side * 5.6], 0.7);
  }
  part(chest, G.torus, robe, [0, 13.4, 0], [3.4, 4.6, 3.4], [HALF, 0, 0]);
  // chain belt and blood bowl
  part(torso, G.torus, metal, [0, 4.4, 0], [5.3, 6.6, 5.3], [HALF, 0, -0.08]);
  const bowl = group(torso, 5.6, 2.4, 3.6);
  part(bowl, G.dome, metal, [0, 0, 0], [2.6, 2.2, 2.6], [Math.PI, 0, 0]);
  part(bowl, G.disc, blood, [0, 0.1, 0], 2.2);

  // shaved head, sunken eyes, grey beard, torn wool infula
  part(head, G.sphere, beard, [3.6, 2.6, 0], [2.6, 2.8, 3.2]);
  part(head, G.cone, beard, [4, 0.4, 0], [1.9, 3.4, 2.2], [0, 0, Math.PI - 0.2]);
  part(head, G.slab, beard, [5.5, 4, 0], [0.8, 0.8, 2.6]);
  brows(head, 0xb6b2a8, 0.4);
  for (const side of [-1, 1]) {
    part(head, G.sphere, shade, [4.9, 6.3, side * 2.1], [0.9, 1.1, 1.5]);
    part(head, G.sphere, shade, [3.6, 4.2, side * 3.4], [1, 1.5, 0.8]);
  }
  part(head, G.ring, wool, [0.4, 8.8, 0], [4.9, 4.9, 4.4], [HALF, 0.12, 0]);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.4;
    part(head, G.sphere, wool, [0.4 + Math.cos(a) * 5, 8.9 + (i % 2) * 0.5, Math.sin(a) * 5], 1.25);
  }
  const ribbon = part(group(head, -4.6, 8.4, 1.6), drape('hieRibbon', 2, 7, -0.1, 0), wool, [0, 0, 0], 1, [0, Math.PI, 0]).parent;

  // oath scars around both forearms
  for (const a of [armL, armR]) for (const y of [-1.8, -3.4, -5]) part(a.joint, G.torus, blood, [0, y, 0], [2.05, 2.05, 2.05], [HALF + 0.25, 0, 0]);

  // machaira in the right hand (blade along +Y of the grip)
  const knife = grip(armR);
  part(knife.slide, G.cyl, wood, [0, 0, 0], [0.9, 5, 0.9]);
  part(knife.slide, G.sphere, metal, [0, -3, 0], 1.3);
  part(knife.slide, G.slab, metal, [0, 2.8, 0], [3.6, 1.1, 1.6]);
  part(knife.slide, lathe('hieBlade', BLADE, 10), steel, [0.9, 3.2, 0], [1.25, 1, 0.22]);
  part(knife.slide, G.slab, blood, [1.6, 10, 0], [0.5, 5, 0.8], [0, 0, -0.1]);

  // censer: counter-rotated pivot, chain, bowl with ember and smoke
  const hang = group(armL.end, 0.2, -2.4, 0);
  const links = chain(hang, [0, 0, 0], 5, 2.3, 0.45, 0.45, metal);
  links.root.rotation.order = 'YZX';
  const pot = group(links.tip);
  pot.rotation.z = HALF;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    part(pot, G.cyl, metal, [Math.cos(a) * 2, -2.4, Math.sin(a) * 2], [0.3, 5.2, 0.3], [Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72]);
  }
  part(pot, G.torus, metal, [0, 0, 0], [0.9, 0.9, 0.9]);
  part(pot, lathe('hieCenser', CENSER), bronze, [0, -5, 0]);
  part(pot, G.torus, metal, [0, -4.8, 0], [4.5, 4.5, 4.5], [HALF, 0, 0]);
  const ember = part(pot, G.sphere, accent, [0, -4.5, 0], [2.9, 1.2, 2.9]);
  const puffs = [];
  for (let i = 0; i < PUFFS; i++) { const m = part(pot, G.sphere, smoke, [0, 0, 0], 1); m.castShadow = false; puffs.push(m); }

  return {
    root: f.root, metal, accent,
    anim(p, time) {
      const k = gait(f, p, time, { stride: 0.6, lean: 0.1, spread: 0.05 });
      const e = k.ease, whirl = p.channel ? 1 : 0, type = p.castType;
      const fling = type === 'lob' || type === 'nova' || type === 'boomerang' || type === 'orb' ? e : 0, cut = fling ? 0 : e;
      // knife arm: held low, chopped forward and down
      const kp = setArm(armR, 0.3 + k.sw * 0.35 * k.walk + cut * 1.15 - k.dash * 0.7, -0.15, 0.55 - cut * 0.3 + k.walk * 0.3);
      knife.rot.rotation.z = -kp - 1.9 - cut * 0.5 + k.dash * 0.5;
      f.chest.rotation.y += cut * 0.5 - fling * 0.4;
      f.body.rotation.z += -cut * 0.16;
      // censer arm: hangs at the side, flung forward, whirled overhead while channelling
      const cp = setArm(armL, 0.4 - k.sw * 0.25 * k.walk + fling * 1 + whirl * 2.4, 0.3 * (1 - whirl), 0.5 - whirl * 0.3);
      hang.rotation.z = -cp;
      const sway = Math.sin(time * 2.6) * 0.1 + k.sw * 0.3 * k.walk - k.dash * 0.9 + fling * 1.5;
      links.root.rotation.y = whirl ? -p.spin : 0;
      links.root.rotation.z = whirl ? -0.28 : -HALF + sway;
      for (let i = 1; i < links.joints.length; i++) links.joints[i].rotation.z = whirl ? 0.05 : -sway * 0.16 + Math.sin(time * 2.6 - i * 0.5) * 0.03;
      pot.rotation.z = HALF + (whirl ? 0 : sway * 0.4);
      ember.scale.y = 1.2 * (1 + Math.sin(time * 9) * 0.2 + whirl * 0.5 + e * 0.4);
      for (let i = 0; i < PUFFS; i++) {
        const t = (time * 0.55 + i / PUFFS) % 1, m = puffs[i], drift = whirl ? 9 : 2.5;
        m.position.set(Math.sin(time * 1.3 + i * 2) * 1.2 - (whirl ? 0 : sway * 6) * t, -4 + t * (whirl ? 3 : 15), Math.cos(i * 2.4) * 1.5 * t + (whirl ? -drift * t : 0));
        m.scale.setScalar((1 + t * 2.6) * (1 - t * 0.35));
        m.visible = t < 0.92;
      }
      swaySkirt(gown, f, k, time, 0.9);
      ribbon.rotation.z = -0.1 - k.walk * 0.5 - k.dash * 0.9 + Math.sin(time * 4) * 0.08;
    },
  };
}
