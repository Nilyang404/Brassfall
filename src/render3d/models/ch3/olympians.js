// Olympus bosses: Hermes the liar and Ares the butcher.
import { G, TAU, drape, eyes, fan, finish, group, lit, newRoot, paint, part } from '../../modelkit.js';
import { PI, biped, curls, face, hold, poser, skirt, stride, trunk, tube } from './common.js';

// [lSh, lEl, lOut, rSh, rEl, rOut, lean, twist, weaponPitch, crouch/streak]
const HERMES = {
  idle: [0.2, 0.5, 0.25, 0.9, 0.9, 0.2, 0, 0, 0.35, 0],
  chase: [-0.6, 0.6, 0.3, 0.6, 1.2, 0.2, -0.45, 0, -0.9, 0],
  volley: [0.3, 0.5, 0.4, 1.6, 0.1, 0.1, -0.15, -0.4, -1.57, 0],
  spiral: [0, 0.3, 1.2, 2.8, 0.2, 0.2, 0, 0, 0, 0],
  slam: [2.6, 0.4, 0.2, 2.8, 0.3, 0.1, 0.2, 0, 0.4, 0],
  nova: [0, 0.2, 1.4, 0, 0.2, 1.4, 0.15, 0, 0, 0],
  cone: [0.4, 0.6, 0.3, 1.5, 0.15, 0, -0.1, -0.3, -1.57, 0],
  rain: [0.3, 0.5, 0.3, 2.9, 0.1, 0.1, 0.12, 0, 0.1, 0],
  summon: [2.6, 0.3, 0.3, 0.8, 1.0, 0.2, 0.1, 0, 0.3, 0],
  blink: [-0.8, 0.3, 0.2, -0.8, 0.3, 0.2, -0.7, 0, -1.57, 1],
  wind: [-0.5, 0.8, 0.3, -0.6, 1.5, 0.3, -0.3, 0.3, -1.3, 0],
  charge: [-0.9, 0.3, 0.3, 1.5, 0.1, 0, -0.6, 0, -1.57, 0],
  rest: [0.3, 0.3, 0.1, 0.4, 0.6, 0.1, -0.35, 0, 0.5, 0],
};
HERMES.beam = HERMES.cone; HERMES.cast = HERMES.rain;

const ARES = {
  idle: [0.6, 0.9, 0.15, 0.3, 0.6, 0.25, 0, 0, 0.1, 0],
  chase: [0.9, 1.0, 0, 0.2, 1.0, 0.3, -0.15, 0, -0.6, 0],
  volley: [0.7, 0.9, 0.1, 2.4, 0.6, 0.2, 0.1, 0.3, -1.4, 0],
  spiral: [0.4, 0.5, 1.2, 0.4, 0.3, 1.3, -0.1, 0, -1.57, 0],
  slam: [2.4, 0.5, 0.2, 2.8, 0.3, 0.1, 0.25, 0, 0.3, 0],
  nova: [0.2, 0.4, 1.3, 0.2, 0.4, 1.3, 0.25, 0, 0.4, 0],
  cone: [1.4, 0.4, -0.3, -0.3, 1.2, 0.3, -0.25, -0.3, -0.8, 0],
  beam: [0.8, 1.0, 0.1, 1.45, 0.15, 0, -0.2, -0.35, -1.57, 0],
  rain: [0.6, 0.9, 0.2, 2.9, 0.1, 0.1, 0.15, 0, 0, 0],
  summon: [2.5, 0.4, 0.4, 0.5, 0.8, 0.3, 0.2, 0, 0, 0],
  blink: [1.0, 1.2, 0, 0.2, 1.2, 0.2, -0.4, 0, -0.8, 1],
  wind: [1.2, 1.0, -0.2, -0.5, 1.4, 0.3, -0.3, 0.2, -1.4, 1],
  charge: [1.3, 0.8, -0.3, 1.2, 0.3, 0, -0.45, 0, -1.57, 0.5],
  rest: [0.2, 0.4, 0.1, 0.3, 0.5, 0.1, -0.4, 0, 0.2, 1],
};
ARES.cast = ARES.rain;

// A cloak pieced from strips of different cloth; returns the strips for swinging.
function patchCloak(parent, key, at, w, len, colors) {
  const n = colors.length, out = [];
  for (let i = 0; i < n; i++) {
    const z = (i - (n - 1) / 2) * (w / n), l = len * (1 - ((i * 7) % 3) * 0.09);
    out.push(part(parent, drape(`${key}${i}`, (w / n) * 1.25, l, 0.18, 0.25, 0.8), paint('cloth', colors[i]), [at[0], at[1], at[2] + z]));
    out.push(part(parent, drape(`${key}b${i}`, (w / n) * 1.1, l * 0.45, 0.2, 0.2, 0.8), paint('cloth', colors[(i + 2) % n]), [at[0] - 0.7, at[1], at[2] + z]));
  }
  return out;
}

export const MODELS = {
  // Slim trickster on winged sandals: petasos, patchwork cloak, caduceus, your stolen spark at his belt.
  hermes() {
    const root = newRoot(), fly = group(root);
    const skin = paint('skin', 0xdcaa7a), white = paint('linen', 0xf4f1e8), gold = paint('gold', 0xffffff), blond = paint('fur', 0xecc650);
    const hat = paint('cloth', 0x8d95c2), feather = paint('feather', 0xf8f6f0), leather = paint('leather', 0xb08a5a), snake = paint('scales', 0xb8d070), ember = lit(0xff9a3a), streakMat = lit(0xffe9a0);
    const H = 56, h = biped(fly, { H, thick: 0.86, thigh: skin, arm: skin, foot: gold }), T = h.torso, R = h.R;
    const kilt = skirt(T, white, H * 0.07, H * 0.21, H * 0.165);
    trunk(T, skin, H * 0.38, H * 0.175);
    part(T, G.torus, white, [0, H * 0.19, 0], [H * 0.12, H * 0.18, H * 0.75], [PI / 2 - 0.5, 0, 0]);
    part(T, G.cyl, white, [0, H * 0.09, 0], [H * 0.105, H * 0.14, H * 0.135]);
    part(T, G.torus, leather, [0, H * 0.05, 0], [H * 0.115, H * 0.145, H * 0.25], [PI / 2, 0, 0]);
    for (const a of [-0.5, 0, 0.5]) part(T, G.plate, gold, [Math.cos(a) * H * 0.125, H * 0.03, Math.sin(a) * H * 0.15], 2.2, [0, -a, PI / 2]);
    const pouch = group(T, H * 0.07, H * 0.01, H * 0.15);
    part(pouch, G.sphere, leather, [0, -3, 0], [4.2, 4.8, 4.2]);
    part(pouch, G.torus, gold, [0, 0.6, 0], 2.2, [PI / 2, 0, 0]);
    const spark = part(pouch, G.sphere, ember, [0, 1.6, 0], 1.7);
    const cloak = patchCloak(T, 'c3herCloak', [-H * 0.12, H * 0.37, 0], H * 0.42, H * 0.36, [0x5a8ad0, 0xe8dcc8, 0x7a52a8, 0xc88aa8]);
    part(T, G.ring, paint('cloth', 0x6a7ac0), [-H * 0.01, H * 0.365, 0], [H * 0.11, H * 0.17, H * 0.16], [PI / 2, 0, 0]);
    part(T, G.plate, gold, [H * 0.06, H * 0.36, -H * 0.13], 2.6, [0, 0.6, PI / 2]);
    // curls, crooked grin, winged petasos
    const head = h.head;
    face(head, skin, R);
    part(head, G.box, lit(0x5a2a22), [R * 0.9, R * 0.42, R * 0.12], [R * 0.1, R * 0.1, R * 0.55], [0.35, 0, 0]);
    curls(head, blond, [-R * 0.1, R * 0.95, 0], R * 0.92, 20, R * 0.36, -0.5);
    const brim = group(head, 0, R * 1.5, 0);
    brim.rotation.z = -0.12;
    part(brim, G.plate, hat, [0, 0, 0], [R * 2.0, R * 1.4, R * 2.0]);
    part(brim, G.dome, hat, [0, 0, 0], [R * 1.05, R * 0.95, R * 1.05]);
    part(brim, G.torus, gold, [0, R * 0.14, 0], R * 1.06, [PI / 2, 0, 0]);
    const hatWings = [-1, 1].map(s => {
      const w = fan(brim, [-R * 0.2, R * 0.3, s * R * 1.0], feather, 4, R * 2.1, R * 0.8, -0.9, 0.4);
      w.root.rotation.set(0, -s * 1.1, 0.9);
      return w.root;
    });
    const heelWings = h.legs.map((l, i) => {
      const s = i ? 1 : -1;
      part(l.end, G.torus, gold, [0, H * 0.03, 0], H * 0.05, [PI / 2, 0, 0]);
      const w = fan(l.end, [-H * 0.03, H * 0.02, s * H * 0.05], feather, 4, H * 0.19, H * 0.07, -0.8, 0.4);
      w.root.rotation.set(0, -s * 1.2 + PI * 0.15 * s, 1.5);
      part(w.root, G.sphere, gold, [0, 0, 0], 1.8);
      return w.root;
    });
    // caduceus: twin snakes, ball finial, small wings
    const cad = group(h.arms[1].end, 0, -H * 0.02, 0), wand = group(cad);
    part(wand, G.cyl, gold, [0, H * 0.1, 0], [1.1, H * 0.86, 1.1]);
    part(wand, G.sphere, gold, [0, H * 0.56, 0], 2.6);
    part(wand, G.cone, gold, [0, -H * 0.36, 0], [1.5, 4, 1.5], [PI, 0, 0]);
    for (const s of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const a = i * 1.15 * s + (s > 0 ? 0 : PI), r = 2.2 + i * 0.16; pts.push([Math.cos(a) * r, H * 0.06 + i * H * 0.04, Math.sin(a) * r]); }
      part(wand, tube(`c3herSnake${s}`, pts, [0.4, 1.0, 1.1, 0.9], 7, 40), snake, [0, 0, 0]);
      part(wand, G.sphere, snake, pts[10], [2.1, 1.5, 1.7]);
      const w = fan(wand, [0, H * 0.5, s * 1.2], feather, 4, H * 0.2, H * 0.075, 0.9, 0.4);
      w.root.rotation.set(0, -s * PI / 2, 0.15);
    }
    const streak = part(fly, G.blade, streakMat, [-H * 0.3, H * 0.55, 0], [H * 1.1, H * 0.08, H * 0.5]);
    streak.castShadow = false;
    const drips = [0, 1, 2].map(i => part(root, G.sphere, lit(0xffd257), [-8 - i * 7, 0.6, (i - 1) * 6], [2.2, 0.5, 2.2]));
    const pose = poser(h, 10);
    return finish(root, [skin, white, hat], (e, rig) => {
      const t = e.anim, st = e.state, ph = Math.min(2, e.phase || 0), cur = pose(HERMES[st] || HERMES.idle, 0.28), bl = cur[9];
      const moving = Math.max(rig.move, st === 'chase' || st === 'charge' ? 1 : 0);
      const kick = Math.sin(t * 11) * 0.5 * moving;
      h.legs.forEach((l, i) => {
        l.root.rotation.z = (i ? -kick : kick) + 0.15 - moving * 0.35 + (i ? 0.25 : -0.1) * (1 - moving);
        l.joint.rotation.z = -0.35 - (i ? 0.5 : 0.1) * (1 - moving) - Math.max(0, i ? kick : -kick) * 1.4;
      });
      fly.position.y = 6 + Math.sin(t * 3) * 1.6 + (st === 'slam' ? 8 : 0);
      fly.scale.set(1 + bl * 1.5, 1 - bl * 0.82, 1 - bl * 0.7);
      fly.position.y += bl * H * 0.35;
      streak.visible = bl > 0.25;
      streak.scale.x = H * (0.4 + bl * 0.9);
      hold(cad, cur, true, cur[8]);
      wand.rotation.x = st === 'spiral' ? t * 14 : st === 'idle' ? Math.sin(t * 2.2) * 0.5 : 0;
      h.torso.rotation.y += st === 'spiral' ? Math.sin(t * 7) * 0.5 : Math.sin(t * 1.7) * 0.08;
      const flutter = 14 + ph * 6 + moving * 8;
      hatWings.forEach((w, i) => { w.rotation.z = 0.9 + Math.sin(t * flutter + i) * 0.3; });
      heelWings.forEach((w, i) => { w.rotation.z = 1.5 + Math.sin(t * flutter * 1.3 + i * 2) * 0.45; });
      cloak.forEach((c, i) => { c.rotation.z = -0.2 - moving * 0.7 - ph * 0.08 + Math.sin(t * (5 + ph * 2) + i * 0.7) * (0.08 + moving * 0.1 + ph * 0.05); });
      kilt.rotation.z = -moving * 0.15;
      spark.scale.setScalar(1.7 + ph * 0.9 + Math.sin(t * (9 + ph * 6)) * (0.3 + ph * 0.3));
      ember.color.setRGB(1, 0.6 + Math.sin(t * 13) * 0.1, 0.23 + ph * 0.15);
      drips.forEach((d, i) => { d.visible = ph >= 2; d.scale.x = d.scale.z = 2 + Math.sin(t * 3 + i * 2) * 0.6; });
      head.rotation.y = Math.sin(t * 1.1) * 0.3;
      head.rotation.z = 0.1 + (ph >= 2 ? Math.sin(t * 21) * 0.05 : 0);
    });
  },

  // Anvil-built war god armoured in flattened shields, under a cloak of captured standards.
  ares() {
    const root = newRoot(), fly = group(root);
    const skin = paint('skin', 0xb06e40), bronze = paint('bronze', 0xffffff), steel = paint('steel', 0xb9bdc9), gold = paint('gold', 0xffffff), blue = paint('steel', 0x4d6fae);
    const red = paint('fur', 0xc22424), purple = paint('cloth', 0x6e4a9c), leather = paint('leather', 0x8a5a3a), wood = paint('wood', 0xffffff), bone = paint('bone', 0xf2ead8);
    const plates = [steel, bronze, blue, gold];
    const H = 90, h = biped(fly, { H, thick: 1.42, thigh: skin, shin: bronze, arm: skin, fore: bronze, hand: skin, foot: skin }), T = h.torso, R = h.R * 0.95;
    const cloak = patchCloak(T, 'c3aresCloak', [-H * 0.17, H * 0.38, 0], H * 0.6, H * 0.66, [0x6e4a9c, 0xe6dcc6, 0x4d6fae, 0xc98a8a, 0xd8c08a]);
    trunk(T, steel, H * 0.38, H * 0.27, H * 0.2);
    // breastplate and tassets hammered from other men's shields
    for (const [y, z, r, m] of [[0.27, -0.11, 0.1, 1], [0.27, 0.11, 0.1, 2], [0.16, 0, 0.085, 3], [0.2, -0.18, 0.07, 0], [0.19, 0.19, 0.07, 1]]) {
      const a = Math.atan2(z, 0.19);
      part(T, G.plate, plates[m], [Math.cos(a) * H * 0.2, H * y, Math.sin(a) * H * 0.27], H * r, [0, -a, PI / 2]);
      part(T, G.sphere, gold, [Math.cos(a) * H * 0.215, H * y, Math.sin(a) * H * 0.285], H * 0.02);
    }
    part(T, G.torus, gold, [0, H * 0.06, 0], [H * 0.2, H * 0.27, H * 0.6], [PI / 2, 0, 0]);
    part(T, G.plate, gold, [H * 0.215, H * 0.06, 0], H * 0.06, [0, 0, PI / 2]);
    const tassets = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.31, piv = group(T, 0, H * 0.03, 0);
      piv.rotation.y = a;
      tassets.push(part(piv, G.plate, plates[i % 4], [H * 0.23, -H * 0.08, 0], [H * 0.085, H * 0.085, H * 0.085], [0, 0, PI / 2 - 0.3]));
    }
    const banner = part(T, drape('c3aresBanner', H * 0.13, H * 0.3, -0.08, 0.1, 1), purple, [H * 0.22, H * 0.04, 0]);
    part(T, G.octa, gold, [H * 0.245, -H * 0.14, 0], [1, H * 0.035, H * 0.035]);
    part(T, G.torus, purple, [0, H * 0.375, 0], [H * 0.13, H * 0.2, H * 0.45], [PI / 2, 0, 0.12]);
    for (const s of [-1, 1]) {
      part(T, G.dome, bronze, [0, H * 0.335, s * H * 0.275], [H * 0.14, H * 0.12, H * 0.14], [s * 0.5, 0, 0]);
      part(T, G.dome, steel, [0, H * 0.3, s * H * 0.32], [H * 0.11, H * 0.08, H * 0.1], [s * 0.9, 0, 0]);
      part(T, G.plate, s < 0 ? blue : gold, [H * 0.06, H * 0.4, s * H * 0.3], H * 0.05, [s * 0.7, 0, 0.5]);
      part(h.legs[s < 0 ? 0 : 1].joint, G.dome, gold, [H * 0.04, 0, 0], [H * 0.07, H * 0.08, H * 0.085], [0, 0, -PI / 2]);
    }
    for (const a of h.arms) for (const y of [0.04, 0.09]) part(a.root, G.torus, leather, [0, -H * y, 0], H * 0.07, [PI / 2, 0, 0]);
    // crossed axes on the back
    for (const s of [-1, 1]) {
      const axe = group(T, -H * 0.2, H * 0.3, 0);
      axe.rotation.x = s * 0.75;
      part(axe, G.cyl, wood, [0, H * 0.05, 0], [1.8, H * 0.75, 1.8]);
      for (const k of [-1, 1]) part(axe, G.plate, steel, [0, H * 0.36, k * H * 0.085], [H * 0.1, H * 0.1, H * 0.085], [0, 0, PI / 2]);
      part(axe, G.cone, steel, [0, H * 0.46, 0], [1.6, H * 0.06, 1.6]);
    }
    // helmet: face guard, burning eyes, bared teeth, towering crest
    const head = h.head;
    part(head, G.cyl, skin, [0, -R * 0.1, 0], [R * 0.6, R * 0.6, R * 0.7]);
    part(head, G.sphere, bronze, [0, R * 0.9, 0], [R * 1.02, R * 1.08, R]);
    part(head, G.box, bronze, [R * 0.5, R * 0.45, 0], [R * 1.05, R * 1.2, R * 1.55]);
    part(head, G.box, lit(0x1c0d0a), [R * 0.99, R * 0.5, 0], [R * 0.14, R * 1.0, R * 0.95]);
    part(head, G.box, bronze, [R * 1.04, R * 0.72, 0], [R * 0.2, R * 0.7, R * 0.22]);
    part(head, G.torus, gold, [0, R * 0.62, 0], [R * 1.05, R * 1.0, R * 1.5], [PI / 2, 0, 0]);
    for (let i = -2; i <= 2; i++) part(head, G.box, bone, [R * 1.04, R * 0.16, i * R * 0.17], [R * 0.14, R * 0.22, R * 0.14]);
    const look = eyes(head, [R * 1.06, R * 0.82, 0], 0xff3a1f, R * 0.17, R * 0.4);
    part(head, G.box, gold, [-R * 0.1, R * 1.95, 0], [R * 1.5, R * 0.3, R * 0.3], [0, 0, -0.2]);
    const crest = fan(head, [-R * 0.1, R * 1.7, 0], red, 11, R * 2.5, R * 0.9, 2.4, 0.35);
    crest.root.rotation.z = 0.25;
    // wolf shield
    const shield = group(h.arms[0].end, 0, -H * 0.02, -H * 0.075);
    part(shield, G.plate, blue, [0, 0, 0], H * 0.25, [PI / 2, 0, 0]);
    part(shield, G.ring, gold, [0, 0, -H * 0.01], [H * 0.24, H * 0.24, H * 0.1]);
    const wolf = group(shield, 0, 0, -H * 0.03);
    part(wolf, G.sphere, gold, [0, 0, 0], [H * 0.085, H * 0.085, H * 0.06]);
    part(wolf, G.box, gold, [0, -H * 0.045, -H * 0.05], [H * 0.07, H * 0.06, H * 0.09]);
    part(wolf, G.box, lit(0x1c0d0a), [0, -H * 0.055, -H * 0.097], [H * 0.035, H * 0.02, 1]);
    for (const s of [-1, 1]) {
      part(wolf, G.wedge, gold, [s * H * 0.06, H * 0.085, 0], [H * 0.03, H * 0.07, H * 0.02], [0, 0, -s * 0.35]);
      part(wolf, G.sphere, lit(0xff3a1f), [s * H * 0.035, H * 0.015, -H * 0.055], H * 0.014);
      for (const k of [-1, 1]) part(shield, G.plate, k * s > 0 ? bronze : steel, [s * H * 0.15, k * H * 0.13, -H * 0.02], H * 0.035, [PI / 2, 0, 0]);
    }
    // barbed spear
    const spear = group(h.arms[1].end, 0, -H * 0.02, 0);
    part(spear, G.cyl, wood, [0, H * 0.12, 0], [2.2, H * 1.05, 2.2]);
    part(spear, G.wedge, steel, [0, H * 0.76, 0], [6, H * 0.22, 2.4]);
    for (const s of [-1, 1]) part(spear, G.wedge, steel, [s * 4.6, H * 0.62, 0], [2.4, H * 0.09, 1.6], [0, 0, PI + s * 0.5]);
    for (const y of [0.63, 0.5]) part(spear, G.cyl, gold, [0, H * y, 0], [3, H * 0.03, 3]);
    part(spear, G.cone, steel, [0, -H * 0.44, 0], [2.6, H * 0.07, 2.6], [PI, 0, 0]);
    const pose = poser(h, 10);
    return finish(root, [skin, steel, bronze], (e, rig) => {
      const t = e.anim, st = e.state, ph = Math.min(3, e.phase || 0), cur = pose(ARES[st] || ARES.idle, 0.22), c = cur[9];
      const sw = stride(h, e, rig, 6.5, 0.55), rage = 1 + ph * 0.35;
      h.legs.forEach((l, i) => { l.root.rotation.z += c * (i ? 0.75 : 0.5); l.joint.rotation.z -= c * 1.15; });
      fly.position.y = -H * 0.06 * c + (st === 'slam' ? 6 : 0);
      h.torso.position.y = H * 0.46 + Math.sin(t * 2 * rage) * (0.8 + ph * 0.4);
      h.torso.rotation.y += st === 'spiral' ? t * 9 : sw * 0.1;
      h.arms[0].root.rotation.z += sw * 0.08;
      hold(spear, cur, true, cur[8] + (ph >= 2 ? Math.sin(t * 30) * 0.03 : 0));
      spear.position.y = -H * 0.02 + (cur[8] < -1 ? H * 0.12 : 0);
      shield.rotation.y = st === 'cone' || st === 'wind' || st === 'charge' ? -1.1 : 0;
      cloak.forEach((k, i) => { k.rotation.z = -0.08 - rig.move * 0.3 - ph * 0.06 + Math.sin(t * (2.5 + ph) + i * 0.6) * (0.05 + ph * 0.035 + rig.move * 0.06); });
      tassets.forEach((p, i) => { p.rotation.z = PI / 2 - 0.3 - Math.abs(Math.sin(t * 6.5 + i)) * 0.25 * rig.move; });
      banner.rotation.z = sw * 0.2;
      crest.root.rotation.z = 0.25 + Math.sin(t * (3 + ph * 4)) * 0.03 * rage;
      crest.root.scale.setScalar(1 + ph * 0.08);
      const flare = ph >= 3 && Math.sin(t * 24) > 0 ? 1.8 : 1 + ph * 0.3 + Math.sin(t * 5) * 0.1;
      look.forEach(m => m.scale.setScalar(R * 0.17 * flare));
      head.rotation.y = st === 'nova' ? Math.sin(t * 16) * 0.12 : Math.sin(t * 0.9) * 0.2;
      head.rotation.z = st === 'nova' || st === 'summon' ? 0.4 : -0.05 - ph * 0.04;
    });
  },
};
