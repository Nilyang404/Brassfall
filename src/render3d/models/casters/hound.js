// Minion: a lean black hellhound with ember eyes, spiked hackles and a whip tail.
import { G, chain, eyes, finish, group, limb, newRoot, paint, part } from '../../modelkit.js';
import { detail } from '../heroes/common.js';
import { backOut, dieT, kickT, lifeClock, riseT, tick } from './common.js';

function legs(body, fur, claw) {
  return [[8, 1], [8, -1], [-9, 1], [-9, -1]].map(([x, side], i) => {
    const hind = i > 1;
    const l = limb(body, [x, 16, side * 3.6], { mat: fur, len: 8, r: hind ? 2.3 : 1.9 }, { mat: fur, len: 8, r: 1.3 });
    const paw = group(l.end);
    part(paw, G.sphere, fur, [1, -0.6, 0], [2.2, 1.3, 1.8]);
    for (const z of [-0.8, 0.8]) part(paw, G.wedge, claw, [3, -0.8, z], [0.5, 1.6, 0.5], [0, 0, -1.6]);
    return { ...l, hind, paw, side };
  });
}

function trunk(body, fur, belly, spikeMat) {
  part(body, G.sphere, fur, [6, 18, 0], [7.4, 7.2, 6]); // deep chest
  part(body, G.sphere, belly, [4, 14.6, 0], [5, 3.6, 4.4]);
  part(body, G.capsule, fur, [-2, 18.6, 0], [4.6, 9, 4.4], [0, 0, 1.6]); // tucked waist
  part(body, G.sphere, fur, [-9, 18.6, 0], [5.2, 5.4, 5.2]); // haunch
  for (const [x, y, h] of [[9, 26, 6], [5.6, 25.4, 5], [2, 23.6, 4], [-2, 22.6, 3]]) part(body, G.cone, spikeMat, [x, y, 0], [1.6, h, 1.6], [0, 0, 0.6]);
}

function head(body, fur, dark, claw, belly) {
  const neck = group(body, 10, 21, 0);
  part(neck, G.cyl, fur, [2, 2.4, 0], [3.4, 8, 3.4], [0, 0, -0.7]);
  const h = group(neck, 5, 6, 0);
  part(h, G.sphere, fur, [0, 0, 0], [4.6, 4, 4]);
  part(h, G.box, fur, [5.2, -0.8, 0], [7, 3, 3.2]); // snout
  part(h, G.sphere, dark, [8.8, -0.3, 0], [1, 0.9, 1.1]); // nose
  const jaw = group(h, 2, -2, 0);
  part(jaw, G.box, belly, [3.2, -0.6, 0], [6.4, 1.6, 2.8]);
  for (const z of [-1, 1]) part(h, G.wedge, claw, [7.4, -2.4, z * 1.2], [0.6, 2, 0.6], [Math.PI, 0, 0]);
  for (const z of [-1, 1]) part(h, G.cone, fur, [-1.4, 4.4, z * 2.6], [1.5, 5.4, 1.2], [z * 0.25, 0, -0.35]);
  part(h, G.slab, dark, [3, 1.8, 0], [2.6, 0.8, 4.6], [0, 0, -0.25]); // brow ridge
  eyes(h, [3.6, 1, 0], 0xff7a2a, 0.75, 1.9);
  return { neck, h, jaw };
}

export function hound() {
  const root = newRoot(), body = group(root);
  const fur = paint('fur', 0x3a3440), belly = paint('fur', 0x5a4844), spike = paint('fur', 0x1e1a24);
  const claw = paint('bone', 0xe8dcc0), dark = detail(0x141018);
  trunk(body, fur, belly, spike);
  const lg = legs(body, fur, claw), { neck, h, jaw } = head(body, fur, dark, claw, belly);
  const tail = chain(body, [-13, 20, 0], 4, 3.6, 1.4, 0.6, fur);
  const c = lifeClock();
  return finish(root, [fur, belly], (e, rig) => {
    tick(c, e);
    const t = c.time, move = rig.move || 0, g = t * 13, rise = riseT(c, 0.4), d = dieT(c, e, 0.6);
    for (const l of lg) {
      const ph = g + (l.hind ? Math.PI : 0) + (l.side > 0 ? 0 : Math.PI * 0.5);
      l.root.rotation.z = Math.sin(ph) * 0.75 * move + (l.hind ? -0.25 : 0.1);
      l.joint.rotation.z = (l.hind ? 0.75 : -0.35) - Math.max(0, Math.cos(ph)) * 0.8 * move * (l.hind ? -1 : 1);
      l.paw.rotation.z = -(l.root.rotation.z + l.joint.rotation.z);
    }
    const k = kickT(c, 0.45), on = k >= 0 && k < 1;
    const crouch = on && k < 0.3 ? k / 0.3 : 0, lunge = on && k >= 0.3 ? (k < 0.4 ? (k - 0.3) / 0.1 : 1 - (k - 0.4) / 0.6) : 0;
    body.position.y = (backOut(rise, 1.8) - 1) * 26 + Math.abs(Math.sin(g)) * 1.4 * move - crouch * 2.4 + lunge * 2 - d * d * 14;
    body.position.x = lunge * 9 - crouch * 2;
    body.rotation.z = crouch * 0.12 - lunge * 0.18 + d * -0.4;
    body.rotation.x = d * 1.3;
    neck.rotation.z = -0.1 * move - lunge * 0.5 + crouch * 0.2 + Math.sin(t * 2) * 0.04;
    h.rotation.z = -lunge * 0.25 + Math.sin(t * 2.6) * 0.05;
    jaw.rotation.z = -Math.max(lunge, crouch * 0.4) * 0.8 - (move ? Math.max(0, Math.sin(g)) * 0.2 : 0.06 + Math.sin(t * 7) * 0.05);
    tail.root.rotation.z = Math.PI - 0.8 + move * 0.3;
    for (let i = 1; i < tail.joints.length; i++) tail.joints[i].rotation.y = Math.sin(t * (move ? 14 : 4) - i) * 0.3;
  });
}
