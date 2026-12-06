// Act II flesh-and-bone monsters: drowned, hellhound, sisyphean, eurynomos.
import { G, TAU, chain, drape, eyes, finish, ghost, group, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, arcOn, bare, claws, ease, sat, stride } from './common.js';

const WEED = [[0, 0, 0], [0.8, -4, 0.5], [0, -8, -0.4], [0.6, -12, 0]];

// Bloated pale corpse tangled in net, weed and rusted chain.
function drowned() {
  const root = newRoot(), body = group(root);
  const pale = paint('skin', 0xc9d2c8), vein = paint('cloth', 0x34505c), mud = paint('cloth', 0x3c3a34), rust = paint('steel', 0x9a6248);
  const weed = paint('cloth', 0x2e4c3a), net = paint('linen', 0x60705a), sand = paint('rock', 0x34343a), drip = ghost(0x9ab8c4, 0.7);
  const legs = [-1, 1].map(side => {
    const l = limb(root, [0, 13, side * 5.6], { mat: pale, len: 6, r: 3.3 }, { mat: pale, len: 5.5, r: 2.7 });
    part(l.end, G.sphere, mud, [1.8, -0.4, 0], [4.4, 1.7, 3.1]);
    return l;
  });
  const belly = part(body, G.sphere, pale, [1.5, 20, 0], [10.5, 11, 11]);
  part(body, G.sphere, pale, [-0.5, 28.5, 0], [8, 7.5, 9.6]);
  const C = [1.5, 20, 0], R = [10.6, 11.1, 11.1];
  const veins = [
    [[0.1, 0.9], [-0.2, 0.5], [-0.5, 0.1], [-0.3, -0.4], [-0.7, -0.7]],
    [[0.3, 0.7], [0.6, 0.3], [0.4, -0.1], [0.8, -0.5]],
    [[-0.2, 0.5], [0.1, 0.1], [0, -0.5], [0.3, -0.8]],
    [[-0.9, 0.6], [-1.1, 0.1], [-0.8, -0.3]],
  ];
  veins.forEach((p, i) => bare(body, sweep(`drVein${i}`, arcOn(C, R, p), [0.7, 0.6, 0.5, 0.25], 6, 14), vein, [0, 0, 0]));
  part(body, G.sphere, mud, [-5, 31, 5], [5, 3, 5]);
  part(body, G.sphere, mud, [-6, 17, -6], [5, 6, 5]);
  part(body, G.sphere, mud, [3, 11.5, 2], [7, 3, 8]);
  // net over the back, chain across the chest
  for (let i = 0; i < 3; i++) bare(body, G.torus, net, [-1.5, 21, 0], [11.4, 11.8, 11.4], [HALF + 0.5 + i * 0.5, 0.4, 0]);
  for (let i = 0; i < 2; i++) bare(body, G.torus, net, [-2.5, 21, 0], [11.4, 11.6, 11.4], [0, HALF + 0.5 - i, 0]);
  arcOn([0.5, 24, 0], [10.6, 11, 11.2], [[-0.9, 0.75], [-0.6, 0.5], [-0.3, 0.3], [0, 0.1], [0.3, -0.1], [0.6, -0.3], [0.9, -0.45], [1.2, -0.55]])
    .forEach((p, i) => part(body, G.ring, rust, p, 1.5, [i % 2 ? HALF : 0, 0.6, i % 2 ? 0 : 0.5]));
  const head = group(body, 3, 34, 0);
  part(head, G.sphere, pale, [0, 0, 0], [6.4, 5.6, 6.7]);
  part(head, G.sphere, pale, [3, -2.6, 0], [4.6, 2.6, 5.4]);
  eyes(head, [5.3, 1.5, 0], 0xeef2e4, 1.4, 3.1);
  const mouth = part(head, G.sphere, lit(0x121214), [5.9, -2.2, 0], [1.6, 1.6, 3.6]);
  part(head, G.sphere, sand, [6.4, -2.6, 0], [1.2, 1, 2.4]);
  const strand = sweep('drWeed', WEED, [0.95, 0.8, 0.55, 0.2], 6, 12);
  const weeds = [];
  for (let i = 0; i < 4; i++) weeds.push(bare(head, strand, weed, [5.4 - Math.abs(i - 1.5) * 0.8, -4, (i - 1.5) * 2.2], 0.85));
  for (let i = 0; i < 6; i++) {
    const a = 0.9 + (i / 5) * (TAU - 1.8);
    weeds.push(bare(head, strand, weed, [Math.cos(a) * 5, 3.6, Math.sin(a) * 5.4], 1, [0, -a, 0]));
  }
  part(head, G.dome, weed, [-0.6, 2.4, 0], [5.6, 3.6, 5.8]);
  const arms = [-1, 1].map(side => {
    const a = limb(body, [0, 29, side * 9.6], { mat: pale, len: 8, r: 2.9 }, { mat: pale, len: 7.5, r: 2.4 });
    part(a.end, G.sphere, mud, [0, -1, 0], [2.9, 2.6, 2.9]);
    claws(a.end, mud, 3, 2.6, 0.8, 1.6, 0.3, [0.6, -2.4, 0]);
    return a;
  });
  part(arms[1].end, G.gem, sand, [1.6, -3, 0], [3.6, 3, 3.6]);
  const drops = [0, 1, 2].map(() => part(root, G.sphere, drip, [0, 0, 0], [0.6, 1.3, 0.6]));
  return finish(root, [pale], (e, rig) => {
    const t = e.anim, g = t * 6, m = rig.move, wind = e.state === 'windup', sw = Math.sin(g);
    stride(legs, g, m, 0.5, 0.6);
    body.position.y = Math.abs(Math.cos(g)) * 1.2 * m;
    body.rotation.x = sw * 0.13 * (0.25 + m);
    body.rotation.z = wind ? 0.22 : -0.06 - m * 0.1;
    belly.scale.x = 10.5 + Math.sin(t * 2.4) * 0.5;
    head.rotation.x = Math.sin(t * 1.3) * 0.16;
    head.rotation.z = wind ? 0.3 : Math.sin(t * 0.8) * 0.06;
    mouth.scale.y = wind ? 3 : 1.6 + Math.sin(t * 1.9) * 0.4;
    weeds.forEach((w, i) => { w.rotation.z = Math.sin(t * 2.2 + i * 1.3) * 0.16 - m * 0.2; });
    arms.forEach((a, i) => {
      const side = i ? 1 : -1;
      a.root.rotation.z = wind ? 1.7 : 0.5 + m * 0.5 + Math.sin(g + i * Math.PI) * 0.25 * m + Math.sin(t * 1.5 + i) * 0.08;
      a.root.rotation.x = -side * (wind ? 0.9 : 0.25);
      a.joint.rotation.z = wind ? 0.3 : 0.7;
    });
    drops.forEach((d, i) => {
      const f = (t * 0.9 + i * 0.37) % 1;
      d.position.set(i === 0 ? 14 : -6 + i * 5, 24 - f * f * 24, i === 0 ? 10 : i === 1 ? -11 : 8);
      d.scale.setScalar(1 - f * 0.5);
    });
  });
}

// Two-headed hunting whelp: lava cracks along the ribs, a live snake for a tail.
function hellhound() {
  const root = newRoot(), body = group(root);
  const fur = paint('fur', 0x3c3632), belly = paint('fur', 0x76867c), lava = lit(0xff6a1f), bronze = paint('bronze', 0xffffff);
  const snake = paint('scales', 0x4e8048), bone = paint('bone', 0xf0e8d8), nose = paint('leather', 0x2a2228);
  part(body, G.capsule, fur, [-1, 17, 0], [5.6, 6.5, 5.2], [0, 0, HALF]);
  part(body, G.sphere, fur, [6.5, 18, 0], [6.6, 7, 6.2]);
  part(body, G.sphere, belly, [7.5, 14.6, 0], [5, 4.4, 4.6]);
  part(body, G.sphere, fur, [-9.5, 17.6, 0], [5.2, 5.8, 5.5]);
  for (let i = 0; i < 3; i++) part(body, G.arc, lava, [-6.5 + i * 5, 17.2, 0], [5.25, 6.3, 3.2], [0, HALF, (i - 1) * 0.16]).castShadow = false;
  part(body, G.box, lava, [-2, 23.2, 0], [15, 1.1, 1.3], [0, 0, 0]).castShadow = false;
  part(body, G.box, lava, [9.6, 16, 3.6], [1, 7, 1.3], [0.3, 0, 0.5]).castShadow = false;
  const heads = [-1, 1].map(side => {
    const neck = group(body, 9, 21.5, side * 3.3);
    part(neck, G.taper, fur, [4.2, 0, 0], [3.3, 9.5, 3.3], [0, 0, -HALF]);
    part(neck, G.ring, bronze, [5.6, 0, 0], [3.5, 3.5, 3.5], [0, HALF, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.6;
      part(neck, G.wedge, bronze, [5.6, Math.cos(a) * 4.6, Math.sin(a) * 4.6], [0.8, 2.6, 0.8], [a, 0, 0]);
    }
    const head = group(neck, 9.4, 0, 0);
    part(head, G.sphere, fur, [0, 0, 0], [4, 3.7, 3.7]);
    part(head, G.box, fur, [4.6, -0.2, 0], [5.6, 2.7, 3.1]);
    part(head, G.sphere, belly, [4.6, -1.2, 0], [2.6, 1.2, 1.7]);
    part(head, G.sphere, nose, [7.4, 0.5, 0], [1.1, 1, 1.3]);
    for (const s of [-1, 1]) {
      const torn = side < 0 && s < 0;
      part(head, G.wedge, fur, [-1.2, torn ? 3.6 : 4.6, s * 2.3], [1.5, torn ? 2 : 4.2, 0.9], [s * 0.25, 0, 0.2]);
      part(head, G.wedge, bone, [5.8, -1.9, s * 1.1], [0.5, 1.9, 0.5], [Math.PI, 0, 0]);
    }
    eyes(head, [2.7, 1.1, 0], 0xff3a1a, 0.75, 2.3);
    const jaw = group(head, 1.4, -1.7, 0);
    part(jaw, G.box, fur, [2.8, -0.5, 0], [5.2, 1.3, 2.7]);
    part(jaw, G.box, lava, [2.9, 0.3, 0], [4.4, 0.5, 2]).castShadow = false;
    for (const s of [-1, 1]) part(jaw, G.wedge, bone, [4.6, 0.8, s * 1], [0.45, 1.5, 0.45]);
    const drool = part(jaw, G.cone, lava, [4.4, -2, 0], [0.5, 2.4, 0.5], [Math.PI, 0, 0]);
    drool.castShadow = false;
    return { neck, head, jaw, drool, side };
  });
  const tail = chain(body, [-13.5, 19, 0], 6, 3.4, 1.5, 0.9, snake);
  part(tail.tip, G.sphere, snake, [1, 0, 0], [2.2, 1.3, 1.7]);
  eyes(tail.tip, [1.8, 0.7, 0], 0xffe040, 0.4, 1);
  part(tail.tip, G.box, lit(0xe02a2a), [3.8, -0.2, 0], [2, 0.25, 0.5]).castShadow = false;
  const leg = (x, z, hind) => {
    const l = limb(body, [x, 15.6, z], { mat: fur, len: 7.4, r: hind ? 2.6 : 2.2 }, { mat: belly, len: 7.2, r: 1.5 });
    part(l.end, G.sphere, belly, [0.9, -0.2, 0], [2.4, 1.3, 2]);
    claws(l.end, bone, 3, 1.6, 0.45, 1, 1.3, [2.2, 0, 0]);
    return { l, hind, ph: (x > 0 ? 0 : 2.4) + (z > 0 ? 0.5 : 0) };
  };
  const legs = [leg(7, 4.2, false), leg(7, -4.2, false), leg(-9.6, 4.4, true), leg(-9.6, -4.4, true)];
  return finish(root, [fur, belly], (e, rig) => {
    const t = e.anim, m = rig.move, g = t * (5 + m * 13), wind = e.state === 'windup', k = wind ? 1 - sat(e.st / 0.28) : 0;
    legs.forEach(o => {
      const s = Math.sin(g + o.ph), rest = o.hind ? 0.38 : 0.04;
      o.l.root.rotation.z = rest + s * 0.8 * m + (wind ? (o.hind ? 0.3 : -0.3) : 0);
      o.l.joint.rotation.z = (o.hind ? -0.75 : -0.08) - Math.max(0, Math.cos(g + o.ph)) * 0.9 * m - (wind ? 0.3 : 0);
    });
    body.position.y = Math.abs(Math.sin(g)) * 2 * m - (wind ? 2.2 : 0) + Math.sin(t * 3) * 0.3;
    body.rotation.z = Math.sin(g) * 0.1 * m + (wind ? 0.14 - k * 0.2 : 0);
    heads.forEach((h, i) => {
      const p = t * 1.4 + i * 2.3;
      h.neck.rotation.z = 0.62 + Math.sin(p) * 0.14 - m * 0.3 + (wind ? 0.25 - k * 0.5 : 0);
      h.neck.rotation.y = -h.side * (0.36 + Math.sin(p * 0.7) * 0.12);
      h.head.rotation.z = -0.62 + Math.sin(p * 1.3) * 0.12 + m * 0.2;
      h.head.rotation.x = Math.sin(p * 0.9 + 1) * 0.2;
      const open = wind ? 0.9 : 0.25 + Math.max(0, Math.sin(t * 3.1 + i * 2)) * 0.35 + m * 0.2;
      h.jaw.rotation.z = -open;
      h.drool.scale.y = 2.4 + Math.sin(t * 2.3 + i * 3) * 1.2;
    });
    tail.root.rotation.z = Math.PI - 0.25 + Math.sin(t * 2) * 0.15;
    for (let i = 1; i < tail.joints.length; i++) {
      tail.joints[i].rotation.y = Math.sin(t * 3.4 - i * 0.8) * 0.4;
      tail.joints[i].rotation.z = 0.1 + Math.cos(t * 2.2 - i * 0.6) * 0.18;
    }
    tail.tip.rotation.z = -0.6;
    const hot = 0.75 + Math.sin(t * 5) * 0.12 + (wind ? 0.25 : 0);
    lava.color.setRGB(1, 0.2 + hot * 0.3, hot * 0.1);
  });
}

// Damned giant chained to his boulder; heaves it overhead to throw.
function sisyphean() {
  const root = newRoot(), body = group(root);
  const skin = paint('skin', 0x9a8a7c), stone = paint('rock', 0x8c88a0), iron = paint('steel', 0x80808c), hair = paint('fur', 0xa4a4ac);
  const cloth = paint('leather', 0xc8a898), petr = paint('rock', 0xb4aea8), bronze = paint('bronze', 0xffffff), callus = paint('bone', 0xd0c0b0);
  const legs = [-1, 1].map(side => {
    const l = limb(root, [-2, 30, side * 10], { mat: skin, len: 14, r: 6 }, { mat: skin, len: 13, r: 5 });
    part(l.end, G.sphere, skin, [3, -0.4, 0], [9, 3.2, 6.4]);
    part(l.joint, G.ring, iron, [0, -9.6, 0], [5.6, 5.6, 5.6], [HALF, 0, 0]);
    part(l.joint, G.torus, iron, [-6.4, -9.6, 0], 2, [HALF, 0, 0]);
    return l;
  });
  part(body, drape('sisClothF', 14, 21, 0.08, 0.15, 1), cloth, [8.5, 32, 0], 1, [0, Math.PI, 0]);
  part(body, drape('sisClothB', 18, 19, 0.1, 0.2, 1), cloth, [-9, 32, 0]);
  part(body, G.ring, iron, [0, 31, 0], [10.6, 12.6, 10.6], [HALF, 0, 0]);
  part(body, G.plate, bronze, [10.6, 31, 0], 4.6, [0, 0, HALF]);
  const torso = group(body, 0, 30, 0);
  part(torso, G.sphere, skin, [0, 2, 0], [10, 8, 12]);
  part(torso, G.sphere, skin, [0.5, 11, 0], [10.5, 10, 12.6]);
  part(torso, G.sphere, skin, [1, 22, 0], [13, 12, 16]);
  for (const side of [-1, 1]) {
    part(torso, G.sphere, skin, [9.5, 22, side * 6.4], [5, 5.6, 6.6]);
    part(torso, G.gem, petr, [0, 29, side * 15], [8.6, 7.6, 8.6]);
    part(torso, G.gem, stone, [-5, 31, side * 10], [7, 6, 7]);
    part(torso, G.torus, iron, [1, 21, 0], [14.6, 21, 14.6], [0.6 * side, HALF, 0]);
  }
  const head = group(torso, 9, 32, 0);
  part(head, G.sphere, skin, [0, 0, 0], [7, 7.5, 6.8]);
  part(head, G.box, skin, [4.6, 1.6, 0], [4, 2.4, 8.4]);
  part(head, G.wedge, skin, [6.6, -0.6, 0], [1.8, 4, 1.8], [0, 0, -2.2]);
  eyes(head, [5.9, 0.4, 0], 0xe6dcc0, 0.9, 2.6);
  part(head, G.dome, hair, [-0.8, 1, 0], [7.6, 7.2, 7.5]);
  const mane = part(head, drape('sisHair', 13, 24, 0.12, 0.2, 2), hair, [-5.6, 2, 0]);
  const beard = part(head, G.cone, hair, [4.6, -10, 0], [5.4, 16, 5.8], [Math.PI, 0, 0.12]);
  part(head, G.sphere, hair, [5, -3.6, 0], [3.4, 2.6, 5.6]);
  const arms = [-1, 1].map(side => {
    const a = limb(torso, [2, 26, side * 19.5], { mat: skin, len: 17, r: 6.2 }, { mat: skin, len: 16, r: 5.4 });
    part(a.end, G.sphere, callus, [0, -3, 0], [6.4, 6, 6.4]);
    for (let i = -1; i <= 1; i++) part(a.end, G.box, callus, [3.4, -6.4, i * 3.6], [4, 5, 3.2]);
    part(a.joint, G.ring, iron, [0, -12, 0], [5.6, 5.6, 5.6], [HALF, 0, 0]);
    return a;
  });
  const rock = group(torso, -16, 24, 0);
  part(rock, G.gem, stone, [0, 0, 0], [19.5, 18.5, 19.5]);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.9 + 0.4;
    part(rock, G.gem, i % 2 ? petr : stone, [Math.cos(a) * 12 - 3, Math.sin(i * 2.3) * 11, Math.sin(a) * 13], 7.6 - (i % 3), [i, i * 2, 0]);
  }
  for (const s of [-1, 1]) part(rock, G.torus, iron, [0, 0, 0], [20.6, 20.6, 20.6], [s * 0.55, 0.25, 0]);
  let lift = 0, smash = 0, thrown = 0, wasAim = false;
  return finish(root, [skin], (e, rig) => {
    const t = e.anim, g = t * 4.6, m = rig.move, aim = e.state === 'aim', wind = e.state === 'windup', r = ease(e, 0.3);
    if (wasAim && !aim) thrown = 1;
    wasAim = aim;
    thrown = Math.max(0, thrown - 0.012);
    lift += ((aim ? 1 : 0) - lift) * r;
    smash += ((wind ? 1 : 0) - smash) * r;
    stride(legs, g, m, 0.42, 0.55, 0.12, -0.24);
    body.position.y = Math.abs(Math.cos(g)) * 2.2 * m - lift * 2;
    const up = Math.max(lift, smash);
    torso.rotation.z = -0.55 + up * 0.55 + Math.sin(t * 1.6) * 0.03 - m * 0.06;
    torso.rotation.x = Math.sin(g) * 0.07 * m;
    head.rotation.z = 0.5 - up * 0.35;
    beard.rotation.z = 0.12 + Math.sin(t * 2) * 0.06 + up * 0.3;
    mane.rotation.z = Math.sin(t * 1.7) * 0.05 - up * 0.3;
    arms.forEach((a, i) => {
      a.root.rotation.z = 0.55 + up * 2.35 + (1 - up) * Math.sin(g + i * Math.PI) * 0.3 * m;
      a.root.rotation.x = (i ? -1 : 1) * (0.12 - up * 0.3);
      a.joint.rotation.z = 0.35 + lift * 0.3 + smash * 0.6;
    });
    // boulder: on the back, hoisted overhead, gone after the throw and dragged back
    rock.position.set(-16 + lift * 20, 24 + lift * 34, 0);
    rock.rotation.z = lift * 0.8 + Math.sin(t * 1.6) * 0.02;
    rock.scale.setScalar(Math.max(0.05, 1 - thrown));
  });
}

// Corpse-eating daimon: fly-blue skin, unhinged jaw, vulture-skin cloak.
function eurynomos() {
  const root = newRoot(), body = group(root);
  const skin = paint('skin', 0x2e4c80, { emissive: 0x0c3a28, emissiveIntensity: 0.55 }), gut = paint('skin', 0x3a7070, { emissive: 0x0c3a28, emissiveIntensity: 0.4 });
  const bone = paint('bone', 0xd8d2b8), cloak = paint('feather', 0x8e7c66), cloak2 = paint('feather', 0x5c5068), gum = paint('skin', 0xb03c50), fly = lit(0x0c0c10);
  const legs = [-1, 1].map(side => {
    const l = limb(root, [-2, 21.5, side * 6], { mat: skin, len: 11, r: 2.8 }, { mat: skin, len: 10.5, r: 2.2 });
    part(l.end, G.sphere, skin, [1.6, -0.2, 0], [3.6, 1.6, 2.6]);
    claws(l.end, bone, 3, 4.4, 0.8, 1.7, 1.35, [3, 0.2, 0]);
    part(l.end, G.wedge, bone, [-2.6, 0.2, 0], [0.7, 3, 0.7], [0, 0, 1.4]);
    return l;
  });
  const torso = group(body, -2, 21, 0);
  part(torso, G.sphere, skin, [0, 1, 0], [6, 5, 7.4]);
  const belly = part(torso, G.sphere, gut, [3.6, 7, 0], [8.4, 9, 9]);
  part(torso, G.sphere, skin, [0, 16.5, 0], [7.4, 8, 9.2]);
  for (let i = 0; i < 4; i++) part(torso, G.sphere, skin, [-6.6 + i * 0.4, 10 + i * 4, 0], [1.6, 1.8, 1.6]);
  part(torso, G.dome, cloak, [-2.4, 21.5, 0], [8.4, 5.4, 11.6], [0, 0, 0.3]);
  const cape = group(torso, -7.6, 23.5, 0);
  part(cape, drape('eurCloak', 21, 27, 0.1, 0.4, 0.9), cloak, [0, 0, 0]);
  for (let i = 0; i < 7; i++) part(cape, G.blade, i % 2 ? cloak2 : cloak, [-3.6 - (i % 2), -29 + Math.abs(i - 3) * 1.6, (i - 3) * 4.3], [1.6, 6.5, 6], [0, HALF, (i - 3) * 0.12]);
  for (let i = 0; i < 5; i++) part(cape, G.blade, cloak2, [-1.8, -13 + (i % 2) * 3, (i - 2) * 4.6], [1.6, 5, 5], [0, HALF, (i - 2) * 0.1]);
  const head = group(torso, 3.6, 25, 0);
  part(head, G.sphere, skin, [0, 0, 0], [5.4, 5, 5]);
  part(head, G.box, skin, [3, 2, 0], [4.6, 2, 7.4]);
  part(head, G.box, skin, [5.6, -0.8, 0], [6.4, 2.6, 4.6]);
  part(head, G.box, gum, [5.8, -2.2, 0], [5.6, 1, 4]);
  eyes(head, [4.4, 1, 0], 0xffd24a, 1, 2.5);
  for (let i = 0; i < 5; i++) part(head, G.wedge, bone, [3.6 + (i % 3) * 2, -3.9, (i % 2 ? 1 : -1) * (1.7 - (i > 3 ? 1.7 : 0))], [0.55, 3.2 + (i % 2), 0.55], [Math.PI, 0, 0]);
  const jaw = group(head, 0.6, -2.6, 0);
  part(jaw, G.box, skin, [4.2, -1, 0], [7, 1.9, 4.3]);
  part(jaw, G.box, gum, [4.4, 0.1, 0], [5.8, 0.8, 3.5]);
  for (let i = 0; i < 5; i++) part(jaw, G.wedge, bone, [2.6 + (i % 3) * 2.2, 1.9, (i % 2 ? 1 : -1) * (1.5 - (i > 3 ? 1.5 : 0))], [0.55, 3 + (i % 2), 0.55]);
  const arms = [-1, 1].map(side => {
    const a = limb(torso, [1, 20, side * 10.4], { mat: skin, len: 14, r: 2.5 }, { mat: skin, len: 14, r: 1.9 });
    part(a.end, G.sphere, skin, [0, -1, 0], [2.6, 2.4, 2.8]);
    claws(a.end, bone, 4, 6.6, 0.75, 1.5, 0.35, [0, -2, 0]);
    return a;
  });
  const flies = [0, 1, 2, 3, 4, 5].map(() => part(root, G.sphere, fly, [0, 0, 0], 0.75));
  return finish(root, [skin, gut], (e, rig) => {
    const t = e.anim, g = t * 8, m = rig.move, wind = e.state === 'windup', k = wind ? 1 - sat(e.st / 0.28) : 0;
    stride(legs, g, m, 0.6, 0.7, 0.5, -0.9);
    body.position.y = Math.abs(Math.cos(g)) * 2 * m + Math.sin(t * 2) * 0.4;
    torso.rotation.z = -0.6 + (wind ? 0.4 - k * 0.3 : 0) + Math.sin(g) * 0.06 * m;
    torso.rotation.x = Math.sin(g) * 0.08 * m;
    belly.position.y = 7 + Math.sin(t * 3 + 1) * 0.5;
    cape.rotation.z = 0.35 + m * 0.3 + Math.sin(t * 2.4) * 0.05;
    head.rotation.z = 0.4 + (wind ? 0.25 : Math.sin(t * 1.5) * 0.08);
    head.rotation.y = wind ? 0 : Math.sin(t * 0.9) * 0.3;
    jaw.rotation.z = wind ? -1.35 : -0.7 - Math.max(0, Math.sin(t * 4)) * 0.3;
    arms.forEach((a, i) => {
      const side = i ? 1 : -1;
      a.root.rotation.z = wind ? 2.4 - k * 0.6 : 0.85 + Math.sin(g + i * Math.PI) * 0.4 * m + Math.sin(t * 1.4 + i) * 0.08;
      a.root.rotation.x = -side * (wind ? 0.6 : 0.2);
      a.joint.rotation.z = wind ? 0.9 : 0.5;
    });
    flies.forEach((f, i) => {
      const a = t * (3 + i * 0.6) + i * 2.1;
      f.position.set(10 + Math.cos(a) * (9 + i), 40 + Math.sin(a * 1.7 + i) * 8, Math.sin(a) * (11 + i));
    });
  });
}

export const BEASTS = { drowned, hellhound, sisyphean, eurynomos };
