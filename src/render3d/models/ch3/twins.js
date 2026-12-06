// Apollo and Artemis: one boss, two archers standing side by side under sun and moon.
import { G, TAU, drape, finish, ghost, group, lit, newRoot, paint, part } from '../../modelkit.js';
import { PI, biped, curls, face, hold, poser, skirt, stride, trunk, tube } from './common.js';

// [bowSh, bowEl, bowOut, drawSh, drawEl, drawOut, lean, twist, bowPitch, draw]
const POSES = {
  idle: [0.45, 0.5, 0.15, 0.2, 0.5, 0.15, 0, 0, 0.25, 0],
  chase: [0.7, 0.7, 0.1, -0.4, 0.9, 0.2, -0.2, 0, 0.5, 0],
  volley: [1.5, 0.08, 0, 1.25, 1.7, 0.25, 0, -0.6, 0, 1],
  rain: [2.25, 0.08, 0, 1.9, 1.7, 0.25, 0.25, -0.6, 0.75, 1],
  slam: [2.7, 0.2, 0.1, 2.7, 0.3, 0.1, 0.2, 0, 0.9, 0],
  nova: [0.1, 0.2, 1.35, 0.1, 0.2, 1.35, 0.15, 0, 0, 0],
  summon: [0.5, 0.5, 0.15, 2.7, 0.3, 0.25, 0.1, 0, 0.25, 0],
  blink: [0.3, 1.2, 0, 0.3, 1.2, 0, -0.3, 0, 0.6, 0],
  wind: [1.3, 0.3, 0, 1.0, 1.9, 0.3, -0.15, -0.6, -0.1, 1],
  rest: [0.2, 0.4, 0.1, 0.2, 0.4, 0.1, -0.3, 0, 0.6, 0],
};
POSES.spiral = POSES.cone = POSES.beam = POSES.charge = POSES.volley;
POSES.cast = POSES.summon;

const BOW = [[-5, -15, 0], [-1.5, -11, 0], [0.5, -5, 0], [0, 0, 0], [0.5, 5, 0], [-1.5, 11, 0], [-5, 15, 0]];

function archer(root, z, sun) {
  const fig = group(root, 0, 0, z);
  const skin = paint('skin', sun ? 0xe6b88e : 0xf0dccc), metal = sun ? paint('gold', 0xffffff) : paint('steel', 0xd4d8de);
  const cloth = sun ? paint('linen', 0xf6f3ea) : paint('cloth', 0x99a1ae), hair = sun ? paint('fur', 0xf0c44e) : paint('fur', 0xe6eaf0);
  const light = lit(sun ? 0xfff0a8 : 0xcfe4ff);
  const H = 54, h = biped(fig, { H, thick: 0.95, thigh: skin, shin: metal, arm: skin, fore: metal, hand: skin, foot: metal }), T = h.torso, R = h.R;
  const robe = skirt(T, cloth, H * 0.07, H * (sun ? 0.36 : 0.22), H * 0.185);
  trunk(T, sun ? skin : cloth, H * 0.38, H * 0.19);
  part(T, G.ring, metal, [0, H * 0.06, 0], [H * 0.125, H * 0.16, H * 0.2], [PI / 2, 0, 0]);
  part(T, G.plate, metal, [H * 0.14, H * 0.06, 0], H * 0.04, [0, 0, PI / 2]);
  let back;
  if (sun) {
    for (const s of [-1, 1]) part(T, G.sphere, skin, [H * 0.07, H * 0.275, s * H * 0.075], [H * 0.06, H * 0.055, H * 0.08]);
    part(T, G.torus, cloth, [0, H * 0.21, 0], [H * 0.14, H * 0.2, H * 0.6], [PI / 2 + 0.6, 0, 0]);
    part(T, G.torus, metal, [0, -H * 0.26, 0], H * 0.19, [PI / 2, 0, 0]);
    back = part(T, drape('c3apolloCloak', H * 0.34, H * 0.62, 0.14, 0.3), cloth, [-H * 0.12, H * 0.38, -H * 0.03]);
    part(T, G.plate, metal, [H * 0.05, H * 0.38, -H * 0.16], H * 0.045, [-0.5, 0, 0.6]);
  } else {
    part(T, G.cyl, metal, [0, H * 0.14, 0], [H * 0.125, H * 0.12, H * 0.16]);
    part(T, G.sphere, metal, [H * 0.06, H * 0.27, 0], [H * 0.09, H * 0.07, H * 0.17]);
    // snow leopard pelt over the shoulder, quiver on the back
    const pelt = paint('fur', 0xe4dfd4);
    part(T, G.torus, pelt, [0, H * 0.22, 0], [H * 0.15, H * 0.2, H * 0.75], [PI / 2 - 0.6, 0, 0]);
    back = part(T, drape('c3artPelt', H * 0.26, H * 0.4, 0.16, 0.2, 1.4), pelt, [-H * 0.13, H * 0.37, H * 0.03]);
    for (const [y, zz] of [[0.3, 0.06], [0.2, -0.03], [0.12, 0.08], [0.26, -0.08], [0.06, 0.0]]) part(T, G.sphere, lit(0x4a4038), [-H * 0.155 - (0.37 - y) * H * 0.08, H * y, H * zz], [0.5, 1.3, 1.5]);
    const quiver = group(T, -H * 0.15, H * 0.2, -H * 0.08);
    quiver.rotation.x = -0.5;
    part(quiver, G.cyl, paint('leather', 0x8a8fa0), [0, 0, 0], [2.6, H * 0.3, 2.6]);
    for (const k of [-1, 0, 1]) part(quiver, G.blade, paint('feather', 0xf4f6fa), [k * 1.2, H * 0.19, k * 0.6], [1.6, 3.4, 4]);
  }
  for (const l of h.legs) part(l.joint, G.sphere, metal, [H * 0.02, 0, 0], H * 0.06);
  const head = h.head;
  face(head, skin, R, sun ? 0x3a2a18 : 0x5a7ab0);
  part(head, G.box, skin, [R * 0.92, R * 0.68, 0], [R * 0.26, R * 0.36, R * 0.22]);
  if (sun) {
    curls(head, hair, [-R * 0.12, R * 0.95, 0], R * 0.95, 22, R * 0.36, -0.55);
    for (const [x, y, zz, r] of [[-1.1, 0.1, 0.5, 0.5], [-1.2, -0.5, -0.4, 0.48], [-1.1, -1.1, 0.3, 0.42], [-0.3, -0.1, 1.0, 0.36], [-0.3, -0.1, -1.0, 0.36]]) part(head, G.sphere, hair, [R * x, R * y, R * zz], R * r);
    part(head, G.torus, metal, [-R * 0.1, R * 1.4, 0], R * 1.0, [PI / 2, 0, -0.15]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.4;
      part(head, G.blade, paint('feather', 0x8fb65a), [Math.cos(a) * R - R * 0.1, R * 1.5, Math.sin(a) * R], [R * 0.45, R * 0.22, R * 0.6], [0, -a + 1.2, 0.5]);
    }
  } else {
    part(head, G.sphere, hair, [-R * 0.22, R * 0.98, 0], [R * 1.0, R * 1.02, R * 1.04]);
    part(head, G.sphere, hair, [-R * 0.95, R * 1.5, 0], R * 0.6);
    part(head, G.torus, metal, [-R * 0.6, R * 1.25, 0], R * 0.5, [0, PI / 2, 0.5]);
    part(head, tube('c3artDiadem', [[0, R * 0.7, -R * 0.7], [R * 0.2, 0, -R * 0.55], [R * 0.3, -R * 0.2, 0], [R * 0.2, 0, R * 0.55], [0, R * 0.7, R * 0.7]], [0.2, 1, 1.3, 1, 0.2], 6, 16), metal, [R * 0.75, R * 1.5, 0]);
    part(head, G.gem, light, [R * 1.02, R * 1.3, 0], R * 0.14);
  }
  // bow: grip at the hand, limbs up and down, string and a nocked arrow of light
  const bow = group(h.arms[0].end, 0, -H * 0.02, 0);
  part(bow, tube(sun ? 'c3bowSun' : 'c3bowMoon', BOW, [0.5, 1.2, 1.5, 1.8, 1.5, 1.2, 0.5], 8, 28), metal, [0, 0, 0], sun ? 1.15 : 1);
  part(bow, G.cyl, sun ? cloth : hair, [0, 0, 0], [2.2, 6, 2.2]);
  const bs = sun ? 1.15 : 1;
  const strings = [-1, 1].map(s => {
    const g = group(bow, -5 * bs, s * 15 * bs, 0);
    part(g, G.cyl, lit(0xf4f0e0), [0, -s * 7.5 * bs, 0], [0.3, 15 * bs, 0.3]);
    return g;
  });
  const arrow = group(bow, -5 * bs, 0, 0);
  part(arrow, G.cyl, light, [11, 0, 0], [0.7, 26, 0.7], [0, 0, PI / 2]);
  part(arrow, G.wedge, light, [25, 0, 0], [2.2, 6, 2.2], [0, 0, -PI / 2]);
  // halo: sun wheel or crescent moon, hanging behind the shoulders
  const halo = group(fig, -H * 0.3, H * 0.92, 0), wheel = group(halo);
  if (sun) {
    part(wheel, G.plate, light, [0, 0, 0], H * 0.27, [0, 0, PI / 2]);
    part(wheel, G.torus, metal, [0.6, 0, 0], H * 0.27, [0, PI / 2, 0]);
    part(wheel, G.torus, metal, [1, 0, 0], H * 0.15, [0, PI / 2, 0]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, r = H * (0.335 + (i % 2) * 0.03);
      part(wheel, G.wedge, i % 2 ? light : lit(0xffc24a), [0, Math.cos(a) * r, Math.sin(a) * r], [2, H * (i % 2 ? 0.2 : 0.13), 4.4], [a, 0, 0]);
    }
  } else {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const a = -2.3 + (i / 12) * 4.6; pts.push([0, Math.cos(a) * H * 0.3, Math.sin(a) * H * 0.3]); }
    part(wheel, tube('c3moon', pts, [0.2, 3, 5.4, 6.6, 5.4, 3, 0.2], 8, 36), light, [0, 0, 0], [0.4, 1, 1]);
    part(wheel, G.plate, ghost(0x2c3f8c, 0.3), [-0.6, 0, 0], H * 0.27, [0, 0, PI / 2]).castShadow = false;
    wheel.rotation.x = 0.5;
  }
  return { fig, h, H, bow, strings, arrow, halo, wheel, light, robe, back, head, sun, pose: poser(h, 10), mats: [skin, cloth, metal] };
}

function animate(f, e, rig, off, glow) {
  const t = e.anim + off, st = e.state, H = f.H, cur = f.pose(POSES[st] || POSES.idle, 0.25);
  const sw = stride(f.h, e, rig, 9, 0.65);
  // loose and re-draw in turn while shooting
  const cyc = (t * 1.3) % 1, pull = cur[9] * (st === 'beam' || st === 'wind' ? 1 : cyc < 0.75 ? cyc / 0.75 : 0);
  f.h.arms[1].joint.rotation.z = cur[4] * (cur[9] > 0.3 ? 0.35 + pull * 0.65 : 1);
  f.h.arms[0].root.rotation.z += sw * 0.1;
  hold(f.bow, cur, false, cur[8]);
  f.bow.rotation.y = -cur[7];
  const bs = f.sun ? 1.15 : 1, bend = Math.atan2(pull * 9, 15 * bs);
  f.strings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * bend; g.scale.y = 1 / Math.cos(bend); });
  f.arrow.visible = pull > 0.08;
  f.arrow.position.x = -5 * bs - pull * 9;
  f.h.torso.position.y = H * 0.46 + Math.sin(t * 2.1) * 0.6;
  f.fig.position.y = st === 'blink' ? H * 0.2 : st === 'slam' ? 5 : 0;
  f.fig.scale.set(1, st === 'blink' ? 0.35 : 1, st === 'blink' ? 0.5 : 1);
  f.robe.rotation.z = sw * 0.05 - rig.move * 0.06;
  f.back.rotation.z = -0.06 - rig.move * 0.35 + Math.sin(t * 3.1) * 0.06;
  f.head.rotation.y = cur[9] > 0.3 ? 0.5 : Math.sin(t * 0.8) * 0.25;
  // the halo carries the glow
  const hot = st === 'nova' || st === 'beam' || st === 'rain' || st === 'slam' ? 0.3 : 0, pulse = Math.sin(t * (2 + glow * 2));
  f.halo.scale.setScalar(Math.max(0.5, 0.75 + glow * 0.3 + hot + pulse * 0.04 * (1 + glow)));
  f.halo.position.y = H * 0.92 + Math.sin(t * 1.6) * 1.2;
  if (f.sun) { f.wheel.rotation.x = t * (0.4 + glow * 0.5); f.light.color.setRGB(1, 0.9 + glow * 0.05, 0.42 + Math.min(1, glow + hot) * 0.3 + pulse * 0.04); }
  else f.light.color.setRGB(0.6 + glow * 0.18, 0.72 + glow * 0.14, 0.86 + glow * 0.07);
}

export const MODELS = {
  // Gold sun archer (left) and silver moon archer (right), drawing out of phase.
  twins() {
    const root = newRoot(), pair = group(root);
    const apollo = archer(pair, -17, true), artemis = archer(pair, 17, false);
    return finish(root, [...apollo.mats, ...artemis.mats], (e, rig) => {
      const ph = Math.min(2, e.phase || 0), st = e.state;
      // as the fight goes on the sun swells and the moon thins, then both burn
      animate(apollo, e, rig, 0, 1 + ph * 0.6);
      animate(artemis, e, rig, 0.385, ph >= 2 ? 1.5 : 1 - ph * 0.35);
      pair.rotation.y = st === 'spiral' ? e.anim * 2.6 : 0;
      const lean = st === 'nova' || st === 'beam' ? 4 : 0;
      apollo.fig.position.z += (-17 + lean - apollo.fig.position.z) * 0.2;
      artemis.fig.position.z += (17 - lean - artemis.fig.position.z) * 0.2;
      apollo.fig.rotation.y = st === 'idle' ? 0.15 : 0;
      artemis.fig.rotation.y = st === 'idle' ? -0.15 : 0;
    });
  },
};
