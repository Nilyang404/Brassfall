// Act II spirits: shade, keres, lampad, empusa.
import { G, TAU, chain, drape, eyes, finish, ghost, group, lathe, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, claws, ease, flame, flap, flicker, sat, stride, wing } from './common.js';

const SHADE_TAIL = [[0.01, 0], [1.6, 3], [3.6, 9], [5.6, 15], [6.6, 20], [5.8, 24]];
const KER_SKIRT = [[6.4, 0], [5.8, 4], [4.6, 9], [3.9, 13]];
const LAMP_GOWN = [[6.6, 0], [6.2, 3], [5, 10], [4, 17], [3.6, 21], [4.3, 25], [3.4, 28]];
const EMP_SKIRT = [[5.4, 0], [4.7, 3], [3.7, 7]];
const HAIR = [[0, 0, 0], [-3, -6, 0], [-5, -16, 0], [-4, -26, 0], [-7, -32, 0]];

// Translucent teal spirit: darker core, trailing smoke instead of legs.
function shade() {
  const root = newRoot(), body = group(root);
  const veil = ghost(0x7fb0a8, 0.55), pale = ghost(0xb8dccf, 0.36), core = paint('cloth', 0x1c2e2c), pit = lit(0x0b1514);
  part(body, lathe('shadeTail', SHADE_TAIL), veil, [-1, 2, 0]);
  const tail = chain(body, [-2, 12, 0], 4, 4.5, 3.4, 0.8, veil);
  part(body, G.sphere, veil, [0, 26, 0], [5.6, 8, 7]);
  part(body, G.sphere, core, [-0.6, 24, 0], [2.4, 7, 3.2]);
  part(body, G.sphere, core, [-1, 14, 0], [1.8, 5, 2.2]);
  part(body, G.sphere, veil, [0, 31, 0], [4.6, 3.4, 9]);
  part(body, G.sphere, pit, [5.1, 27, 0], [1.2, 1.9, 1.9]);
  part(body, G.torus, pale, [5.5, 27, 0], 2.4, [0, HALF, 0]);
  // burial shroud
  part(body, drape('shadeShroudB', 15, 21, 0.2, 0.3, 0.5), pale, [-4.6, 32.5, 0]);
  part(body, drape('shadeShroudF', 12, 12, 0.12, 0.25, 0.5), pale, [4.8, 32, 0], 1, [0, Math.PI, 0]);
  for (let i = 0; i < 4; i++) part(body, G.blade, pale, [-7 + (i % 2) * 2, 10, (i - 1.5) * 4.6], [1.6, 5.5, 5], [0, HALF, 0.2 * (i - 1.5)]);
  const head = group(body, 1.6, 37.5, 0);
  part(head, G.sphere, veil, [0, 0, 0], [4.8, 5.8, 4.6]);
  part(head, G.sphere, core, [-0.4, 0, 0], 2.2);
  for (const side of [-1, 1]) part(head, G.sphere, pit, [3.7, 1, side * 1.9], [1.1, 1.6, 1.3]);
  const mouth = part(head, G.sphere, pit, [4.1, -2.6, 0], [1, 1.9, 1.4]);
  const arms = [-1, 1].map(side => {
    const a = limb(body, [1, 30.5, side * 8], { mat: veil, len: 9, r: 2 }, { mat: veil, len: 9, r: 1.6 });
    for (let i = -1; i <= 1; i++) part(a.end, G.cone, veil, [0, -3.6, i * 1.3], [0.6, 7.5, 0.6], [Math.PI + i * 0.25, 0, 0]);
    return a;
  });
  const wisps = [0, 1, 2].map(i => part(root, G.sphere, pale, [0, 0, 0], 1.6 - i * 0.3));
  return finish(root, [core], (e, rig) => {
    const t = e.anim, wind = e.state === 'windup', k = wind ? 1 - sat(e.st / 0.28) : 0;
    body.position.y = 3 + Math.sin(t * 2.6) * 1.6;
    body.rotation.z = wind ? 0.28 - k * 0.2 : -0.1 - rig.move * 0.24;
    body.rotation.x = Math.sin(t * 1.4) * 0.06;
    tail.root.rotation.z = Math.PI + 0.7 - rig.move * 0.5 + Math.sin(t * 3.4) * 0.14;
    for (let i = 1; i < tail.joints.length; i++) {
      tail.joints[i].rotation.z = Math.sin(t * 4 - i * 0.9) * 0.3;
      tail.joints[i].rotation.y = Math.cos(t * 3.1 - i) * 0.3;
    }
    head.rotation.z = Math.sin(t * 1.7) * 0.1 + (wind ? 0.3 : 0);
    head.rotation.x = Math.sin(t * 1.1) * 0.14;
    mouth.scale.y = wind ? 3 : 1.9 + Math.sin(t * 2.2) * 0.5;
    arms.forEach((a, i) => {
      a.root.rotation.z = wind ? 2.5 : 1.2 + Math.sin(t * 2 + i * 2) * 0.14 + rig.move * 0.2;
      a.root.rotation.x = (i ? -1 : 1) * (wind ? 0.5 : 0.12);
      a.joint.rotation.z = wind ? 0.9 : 0.35 + Math.sin(t * 2.6 + i) * 0.12;
    });
    wisps.forEach((w, i) => {
      const f = (t * 0.5 + i / 3) % 1, a = t * 1.3 + i * 2.1;
      w.position.set(-4 + Math.cos(a) * 5, 2 + f * 16, Math.sin(a) * 6);
      w.scale.setScalar((1.6 - i * 0.3) * (1 - f));
    });
  });
}

// Winged death-spirit in a blood-red robe; flies, hangs, dives, lands.
function keres() {
  const root = newRoot(), fly = group(root, 0, 64, 0), body = group(fly, 0, -20, 0);
  const skin = paint('skin', 0x3a4870), robe = paint('cloth', 0x8a2222), feather = paint('feather', 0x34344a), membrane = paint('cloth', 0x5a4868);
  const bone = paint('bone', 0xe6dcc2), gore = paint('fur', 0x1c1620), blood = paint('cloth', 0xc82c24);
  const rags = [paint('linen', 0xc8b888), paint('cloth', 0x4c4476), robe, paint('linen', 0xd8d4c8)];
  const legs = [-1, 1].map(side => {
    const l = limb(body, [0, 17, side * 2.6], { mat: skin, len: 8, r: 1.7 }, { mat: skin, len: 8, r: 1.3 });
    part(l.end, G.sphere, skin, [1.4, -0.4, 0], [2.6, 1.1, 1.6]);
    claws(l.end, bone, 3, 2.4, 0.5, 1, 1.2, [2.6, 0, 0]);
    return l;
  });
  part(body, lathe('keresSkirt', KER_SKIRT), robe, [0, 9, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.3;
    part(body, G.blade, rags[i % 4], [Math.cos(a) * 5.8, 7 - (i % 3), Math.sin(a) * 5.8], [2, 4.6 + (i % 3), 3.4], [0, HALF - a, 0]);
  }
  part(body, G.cyl, robe, [0, 22.6, 0], [3.5, 3, 4]);
  part(body, G.sphere, robe, [0, 27, 0], [3.9, 5.6, 5]);
  part(body, G.ring, blood, [0, 22.6, 0], [3.9, 4.4, 4], [HALF, 0, 0]);
  part(body, G.sphere, skin, [2.5, 29.6, 0], [1.6, 2.6, 2]);
  part(body, G.cyl, skin, [0.2, 32, 0], [1.4, 3, 1.4]);
  for (const side of [-1, 1]) part(body, G.dome, robe, [0, 28.6, side * 4.8], [3, 2.8, 2.6], [side * 0.5, 0, 0]);
  const arms = [-1, 1].map(side => {
    const a = limb(body, [0, 30, side * 5.6], { mat: skin, len: 8, r: 1.4 }, { mat: skin, len: 8.5, r: 1.1 });
    part(a.end, G.sphere, skin, [0, -0.8, 0], 1.6);
    claws(a.end, bone, 3, 4.6, 0.5, 1.1, 0.25, [0, -1.4, 0]);
    return a;
  });
  const head = group(body, 0.6, 36, 0);
  part(head, G.sphere, skin, [0, 0, 0], [4, 4.6, 3.9]);
  part(head, G.dome, gore, [-0.9, 0.5, 0], [4.5, 4.6, 4.5]);
  for (let i = 0; i < 5; i++) part(head, G.sphere, gore, [-2.4 - Math.abs(i - 2) * -0.6, -4, (i - 2) * 1.9], [1.5, 5 - Math.abs(i - 2) * 0.6, 1.4]);
  eyes(head, [3.5, 0.7, 0], 0xf4f4ff, 0.8, 1.6);
  for (const side of [-1, 1]) part(head, G.wedge, bone, [3.7, -2.6, side * 0.9], [0.5, 2.8, 0.5], [Math.PI, 0, 0]);
  part(head, G.sphere, blood, [3.2, -2.9, 0], [1, 1.3, 1.8]);
  part(head, G.sphere, blood, [3.5, 2.6, 0.6], [0.6, 1.5, 0.8]);
  const wings = [-1, 1].map(side => {
    const w = wing(body, [-2.6, 30, side * 3], side, membrane, 4, 29, 13, 1.35, 0.8, 0.3);
    const f = wing(w.pivot, [-0.8, 0.4, 0], side, feather, 6, 33, 6, 1.6, 0.9);
    part(f.fan, G.cyl, skin, [15, 0.8, 0], [1, 30, 1], [0, 0, HALF]);
    part(f.fan, G.wedge, bone, [31, 2, 0], [1, 5.6, 1], [0, 0, -0.5]);
    return w;
  });
  let y = 44, pitch = 0, fold = 0, up = 0.3;
  return finish(root, [skin, robe], (e, rig) => {
    const t = e.anim, s = e.state, r = ease(e);
    const wind = s === 'wind', dive = s === 'charge', rest = s === 'rest';
    y += ((rest ? 0 : dive ? 9 : wind ? 56 : 44) - y) * r;
    pitch += ((rest ? -0.2 : dive ? -1.25 : wind ? 0.4 : -0.12 - rig.move * 0.4) - pitch) * r;
    fold += ((rest ? 0.95 : dive ? 0.7 : 0) - fold) * r;
    up += ((wind ? 0.9 : rest ? -0.5 : dive ? 0.25 : 0.2) - up) * r;
    fly.position.y = y + 20 + (rest ? 0 : Math.sin(t * 3) * 2.4);
    fly.rotation.z = pitch;
    const beat = wind ? 16 : 8, amp = rest ? 0.04 : dive ? 0.08 : wind ? 0.25 : 0.5;
    wings.forEach(w => flap(w, up + Math.sin(t * beat) * amp, fold));
    legs.forEach((l, i) => {
      l.root.rotation.z = rest ? 0.25 : dive ? 0.1 : -0.25 + Math.sin(t * 2 + i * 1.6) * 0.14;
      l.joint.rotation.z = rest ? -0.5 : dive ? -0.1 : -0.5 + Math.sin(t * 2.4 + i) * 0.14;
    });
    arms.forEach((a, i) => {
      const side = i ? 1 : -1;
      a.root.rotation.z = dive ? 2.5 : wind ? 0.5 : rest ? 0.3 : 0.35 + Math.sin(t * 2.2 + i * 2) * 0.12;
      a.root.rotation.x = -side * (wind ? 1.1 : dive ? 0.2 : 0.3);
      a.joint.rotation.z = dive ? 0.25 : wind ? 1.2 : 0.7;
    });
    head.rotation.z = dive ? 0.9 : wind ? -0.3 : Math.sin(t * 1.6) * 0.1 + 0.1;
  });
}

// Torch nymph of Hekate: floating hair, two torches of green fire.
function lampad() {
  const root = newRoot(), body = group(root);
  const skin = paint('skin', 0xb8c8cf), gown = paint('cloth', 0x2c2a36), saffron = paint('cloth', 0xd08a2a), hair = paint('fur', 0x20202c);
  const silver = paint('steel', 0xdfe3ea), wood = paint('wood', 0x8a8088), bronze = paint('bronze', 0xffffff);
  part(body, lathe('lampGown', LAMP_GOWN), gown, [0, 2, 0], [1, 1, 1.05]);
  part(body, G.ring, saffron, [0, 3, 0], [6.3, 6.6, 6.3], [HALF, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5;
    part(body, G.cyl, saffron, [Math.cos(a) * 5.1, 10, Math.sin(a) * 5.3], [0.7, 15, 0.7], [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]);
  }
  for (const side of [-1, 1]) part(body, G.sphere, skin, [1.6, 1.4, side * 2], [2.6, 1.2, 1.4], [0, 0, -0.5]);
  part(body, drape('lampCape', 11, 23, 0.16, 0.4, 0.8), saffron, [-3.6, 29.5, 0]);
  for (const side of [-1, 1]) part(body, G.dome, saffron, [0, 28, side * 4], [3.2, 2.6, 2.6], [side * 0.4, 0, 0]);
  part(body, G.plate, silver, [4.2, 25.6, 0], 2, [0, 0, HALF]);
  part(body, G.sphere, gown, [4.5, 25.6, 0], 0.9);
  part(body, G.cyl, skin, [0.2, 31, 0], [1.3, 3, 1.3]);
  const head = group(body, 0.4, 35, 0);
  part(head, G.sphere, skin, [0, 0, 0], [3.8, 4.4, 3.7]);
  for (const side of [-1, 1]) part(head, G.wedge, skin, [-0.4, 0.6, side * 4.4], [0.8, 3.4, 0.5], [side * 1.2, 0, 0]);
  const eye = eyes(head, [3.3, 0.5, 0], 0x7dff9a, 0.85, 1.6);
  part(head, G.arc, silver, [2.4, 4.6, 0], [3.4, 3.6, 3.4], [0, HALF, Math.PI]);
  part(head, G.gem, silver, [3.6, 2.6, 0], 0.8);
  part(head, G.dome, hair, [-0.7, 0.5, 0], [4.3, 4.6, 4.3]);
  const strand = sweep('lampHair', HAIR, [1.7, 1.6, 1.3, 0.9, 0.3]);
  const locks = [-3, -2, -1, 0, 1, 2, 3].map(i => {
    const p = group(head, -2 - (3 - Math.abs(i)) * 0.5, 1.4, i * 1.1);
    p.rotation.y = -i * 0.36;
    part(p, strand, hair, [0, 0, 0], 1 - Math.abs(i) * 0.04);
    return p;
  });
  const arms = [-1, 1].map(side => {
    const a = limb(body, [0, 28.6, side * 4.8], { mat: skin, len: 7.5, r: 1.3 }, { mat: skin, len: 7.5, r: 1.1 });
    part(a.end, G.sphere, skin, [0, -0.4, 0], 1.5);
    const torch = group(a.end);
    torch.rotation.order = 'ZYX';
    part(torch, G.cyl, wood, [0, 3, 0], [0.75, 17, 0.75]);
    part(torch, G.flare, bronze, [0, 12.6, 0], [2.7, 3.6, 2.7]);
    part(torch, G.torus, bronze, [0, 9.6, 0], 1.3, [HALF, 0, 0]);
    const up = flame(torch, [0, 14.6, 0], 2.5, 6, 0x7dff9a, 0xe4ffd0);
    const down = flame(torch, [-1.6, 13.6, side * 1.4], 1.5, 10, 0x4fe07a, 0x7dff9a, -1);
    return { a, torch, up, down, side };
  });
  return finish(root, [skin, gown], (e, rig) => {
    const t = e.anim, cast = e.state === 'cast', lean = -rig.move * 0.14;
    body.position.y = 3 + Math.sin(t * 2.2) * 1.2;
    body.rotation.z = lean + (cast ? 0.08 : 0);
    head.rotation.y = cast ? 0 : Math.sin(t * 0.9) * 0.25;
    locks.forEach((p, i) => {
      p.rotation.z = -0.25 - rig.move * 0.3 + Math.sin(t * 1.2 + i * 0.9) * 0.16;
      p.rotation.x = Math.sin(t * 0.9 + i * 1.7) * 0.14;
    });
    arms.forEach((h, i) => {
      const A = cast ? 2.5 + Math.sin(t * 9 + i) * 0.08 : 0.3 + Math.sin(t * 1.8 + i * 2) * 0.1, B = cast ? 0.3 : 0.75;
      h.a.root.rotation.z = A;
      const out = cast ? 0.5 : 0.95;
      h.a.root.rotation.x = -h.side * out;
      h.a.joint.rotation.z = B;
      h.torch.rotation.z = -(A + B + lean) + (cast ? 0 : -0.15);
      h.torch.rotation.x = h.side * (out - 0.2);
      flicker(h.up, t, cast ? 1.9 : 1);
      flicker(h.down, t, cast ? 0.5 : 1);
    });
    const glow = cast ? 1.5 + Math.sin(t * 30) * 0.3 : 0.85;
    eye[0].scale.setScalar(glow); eye[1].scale.setScalar(glow);
  });
}

// Flame-haired demoness: one bronze leg, one donkey leg, a bronze sickle.
function empusa() {
  const root = newRoot(), body = group(root);
  const skin = paint('skin', 0xd8c9bd), robe = paint('cloth', 0x2c2832), bronze = paint('bronze', 0xffffff), fur = paint('fur', 0xa8a8b0);
  const gold = paint('gold', 0xffffff), hide = paint('cloth', 0x8a5c74), dark = paint('steel', 0x4c4c56), red = paint('fur', 0x8a2218), bone = paint('bone', 0xf0e8d8);
  // bronze prosthetic (her left, -Z)
  const legL = limb(body, [0, 19, -2.8], { mat: bronze, len: 9, r: 2 }, { mat: bronze, len: 8.4, r: 1.5 });
  part(legL.joint, G.sphere, bronze, [0, 0, 0], 2.2);
  part(legL.joint, G.sphere, dark, [0, 0, -1.9], 0.8);
  part(legL.root, G.torus, dark, [0, -4.5, 0], 2, [HALF, 0, 0]);
  part(legL.end, G.torus, dark, [0, 0.6, 0], 1.5, [HALF, 0, 0]);
  part(legL.end, G.wedge, bronze, [2, -0.8, 0], [1.5, 5, 1.2], [0, 0, -HALF]);
  // donkey leg (her right, +Z): thigh, backward hock, cannon bone, hoof
  const legR = limb(body, [0, 19, 2.8], { mat: fur, len: 7.6, r: 2.5 }, { mat: fur, len: 6.2, r: 1.7 });
  const cannon = group(legR.end);
  part(cannon, G.cyl, fur, [0, -2.6, 0], [1.2, 5.4, 1.2]);
  part(cannon, G.sphere, fur, [0, -4.6, 0], [1.9, 1.5, 1.9]);
  part(cannon, G.taper, dark, [0.3, -6.2, 0], [2, 2.2, 1.9]);
  part(body, lathe('empSkirt', EMP_SKIRT), robe, [0, 16.5, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4;
    part(body, G.blade, robe, [Math.cos(a) * 5, 15.5, Math.sin(a) * 5], [2.2, 3.6, 3], [0, HALF - a, 0]);
  }
  part(body, G.sphere, robe, [0, 27.6, 0], [3.7, 5.8, 4.7]);
  part(body, G.ring, gold, [0, 23.6, 0], [3.8, 4.4, 3.8], [HALF, 0, 0]);
  part(body, G.ring, gold, [0.4, 22.6, 0], [4, 4.6, 4], [HALF + 0.3, 0, 0.2]);
  part(body, G.sphere, gold, [4.6, 23.6, 1.2], [1.6, 1, 1.2]);
  part(body, G.ring, gold, [0, 32, 0], [2.8, 3.3, 2.8], [HALF, 0, 0]);
  part(body, G.cyl, skin, [0.2, 33, 0], [1.3, 2.6, 1.3]);
  const head = group(body, 0.4, 37, 0);
  part(head, G.sphere, skin, [0, 0, 0], [3.9, 4.4, 3.8]);
  for (const side of [-1, 1]) {
    part(head, G.wedge, skin, [-0.4, 0.8, side * 4.6], [0.9, 3.8, 0.5], [side * 1.25, 0, 0]);
    part(head, G.torus, gold, [-0.2, -2.6, side * 4], 1.3, [0, 0, 0]);
    part(head, G.sphere, lit(0x0c0c12), [3.4, 0.6, side * 1.6], [0.7, 1, 1.1]);
    part(head, G.sphere, lit(0xffb040), [3.9, 0.6, side * 1.6], 0.35);
    part(head, G.wedge, bone, [3.5, -2.4, side * 0.8], [0.4, 1.6, 0.4], [Math.PI, 0, 0]);
  }
  part(head, G.dome, red, [-0.6, 0.8, 0], [4.4, 4.6, 4.4]);
  for (let i = 0; i < 5; i++) part(head, G.cone, red, [-1 + Math.cos(i * 1.26) * 2.6, 4.6, Math.sin(i * 1.26) * 2.8], [1.7, 4.4, 1.7], [Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5]);
  const hairFire = flame(head, [-0.8, 5, 0], 5, 12, 0xff5a1f, 0xffc23a);
  const arms = [-1, 1].map(side => {
    const m = side < 0 ? bronze : skin;
    const a = limb(body, [0, 30.4, side * 5.3], { mat: m, len: 8, r: 1.5 }, { mat: m, len: 8, r: 1.25 });
    part(a.root, G.dome, robe, [0, -0.6, 0], [2.6, 3, 2.6]);
    part(a.end, G.sphere, skin, [0, -0.6, 0], 1.6);
    return a;
  });
  const sickle = group(arms[1].end, 0, -0.6, 0);
  part(sickle, G.cyl, dark, [3, 0, 0], [0.65, 10, 0.65], [0, 0, HALF]);
  part(sickle, G.sphere, bronze, [-2.2, 0, 0], 1);
  part(sickle, G.arc, bronze, [12.4, 0, 0], [5, 5.6, 1.3], [0, 0, -0.35]);
  const wings = [-1, 1].map(side => {
    const w = wing(body, [-3, 30, side * 2.4], side, hide, 3, 13, 7, 1.1, 0.7, 0.25);
    part(w.fan, G.cyl, hide, [6.5, 0.6, 0], [0.6, 13, 0.6], [0, 0, HALF]);
    return w;
  });
  const wisp = group(root, 0, 3, 0);
  const wispFire = flame(wisp, [0, 0, 0], 4.5, 15, 0xff5a1f, 0xffc23a);
  let gone = 0;
  return finish(root, [skin, robe, bronze], (e, rig) => {
    const t = e.anim, wind = e.state === 'windup', g = t * 11, m = rig.move, sw = Math.sin(g);
    gone += ((e.state === 'vanish' ? 1 : 0) - gone) * ease(e, 0.25);
    body.scale.set(Math.max(0.02, 1 - gone), Math.max(0.02, 1 - gone * 0.9), Math.max(0.02, 1 - gone));
    body.visible = gone < 0.97;
    wisp.scale.setScalar(Math.max(0.001, gone));
    wisp.visible = gone > 0.03;
    wisp.rotation.y = t * 5;
    flicker(wispFire, t, 1);
    flicker(hairFire, t, wind ? 1.4 : 1);
    // limp: the bronze leg swings stiff, the donkey leg hops
    legL.root.rotation.z = sw * 0.6 * m;
    legL.joint.rotation.z = -Math.max(0, Math.cos(g)) * 0.35 * m;
    legR.root.rotation.z = 0.55 - sw * 0.6 * m;
    legR.joint.rotation.z = -1.25 - Math.max(0, -Math.cos(g)) * 0.5 * m;
    cannon.rotation.z = 0.7 + Math.max(0, -Math.cos(g)) * 0.3 * m;
    body.position.y = Math.abs(Math.sin(g * 0.5 + 0.5)) * 2.4 * m + Math.sin(t * 2.4) * 0.3;
    body.rotation.x = sw * 0.1 * m;
    body.rotation.z = wind ? 0.16 : -0.12 * m;
    body.rotation.y = wind ? 0.6 : 0;
    arms[0].root.rotation.z = wind ? 0.9 : -sw * 0.5 * m + 0.1;
    arms[0].root.rotation.x = 0.25;
    arms[0].joint.rotation.z = wind ? 0.9 : 0.4;
    arms[1].root.rotation.z = wind ? 2.7 : 0.35 + sw * 0.4 * m;
    arms[1].root.rotation.x = -0.4;
    arms[1].joint.rotation.z = wind ? 0.5 : 0.9;
    sickle.rotation.z = wind ? 0.6 : -1.2;
    wings.forEach((w, i) => flap(w, 0.25 + Math.sin(t * 6 + i * 0.3) * 0.25, 0.3));
    head.rotation.y = wind ? -0.5 : Math.sin(t * 1.3) * 0.2;
  });
}

export const SPIRITS = { shade, keres, lampad, empusa };
