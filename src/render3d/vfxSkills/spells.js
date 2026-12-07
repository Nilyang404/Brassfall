// Spell effects (Area "Spells"), drawn as comic shapes: flat-colour flame tongues with ink
// hulls, faceted ice, zig-zag bolts, chunky toon smoke, inked ground glyphs. Light is an accent:
// nothing here is additive; colour blocks, outlines and timing carry the read.
//   fx kinds (g.fx):   spStar spSmokeRing spShards spBolt spStreak spMark spLogs spMoth spPuff spChevrons
//   world (g.spellWorld): fireball needle kiss sigil wall mist zone(crossroads|altar|embers),
//                         afflicted monsters (teal drips, miasma puffs), spreading tendrils
// Every pool is capped; shapes are instanced.
import { TAU, clamp, easeOut, lerp } from '../../core/util.js';
import { hash } from '../gfx.js';
import { GEO, Inked, Strokes, dirYaw, flatMat, toonMat, xYaw } from './spellKit.js';

const P = {
  fire: { fill: '#ff8a1f', shade: '#c2361a', hot: '#ffe08a', ink: '#2a0d06' },
  cold: { fill: '#bfe6ff', shade: '#5a8fd6', hot: '#ffffff', ink: '#101a3d' },
  lightning: { fill: '#efe6ff', shade: '#8e63e8', hot: '#ffffff', ink: '#1d0f3a' },
  styx: { fill: '#3fbfa6', shade: '#155c55', hot: '#c9fff1', ink: '#061a1a' },
  miasma: { fill: '#8fc06a', shade: '#3d6b45', hot: '#d8f3a0', ink: '#0f1f12' },
};
/** fx record kinds this module draws (the game side adds them with addFx). */
export const SPELL_FX_KINDS = Object.freeze(['spStar', 'spSmokeRing', 'spShards', 'spBolt', 'spStreak', 'spMark', 'spLogs', 'spMoth', 'spPuff', 'spChevrons']);
const SMOKE = '#2b2622', SMOKE_INK = '#0b0908', STONE = '#8d8478', WOOD = '#6b4426';
const fade = (k, from = 0.6) => (k < from ? 1 : 1 - (k - from) / (1 - from));
const pop = k => easeOut(Math.min(1, k * 4));

export function createSpellVfx(scene, kit) {
  const balls = new Inked(scene, GEO.ball(), toonMat(), 900);
  const flames = new Inked(scene, GEO.tongue(), flatMat(), 700);
  const ice = new Inked(scene, GEO.crystal(), toonMat(), 500);
  const needles = new Inked(scene, GEO.needle(), toonMat(), 120);
  const blocks = new Inked(scene, GEO.block(), toonMat(), 160);
  const logs = new Inked(scene, GEO.log(), toonMat(), 60);
  const wings = new Inked(scene, GEO.wing(), flatMat(), 120);
  const strokes = new Strokes(scene, 2400);
  const pools = [balls, flames, ice, needles, blocks, logs, wings, strokes];

  /** One flat flame tongue with a hot core. */
  const tongue = (x, y, h, s, t, seed, pal = P.fire) => {
    const sway = Math.sin(t * 11 + seed * 7) * 0.22, tall = s * (1 + 0.25 * Math.sin(t * 13 + seed * 3));
    flames.add(x, h, y, seed * 3, sway, s, tall, s, pal.fill, pal.ink);
    flames.add(x, h + 0.5, y, seed * 3, sway, s * 0.5, tall * 0.55, s * 0.5, pal.hot, null);
  };
  /** A chunky smoke puff. */
  const puff = (x, h, y, s, hex = SMOKE) => balls.add(x, h, y, 0, 0, s, s * 0.85, s, hex, SMOKE_INK);
  /** A zig-zag bolt from the sky down to (x, y). */
  const bolt = (x, y, seed, w, pal) => {
    let px = x + (hash(seed) - 0.5) * 140, ph = 620, py = y + (hash(seed + 1) - 0.5) * 140;
    for (let i = 1; i <= 7; i++) {
      const t = i / 7, j = i === 7 ? 0 : 46;
      const nx = lerp(px, x, t) + (hash(seed + i * 3) - 0.5) * j, ny = lerp(py, y, t) + (hash(seed + i * 5) - 0.5) * j, nh = 620 * (1 - t);
      strokes.air(px, ph, py, nx, nh, ny, w, pal.fill, pal.ink);
      px = nx; ph = nh; py = ny;
    }
  };

  // ── timed effects ──
  const FX = {
    spStar(f, k) {
      const pal = P[f.el] || P.fire, a = fade(k, 0.45);
      kit.star(f.x, 34, f.y, f.r * 0.55 * (0.4 + 0.6 * pop(k)), pal.fill, a, f.seed);
      if (k < 0.5) kit.star(f.x, 36, f.y, f.r * 0.3 * pop(k), pal.hot, a, f.seed + 0.4);
    },
    spSmokeRing(f, k) {
      const r = lerp(f.r * 0.3, f.r * 1.05, easeOut(k)), s = f.r * 0.2 * (1 - k * 0.8);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + f.seed;
        puff(f.x + Math.cos(a) * r, 10 + k * 22 + hash(f.seed + i) * 8, f.y + Math.sin(a) * r, s * (0.8 + hash(i + f.seed) * 0.5));
      }
    },
    spShards(f, k) {
      const grow = easeOut(Math.min(1, k / 0.18)), shrink = 1 - Math.max(0, (k - 0.55) / 0.45);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + hash(f.seed + i) * 0.3, d = f.r * (0.35 + 0.6 * grow) * (0.7 + hash(f.seed + i * 2) * 0.3);
        const s = f.r * 0.09 * shrink * (0.8 + hash(f.seed + i * 3) * 0.6);
        ice.add(f.x + Math.cos(a) * d, 0, f.y + Math.sin(a) * d, dirYaw(a), 0.35 + hash(f.seed + i) * 0.4, s, s * (1 + grow), s, i % 3 ? P.cold.fill : P.cold.shade, P.cold.ink);
      }
    },
    spBolt(f, k) {
      if (k < 0.7) bolt(f.x, f.y, f.seed + Math.floor(k * 4), 9 * (1 - k * 0.6), P.lightning);
      if (k < 0.4) kit.star(f.x, 20, f.y, f.r * 0.6 * (1 - k), P.lightning.shade, 1, f.seed);
      kit.disc(f.x, f.y, f.r, P.lightning.shade, 1 - k, 0.5 * (1 - k));
    },
    spStreak(f, k) {
      const sx = f.x + 260, sh = 640, sy = f.y - 320, hx = lerp(sx, f.x, k), hh = lerp(sh, 20, k), hy = lerp(sy, f.y, k);
      const tx = lerp(sx, f.x, Math.max(0, k - 0.45)), th = lerp(sh, 20, Math.max(0, k - 0.45)), ty = lerp(sy, f.y, Math.max(0, k - 0.45));
      strokes.air(tx, th, ty, hx, hh, hy, 22, P.fire.fill, P.fire.ink);
      strokes.air(lerp(tx, hx, 0.4), lerp(th, hh, 0.4), lerp(ty, hy, 0.4), hx, hh, hy, 10, P.fire.hot, null);
      balls.add(hx, hh, hy, k * 9, k * 7, 20, 20, 20, P.fire.shade, P.fire.ink);
    },
    spMark(f, k) {
      strokes.circle(f.x, f.y, f.r, 6, P.fire.ink, null);
      strokes.circle(f.x, f.y, f.r * 0.97, 5, P.fire.fill, P.fire.ink, k, -Math.PI / 2, 36);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + f.seed, r0 = f.r * 0.62, r1 = f.r * 0.8;
        strokes.ground(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0, f.x + Math.cos(a + 0.2) * r1, f.y + Math.sin(a + 0.2) * r1, 5, i / 8 < k ? P.fire.fill : '#3a2a22', P.fire.ink);
      }
      kit.disc(f.x, f.y, f.r, P.fire.shade, k, 0.45);
    },
    spLogs(f, k) {
      const s = f.r * 0.5 * pop(k);
      for (let i = 0; i < 4; i++) logs.add(f.x, 6 + i * s * 0.5, f.y, (i % 2) * 1.57 + f.seed, 0, s, s, s, i % 2 ? WOOD : '#4f3019', '#1a0d05');
    },
    spMoth(f, k) {
      const h = 30 + k * 70, flap = Math.sin(k * 40) * 0.7, s = 12 * (1 - k * 0.5);
      for (const side of [-1, 1]) wings.add(f.x, h, f.y, side > 0 ? 0 : Math.PI, side * flap, s, s, s, k < 0.6 ? '#d9e8e2' : P.styx.shade, null);
      balls.add(f.x, h, f.y, 0, 0, 3, 3, 6, P.styx.ink, null);
    },
    spPuff(f, k) {
      const pal = P[f.el] || P.miasma, r = f.r * easeOut(Math.min(1, k * 2.5)), sink = Math.max(0, k - 0.6) * 40;
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU + f.seed, d = r * (0.45 + hash(f.seed + i) * 0.55), s = f.r * (0.16 + hash(i + f.seed * 2) * 0.1) * fade(k, 0.7);
        balls.add(f.x + Math.cos(a) * d, 14 + hash(i) * 20 - sink, f.y + Math.sin(a) * d, i, 0, s, s * 0.8, s, i % 2 ? pal.fill : pal.shade, pal.ink);
      }
    },
    spChevrons(f, k) {
      for (let i = 0; i < 4; i++) {
        const d = ((k + i / 4) % 1) * f.r, half = Math.max(8, Math.tan(f.arc) * d * 0.8), a = 1 - d / f.r;
        if (a <= 0.05) continue;
        const cx = f.x + Math.cos(f.ang) * d, cy = f.y + Math.sin(f.ang) * d, back = 14 + d * 0.1, h = 26;
        for (const side of [-1, 1]) {
          const px = cx - Math.cos(f.ang) * back + Math.cos(f.ang + side * Math.PI / 2) * half, py = cy - Math.sin(f.ang) * back + Math.sin(f.ang + side * Math.PI / 2) * half;
          strokes.air(px, h, py, cx, h, cy, 7 * a + 2, i % 2 ? P.cold.fill : P.cold.hot, P.cold.ink);
        }
      }
      for (let i = 0; i < 3; i++) { // cracked ice under the cone
        const a = f.ang + (hash(f.seed + i) - 0.5) * f.arc * 1.6, d0 = f.r * (0.2 + hash(i + f.seed) * 0.3), d1 = d0 + f.r * 0.3;
        strokes.ground(f.x + Math.cos(a) * d0, f.y + Math.sin(a) * d0, f.x + Math.cos(a + 0.1) * d1, f.y + Math.sin(a + 0.1) * d1, 3, P.cold.fill, P.cold.ink);
      }
    },
  };

  // ── things living in the spell world ──
  const red = ent => { if (ent.phleg) strokes.air(ent.x - ent.vx * 0.05, 22, ent.y - ent.vy * 0.05, ent.x, 22, ent.y, 6, P.fire.shade, null); };

  const WORLD = {
    fireball(e, time) {
      balls.add(e.x, 30, e.y, time * 6, time * 4, 14, 14, 14, P.fire.fill, P.fire.ink);
      balls.add(e.x + Math.cos(e.ang) * 4, 34, e.y + Math.sin(e.ang) * 4, 0, 0, 7, 7, 7, P.fire.hot, null);
      for (let i = 1; i <= 3; i++) { // three ember blobs trailing
        const d = i * 13 + Math.sin(time * 20 + i) * 2, s = 9 - i * 2;
        balls.add(e.x - Math.cos(e.ang) * d, 30 + i * 2, e.y - Math.sin(e.ang) * d, time * 5 + i, 0, s, s, s, i === 1 ? P.fire.fill : P.fire.shade, P.fire.ink);
      }
    },
    needle(e, time) {
      needles.add(e.x, 26, e.y, xYaw(e.ang), 0, 9, 9, 9, P.cold.fill, P.cold.ink);
      needles.add(e.x - Math.cos(e.ang) * 3, 28, e.y - Math.sin(e.ang) * 3, xYaw(e.ang), 0, 6, 4, 4, P.cold.hot, null);
      for (let i = 1; i <= 3; i++) {
        const d = 20 + i * 12, wob = Math.sin(time * 9 + i * 2) * 5;
        kit.dots.add(e.x - Math.cos(e.ang) * d - Math.sin(e.ang) * wob, 26, e.y - Math.sin(e.ang) * d + Math.cos(e.ang) * wob, 8 - i * 1.5, 0.75, 0.9, 1, 0.9);
      }
      red(e);
    },
    kiss(e, time) {
      balls.add(e.x, 26, e.y, time * 3, 0, 9, 7, 9, P.styx.shade, P.styx.ink);
      balls.add(e.x - Math.cos(e.ang) * 12, 24, e.y - Math.sin(e.ang) * 12, 0, 0, 5, 4, 5, P.styx.ink, null);
      const flap = Math.sin(time * 24) * 0.6;
      for (const side of [-1, 1]) wings.add(e.x, 32, e.y, xYaw(e.ang) + (side > 0 ? Math.PI / 2 : -Math.PI / 2), side * flap, 11, 11, 11, '#d9e8e2', null);
      red(e);
    },
    sigil(e, time) {
      const k = clamp(e.t / e.fuse, 0, 1), pal = P.lightning;
      strokes.circle(e.x, e.y, e.r, 5, e.primed ? pal.shade : '#4a3d66', pal.ink);
      for (let i = 0; i < 3; i++) { // the omen glyph: a zig-zag across the circle
        const a0 = e.seed + i * 2.1, x0 = e.x + Math.cos(a0) * e.r * 0.7, y0 = e.y + Math.sin(a0) * e.r * 0.7;
        strokes.ground(x0, y0, e.x + (hash(e.seed + i) - 0.5) * e.r * 0.4, e.y + (hash(e.seed + i * 2) - 0.5) * e.r * 0.4, 5, e.primed ? pal.fill : pal.shade, pal.ink);
      }
      kit.disc(e.x, e.y, e.r, pal.shade, k, e.primed ? 0.55 : 0.3);
      const s = 14 + 18 * easeOut(k); // the storm cloud gathering above
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + time * 0.8;
        puff(e.x + Math.cos(a) * s * 0.9, 190 + Math.sin(time * 3 + i) * 4, e.y + Math.sin(a) * s * 0.6, s * 0.8, i % 2 ? '#5b5470' : '#3d3650');
      }
    },
    wall(e, time) {
      const len = Math.hypot(e.bx - e.ax, e.by - e.ay), n = Math.max(4, Math.round(len / 24)), k = clamp(e.t / 0.2, 0, 1);
      const out = clamp((e.life - e.t) / 0.4, 0, 1);
      strokes.ground(e.ax, e.ay, e.bx, e.by, 12, '#140806', null, 1.4); // the crack
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = lerp(e.ax, e.bx, t), y = lerp(e.ay, e.by, t), s = (10 + hash(e.seed + i) * 7) * k * out;
        tongue(x, y, 0, s, time, e.seed + i);
        if (i % 3 === 0 && s > 4) puff(x, s * 2.1 + 6 + ((time * 30 + i * 7) % 20), y, s * 0.4);
      }
    },
    mist(e, time) {
      const fadeIn = clamp(e.t / 0.3, 0, 1);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + time * 0.9 + e.seed, d = e.r * 0.55, s = e.r * 0.32 * fadeIn * (0.85 + hash(e.seed + i) * 0.3);
        const x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d;
        balls.add(x, 10, y, a, 0, s * 1.05, s * 0.55, s * 1.05, '#33508f', P.cold.ink); // navy underside
        balls.add(x, 22 + Math.sin(time * 2 + i) * 4, y, a, 0, s, s * 0.75, s, i % 2 ? P.cold.fill : '#dff2ff', null);
      }
      for (let i = 0; i < 5; i++) {
        const a = time * 1.7 + i * 1.26, d = e.r * (0.3 + 0.5 * hash(i + e.seed));
        ice.add(e.x + Math.cos(a) * d, 30 + ((time * 25 + i * 13) % 30), e.y + Math.sin(a) * d, a, time * 3 + i, 3, 3, 3, P.cold.hot, P.cold.ink);
      }
    },
    zone(e, time) { (ZONES[e.style] || ZONES.embers)(e, time); },
  };

  const ZONES = {
    crossroads(e, time) {
      const out = clamp((e.life - e.t) / 0.4, 0, 1), r = e.r * clamp(e.t / 0.25, 0, 1);
      kit.disc(e.x, e.y, e.r, P.styx.shade, 0, 0.35 * out);
      for (let i = 0; i < 3; i++) {
        const a = e.seed + (i / 3) * TAU, ex = e.x + Math.cos(a) * r, ey = e.y + Math.sin(a) * r;
        strokes.ground(e.x, e.y, ex, ey, 16, '#0d0d10', P.styx.shade);
        tongue(ex, ey, 0, 9 * out, time, e.seed + i, P.styx);
        if (((time * 2 + i) % 1) < 0.5) puff(lerp(e.x, ex, 0.6), 14 + ((time * 40 + i * 9) % 30), lerp(e.y, ey, 0.6), 5 * out, '#1c2423');
      }
    },
    altar(e, time) {
      const up = easeOut(clamp(e.t / 0.2, 0, 1)), out = clamp((e.life - e.t) / 0.4, 0, 1);
      kit.disc(e.x, e.y, e.r, P.fire.shade, 0, 0.4 * out);
      blocks.add(e.x, 12 * up, e.y, e.seed, 0, 34, 24 * up, 26, STONE, '#1f1a16');
      for (let i = 0; i < 3; i++) tongue(e.x + (i - 1) * 9, e.y, 24 * up, 9 * out, time, e.seed + i);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + e.seed;
        tongue(e.x + Math.cos(a) * e.r * 0.85, e.y + Math.sin(a) * e.r * 0.85, 0, (6 + hash(i + e.seed) * 4) * out * up, time, e.seed + i * 3);
      }
      for (let i = 0; i < 3; i++) { // heat shimmer: wavy ink lines over the altar
        const x = e.x + (i - 1) * 12, base = 50 + ((time * 40 + i * 15) % 40);
        for (let j = 0; j < 3; j++) strokes.air(x + Math.sin(time * 6 + j + i) * 4, base + j * 8, e.y, x + Math.sin(time * 6 + j + 1 + i) * 4, base + j * 8 + 8, e.y, 1.6, '#3a2418', null);
      }
    },
    embers(e, time) {
      const out = clamp((e.life - e.t) / 0.5, 0, 1);
      kit.disc(e.x, e.y, e.r, '#1a0f0a', 0, 0.6 * out);
      for (let i = 0; i < 10; i++) {
        const a = hash(e.seed + i) * TAU, d = Math.sqrt(hash(e.seed + i * 4)) * e.r * 0.85;
        tongue(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 0, (5 + hash(i) * 5) * out, time, e.seed + i);
      }
    },
  };

  /** Monsters carrying spell damage over time, and monsters frozen solid. */
  function drawAfflicted(w, g, time) {
    for (const e of w.afflicted) {
      if (e.dead || !e.spellDots) continue;
      const d = e.spellDots;
      if (d.thanatosKiss) for (let i = 0; i < 2; i++) { // flat teal drops
        const k = (time * 1.6 + i * 0.5 + hash(e.x) ) % 1;
        balls.add(e.x + (i ? 6 : -6), (e.r * 2.2) * (1 - k), e.y, 0, 0, 2.6, 3.6, 2.6, P.styx.fill, P.styx.ink);
      }
      if (d.miasma) puff(e.x, e.r * 2.6 + Math.sin(time * 3 + e.x) * 3, e.y, 7, P.miasma.shade);
    }
    for (const s of w.spreads || []) { // tendrils jumping from a dead host
      const k = (g.time - s.at) / 0.45;
      if (k < 0 || k > 1) continue;
      for (let i = 1; i <= 5; i++) {
        const t = (i / 5) * Math.min(1, k * 2);
        puff(lerp(s.x0, s.x1, t), 16 + Math.sin(t * Math.PI) * 24, lerp(s.y0, s.y1, t), 6 * (1 - k * 0.6), P.miasma.shade);
      }
    }
  }

  function drawFrozen(g) {
    for (const e of g.enemies) {
      if (e.dead || !(e.freeze > 0)) continue;
      const s = e.r * 1.5;
      blocks.add(e.x, s * 0.9, e.y, hash(e.x) * TAU, 0, s * 1.4, s * 1.9, s * 1.4, '#cfeaff', P.cold.ink);
    }
  }

  return {
    fx: FX,
    begin() { for (const p of pools) p.begin(); },
    draw(g) {
      const w = g.spellWorld, time = g.time || 0;
      if (w && w.level === g.level) {
        for (const ent of w.list) if (!ent.done && WORLD[ent.kind]) WORLD[ent.kind](ent, time);
        drawAfflicted(w, g, time);
      }
      drawFrozen(g);
    },
    end() { for (const p of pools) p.end(); },
  };
}
