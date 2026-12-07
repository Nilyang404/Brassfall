// Spell totem: a stone herm pillar topped by a bearded bronze head that turns to its target.
import { G, finish, group, lit, newRoot, paint, part } from '../../modelkit.js';
import { HALF, PILLAR, backOut, clamp01, dieT, glowTo, kickT, lifeClock, pulse, riseT, tick } from './common.js';

const EYE_DIM = 0x2a1810;

function plinth(body, stone, dark, bronze) {
  const base = group(body);
  part(base, G.slab, dark, [0, 2.2, 0], [17, 4.4, 17]);
  part(base, G.slab, stone, [0, 5.4, 0], [13.5, 2.6, 13.5]);
  part(base, G.slab, bronze, [6.9, 2.2, 0], [0.8, 2, 9]);
  return base;
}

function shaft(body, stone, dark, bronze) {
  const s = group(body, 0, 6.6, 0);
  part(s, PILLAR, stone, [0, 13, 0], [10.4, 26, 10.4]);
  for (const z of [-1, 1]) part(s, G.box, stone, [0, 22.6, z * 7.6], [4.4, 4.4, 4]);
  part(s, G.slab, dark, [5.2, 9, 1.8], [0.6, 7, 0.9], [0.4, 0, 0]); // carved crack
  part(s, G.torus, bronze, [0, 25.2, 0], [5.6, 5.6, 2.6], [HALF, 0, 0]); // fillet at the neck
  return s;
}

function head(parent, bronze, hair, verd, eyesMat) {
  const h = group(parent, 0, 26, 0);
  h.scale.setScalar(1.3);
  const skull = group(h);
  part(skull, G.cyl, bronze, [0, 1.4, 0], [2.6, 3, 2.6]);
  part(skull, G.sphere, bronze, [0.6, 6.6, 0], [5.6, 6, 5.2]);
  part(skull, G.sphere, hair, [-1.8, 9, 0], [5, 4.2, 5.4]); // hair mass
  for (const z of [-3, -1, 1, 3]) part(skull, G.sphere, hair, [2.4, 11, z], 1.5); // fringe curls
  part(skull, G.wedge, bronze, [5.9, 6.4, 0], [1.5, 3, 1.3], [0, 0, -0.3]); // nose
  part(skull, G.slab, hair, [5.1, 8.5, 0], [1.2, 1.2, 5.6], [0, 0, -0.2]); // heavy brow
  part(skull, G.cone, hair, [3.6, 0.4, 0], [4.8, 10, 4.4], [0, 0, Math.PI - 0.35]); // spade beard
  for (const z of [-2.6, 0, 2.6]) part(skull, G.sphere, hair, [4.8, 3, z], 1.8);
  for (const z of [-1, 1]) part(skull, G.slab, hair, [5.8, 4.6, z * 1.7], [1.4, 1.1, 2.8], [z * 0.45, 0, 0]); // moustache
  part(skull, G.slab, verd, [5.4, 1.2, 1.4], [0.5, 4, 0.8], [0, 0, -0.3]); // patina drip
  for (const z of [-1, 1]) part(skull, G.sphere, eyesMat, [5.5, 7, z * 2.1], [0.6, 0.9, 1.2]);
  const mouth = part(skull, G.slab, eyesMat, [5.9, 3.6, 0], [0.5, 0.5, 2.4]);
  return { h, skull, mouth };
}

/** Rubble chunks hidden until the herm crumbles. */
function rubble(body, stone) {
  return [[1, 0.7], [-1, 0.4], [0.3, -1], [-0.6, -0.8]].map(([x, z]) => {
    const r = part(body, G.box, stone, [x * 4, 12, z * 4], [4.2, 3.4, 3.8], [x, z, 0.4]);
    r.visible = false;
    r.userData.dir = [x, z];
    return r;
  });
}

export function herm(opts = {}) {
  const root = newRoot(), body = group(root);
  const stone = paint('marble', 0xd8d0c0), dark = paint('rock', 0x8a8274), bronze = paint('bronze', 0xffe8c8), verd = paint('steel', 0x5a9a86);
  const hair = paint('bronze', 0x9a6040);
  const eyesMat = lit(EYE_DIM), flare = opts.color || 0xffd27a;
  const base = plinth(body, stone, dark, bronze), col = shaft(body, stone, dark, bronze);
  const { h, skull, mouth } = head(col, bronze, hair, verd, eyesMat);
  const bits = rubble(body, dark);
  const c = lifeClock();
  let yaw = 0;
  return finish(root, [stone, bronze], (e, rig) => {
    tick(c, e);
    const rise = riseT(c), d = dieT(c, e, 0.9);
    body.position.y = (backOut(rise, 1.6) - 1) * 46 * (rise < 1 ? 1 : 0);
    body.rotation.x = rise < 1 ? Math.sin(c.time * 60) * 0.03 * (1 - rise) : 0;
    const want = Number.isFinite(e.aim) ? -(e.aim - (e.ang || 0)) : Math.sin(c.time * 0.6) * 0.5;
    const diff = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
    yaw += diff * 0.18;
    h.rotation.y = yaw;
    const k = kickT(c, 0.5), p = pulse(k, 0.12);
    glowTo(eyesMat, EYE_DIM, flare, p * 1.1 + (e.state === 'cast' ? 0.15 : 0));
    skull.position.x = -p * 1.6;
    skull.scale.set(1 + p * 0.1, 1 - p * 0.06, 1 + p * 0.1);
    mouth.scale.y = 0.5 + p * 2.6;
    crumble(e, c, d, { base, col, h, bits });
  });
}

function crumble(e, c, d, { base, col, h, bits }) {
  const dying = e.state === 'die';
  for (const b of bits) {
    b.visible = dying && d < 1;
    if (!b.visible) continue;
    const [x, z] = b.userData.dir, fly = d * 14;
    b.position.set(x * (4 + fly), 12 + d * 10 - d * d * 22, z * (4 + fly));
    b.rotation.set(x * d * 4, 0, z * d * 4);
  }
  h.rotation.z = dying ? -d * 1.6 : 0;
  h.position.x = dying ? -d * 10 : 0;
  h.position.y = 26 - (dying ? d * d * 24 : 0);
  col.rotation.z = dying ? d * 0.5 : 0;
  col.position.y = 6.6 - (dying ? clamp01(d * 1.4 - 0.2) * 34 : 0);
  base.position.y = dying ? -clamp01(d * 2 - 1) * 9 : 0;
  col.scale.y = 1 - (dying ? d * 0.3 : 0);
}
