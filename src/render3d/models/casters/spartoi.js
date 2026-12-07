// Minion: a spartos sprung from a dragon's tooth — bone body in bronze war gear, aspis and spear.
import { G, fan, finish, group, lathe, limb, lit, newRoot, paint, part } from '../../modelkit.js';
import { HALF, backOut, dieT, kickT, lifeClock, riseT, tick } from './common.js';

const HELM = [[4.3, -1.6], [4.5, 0], [4.4, 2], [3.6, 3.8], [2.1, 4.8], [0.01, 5.1]];
const ASPIS = [[0.01, 2.4], [4, 2.1], [7.6, 1.3], [9.6, 0.4], [10, -0.3], [0.01, -0.3]];

function legs(body, bone, bronze) {
  return [-1, 1].map(side => {
    const l = limb(body, [0, 19.5, side * 3.4], { mat: bone, len: 9.5, r: 1.6 }, { mat: bone, len: 9, r: 1.3 });
    part(l.joint, G.taper, bronze, [0.6, -4.6, 0], [2.6, 7.4, 2.6], [Math.PI, 0, 0]);
    part(l.joint, G.sphere, bronze, [1.2, -0.3, 0], [1.8, 2, 2]);
    part(l.end, G.box, bone, [1.6, -0.8, 0], [5, 1.8, 2.6]);
    return l;
  });
}

function trunk(torso, bone, bronze, leather) {
  part(torso, G.cyl, bone, [-1.4, 5, 0], [1.3, 11, 1.3]);
  for (let i = 0; i < 3; i++) part(torso, G.ring, bone, [0, 2.6 + i * 2.4, 0], [3.8 + i * 0.4, 4.4 + i * 0.5, 4.8], [HALF, 0, 0]);
  part(torso, G.sphere, bronze, [0.6, 10.2, 0], [4.6, 3.6, 6.6]); // breastplate
  for (const z of [-1, 1]) part(torso, G.dome, bronze, [0, 11.2, z * 6.4], [3.4, 2.6, 3.2], [z * 0.5, 0, 0]);
  part(torso, G.box, bone, [0, -1.4, 0], [4.4, 3, 7.6]); // pelvis
  for (const z of [-3.6, 0, 3.6]) part(torso, G.slab, leather, [2.6, -4.4, z], [0.8, 6, 3]);
}

function head(torso, bone, bronze, crestMat, glow) {
  const h = group(torso, 0.4, 13.4, 0);
  part(h, G.sphere, bone, [0.8, 3.4, 0], [4, 4.2, 3.7]);
  const jaw = part(h, G.box, bone, [2.6, 0.2, 0], [3.4, 1.8, 3.6]);
  for (const z of [-1, 1]) part(h, G.sphere, glow, [4.1, 3.6, z * 1.5], [0.6, 0.8, 0.8]);
  part(h, lathe('spaHelm', HELM), bronze, [0.2, 3.6, 0]);
  for (const z of [-1, 1]) part(h, G.slab, bronze, [3.4, 2, z * 3.2], [3, 4, 1.2], [0, z * -0.4, 0]);
  part(h, G.slab, bronze, [4.6, 3.4, 0], [0.9, 3.6, 1]); // nose guard
  const crest = fan(h, [0, 8.4, 0], crestMat, 5, 8, 3.4, 2.6, -0.3);
  crest.root.rotation.z = 0.3;
  return { h, jaw };
}

function arms(torso, bone, bronze, wood, steel, face) {
  const [aL, aR] = [-1, 1].map(side => limb(torso, [0, 10.6, side * 6.6], { mat: bone, len: 7.4, r: 1.3 }, { mat: bone, len: 7, r: 1.1 }));
  for (const a of [aL, aR]) part(a.end, G.sphere, bone, [0.2, -1, 0], [1.7, 1.9, 1.6]);
  const shield = group(aL.joint, 0.4, -4, -2.6);
  part(shield, lathe('spaAspis', ASPIS, 22), bronze, [0, 0, 0], 1, [-HALF, 0, 0]);
  part(shield, G.torus, bronze, [0, 0, -0.2], 10.1);
  part(shield, G.blade, face, [0, 0, -2.2], [2.4, 5.6, 2]); // dragon-tooth blazon
  const spear = group(aR.end, 0.2, -1.4, 0);
  part(spear, G.cyl, wood, [0, 8, 0], [0.75, 46, 0.75]);
  part(spear, G.wedge, steel, [0, 33.6, 0], [2.2, 8.6, 1.2]);
  return { aL, aR, spear };
}

export function spartoi() {
  const root = newRoot(), body = group(root);
  const bone = paint('bone', 0xeee4c4), bronze = paint('bronze', 0xffe8c8), leather = paint('leather', 0x7a4a2a);
  const crestMat = paint('fur', 0xa82a24), wood = paint('wood', 0xd8c4a8), steel = paint('steel', 0xdfe6f0), face = paint('cloth', 0x221a18);
  const glow = lit(0xffd27a);
  const lg = legs(body, bone, bronze), torso = group(body, 0, 21.4, 0);
  trunk(torso, bone, bronze, leather);
  const { h, jaw } = head(torso, bone, bronze, crestMat, glow);
  const { aL, aR, spear } = arms(torso, bone, bronze, wood, steel, face);
  const c = lifeClock();
  return finish(root, [bone, bronze], (e, rig) => {
    tick(c, e);
    const move = rig.move || 0, t = c.time, g = t * 9, rise = riseT(c, 0.5), d = dieT(c, e, 0.7);
    for (let i = 0; i < 2; i++) {
      const s = (i ? -1 : 1) * Math.sin(g);
      lg[i].root.rotation.z = s * 0.6 * move;
      lg[i].joint.rotation.z = -Math.max(0, (i ? -1 : 1) * Math.cos(g)) * 0.9 * move;
    }
    body.position.y = (backOut(rise, 1.5) - 1) * 46 + Math.abs(Math.cos(g)) * 1.2 * move - d * d * 20;
    body.rotation.z = d * 1.1 + (rise < 1 ? Math.sin(t * 50) * 0.05 : 0);
    const k = kickT(c, 0.5), on = k >= 0 && k < 1;
    const back = on && k < 0.3 ? k / 0.3 : 0, hit = on && k >= 0.3 ? (k < 0.4 ? (k - 0.3) / 0.1 : 1 - (k - 0.4) / 0.6) : 0;
    const level = Math.max(back, hit, move * 0.15);
    const pitch = (aR.root.rotation.z = 0.3 - Math.sin(g) * 0.3 * move - back * 0.5 + hit * 1.3) + (aR.joint.rotation.z = 0.5 + back * 0.9 - hit * 0.5);
    aR.root.rotation.x = -0.2;
    spear.rotation.z = -HALF * level - pitch;
    spear.position.y = -back * 3 + hit * 5;
    aL.root.rotation.z = 0.8 + hit * 0.2; aL.joint.rotation.z = 1.2; aL.root.rotation.y = -0.45;
    torso.rotation.y = -back * 0.35 + hit * 0.45;
    torso.rotation.z = -0.08 - hit * 0.15 + Math.sin(t * 1.9) * 0.02;
    h.rotation.y = Math.sin(t * 0.8) * 0.2;
    jaw.position.y = 0.2 - (hit > 0.5 ? 1 : Math.max(0, Math.sin(t * 20)) * 0.4 * (Math.sin(t * 0.9) > 0.6 ? 1 : 0));
  });
}
