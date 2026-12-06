// Medusa: weary priestess torso on a long serpent tail, living snake hair, bone bow, vestigial wings.
import { G, TAU, chain, drape, eyes, finish, glass, group, lathe, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, PI, arm, clamp01, ease, mix, wing } from './common.js';

const RISE = [[-3, 5, 0], [3, 9, 0], [5, 18, 0], [2, 27, 0], [0, 34, 0]];
const RISE_BELLY = RISE.map(([x, y, z]) => [x + 2.4, y, z]);
const SKIRT = [[8.6, -18], [7.6, -10], [6.3, -3], [5.5, 1]];
const BODICE = [[5.2, 0], [4.4, 4], [5.6, 10], [6, 13], [4.4, 16], [2, 17.2], [0.01, 17.6]];
const BOW = [[-4, -20, 0], [2.5, -11, 0], [0, 0, 0], [2.5, 11, 0], [-4, 20, 0]];
const TAIL_REST = [0, 0.5, 0.45, -0.3, -0.65, -0.55, 0.2, 0.55, 0.5];
const RAISE = { summon: 1, cast: 1, nova: 1, rain: 1, spiral: 1, beam: 1 };

export const MEDUSA = {
  medusa() {
    const root = newRoot(), body = group(root);
    const skin = paint('skin', 0x8caa9a), scale = paint('scales', 0x94733e), belly = paint('scales', 0xe0c880), snake = paint('scales', 0x48a65a);
    const bronze = paint('bronze', 0xffffff), gold = paint('gold', 0xffffff), linen = paint('linen', 0xeae4d4), bone = paint('bone', 0xdccca4);
    const tail = chain(root, [-2, 6, 0], 9, 9.5, 6.4, 1.7, scale);
    tail.joints.forEach((j, i) => { if (i < 7) part(j, G.sphere, belly, [4.7, -(6.4 - i * 0.55) * 0.42, 0], [5, (6.4 - i * 0.55) * 0.7, (6.4 - i * 0.55) * 0.8]); });
    part(tail.tip, G.sphere, scale, [1.4, 0, 0], [3, 1.8, 2.4]);
    part(root, G.sphere, scale, [-2, 5.6, 0], [8, 6, 8.4]);
    part(body, sweep('medusaRise', RISE, [6.8, 6.8, 6.3, 5.7, 5.2], 12, 22), scale, [0, 0, 0]);
    part(body, sweep('medusaRiseB', RISE_BELLY, [5, 5, 4.4, 3.6, 3], 10, 22), belly, [0, 0, 0]);
    const skirt = group(body, 0, 33, 0);
    part(skirt, lathe('medusaSkirt', SKIRT), linen, [0, 0, 0], [1, 1, 1.1]);
    part(skirt, drape('medusaRagF', 8, 27, -0.04, 0.3), linen, [5.8, 0, 2.4], 1);
    part(skirt, drape('medusaRagB', 10, 24, 0.12, 0.3), linen, [-5.6, 0, -1], 1);
    const torso = group(body, 0, 34, 0);
    part(torso, lathe('medusaBodice', BODICE), bronze, [0, 0, 0], [1, 1, 1.15]);
    part(torso, G.sphere, skin, [0.4, 14.8, 0], [4.5, 3, 6.5]);
    part(torso, G.torus, gold, [0, 1, 0], [5.3, 6, 5.3], [HALF, 0, 0]);
    part(torso, G.torus, gold, [0.3, 16.6, 0], 3, [HALF, 0, 0]);
    part(torso, G.gem, gold, [5.6, 11.4, 0], [1.2, 2, 2]);
    const wings = [-1, 1].map(side => wing(torso, [-4.6, 12.4, side * 3], side, { mat: bronze, cover: gold, bone: bronze, span: 6, nIn: 3, lenIn: 8, nOut: 4, lenOut: 13, width: 3.4 }));
    const head = group(torso, 0.6, 21.8, 0);
    part(head, G.cyl, skin, [-0.2, -3.2, 0], [1.8, 4, 1.8]);
    part(head, G.sphere, skin, [0, 0, 0], [3.9, 4.4, 3.7]);
    part(head, G.cyl, gold, [-0.2, 2.6, 0], [4.1, 1.5, 3.9]);
    part(head, G.wedge, gold, [3.4, 5.2, 0], [1.7, 4.4, 1.7]);
    for (const side of [-1, 1]) part(head, G.wedge, gold, [2.6, 4.4, side * 2.4], [1.2, 2.8, 1.2]);
    const pupils = eyes(head, [3.6, 0.5, 0], 0xffe27a, 0.75, 1.5);
    const veil = group(head, 4, 2, 0);
    for (let i = -2; i <= 2; i++) part(veil, G.slab, gold, [0.2 - Math.abs(i) * 0.25, -1.7, i * 1.25], [0.35, 3.6 - Math.abs(i) * 0.4, 0.5]);
    const cone = part(head, G.cone, glass(0xffe27a, 0.3), [34, 0.5, 0], [22, 60, 22], [0, 0, HALF]);
    cone.castShadow = false;
    const hair = Array.from({ length: 9 }, (_, k) => {
      const yaw = (k / 9) * TAU + 0.35, lift = -0.15 + 0.85 * Math.max(0, Math.cos(yaw));
      const c = chain(head, [Math.cos(yaw) * 2.6, 2.8, -Math.sin(yaw) * 2.6], 4, 3.7, 1.2, 0.8, snake);
      c.root.rotation.y = yaw;
      part(c.tip, G.sphere, snake, [0.9, 0, 0], [1.8, 1.1, 1.5]);
      return { c, lift };
    });
    const arms = [-1, 1].map(side => {
      const a = arm(torso, [0, 14.6, side * 6.6], skin, 8.6, 1.7);
      part(a.root, G.torus, gold, [0, -4, 0], 2.2, [HALF, 0, 0]);
      part(a.root, G.torus, gold, [0, -5.4, 0], 2.1, [HALF, 0, 0]);
      part(a.joint, G.torus, gold, [0, -6.6, 0], 1.8, [HALF, 0, 0]);
      return { root: a.root, joint: a.joint, end: a.end, side };
    });
    const bow = group(arms[0].end, 0, -2, 0);
    part(bow, sweep('medusaBow', BOW, [0.4, 1, 1.3, 1, 0.4], 8, 20), bone, [0, 0, 0]);
    const string = part(bow, G.cyl, lit(0xf0e6c0), [-4, 0, 0], [0.16, 40, 0.16]);
    let gaze = 0, shoot = 0, whip = 0, raise = 0;
    return finish(root, [skin, scale, linen], (e, rig) => {
      const t = e.anim, s = e.state, ph = e.phase || 0, w = t * (2 + rig.move * 5);
      gaze = ease(gaze, s === 'cone'); shoot = ease(shoot, s === 'volley', 0.28); whip = ease(whip, s === 'slam'); raise = ease(raise, RAISE[s] === 1);
      const draw = s === 'volley' ? clamp01(e.st / 0.3) : 0;
      tail.joints[0].rotation.y = PI + Math.sin(w) * 0.25 + Math.sin(t * 9) * 1.5 * whip;
      for (let i = 1; i < 9; i++) {
        tail.joints[i].rotation.y = TAIL_REST[i] * (1 - whip * 0.7) + Math.sin(w - i * 0.7) * 0.3 * (0.5 + rig.move);
        tail.joints[i].rotation.z = i > 6 ? 0.45 + Math.sin(t * 2 + i) * 0.15 : 0;
      }
      body.rotation.z = -0.04 - rig.move * 0.14 - gaze * 0.22 + raise * 0.08 + Math.sin(t * 1.6) * 0.02;
      body.rotation.x = Math.sin(w) * 0.05;
      skirt.rotation.z = -body.rotation.z * 0.6;
      torso.rotation.y = -shoot * 0.55 + Math.sin(t * 9) * 0.5 * whip;
      torso.rotation.z = Math.sin(t * 1.6 + 1) * 0.03;
      head.rotation.y = shoot * 0.55 + Math.sin(t * 0.7) * 0.2 * (1 - gaze - shoot);
      head.rotation.z = -0.12 * (1 - raise) + raise * 0.4 + gaze * 0.1;
      veil.visible = ph < 2;
      veil.rotation.z = gaze * 1.5;
      const eye = 0.75 + ph * 0.15 + gaze * 1.1;
      pupils[0].scale.setScalar(eye); pupils[1].scale.setScalar(eye);
      cone.visible = gaze > 0.08;
      cone.scale.set(22 * gaze, 60 * gaze + Math.sin(t * 30) * 2, 22 * gaze);
      cone.position.x = 4 + cone.scale.y / 2;
      for (let k = 0; k < hair.length; k++) {
        const h = hair[k], hw = t * (2.2 + ph * 0.9) + k * 1.7, j = h.c.joints;
        j[0].rotation.z = h.lift + Math.sin(hw) * 0.16 + raise * 0.5 + gaze * 0.25;
        for (let i = 1; i < 4; i++) {
          j[i].rotation.z = -0.42 + Math.sin(hw + i * 0.9) * (0.28 + ph * 0.08) + gaze * 0.2;
          j[i].rotation.y = Math.cos(hw * 1.3 + i) * 0.3;
        }
      }
      const l = arms[0], r = arms[1], lean = body.rotation.z + torso.rotation.z;
      l.root.rotation.z = mix(mix(0.25 + Math.sin(t * 1.6) * 0.05, HALF, shoot), 2.6, raise) - gaze * 0.7;
      l.root.rotation.x = 0.2 + gaze * 0.7 + raise * 0.3 - shoot * 0.2;
      l.joint.rotation.z = 0.5 * (1 - shoot);
      r.root.rotation.z = mix(mix(0.1 - Math.sin(w) * 0.15, 1.35, shoot), 2.6, raise) - gaze * 0.7;
      r.root.rotation.x = -0.2 - gaze * 0.7 - raise * 0.3 + shoot * 0.5;
      r.joint.rotation.z = 0.3 + shoot * (1 + draw * 0.9);
      bow.rotation.z = -(l.root.rotation.z + l.joint.rotation.z) - lean + 0.5 * (1 - shoot);
      string.position.x = -4 - shoot * draw * 5;
      wings.forEach((wg, i) => {
        const side = i ? 1 : -1;
        wg.flap.rotation.x = -side * (0.35 + Math.sin(t * 3 + i) * 0.08 + (gaze + raise) * 0.5 + Math.sin(t * 16) * 0.2 * rig.move);
        wg.plane.rotation.z = 0.5 - (gaze + raise) * 0.4;
        wg.hand.rotation.z = 0.5 - (gaze + raise) * 0.4;
      });
    });
  },
};
