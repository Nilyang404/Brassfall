// Olympus spirits: season goddess, cloud nymph, muse, winged victory.
import { G, TAU, chain, drape, fan, finish, ghost, group, lit, newRoot, paint, part } from '../../modelkit.js';
import { PI, biped, face, hold, jag, poser, skirt, trunk } from './common.js';

const HORA = { idle: [0.75, 1.0, -0.3, 0.75, 1.0, -0.3, 0, 0, 0], cast: [2.5, 0.5, 0.15, 2.5, 0.5, 0.15, 0.1, 0, 1] };
const MUSE = { idle: [0.7, 1.3, 0.05, 0.5, 1.1, -0.1, 0, 0, 0], cast: [0.8, 1.4, 0.1, 2.6, 0.4, 0.3, 0.08, -0.2, 1] };
// [lSh, lEl, lOut, rSh, rEl, rOut, lean, twist, height, pitch, wingLift, wingFold]
const NIKE = {
  idle: [0.5, 0.6, 0.2, 2.5, 0.4, 0.2, -0.1, 0, 44, 0, 0.1, 1],
  wind: [0.3, 0.9, 0.3, 2.9, 0.2, 0.2, 0.25, 0, 54, 0.3, 0.9, 1],
  charge: [1.3, 0.2, 0.2, 2.8, 0.1, 0.1, 0, 0, 12, -1.15, 0.5, 0.8],
  rest: [0.3, 0.7, 0.15, 0.4, 1.3, 0.1, -0.05, 0, 0, 0, -1.0, 0.55],
};

function puff(list, parent, mat, x, y, z, r) {
  const m = part(parent, G.sphere, mat, [x, y, z], r);
  m.userData.r = r;
  list.push(m);
  return m;
}

export const MODELS = {
  // Autumn Hora: wine gauze in layers, grape crown, fruit bowl, zodiac ring behind the head.
  hora() {
    const root = newRoot(), fly = group(root);
    const wine = paint('cloth', 0x9a3348), rose = paint('linen', 0xc9707a), skin = paint('skin', 0xecd6b4), hair = paint('fur', 0x5a3a30);
    const leaf = paint('feather', 0x7da850), bronze = paint('bronze', 0xffffff), gauze = ghost(0xe2a0a8, 0.3), ringMat = lit(0xffe9a8);
    const H = 40, h = biped(fly, { H, legs: false, arm: skin }), T = h.torso, R = h.R;
    skirt(T, rose, H * 0.05, H * 0.5, H * 0.19);
    const over = skirt(T, wine, H * 0.1, H * 0.34, H * 0.21);
    const veil = skirt(T, gauze, H * 0.08, H * 0.56, H * 0.26);
    veil.castShadow = false;
    trunk(T, wine, H * 0.38, H * 0.18);
    part(T, G.torus, bronze, [0, H * 0.14, 0], [H * 0.11, H * 0.14, H * 0.25], [PI / 2, 0, 0]);
    const scarf = part(T, drape('c3horaVeil', H * 0.3, H * 0.6, 0.3, 0.4, 0.4), gauze, [-H * 0.1, H * 0.36, 0]);
    scarf.castShadow = false;
    for (const a of h.arms) part(a.root, G.sphere, wine, [0, 0, 0], H * 0.062);
    const head = h.head;
    face(head, skin, R);
    part(head, G.sphere, hair, [-R * 0.25, R * 0.98, 0], [R * 0.98, R * 1.0, R * 1.02]);
    part(head, G.sphere, hair, [-R * 1.0, R * 0.9, 0], R * 0.6);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2, c = Math.cos(a), s = Math.sin(a);
      part(head, G.blade, leaf, [c * R * 0.95 - R * 0.15, R * 1.5, s * R * 0.95], [R * 0.5, R * 0.3, R * 0.9], [0.3, -a, 0.5]);
      if (i % 2) part(head, G.sphere, wine, [c * R * 1.05 - R * 0.15, R * 1.25, s * R * 1.05], R * 0.26);
    }
    // zodiac ring: a wheel of light with twelve notches
    const halo = group(T, -R * 1.5, H * 0.4 + R * 1.1, 0), wheel = group(halo);
    part(wheel, G.torus, ringMat, [0, 0, 0], R * 2.3, [0, PI / 2, 0]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      part(wheel, G.box, ringMat, [0, Math.cos(a) * R * 2.3, Math.sin(a) * R * 2.3], [R * 0.16, R * (i % 3 ? 0.4 : 0.75), R * 0.2], [-a, 0, 0]);
    }
    const bowl = group(T, H * 0.24, H * 0.17, 0);
    part(bowl, G.dome, bronze, [0, 0, 0], [H * 0.12, H * 0.06, H * 0.12], [PI, 0, 0]);
    part(bowl, G.cyl, bronze, [0, -H * 0.07, 0], [H * 0.04, H * 0.025, H * 0.04]);
    part(bowl, G.sphere, wine, [-1.5, 1.4, 1.2], 2);
    part(bowl, G.sphere, paint('gold', 0xffffff), [1.6, 1.2, 0.6], 1.9);
    part(bowl, G.sphere, leaf, [0.2, 1.6, -1.7], 1.8);
    const pose = poser(h, 9);
    return finish(root, [wine, rose, skin], e => {
      const t = e.anim, c = pose(HORA[e.state] || HORA.idle, 0.2)[8];
      fly.position.y = 5 + Math.sin(t * 2) * 1.4 + c * 3;
      fly.rotation.z = Math.sin(t * 1.3) * 0.04;
      bowl.position.set(H * (0.24 - c * 0.12), H * (0.17 + c * 0.42), 0);
      wheel.rotation.x = t * (0.5 + c * 5);
      halo.scale.setScalar(1 + c * 0.45 + Math.sin(t * 3) * 0.04);
      veil.rotation.z = Math.sin(t * 1.7) * 0.05;
      over.rotation.z = Math.sin(t * 1.7 + 1) * 0.04;
      scarf.rotation.z = -0.25 + Math.sin(t * 2.3) * 0.12 - c * 0.3;
      head.rotation.z = c * 0.25;
    });
  },

  // Cloud piled into a woman's shape, violet lightning working inside her.
  nephele() {
    const root = newRoot(), fly = group(root);
    const cw = paint('cloth', 0xf6f7fb), cv = paint('cloth', 0xd3cdf0), cg = paint('cloth', 0x9497b8);
    const bolt = lit(0xb89cff), hot = lit(0xefe6ff), mist = ghost(0xe6e2ff, 0.45);
    const puffs = [];
    // trailing storm mass
    const tail = [[0, 9, 0, 9.5, cv], [-7, 7.5, 3, 7.5, cg], [-6, 8, -5, 7, cg], [5, 7, 4, 6.5, cv], [5, 7.5, -4, 6, cg], [-14, 6.5, -1, 6, cg], [-20, 6, 2, 4.4, cg], [-25, 6.5, -1, 3, cg], [0, 6, 8, 5, cg], [1, 6, -8.5, 5, cv]];
    for (const [x, y, z, r, m] of tail) puff(puffs, fly, m, x, y, z, r);
    const T = group(fly, 0, 16, 0);
    puff(puffs, T, cv, 0, 1, 0, 7.4);
    puff(puffs, T, cw, 0.5, 7, 0, 5.6);
    puff(puffs, T, cw, 1, 13.5, 0, 7.2);
    for (const s of [-1, 1]) {
      puff(puffs, T, cw, 3.4, 13.4, s * 3.6, 4.4);
      puff(puffs, T, cw, -0.5, 16.5, s * 7.6, 4.2);
      puff(puffs, T, cv, -4, 12, s * 4, 5);
    }
    const heart = part(T, G.sphere, bolt, [6.2, 8.6, 0], 2.2);
    const arcs = [0, 1, 2, 3].map(i => {
      const g = group(T, 0, 2 + i * 1.5, 0);
      part(g, jag('c3nephJag', 15, 1.8, 6, 1), i % 2 ? hot : bolt, [9.2, 0, 0], 1, [0, 0, 0.1]);
      g.rotation.y = i * 1.7;
      return g;
    });
    const head = group(T, 1, 21, 0);
    part(head, G.sphere, cw, [0, 4.4, 0], [4.6, 5, 4.5]);
    const look = [-1, 1].map(s => part(head, G.sphere, bolt, [4.1, 4.8, s * 1.7], [0.6, 1, 1]));
    for (const [x, y, z, r] of [[-2.5, 8.5, 0, 4.6], [-1, 12.5, 2, 4], [-3.5, 15.5, -1.5, 3.6], [-6, 11, -3, 3.6], [-6.5, 6.5, 2.5, 3.6], [-3, 18.5, 1, 2.6], [1.5, 9.2, -2.6, 2.6], [1.5, 9.2, 2.6, 2.6]]) puff(puffs, head, cw, x, y, z, r);
    const arms = [-1, 1].map(s => {
      const a = chain(T, [0, 16, s * 9], 3, 6.4, 2.9, 2, cw);
      a.root.rotation.y = -s * 0.25;
      for (let i = -1; i <= 1; i++) part(a.tip, G.cone, mist, [3, i * 0.6, i * 1.5], [1.1, 7, 1.1], [0, 0, -PI / 2 + i * 0.25]).castShadow = false;
      return a;
    });
    return finish(root, [cw, cv, cg], (e, rig) => {
      const t = e.anim, cast = e.state === 'cast', flash = Math.max(0, Math.sin(t * 7) * Math.sin(t * 2.3)) + (cast ? 0.7 : 0);
      fly.position.y = 3 + Math.sin(t * 1.8) * 1.6 + (cast ? 4 : 0);
      fly.rotation.z = -0.1 * rig.move;
      T.rotation.z = Math.sin(t * 1.2) * 0.05 + (cast ? 0.12 : 0);
      for (let i = 0; i < puffs.length; i++) puffs[i].scale.setScalar(puffs[i].userData.r * (1 + Math.sin(t * 2.2 + i * 1.9) * 0.07));
      arcs.forEach((g, i) => {
        g.rotation.y = t * (1.4 + i * 0.5) * (i % 2 ? -1 : 1) + i * 1.7;
        g.visible = cast || Math.sin(t * 19 + i * 2.1) > 0.1;
        g.scale.setScalar(cast ? 1.25 : 1);
      });
      heart.scale.setScalar(2.2 + flash * 1.6);
      look.forEach(m => { m.visible = flash > 0.55; });
      arms.forEach((a, i) => {
        const lift = cast ? 1.0 + Math.sin(t * 9 + i) * 0.12 : -1.3 + Math.sin(t * 1.6 + i * 2) * 0.12;
        a.root.rotation.z += (lift - a.root.rotation.z) * 0.25;
        a.joints[1].rotation.z = cast ? 0.4 : 0.7;
        a.joints[2].rotation.z = 0.3 + Math.sin(t * 2.4 + i) * 0.2;
      });
      head.rotation.y = Math.sin(t * 0.9) * 0.3;
    });
  },

  // Muse on her cloud: white chiton, azure shawl, lyre and tablet, script circling her.
  muse() {
    const root = newRoot(), fly = group(root);
    const white = paint('linen', 0xf6f3ea), azure = paint('cloth', 0x5a8ad0), skin = paint('skin', 0xf0d2b6), hair = paint('fur', 0x8a5a3a);
    const gold = paint('gold', 0xffffff), cloud = paint('cloth', 0xe4e6f2), wood = paint('wood', 0xffffff), script = lit(0xffe27a), star = lit(0xf4f8ff);
    for (const [x, z, r] of [[0, 0, 7], [6, 4, 4.6], [-6, 3, 5], [-4, -6, 4.6], [5, -5, 4.4]]) part(fly, G.sphere, cloud, [x, 1.5, z], [r, r * 0.62, r]);
    const H = 38, h = biped(fly, { H, legs: false, arm: skin }), T = h.torso, R = h.R;
    h.body.position.y = 3;
    const dress = skirt(T, white, H * 0.06, H * 0.47, H * 0.19);
    skirt(T, white, H * 0.14, H * 0.2, H * 0.2);
    trunk(T, white, H * 0.38, H * 0.18);
    part(T, G.torus, gold, [0, H * 0.14, 0], [H * 0.11, H * 0.14, H * 0.25], [PI / 2, 0, 0]);
    part(T, G.ring, azure, [0, H * 0.25, 0], [H * 0.17, H * 0.2, H * 0.3], [PI / 2 + 0.55, 0, 0]);
    const shawl = part(T, drape('c3museShawl', H * 0.34, H * 0.5, 0.2, 0.35), azure, [-H * 0.11, H * 0.37, 0]);
    part(h.arms[0].root, G.sphere, azure, [0, 0, 0], H * 0.066);
    const head = h.head;
    face(head, skin, R, null);
    for (const s of [-1, 1]) part(head, G.box, lit(0x4a3028), [R * 0.9, R * 0.85, s * R * 0.36], [R * 0.08, R * 0.07, R * 0.32]);
    part(head, G.sphere, hair, [-R * 0.25, R * 0.98, 0], [R * 0.98, R * 1.0, R * 1.02]);
    part(head, G.sphere, hair, [-R * 0.9, R * 1.3, 0], R * 0.62);
    const stars = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      stars.push(part(head, G.octa, star, [Math.cos(a) * R * 1.15 - R * 0.1, R * 2.05, Math.sin(a) * R * 1.15], [0.9, 1.6, 0.9]));
    }
    // lyre on the left arm, tablet and stylus in the right hand
    const lyre = group(h.arms[0].end, H * 0.02, -H * 0.02, -H * 0.03);
    part(lyre, G.arc, gold, [0, H * 0.13, 0], [H * 0.08, H * 0.13, H * 0.14], [PI, 0, 0]);
    part(lyre, G.cyl, gold, [0, H * 0.135, 0], [0.9, H * 0.2, 0.9], [0, 0, PI / 2]);
    part(lyre, G.sphere, wood, [0, 0, 0], [H * 0.07, H * 0.055, H * 0.045]);
    const strings = [-1, 0, 1].map(i => part(lyre, G.cyl, script, [i * H * 0.03, H * 0.07, 0], [0.3, H * 0.13, 0.3]));
    const tablet = group(h.arms[1].end, 0, -H * 0.03, 0);
    part(tablet, G.slab, wood, [H * 0.03, 0, 0], [H * 0.16, H * 0.2, 1.6], [0, 0.3, 0.3]);
    part(tablet, G.cone, gold, [H * 0.02, H * 0.12, 2], [0.8, H * 0.16, 0.8]);
    // her other emblems and a ribbon of golden verse in orbit
    const orbit = group(fly, 0, H * 0.6, 0), verse = group(fly, 0, H * 0.55, 0);
    const mask = group(orbit, H * 0.5, 0, 0);
    part(mask, G.sphere, paint('bone', 0xf2ead8), [0, 0, 0], [1.6, 4, 3.2]);
    for (const s of [-1, 1]) part(mask, G.sphere, lit(0x2a2028), [1.3, 1, s * 1.2], 0.7);
    part(mask, G.box, lit(0x2a2028), [1.4, -1.6, 0], [0.5, 1, 1.8]);
    const globe = group(orbit, -H * 0.4, H * 0.12, -H * 0.3);
    part(globe, G.sphere, paint('steel', 0x4a78c8), [0, 0, 0], 3);
    part(globe, G.torus, gold, [0, 0, 0], 3.7, [PI / 2 + 0.4, 0, 0]);
    const glyphs = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU * 0.8;
      glyphs.push(part(verse, G.box, script, [Math.cos(a) * H * 0.42, Math.sin(a * 2) * 3 - i * 0.6, Math.sin(a) * H * 0.42], [0.5, 2.2, i % 3 ? 2.6 : 1.4], [0, -a, 0]));
    }
    const pose = poser(h, 9);
    return finish(root, [white, azure, skin], e => {
      const t = e.anim, cur = pose(MUSE[e.state] || MUSE.idle, 0.2), c = cur[8];
      fly.position.y = 2 + Math.sin(t * 1.9) * 1.2;
      hold(tablet, cur, true, -0.5 + c * 0.5);
      hold(lyre, cur, false, 0.2);
      h.arms[1].joint.rotation.z += Math.sin(t * 6) * 0.12 * (1 - c);
      orbit.rotation.y = t * (0.7 + c * 1.6);
      orbit.position.y = H * 0.6 + Math.sin(t * 1.3) * 2;
      verse.rotation.y = -t * (0.9 + c * 2.5);
      verse.scale.setScalar(1 + c * 0.3);
      verse.position.y = H * (0.55 + c * 0.25);
      glyphs.forEach((g, i) => { g.scale.y = 2.2 * (1 + Math.sin(t * 5 + i) * 0.3 + c * 0.6); });
      stars.forEach((s, i) => { s.scale.y = 1.6 + Math.sin(t * 4 + i * 1.1) * 0.5 + c; });
      strings.forEach((s, i) => { s.position.z = Math.sin(t * 30 + i * 2) * 0.25 * (0.3 + c); });
      dress.rotation.z = Math.sin(t * 1.5) * 0.03;
      shawl.rotation.z = -0.12 + Math.sin(t * 2.1) * 0.08;
      head.rotation.z = 0.08 + c * 0.2;
    });
  },

  // Winged Victory: big white wings tipped in gold, a wreath held high, a trophy pole.
  nike() {
    const root = newRoot(), fly = group(root);
    const white = paint('linen', 0xf4f0e6), feather = paint('feather', 0xf6f3ec), gold = paint('gold', 0xffffff), skin = paint('skin', 0xefcfae), hair = paint('fur', 0xa8703a);
    const wood = paint('wood', 0xffffff), bronze = paint('bronze', 0xffffff);
    const H = 43, h = biped(fly, { H, legs: false, arm: skin }), T = h.torso, R = h.R;
    const dress = skirt(T, white, H * 0.06, H * 0.5, H * 0.17);
    const train = part(T, drape('c3nikeTrain', H * 0.26, H * 0.5, 0.35, 0.5), white, [-H * 0.08, H * 0.04, 0]);
    trunk(T, white, H * 0.38, H * 0.17);
    for (const s of [-1, 1]) {
      part(T, G.torus, gold, [0, H * 0.24, 0], [H * 0.13, H * 0.17, H * 0.2], [PI / 2 + s * 0.6, 0, 0]);
      part(fly, G.box, gold, [H * 0.07, H * 0.02, s * H * 0.06], [H * 0.12, H * 0.04, H * 0.07]);
    }
    part(T, G.torus, gold, [0, H * 0.13, 0], [H * 0.105, H * 0.135, H * 0.25], [PI / 2, 0, 0]);
    const head = h.head;
    face(head, skin, R);
    part(head, G.sphere, hair, [-R * 0.25, R * 0.98, 0], [R * 0.98, R * 1.0, R * 1.02]);
    part(head, G.sphere, hair, [-R * 1.05, R * 1.0, 0], R * 0.6);
    const laurel = (parent, at, r, n) => {
      const g = group(parent, at[0], at[1], at[2]);
      part(g, G.torus, gold, [0, 0, 0], r, [PI / 2, 0, 0]);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        part(g, G.blade, gold, [Math.cos(a) * r, 0.6, Math.sin(a) * r], [r * 0.42, r * 0.2, r * 0.5], [0, -a + 1.2, 0.5]);
      }
      return g;
    };
    laurel(head, [-R * 0.1, R * 1.45, 0], R * 0.95, 8);
    const wreath = laurel(h.arms[1].end, [0, -H * 0.08, 0], H * 0.085, 9);
    const pole = group(h.arms[0].end, 0, -H * 0.02, 0);
    part(pole, G.cyl, wood, [0, H * 0.18, 0], [0.9, H * 1.0, 0.9]);
    part(pole, G.cyl, wood, [0, H * 0.5, 0], [0.8, H * 0.3, 0.8], [PI / 2, 0, 0]);
    part(pole, G.plate, bronze, [0, H * 0.38, -H * 0.06], H * 0.12, [PI / 2, 0, 0]);
    part(pole, G.dome, gold, [0, H * 0.38, -H * 0.075], [H * 0.04, H * 0.03, H * 0.04], [-PI / 2, 0, 0]);
    part(pole, G.dome, bronze, [0, H * 0.62, 0], [H * 0.06, H * 0.07, H * 0.06]);
    part(pole, G.blade, gold, [-H * 0.04, H * 0.72, 0], [H * 0.07, H * 0.05, H * 0.05], [0, 0, 0.5]);
    const wings = [-1, 1].map(s => {
      const w = group(T, -H * 0.1, H * 0.31, s * H * 0.06);
      w.rotation.y = -s * PI / 2;
      const tips = fan(w, [0, 0, -0.6], gold, 8, 43, 9, -1.7, 0.5);
      const main = fan(w, [0, 0, 0], feather, 8, 37, 12, -1.7, 0.45);
      const cover = fan(w, [0, 0, 1.2], feather, 6, 20, 11, -1.6, 0.35);
      tips.root.rotation.z = main.root.rotation.z = cover.root.rotation.z = 0.5;
      part(w, G.sphere, feather, [2, 0, 0.4], [5, 3.4, 2.6]);
      return { w, main };
    });
    const pose = poser(h, 12);
    return finish(root, [white, feather, skin], e => {
      const t = e.anim, cur = pose(NIKE[e.state] || NIKE.idle, 0.2), air = Math.min(1, cur[8] / 20);
      const flap = Math.sin(t * (e.state === 'wind' ? 9 : 5.5)) * 0.38 * air * (e.state === 'charge' ? 0.3 : 1);
      fly.position.y = cur[8] + Math.sin(t * 2.6) * 2.2 * air;
      fly.rotation.z = cur[9];
      hold(pole, cur, false, e.state === 'charge' ? -0.2 : 0.15 - cur[9]);
      wings.forEach(({ w, main }) => {
        w.rotation.z = cur[10] + flap;
        w.scale.x = cur[11];
        main.feathers.forEach((f, i) => { f.rotation.x = Math.sin(t * 5.5 - i * 0.5) * 0.12 * air; });
      });
      wreath.rotation.z = Math.sin(t * 3) * 0.2;
      dress.rotation.z = -0.25 * air + Math.sin(t * 3.1) * 0.05;
      train.rotation.z = -0.5 * air - 0.1 + Math.sin(t * 4.2) * 0.12;
      head.rotation.z = -cur[9] * 0.6;
    });
  },
};
