// Act II boss: Cerberus, three independently animated heads, lava seams, snake mane.
import { G, chain, drape, eyes, finish, group, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, arcOn, blinkScale, claws, ease, flame, flicker, phaseOf, poser } from './common.js';

const SNAKE = [[0, 0, 0], [2, 7, 1], [-1, 13, 3], [3, 18, 2], [7, 20, 1]];
const HORN = [[0, 0, 0], [-4, 3, 0], [-9, 4, 1], [-13, 2, 2]];
// body pitch, crouch, neck lift, jaw open, head sweep, howl (head back), sleep, tail lift
const POSE = {
  idle: [0, 0, 0, 0.2, 0.2, 0, 0, 0],
  chase: [-0.03, 0, -0.1, 0.35, 0.15, 0, 0, 0.2],
  volley: [0, 2, 0.1, 0.5, 0.1, 0, 0, 0.2],
  spiral: [0, 0, 0.15, 0.8, 0.9, 0, 0, 0.3],
  slam: [0.32, -6, 0.3, 0.6, 0.1, 0.2, 0, 0.5],
  nova: [0.08, 0, 0.5, 1, 0, 0.8, 0, 0.6],
  cone: [-0.06, 4, -0.2, 0.5, 0.1, 0, 0, 0.2],
  beam: [-0.06, 4, -0.2, 0.5, 0.05, 0, 0, 0.2],
  rain: [0.06, 0, 0.5, 0.9, 0.2, 0.7, 0, 0.4],
  summon: [0.05, 0, 0.5, 1, 0.1, 0.9, 0, 0.5],
  cast: [0, 0, 0.3, 0.7, 0.2, 0.3, 0, 0.3],
  wind: [-0.14, 12, -0.5, 0.25, 0, 0, 0, 0.6],
  charge: [-0.08, 3, -0.45, 0.9, 0, 0, 0, -0.2],
  rest: [-0.05, 9, -0.75, 0.05, 0, 0, 1, -0.4],
};
const HEADS = [
  { z: -25, y: 97, up: 0.78, size: 1, eye: 0xff8a2a, maw: 0xff6a1f },
  { z: 0, y: 104, up: 1, size: 1.16, eye: 0xffb040, maw: 0x8a1c1c },
  { z: 25, y: 97, up: 0.78, size: 1, eye: 0xd8ee50, maw: 0xc8e04a },
];

export function cerberus() {
  const root = newRoot(), body = group(root);
  const fur = paint('fur', 0x38343e), haunch = paint('fur', 0x483c54), lava = lit(0xff6a1f), bronze = paint('bronze', 0xffffff);
  const iron = paint('steel', 0x80705c), snake = paint('scales', 0x2e4636), tailM = paint('scales', 0x44505e), horn = paint('bone', 0xd8caa0);
  const bone = paint('bone', 0xf0e8d8), nose = paint('leather', 0x2a2228), venom = lit(0xc8e04a), rag = paint('linen', 0xb8ac98);
  const glowing = m => { m.castShadow = false; return m; };
  part(body, G.capsule, fur, [-12, 78, 0], [26, 30, 27], [0, 0, HALF]);
  part(body, G.sphere, fur, [28, 80, 0], [30, 32, 31]);
  part(body, G.sphere, haunch, [-52, 76, 0], [26, 28, 29]);
  part(body, drape('cerbRag', 34, 30, 0.2, 0.2, 1.2), rag, [-40, 103, 0], 1, [0, 0, -0.5]);
  const CH = [28, 80, 0], CR = [31, 33, 32];
  [[[-0.5, 0.2], [-0.3, -0.1], [-0.45, -0.4], [-0.2, -0.7], [-0.3, -1]], [[0.5, 0.25], [0.35, -0.05], [0.5, -0.35], [0.25, -0.65]],
    [[0, -0.1], [0.12, -0.4], [-0.05, -0.7], [0.1, -1.05]], [[-0.9, -0.2], [-0.75, -0.5], [-0.95, -0.8]], [[0.9, -0.15], [0.8, -0.5], [1, -0.8]]]
    .forEach((p, i) => glowing(part(body, sweep(`cerbSeam${i}`, arcOn(CH, CR, p), [1.8, 2.4, 1.6, 0.6], 6, 14), lava, [0, 0, 0])));
  // triple collar and its broken chain
  for (let i = 0; i < 3; i++) {
    const c = part(body, G.torus, bronze, [36 + i * 5, 97 + i * 6, 0], [45 - i * 2, 31 - i * 2, 30]);
    c.rotation.order = 'ZYX';
    c.rotation.set(0, HALF, 0.9);
  }
  const links = group(body, 50, 60, 16);
  for (let i = 0; i < 7; i++) part(links, G.ring, iron, [0, -i * 6.4, 0], 4, [0, i % 2 ? HALF : 0, 0]);
  const snakeGeo = sweep('cerbSnake', SNAKE, [2.6, 2.4, 2, 1.8, 2.8]);
  const mane = [];
  const addSnake = (parent, x, y, z, i) => {
    const s = part(parent, snakeGeo, snake, [x, y, z], 0.9 + (i % 3) * 0.2, [0, i * 2.4, 0]);
    s.userData.i = i; s.userData.y = i * 2.4;
    mane.push(s);
  };
  for (let i = 0; i < 8; i++) addSnake(body, 18 - (i % 4) * 11, 107, (i < 4 ? -1 : 1) * (8 + (i % 2) * 9), i);
  const heads = HEADS.map((h, i) => {
    const side = Math.sign(h.z), k = h.size;
    const neck = group(body, 40, h.y, h.z);
    part(neck, G.taper, fur, [16, 0, 0], [14 * k, 36, 14 * k], [0, 0, -HALF]);
    for (let j = 0; j < 4; j++) addSnake(neck, 2 + j * 7, 9 * k, (j % 2 ? 1 : -1) * 6, i * 4 + j + 8);
    const head = group(neck, 33, 0, 0);
    head.scale.setScalar(k);
    part(head, G.sphere, fur, [0, 0, 0], [15, 13, 14]);
    part(head, G.box, fur, [9, 7, 0], [10, 5, 20]);
    part(head, G.box, fur, [16, -1.5, 0], [18, 9.5, 12]);
    part(head, G.sphere, nose, [25.5, 1, 0], [3.6, 3.2, 4.8]);
    for (const s of [-1, 1]) {
      part(head, G.wedge, fur, [-4, 14, s * 9], [5, 13, 3], [s * 0.3, 0, 0.25]);
      part(head, G.sphere, fur, [11, -5, s * 6], [8, 4.6, 3.4]);
      part(head, G.wedge, bone, [21, -8, s * 4.4], [1.5, 6, 1.5], [Math.PI, 0, 0]);
    }
    const eye = eyes(head, [10.6, 4.4, 0], h.eye, 2.2, 7.6);
    const jaw = group(head, 4, -6, 0);
    part(jaw, G.box, fur, [9.5, -2.4, 0], [17, 4.6, 10.4]);
    glowing(part(jaw, G.slab, lit(h.maw), [10, 0.4, 0], [14, 1.2, 7.4]));
    for (const s of [-1, 1]) part(jaw, G.wedge, bone, [16, 2.6, s * 4], [1.4, 5, 1.4]);
    for (let j = 0; j < 4; j++) part(jaw, G.wedge, bone, [4 + j * 3, 1.6, (j % 2 ? 1 : -1) * 4.4], [0.9, 2.6, 0.9]);
    const o = { neck, head, jaw, eye, side, up: h.up, i, fire: null, drips: null };
    if (i === 0) {
      o.fire = flame(jaw, [15, 1.5, 0], 4, 13, 0xff6a1f, 0xffd24a);
      o.fire.root.rotation.z = -HALF;
    } else if (i === 1) {
      // broken bronze muzzle
      for (let j = 0; j < 3; j++) part(head, G.torus, bronze, [11 + j * 6.5, -2, 0], [7.4 - j * 0.5, 8.4 - j * 0.7, 6], [0, HALF, 0]);
      part(head, G.cyl, bronze, [17, 6.2, 0], [0.9, 16, 0.9], [0, 0, HALF + 0.12]);
      part(head, G.cyl, bronze, [17, -2, 7.2], [0.9, 15, 0.9], [0, 0, HALF]);
      part(head, G.ring, bronze, [2, 0, 0], [14.4, 13.4, 9], [0, HALF, 0.2]);
    } else {
      o.drips = [0, 1, 2].map(j => glowing(part(jaw, G.cone, venom, [6 + j * 4.6, -5, j % 2 ? 4.4 : -4.4], [1.1, 8, 1.1], [Math.PI, 0, 0])));
    }
    return o;
  });
  const tail = chain(body, [-76, 84, 0], 9, 11, 7.6, 3.6, tailM);
  const dragon = tail.tip;
  part(dragon, G.sphere, tailM, [3, 0, 0], [8, 5.4, 6]);
  part(dragon, G.box, tailM, [10, -0.6, 0], [10, 4.6, 5.6]);
  const dJaw = part(dragon, G.box, tailM, [9, -4, 0], [9, 1.8, 4.6]);
  eyes(dragon, [6, 2.6, 0], 0xc8e04a, 1.2, 3.6);
  const hornGeo = sweep('cerbHorn', HORN, [1.9, 1.5, 1, 0.3], 7, 10);
  for (const s of [-1, 1]) part(dragon, hornGeo, horn, [0, 4, s * 3], [1, 1, s]);
  for (let i = 0; i < 6; i++) part(tail.joints[i + 1], G.wedge, horn, [5, 6 - i * 0.5, 0], [1.6, 5 - i * 0.4, 1]);
  const leg = (x, z, hind) => {
    const l = limb(body, [x, hind ? 59 : 62, z], { mat: hind ? haunch : fur, len: 30, r: hind ? 12.5 : 11 }, { mat: fur, len: 28, r: 8.5 });
    glowing(part(l.joint, G.box, lava, [7.2, -13, 0], [2, 17, 3], [0, 0, 0.1]));
    glowing(part(l.joint, G.box, lava, [4, -23, z > 0 ? 5.6 : -5.6], [5, 2, 2], [0, 0, 0.5]));
    const paw = group(l.end);
    part(paw, G.sphere, fur, [5, 3, 0], [14, 6.6, 12]);
    claws(paw, bone, 4, 7.6, 2, 5.4, 1.2, [14, 4.4, 0]);
    return { l, hind, paw, ph: (x > 0 ? 0 : 2.2) + (z > 0 ? 0.7 : 0) };
  };
  const legs = [leg(30, 22, false), leg(30, -22, false), leg(-55, 22, true), leg(-55, -22, true)];
  const pose = poser(POSE);
  return finish(root, [fur, haunch], (e, rig) => {
    const t = e.anim, s = e.state, m = rig.move, ph = phaseOf(e), p = pose(s, ease(e, 0.14));
    const run = s === 'charge' ? 1 : m, g = t * (3.4 + run * 7.6), sync = ph >= 2 ? 0.25 : 1;
    let pitch = p[0], crouch = p[1];
    if (s === 'slam') { const f = (e.st * 1.25) % 1; if (f < 0.35) { pitch = -0.1; crouch = 8; } }
    legs.forEach(o => {
      const sw = Math.sin(g + o.ph), rest = o.hind ? 0.4 : 0.05, bend = crouch * 0.035;
      o.l.root.rotation.z = rest + sw * 0.6 * run + (o.hind ? bend : -bend) - pitch * (o.hind ? 0.4 : 1.4);
      o.l.joint.rotation.z = (o.hind ? -0.8 : -0.1) - Math.max(0, Math.cos(g + o.ph)) * 0.8 * run - bend * 1.4;
      o.paw.rotation.z = -(o.l.root.rotation.z + o.l.joint.rotation.z) * 0.85 - pitch;
    });
    body.position.y = Math.abs(Math.sin(g)) * 4 * run - crouch + Math.sin(t * 2) * 0.8;
    body.rotation.z = pitch + Math.sin(g) * 0.04 * run;
    body.scale.setScalar(blinkScale(e));
    links.rotation.z = Math.sin(t * 2.6) * 0.2 - run * 0.5;
    heads.forEach(h => {
      const q = t * 1.3 + h.i * 2.1 * sync, bark = Math.max(0, Math.sin(t * 7 + h.i * 2.1 * sync));
      const sleep = p[6], awake = 1 - sleep;
      const lead = (s === 'cone' && h.i === 0) || (s === 'beam' && h.i === 1) ? 1 : 0;
      h.neck.rotation.z = h.up + p[2] + p[5] * 0.3 + Math.sin(q) * 0.1 * awake + lead * 0.15 - sleep * (0.1 + h.i * 0.06);
      h.neck.rotation.y = -h.side * (0.55 - lead * 0.3) + Math.sin(q * 0.7 + 1) * 0.16 * awake + Math.sin(t * 2.4 + h.i * 1.2) * p[4] * 0.7;
      h.head.rotation.z = -h.up - p[2] * 0.8 + p[5] * 0.9 + Math.sin(q * 1.4) * 0.1 * awake - sleep * 0.25;
      h.head.rotation.x = Math.sin(q * 0.9 + 2) * 0.16 * awake + sleep * h.side * 0.3;
      const open = p[3] * (s === 'volley' || s === 'chase' ? 0.4 + bark : 1) + lead * 0.6 + Math.max(0, Math.sin(q * 2.2)) * 0.18 * awake;
      h.jaw.rotation.z = -Math.min(1.1, open) * (h.i === 1 ? 0.6 : 1);
      const lid = 1 - sleep * 0.85;
      h.eye[0].scale.set(2.2, 2.2 * lid, 2.2); h.eye[1].scale.set(2.2, 2.2 * lid, 2.2);
      if (h.fire) flicker(h.fire, t, 0.35 + open * 0.9 + lead * 2.2 + ph * 0.2);
      if (h.drips) h.drips.forEach((d, j) => { d.scale.y = (4 + Math.sin(t * 2.2 + j * 2) * 3 + ph * 2) * awake + 1; d.position.y = -2.6 - d.scale.y * 0.5; });
    });
    const stir = ph >= 1 ? 2.4 : 1;
    for (let i = 0; i < mane.length; i++) {
      const sn = mane[i], j = sn.userData.i;
      sn.rotation.set(Math.sin(t * 2.6 * stir + j * 1.7) * 0.3 * stir, sn.userData.y + Math.sin(t * 1.4 + j) * 0.5, Math.cos(t * 2.1 * stir + j * 2.3) * 0.3 * stir);
      sn.scale.y = (0.9 + (j % 3) * 0.2) * (ph >= 1 ? 1.35 : 1);
    }
    tail.root.rotation.z = Math.PI + 0.5 - p[7] * 0.9 + Math.sin(t * 1.6) * 0.1;
    for (let i = 1; i < tail.joints.length; i++) {
      tail.joints[i].rotation.z = -0.11 + p[7] * 0.1 + Math.sin(t * 2 - i * 0.6) * 0.1;
      tail.joints[i].rotation.y = Math.sin(t * 1.7 - i * 0.7) * 0.22;
    }
    dragon.rotation.z = -0.3 + Math.sin(t * 2.3) * 0.2;
    dJaw.rotation.z = -0.1 - Math.max(0, Math.sin(t * 3.1)) * 0.3;
    const hot = 0.7 + Math.sin(t * (4 + ph * 3)) * 0.15 + ph * 0.15;
    lava.color.setRGB(1, 0.18 + hot * 0.32, hot * 0.12);
  });
}
