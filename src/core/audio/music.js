// Adaptive procedural score. A look-ahead step sequencer driven from the game
// loop (no timers) schedules notes into four crossfaded layers:
//   pad   - always-on detuned drone that follows a slow chord progression
//   motif - slow minor-key melody with per-phrase variation
//   perc  - sparse metallic percussion, fades in with awake enemies
//   boss  - kick, pulsing bass and a dissonant held tone
import { tone, noise, click, fm, jit } from './synth.js';

const BPM = 76;
export const STEP = 60 / BPM / 4;         // one sixteenth note
const BAR = 16;
const LOOKAHEAD = 0.3;
const MAX_STEPS_PER_UPDATE = 4;
const APPLY_INTERVAL = 0.1;
const BASE_ROOT = 55;                     // A1

const SCALES = { aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10] };
const KEY_OFFSETS = [0, -2, 1, -3, 3, -1];             // semitones, cycled by depth
const CHORDS = [0, 0, 5, 3, 0, 6, 5, 4];               // scale degree per 2-bar phrase
// Motif phrases over 32 steps: [step, scale degree, length in steps].
const PATTERNS = [
  [[0, 0, 6], [6, 2, 2], [8, 4, 8], [16, 3, 6], [22, 2, 2], [24, 1, 8]],
  [[0, 4, 4], [4, 5, 4], [8, 4, 4], [12, 2, 4], [16, 0, 12]],
  [[0, 0, 4], [4, -1, 4], [8, 0, 4], [12, 2, 4], [16, 3, 8], [24, 2, 8]],
  [[0, 7, 8], [8, 6, 4], [12, 4, 4], [16, 5, 6], [22, 4, 2], [24, 2, 8]],
  [],                                                   // breathing space: drone only
];
const ORDER = [0, 1, 0, 2, 4, 3, 0, 1, 2, 4, 3, 1];

// Smoothing time constants (seconds) per control: [rising, falling].
const TC = { pad: [2, 3], motif: [2, 3], perc: [1.6, 4], boss: [1, 4], level: [1.5, 1], cutoff: [1.2, 0.6] };
const lerp = (a, b, t) => a + (b - a) * t;

function degFreq(root, scale, deg) {
  const oct = Math.floor(deg / 7), idx = ((deg % 7) + 7) % 7;
  return root * Math.pow(2, (scale[idx] + 12 * oct) / 12);
}

function keyFor(depth) {
  return {
    root: BASE_ROOT * Math.pow(2, KEY_OFFSETS[(depth - 1) % KEY_OFFSETS.length] / 12),
    scale: depth % 3 === 0 ? SCALES.phrygian : SCALES.aeolian,
    padCutoff: 200 + Math.min(depth, 20) * 6,
  };
}

function targetsFor(ms) {
  const play = ms.mode === 'play', dead = ms.mode === 'dead', live = play && !ms.paused;
  return {
    level: dead ? 0.5 : ms.paused ? 0.55 : play ? 1 : 0.8,
    cutoff: dead ? 500 : ms.paused ? 800 : lerp(9000, 2400, ms.danger),
    pad: 0.5 + 0.15 * ms.combat,
    motif: play ? 1 - 0.35 * ms.boss : 0.8,
    perc: live ? ms.combat * ms.combat * (3 - 2 * ms.combat) : 0,
    boss: play ? ms.boss : 0,
  };
}

function buildGraph(E) {
  const ac = E.ac;
  const mk = (v, dest) => { const g = ac.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; };
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 9000; filter.Q.value = 0.5;
  filter.connect(E.musicIn);
  const out = mk(0, filter);
  const rev = mk(0, E.revIn);
  const layers = { pad: mk(0, out), motif: mk(0, out), perc: mk(0, out), boss: mk(0, out) };
  layers.motif.connect(rev); layers.perc.connect(rev); layers.boss.connect(rev);

  // Drone: two detuned saws + fifth through a slowly breathing lowpass, plus a clean sub.
  const padFilter = ac.createBiquadFilter();
  padFilter.type = 'lowpass'; padFilter.frequency.value = 220; padFilter.Q.value = 0.7;
  padFilter.connect(layers.pad);
  const voice = (type, mul, detune, vol, dest) => {
    const o = ac.createOscillator();
    o.type = type; o.frequency.value = BASE_ROOT * mul; o.detune.value = detune;
    o.connect(mk(vol, dest)); o.start();
    return { osc: o, mul };
  };
  const drone = [
    voice('sawtooth', 1, -6, 0.12, padFilter), voice('sawtooth', 1, 7, 0.12, padFilter),
    voice('sawtooth', 1.5, 3, 0.05, padFilter), voice('sine', 1, 0, 0.22, layers.pad),
  ];
  const lfo = ac.createOscillator();
  lfo.type = 'sine'; lfo.frequency.value = 0.07;
  const lfoDepth = mk(50);
  lfo.connect(lfoDepth); lfoDepth.connect(padFilter.frequency); lfo.start();

  return { out, rev, filter, layers, padFilter, drone };
}

export function createMusic(E) {
  const ac = E.ac, G = buildGraph(E);
  const cur = { pad: 0, motif: 0, perc: 0, boss: 0, level: 0, cutoff: 9000 };
  const applied = { ...cur };
  let state = { mode: 'title', paused: false, combat: 0, boss: 0, danger: 0, depth: 1 };
  let key = keyFor(1), chordDeg = 0, pattern = PATTERNS[0], shift = 0;
  let step = 0, nextT = ac.currentTime + 0.1, lastApply = -1;

  const lay = name => ({ E, t: 0, out: G.layers[name], level: 1 });
  const at = (V, t) => { V.t = t; return V; };
  const VM = lay('motif'), VP = lay('perc'), VB = lay('boss'), VD = lay('pad');

  function startPhrase(bar, t) {
    const phrase = Math.floor(bar / 2);
    key = keyFor(state.depth);
    chordDeg = CHORDS[phrase % CHORDS.length];
    pattern = PATTERNS[ORDER[phrase % ORDER.length]];
    shift = Math.random() < 0.2 ? 2 : 0;
    const bass = degFreq(key.root, key.scale, chordDeg > 3 ? chordDeg - 7 : chordDeg);
    for (const d of G.drone) d.osc.frequency.setTargetAtTime(bass * d.mul, t, 0.5);
    G.padFilter.frequency.setTargetAtTime(key.padCutoff, t, 1);
  }

  function motifStep(pos, t) {
    for (const [s, deg, len] of pattern) {
      if (s !== pos || Math.random() < 0.12) continue;
      const octave = Math.random() < 0.1 ? 7 : 0;
      const f = degFreq(key.root * 4, key.scale, deg + shift + octave), dur = len * STEP * 1.25;
      tone(at(VM, t), 'triangle', f, f, dur, 0.11, { a: 0.05, lp: 1400 });
      tone(VM, 'sine', f / 2, f / 2, dur, 0.07, { a: 0.08 });
    }
  }

  function percStep(s, bar, t) {
    const c = state.combat;
    at(VP, t);
    if (s === 0 || s === 10 || (s === 7 && c > 0.6)) tone(VP, 'sine', jit(95, 0.03), 42, 0.22, 0.2);
    if (s === 4 || s === 12) { fm(VP, jit(410, 0.02), 2.76, 3, 0.28, 0.11); click(VP, 0.05, 4000); }
    if (s % 4 === 2 && Math.random() < 0.85) fm(VP, jit(3200, 0.04), 1.41, 2, 0.05, 0.05);
    if (c > 0.55 && s % 2 === 1) noise(VP, 'highpass', 7000, 6000, 0.03, 0.03);
    if (s === 14 && bar % 4 === 3) noise(VP, 'bandpass', 2500, 1800, 0.18, 0.05, { q: 5 });
  }

  function bossStep(s, t) {
    at(VB, t);
    if (s % 4 === 0) { tone(VB, 'sine', 120, 34, 0.3, 0.32); click(VB, 0.06, 2500); }
    if (s % 2 === 0) {
      const f = degFreq(key.root * 2, key.scale, chordDeg > 3 ? chordDeg - 7 : chordDeg) * (s === 12 ? 16 / 15 : 1);
      tone(VB, 'sawtooth', f, f, STEP * 1.6, 0.16, { lp: 320, a: 0.006 });
    }
    if (s === 8) { noise(VB, 'bandpass', 1800, 900, 0.2, 0.14, { q: 1.2 }); fm(VB, jit(190, 0.03), 1.48, 3, 0.25, 0.1); }
    if (s === 0) {
      const f = degFreq(key.root * 8, key.scale, 1);
      tone(VB, 'sawtooth', f, f, STEP * 14, 0.02, { a: 1.2, lp: 1800 });
    }
  }

  function scheduleStep(n, t) {
    const bar = Math.floor(n / BAR), s = n % BAR;
    if (s === 0 && bar % 2 === 0) startPhrase(bar, t);
    if (cur.motif > 0.02) motifStep((bar % 2) * BAR + s, t);
    if (cur.perc > 0.02) percStep(s, bar, t);
    if (cur.boss > 0.02) bossStep(s, t);
    // Low life: a heartbeat under everything.
    if (state.danger > 0.05 && (s === 0 || s === 3)) tone(at(VD, t), 'sine', 62, 40, 0.18, 0.5 * state.danger);
  }

  function smooth(dt) {
    const tgt = targetsFor(state);
    for (const k of Object.keys(cur)) {
      const tc = TC[k][tgt[k] > cur[k] ? 0 : 1];
      cur[k] += (tgt[k] - cur[k]) * (1 - Math.exp(-dt / tc));
    }
  }

  function apply(now) {
    if (now - lastApply < APPLY_INTERVAL) return;
    lastApply = now;
    const set = (k, param, value, eps) => {
      if (Math.abs(value - applied[k]) < eps) return;
      applied[k] = value;
      param.setTargetAtTime(value, now, 0.08);
    };
    for (const k of Object.keys(G.layers)) set(k, G.layers[k].gain, cur[k], 0.004);
    set('cutoff', G.filter.frequency, cur.cutoff, 20);
    if (Math.abs(cur.level - applied.level) >= 0.004) {
      applied.level = cur.level;
      G.out.gain.setTargetAtTime(cur.level, now, 0.08);
      G.rev.gain.setTargetAtTime(cur.level * 0.3, now, 0.08);
    }
  }

  /**
   * @param ms     result of deriveMusicState()
   * @param dt     frame time in seconds
   * @param silent skip note scheduling (muted) but keep the clock and levels moving
   */
  function update(ms, dt, silent = false) {
    state = ms;
    const now = ac.currentTime;
    smooth(Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.5) : 1 / 60);
    apply(now);
    // After a stall (background tab, long frame) resume from now rather than bursting.
    if (nextT < now + 0.01) { step += Math.ceil((now + 0.05 - nextT) / STEP); nextT = now + 0.05; }
    for (let i = 0; i < MAX_STEPS_PER_UPDATE && nextT < now + LOOKAHEAD; i++) {
      if (!silent) scheduleStep(step, nextT);
      step++; nextT += STEP;
    }
  }

  return { update, levels: () => ({ ...cur }), step: () => step };
}
