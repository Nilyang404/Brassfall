// Hydra of Lerna: a fixed coiled body in the pool, six lesser necks and the crowned undying head.
import { G, TAU, chain, finish, glass, group, lit, newRoot, paint, part, sweep } from '../../modelkit.js';
import { HALF, PI, ease, mirror } from './common.js';

// yaw, lift, segment length, base radius, phase, extra horns
const NECKS = [[0.55, 1.42, 19, 8.6, 0, 1], [-0.55, 1.5, 20, 9, 1.9, 0], [1.25, 1.36, 18, 8.2, 3.1, 0], [-1.25, 1.4, 19, 8.4, 4.4, 1], [2, 1.46, 17, 7.6, 5.2, 0], [-2, 1.38, 18, 7.8, 0.8, 1]];
const SIDE_CURL = [0, -0.05, -0.2, -0.4, -0.5, -0.35];
const MID_CURL = [0, 0, -0.05, -0.15, -0.3, -0.5, -0.5];
const ring = (r, wave, lobes, y0) => Array.from({ length: 17 }, (_, i) => {
  const a = (i / 16) * TAU;
  return [Math.cos(a) * r, y0 + Math.sin(a * lobes + 1) * wave, Math.sin(a) * r];
});
const GOLD_HORN = [[0, 0, 0], [-3, 6, 3], [-2, 13, 7], [4, 18, 9]];
const SPIT = { volley: 1, spiral: 1, rain: 1, nova: 1, beam: 1, cast: 1 };

function buildHead(tip, s, m, horns, undying) {
  const g = group(tip);
  g.scale.setScalar(s);
  part(g, G.box, m.scales, [5, 1, 0], [12, 8, 10]);
  part(g, G.box, m.scales, [14, 0.2, 0], [10, 5.4, 7.6]);
  part(g, G.wedge, m.bone, [-1, 6.5, 0], [1.6, 7, 1.6], [0, 0, 0.9]);
  for (const side of [-1, 1]) {
    part(g, G.wedge, m.bone, [6.5, 5.8, side * 3.6], [1.5, 4.4, 1.5], [0, 0, 0.7]);
    if (horns) part(g, G.wedge, m.bone, [0, 4.6, side * 4.6], [1.7, 8, 1.7], [side * 0.5, 0, 1.1]);
    part(g, G.blade, m.scales, [0.5, -0.5, side * 5.6], [4.6, 3.4, 4], [0, side * 0.5, 0.2]);
    part(g, G.sphere, undying ? m.fire : m.eye, [9.4, 3, side * 4.5], 1.35);
    part(g, G.wedge, m.tooth, [17, -3.6, side * 2.6], [0.95, 3.8, 0.95], [PI, 0, 0]);
  }
  const jaw = group(g, 1, -2.7, 0);
  part(jaw, G.box, m.belly, [8.5, -1.2, 0], [17, 2.7, 8.2]);
  part(jaw, G.slab, m.mouth, [9, 0.3, 0], [14, 0.5, 6.2]);
  for (const side of [-1, 1]) part(jaw, G.wedge, m.tooth, [15, 1.5, side * 2.5], [0.85, 2.8, 0.85]);
  const throat = undying ? part(g, G.sphere, m.fire, [3, -1.6, 0], 3.6) : null;
  return { g, jaw, throat };
}

function buildNeck(parent, at, n, len, r0, r1, m, spineEvery) {
  const c = chain(parent, at, n, len, r0, r1, m.scales);
  c.joints.forEach((j, i) => {
    const r = r0 + (r1 - r0) * (i / (n - 1));
    part(j, G.sphere, m.belly, [len / 2, -r * 0.3, 0], [len * 0.85, r * 0.84, r * 0.8]);
    if (i % spineEvery === 0) part(j, G.wedge, m.bone, [len * 0.5, r + 2, 0], [r * 0.24, r * 0.75, r * 0.24], [0, 0, 0.3]);
  });
  return c;
}

export const HYDRA = {
  hydra() {
    const root = newRoot(), fixed = group(root), heads = group(root);
    const m = {
      scales: paint('scales', 0x3f9a8c), belly: paint('scales', 0xd2cea0), bone: paint('bone', 0xe2dcc2), tooth: paint('bone', 0xfaf4e2),
      eye: lit(0xf4d23a), fire: lit(0xff9a3a), mouth: lit(0x8a1a2c),
    };
    const gold = paint('gold', 0xffffff), char = paint('obsidian', 0xb0a0a0);
    const water = part(fixed, G.disc, glass(0x123a30, 0.55), [0, 1.4, 0], 84);
    water.castShadow = false;
    const ripples = [56, 80].map(r => {
      const w = part(fixed, G.torus, glass(0x7fc8a8, 0.35), [0, 1.8, 0], [r, r, 5], [HALF, 0, 0]);
      w.castShadow = false;
      return w;
    });
    part(fixed, G.dome, m.scales, [0, 0, 0], [38, 26, 38]);
    part(fixed, sweep('hydraCoilA', ring(47, 4, 2, 7.5), [7.5], 10, 48), m.scales, [0, 0, 0], [1, 0.7, 1]);
    part(fixed, sweep('hydraCoilB', ring(31, 5, 3, 13), [10.5], 10, 48), m.scales, [0, 0, 0], 1, [0, 1, 0]);
    for (let i = 0; i < 7; i++) {
      const a = PI * 0.55 + i * 0.3;
      part(fixed, G.wedge, m.bone, [Math.cos(a) * 30, 20 + Math.sin(i * 1.3) * 2, Math.sin(a) * 30], [2.6, 9, 2.6], [0.3 * Math.sin(a), 0, -0.3 * Math.cos(a)]);
    }
    part(fixed, G.taper, m.scales, [-26, 22, 22], [8, 20, 8], [0.25, 0, 0.3]); // severed, seared stump
    part(fixed, G.cyl, char, [-29, 32, 24.4], [5.8, 2.4, 5.8], [0.25, 0, 0.3]);
    const necks = NECKS.map(([yaw, lift, len, r0, ph, horns]) => {
      const c = buildNeck(heads, [Math.cos(yaw) * 24, 12, -Math.sin(yaw) * 24], 6, len, r0, r0 * 0.62, m, 2);
      return { c, yaw, lift, ph, head: buildHead(c.tip, r0 / 9 * 0.95, m, horns, false) };
    });
    const mid = buildNeck(heads, [-4, 20, 0], 7, 20, 12.5, 8.2, m, 2);
    const king = buildHead(mid.tip, 1.5, m, 1, true);
    for (let i = 0; i < 5; i++) {
      const a = -1 + i * 0.5;
      part(king.g, G.wedge, gold, [1.5 + Math.cos(a) * 2, 6 + Math.cos(a) * 1.5, Math.sin(a) * 6], [1.5, 8, 1.5], [Math.sin(a) * 0.7, 0, 0.35]);
    }
    for (const side of [-1, 1]) {
      part(king.g, sweep(`hydraHorn${side}`, side > 0 ? GOLD_HORN : mirror(GOLD_HORN), [2.7, 2.3, 1.5, 0.2], 8, 16), gold, [-2, 4, side * 4]);
      part(king.g, G.torus, gold, [-2.6, 5.6, side * 4.6], 2.9, [HALF, 0, 0]);
    }
    let spit = 0, lunge = 0, coil = 0, breath = 0, roar = 0, droop = 0, sink = 0;
    return finish(root, [m.scales, m.belly], (e, rig) => {
      const t = e.anim, s = e.state, ph = e.phase || 0, rage = 1 + ph * 0.4;
      spit = ease(spit, SPIT[s] === 1); lunge = ease(lunge, s === 'charge' || s === 'slam', 0.3); coil = ease(coil, s === 'wind');
      breath = ease(breath, s === 'cone'); roar = ease(roar, s === 'summon' || s === 'blink'); droop = ease(droop, s === 'rest');
      sink = ease(sink, ph >= 2, 0.05);
      fixed.rotation.y = e.ang; // the coiled bulk never turns
      const r0 = 56 + ((t * 9) % 26), r1 = 56 + ((t * 9 + 13) % 26);
      ripples[0].scale.set(r0, r0, 5); ripples[1].scale.set(r1, r1, 5);
      for (let k = 0; k < necks.length; k++) {
        const n = necks[k], w = t * 1.3 * rage + n.ph, lk = lunge * (k % 2 ? 0.45 : 1), j = n.c.joints;
        j[0].scale.setScalar(1 - sink * 0.72); // last phase: lesser heads withdraw
        j[0].rotation.y = n.yaw + Math.sin(w * 0.7) * 0.12 + breath * Math.sign(n.yaw) * 0.25;
        j[0].rotation.z = n.lift + Math.sin(w) * 0.07 + spit * 0.12 + coil * 0.22 - lk * 0.75 - droop * 0.4 - sink * 0.9 + roar * 0.08;
        const curl = 1 - spit * 0.45 - lk * 0.6 + coil * 0.4 + droop * 0.35 - roar * 0.6;
        for (let i = 1; i < 6; i++) {
          j[i].rotation.z = SIDE_CURL[i] * curl + Math.sin(w + i * 0.7) * 0.06 * rage;
          j[i].rotation.y = Math.sin(w * 0.8 + i * 0.9) * 0.09 * rage;
        }
        n.head.g.rotation.z = spit * 0.25 + roar * 0.4 - coil * 0.2;
        n.head.jaw.rotation.z = -(0.16 + Math.max(0, Math.sin(w * 1.7)) * 0.16 + spit * 0.6 + lk * 0.6 + roar * 0.7 + ph * 0.07);
      }
      const w = t * 1.1 * rage, mj = mid.joints;
      mj[0].rotation.y = Math.sin(w * 0.6) * 0.1;
      mj[0].rotation.z = 1.55 + Math.sin(w) * 0.05 - breath * 0.4 - lunge * 0.3 + coil * 0.12 - droop * 0.3;
      const curl = 1 + breath * 0.25 - spit * 0.3 - roar * 0.7 + droop * 0.4;
      for (let i = 1; i < 7; i++) {
        mj[i].rotation.z = MID_CURL[i] * curl + Math.sin(w + i * 0.6) * 0.045 * rage;
        mj[i].rotation.y = Math.sin(w * 0.7 + i) * 0.07 * rage;
      }
      king.g.rotation.z = roar * 0.5 + spit * 0.15;
      king.jaw.rotation.z = -(0.2 + Math.max(0, Math.sin(w * 1.5)) * 0.14 + breath * 0.75 + spit * 0.5 + roar * 0.7 + lunge * 0.5 + ph * 0.08);
      king.throat.scale.setScalar(3.6 + breath * 3 + ph * 0.7 + Math.sin(t * 6) * 0.4);
    });
  },
};
