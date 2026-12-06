// Mystes: pale scribe in an indigo himation, brazier staff with a blue-white flame, scroll.
import { G, drape, group, lathe, lit, paint, part } from '../../modelkit.js';
import { HALF, brows, detail, figure, gait, grip, setArm, skirt, swaySkirt, trimMetal } from './common.js';

const BOWL = [[0.9, 0], [1.3, 0.8], [3.6, 2], [4.6, 3.6], [4.9, 5], [4.3, 5.2], [3.4, 3.6], [0.01, 3]];
const WRAP = [[4.6, -1.5], [5.2, 1.5], [5.5, 4]];
const CAPE_W = 15, CAPE_H = 29;

export function mystes() {
  const skin = paint('skin', 0xf6eeea), indigo = paint('cloth', 0x343e78), white = paint('linen', 0xe4dcc8);
  const gold = detail(0xc9a23a), hair = paint('fur', 0x1d1a22), leather = paint('leather', 0x8a5a36);
  const paper = paint('linen', 0xe8d49a), clay = paint('rock', 0xb8724a), shade = detail(0x8e7a92);
  const metal = trimMetal(), accent = lit(0xbfe9ff), core = lit(0xffffff);
  const f = figure({ skin, w: 7.6, armR: 2.2, legR: 2.7, chestMat: white, hipMat: white, sole: leather });
  const { torso, chest, head, armL, armR } = f;

  // white tunic to the ankle, indigo himation wrapped over it
  const tunic = skirt(torso, 3.4, white, 'mysTunic', { rx: 4.2, rz: 5, len: 18.5, flare: 0.3, bend: 0.06 });
  const wrap = skirt(torso, 3.8, indigo, 'mysWrap', { rx: 4.9, rz: 5.7, len: 14.5, flare: 0.34, bend: 0.1, hem: gold });
  wrap.right.visible = false; // open on the staff side
  part(torso, lathe('mysWrapTop', WRAP), indigo, [0, 0.4, 0], [1.05, 1, 1.32]);
  part(chest, G.torus, indigo, [0.2, 6, 0], [5.6, 8.6, 9], [1.15, 0, -0.5]);
  part(chest, G.sphere, indigo, [0, 12.2, -5.6], [4.6, 2.8, 4]);
  part(chest, G.sphere, indigo, [2.6, 9, -3.8], [3.4, 3.6, 3.8]);
  part(chest, G.slab, gold, [5.9, 6.6, -0.6], [0.6, 9.4, 1.1], [0.72, 0, 0]);
  const cape = group(chest, -4.4, 12, -1.6);
  const cloth = part(cape, drape('mysCape', CAPE_W, CAPE_H, -0.1, 0.25), indigo, [0, 0, 0], 1, [0, Math.PI, 0]);
  part(cloth, G.slab, gold, [CAPE_H * 0.1 + 0.2, -CAPE_H + 1, 0], [0.9, 1.5, CAPE_W * 1.24]);
  for (const s of [-1, 1]) part(cloth, G.slab, gold, [1.8, -CAPE_H / 2, s * CAPE_W * 0.55], [0.9, CAPE_H * 0.92, 1], [s * -0.105, 0, 0.1]);

  // belt with clay tablets, stylus knife
  part(torso, G.torus, leather, [0, 4.6, 0], [5.2, 6.6, 6], [HALF, 0, 0]);
  for (const z of [0.6, 2.9]) part(torso, G.slab, clay, [5.6, 3, z], [1, 3.2, 2], [0, 0, -0.1]);
  part(torso, G.blade, metal, [5.4, 1.6, -2.6], [0.9, 3.2, 3], [0, HALF, 0.5]);

  // face: black crop, dark-ringed eyes, ash line
  part(head, G.sphere, hair, [-0.6, 7.6, 0], [5.3, 4.9, 5.3]);
  const tufts = [[3.2, 10.6, -1.6, 0.9], [2.4, 11.4, 1.6, 0.5], [-0.6, 12, 0, 0], [-3.6, 10.8, 2, -0.7], [-3.8, 10.4, -2.2, -0.9], [0.6, 10.6, -4.2, 0.2], [0.4, 10.4, 4.2, 0.2], [4.6, 9.4, 2.4, 1.2], [-5.6, 7, 0, -1.5]];
  for (const [x, y, z, r] of tufts) part(head, G.cone, hair, [x, y, z], [1.6, 3.2, 1.6], [z * 0.12, 0, -r]);
  brows(head, 0x1d1a22, 0.3);
  for (const side of [-1, 1]) part(head, G.sphere, shade, [5.15, 5.5, side * 2.1], [0.4, 0.45, 1]);
  part(head, G.slab, detail(0x4a4450), [5.75, 8.4, 0], [0.4, 1.8, 0.5]);

  // brazier staff in the right hand
  const staff = grip(armR);
  part(staff.slide, G.cyl, metal, [0, 9.5, 0], [0.8, 54, 0.8]);
  for (const y of [-12, 2.6, 22, 34]) part(staff.slide, G.sphere, metal, [0, y, 0], [1.3, 1, 1.3]);
  part(staff.slide, G.cone, metal, [0, -19.2, 0], [1, 3.6, 1], [Math.PI, 0, 0]);
  part(staff.slide, lathe('mysBowl', BOWL), metal, [0, 36, 0]);
  part(staff.slide, G.torus, metal, [5.6, 39.6, 0], [1.3, 1.3, 1.3]);
  const fire = group(staff.slide, 0, 40.4, 0);
  const flames = [[0, 0, 3.2, 6.6], [1.4, -0.4, 2, 4.4], [-1.5, 0.6, 2.1, 5]].map(([x, z, r, h]) => part(fire, G.cone, accent, [x, h / 2, z], [r, h, r]));
  part(fire, G.sphere, core, [0, 1.4, 0], [1.9, 2.2, 1.9]);

  // sealed scroll in the left hand
  const scroll = group(armL.end, 0.6, -2, 0);
  part(scroll, G.cyl, paper, [0, 0, 0], [1.9, 11, 1.9], [HALF, 0, 0]);
  for (const s of [-1, 1]) part(scroll, G.cyl, paper, [0.5, 0.2, s * 5.2], [1.2, 1.6, 1.2], [HALF, 0, 0]);
  part(scroll, G.torus, leather, [0, 0, 0], [2, 2, 2]);
  part(scroll, G.sphere, paint('cloth', 0xa8322a), [1.9, 0, 0], 0.9);

  return {
    root: f.root, metal, accent,
    anim(p, time) {
      const k = gait(f, p, time, { stride: 0.55, lean: 0.1 });
      const e = k.ease, bolt = !p.castType || p.castType === 'projectile' || p.castType === 'arc' || p.castType === 'jet' ? e : 0;
      const raise = Math.max(e - bolt, p.channel ? 1 : 0);
      // staff planted upright; thrust forward for bolts, hoisted for rituals
      const pitch = setArm(armR, 0.55 + k.sw * 0.15 * k.walk + bolt * 0.75 + raise * 1.5 - k.dash * 0.5, -0.2, 0.75 - bolt * 0.5 - raise * 0.4);
      staff.rot.rotation.z = -pitch - bolt * 0.95 - k.walk * 0.15 - k.dash * 0.9 + raise * 0.1;
      staff.rot.rotation.x = 0.2 * (1 - raise);
      staff.slide.position.y = bolt * 6 + raise * 3 + k.walk * 2;
      setArm(armL, 0.3 - k.sw * 0.25 * k.walk + raise * 0.9 + bolt * 0.2, 0.15, 1.35 + raise * 0.4);
      armL.root.rotation.y = -0.45;
      scroll.rotation.x = raise * 0.6;
      f.chest.rotation.y += bolt * 0.35;
      f.body.rotation.z += -bolt * 0.12 + raise * 0.08;
      f.head.rotation.z += raise * 0.25;
      if (p.channel && p.castType !== 'jet') f.body.rotation.y = -p.spin;
      swaySkirt(tunic, f, k, time, 0.9);
      swaySkirt(wrap, f, k, time, 0.9);
      cape.rotation.z = -0.03 - k.walk * 0.32 - k.dash * 0.55 + Math.sin(time * 5 + p.walk) * 0.05 * (k.walk + k.dash) + Math.sin(time * 1.6) * 0.015;
      const hot = 1 + e * 0.7 + (p.channel ? 0.4 : 0);
      for (let i = 0; i < 3; i++) {
        const fl = flames[i], w = Math.sin(time * (11 + i * 3) + i * 2);
        fl.scale.y = (i ? 4.6 : 6.6) * hot * (1 + w * 0.16);
        fl.position.y = fl.scale.y / 2;
        fl.rotation.z = w * 0.12 + (k.walk + k.dash) * 0.3;
      }
    },
  };
}
