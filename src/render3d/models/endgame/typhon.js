// Typhon: the waist-up of a lava giant rising from a molten pool. Never moves.
import { G, chain, finish, ghost, group, lathe, lit, newRoot, paint, part } from '../../modelkit.js';
import { FACE_CAMERA, PI, clamp, cos, crack, links, mix, setFold, sin, snakeHead, tube, wing } from './shared.js';

const BODY = [[78, 0], [72, 18], [62, 42], [66, 64], [82, 88], [90, 106], [80, 120], [52, 130], [26, 136], [0.01, 138]];
const SX = 0.72, SZ = 1.12;
const NECKS = [ // yaw from the front, elevation, length scale, head kind
  { yaw: 0.25, up: 1.25, s: 1.0 }, { yaw: 0.95, up: 1.05, s: 1.15 }, { yaw: 1.7, up: 0.8, s: 0.9 },
];
const NECK_CURL = [0, -0.28, -0.34, -0.36, -0.3];

/** One strand of a braid: a helix winding down -Y around the limb axis. */
function braid(key, len, radius, phase, r0, r1) {
  const pts = [];
  for (let k = 0; k <= 8; k++) {
    const a = phase + k * 0.95, r = radius * (k === 0 || k === 8 ? 0.5 : 1);
    pts.push([cos(a) * r, -len * (k / 8), sin(a) * r]);
  }
  return tube(key, pts, [r0, r1], 8, 26);
}

export function typhon() {
  const root = newRoot(), fixed = group(root), torso = group(fixed);
  const lava = paint('rock', 0x80747a), dark = paint('rock', 0x4c4448), viper = paint('scales', 0x74805a), viperB = paint('scales', 0x4f5a40);
  const dragon = paint('scales', 0x6c7a80), bellyM = paint('scales', 0xc0a868), bone = paint('bone', 0xf2e8d0), gold = paint('gold', 0xffffff);
  const feather = paint('feather', 0x2c2630), ember = paint('feather', 0x5a2c20), beardM = paint('fur', 0x2a2224);
  const glow = lit(0xff5a1f), hot = lit(0xffb347), pool = lit(0x8a2c0e), smokeMat = ghost(0x2a2428, 0.5);

  // molten pool and broken crater rim
  part(fixed, G.disc, pool, [0, 0.6, 0], [118, 1, 128]).castShadow = false;
  const poolHot = part(fixed, G.disc, glow, [0, 0.9, 0], [70, 1, 100]);
  poolHot.castShadow = false;
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3;
    part(fixed, G.gem, dark, [cos(a) * 110, 12, sin(a) * 122], [16 + (i % 3) * 6, 9 + (i % 2) * 4, 14], [0, a, 0]);
  }

  // torso
  part(torso, lathe('tyBody', BODY, 24), lava, [0, 0, 0], [SX, 1, SZ]);
  for (const side of [-1, 1]) {
    part(torso, G.sphere, lava, [43, 98, side * 38], [22, 25, 36], [0, side * -0.2, 0.1]);
    part(torso, G.sphere, lava, [0, 116, side * 94], [36, 34, 34]);
    part(torso, G.sphere, dark, [-30, 112, side * 50], [26, 30, 44]);
    for (let r = 0; r < 3; r++) part(torso, G.sphere, lava, [50 - r * 2.5, 30 + r * 19, side * 14], [10, 9.5, 14]);
  }
  [
    [[128, 0], [104, 0.02], [84, -0.03], [62, 0.04], [40, -0.03], [12, 0.05]],
    [[82, 0.02], [78, 0.45], [86, 0.9], [74, 1.3]], [[82, -0.02], [76, -0.5], [84, -1.0], [70, -1.35]],
    [[60, 0.04], [52, 0.5], [58, 0.95], [40, 1.2]], [[40, -0.03], [46, -0.6], [34, -1.05], [14, -0.9]],
    [[20, 0.5], [30, 0.85], [10, 1.3]], [[124, 0.5], [112, 0.75], [118, 1.1]], [[124, -0.55], [110, -0.8], [116, -1.15]],
    [[126, 3.14], [100, 3.2], [76, 3.08], [48, 3.2], [16, 3.1]], [[100, 3.2], [108, 2.6], [96, 2.1]], [[76, 3.08], [84, 3.7], [70, 4.2]],
    [[48, 3.2], [40, 2.6], [50, 2.0]],
  ].forEach((path, i) => crack(torso, `tyC${i}`, glow, BODY, SX, SZ, path, i ? 3 : 4, i === 0 ? 3 : 1));

  // gold pauldrons and the god-forged chains he broke
  const chains = [];
  for (const side of [-1, 1]) {
    part(torso, G.plate, gold, [26, 132, side * 74], [27, 34, 27], [0, 0, -0.85]);
    part(torso, G.sphere, gold, [29.5, 135.5, side * 74], [7, 7, 7]);
    chains.push(links(torso, gold, [50, 110, side * 78], 6, 8.5));
    part(fixed, G.ring, gold, [72, 23, side * 44], [12, 16, 12], [0.5, side * 0.6, 0.9]);
    part(fixed, G.ring, gold, [86, 3, side * 52], [12, 16, 12], [PI / 2, 0, side * 0.5]);
  }

  // scorched wings
  const wings = [-1, 1].map(side => {
    const w = wing(torso, [-34, 104, side * 34], side, feather, 8, 200, 66, 1.75, 0.55, 0.42);
    w.feathers.forEach((f, i) => { if (i % 2) part(f, G.blade, ember, [60 + i * 6, -4, 0], [36, 8, 28]); });
    part(w.root, G.sphere, dark, [14, 0, 0], [28, 16, 14]);
    return w;
  });

  // dragon necks on each shoulder
  const necks = [];
  for (const side of [-1, 1]) NECKS.forEach((n, i) => {
    const yaw = group(torso, 4 - i * 6, 132 - i * 5, side * (66 + i * 16));
    const c = chain(yaw, [0, 0, 0], NECK_CURL.length, 25 * n.s, 10 * n.s, 6.4 * n.s, i === 1 ? dragon : viper);
    const h = snakeHead(c.tip, i === 1 ? dragon : viper, bellyM, bone, 0xffd24a, 9.5 * n.s, i === 1 ? 2.2 : i === 0 ? 1.3 : 0);
    necks.push({ yaw, c, h, base: -side * n.yaw, up: n.up, ph: i * 2.1 + (side > 0 ? 0 : 1.3) });
  });

  // arms braided from vipers; every finger is a snake
  const UP_LEN = 62, LOW_LEN = 58;
  const arms = [-1, 1].map(side => {
    const sh = group(torso, 2, 116, side * 98);
    part(sh, G.sphere, viperB, [0, 0, 0], 22);
    for (let k = 0; k < 3; k++) part(sh, braid(`tyUp${k}`, UP_LEN, 11, k * 2.09, 13, 11.5), k === 1 ? viperB : viper, [0, 0, 0]);
    const elbow = group(sh, 0, -UP_LEN, 0);
    part(elbow, G.sphere, viper, [0, 0, 0], 19);
    for (let k = 0; k < 3; k++) part(elbow, braid(`tyLow${k}`, LOW_LEN, 9.5, k * 2.09 + 1, 11.5, 10), k === 1 ? viper : viperB, [0, 0, 0]);
    part(elbow, G.torus, gold, [0, -LOW_LEN + 12, 0], [17, 17, 17], [PI / 2, 0, 0]);
    const hand = group(elbow, 0, -LOW_LEN, 0);
    part(hand, G.sphere, viperB, [0, -4, 0], [17, 13, 19]);
    const fingers = [-2, -1, 0, 1, 2].map(f => {
      const g = group(hand, 9, -9, f * 7.5);
      g.rotation.y = -f * 0.22;
      part(g, G.capsule, viper, [9, 0, 0], [4.2, 9, 4.2], [0, 0, PI / 2]);
      part(g, G.sphere, viperB, [20, 0.5, 0], [6.4, 3.8, 4.8]);
      part(g, G.sphere, lit(0xffd24a), [22, 2.6, 0], [1.2, 1.2, 3.6]).castShadow = false;
      return g;
    });
    chains.push(links(elbow, gold, [0, -LOW_LEN + 6, side * 15], 3, 7));
    return { sh, elbow, hand, fingers, side };
  });

  // head: bearded, burning
  const head = group(torso, 14, 134, 0);
  part(head, G.cyl, lava, [-4, 4, 0], [20, 14, 22]);
  part(head, G.sphere, lava, [0, 26, 0], [25, 27, 24]);
  part(head, G.box, dark, [17, 33, 0], [14, 8, 36], [0, 0, -0.12]);
  part(head, G.wedge, lava, [25, 23, 0], [6.5, 15, 7], [0, 0, -0.45]);
  const eyeFlames = [-1, 1].map(side => {
    part(head, G.sphere, hot, [22.5, 27.5, side * 9.5], [3.2, 2.6, 4.6]).castShadow = false;
    const f = part(head, G.cone, glow, [22, 36, side * 12], [3.6, 16, 3.6], [side * 0.35, 0, 0.2]);
    f.castShadow = false;
    return f;
  });
  const jaw = group(head, 6, 14, 0);
  part(jaw, G.box, lava, [10, -2, 0], [22, 12, 30]);
  part(jaw, G.box, lit(0x3a0c04), [20.5, 4.6, 0], [3, 2.4, 17]).castShadow = false;
  part(jaw, G.cone, beardM, [12, -20, 0], [16, 40, 20], [PI, 0, -0.16]);
  const beard = [];
  for (let i = -3; i <= 3; i++) {
    const m = part(jaw, G.cone, i % 2 ? glow : hot, [23 - Math.abs(i) * 3.4, -20 - (3 - Math.abs(i)) * 6, i * 7.6], [8, 30 - Math.abs(i) * 3, 8], [PI, 0, -0.3]);
    m.castShadow = false;
    beard.push(m);
  }
  const hair = [];
  for (let i = 0; i < 9; i++) {
    const a = PI * 0.35 + (i / 8) * PI * 1.3, top = i % 3 === 1;
    const m = part(head, G.cone, i % 2 ? glow : hot, [cos(a) * 17 - 3, 46 + (top ? 6 : 0), sin(a) * 17], [8, 26 + (i % 3) * 7, 8], [sin(a) * 0.35, 0, -cos(a) * 0.35 + 0.25]);
    m.castShadow = false;
    hair.push(m);
  }
  part(head, G.dome, beardM, [-3, 34, 0], [26, 21, 25.5]);
  const smoke = [0, 1, 2].map(i => { const m = part(head, G.sphere, smokeMat, [-8, 70 + i * 14, 0], 12); m.castShadow = false; return m; });

  return finish(root, [lava, dark, viper, viperB, dragon], (e, rig) => {
    const t = e.anim, s = e.state, ph = e.phase || 0, fury = clamp(ph / 3, 0, 1) + (e.enraged ? 0.3 : 0);
    const k = clamp((e.st || 0) / 0.5, 0, 1); // 1 = wound up, 0 = released
    const slam = s === 'slam' || s === 'charge', call = s === 'summon' || s === 'cast' || s === 'rain' || s === 'nova' || s === 'wind';
    const spit = s === 'volley' || s === 'cone' || s === 'spiral' || s === 'beam', stun = s === 'rest';
    fixed.rotation.y = e.ang + FACE_CAMERA;
    const tw = sin(e.ang + FACE_CAMERA); // the player's side of the pool, continuous all the way round
    torso.rotation.y = -tw * 0.4;
    torso.rotation.z = (slam ? -0.12 * (1 - k) + 0.1 * k : call ? 0.1 : stun ? -0.16 : 0) + sin(t * 0.8) * 0.012;
    torso.scale.y = 1 + sin(t * 0.8) * 0.014;
    head.rotation.y = -tw * 0.55 + (stun ? 0 : sin(t * 0.5) * 0.08);
    head.rotation.z = call ? 0.3 : stun ? -0.35 : spit ? -0.1 : 0;
    jaw.rotation.z = call || s === 'beam' ? -0.4 - sin(t * 22) * 0.04 : -0.04 - Math.max(0, sin(t * 0.8)) * 0.06;
    const flick = 1.2 + fury * 0.5;
    for (let i = 0; i < hair.length; i++) hair[i].scale.y = (26 + (i % 3) * 7) * (flick + sin(t * (9 + i) + i * 2) * 0.28);
    for (let i = 0; i < beard.length; i++) { beard[i].scale.y = (30 - Math.abs(i - 3) * 3) * (1 + sin(t * (7 + i) + i) * 0.16); beard[i].rotation.x = PI + sin(t * 3 + i) * 0.08; }
    eyeFlames.forEach((f, i) => { f.scale.y = 16 * (0.9 + fury + sin(t * 14 + i * 2) * 0.3); });
    smoke.forEach((m, i) => {
      const f = (t * 0.25 + i / 3) % 1;
      m.position.set(-8 - f * 20, 64 + f * 50, sin(t * 0.7 + i * 2) * 10);
      m.scale.setScalar(8 + f * 16);
    });
    // necks: sway, then strike out toward the player
    for (const n of necks) {
      const reach = spit ? 0.75 : slam ? 0.2 : 0, lash = spit ? sin(t * 9 + n.ph) * 0.1 : 0;
      n.yaw.rotation.y = n.base * (1 - reach * 0.7) - tw * 0.35 + sin(t * 0.6 + n.ph) * 0.12;
      n.c.joints.forEach((j, i) => {
        j.rotation.z = (i ? NECK_CURL[i] * (1 - reach * 0.45) : n.up * (1 - reach * 0.4)) + sin(t * 1.1 + i * 0.7 + n.ph) * 0.09 + lash;
        j.rotation.y = sin(t * 0.9 + i * 0.9 + n.ph * 2) * (0.14 + fury * 0.08) * (stun ? 0.3 : 1);
      });
      n.h.jaw.rotation.z = spit ? -0.75 : -0.12 - Math.max(0, sin(t * 1.4 + n.ph)) * 0.4;
      n.h.head.rotation.z = stun ? -0.6 : -0.15;
    }
    // arms
    for (const a of arms) {
      const mine = slam && (Math.abs(tw) < 0.2 || (a.side > 0) === (tw < 0)); // the arm on the player's side
      const lift = mine ? mix(0.35, 2.5, k) : call ? 2.0 + sin(t * 3 + a.side) * 0.08 : spit ? 0.7 : 0.42 + sin(t * 0.8 + a.side) * 0.04;
      a.sh.rotation.x = -a.side * (call ? 0.75 : mine ? 0.3 : 0.38);
      a.sh.rotation.z = lift;
      a.elbow.rotation.z = mine ? mix(0.5, 0.25, k) : call ? 0.5 : 0.72;
      a.elbow.rotation.x = a.side * 0.3;
      a.hand.rotation.z = mine ? 0.2 : call ? 0.3 : -0.3;
      a.fingers.forEach((f, i) => { f.rotation.z = (call ? 0.5 : -0.25) + sin(t * 2.4 + i * 1.3 + a.side) * 0.22; });
    }
    // wings open wide once he calls the storm
    const open = clamp(ph, 0, 1) * 0.5 + (call ? 0.25 : 0), beat = sin(t * (1.1 + fury * 2.2)) * (0.05 + fury * 0.1);
    for (const w of wings) setFold(w, 0.55 - open + beat, stun ? -0.2 : 0);
    chains.forEach((c, i) => { c.rotation.x = sin(t * 1.3 + i * 1.7) * 0.08; c.rotation.z = sin(t * 1.1 + i) * 0.06; });
    const g = 0.8 + sin(t * 2.2) * 0.12 + fury * 0.35;
    glow.color.setRGB(g, 0.35 * g, 0.12 * g);
    poolHot.scale.set(70 + sin(t * 1.3) * 5, 1, 100 + cos(t * 1.1) * 6);
  });
}
