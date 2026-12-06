// The player character: a hooded tinkerer with an arm-cannon and a boiler pack.
// Chunky, readable proportions: big head, heavy boots and shoulders.
import { G, group, lathe, limb, lit, newRoot, paint, part } from '../modelkit.js';

const COAT = [[5.6, 0], [8.4, 2], [9.6, 8], [9.2, 13], [7, 17], [4.2, 19.5], [0.01, 20]];
const SKIRT = [[10.6, -13], [9.8, -9], [8.6, -3], [9.4, 0]];
const HOOD = [[5.8, -4.6], [7.4, -3], [8.4, 0], [8.2, 3.6], [6.6, 7], [3.6, 9], [0.01, 9.6]];

export function playerModel() {
  const root = newRoot();
  const body = group(root);
  const coat = paint('cloth', 0x7a6ee0), coatDark = paint('cloth', 0x5546a8), leather = paint('leather', 0xd8b890);
  const iron = paint('iron', 0xaab4d8), skin = paint('cloth', 0xf0b48c), scarf = paint('cloth', 0xe0603a);
  const metal = paint('brass', 0xffffff);
  const accent = lit(0x7fe9ff);

  // legs: thigh, shin, heavy boot
  const legs = [-1, 1].map(side => {
    const l = limb(body, [0, 22, side * 4.8], { mat: coatDark, len: 9.5, r: 4 }, { mat: leather, len: 8, r: 3.4 });
    part(l.end, G.box, iron, [2.2, -2.4, 0], [11, 5.6, 7.4]);
    part(l.end, G.sphere, metal, [6.6, -2.2, 0], [3.4, 3, 3.9]);
    part(l.joint, G.sphere, metal, [1.8, 0, 0], [2.4, 2.8, 3]);
    return l;
  });

  const torso = group(body, 0, 22, 0);
  part(torso, lathe('coat', COAT), coat, [0, 0, 0], [1, 1, 1.14]);
  part(torso, lathe('skirt', SKIRT), coatDark, [-0.6, 2, 0], [1, 1, 1.12]);
  part(torso, G.cyl, leather, [0, 2.2, 0], [9.2, 2.6, 10.4]);
  part(torso, G.box, metal, [8.6, 2.2, 0], [2.4, 4.2, 5]);
  part(torso, G.sphere, metal, [5.4, 11, 0], [4.6, 5.6, 7]);
  part(torso, G.gem, accent, [9.2, 11.4, 0], 1.7);
  // bandolier
  part(torso, G.torus, leather, [0.6, 9.5, 0], [10.6, 12.4, 10.6], [1.25, 0, 0.5]);

  // boiler pack
  const pack = group(torso, -9.5, 9, 0);
  part(pack, G.capsule, iron, [0, 0, 0], [4.6, 5.6, 4.6]);
  part(pack, G.cyl, metal, [0, 5.2, 0], [5, 1.6, 5]);
  part(pack, G.cyl, metal, [0, -5.2, 0], [5, 1.6, 5]);
  part(pack, G.cyl, iron, [-1.5, 11, 2], [1.5, 6, 1.5]);
  part(pack, G.flare, metal, [-1.5, 14.6, 2], [2.3, 2, 2.3]);
  const gauge = part(pack, G.sphere, accent, [-4, 1, 0], 1.9);

  // shoulders
  for (const side of [-1, 1]) {
    part(torso, G.dome, metal, [0, 15.4, side * 11.6], [7.6, 6.4, 7.2], [side * -0.35, 0, 0]);
    part(torso, G.torus, iron, [0, 15.6, side * 11.6], [7.4, 7, 7.4], [Math.PI / 2 + side * -0.35, 0, 0]);
  }
  part(torso, G.ring, scarf, [0.5, 18.6, 0], [6.4, 6.4, 6.4], [Math.PI / 2, 0, 0]);
  const tail = group(torso, -5.5, 18, -3);
  part(tail, G.box, scarf, [-4, -3.5, 0], [8, 3.4, 1.6], [0, 0, 0.6]);

  // head: face, hood, goggles
  const head = group(torso, 0.6, 20.5, 0);
  part(head, G.sphere, skin, [1.2, 5.6, 0], [6, 6.3, 5.9]);
  part(head, G.sphere, skin, [6.6, 4.4, 0], [1.5, 1.4, 1.6]);
  part(head, lathe('hood', HOOD), coatDark, [-0.6, 5.2, 0], [1, 1, 0.98], [0, 0, 0.22]);
  part(head, G.cone, coatDark, [-7.6, 12, 0], [3.6, 8, 3.4], [0, 0, 1.15]);
  part(head, G.torus, leather, [1.2, 7.2, 0], [6.5, 6.5, 6.5], [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    part(head, G.cyl, metal, [6.2, 7.2, side * 2.7], [2.3, 2, 2.3], [0, 0, Math.PI / 2]);
    part(head, G.cyl, accent, [7.1, 7.2, side * 2.7], [1.55, 0.8, 1.55], [0, 0, Math.PI / 2]);
  }

  // off arm with gauntlet
  const off = limb(torso, [0, 14.5, -12.4], { mat: coat, len: 8, r: 3.3 }, { mat: leather, len: 7, r: 3.1 });
  part(off.end, G.sphere, iron, [0, -1.4, 0], [3.7, 3.9, 3.7]);
  part(off.joint, G.taper, metal, [0, -4.4, 0], [3.9, 4.4, 3.9], [Math.PI, 0, 0]);

  // arm-cannon
  const gun = group(torso, 1, 13, 12.8);
  part(gun, G.sphere, coat, [0, 1.5, 0], 4);
  part(gun, G.cyl, iron, [9, 0, 0], [5.4, 18, 5.4], [0, 0, Math.PI / 2]);
  part(gun, G.cyl, metal, [1.5, 0, 0], [6.4, 3.4, 6.4], [0, 0, Math.PI / 2]);
  part(gun, G.cyl, metal, [10, 0, 0], [6, 2.2, 6], [0, 0, Math.PI / 2]);
  part(gun, G.flare, metal, [19.6, 0, 0], [7, 5, 7], [0, 0, -Math.PI / 2]);
  part(gun, G.cyl, lit(0x14101c), [21.8, 0, 0], [4.4, 1, 4.4], [0, 0, Math.PI / 2]);
  const coils = [5, 8, 13, 16].map(x => part(gun, G.torus, accent, [x, 0, 0], [5.9, 5.9, 5.9], [0, Math.PI / 2, 0]));
  part(gun, G.box, metal, [9, 6, 0], [9, 2.4, 2.6]);
  part(gun, G.box, iron, [3, -5.4, 0], [4, 6, 3.4]);

  body.scale.setScalar(1.22);
  return {
    root, metal, accent,
    anim(p, time) {
      const walk = p.moving && !p.dash ? 1 : 0, sw = Math.sin(p.walk), cw = Math.cos(p.walk);
      const cast = Math.max(0, p.castAnim) / 0.12;
      legs.forEach((l, i) => {
        const s = i ? -sw : sw, c = i ? -cw : cw;
        l.root.rotation.z = s * 0.8 * walk + (p.dash ? (i ? 0.9 : -0.7) : 0);
        l.joint.rotation.z = -Math.max(0, c) * 1.1 * walk - (p.dash ? 0.8 : 0); // knee folds as the leg swings through
      });
      off.root.rotation.z = -sw * 0.7 * walk + (p.dash ? 1.2 : 0) - cast * 0.3;
      off.joint.rotation.z = 0.35 + walk * 0.4;
      body.position.y = walk ? Math.abs(cw) * 2.4 : Math.sin(time * 2.2) * 0.5;
      body.rotation.z = p.dash ? -0.6 : -0.15 * walk + cast * 0.16;
      body.rotation.y = p.channel ? -p.spin : cast * 0.28;
      const stretch = p.dash ? 1.22 : 1;
      body.scale.set(1.22 * stretch, 1.22 / stretch, 1.22);
      torso.rotation.y = walk ? sw * 0.14 : 0;
      torso.scale.y = 1 + Math.sin(time * 2.2) * 0.018;
      head.rotation.z = walk * 0.1 - cast * 0.12;
      head.rotation.y = walk ? -sw * 0.1 : Math.sin(time * 0.7) * 0.12;
      tail.rotation.z = -0.2 - walk * 0.7 - (p.dash ? 0.9 : 0) + Math.sin(time * 5 + p.walk) * 0.12;
      gun.position.x = 1 - cast * 7.5;
      gun.rotation.z = cast * 0.28 + (p.channel ? 0.25 : 0);
      const pulse = 1 + Math.sin(time * 8) * 0.06 + cast * 0.3;
      coils.forEach((c, i) => c.scale.setScalar(5.9 * (1 + Math.sin(time * 9 - i * 0.9) * 0.05 + cast * 0.12)));
      gauge.scale.setScalar(1.9 * pulse);
    },
  };
}
