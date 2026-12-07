// Minion: a marble-and-bronze colossus in miniature — a hulking statue with huge fists and a
// small laurelled head. Heavy stomping gait; double-fist overhead slam.
import { G, finish, group, limb, lit, newRoot, paint, part } from '../../modelkit.js';
import { detail } from '../heroes/common.js';
import { HALF, backOut, dieT, kickT, lifeClock, riseT, tick } from './common.js';

function legs(body, marble, bronze) {
  return [-1, 1].map(side => {
    const l = limb(body, [0, 19, side * 6], { mat: marble, len: 8, r: 4.2 }, { mat: marble, len: 7.5, r: 3.6 });
    part(l.joint, G.sphere, bronze, [2.4, 0, 0], [2.4, 2.8, 3.2]);
    part(l.joint, G.taper, bronze, [0.3, -4.8, 0], [4.2, 5, 4.2], [Math.PI, 0, 0]);
    part(l.end, G.box, marble, [2, -1.4, 0], [9, 3.4, 6.4]);
    return l;
  });
}

function trunk(torso, marble, bronze, crack) {
  part(torso, G.sphere, marble, [0, 3, 0], [7, 6, 9]); // belly
  part(torso, G.sphere, marble, [1, 12, 0], [9, 9, 13.5]); // massive chest
  part(torso, G.torus, bronze, [0, 3.6, 0], [7.8, 10, 7.8], [HALF, 0, 0]); // belt
  part(torso, G.plate, bronze, [7.4, 3.6, 0], [3.2, 6, 3.2], [0, 0, HALF]); // buckle
  part(torso, G.slab, crack, [9.2, 13, 3], [0.6, 7, 1], [0.6, 0, 0]);
  part(torso, G.slab, crack, [8.6, 9, -5], [0.6, 5, 1], [-0.5, 0, 0]);
}

function head(torso, marble, bronze, laurel) {
  const h = group(torso, 3, 19.5, 0);
  part(h, G.box, marble, [0.6, 2.6, 0], [6, 6, 5.6]);
  part(h, G.box, marble, [3.4, 1.6, 0], [1.6, 2.6, 4.8]); // jaw block
  part(h, G.slab, detail(0x2a2830), [3.3, 3.6, 0], [0.6, 1.4, 4.4]); // shadowed brow
  for (const z of [-1, 1]) part(h, G.sphere, lit(0xbfe9ff), [3.6, 3.6, z * 1.4], 0.55);
  part(h, G.torus, bronze, [0, 5, 0], [3.8, 3.8, 3.2], [HALF, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    part(h, G.blade, laurel, [Math.cos(a) * 3.8, 5.8, Math.sin(a) * 3.8], [2.2, 1, 3.4], [0.4, -a, 0.4]);
  }
  return h;
}

function arms(torso, marble, bronze) {
  return [-1, 1].map(side => {
    const a = limb(torso, [0, 15, side * 13], { mat: marble, len: 9, r: 4 }, { mat: marble, len: 8.5, r: 4.6 });
    part(a.root, G.dome, bronze, [0, 1, side * 1], [6, 4.6, 6], [side * 0.4, 0, 0]); // pauldron
    part(a.joint, G.cyl, bronze, [0, -5.4, 0], [5.2, 4, 5.2]); // bracer
    part(a.end, G.box, marble, [0.8, -3, 0], [9, 8.6, 8.6]); // fist
    part(a.end, G.slab, bronze, [5.4, -3, 0], [0.9, 7.6, 8], [0, 0, 0]); // knuckle band
    return a;
  });
}

export function golem() {
  const root = newRoot(), body = group(root);
  const marble = paint('marble', 0xe4ddd0), bronze = paint('bronze', 0xffe0b8), laurel = paint('feather', 0x6a8a3a), crack = detail(0x5a5660);
  const lg = legs(body, marble, bronze), torso = group(body, 0, 21, 0);
  trunk(torso, marble, bronze, crack);
  const h = head(torso, marble, bronze, laurel), [aL, aR] = arms(torso, marble, bronze);
  const c = lifeClock();
  return finish(root, [marble, bronze], (e, rig) => {
    tick(c, e);
    const t = c.time, move = rig.move || 0, g = t * 6, rise = riseT(c, 0.6), d = dieT(c, e, 0.9);
    for (let i = 0; i < 2; i++) {
      const s = (i ? -1 : 1) * Math.sin(g);
      lg[i].root.rotation.z = s * 0.45 * move;
      lg[i].joint.rotation.z = -Math.max(0, (i ? -1 : 1) * Math.cos(g)) * 0.7 * move;
      lg[i].end.rotation.z = -(lg[i].root.rotation.z + lg[i].joint.rotation.z) * 0.6;
    }
    const k = kickT(c, 0.8), on = k >= 0 && k < 1;
    const lift = on && k < 0.4 ? backOut(k / 0.4, 1.2) : 0;
    const smash = on && k >= 0.4 ? (k < 0.48 ? (k - 0.4) / 0.08 : 1 - Math.max(0, (k - 0.7) / 0.3)) : 0;
    const shake = on && k > 0.48 && k < 0.6 ? Math.sin(t * 80) * 0.6 : 0;
    for (let i = 0; i < 2; i++) {
      const a = i ? aR : aL, side = i ? 1 : -1, swing = Math.sin(g + i * Math.PI) * 0.35 * move;
      a.root.rotation.z = 0.25 + swing + lift * (1 - smash) * 2.7 + smash * 1.1 + Math.sin(t * 1.4) * 0.03;
      a.root.rotation.x = -side * (0.25 - lift * 0.15);
      a.joint.rotation.z = 0.35 + lift * (1 - smash) * 0.6 - smash * 0.3;
    }
    torso.rotation.z = -0.08 * move + lift * (1 - smash) * 0.3 - smash * 0.4;
    torso.rotation.x = Math.sin(g) * 0.06 * move;
    body.position.y = (backOut(rise, 1.4) - 1) * 52 + Math.abs(Math.cos(g)) * 1.2 * move - smash * 2 + shake - d * d * 30;
    body.rotation.z = d * 0.6;
    h.rotation.y = Math.sin(t * 0.6) * 0.15;
    h.rotation.z = -smash * 0.2;
  });
}
