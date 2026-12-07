// Comic effects of the Ranged area: arrows with ink trails, the rain of Artemis, plague stakes,
// thunder arcs, fuses and their burst, the weaving herald's bolt, the bronze feathers, the venom
// jar and the bear-trap. Each entry draws one fx record (fx/effects.js addFx) with the shared kit
// from render3d/vfx.js: (kit, f, k, g), k = progress 0..1.
// `rangedLayer` (registered in SKILL_VFX_LAYERS) draws the ranged shafts in flight and the zones
// of game/skills/executors/projectileZones.js (g.rangedZones) every frame.
// Shape language: a dark ink stroke under flat colour; light only as a small accent.
import { TAU, clamp, easeOut, lerp } from '../../core/util.js';
import { col, hash } from '../gfx.js';

const INK = { r: 0.07, g: 0.06, b: 0.06 };
const C = {
  bronze: col('#c8893e'), bone: col('#efe6d2'), gold: col('#e8c46a'), white: col('#fff6d8'),
  ember: col('#ff7a2a'), red: col('#c8321e'), storm: col('#b9a2ff'), wood: col('#6b4a2e'),
  stake: col('#232025'), teal: col('#3fc9b0'), miasma: col('#7fb89a'), venom: col('#3f8f4a'),
  bile: col('#1d2b1f'), clay: col('#9a5a36'), smoke: col('#2a2624'),
};
const MAX_FUSE_SHAFTS = 8;

/** Fade in fast, hold, fade out. */
const life = (k, pop = 0.12, fade = 0.65) => (k < pop ? easeOut(k / pop) : k < fade ? 1 : 1 - (k - fade) / (1 - fade));

/** An inked 3D stroke: a wider dark beam, then the colour on top. */
function stroke(kit, x0, h0, y0, x1, h1, y1, w, c) {
  if (w <= 0.05) return;
  kit.beams.add(x0, h0 - 0.5, y0, x1, h1 - 0.5, y1, w * 1.8, w * 1.8, INK.r, INK.g, INK.b);
  kit.beams.add(x0, h0, y0, x1, h1, y1, w, w, c.r, c.g, c.b);
}

/** An arrow at (x, h, y) pointing along (ux, uz, uy): shaft, bronze head, two fletches. */
function arrowAt(kit, x, h, y, ux, uz, uy, len, c = C.bone) {
  const tx = x - ux * len, th = h - uz * len, ty = y - uy * len;
  stroke(kit, tx, th, ty, x, h, y, 2.2, c);
  stroke(kit, x - ux * 8, h - uz * 8, y - uy * 8, x + ux * 4, h + uz * 4, y + uy * 4, 5, C.bronze);
  const px = -uy * 5, py = ux * 5;
  kit.beams.add(tx, th, ty, tx + ux * 9 + px, th + uz * 9 + 3, ty + uy * 9 + py, 1.6, 1.6, 0.85, 0.2, 0.15);
  kit.beams.add(tx, th, ty, tx + ux * 9 - px, th + uz * 9 + 3, ty + uy * 9 - py, 1.6, 1.6, 0.85, 0.2, 0.15);
}

// ── shafts in flight (drawn over the default shaft from render3d/actors.js) ──

const dirOf = pr => { const sp = Math.hypot(pr.vx, pr.vy) || 1; return [pr.vx / sp, pr.vy / sp]; };

function zigzagTrail(kit, pr, c, len, segs, amp, h) {
  const [ux, uy] = dirOf(pr), nx = -uy, ny = ux;
  let px = pr.x, py = pr.y;
  for (let i = 1; i <= segs; i++) {
    const d = (i / segs) * len, j = (i % 2 ? 1 : -1) * amp * (i === segs ? 0.3 : 1);
    const qx = pr.x - ux * d + nx * j, qy = pr.y - uy * d + ny * j;
    stroke(kit, px, h, py, qx, h, qy, 2.2 * (1 - i / (segs + 1)) + 0.6, c);
    px = qx; py = qy;
  }
}

const SHAFTS = {
  splitShot(kit, pr) { // feather flecks behind a thin bronze streak
    const [ux, uy] = dirOf(pr);
    kit.beams.add(pr.x - ux * 30, 31, pr.y - uy * 30, pr.x - ux * 22, 35, pr.y - uy * 22 + ux * 3, 1.4, 1.4, 0.85, 0.2, 0.15);
  },
  piercingArrow(kit, pr, t) { // long white-gold streak, star-shaped head
    const [ux, uy] = dirOf(pr);
    stroke(kit, pr.x - ux * 110, 30, pr.y - uy * 110, pr.x - ux * 8, 30, pr.y - uy * 8, 2.6, C.gold);
    kit.beams.add(pr.x - ux * 70, 31.5, pr.y - uy * 70, pr.x - ux * 8, 31.5, pr.y - uy * 8, 1.1, 1.1, 1, 1, 0.95);
    kit.star(pr.x, 30, pr.y, 10, '#c8893e', 1, t * 14);
  },
  thunderArrow(kit, pr) { kit.dots.add(pr.x, 30, pr.y, 7, C.storm.r, C.storm.g, C.storm.b, 0.8); zigzagTrail(kit, pr, C.storm, 70, 5, 7, 30); },
  fuseArrow(kit, pr, t) {
    const [ux, uy] = dirOf(pr);
    kit.dots.add(pr.x + ux * 4, 30, pr.y + uy * 4, 6 + Math.sin(t * 40) * 1.5, 1, 0.55, 0.2, 0.9);
    for (let i = 1; i <= 2; i++) {
      const s = 4 + i * 2.5;
      kit.puffs.add(pr.x - ux * 22 * i, 32 + i * 3, pr.y - uy * 22 * i, t * 3 + i, i, s, C.smoke.r, C.smoke.g, C.smoke.b);
    }
  },
  kerykeionBolt(kit, pr, t) { // two serpent ribbons wound about the path
    const [ux, uy] = dirOf(pr), nx = -uy, ny = ux, n = 7;
    for (const side of [1, -1]) {
      const c = side > 0 ? C.white : C.gold;
      for (let i = 0; i < n; i++) {
        const d0 = i * 9, d1 = (i + 1) * 9, ph = t * 22;
        const o0 = Math.sin(ph - i * 0.9) * 7 * side, o1 = Math.sin(ph - (i + 1) * 0.9) * 7 * side;
        stroke(kit, pr.x - ux * d0 + nx * o0, 30, pr.y - uy * d0 + ny * o0, pr.x - ux * d1 + nx * o1, 30, pr.y - uy * d1 + ny * o1, 2.4 * (1 - i / n) + 0.5, c);
      }
    }
    kit.dots.add(pr.x, 30, pr.y, 8, 1, 0.95, 0.75, 0.9);
  },
  oxybeles(kit, pr) { // a thick dark bolt with a white speed streak
    const [ux, uy] = dirOf(pr);
    stroke(kit, pr.x - ux * 34, 30, pr.y - uy * 34, pr.x + ux * 6, 30, pr.y + uy * 6, 5.5, C.wood);
    kit.beams.add(pr.x - ux * 90, 33, pr.y - uy * 90, pr.x - ux * 36, 33, pr.y - uy * 36, 1.2, 1.2, 1, 1, 1);
  },
};

// ── zones ──

function drawStake(kit, z, t) {
  const a = Math.min(1, (z.tMax - z.t) / 0.15) * Math.min(1, z.t / 0.4);
  kit.disc(z.x, z.y, z.r, '#3fc9b0', 0, 0.35 * a);
  stroke(kit, z.x, 0, z.y, z.x + 4, 46 * a, z.y - 3, 4.5, C.stake);
  for (let i = 0; i < 2; i++) { // ribbons flapping from the top
    const w = Math.sin(t * 9 + i * 2 + z.seed) * 8;
    stroke(kit, z.x + 4, 42 * a, z.y - 3, z.x + 16 + w, 36 * a, z.y + 8 * (i ? 1 : -1), 2, C.teal);
  }
  for (let i = 0; i < 3; i++) { // flat cartoon miasma clouds
    const ang = z.seed + i * 2.1 + t * 0.5, d = z.r * (0.35 + 0.3 * hash(z.seed + i));
    const s = z.r * (0.22 + 0.05 * Math.sin(t * 3 + i)) * a;
    kit.puffs.add(z.x + Math.cos(ang) * d, 8, z.y + Math.sin(ang) * d, ang, t, s, C.miasma.r * 0.7, C.miasma.g * 0.8, C.miasma.b * 0.7);
  }
}

function drawFuse(kit, z, t) {
  const n = Math.min(MAX_FUSE_SHAFTS, z.n), base = z.target ? 30 : 4;
  for (let i = 0; i < n; i++) {
    const a = z.seed + i * 2.4, tilt = 0.5 + hash(z.seed + i) * 0.5;
    const ux = Math.cos(a) * Math.sin(tilt), uy = Math.sin(a) * Math.sin(tilt), uz = Math.cos(tilt);
    const tipX = z.x + ux * 26, tipH = base + uz * 26, tipY = z.y + uy * 26;
    stroke(kit, z.x, base, z.y, tipX, tipH, tipY, 2, C.bone);
    kit.dots.add(tipX, tipH + 2, tipY, 4 + Math.sin(t * 30 + i) * 1.2, 1, 0.5, 0.15, 0.9);
  }
  if (z.R) kit.disc(z.x, z.y, z.R, '#ff7a2a', 1 - clamp(z.t / z.tMax, 0, 1), 0.75);
}

function drawFeathers(kit, z, t) {
  const fade = Math.min(1, z.t / 0.4);
  for (let i = 0; i < z.n; i++) {
    const a = z.rot + (i / z.n) * TAU, x = z.x + Math.cos(a) * z.r, y = z.y + Math.sin(a) * z.r;
    const tx = -Math.sin(a), ty = Math.cos(a), len = 30 * fade;
    const h = 28 + Math.sin(t * 6 + i) * 3;
    kit.crowns.blade.add(x - tx * len * 0.5, h, y - ty * len * 0.5, x + tx * len * 0.5, h, y + ty * len * 0.5, 11 * fade, 11 * fade, C.bronze.r, C.bronze.g, C.bronze.b);
    kit.beams.add(x - tx * len * 0.45, h + 1, y - ty * len * 0.45, x + tx * len * 0.3, h + 1, y + ty * len * 0.3, 1.2, 1.2, INK.r, INK.g, INK.b);
    // flat motion arc trailing the feather
    const b0 = a - 0.35, b1 = a - 0.12, r = z.r * 1.04;
    kit.beams.add(z.x + Math.cos(b0) * r, h, z.y + Math.sin(b0) * r, z.x + Math.cos(b1) * r, h, z.y + Math.sin(b1) * r, 2.2, 1, 1, 1, 0.95);
  }
}

function drawPool(kit, z, t) {
  const a = Math.min(1, (z.tMax - z.t) / 0.2) * Math.min(1, z.t / 0.5);
  kit.disc(z.x, z.y, z.r, '#3f8f4a', 0.55, 0.8 * a);
  for (let i = 0; i < 4; i++) { // bubbles swell and pop
    const ph = (t * 0.9 + hash(z.seed + i)) % 1, ang = z.seed + i * 1.7, d = z.r * 0.55 * hash(z.seed + i * 3);
    const s = 7 * Math.sin(ph * Math.PI) * a;
    if (s > 0.5) kit.puffs.add(z.x + Math.cos(ang) * d, 3, z.y + Math.sin(ang) * d, 0, 0, s, C.venom.r * 1.2, C.venom.g * 1.2, C.venom.b);
  }
}

const ZONES = { stake: drawStake, fuse: drawFuse, feathers: drawFeathers, pool: drawPool };

function drawLayer(kit, g) {
  const t = g.time || 0;
  for (const pr of g.proj) {
    const draw = pr.kind === 'shaft' && Object.hasOwn(SHAFTS, pr.skill) ? SHAFTS[pr.skill] : null;
    if (draw) draw(kit, pr, t);
  }
  const zones = g.rangedZones && g.rangedZones.level === g.level ? g.rangedZones.list : null;
  if (zones) for (const z of zones) if (ZONES[z.kind]) ZONES[z.kind](kit, z, t);
}

// ── one-shot records ──

/** The rain's telegraph: a gold warning disc filling as the arrows come down. */
function volleyMark(kit, f, k) { kit.disc(f.x, f.y, f.r, '#e8c46a', easeOut(k), 1 - Math.max(0, (k - 0.85) / 0.15)); }

/** A falling arrow: a 2-frame smear from the sky, then it stands in the ground and sinks away. */
function volleyArrow(kit, f, k) {
  const drop = f.drop / f.dur, tilt = (hash(f.seed) - 0.5) * 0.5;
  if (k < drop) {
    const h = 320 * (1 - k / drop);
    stroke(kit, f.x + tilt * 40, h + 110, f.y, f.x, h, f.y, 2.6, C.gold);
    return;
  }
  const s = 1 - Math.max(0, (k - 0.75) / 0.25);
  arrowAt(kit, f.x, 4, f.y, -tilt * 0.4, -1, 0.15, 34 * s);
  if (k < drop + 0.25) {
    const a = 1 - (k - drop) / 0.25;
    kit.puffs.add(f.x, 5, f.y, f.seed, k, 9 * a, 0.62, 0.55, 0.45);
    if (k < drop + 0.08) kit.star(f.x, 10, f.y, 14, '#efe6d2', 1, f.seed);
  }
}

/** An arrow along a parabola from (x0, y0) to (x, y); `up` arrows only climb. */
function arrowArc(kit, f, k) {
  const h0 = 30, at = s => [lerp(f.x0, f.x, s), h0 + Math.sin(s * Math.PI * (f.up ? 0.5 : 1)) * f.h, lerp(f.y0, f.y, s)];
  const [x, h, y] = at(k), [x2, h2, y2] = at(Math.min(1, k + 0.04));
  const dx = x2 - x, dh = h2 - h, dy = y2 - y, d = Math.hypot(dx, dh, dy) || 1;
  arrowAt(kit, x, h, y, dx / d, dh / d, dy / d, 30, f.color ? col(f.color) : C.bone);
}

/** Thunder arc: three segments of ink lightning for a few frames. */
function inkArc(kit, f, k) {
  const w = 3.2 * (1 - k), nx = -(f.y - f.y0), ny = f.x - f.x0, d = Math.hypot(nx, ny) || 1;
  let px = f.x0, py = f.y0;
  for (let i = 1; i <= 3; i++) {
    const s = i / 3, j = i === 3 ? 0 : (hash(f.seed + i) - 0.5) * 50;
    const qx = lerp(f.x0, f.x, s) + (nx / d) * j, qy = lerp(f.y0, f.y, s) + (ny / d) * j;
    stroke(kit, px, 30, py, qx, 30, qy, w, C.storm);
    kit.beams.add(px, 31, py, qx, 31, qy, w * 0.35, w * 0.35, 1, 1, 1);
    px = qx; py = qy;
  }
}

/** The fuse pile goes up: impact star, a crown of orange-red flame tongues, black smoke rings. */
function fuseBurst(kit, f, k) {
  const grow = easeOut(Math.min(1, k / 0.15)), fade = 1 - Math.max(0, (k - 0.4) / 0.6), n = 8 + Math.min(6, f.n);
  if (k < 0.18) kit.star(f.x, 24, f.y, f.r * 0.55 * (1 - k * 2), '#ffd36a', 1, f.seed);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(f.seed + i) * 0.4, len = f.r * (0.55 + hash(f.seed + i * 3) * 0.45) * grow * fade;
    if (len < 1) continue;
    const c = i % 3 === 0 ? C.gold : i % 2 ? C.ember : C.red;
    kit.crowns.cone.add(f.x, 0, f.y, f.x + Math.cos(a) * len, len * 0.6, f.y + Math.sin(a) * len, f.r * 0.14 * fade, f.r * 0.14 * fade, c.r, c.g, c.b);
  }
  const rr = f.r * (0.4 + 0.7 * easeOut(k)), puffs = 10;
  for (let i = 0; i < puffs; i++) {
    const a = (i / puffs) * TAU + f.seed;
    kit.puffs.add(f.x + Math.cos(a) * rr, 14 + k * 20, f.y + Math.sin(a) * rr, a, k, f.r * 0.13 * fade, C.smoke.r, C.smoke.g, C.smoke.b);
  }
}

/** The herald's bolt bursts: a small white starburst with short rays. */
function zigBurst(kit, f, k) {
  const a = 1 - k;
  kit.star(f.x, 28, f.y, f.r * 0.7 * (0.5 + 0.5 * easeOut(Math.min(1, k * 4))), '#fff0c0', a, f.seed);
  for (let i = 0; i < 6; i++) {
    const ang = f.seed + (i / 6) * TAU, r0 = f.r * 0.4, r1 = f.r * (0.6 + 0.5 * k);
    stroke(kit, f.x + Math.cos(ang) * r0, 28, f.y + Math.sin(ang) * r0, f.x + Math.cos(ang) * r1, 28, f.y + Math.sin(ang) * r1, 2.2 * a, C.gold);
  }
}

/** A tumbling clay jar on its arc, and where it will land. */
function venomJar(kit, f, k) {
  const x = lerp(f.x0, f.x, k), y = lerp(f.y0, f.y, k), h = 26 + Math.sin(k * Math.PI) * f.h * 2;
  kit.puffs.add(x, h, y, f.seed + k * 14, k * 9, 10, C.clay.r, C.clay.g, C.clay.b);
  kit.puffs.add(x, h + 9, y, k * 14, 0, 4.5, C.bile.r, C.bile.g, C.bile.b);
  kit.disc(f.x, f.y, f.r, '#3f8f4a', k, 0.8);
}

/** The jar shatters: flat green-black splash tongues thrown out along the floor. */
function venomSplash(kit, f, k) {
  const grow = easeOut(Math.min(1, k / 0.2)), fade = 1 - Math.max(0, (k - 0.35) / 0.65);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + hash(f.seed + i) * 0.6, len = f.r * (0.5 + 0.5 * hash(f.seed + i * 2)) * grow;
    const c = i % 2 ? C.venom : C.bile;
    kit.crowns.blade.add(f.x, 2, f.y, f.x + Math.cos(a) * len, 4 + 10 * (1 - grow), f.y + Math.sin(a) * len, 12 * fade, 12 * fade, c.r, c.g, c.b);
  }
  if (k < 0.15) kit.star(f.x, 18, f.y, 26, '#7fd06a', 1, f.seed);
}

/** The bear-trap: two rows of bronze teeth snap shut in three frames, hold, then fade. */
function snareSnap(kit, f, k) {
  const shut = k < 0.12 ? easeOut(k / 0.12) : 1, a = life(k, 0.01, 0.6), r = 26;
  for (const side of [1, -1]) {
    const lean = (1 - shut) * 1.2 * side; // open jaws lie flat, then swing up together
    for (let i = 0; i < 5; i++) {
      const off = (i - 2) * 9, bx = f.x + off, by = f.y + side * r * (1 - shut * 0.7);
      const tipH = 22 * Math.cos(lean) * a, tipY = by - side * 10 * shut + Math.sin(lean) * 22;
      kit.crowns.cone.add(bx, 0, by, bx, Math.max(2, tipH), tipY, 6 * a, 6 * a, C.bronze.r, C.bronze.g, C.bronze.b);
    }
    stroke(kit, f.x - 26, 2, f.y + side * r * (1 - shut * 0.7), f.x + 26, 2, f.y + side * r * (1 - shut * 0.7), 3 * a, C.bronze);
  }
  if (k > 0.1 && k < 0.22) kit.star(f.x, 20, f.y, 22, '#efe6d2', 1, f.seed);
}

/** Per-frame layer for render3d/vfx.js: make(scene, kit) → { begin, draw(g), end }. */
export function rangedLayer(scene, kit) {
  return { begin() {}, draw(g) { if (g && g.proj) drawLayer(kit, g); }, end() {} };
}

export const RANGED_VFX = { volleyMark, volleyArrow, arrowArc, inkArc, fuseBurst, zigBurst, venomJar, venomSplash, snareSnap };
