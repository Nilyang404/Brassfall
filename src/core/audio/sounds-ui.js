// Loot, reward, interface and event sounds.
import { tone, noise, click, fm, arp, jit } from './synth.js';

export const UI = {
  pickup(V) {
    tone(V, 'sine', jit(880, 0.03), 1320, 0.09, 0.1);
    tone(V, 'triangle', 1760, 1760, 0.06, 0.04, { d: 0.04 });
  },
  currency(V) {
    click(V, 0.04, 8000);
    fm(V, jit(2400, 0.05), 1.5, 2, 0.14, 0.08);
    fm(V, jit(3150, 0.05), 1.5, 2, 0.2, 0.07, { d: 0.055 });
  },
  rare(V) {
    arp(V, 'triangle', [660, 880, 1320], 0.24, 0.1, 0.07);
    fm(V, 1320, 2, 1.5, 0.5, 0.05, { d: 0.14 });
  },
  unique(V) {
    arp(V, 'triangle', [523, 659, 784, 1047, 1319], 0.36, 0.1, 0.08);
    tone(V, 'sine', 65, 65, 0.9, 0.25, { a: 0.1 });
    fm(V, 2093, 2.01, 2, 0.9, 0.05, { d: 0.32 });
    noise(V, 'highpass', 8000, 5000, 0.5, 0.03, { d: 0.3 });
  },
  levelup(V) {
    arp(V, 'square', [392, 523, 659, 784, 1047], 0.3, 0.045, 0.07);
    tone(V, 'sine', 110, 55, 0.7, 0.35, { a: 0.01 });
    noise(V, 'bandpass', 600, 5000, 0.5, 0.08, { q: 2, a: 0.2 });
    fm(V, 1568, 2, 2, 0.8, 0.06, { d: 0.35 });
  },
  flask(V) {
    tone(V, 'sine', 300, 620, 0.22, 0.12);
    noise(V, 'bandpass', 900, 2400, 0.2, 0.06, { q: 3 });
    tone(V, 'sine', 520, 760, 0.08, 0.05, { d: 0.12 });
  },
  ui(V) {
    click(V, 0.02, 5000);
    tone(V, 'square', 900, 700, 0.04, 0.03);
  },
  deny(V) {
    tone(V, 'square', 180, 120, 0.1, 0.05);
    tone(V, 'square', 150, 100, 0.1, 0.05, { d: 0.09 });
  },
  portal(V) {
    tone(V, 'sine', 110, 440, 1.1, 0.2, { a: 0.1 });
    tone(V, 'triangle', 220, 880, 1.1, 0.08, { a: 0.1 });
    noise(V, 'bandpass', 400, 3200, 1.1, 0.08, { q: 4, a: 0.3 });
    fm(V, 880, 1.5, 2, 0.6, 0.05, { d: 0.9 });
  },
  // Ominous horn (root + fifth) with a struck bell and a rising breath.
  league_start(V) {
    tone(V, 'sawtooth', 98, 98, 1.2, 0.12, { a: 0.08, lp: 900 });
    tone(V, 'sawtooth', 146.8, 146.8, 1.2, 0.09, { a: 0.1, lp: 900 });
    tone(V, 'sine', 49, 49, 1.2, 0.3, { a: 0.05 });
    fm(V, 392, 2.76, 3, 0.8, 0.09);
    noise(V, 'bandpass', 300, 2400, 0.5, 0.07, { a: 0.3 });
  },
  league_win(V) {
    arp(V, 'triangle', [392, 494, 587, 784, 988], 0.4, 0.09, 0.09);
    tone(V, 'sawtooth', 98, 98, 1.2, 0.1, { a: 0.05, lp: 1200 });
    tone(V, 'sine', 49, 49, 1.2, 0.3, { a: 0.02 });
    fm(V, 1568, 2.01, 2, 1.2, 0.06, { d: 0.4 });
  },
  league_fail(V) {
    arp(V, 'sawtooth', [392, 370, 311, 233], 0.35, 0.08, 0.16, { lp: 1100 });
    tone(V, 'sine', 70, 30, 0.9, 0.4, { d: 0.5, a: 0.01 });
    noise(V, 'lowpass', 900, 80, 0.9, 0.15, { d: 0.5 });
  },
  // Hammer on anvil with a spray of sparks.
  craft(V) {
    click(V, 0.15, 6000);
    fm(V, jit(880, 0.04), 2.76, 3, 0.35, 0.12);
    fm(V, jit(2640, 0.04), 1.48, 1.5, 0.3, 0.04, { d: 0.02 });
    tone(V, 'sine', 170, 70, 0.08, 0.2);
    noise(V, 'highpass', 7000, 3500, 0.25, 0.05, { d: 0.03 });
  },
  // Creak, latch, then a short glitter of what is inside.
  chest(V) {
    tone(V, 'sawtooth', 70, 130, 0.3, 0.1, { a: 0.05, lp: 500 });
    click(V, 0.14, 2500, { d: 0.3 });
    fm(V, 330, 2.76, 3, 0.2, 0.1, { d: 0.3 });
    tone(V, 'sine', 120, 55, 0.15, 0.25, { d: 0.3 });
    arp(V, 'triangle', [784, 1047, 1319], 0.3, 0.06, 0.06, { d: 0.4 });
  },
};
