// Minion: a shade of the dead — a wispy hooded cloak around a pale mask-like face, half seen.
import { G, chain, drape, finish, ghost, group, lathe, newRoot, paint, part } from '../../modelkit.js';
import { detail } from '../heroes/common.js';
import { dieT, kickT, lifeClock, riseT, smooth, tick } from './common.js';

const OPACITY = 0.55;
const ROBE = [[5.6, 2], [6.6, -2], [7.8, -9], [9.6, -15], [10.4, -17], [0.01, -12]];

function cloak(body, veil, dark) {
  part(body, G.sphere, veil, [0, 24, 0], [6.4, 9, 7]); // shoulders and chest
  const skirt = group(body, 0, 22, 0);
  part(skirt, lathe('shadeRobe', ROBE, 14), veil, [0, 0, 0]);
  part(skirt, drape('shadeTrail', 10, 16, 0.5, 0.6, 1), veil, [-5, -2, 0], 1, [0, Math.PI, 0]);
  part(body, G.dome, dark, [0, 31, 0], [6.6, 8.4, 6.6]); // hood
  part(body, G.cone, dark, [-4.4, 37, 0], [2.4, 6, 2.4], [0, 0, 0.9]); // hood point
  const tail = chain(body, [-2, 12, 0], 4, 4, 3.2, 1.2, veil);
  tail.root.rotation.z = -2.4;
  return { skirt, tail };
}

function face(body, pale) {
  const f = group(body, 3.4, 30, 0);
  part(f, G.sphere, pale, [0, 0, 0], [2.8, 4.2, 3.6]);
  for (const z of [-1, 1]) part(f, G.sphere, detail(0x0c0a12), [2.3, 0.9, z * 1.4], [0.6, 1.2, 0.9]);
  const mouth = part(f, G.sphere, detail(0x0c0a12), [2.5, -2, 0], [0.4, 0.6, 1]);
  return { f, mouth };
}

function sleeves(body, veil, pale) {
  return [-1, 1].map(side => {
    const a = group(body, 0.6, 27, side * 6.6);
    part(a, G.cone, veil, [0, -6, 0], [2.6, 12, 2.6], [Math.PI, 0, 0]);
    const hand = group(a, 0, -12, 0);
    for (const z of [-0.9, 0, 0.9]) part(hand, G.cone, pale, [0.8, -1.6, z], [0.45, 3.4, 0.45], [0, 0, 0.5]);
    return a;
  });
}

export function shade() {
  const root = newRoot(), body = group(root);
  const veil = ghost(0x8aa0b8, OPACITY), dark = ghost(0x2a2a3e, OPACITY + 0.2), pale = paint('marble', 0xe8eef2);
  const { skirt, tail } = cloak(body, veil, dark);
  const { f, mouth } = face(body, pale);
  const [aL, aR] = sleeves(body, veil, pale);
  const c = lifeClock();
  return finish(root, [pale], (e, rig) => {
    tick(c, e);
    const t = c.time, move = rig.move || 0, rise = riseT(c, 0.6), d = dieT(c, e, 0.8);
    const fade = smooth(rise) * (1 - d);
    veil.opacity = OPACITY * fade; dark.opacity = (OPACITY + 0.2) * fade;
    f.scale.setScalar(Math.max(0.01, fade));
    body.position.y = 4 + Math.sin(t * 2.2) * 1.4 + (1 - rise) * -14 + d * 16;
    body.scale.set(1 - d * 0.4, 1 + d * 0.6, 1 - d * 0.4);
    const k = kickT(c, 0.55), on = k >= 0 && k < 1;
    const coil = on && k < 0.35 ? k / 0.35 : 0, lunge = on && k >= 0.35 ? (k < 0.45 ? (k - 0.35) / 0.1 : 1 - (k - 0.45) / 0.55) : 0;
    body.rotation.z = -0.15 * move - lunge * 0.35 + coil * 0.2;
    body.position.x = lunge * 8 - coil * 3;
    for (let i = 0; i < 2; i++) {
      const a = i ? aR : aL, side = i ? 1 : -1;
      a.rotation.z = 0.2 + Math.sin(t * 2 + i) * 0.1 - move * 0.4 + coil * 2.3 + lunge * 1.4;
      a.rotation.x = -side * (0.15 + coil * 0.4 - lunge * 0.2);
    }
    f.position.x = 3.4 + lunge * 1.6;
    mouth.scale.y = 0.6 + Math.max(coil, lunge) * 2.4;
    skirt.rotation.z = move * 0.35 + Math.sin(t * 3) * 0.06;
    tail.root.rotation.z = -2.4 + move * 0.4;
    for (let i = 1; i < tail.joints.length; i++) tail.joints[i].rotation.y = Math.sin(t * 3 - i) * 0.35;
  });
}
