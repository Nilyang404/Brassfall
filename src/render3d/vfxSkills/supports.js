// Comic tells of the Supports area. Supports have little body of their own, so these are short,
// readable accents (fx records from game/skills/triggers.js, placed.js and supportEvents.js):
//   supInkFlash  a trigger fired on a crit (or kill): ink impact star with radiating speed lines
//   supJagged    cast-when-hurt fired: a brief jagged outline snapping around the hero
//   supArm       a mine or trap armed: a small inked tick ring that clicks shut
//   supChain     a chained mine went off: a quick ink fuse line from the mine before it
//   supSurge     Surge of Nous: two thin rings squeezing in on the hero
//   supShade     a Restless Shade: a teal ink wisp with a dark tail and two eye dots
// Each draws with the shared kit from render3d/vfx.js: (kit, f, k, g), k = progress 0..1.
// Ink first (a wider dark stroke), flat colour on top; light is only the impact star's core.
import { TAU, easeOut } from '../../core/util.js';
import { col, hash } from '../gfx.js';

const INK = [0.07, 0.06, 0.06];

/** Opacity-like factor: quick pop in, hold, fade over the tail. */
const life = (k, pop = 0.12, fade = 0.55) => (k < pop ? easeOut(k / pop) : k < fade ? 1 : 1 - (k - fade) / (1 - fade));

/** An inked stroke between two points at height h (dark under-stroke, colour on top). */
function stroke(kit, x0, y0, x1, y1, h, w, c) {
  kit.beams.add(x0, h - 0.4, y0, x1, h - 0.4, y1, w * 1.9, 1, INK[0], INK[1], INK[2]);
  kit.beams.add(x0, h, y0, x1, h, y1, w, 1.2, c.r, c.g, c.b);
}

/** Crit trigger: an impact star and eight speed lines that shoot outward and thin away. */
function supInkFlash(kit, f, k) {
  const c = col(f.color), a = life(k), grow = easeOut(Math.min(1, k / 0.3));
  if (k < 0.45) kit.star(f.x, 34, f.y, f.r * (0.5 + 0.5 * grow) * (1 - k), f.color, a, (f.seed || 0) % TAU);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * TAU + hash((f.seed || 0) + i) * 0.4;
    const r0 = f.r * (0.45 + grow * 0.6), r1 = r0 + f.r * (0.35 + hash(i + (f.seed || 0) * 3) * 0.4) * (1 - k);
    const w = 3.2 * (1 - k);
    if (w < 0.3) continue;
    stroke(kit, f.x + Math.cos(ang) * r0, f.y + Math.sin(ang) * r0, f.x + Math.cos(ang) * r1, f.y + Math.sin(ang) * r1, 30, w, c);
  }
}

/** Hurt trigger: a zig-zag outline around the hero that snaps out and breaks up. */
function supJagged(kit, f, k) {
  const c = col(f.color), a = life(k, 0.08, 0.4), n = 14, r = f.r * (0.85 + easeOut(Math.min(1, k / 0.2)) * 0.35);
  if (a <= 0.02) return;
  for (let i = 0; i < n; i++) {
    if (k > 0.5 && i % 2) continue; // breaks into pieces as it fades
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU;
    const out0 = i % 2 ? 1.22 : 0.92, out1 = i % 2 ? 0.92 : 1.22;
    stroke(kit, f.x + Math.cos(a0) * r * out0, f.y + Math.sin(a0) * r * out0, f.x + Math.cos(a1) * r * out1, f.y + Math.sin(a1) * r * out1, 26, 3.4 * a, c);
  }
}

/** Mine or trap armed: four ticks close in on a small ring, then it settles. */
function supArm(kit, f, k) {
  const c = col(f.color), a = life(k, 0.1, 0.5), close = easeOut(Math.min(1, k / 0.35)), n = 16;
  const r = f.r * (1.6 - 0.6 * close);
  for (let i = 0; i < n; i += 2) {
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU;
    stroke(kit, f.x + Math.cos(a0) * r, f.y + Math.sin(a0) * r, f.x + Math.cos(a1) * r, f.y + Math.sin(a1) * r, 4, 2.4 * a, c);
  }
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * TAU + Math.PI / 4, r0 = r + 4, r1 = r + 4 + 9 * (1 - close);
    stroke(kit, f.x + Math.cos(ang) * r0, f.y + Math.sin(ang) * r0, f.x + Math.cos(ang) * r1, f.y + Math.sin(ang) * r1, 4, 2.6 * a, c);
  }
}

/** Mine chain: a fuse line burning from the last mine to this one. */
function supChain(kit, f, k) {
  const c = col(f.color), w = 3 * (1 - k);
  if (w < 0.3) return;
  const t = easeOut(Math.min(1, k / 0.4)), mx = f.x0 + (f.x - f.x0) * t, my = f.y0 + (f.y - f.y0) * t;
  stroke(kit, f.x0, f.y0, mx, my, 8, w, c);
}

/** Surge of Nous: two rings tightening on the hero. */
function supSurge(kit, f, k) {
  const c = col(f.color), a = life(k, 0.1, 0.5), n = 24;
  for (const [scale, h] of [[1, 16], [0.7, 30]]) {
    const r = f.r * scale * (1.4 - easeOut(k) * 0.9);
    for (let i = 0; i < n; i += 2) {
      const a0 = (i / n) * TAU + k * 2, a1 = ((i + 1) / n) * TAU + k * 2;
      stroke(kit, f.x + Math.cos(a0) * r, f.y + Math.sin(a0) * r, f.x + Math.cos(a1) * r, f.y + Math.sin(a1) * r, h, 2 * a, c);
    }
  }
}

/** Restless Shade: a bobbing teal wisp, an ink tail and two pale eye dots. */
function supShade(kit, f, k, g) {
  const c = col(f.color), t = (g && g.time) || f.t, fade = Math.min(1, f.t / 0.3, (f.dur - f.t) / 0.4);
  if (fade <= 0) return;
  const bob = Math.sin(t * 5 + (f.seed || 0)) * 4, h = 34 + bob, r = f.r * fade;
  kit.puffs.add(f.x, h, f.y, t * 2, t, r * 0.9, INK[0] + 0.05, INK[1] + 0.12, INK[2] + 0.12);
  kit.puffs.add(f.x, h + 2, f.y, t * 2, t, r * 0.7, c.r, c.g, c.b);
  for (let i = 1; i <= 3; i++) {
    const sway = Math.sin(t * 6 - i) * 5;
    kit.puffs.add(f.x + sway, h - i * 9, f.y + i * 3, t, t, r * (0.55 - i * 0.12), c.r * 0.6, c.g * 0.6, c.b * 0.6);
  }
  kit.dots.add(f.x - 4, h + 6, f.y - r * 0.6, 4 * fade, 0.92, 1, 0.95, fade);
  kit.dots.add(f.x + 4, h + 6, f.y - r * 0.6, 4 * fade, 0.92, 1, 0.95, fade);
}

export const SUPPORTS_VFX = Object.freeze({ supInkFlash, supJagged, supArm, supChain, supSurge, supShade });
