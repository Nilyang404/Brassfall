// Timed visual effects and the composite "explode" used by every skill and herald.
import { TAU, clamp, lerp, rand } from '../core/util.js';
import { SKINS, resolveSkinId } from '../data/skins.js';
import { burst, emit } from './particles.js';
import { sfx } from '../core/audio.js';
import { solid } from '../game/world.js';

const MAX_FX = 400;

/** A skin object for a skin id (current or legacy) or an inline skin such as HOSTILE. */
export const skinOf = s => (s && typeof s === 'object' ? s : SKINS[resolveSkinId(s)]);

export function addFx(g, f) {
  if (g.fx.length >= MAX_FX) return;
  f.t = 0;
  g.fx.push(f);
}

export function shake(g, amount) { g.trauma = Math.min(1, g.trauma + amount); }
export function hitstop(g, seconds) { g.hitstop = Math.max(g.hitstop, seconds); }

export function floatText(g, x, y, txt, color = '#fff', size = 15) {
  if (g.texts.length > 90) g.texts.shift();
  g.texts.push({ x: x + rand(-10, 10), y, vy: -70, vx: rand(-25, 25), txt, color, size, t: 0, dur: 0.75 });
}

export function makeBolt(x0, y0, x1, y1, jitter = 13) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(3, Math.round(d / 24));
  const nx = -(y1 - y0) / (d || 1), ny = (x1 - x0) / (d || 1);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const j = i === 0 || i === n ? 0 : rand(-jitter, jitter);
    pts.push(lerp(x0, x1, t) + nx * j, lerp(y0, y1, t) + ny * j);
  }
  return pts;
}

export function boltFx(g, x0, y0, x1, y1, color, width = 3) {
  if (y1 - y0 > 500 && Math.abs(x1 - x0) < 90) { // a strike from above: drawn vertically in 3D
    addFx(g, { kind: 'bolt', dur: 0.22, sky: true, seed: Math.random() * 1000, pts: [x1, y1], color, width, x: x1, y: y1, r: 150 });
    return;
  }
  addFx(g, { kind: 'bolt', dur: 0.2, pts: makeBolt(x0, y0, x1, y1), color, width, x: x1, y: y1, r: 120 });
  if (Math.random() < 0.6) addFx(g, { kind: 'bolt', dur: 0.14, pts: makeBolt(x0, y0, x1, y1, 22), color, width: width * 0.5, x: x1, y: y1, r: 0 });
}

const MAX_DECALS = 220;

/** Record a scorch mark (and optional wreath imprint); the renderer draws them as floor decals. */
export function stampDecal(g, x, y, r, skin) {
  if (solid(g.level, x, y)) return;
  if (g.decals.length >= MAX_DECALS) g.decals.shift();
  g.decals.push({ x, y, r, rot: rand(TAU), imprint: !!skin.imprint, color: skin.secondary });
  g.decalSeq++;
}

/** The signature detonation. Geometry, debris and sound all come from the skin. */
export function explode(g, x, y, R, skinRef, power = 1) {
  const s = skinOf(skinRef);
  const ps = g.ps;
  addFx(g, { kind: 'flash', dur: 0.24, x, y, r: R * 1.7, color: s.primary });
  addFx(g, { kind: 'ring', dur: 0.46, x, y, r0: R * 0.2, r1: R, color: s.primary, width: 5, style: s.ring, rot: rand(TAU), spin: 2.6 });
  addFx(g, { kind: 'ring', dur: 0.36, x, y, r0: R * 0.08, r1: R * 0.6, color: s.accent, width: 3, style: s.ring, rot: rand(TAU), spin: -4.5 });
  addFx(g, { kind: 'spikes', dur: 0.62, x, y, r: R, n: Math.round(9 + 5 * power), color: s.primary, accent: s.accent, metal: s.metal, crown: s.crown, seed: Math.random() * 1000 });
  burst(ps, x, y, { n: Math.round(16 * power), kind: 'spark', colors: [s.primary, s.secondary, '#ffffff'], speed: [R * 2, R * 6], life: [0.2, 0.5], size: [3, 6], drag: 4 });
  burst(ps, x, y, { n: Math.round(7 * power), kind: 'glow', colors: [s.accent, s.primary], speed: [20, R * 2.2], life: [0.25, 0.6], size: [10, 22], drag: 4 });
  burst(ps, x, y, { n: Math.round(7 * power), kind: s.debris, color: s.metal, speed: [R * 1.2, R * 4], life: [0.6, 1.2], size: [5, 10] });
  if (s.dust) burst(ps, x, y, { n: Math.round(5 * power), kind: s.dust, color: s.dustColor || s.secondary, speed: [R * 0.8, R * 3], life: [0.7, 1.4], size: [3, 7] });
  burst(ps, x, y, { n: Math.round(5 * power), kind: 'smoke', speed: [R * 0.5, R * 1.6], life: [0.55, 1.0], size: [R * 0.28, R * 0.5], drag: 3 });
  stampDecal(g, x, y, R * 0.8, s);
  shake(g, 0.16 * power);
  sfx('explode', { vol: clamp(0.5 * power, 0.2, 1) });
  if (s.sound) sfx(s.sound);
}

export function hitSpark(g, x, y, skinRef, crit) {
  const s = skinOf(skinRef);
  burst(g.ps, x, y, { n: crit ? 9 : 4, kind: 'spark', colors: [s.primary, '#ffffff'], speed: [120, crit ? 460 : 300], life: [0.12, 0.3], size: [2.5, 5], drag: 5 });
  addFx(g, { kind: 'flash', dur: crit ? 0.2 : 0.13, x, y, r: crit ? 78 : 44, color: crit ? '#ffe169' : s.primary });
}

export function updateFx(g, dt) {
  const fx = g.fx;
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.t += dt;
    if (f.kind === 'shell' && Math.random() < 0.7) {
      const k = f.t / f.dur;
      emit(g.ps, { x: lerp(f.x0, f.x, k), y: lerp(f.y0, f.y, k), z: 24 + Math.sin(k * Math.PI) * f.h * 2.2, vz: 0, grav: 0, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.3, size: 9, kind: 'glow', color: f.color, drag: 1, rot: 0, vr: 0 });
    }
    if (f.t >= f.dur) { fx[i] = fx[fx.length - 1]; fx.pop(); }
  }
  const texts = g.texts;
  for (let i = texts.length - 1; i >= 0; i--) {
    const t = texts[i];
    t.t += dt; t.y += t.vy * dt; t.x += t.vx * dt; t.vy += 90 * dt;
    if (t.t >= t.dur) texts.splice(i, 1);
  }
}


/** Lights contributed by live effects: pushes x, y, radius, strength, color. */
export function fxLights(g, out) {
  for (const f of g.fx) {
    const k = 1 - f.t / f.dur;
    if (f.kind === 'flash') out.push(f.x, f.y, f.r * 2.4, k, f.color);
    else if (f.kind === 'bolt' && f.r) out.push(f.x, f.y, f.r * 2, k, f.color);
    else if (f.kind === 'shell') out.push(f.x, f.y, 160, 0.6, f.color);
  }
}
