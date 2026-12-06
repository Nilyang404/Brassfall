// Khaos: not a creature. A tall rift ringed by black and white shards and loose parts of the
// world; from phase 1 the shards try to assemble a giant around it. Never moves.
import { G, fan, finish, group, lathe, lit, newRoot, paint, part } from '../../modelkit.js';
import { FACE_CAMERA, PI, clamp, cos, mix, rng, sin } from './shared.js';

const RIFT_Y = 128, RIFT_H = 104, RIFT_W = 34;
const KRATER = [[0.01, 0], [7, 0.5], [5, 3], [9, 9], [13, 20], [12, 27], [15, 31], [14, 32], [10, 28]];
// the giant, as shard homes in the rift's plane: [y, z, size, limb] (limb 0 body, 1 / 2 arms)
const GIANT = [
  [230, 0, 26, 0], [220, -17, 18, 0], [220, 17, 18, 0],
  [204, -30, 26, 0], [204, 30, 26, 0], [200, -62, 28, 0], [200, 62, 28, 0], [196, -90, 26, 0], [196, 90, 26, 0],
  [168, -52, 26, 0], [168, 52, 26, 0], [136, -55, 24, 0], [136, 55, 24, 0], [104, -52, 24, 0], [104, 52, 24, 0],
  [72, -50, 24, 0], [72, 50, 24, 0], [40, -55, 26, 0], [40, 55, 26, 0], [13, -62, 26, 0], [13, 62, 26, 0],
  [-20, 0, 25, 1], [-50, 4, 22, 1], [-80, 0, 22, 1], [-108, -4, 20, 1], [-134, 0, 25, 1], [-156, 8, 15, 1],
  [-20, 0, 25, 2], [-50, -4, 22, 2], [-80, 0, 22, 2], [-108, 4, 20, 2], [-134, 0, 25, 2], [-156, -8, 15, 2],
];

export function khaos() {
  const root = newRoot(), fixed = group(root);
  const black = paint('marble', 0x1a1a20), white = paint('marble', 0xf2efe6), marble = paint('marble', 0xd8d4cc), ochre = paint('marble', 0xc86434);
  const goldM = paint('gold', 0xffffff), inkM = lit(0x0a0a0c);
  const pearl = [lit(0xf2efe6), lit(0xd8e8ff), lit(0xffdcec), lit(0xdcffe8)];
  const rnd = rng(1207);
  const shardGeo = [G.slab, G.blade, G.wedge, G.slab, G.hex];
  /** A flat pottery fragment; every third white one carries a painted black bar. */
  const shard = (parent, at, size, i) => {
    const g = group(parent, at[0], at[1], at[2]), geo = shardGeo[i % shardGeo.length], dark = i % 2 === 0;
    const sx = size * (0.6 + rnd() * 0.5), sy = size * (0.7 + rnd() * 0.6);
    part(g, geo, dark ? black : white, [0, 0, 0], geo === G.blade ? [sx, sy, size * 1.2] : geo === G.wedge ? [sx, sy * 1.3, size * 0.16] : [sx, sy, size * 0.18]);
    if (!dark && i % 3 === 1 && geo === G.slab) part(g, G.box, inkM, [0, 0, size * 0.1], [sx * 0.6, sy * 0.16, 0.5]).castShadow = false;
    g.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    return g;
  };

  // broken floor under the tear
  for (let i = 0; i < 8; i++) {
    const a = i * 0.8 + 0.2, r = 50 + rnd() * 70;
    part(fixed, G.slab, i % 3 ? marble : black, [cos(a) * r, 1.2, sin(a) * r], [26 + rnd() * 22, 2.4, 20 + rnd() * 20], [0, rnd() * 3, 0]);
  }

  // the rift: a dark lens with no-colour churning inside
  const rift = group(fixed, 0, RIFT_Y, 0);
  part(rift, G.sphere, inkM, [0, 0, 0], [4, RIFT_H + 5, RIFT_W + 5]).castShadow = false;
  const cores = pearl.map((m, i) => {
    const c = part(rift, G.sphere, m, [1.5 + i * 1.2, (i - 1.5) * 12, (i % 2 ? 1 : -1) * i * 2], [4, RIFT_H * (0.94 - i * 0.2), RIFT_W * (0.8 - i * 0.14)]);
    c.castShadow = false;
    return c;
  });
  // jagged edge of fragments that keep rearranging
  const edge = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * PI * 2 + rnd() * 0.1, out = 1.02 + rnd() * 0.14;
    const y = cos(a) * RIFT_H * out, z = sin(a) * (RIFT_W + 6) * (out + Math.abs(sin(a)) * 0.25);
    edge.push({ g: shard(rift, [(rnd() - 0.5) * 12, y, z], 8 + rnd() * 11 + Math.abs(sin(a)) * 4, i), y, z, ph: rnd() * 6, sp: 0.3 + rnd() * 0.6 });
  }

  // two rings of shards turning slowly, opposite ways
  const rings = [0, 1].map(n => {
    const g = group(fixed, 0, 0, 0);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * PI * 2 + n * 0.3, r = (n ? 172 : 128) + rnd() * 22;
      shard(g, [cos(a) * r, 26 + rnd() * (n ? 120 : 170), sin(a) * r], 10 + rnd() * 10, i + n);
    }
    return g;
  });

  // parts of a world not yet put together
  const props = [];
  const prop = (x, y, z, sp) => { const g = group(fixed, x, y, z); props.push({ g, y, sp, ph: props.length * 1.7 }); return g; };
  const column = prop(-30, 150, -150, 0.12);
  part(column, G.cyl, marble, [0, 0, 0], [11, 56, 11]);
  for (let i = 0; i < 6; i++) part(column, G.cyl, white, [cos(i * 1.05) * 10.4, 0, sin(i * 1.05) * 10.4], [1.7, 54, 1.7]);
  part(column, G.slab, marble, [0, 31, 0], [30, 6, 30]);
  part(column, G.flare, marble, [0, 26, 0], [14, 5, 14]);
  part(column, G.spike, marble, [3, -31, 2], [9, 9, 9], [PI, 0.4, 0]);
  const wingP = prop(40, 96, -178, -0.2);
  const lone = fan(wingP, [0, 0, 0], goldM, 8, 62, 15, -1.3, 0.5);
  lone.root.rotation.set(0.5, 0.4, 0.5);
  part(wingP, G.sphere, goldM, [4, 2, 0], [12, 7, 6], [0.5, 0.4, 0.5]);
  const stair = prop(-10, 168, 150, 0.1);
  for (let i = 0; i < 6; i++) part(stair, G.slab, marble, [0, i * 7 - 18, -i * 11 + 26], [30, 7, 12 + (5 - i) * 0]);
  part(stair, G.slab, marble, [0, -2, -2], [28, 5, 70], [0.57, 0, 0]);
  const face = prop(60, 44, 150, -0.15);
  part(face, G.sphere, marble, [0, 0, 0], [20, 25, 19]);
  part(face, G.wedge, marble, [19, -1, 0], [4.4, 13, 5], [0, 0, -0.35]);
  part(face, G.box, marble, [15, 8, 0], [8, 3.6, 28]);
  part(face, G.dome, white, [-3, 4, 0], [21.5, 23, 20.5], [0, 0, 0.5]);
  part(face, G.cyl, marble, [-2, -26, 0], [10, 12, 10]);
  const pot = prop(70, 60, -120, 0.25);
  part(pot, lathe('khKrater', KRATER), ochre, [0, -16, 0], 1.25);
  part(pot, G.cyl, black, [0, 9, 0], [16.6, 7, 16.6]);
  pot.rotation.z = 0.5;

  // the attempt at a body: shards that fly out of the rift and hold a giant's outline
  const body = group(fixed, 10, 0, 0);
  const armL = group(body, 0, 196, -114), armR = group(body, 0, 196, 114);
  const giant = GIANT.map(([y, z, size, lim], i) => {
    const parent = lim === 1 ? armL : lim === 2 ? armR : body;
    const g = shard(parent, [0, y, z], size, i % 7 === 3 ? 1 : i * 2); // mostly black: it has to read as a silhouette
    g.rotation.set(rnd() * 0.5 - 0.25, PI / 2 + rnd() * 0.5 - 0.25, rnd() * 3);
    const hx = lim ? 0 : -10, hy = lim ? RIFT_Y - 196 : RIFT_Y, hz = lim === 1 ? 114 : lim === 2 ? -114 : 0;
    return { g, x: (rnd() - 0.5) * 10, y, z, hx, hy, hz, rz: g.rotation.z, ph: rnd() * 6 };
  });
  // the hollow chest holds a very small empty throne
  const throne = group(fixed, 12, 150, 0);
  part(throne, G.box, goldM, [0, 0, 0], [9, 5, 11]);
  part(throne, G.slab, goldM, [-4, 9, 0], [2.4, 18, 11]);
  for (const side of [-1, 1]) part(throne, G.box, goldM, [0, 4.5, side * 5.6], [8, 4, 2]);

  let form = 0, last = 0; // form: 0 = only the rift, 1 = the giant holds together
  return finish(root, [black, white, marble], (e) => {
    const t = e.anim, s = e.state, ph = e.phase || 0, fury = clamp(ph / 3, 0, 1);
    const k = clamp((e.st || 0) / 0.5, 0, 1);
    const slam = s === 'slam' || s === 'charge', call = s === 'cast' || s === 'summon' || s === 'rain' || s === 'nova' || s === 'wind';
    const aimed = s === 'volley' || s === 'cone' || s === 'beam' || s === 'spiral', stun = s === 'rest';
    fixed.rotation.y = e.ang + FACE_CAMERA;
    const tw = sin(e.ang + FACE_CAMERA);
    // the inside has no colour: pearl layers sliding over one another
    const open = 1 + (aimed || call ? 0.18 : 0) + sin(t * 0.7) * 0.03 - (stun ? 0.25 : 0);
    rift.scale.set(1, 1 + sin(t * 0.5) * 0.015, open);
    for (let i = 0; i < cores.length; i++) {
      const c = cores[i];
      c.position.y = sin(t * (0.35 + i * 0.13) + i * 2) * (10 + i * 7);
      c.position.z = cos(t * (0.3 + i * 0.1) + i) * (3 + i * 2.5);
      c.scale.z = RIFT_W * (0.8 - i * 0.14) * (1 + sin(t * (0.9 + i * 0.2) + i) * 0.12);
      c.material.color.setHSL((t * 0.03 + i * 0.27) % 1, 0.55, 0.86 + sin(t * 1.3 + i) * 0.05);
    }
    for (let i = 0; i < edge.length; i++) {
      const d = edge[i], j = sin(t * d.sp + d.ph), snap = Math.floor(t * d.sp * 0.5 + d.ph) * 2.4; // re-sorts in little clicks
      d.g.position.y = d.y + j * 5;
      d.g.position.z = d.z * (1 + (j + 1) * 0.06 + (aimed || call ? 0.12 : 0));
      d.g.rotation.x = snap; d.g.rotation.z = d.ph + snap * 0.5 + t * 0.1;
    }
    rings[0].rotation.y = t * (0.12 + fury * 0.2);
    rings[1].rotation.y = -t * (0.08 + fury * 0.15);
    rings[0].position.y = sin(t * 0.4) * 6; rings[1].position.y = cos(t * 0.33) * 8;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      p.g.position.y = p.y + sin(t * 0.5 + p.ph) * 9;
      p.g.rotation.y = t * p.sp + p.ph;
      p.g.rotation.x = sin(t * 0.3 + p.ph) * 0.2;
    }
    // the giant gathers at phase 1 and never quite stays whole
    form += ((ph >= 1 ? 1 : 0) - form) * clamp((t - last) * 1.6, 0, 1);
    last = t;
    const loose = stun ? 0.45 : 0.08 + fury * 0.06;
    for (let i = 0; i < giant.length; i++) {
      const d = giant[i], slip = Math.max(0, sin(t * 0.9 + d.ph * 3) - 0.8) * 5, f = clamp(form * (1 - slip * 0.6) - loose * Math.max(0, sin(t * 0.6 + d.ph)), 0, 1);
      d.g.position.set(mix(d.hx, d.x, f) + sin(t * 1.7 + d.ph) * 2.5, mix(d.hy, d.y, f) + sin(t * 1.3 + d.ph) * 3, mix(d.hz, d.z, f));
      d.g.scale.setScalar(Math.max(0.001, f));
      d.g.rotation.z = d.rz + sin(t * 0.8 + d.ph) * 0.2 + (1 - f) * 4;
    }
    body.rotation.y = -tw * 0.25 * form;
    const reach = slam ? mix(-0.2, 1.5, k) : call ? 1.25 + sin(t * 2.4) * 0.06 : aimed ? 0.6 : 0.1 + sin(t * 0.7) * 0.05;
    armL.rotation.x = reach * (slam && tw < -0.15 ? 0.3 : 1); // lifts sideways, away from the rift
    armR.rotation.x = -reach * (slam && tw > 0.15 ? 0.3 : 1);
    armL.rotation.z = armR.rotation.z = slam ? mix(-0.9, 0.3, k) : aimed ? -0.7 : -0.15;
    throne.scale.setScalar(Math.max(0.001, form));
    throne.position.y = 150 + sin(t * 0.8) * 2;
  });
}
