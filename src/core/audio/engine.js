// Master chain, buses, shared reverb and shared distortion for the synth.
//
// Signal flow:
//   sfxLo (duckable) ─┐
//   sfxHi ────────────┼─► mix ─► saturator ─► compressor ─► limiter ─► master ─► out
//   musicIn(duck) ─► music ─┤
//   revLo / revHi ─► revIn ─► convolver ─► revOut ─┘
//   crunchIn ─► hard clip ─► lowpass ─► crunchOut ─► sfxHi (+ revHi)

export const MASTER_LEVEL = 0.6;
const MIX_LEVEL = 0.7;
const MUSIC_LEVEL = 0.3;
const REVERB_SECONDS = 1.9;
const NOISE_SECONDS = 2;

function makeNoiseBuffer(ac) {
  const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * NOISE_SECONDS), ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/** Stereo decaying noise that gets darker over time: a stone-hall impulse. */
function makeImpulse(ac) {
  const len = Math.floor(ac.sampleRate * REVERB_SECONDS);
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  const preDelay = Math.floor(ac.sampleRate * 0.012);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = preDelay; i < len; i++) {
      const t = (i - preDelay) / (len - preDelay);
      const smooth = 0.85 - 0.72 * t;            // one-pole coefficient: highs die first
      lp += (Math.random() * 2 - 1 - lp) * smooth;
      d[i] = lp * Math.pow(1 - t, 3.2);
    }
  }
  return buf;
}

function softCurve(drive, n = 1024) {
  const c = new Float32Array(n), norm = Math.tanh(drive);
  for (let i = 0; i < n; i++) c[i] = Math.tanh(drive * (i / (n - 1) * 2 - 1)) / norm;
  return c;
}

function hardCurve(n = 1024) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1) * 2 - 1;
    c[i] = Math.max(-0.8, Math.min(0.8, x * 2.2)) + 0.2 * Math.tanh(x * 6);   // asymmetric-ish grit
  }
  return c;
}

function gainNode(ac, value, dest) {
  const g = ac.createGain();
  g.gain.value = value;
  if (dest) g.connect(dest);
  return g;
}

/**
 * Build the persistent graph. Throws if the context is unusable; the caller
 * treats that as "no audio".
 */
export function createEngine(ac, { muted = false } = {}) {
  const master = gainNode(ac, muted ? 0 : MASTER_LEVEL, ac.destination);

  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -4; limiter.knee.value = 0; limiter.ratio.value = 20;
  limiter.attack.value = 0.001; limiter.release.value = 0.08;
  limiter.connect(master);

  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 3.5;
  comp.attack.value = 0.006; comp.release.value = 0.18;
  comp.connect(limiter);

  const sat = ac.createWaveShaper();
  sat.curve = softCurve(1.4);
  sat.oversample = '2x';
  sat.connect(comp);

  const mix = gainNode(ac, MIX_LEVEL, sat);
  const sfxLo = gainNode(ac, 1, mix);
  const sfxHi = gainNode(ac, 1, mix);
  const music = gainNode(ac, MUSIC_LEVEL, mix);
  const musicIn = gainNode(ac, 1, music);

  const revOut = gainNode(ac, 0.42, mix);
  const convolver = ac.createConvolver();
  convolver.buffer = makeImpulse(ac);
  convolver.connect(revOut);
  const revIn = gainNode(ac, 1, convolver);
  const revLo = gainNode(ac, 0.12, revIn);
  const revHi = gainNode(ac, 0.34, revIn);

  const crunchOut = gainNode(ac, 0.3, sfxHi);
  crunchOut.connect(revHi);
  const crunchLp = ac.createBiquadFilter();
  crunchLp.type = 'lowpass'; crunchLp.frequency.value = 3400; crunchLp.Q.value = 0.5;
  crunchLp.connect(crunchOut);
  const crunchShaper = ac.createWaveShaper();
  crunchShaper.curve = hardCurve();
  crunchShaper.connect(crunchLp);
  const crunchIn = gainNode(ac, 1, crunchShaper);

  const E = {
    ac, master, mix, sfxLo, sfxHi, music, musicIn, revIn, revLo, revHi, crunchIn,
    noise: makeNoiseBuffer(ac),
    canPan: typeof ac.createStereoPanner === 'function',
    voices: 0,          // live sfx voices
    live: [],           // { end, finish } for leak sweeping
    stats: {},          // per-sound rate limit / heat state
    duckUntil: 0, duckAmount: 0,
  };
  return E;
}

/** Briefly pull down quiet sfx and the music so a big event reads clearly. */
export function duck(E, amount, hold = 0.22) {
  const t = E.ac.currentTime;
  if (t < E.duckUntil && amount <= E.duckAmount) return;
  E.duckUntil = t + hold; E.duckAmount = amount;
  const targets = [[E.sfxLo.gain, 1 - amount * 0.6], [E.musicIn.gain, 1 - amount * 0.85]];
  for (const [param, low] of targets) {
    param.cancelScheduledValues(t);
    param.setTargetAtTime(low, t, 0.012);
    param.setTargetAtTime(1, t + hold, 0.28);
  }
}

export function setMuted(E, muted) {
  const t = E.ac.currentTime;
  E.master.gain.cancelScheduledValues(t);
  E.master.gain.setTargetAtTime(muted ? 0 : MASTER_LEVEL, t, 0.02);
}
