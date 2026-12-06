// The Moirai: three seated Fates before their loom, one model. Never moves.
import { G, drape, finish, group, lathe, limb, lit, newRoot, paint, part } from '../../modelkit.js';
import { FACE_CAMERA, PI, clamp, cos, posIn, sin, strand } from './shared.js';

const SKIRT = [[26, 0], [25, 6], [21, 18], [18, 25], [13, 29], [0.01, 30]];
const TORSO = [[15, 0], [16.5, 6], [14, 14], [15.5, 22], [11, 28], [5, 31], [0.01, 32]];
const SEATS = [ // tableau position, yaw toward the centre-front
  { at: [10, 0, 52], yaw: 0.56 }, { at: [-20, 9, 0], yaw: 0 }, { at: [10, 0, -52], yaw: -0.56 },
];

const setArm = (a, z, x, jz) => { a.root.rotation.z = z; a.root.rotation.x = x; a.joint.rotation.z = jz; };

/** One seated Fate facing +X, a mountain of cloth with only hands and lower face showing. */
function fate(parent, seat, cloth, wool, skin, trim) {
  const g = group(parent, seat.at[0], seat.at[1], seat.at[2]);
  g.rotation.y = seat.yaw;
  part(g, lathe('moSkirt', SKIRT), cloth, [5, 0, 0], [1.16, 1, 1]);
  for (const side of [-1, 1]) {
    part(g, G.sphere, cloth, [19, 23, side * 8.5], [11, 8.5, 8.5]);
    part(g, drape('moFold', 9, 22, -0.18, 0.5, 1), wool, [27, 22, side * 9], 1, [0, side * -0.2, 0]);
  }
  part(g, drape('moLap', 26, 16, -0.3, 0.3, 1), wool, [22, 28, 0]);
  const torso = group(g, 0, 24, 0);
  part(torso, lathe('moTorso', TORSO), cloth, [0, 0, 0], [0.92, 1, 1.12]);
  part(torso, G.dome, wool, [-1, 19, 0], [16, 11, 19.5]);
  part(torso, G.torus, wool, [1, 22, 0], [12, 12, 15], [PI / 2 + 0.25, 0, 0]);
  part(torso, drape('moBack', 30, 40, 0.14, 0.25, 1.2), wool, [-12, 27, 0]);
  part(torso, G.plate, trim, [9.5, 23, 0], [5, 4, 8], [0, 0, -1.1]);
  const arms = [-1, 1].map(side => {
    const l = limb(torso, [2, 24, side * 15.5], { mat: cloth, len: 13, r: 5.4 }, { mat: wool, len: 12, r: 4.8 });
    part(l.joint, G.flare, cloth, [0, -9, 0], [5.6, 6, 5.6]);
    part(l.end, G.sphere, skin, [0, -2.5, 0], [3.6, 4.6, 4.2]);
    for (let f = -1; f <= 1; f++) part(l.end, G.capsule, skin, [0.6, -7.6, f * 2.6], [1.15, 2.2, 1.15], [0, 0, 0.2]);
    return l;
  });
  const head = group(torso, 1, 31, 0);
  part(head, G.cyl, skin, [0, 1, 0], [4.4, 4, 4.4]);
  part(head, G.sphere, skin, [1.2, 8, 0], [7.6, 8.4, 7]);
  part(head, G.wedge, skin, [8.4, 7.4, 0], [1.9, 4.4, 2.2], [0, 0, -0.5]);
  part(head, G.box, lit(0x4a2c24), [7.9, 3.4, 0], [1.2, 0.9, 4.2]).castShadow = false;
  part(head, G.dome, cloth, [-1.2, 8.4, 0], [10.6, 10.4, 10.2], [0, 0, 0.3]);
  part(head, drape('moVeil', 19, 24, 0.12, 0.35, 1), cloth, [-8.5, 13, 0]);
  return { g, torso, head, arms };
}

export function moirai() {
  const root = newRoot(), fixed = group(root);
  const linen = paint('linen', 0xe2d9c4), linenD = paint('linen', 0xc4b89e), wool = paint('linen', 0xa89c84), brown = paint('cloth', 0x74604c);
  const skin = paint('skin', 0xb8a48e), old = paint('skin', 0x9c8c7c), wood = paint('wood', 0xffffff), bronze = paint('bronze', 0xffffff);
  const goldM = paint('gold', 0xffffff), clay = paint('marble', 0xa8744a), fleece = paint('fur', 0xf0ebe0), dark = paint('cloth', 0x3c3440);
  const gold = lit(0xffd257), warp = lit(0xe6dfcc), white = lit(0xffffff);

  // the upright warp-weighted loom
  const loom = group(fixed, -60, 0, 0);
  for (const side of [-1, 1]) {
    part(loom, G.cyl, wood, [0, 54, side * 44], [4.6, 108, 4.6]);
    part(loom, G.box, bronze, [0, 3, side * 44], [13, 6, 13]);
    part(loom, G.box, bronze, [0, 107, side * 44], [11, 5, 11]);
    part(loom, G.cyl, wood, [14, 26, side * 44], [2.6, 58, 2.6], [0, 0, 0.5]);
  }
  part(loom, G.cyl, wood, [0, 100, 0], [4, 104, 4], [PI / 2, 0, 0]);
  part(loom, G.cyl, wood, [2, 88, 0], [3, 92, 3], [PI / 2, 0, 0]);
  part(loom, G.cyl, wood, [4, 50, 0], [2, 92, 2], [PI / 2, 0, 0]);
  part(loom, G.slab, linen, [2.4, 78, 0], [1.6, 20, 66]);
  part(loom, G.box, gold, [3.4, 74, 0], [0.8, 1.6, 66]).castShadow = false;
  const weights = [];
  for (let i = 0; i < 10; i++) {
    const z = -31.5 + i * 7;
    strand(loom, i === 6 ? gold : warp, [2.6, 88, z], [3.4 + (i % 2) * 3, 24, z], 0.55);
    weights.push(part(loom, G.sphere, clay, [3.4 + (i % 2) * 3, 21, z], [2.6, 3.6, 2.6]));
  }
  part(fixed, G.box, wood, [-22, 4.5, 0], [44, 9, 46]); // Lachesis' dais

  // Clotho spins, Lachesis measures, Atropos cuts
  const klotho = fate(fixed, SEATS[0], linen, linenD, skin, goldM);
  const lachesis = fate(fixed, SEATS[1], linenD, brown, skin, goldM);
  const atropos = fate(fixed, SEATS[2], wool, brown, old, bronze);
  const fates = [klotho, lachesis, atropos];
  const REST = [[[0.5, 0.5, 1.5], [1.0, -0.45, 0.95]], [[0.5, 0.12, 1.1], [0.5, -0.12, 1.1]], [[0.55, 0.3, 1.2], [0.55, -0.3, 1.2]]];
  fates.forEach((f, i) => f.arms.forEach((a, s) => setArm(a, REST[i][s][0], REST[i][s][1], REST[i][s][2])));

  // Clotho: distaff of fleece, drop spindle, a diadem and a lock of newborn hair
  part(klotho.head, G.torus, goldM, [0.5, 13.5, 0], [9.6, 9.6, 9.6], [PI / 2, 0, 0.3]);
  part(klotho.head, G.sphere, goldM, [8.6, 15.4, 0], 2);
  const kL = posIn(klotho.arms[0].end, klotho.g), kR = posIn(klotho.arms[1].end, klotho.g);
  const distaff = group(klotho.g, kL[0], kL[1] - 4, kL[2]);
  distaff.rotation.set(-0.25, 0, -0.15);
  part(distaff, G.cyl, wood, [0, 8, 0], [1.3, 44, 1.3]);
  part(distaff, G.sphere, fleece, [0, 26, 0], [6, 9.5, 6]);
  part(distaff, G.torus, gold, [0, 24, 0], [5.6, 5.6, 5.6], [PI / 2 + 0.4, 0, 0]).castShadow = false;
  const spindle = group(klotho.g, kR[0] + 1, kR[1] - 6, kR[2]);
  strand(spindle, gold, [0, 0, 0], [0, -17, 0], 0.6);
  const whorl = group(spindle, 0, -17, 0);
  part(whorl, G.cyl, wood, [0, -5, 0], [0.9, 15, 0.9]);
  part(whorl, G.plate, clay, [0, -10, 0], [4.4, 5, 4.4]);
  part(whorl, G.cone, gold, [0, -4.6, 0], [3.4, 9, 3.4]).castShadow = false;
  const kTop = posIn(distaff, klotho.g);
  const spun = strand(klotho.g, gold, [kTop[0], kTop[1] + 22, kTop[2] + 6], [kR[0] + 1, kR[1] - 6, kR[2]], 0.6);

  // Lachesis: blindfold of numbers and the notched measuring rod across both hands
  part(lachesis.head, G.torus, dark, [1.2, 9.6, 0], [7.9, 7.9, 7.4], [PI / 2, 0, 0]);
  part(lachesis.head, G.torus, goldM, [0, 14, 0], [9.2, 9.2, 9.2], [PI / 2, 0, 0.3]);
  const lL = posIn(lachesis.arms[0].end, lachesis.g);
  const rod = group(lachesis.g, lL[0] + 1, lL[1] - 5, 0);
  part(rod, G.slab, wood, [0, 0, 0], [5, 2, 84]);
  for (let i = 0; i < 11; i++) part(rod, G.box, lit(0x2c1c10), [1.4, 1.1, -37 + i * 7.4], [i % 5 === 0 ? 3.6 : 2, 0.5, 0.9]).castShadow = false;
  part(rod, G.box, bronze, [0, 0, 42], [6, 3, 3]);
  part(rod, G.box, bronze, [0, 0, -42], [6, 3, 3]);

  // Atropos: blank white eyes, door-sized bronze shears, a hill of cut ends
  for (const side of [-1, 1]) part(atropos.head, G.sphere, white, [7.9, 9, side * 2.9], [0.9, 1.1, 1.3]).castShadow = false;
  const aR = posIn(atropos.arms[1].end, atropos.g), aL = posIn(atropos.arms[0].end, atropos.g);
  const shears = group(atropos.g, aR[0] + 3, aR[1] - 5, (aR[2] + aL[2]) / 2 + 4);
  shears.rotation.y = 0.35;
  const blades = [-1, 1].map(side => {
    const b = group(shears);
    part(b, G.blade, bronze, [19, 0, side * 0.6], [22, 4.6, 5], [PI / 2, 0, 0]);
    part(b, G.cyl, bronze, [-6, 0, -side * 3.5], [1.5, 13, 1.5], [0, side * 0.5, PI / 2]);
    part(b, G.ring, goldM, [-15, 0, -side * 8.5], [5.4, 5.4, 5.4], [PI / 2, 0, 0]);
    return b;
  });
  part(shears, G.sphere, goldM, [0, 1.2, 0], 2);
  const heap = group(fixed, 46, 0, -78);
  for (let i = 0; i < 6; i++) part(heap, G.sphere, i % 2 ? linen : linenD, [cos(i * 1.1) * 8, 3 + (i % 3) * 3, sin(i * 1.1) * 8], [8 - (i % 3), 5, 7]);
  for (let i = 0; i < 5; i++) strand(heap, i === 2 ? gold : warp, [cos(i * 1.4) * 6, 9, sin(i * 1.4) * 6], [cos(i * 1.4 + 0.6) * 15, 1, sin(i * 1.4 + 0.6) * 15], 0.5);

  // the thread of a life running hand to hand
  const pSpin = posIn(spindle, fixed), pRod = posIn(rod, fixed), pCut = posIn(shears, fixed), pLoom = [-57, 88, 10.5];
  const threads = [
    strand(fixed, gold, pSpin, pRod, 0.7), strand(fixed, gold, pRod, [pCut[0] + 12, pCut[1], pCut[2] - 4], 0.7),
    strand(fixed, gold, pLoom, [pRod[0], pRod[1] + 1, pRod[2] + 6], 0.55),
  ];

  const mats = [linen, linenD, wool, brown];
  return finish(root, mats, (e) => {
    const t = e.anim, s = e.state, ph = clamp(e.phase || 0, 0, 3), lead = Math.min(2, ph);
    const act = s === 'cast' || s === 'summon' || s === 'volley' || s === 'spiral' || s === 'nova' || s === 'rain' || s === 'beam' || s === 'cone' || s === 'slam' || s === 'wind';
    const all = ph >= 3 && act;
    fixed.rotation.y = e.ang + FACE_CAMERA;
    const tw = sin(e.ang + FACE_CAMERA);
    for (let i = 0; i < 3; i++) {
      const f = fates[i], on = (i === lead || all) ? 1 : 0, up = on && act ? 1 : 0;
      f.torso.scale.y = 1 + sin(t * 1.1 + i * 2) * 0.014;
      f.torso.rotation.z = -0.06 * on - up * 0.1 + sin(t * 0.7 + i) * 0.015;
      f.torso.rotation.x = sin(t * 0.6 + i * 2) * 0.03;
      f.head.rotation.y = -tw * 0.6 + SEATS[i].yaw * -0.3 + sin(t * 0.5 + i * 2) * 0.1;
      f.head.rotation.z = on ? 0.05 + up * 0.15 : -0.18;
    }
    // Clotho draws out the thread and lets the spindle drop
    const draw = sin(t * (lead === 0 ? 3.2 : 1.4)) * 0.12, kUp = (lead === 0 || all) && act ? 1 : 0;
    setArm(klotho.arms[1], 1.0 + draw + kUp * 0.9, -0.45, 0.95 - draw);
    setArm(klotho.arms[0], 0.5 + kUp * 0.5, 0.5, 1.5);
    spindle.position.y = kR[1] - 6 + draw * 12 + kUp * 12;
    whorl.rotation.y = t * (lead === 0 ? 16 : 6);
    spun.scale.x = spun.scale.z = 0.6 + sin(t * 9) * 0.12;
    distaff.rotation.z = -0.15 - kUp * 0.3;
    // Lachesis levels the rod, then holds it out to measure you
    const lUp = (lead === 1 || all) && act ? 1 : 0, lOn = lead === 1 ? 1 : 0;
    rod.position.y = lL[1] - 5 + lUp * 16 + sin(t * 1.3) * 0.8 * (1 + lOn);
    rod.position.x = lL[0] + 1 + lUp * 8;
    rod.rotation.x = sin(t * 0.9) * (0.04 + lOn * 0.08) + lUp * 0.25;
    rod.rotation.y = lUp * sin(t * 3) * 0.2;
    lachesis.arms.forEach((a, i) => setArm(a, 0.5 + lUp * 0.75, (i ? -1 : 1) * 0.12, 1.1 - lUp * 0.2));
    // Atropos works the shears
    const aOn = lead === 2 ? 1 : 0, aUp = (lead === 2 || all) && act ? 1 : 0;
    const snip = 0.12 + Math.abs(sin(t * (aUp ? 11 : aOn ? 4.5 : 1.2))) * (0.34 + aOn * 0.2);
    blades[0].rotation.y = snip; blades[1].rotation.y = -snip;
    shears.position.y = aR[1] - 5 + aUp * 14 + sin(t * 1.2) * 0.6;
    shears.rotation.z = aUp * 0.45;
    atropos.arms.forEach((a, i) => setArm(a, 0.55 + aUp * 0.7, (i ? -1 : 1) * 0.3, 1.2 - aUp * 0.15));
    // the gold runs brighter toward the final cut
    const g = 0.82 + sin(t * 4) * 0.1 + ph * 0.06;
    gold.color.setRGB(g, 0.82 * g, 0.34 * g);
    for (let i = 0; i < threads.length; i++) threads[i].scale.x = threads[i].scale.z = (i === 2 ? 0.55 : 0.7) * (1 + sin(t * 6 + i * 2) * 0.2);
    for (let i = 0; i < weights.length; i++) weights[i].position.x = 3.4 + (i % 2) * 3 + sin(t * 1.5 + i * 0.8) * 0.7;
  });
}
