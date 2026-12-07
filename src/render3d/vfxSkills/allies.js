// Comic effects of the Allies area (summons, curses and marks, auras, the hearth herm, the apple,
// the new heralds). Each entry draws one fx record of its kind (fx/effects.js addFx) with the
// shared kit from render3d/vfx.js: (kit, f, k, g) where k is the record's progress 0..1.
// Shape language: ink first (a wider dark stroke), then flat colour on top; light is an accent.
import { TAU, clamp, easeOut, lerp } from '../../core/util.js';
import { col, hash } from '../gfx.js';

const INK = [0.07, 0.06, 0.06];
const SUMMON = {
  spartoi: { dirt: '#7a5a3a', piece: '#e8dcc0', crown: 'cone' },   // a dirt fountain, bone warriors
  gegenes: { dirt: '#6b5a4a', piece: '#9a8a78', crown: 'blade' },  // rock heaves up
  phalanx: { dirt: '#3f5a5a', piece: '#c48a4a', crown: 'blade' },  // teal-grey shades, bronze shields
  houndCall: { dirt: '#8a7458', piece: '#5a4636', crown: null },   // a puff of dust
  shadeChorus: { dirt: '#2f6f68', piece: '#7fd8c8', crown: null },// teal ink
};
const SIGIL = { evilEye: '#3a6fd0', niobeCurse: '#8c8c88', persephoneWinter: '#a8d8ff' };
const TEAL = col('#3fc9b0');

/** Pop in, hold, fade: 0..1 opacity-like factor from progress. */
const life = (k, pop = 0.15, fade = 0.6) => (k < pop ? easeOut(k / pop) : k < fade ? 1 : 1 - (k - fade) / (1 - fade));

/** A flat inked stroke on the ground (or at height h). */
function stroke(kit, x0, y0, x1, y1, h, w, c) {
  kit.beams.add(x0, h - 0.4, y0, x1, h - 0.4, y1, w * 1.9, 1, INK[0], INK[1], INK[2]);
  kit.beams.add(x0, h, y0, x1, h, y1, w, 1.2, c.r, c.g, c.b);
}

/** A ring of strokes; `gaps` leaves every other segment out (a broken ring). */
function ring(kit, x, y, r, h, w, c, n = 40, gaps = false, rot = 0) {
  for (let i = 0; i < n; i++) {
    if (gaps && i % 2) continue;
    const a0 = rot + (i / n) * TAU, a1 = rot + ((i + 1) / n) * TAU;
    stroke(kit, x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r, h, w, c);
  }
}

/** Ink-burst spawn puff: dark puffs thrown outward, a crown of earth or shards, debris chips. */
function allySummon(kit, f, k) {
  const s = SUMMON[f.skill] || SUMMON.spartoi, dirt = col(s.dirt), piece = col(s.piece);
  const grow = easeOut(Math.min(1, k / 0.25)), fade = 1 - Math.max(0, (k - 0.4) / 0.6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + hash(f.seed + i) * 0.8, d = f.r * (0.2 + 0.7 * grow);
    const shade = 0.12 + hash(f.seed + i * 3) * 0.12;
    kit.puffs.add(f.x + Math.cos(a) * d, 10 + grow * 18, f.y + Math.sin(a) * d, f.seed + i, i, f.r * 0.32 * fade, shade, shade, shade);
  }
  if (s.crown && !f.fall) {
    const pieces = kit.crowns[s.crown];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + hash(f.seed + i * 5) * 0.5, len = f.r * (0.6 + hash(f.seed + i) * 0.6) * grow * fade;
      if (len < 1) continue;
      const bx = f.x + Math.cos(a) * f.r * 0.25, by = f.y + Math.sin(a) * f.r * 0.25, c = i % 3 ? dirt : piece;
      pieces.add(bx, 0, by, bx + Math.cos(a) * len * 0.5, len, by + Math.sin(a) * len * 0.5, f.r * 0.16, f.r * 0.16, c.r, c.g, c.b);
    }
  }
  if (k < 0.5) kit.debris.shard.add(f.x, 8 + k * 60, f.y, f.seed + k * 9, k * 7, 5 * (1 - k * 2), piece.r, piece.g, piece.b);
}

/** Curse sigils: a bold shape over the area for a beat (eye, stone tear, split pomegranate, chain). */
function allySigil(kit, f, k) {
  const a = life(k, 0.18, 0.55), c = col(SIGIL[f.skill] || '#9a7ad0'), r = f.r * (0.85 + 0.15 * easeOut(Math.min(1, k * 4)));
  if (a <= 0.02) return;
  const w = 7 * a, h = 6;
  if (f.skill === 'evilEye') {
    for (let i = 0; i < 24; i++) { // almond: two arcs
      const t0 = i / 24, t1 = (i + 1) / 24;
      for (const sgn of [1, -1]) {
        const p = t => [f.x + (t * 2 - 1) * r * 0.6, f.y + sgn * Math.sin(t * Math.PI) * r * 0.28];
        const [x0, y0] = p(t0), [x1, y1] = p(t1);
        stroke(kit, x0, y0, x1, y1, h, w, c);
      }
    }
    ring(kit, f.x, f.y, r * 0.16, h + 1, w * 1.2, col('#f2f0e6'), 16);
    kit.dots.add(f.x, h + 2, f.y, r * 0.1 * a, 0.05, 0.05, 0.08, a);
  } else if (f.skill === 'niobeCurse') {
    ring(kit, f.x, f.y, r * 0.75, h, w, c, 32, true, f.seed);
    const tip = [f.x, f.y - r * 0.45], bottom = r * 0.18;
    for (let i = 0; i <= 12; i++) { // teardrop: a circle drawn to a point
      const t = (i / 12) * Math.PI + Math.PI, t1 = ((i + 1) / 12) * Math.PI + Math.PI;
      stroke(kit, f.x + Math.cos(t) * bottom, f.y + bottom * 0.2 - Math.sin(t) * bottom, f.x + Math.cos(t1) * bottom, f.y + bottom * 0.2 - Math.sin(t1) * bottom, h + 1, w, c);
    }
    stroke(kit, f.x - bottom, f.y + bottom * 0.2, tip[0], tip[1], h + 1, w, c);
    stroke(kit, f.x + bottom, f.y + bottom * 0.2, tip[0], tip[1], h + 1, w, c);
  } else if (f.skill === 'persephoneWinter') {
    const split = easeOut(Math.min(1, k * 2.5)) * r * 0.18, red = col('#a3283a');
    for (const sgn of [-1, 1]) ring(kit, f.x + sgn * split, f.y, r * 0.3, h, w, red, 20, false, sgn > 0 ? 0 : Math.PI);
    for (let i = 0; i < 9; i++) { // frost seeds falling outward
      const ang = (i / 9) * TAU + f.seed, d = r * (0.25 + 0.6 * k);
      kit.debris.drop.add(f.x + Math.cos(ang) * d, 30 * (1 - k) + 4, f.y + Math.sin(ang) * d, ang, k * 5, 4 * a, c.r, c.g, c.b);
    }
  } else {
    ring(kit, f.x, f.y, r * 0.8, h, w, c, 28, true, f.seed);
  }
  ring(kit, f.x, f.y, r, h - 1, w * 0.55, c, 48);
}

/** The oath ring above a marked enemy; on its death the ring snaps and drops as chain links. */
function allyMark(kit, f, k, g) {
  if (f.snap) {
    for (let i = 0; i < 6; i++) {
      const a = f.seed + (i / 6) * TAU;
      kit.debris.ash.add(f.x + Math.cos(a) * 20 * (1 + k), 70 - k * 70, f.y + Math.sin(a) * 20 * (1 + k), a, k * 9, 5 * (1 - k), TEAL.r * 0.5, TEAL.g * 0.5, TEAL.b * 0.5);
    }
    return;
  }
  const e = f.e;
  if (!e || e.dead || !g.mark || g.mark.e !== e) return; // the mark moved on
  const h = e.r * 2.6 + 30, r = 16 + Math.sin(g.time * 3) * 1.5, rot = f.seed + g.time * 0.8;
  ring(kit, e.x, e.y, r, h, 3.2, TEAL, 14, true, rot);
  ring(kit, e.x, e.y, r * 0.55, h + 1, 2.4, col('#0f2a28'), 10, false, -rot);
}

/** Layered flat tongues of hearth flame along the cone. */
function allyFlame(kit, f, k) {
  const fade = 1 - k, reach = f.r * easeOut(Math.min(1, k * 3));
  const colors = ['#e0482a', '#ff8a3a', '#ffcf6b'].map(col);
  for (let i = 0; i < 5; i++) {
    const a = f.ang + (hash(f.seed + i) - 0.5) * f.arc * 1.6, len = reach * (0.55 + hash(f.seed + i * 2) * 0.45), c = colors[i % 3];
    const th = 18 * fade * (i % 3 === 2 ? 0.6 : 1);
    if (th < 0.5) continue;
    kit.crowns.blade.add(f.x, 28, f.y, f.x + Math.cos(a) * len, 22 + i * 2, f.y + Math.sin(a) * len, th, th, c.r, c.g, c.b);
  }
}

/** The apple's burst: a red-orange star, golden peel chips, a step-scaled ink ring. */
function allyApple(kit, f, k) {
  const c = col('#e0482a'), gold = col('#e8b93a'), a = 1 - k;
  if (k < 0.5) kit.star(f.x, 30, f.y, f.r * 0.6 * (1 - k) * (1 + f.step * 0.05), '#ff6a2a', 1, f.seed);
  ring(kit, f.x, f.y, f.r * lerp(0.3, 1, easeOut(k)), 4, 5 * a, c, 28);
  for (let i = 0; i < 6; i++) {
    const ang = f.seed + (i / 6) * TAU, d = f.r * 0.9 * easeOut(k);
    kit.debris.leaf.add(f.x + Math.cos(ang) * d, 20 + Math.sin(k * Math.PI) * 50, f.y + Math.sin(ang) * d, ang, k * 8, 6 * a, gold.r, gold.g, gold.b);
  }
}

/** Flat black ink smoke where the hero left and arrived (Cap of Darkness). */
function allyInk(kit, f, k) {
  const s = Math.sin(Math.min(1, k * 2.5) * Math.PI / 2) * (1 - k * k);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + hash(f.seed + i), d = f.r * 0.5 * (0.3 + k);
    kit.puffs.add(f.x + Math.cos(a) * d, 16 + k * 30, f.y + Math.sin(a) * d, f.seed + i, i, f.r * 0.45 * s, 0.06, 0.05, 0.07);
  }
}

/** A faint ink ring at an aura's radius around the hero; it settles and fades. */
function allyAura(kit, f, k, g) {
  const p = g.player, a = Math.sin(clamp(k, 0, 1) * Math.PI), c = col(f.color || '#c8b48a');
  if (a < 0.05) return;
  ring(kit, p.x, p.y, f.r * (0.97 + 0.03 * k), 2, 2.2 * a, c, 56, true, k * 0.4);
}

/** Herald of Boreas: the corpse cracks into flat ice chunks thrown outward. */
function allyShatter(kit, f, k) {
  const grow = easeOut(Math.min(1, k / 0.2)), fade = 1 - Math.max(0, (k - 0.45) / 0.55), ice = [col('#dff4ff'), col('#9fd8ff')];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + hash(f.seed + i), len = f.r * (0.35 + hash(f.seed + i * 4) * 0.35) * grow * fade;
    if (len < 1) continue;
    const c = ice[i % 2];
    kit.crowns.blade.add(f.x, 0, f.y, f.x + Math.cos(a) * len, len * 0.7, f.y + Math.sin(a) * len, 10 * fade, 10 * fade, c.r, c.g, c.b);
  }
  if (k < 0.3) kit.star(f.x, 26, f.y, 30 * (1 - k * 3), '#bfe8ff', 1, f.seed);
}

/** Herald of the Ferryman: an obol pops from the corpse, teal tendrils whip to the neighbours. */
function allyObol(kit, f, k) {
  const a = 1 - k, reach = easeOut(Math.min(1, k * 3));
  kit.dots.add(f.x, 30 + Math.sin(k * Math.PI) * 40, f.y, 9 * a, 0.9, 0.72, 0.3, a);
  for (let i = 0; i + 1 < f.pts.length; i += 2) {
    const x1 = lerp(f.x, f.pts[i], reach), y1 = lerp(f.y, f.pts[i + 1], reach);
    stroke(kit, f.x, f.y, x1, y1, 22, 4 * a, TEAL);
  }
}

export const ALLIES_VFX = { allySummon, allySigil, allyMark, allyFlame, allyApple, allyInk, allyAura, allyShatter, allyObol };
