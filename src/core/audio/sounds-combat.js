// Combat sounds. Each impact is layered: transient click + pitched/filtered
// body + tail. Peak layer volumes are chosen so one voice sums to roughly
// 0.5 (ordinary hits) .. 1.4 (explosions) before the mix bus.
import { tone, noise, click, fm, jit } from './synth.js';

const CRUNCH = { crunch: true };
const SHARDS = [1870, 2630, 3540, 4410, 5720];

export const COMBAT = {
  shoot(V) {
    click(V, 0.1, 4200);
    tone(V, 'square', jit(700), 170, 0.07, 0.055);
    tone(V, 'sine', jit(190), 70, 0.07, 0.14);
  },
  hit(V) {
    click(V, 0.16, 5200);
    noise(V, 'bandpass', jit(1800, 0.15), 600, 0.07, 0.17, { q: 1.8 });
    tone(V, 'sine', jit(165), 62, 0.08, 0.2);
  },
  crit(V) {
    click(V, 0.22, 6000);
    noise(V, 'bandpass', jit(2600, 0.1), 800, 0.09, 0.2, { q: 1.6 });
    fm(V, jit(1500), 2.31, 2.5, 0.2, 0.1);
    tone(V, 'sine', jit(150), 45, 0.14, 0.32);
  },
  // Sub drop + distorted mid crack + filtered-noise tail.
  explode(V) {
    click(V, 0.2, 3000);
    tone(V, 'sine', jit(120), 35, 0.5, 0.7, { a: 0.004 });
    tone(V, 'sawtooth', jit(230), 55, 0.14, 0.5, CRUNCH);
    noise(V, 'bandpass', jit(1700, 0.15), 260, 0.12, 0.5, { q: 0.8, crunch: true });
    noise(V, 'lowpass', jit(2600, 0.15), 90, 0.7, 0.32);
  },
  boom(V) {
    click(V, 0.12, 1500);
    tone(V, 'sine', jit(95), 30, 0.6, 0.6, { a: 0.005 });
    tone(V, 'sawtooth', jit(85), 32, 0.35, 0.4, CRUNCH);
    noise(V, 'lowpass', 700, 60, 0.5, 0.28);
  },
  // Skin layer: struck bronze. A beaten plate, a smaller ringing bowl, the ticks of a cooling blade.
  clank(V) {
    fm(V, jit(430, 0.04), 2.76, 3.2, 0.26, 0.12);
    fm(V, jit(1130, 0.04), 1.48, 2, 0.14, 0.07);
    for (let i = 0; i < 3; i++) click(V, 0.09, 3800, { d: 0.02 + i * 0.032 });
    tone(V, 'square', 98, 92, 0.08, 0.08);
  },
  // Skin layer: dark void. Falling sine, beating sub pair, hollow resonant whoosh.
  void(V) {
    tone(V, 'sine', jit(300), 38, 0.55, 0.24);
    tone(V, 'sine', 58, 58, 0.7, 0.14, { a: 0.18 });
    tone(V, 'sine', 61.5, 61.5, 0.7, 0.14, { a: 0.18 });
    noise(V, 'bandpass', 1100, 110, 0.6, 0.16, { q: 9, a: 0.12 });
  },
  // Skin layer: bright celestial. Slightly stretched bell partials and sparkle.
  chime(V) {
    const f = jit(1046, 0.03);
    [1, 2.01, 3.02, 4.21].forEach((r, i) => tone(V, 'sine', f * r, f * r * 0.998, 0.9 - 0.15 * i, 0.06 / (i + 1) + 0.015));
    fm(V, f * 3, 3.5, 1.5, 0.12, 0.04);
    noise(V, 'highpass', 9000, 6000, 0.15, 0.03);
  },
  zap(V) {
    tone(V, 'sawtooth', jit(2300), 170, 0.11, 0.07);
    noise(V, 'highpass', 5000, 2400, 0.1, 0.12);
    fm(V, jit(900, 0.1), 7.13, 6, 0.09, 0.07, { d: 0.03 });
  },
  saw(V) {
    tone(V, 'sawtooth', jit(210), 540, 0.24, 0.06);
    noise(V, 'bandpass', 3000, 5600, 0.22, 0.1, { q: 6 });
    fm(V, jit(300), 1.41, 5, 0.22, 0.05);
  },
  thump(V) {
    click(V, 0.07, 2000);
    tone(V, 'sine', jit(150), 45, 0.2, 0.42);
    noise(V, 'lowpass', 520, 100, 0.12, 0.22);
  },
  dash(V) {
    noise(V, 'bandpass', jit(500, 0.1), 4200, 0.2, 0.22, { q: 1.2, a: 0.03 });
    tone(V, 'sine', 240, 90, 0.1, 0.12);
  },
  hurt(V) {
    tone(V, 'sawtooth', jit(190), 60, 0.2, 0.35, CRUNCH);
    noise(V, 'lowpass', 1000, 180, 0.14, 0.2);
    tone(V, 'sine', jit(115), 48, 0.2, 0.32);
  },
  death(V) {
    tone(V, 'sawtooth', 220, 30, 1.4, 0.4, CRUNCH);
    noise(V, 'lowpass', 2000, 60, 1.4, 0.35);
    tone(V, 'sine', 82, 28, 1.3, 0.5, { a: 0.01 });
    fm(V, 146, 1.48, 2, 1.2, 0.08, { d: 0.05 });
  },
  // Herald explosion: a spray of inharmonic shards over a sub hit.
  shatter(V) {
    click(V, 0.25, 7000);
    SHARDS.forEach((f, i) => fm(V, jit(f, 0.08), 1.48 + i * 0.31, 2, 0.25 + Math.random() * 0.25, 0.07,
      { d: i * 0.014 + Math.random() * 0.02 }));
    noise(V, 'highpass', 6500, 1800, 0.4, 0.16);
    tone(V, 'sine', jit(115), 38, 0.32, 0.5);
    noise(V, 'bandpass', 2400, 500, 0.1, 0.4, CRUNCH);
  },
};
