// Act II boss: the three Erinyes in one model, a triangle of winged furies with bronze whips.
import { G, TAU, chain, eyes, finish, group, lathe, limb, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, blinkScale, ease, flame, flap, flicker, phaseOf, poser, wing } from './common.js';

const CHITON = [[7.2, 0], [6.2, 5], [4.7, 11]];
const ROBE = [[9.4, 0], [8.6, 6], [6.2, 20], [4.9, 31]];
const HAIR_SNAKE = [[0, 0, 0], [1.5, 4, 0], [-1, 8, 1], [1.5, 11, 0], [4, 12, 0]];
const RING_R = 21;
// whip arm shoulder, elbow, out; whip curl, whip lash; wing up, wing beat; lean; hover; off arm shoulder; wing fold
const POSE = {
  idle: [0.5, 0.8, 0.4, 0.25, 0.3, 0.35, 0.4, -0.05, 1, 0.4, 0],
  chase: [0.9, 0.7, 0.4, 0.2, 0.8, 0.3, 0.5, -0.2, 1, 0.5, 0],
  volley: [1.7, 0.2, 0.2, 0.05, 1, 0.4, 0.4, -0.1, 1, 0.6, 0],
  spiral: [1.5, 0.3, 1.1, 0.1, 0.6, 0.7, 0.3, 0, 1.2, 1.4, 0],
  slam: [2.9, 0.4, 0.2, -0.3, 1.2, 0.9, 0.2, 0.1, 0, 0.6, 0],
  nova: [1.4, 0.2, 1.4, 0.15, 0.4, 1, 0.15, 0.1, 1.3, 1.4, 0],
  cone: [1.4, 0.3, 0.9, 0.1, 1.4, 0.4, 0.4, -0.15, 0.6, 0.5, 0],
  beam: [0.6, 0.9, 0.4, 0.3, 0.2, 0.7, 0.3, 0, 1, 1.7, 0],
  rain: [0.6, 0.9, 0.4, 0.3, 0.2, 0.9, 0.3, 0.1, 1.4, 2.9, 0],
  summon: [0.6, 0.9, 0.4, 0.3, 0.2, 0.8, 0.3, 0.05, 1, 2.5, 0],
  cast: [0.6, 0.9, 0.4, 0.3, 0.2, 0.7, 0.3, 0, 1, 2.2, 0],
  wind: [2.4, 0.9, 0.3, -0.2, 0.3, 1.1, 0.15, 0.25, 1.9, 0.3, 0],
  charge: [1.6, 0.1, 0.2, 0, 0.3, 0.3, 0.05, -0.9, 0.25, 0.2, 0.7],
  rest: [0.3, 0.6, 0.2, 0.4, 0.1, -0.3, 0.03, -0.25, 0, 0.3, 0.9],
};

function fury(parent, kind, M) {
  const slot = group(parent), hover = group(slot), body = group(hover);
  body.scale.setScalar(kind === 2 ? 1.08 : 1);
  let legs = null;
  if (kind === 2) {
    part(body, lathe('furyRobe', ROBE), M.white, [0, 2, 0], [1, 1, 1.05]);
    part(body, G.ring, M.gold, [0, 4, 0], [8.8, 9.2, 8.8], [HALF, 0, 0]);
    for (let i = 0; i < 4; i++) part(body, G.sphere, M.blood, [Math.cos(i * 1.9) * (7.4 - i), 9 + i * 5, Math.sin(i * 1.9) * (7.6 - i)], [2.4, 3.4 - i * 0.4, 2.4]);
    for (const side of [-1, 1]) part(body, G.box, M.boot, [7, 1.6, side * 3.4], [6, 2.6, 3.4]);
  } else {
    legs = [-1, 1].map(side => {
      const l = limb(body, [0, 27, side * 3.6], { mat: M.skin, len: 12, r: 2.7 }, { mat: M.boot, len: 12, r: 2.4 });
      part(l.joint, G.ring, M.gold, [0, 0.6, 0], [2.7, 2.7, 2.7], [HALF, 0, 0]);
      part(l.end, G.box, M.boot, [1.8, -1.2, 0], [6.4, 2.8, 3.6]);
      return l;
    });
    part(body, lathe('furyChiton', CHITON), M.chiton, [0, 22, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.5;
      part(body, G.blade, M.wing, [Math.cos(a) * 6.4, 20, Math.sin(a) * 6.4], [2.4, 5.6, 3.6], [0, HALF - a, 0]);
    }
  }
  part(body, G.ring, M.gold, [0, 33.4, 0], [4.6, 5.4, 4.6], [HALF, 0, 0]);
  part(body, G.sphere, M.gold, [5.2, 33.4, 1], [1.8, 1.2, 1.4]);
  part(body, G.sphere, kind === 2 ? M.white : M.chiton, [0, 38.6, 0], [4.7, 7, 6.2]);
  part(body, G.sphere, kind === 2 ? M.white : M.chiton, [2.4, 40.5, 0], [3, 3, 5]);
  part(body, G.ring, M.gold, [0, 45, 0], [3.3, 3.9, 3.3], [HALF, 0, 0]);
  part(body, G.cyl, M.skin, [0.2, 46.6, 0], [1.7, 3, 1.7]);
  if (kind === 2) part(body, G.ring, M.gold, [0, 38, 0], [5.4, 8.6, 6.4], [0.6, 0, 0]);
  const head = group(body, 0.5, 51, 0);
  part(head, G.sphere, M.skin, [0, 0, 0], [4.6, 5.2, 4.5]);
  part(head, G.dome, M.hair, [-0.9, 0.8, 0], [5, 4.6, 5]);
  part(head, G.sphere, M.hair, [-3.2, -3.4, 0], [3.4, 7, 5]);
  const snakeGeo = sweep('furySnake', HAIR_SNAKE, [1.3, 1.2, 1, 0.9, 1.3], 7, 14);
  const snakes = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const a = (i / 7) * TAU;
    return part(head, snakeGeo, M.hair, [-0.8 + Math.cos(a) * 3, 3, Math.sin(a) * 3.2], 0.8 + (i % 3) * 0.12, [0, -a, 0]);
  });
  let eye;
  if (kind === 0) {
    // bronze dog-muzzle mask
    part(head, G.sphere, M.bronze, [1.5, 0.2, 0], [3.9, 4.7, 4.3]);
    part(head, G.box, M.bronze, [5.2, -1, 0], [4.6, 3, 3.4]);
    for (const side of [-1, 1]) part(head, G.wedge, M.bronze, [1, 6, side * 2.6], [1.4, 4.6, 0.9], [side * 0.2, 0, 0]);
    eye = eyes(head, [5, 1.3, 0], 0xff3030, 0.8, 1.9);
  } else {
    eye = eyes(head, [4.1, 0.6, 0], 0xff3030, 0.8, 1.9);
    for (const side of [-1, 1]) part(head, G.cyl, M.tear, [4.3, -1.6, side * 1.9], [0.35, 3.2, 0.35]).castShadow = false;
  }
  const arm = side => {
    const a = limb(body, [0, 43, side * 7], { mat: M.skin, len: 10, r: 2 }, { mat: M.skin, len: 10, r: 1.7 });
    part(a.joint, G.taper, M.bronze, [0, -6.6, 0], [2.2, 4.4, 2.2], [Math.PI, 0, 0]);
    part(a.end, G.sphere, M.skin, [0, -1, 0], 2.2);
    return a;
  };
  const armR = arm(1), armL = arm(-1);
  const grip = group(armR.end, 0, -1, 0);
  part(grip, G.cyl, M.bronze, [0.5, 0, 0], [0.9, 6, 0.9], [0, 0, HALF]);
  const whip = chain(grip, [3.4, 0, 0], 6, 6, 0.85, 0.4, M.bronze);
  part(whip.tip, G.wedge, M.bronze, [1.6, 0, 0], [1.3, 4.6, 1.3], [0, 0, -HALF]);
  for (const j of [2, 4]) part(whip.joints[j], G.octa, M.bronze, [0, 0, 0], [1, 2.4, 1]);
  let torch = null;
  if (kind === 1) {
    const t = group(armL.end, 0, -1, 0);
    t.rotation.order = 'ZYX';
    part(t, G.cyl, M.bronze, [0, 3, 0], [0.8, 13, 0.8]);
    part(t, G.flare, M.gold, [0, 10.6, 0], [2.8, 3.6, 2.8]);
    torch = { root: t, fire: flame(t, [0, 12.6, 0], 2.7, 9, 0x7a3fd0, 0xe0a0ff) };
  } else if (kind === 2) {
    const t = group(armL.end, 0, -1, 0);
    part(t, G.slab, M.lead, [1.4, 2, 0], [1.3, 11, 7.6]);
    for (const y of [-3.6, 7.6]) part(t, G.cyl, M.white, [1.4, y, 0], [1.2, 9, 1.2], [HALF, 0, 0]);
    torch = { root: t, fire: null };
  }
  const wings = [-1, 1].map(side => {
    const w = wing(body, [-3.6, 44, side * 3], side, M.wing, 6, 31, 13, 1.5, 0.85, 0.35);
    part(w.fan, G.cyl, M.skin, [8, 0.8, 0], [1.3, 16, 1.3], [0, 0, HALF]);
    return w;
  });
  return { slot, hover, body, head, legs, armR, armL, grip, whip, wings, snakes, eye, torch, kind, pose: poser(POSE), y: 20 };
}

function animFury(f, e, rig, i, lead, ph) {
  const t = e.anim + i * 0.83, s = e.state, m = rig.move;
  const p = f.pose(s === 'idle' && m > 0.3 ? 'chase' : s, ease(e, 0.2 - i * 0.045));
  const landed = ph >= 2 ? 0 : 1;
  const high = (lead ? 5 : 27) * p[8] * landed;
  f.y += (high - f.y) * ease(e, 0.08);
  const air = f.y > 2 ? 1 : 0.2;
  f.hover.position.y = f.y + Math.sin(t * 2.6) * 2.2 * air;
  f.body.rotation.z = p[7] * (landed ? 1 : 0.4) - m * 0.1;
  f.body.rotation.x = Math.sin(t * 1.3) * 0.05;
  const lash = Math.sin(t * 5.4), crack = Math.max(0, lash);
  f.armR.root.rotation.set(-p[2], 0, p[0] + lash * 0.35 * p[4]);
  f.armR.joint.rotation.z = p[1] - crack * 0.3 * p[4];
  f.grip.rotation.z = -(p[0] + p[1]) + 0.3 + lash * 0.5 * p[4];
  f.grip.rotation.y = s === 'cone' || s === 'spiral' ? Math.sin(t * 4) * 1.1 : 0;
  for (let j = 0; j < f.whip.joints.length; j++) {
    f.whip.joints[j].rotation.z = (j ? -p[3] : 0) + Math.sin(t * 5.4 - j * 0.9) * (0.12 + p[4] * 0.3);
    f.whip.joints[j].rotation.y = Math.cos(t * 4.1 - j * 0.8) * 0.16;
  }
  const off = p[9] + Math.sin(t * 1.7) * 0.08;
  f.armL.root.rotation.set(0.3, 0, off);
  f.armL.joint.rotation.z = off > 1.2 ? 0.3 : 0.9;
  if (f.torch) {
    f.torch.root.rotation.z = -(off + (off > 1.2 ? 0.3 : 0.9) + p[7]);
    f.torch.root.rotation.x = -0.3;
    if (f.torch.fire) flicker(f.torch.fire, t, off > 1.2 ? 1.8 : 1);
  }
  const beat = Math.sin(t * (7 + ph)) * p[6] * (air > 0.5 ? 1 : 0.3);
  f.wings.forEach(w => flap(w, p[5] + beat, p[10]));
  if (f.legs) f.legs.forEach((l, k) => {
    const walk = air < 0.5 ? Math.sin(t * 9 + k * Math.PI) * 0.6 * m : 0;
    l.root.rotation.z = (air > 0.5 ? -0.12 - k * 0.3 : 0) + walk - p[7] * 0.6;
    l.joint.rotation.z = air > 0.5 ? -0.35 - k * 0.5 : -Math.abs(walk) * 0.8;
  });
  f.head.rotation.y = Math.sin(t * 0.9) * 0.3;
  f.head.rotation.z = -p[7] * 0.7;
  const writhe = 0.25 + ph * 0.15;
  f.snakes.forEach((sn, k) => {
    sn.rotation.x = Math.sin(t * 3 + k * 1.9) * writhe;
    sn.rotation.z = Math.cos(t * 2.3 + k * 2.6) * writhe;
  });
  const glow = lead ? 1.5 + Math.sin(t * 8) * 0.25 : 0.8;
  f.eye[0].scale.setScalar(glow); f.eye[1].scale.setScalar(glow);
}

export function erinyes() {
  const root = newRoot(), ring = group(root);
  const M = {
    skin: paint('skin', 0x4c4860), chiton: paint('cloth', 0x221f28), wing: paint('feather', 0x3e3c50), hair: paint('scales', 0x23222c),
    boot: paint('bronze', 0xffffff), gold: paint('gold', 0xffffff), bronze: paint('bronze', 0xffffff), white: paint('linen', 0xe8e0d0),
    blood: paint('cloth', 0xb42626), lead: paint('rock', 0x8a9098), tear: lit(0xc22f2f),
  };
  const furies = [0, 1, 2].map(kind => fury(ring, kind, M));
  let turn = 0;
  return finish(root, [M.skin, M.chiton, M.wing, M.white], (e, rig) => {
    const ph = phaseOf(e), s = e.state;
    // the presiding sister rotates to the front every 25 s
    const cycle = e.anim / 25, lead = Math.floor(cycle) % 3;
    turn += (Math.floor(cycle) - turn) * ease(e, 0.08);
    const spin = s === 'spiral' ? e.anim * 2.4 : 0, spread = s === 'nova' || s === 'spiral' ? 1.25 : s === 'charge' ? 0.8 : 1;
    ring.scale.setScalar(blinkScale(e));
    for (let i = 0; i < 3; i++) {
      const f = furies[i], a = (i - turn) * (TAU / 3) + spin;
      f.slot.position.set(Math.cos(a) * RING_R * spread, 0, Math.sin(a) * RING_R * spread);
      animFury(f, e, rig, i, i === lead, ph);
    }
  });
}
