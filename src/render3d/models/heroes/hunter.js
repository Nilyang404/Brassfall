// Huntress: one-shoulder deerskin chiton, wolf pelt, braid, recurve bow and quiver.
import { G, chain, group, lathe, lit, paint, part } from '../../modelkit.js';
import { HALF, brows, figure, tube, gait, setArm, skirt, swaySkirt, trimMetal } from './common.js';

const BODICE = [[4.1, -2], [4, 1], [4.8, 5], [5.1, 8.4], [4.6, 9.6]];
const BOW = [[1.6, -16, 0], [-0.8, -14, 0], [-3, -9.5, 0], [-1.6, -4.5, 0], [0, 0, 0], [-1.6, 4.5, 0], [-3, 9.5, 0], [-0.8, 14, 0], [1.6, 16, 0]];
const TIP_X = 1.6, TIP_Y = 16, DRAW = 11;

export function hunter() {
  const skin = paint('skin', 0xc8a488), deer = paint('leather', 0xd6a878), fur = paint('fur', 0x8a8a84), furDark = paint('fur', 0x55554f);
  const leather = paint('leather', 0x8a5a36), hair = paint('fur', 0x2a1e1a), wood = paint('wood', 0xf0dcb8);
  const fletch = paint('feather', 0xb8402a), bronze = paint('bronze', 0xfff2dc), steel = paint('steel', 0xdfe6f0);
  const string = lit(0xd8cdb0), metal = trimMetal(), accent = lit(0xbfe9ff);
  const f = figure({ skin, w: 6.7, female: true, armR: 1.95, legR: 2.75, sole: leather, hipMat: deer });
  const { torso, chest, head, legs, armL, armR } = f;

  // strapped sandals to the knee
  for (const l of legs) for (const y of [-2.4, -5, -7.6]) part(l.joint, G.torus, leather, [0, y, 0], [2.5, 2.5, 2.5], [HALF + 0.35, 0, 0]);

  // chiton: bodice with a single left strap, panelled skirt
  part(chest, lathe('hunBodice', BODICE), deer, [0, 0, 0], [1.05, 1, 1.18]);
  part(chest, G.sphere, deer, [0.6, 10.6, -3.2], [4.1, 3.2, 3.3], [0.5, 0, 0]);
  part(chest, G.box, deer, [0.3, 12.3, -4.6], [5.2, 1.5, 3], [-0.2, 0, 0]);
  const dress = skirt(torso, 3.4, deer, 'hunSkirt', { rx: 4.3, rz: 4.8, len: 12.5, flare: 0.3 });
  part(dress.front.children[0], G.blade, deer, [1.6, -12.6, -3.4], [1, 3.4, 9], [0.3, 0, 0]);
  part(dress.back.children[0], G.blade, deer, [1.5, -12.6, 2.6], [1, 3, 8], [-0.3, 0, 0]);
  part(torso, G.cyl, leather, [0, 4, 0], [4.6, 3, 5.2]);
  part(torso, G.cyl, metal, [4.6, 4, 0], [1.5, 0.8, 1.5], [0, 0, HALF]);
  // hunting knife on the right hip
  const knife = group(torso, 1, 2.6, 5.5);
  knife.rotation.z = -0.5;
  part(knife, G.box, leather, [0, -3.4, 0], [1.9, 6.8, 1.1]);
  part(knife, G.cyl, wood, [0, 1.5, 0], [0.7, 2.6, 0.7]);
  part(knife, G.sphere, metal, [0, 3, 0], 0.9);

  // bracers
  for (const a of [armL, armR]) {
    part(a.joint, G.taper, bronze, [0, -3.9, 0], [2.5, 5.2, 2.5], [Math.PI, 0, 0]);
    part(a.joint, G.torus, metal, [0, -1.4, 0], [2.5, 2.5, 2.5], [HALF, 0, 0]);
  }

  // wolf pelt over the left shoulder
  const pelt = group(chest, -0.6, 12.4, -5.6);
  pelt.scale.setScalar(0.9);
  part(pelt, G.sphere, fur, [0, 0.4, 0], [5.2, 3, 4.4]);
  part(pelt, G.sphere, fur, [-3.6, -3.4, 0.8], [3.2, 5.2, 4]);
  part(pelt, G.sphere, fur, [4.4, 0.6, 0.6], [2.5, 2.2, 2.3]);
  part(pelt, G.cone, furDark, [6.8, 0.2, 0.6], [1.3, 2.8, 1.3], [0, 0, -HALF]);
  part(pelt, G.sphere, lit(0x17121a), [8.1, 0.2, 0.6], 0.55);
  for (const s of [-1, 1]) part(pelt, G.cone, furDark, [3.6, 2.8, 0.6 + s * 1.4], [0.9, 2.2, 0.9]);
  const tail = part(pelt, G.cone, furDark, [-5.4, -8, 0.8], [1.5, 6, 1.5], [0, 0, Math.PI - 0.3]);
  part(pelt, G.sphere, furDark, [2.6, -3.6, -1.4], [1.2, 2.6, 1.2]);

  // broken crescent amulet
  part(chest, G.arc, metal, [4.4, 11.6, 0], [2.4, 2.2, 2.4], [Math.PI, HALF, 0]);
  part(chest, G.gem, accent, [5, 9.5, 0], 0.8);

  // hair: braided crown, bun and a hanging braid
  part(head, G.sphere, hair, [-0.5, 7, 0], [5.3, 5.2, 5.2]);
  part(head, G.torus, hair, [-0.4, 9.6, 0], [4.4, 4.4, 6.5], [HALF, 0.3, 0]);
  part(head, G.sphere, hair, [-5, 7.6, 0], 2.9);
  brows(head, 0x2a1e1a, 0.15);
  const braid = chain(head, [-6.6, 6, 0], 5, 2.5, 1.5, 0.9, hair);
  part(braid.tip, G.cone, hair, [0.9, 0, 0], [0.9, 2.4, 0.9], [0, 0, -HALF]);
  part(braid.tip, G.torus, metal, [-0.2, 0, 0], [1, 1, 1], [0, HALF, 0]);
  for (const side of [-1, 1]) part(head, G.torus, metal, [0.6, 3.6, side * 5.2], [0.8, 0.8, 0.8], [0, HALF, 0]);

  // quiver on the back with red-fletched arrows
  const quiver = group(chest, -5.6, 6.5, 2.4);
  quiver.rotation.set(0.35, 0, 0.3);
  part(quiver, G.cyl, leather, [0, 0, 0], [2.4, 15, 2.4]);
  part(quiver, G.torus, metal, [0, 7.4, 0], [2.5, 2.5, 2.5], [HALF, 0, 0]);
  part(quiver, G.sphere, leather, [0, -7.5, 0], 2.4);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26, x = Math.cos(a) * 1.1, z = Math.sin(a) * 1.1;
    part(quiver, G.cyl, wood, [x, 9.5, z], [0.3, 6, 0.3]);
    part(quiver, G.blade, fletch, [x, 11.6, z], [1.3, 2.6, 5], [0, a, 0]);
  }
  part(chest, G.torus, leather, [0, 6.6, 0], [5.2, 7, 5.2], [1.2, 0, -0.45]);

  // recurve bow in the left hand; string in two halves so it can be drawn
  const bow = group(armL.end, 0.2, -1.7, 0);
  part(bow, tube('hunBow', BOW, [0.6, 0.95, 1.25, 1.3, 1.4, 1.3, 1.25, 0.95, 0.6]), wood, [0, 0, 0]);
  part(bow, G.cyl, leather, [0, 0, 0], [1.9, 4.4, 1.9]);
  for (const s of [-1, 1]) part(bow, G.torus, metal, [-2.9, s * 9.5, 0], [1.7, 1.7, 1.7], [HALF, 0, 0]);
  const strings = [1, -1].map(s => {
    const pivot = group(bow, TIP_X, s * TIP_Y, 0);
    part(pivot, G.cyl, string, [0, -s * 0.5, 0], [0.22, 1, 0.22]);
    return pivot;
  });
  const arrow = group(bow, 0, 0, 0);
  part(arrow, G.cyl, wood, [9, 0, 0], [0.32, 18, 0.32], [0, 0, HALF]);
  part(arrow, G.wedge, steel, [19, 0, 0], [1.1, 3.4, 0.6], [0, 0, -HALF]);
  part(arrow, G.blade, fletch, [1.6, 0, 0], [2.4, 1.3, 4]);

  return {
    root: f.root, metal, accent,
    anim(p, time) {
      const k = gait(f, p, time, { stagger: 0.14, lean: 0.2 });
      const e = k.ease, aim = Math.max(e, p.channel ? 1 : 0), rest = 1 - aim;
      // bow arm straight out, string hand back to the cheek
      const pitch = setArm(armL, (0.25 - k.sw * 0.5 * k.walk - k.dash * 0.8) * rest + aim * 1.5, 0.12 * rest, 0.45 * rest + aim * 0.06);
      bow.rotation.z = -pitch + (0.5 + k.walk * 0.3 + k.dash * 0.6) * rest;
      bow.rotation.x = 0.3 * rest;
      setArm(armR, (k.sw * 0.6 * k.walk - k.dash * 0.9) * rest + aim * 1.25, -0.1 + aim * 0.3, 0.3 * rest + k.walk * 0.4 + aim * 2.1);
      const pull = Math.max(0, k.cast - 0.62) / 0.38, d = DRAW * pull * pull;
      const len = Math.sqrt(d * d + TIP_Y * TIP_Y), ang = Math.atan2(d, TIP_Y);
      strings[0].rotation.z = -ang; strings[1].rotation.z = ang;
      strings[0].scale.y = strings[1].scale.y = len;
      arrow.visible = pull > 0.02;
      arrow.position.x = TIP_X - d;
      f.chest.rotation.y -= aim * 0.3;
      f.head.rotation.y += aim * 0.3;
      f.body.rotation.z += aim * 0.05;
      if (p.channel) f.body.rotation.y = -p.spin;
      swaySkirt(dress, f, k, time);
      const lag = k.walk * 0.25 + k.dash * 0.5;
      braid.root.rotation.z = -HALF - 0.25 + lag + Math.sin(time * 2.2) * 0.04;
      for (let i = 1; i < braid.joints.length; i++) {
        braid.joints[i].rotation.z = 0.06 + lag * 0.35 + Math.sin(time * 6 - i * 0.8) * 0.07 * (k.walk + k.dash);
        braid.joints[i].rotation.y = Math.sin(time * 4.4 - i * 0.7) * 0.08 * (1 + k.walk * 2);
      }
      tail.rotation.x = Math.sin(time * 6) * 0.2 * (k.walk + k.dash);
      quiver.rotation.z = 0.3 + Math.sin(p.walk * 2) * 0.05 * k.walk;
    },
  };
}
