// Kronos: stooped gilded titan, a toothed maw of stars in his belly, dragging an adamant sickle.
import { G, chain, drape, finish, group, lathe, limb, lit, newRoot, paint, part } from '../../modelkit.js';
import { PI, clamp, cos, mix, rng, sin, specks, tube } from './shared.js';

const BODY = [[22, 0], [31, 6], [35, 18], [33, 32], [36, 46], [38, 56], [28, 66], [12, 72], [0.01, 73]];
const TEETH = 14;

export function kronos() {
  const root = newRoot(), body = group(root);
  const skin = paint('bronze', 0xe6d2b4), skinD = paint('bronze', 0xb89a78), gilt = paint('gold', 0xffffff), hairM = paint('fur', 0xcfcabd);
  const hairD = paint('fur', 0xa29c90), adamant = paint('steel', 0xdfe6ec), shackle = paint('bronze', 0xffffff), bone = paint('bone', 0xf4ead2);
  const linen = paint('linen', 0xc8bc9e), rag = paint('cloth', 0x6e5038), wood = paint('wood', 0xffffff);
  const eye = lit(0xffe27a), voidM = lit(0x0c1024), star = lit(0xdfe6ff), sandM = lit(0xffe9a8);

  const legs = [-1, 1].map(side => {
    const l = limb(body, [-6, 60, side * 21], { mat: skin, len: 28, r: 13.5 }, { mat: skinD, len: 26, r: 11.5 });
    part(l.end, G.sphere, skin, [9, -1.5, 0], [19, 6.5, 12.5]);
    for (let f = -1; f <= 1; f++) part(l.end, G.sphere, skinD, [25, -3, f * 6.5], [5, 4, 4]);
    part(l.joint, G.cyl, shackle, [0, -19, 0], [13.5, 8, 13.5]);
    part(l.joint, G.torus, gilt, [0, -15.4, 0], 13.6, [PI / 2, 0, 0]);
    part(l.joint, G.ring, shackle, [-14, -22, side * 4], [3.4, 4.6, 3.4], [0.4, 0.5, 0]);
    part(l.joint, G.ring, shackle, [-17, -26.5, side * 6], [3.4, 4.6, 3.4], [1.3, 0, 0.5]);
    return l;
  });

  const torso = group(body, 0, 58, 0);
  part(torso, lathe('krBody', BODY, 24), skin, [0, 0, 0], [0.98, 1, 1.16]);
  for (const side of [-1, 1]) {
    part(torso, G.sphere, skin, [22, 50, side * 17], [14, 13, 18], [0, 0, 0.25]); // sagging chest
    part(torso, G.sphere, skin, [0, 58, side * 40], [19, 18, 18]);
    part(torso, G.sphere, gilt, [3, 64, side * 43], [11, 7, 10], [side * 0.5, 0, 0]);
    part(torso, G.sphere, gilt, [-22, 44, side * 22], [9, 12, 12]);
  }
  part(torso, G.sphere, skinD, [-14, 60, 0], [26, 16, 34]); // the hump
  part(torso, G.sphere, gilt, [-30, 54, 6], [7, 9, 11]);
  // loincloth, belt and a rotten cloak
  part(torso, G.torus, rag, [0, 5, 0], [31, 31, 36], [PI / 2, 0, 0]);
  const cloths = [
    part(torso, drape('krClothB', 46, 50, 0.16, 0.2, 1.4), linen, [-27, 5, 0]),
    part(torso, drape('krClothF', 26, 34, -0.1, 0.1, 1.4), linen, [28, 4, 0]),
    part(torso, drape('krCloak', 34, 74, 0.2, 0.3, 1.4), rag, [-30, 62, -16], 1, [0, 0.25, 0.2]),
  ];

  // the maw: where he swallowed his children
  const maw = group(torso, 30, 29, 0);
  maw.rotation.z = 0.06;
  part(maw, G.sphere, voidM, [0, 0, 0], [8, 23, 13.5]).castShadow = false;
  part(maw, G.ring, skinD, [3, 0, 0], [15, 24.5, 15], [0, PI / 2, 0]);
  const rnd = rng(77), starPts = [];
  for (let i = 0; i < 9; i++) starPts.push([8.4, (rnd() - 0.5) * 30, (rnd() - 0.5) * 15]);
  const mawStars = specks(maw, star, starPts, 1.1);
  for (let i = 0; i < TEETH; i++) {
    const a = (i / TEETH) * PI * 2 + 0.22, big = i % 7 === 0 || i % 7 === 3;
    part(maw, G.wedge, bone, [7.5, cos(a) * 21.5, sin(a) * 12.5], [big ? 3.6 : 2.5, big ? 15 : 8.5, big ? 3.6 : 2.5], [a + PI, 0, 0.35]);
  }

  const arms = [-1, 1].map(side => {
    const l = limb(torso, [2, 56, side * 42], { mat: skin, len: 34, r: 11.5 }, { mat: skinD, len: 30, r: 10 });
    part(l.root, G.sphere, gilt, [5, -16, side * 6], [5, 9, 6]);
    part(l.joint, G.cyl, shackle, [0, -22, 0], [11.6, 9, 11.6]);
    part(l.joint, G.torus, gilt, [0, -18, 0], 11.8, [PI / 2, 0, 0]);
    part(l.joint, G.torus, gilt, [0, -26, 0], 11.8, [PI / 2, 0, 0]);
    part(l.end, G.sphere, skin, [0, -6, 0], [11, 12, 12]);
    for (let f = -1; f <= 1; f++) part(l.end, G.capsule, skinD, [3, -17, f * 6.5], [3.2, 4.4, 3.2], [0, 0, 0.3]);
    if (side < 0) { // one wrist still drags its chain
      part(l.joint, G.ring, shackle, [-12, -25, 0], [3.4, 4.6, 3.4], [0.2, 0.4, 0]);
      part(l.joint, G.ring, shackle, [-14, -30.5, 0], [3.4, 4.6, 3.4], [0, PI / 2, 0]);
      part(l.joint, G.ring, shackle, [-14, -36.5, 0], [3.4, 4.6, 3.4]);
    }
    return l;
  });

  // adamant sickle in the right (+Z) hand
  const sickle = group(arms[1].end, 0, -8, 0);
  part(sickle, G.cyl, wood, [14, 0, 0], [3.2, 86, 3.2], [0, 0, PI / 2]);
  part(sickle, G.cyl, shackle, [-28, 0, 0], [4.6, 6, 4.6], [0, 0, PI / 2]);
  part(sickle, G.cyl, gilt, [52, 0, 0], [4.8, 10, 4.8], [0, 0, PI / 2]);
  const blade = group(sickle, 56, 0, 0);
  const arcPts = [];
  for (let i = 0; i <= 8; i++) { const a = -0.5 + (i / 8) * 3.3; arcPts.push([sin(a) * 34, -34 + cos(a) * 34, 0]); }
  part(blade, tube('krBlade', arcPts, [7, 12, 14, 11, 6, 0.6], 6, 30), adamant, [0, 0, 0], [1, 1, 0.22]);
  for (let i = 1; i <= 6; i++) { // saw teeth on the inner edge
    const a = -0.5 + (i / 7.5) * 3.3;
    part(blade, G.wedge, adamant, [sin(a) * 24, -34 + cos(a) * 24, 0], [3.4, 8, 1.4], [0, 0, PI - a + PI]);
  }

  // head, hung low between the shoulders
  const head = group(torso, 15, 66, 0);
  part(head, G.sphere, skin, [0, 14, 0], [16.5, 17.5, 16]);
  part(head, G.box, skinD, [11, 19, 0], [9, 5.5, 25], [0, 0, -0.15]);
  part(head, G.wedge, skin, [16.5, 12.5, 0], [4.6, 11, 5.4], [0, 0, -0.5]);
  for (const side of [-1, 1]) part(head, G.sphere, skinD, [-1, 14, side * 15.6], [4, 6, 2.6]);
  const hourglass = [-1, 1].map(side => {
    const g = group(head, 14.6, 15.4, side * 6.4);
    part(g, G.cone, eye, [0, 1.6, 0], [2.3, 3.2, 2.3], [PI, 0, 0]).castShadow = false;
    part(g, G.cone, eye, [0, -1.6, 0], [2.3, 3.2, 2.3]).castShadow = false;
    return g;
  });
  part(head, G.sphere, hairM, [13, 7.5, 0], [6, 4.5, 13]); // moustache
  // crooked crown, half its points snapped off
  const crown = group(head, -1, 28, 0);
  crown.rotation.set(0.28, 0, 0.1);
  part(crown, G.cyl, gilt, [0, 0, 0], [15, 6, 15]);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, h = [16, 6, 13, 4, 15, 8, 5][i];
    part(crown, G.wedge, gilt, [cos(a) * 13.4, 3 + h / 2, sin(a) * 13.4], [3.6, h, 3.6], [sin(a) * 0.2, 0, -cos(a) * 0.2]);
  }
  // floor-length beard parted round the maw, and the mane down his back
  const locks = [];
  const lock = (at, n, len, r0, r1, mat, yaw, out) => {
    const g = group(head, at[0], at[1], at[2]);
    g.rotation.y = yaw;
    const c = chain(g, [0, 0, 0], n, len, r0, r1, mat);
    locks.push({ c, out, cy: cos(yaw) });
    return c;
  };
  for (const side of [-1, 1]) {
    lock([7, 6, side * 14], 6, 14, 7, 2.4, hairM, -side * 0.55, side * 0.05);
    lock([0, 7, side * 16], 6, 13, 6, 2.2, hairD, -side * 1.3, side * 0.05);
    lock([-12, 16, side * 9], 6, 17, 8, 2.6, side > 0 ? hairM : hairD, PI + side * 0.4, 0.1);
  }
  lock([-14, 20, 0], 6, 18, 9, 3, hairM, PI, 0.14);
  part(head, G.dome, hairM, [-3, 15, 0], [17.5, 16, 17.5], [0, 0, 0.5]);

  // sand hanging in the air, some of it falling upward
  const sandPts = [];
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 58 + rnd() * 34; sandPts.push([cos(a) * r, rnd() * 130, sin(a) * r]); }
  const sand = specks(body, sandM, sandPts, 1.5);

  return finish(root, [skin, skinD, hairM, hairD], (e, rig) => {
    const t = e.anim, s = e.state, ph = e.phase || 0, mv = rig.move;
    const k = clamp((e.st || 0) / 0.5, 0, 1); // 1 = wound up, 0 = released
    const slam = s === 'slam' || s === 'windup' || s === 'charge', devour = s === 'cone' || s === 'beam' || s === 'summon' || s === 'nova';
    const call = s === 'cast' || s === 'rain' || s === 'volley' || s === 'spiral' || s === 'wind', stun = s === 'rest', blink = s === 'blink';
    const gait = t * 3.4, sw = sin(gait) * mv;
    legs.forEach((l, i) => {
      const d = i ? -sw : sw;
      l.root.rotation.z = 0.3 + d * 0.5;
      l.joint.rotation.z = -0.55 - Math.max(0, (i ? -1 : 1) * cos(gait)) * 0.6 * mv;
      l.end.rotation.z = 0.25;
      l.root.rotation.x = (i ? -1 : 1) * 0.08;
    });
    body.position.y = -1 + Math.abs(cos(gait)) * 3 * mv + sin(t * 1.1) * 0.8;
    body.scale.set(blink ? 0.3 : 1, blink ? 1.15 : 1, blink ? 0.3 : 1);
    const lean = devour ? 0.12 : slam ? mix(-0.5, 0.05, k) : stun ? -0.6 : call ? -0.05 : -0.14;
    torso.rotation.z = lean + sin(t * 1.1) * 0.02;
    torso.rotation.x = sw * 0.06;
    head.rotation.z = -lean * 0.7 - 0.1 + (call ? 0.2 : 0);
    head.rotation.y = stun ? 0 : sin(t * 0.6) * 0.18;
    crown.rotation.x = 0.28 + sin(t * 1.1) * 0.03;
    // the maw gapes wider with every phase and when he devours
    const gape = devour ? 1.25 + sin(t * 16) * 0.04 : 0.8 + clamp(ph, 0, 2) * 0.15 + sin(t * 1.4) * 0.06;
    maw.scale.set(1, 1 + (devour ? 0.08 : 0), gape);
    for (let i = 0; i < mawStars.length; i++) mawStars[i].scale.setScalar(0.7 + Math.max(0, sin(t * 2 + i * 2.3)) * 0.9);
    // sickle arm (+Z) hauls up and comes down; the other reaches or braces
    const R = arms[1], L = arms[0];
    R.root.rotation.z = slam ? mix(0.9, 3.0, k) : call ? 2.4 : devour ? -0.5 : 0.25 + sin(gait + PI) * 0.2 * mv;
    R.root.rotation.x = slam ? -0.15 : call ? -0.5 : devour ? -0.6 : -0.3;
    R.joint.rotation.z = slam ? mix(0.3, 0.9, k) : call ? 0.4 : 0.5;
    sickle.rotation.z = slam ? mix(-0.4, -1.5, k) : call ? -1.6 : -1.12 + sin(t * 1.1) * 0.03;
    blade.rotation.x = slam || call ? 0 : -PI / 2;
    sickle.rotation.y = slam || call ? 0 : -0.35;
    L.root.rotation.z = call ? 2.2 : devour ? -0.5 : slam ? 0.6 : 0.45 + sin(gait) * 0.25 * mv;
    L.root.rotation.x = devour ? 0.7 : call ? 0.5 : 0.22;
    L.joint.rotation.z = call ? 0.5 : devour ? 0.6 : 0.75 + sin(t * 1.1) * 0.05;
    // hair hangs straight down whatever the lean, and trails when he walks
    const tilt = torso.rotation.z + head.rotation.z;
    for (let i = 0; i < locks.length; i++) {
      const j = locks[i].c.joints, back = locks[i].cy < 0 ? -1 : 1, hang = -PI / 2 - tilt * locks[i].cy;
      j[0].rotation.z = hang * 0.7;
      for (let n = 1; n < j.length; n++) {
        j[n].rotation.z = (n === 1 ? hang * 0.3 : 0) + sin(t * 1.6 - n * 0.7 + i) * 0.05 - back * mv * 0.07 + (n > j.length - 3 ? 0.16 : 0);
        j[n].rotation.y = locks[i].out * (n < 3 ? 1 : -0.3) + sin(t * 1.2 - n * 0.6 + i * 2) * 0.05;
      }
    }
    cloths[0].rotation.z = -0.05 - mv * 0.2 + sin(t * 1.5) * 0.04;
    cloths[1].rotation.z = 0.1 + mv * 0.15 + sin(t * 1.7) * 0.05;
    cloths[2].rotation.z = 0.2 - lean * 0.6 + sin(t * 1.3) * 0.04;
    const tick = 0.8 + ph * 0.5;
    for (let i = 0; i < sand.length; i++) {
      const dir = i % 3 ? -1 : 1, f = ((t * 0.12 * tick * dir + i * 0.19) % 1 + 1) % 1;
      sand[i].position.y = 4 + f * 135;
    }
    hourglass.forEach((g, i) => { g.rotation.z = t * 0.5 + i; g.scale.setScalar(1 + ph * 0.15 + (devour ? 0.3 : 0)); });
  });
}
