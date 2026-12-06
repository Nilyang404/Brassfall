// Synthesis primitives. Every primitive takes a voice `V`:
//   { E: engine, t: start time, out: destination node, level: voice volume, parts?: [] }
// Each one schedules itself, stops itself and disconnects its nodes when done.

const FLOOR = 0.0001;
const STOP_PAD = 0.03;

/** Random pitch/timbre variation: f ± amt (fraction). */
export const jit = (f, amt = 0.06) => f * (1 + (Math.random() * 2 - 1) * amt);

function envGain(V, vol, t, dur, attack) {
  const g = V.E.ac.createGain();
  const a = Math.min(attack, dur * 0.5);
  g.gain.setValueAtTime(FLOOR, t);
  g.gain.linearRampToValueAtTime(Math.max(FLOOR * 2, vol), t + a);
  g.gain.exponentialRampToValueAtTime(FLOOR, t + dur);
  return g;
}

function track(V, src, nodes, end) {
  src.onended = () => { for (const n of nodes) n.disconnect(); };
  if (V.parts) V.parts.push({ src, end });
}

/** Where a layer goes: the voice output, or the shared distortion bus. */
function route(V, vol, o) {
  return o.crunch ? { dest: V.E.crunchIn, vol: vol * V.level } : { dest: V.out, vol };
}

/**
 * Pitched oscillator sweeping f0 → f1 with a percussive envelope.
 * o: { d: delay, a: attack, lp: lowpass cutoff, crunch: route to distortion }
 */
export function tone(V, type, f0, f1, dur, vol, o = {}) {
  const ac = V.E.ac, t = V.t + (o.d || 0), r = route(V, vol, o);
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = envGain(V, r.vol, t, dur, o.a ?? 0.003);
  const nodes = [osc, g];
  if (o.lp) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = o.lp;
    osc.connect(f); f.connect(g); nodes.push(f);
  } else osc.connect(g);
  g.connect(r.dest);
  const end = t + dur + STOP_PAD;
  osc.start(t); osc.stop(end);
  track(V, osc, nodes, end);
}

/**
 * Filtered noise burst with the filter sweeping f0 → f1.
 * o: { q, d: delay, a: attack, crunch }
 */
export function noise(V, filterType, f0, f1, dur, vol, o = {}) {
  const ac = V.E.ac, t = V.t + (o.d || 0), r = route(V, vol, o);
  const src = ac.createBufferSource();
  src.buffer = V.E.noise;
  src.loop = true;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ac.createBiquadFilter();
  f.type = filterType; f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = envGain(V, r.vol, t, dur, o.a ?? 0.002);
  src.connect(f); f.connect(g); g.connect(r.dest);
  const end = t + dur + STOP_PAD;
  src.start(t, Math.random()); src.stop(end);
  track(V, src, [src, f, g], end);
}

/** Very short bright noise tick: the transient at the front of an impact. */
export function click(V, vol, freq = 5000, o = {}) {
  noise(V, 'highpass', freq, freq * 0.6, 0.018, vol, { a: 0.001, ...o });
}

/**
 * Two-operator FM voice. Inharmonic ratios (1.41, 1.48, 2.76, 3.5) give metal
 * and bells; the modulation index decays so the strike is bright and the ring pure.
 * o: { d: delay, a: attack }
 */
export function fm(V, freq, ratio, index, dur, vol, o = {}) {
  const ac = V.E.ac, t = V.t + (o.d || 0);
  const car = ac.createOscillator(), mod = ac.createOscillator(), depth = ac.createGain();
  car.type = 'sine'; mod.type = 'sine';
  car.frequency.setValueAtTime(freq, t);
  mod.frequency.setValueAtTime(freq * ratio, t);
  depth.gain.setValueAtTime(freq * index, t);
  depth.gain.exponentialRampToValueAtTime(Math.max(1, freq * index * 0.08), t + dur);
  const g = envGain(V, vol, t, dur, o.a ?? 0.002);
  mod.connect(depth); depth.connect(car.frequency);
  car.connect(g); g.connect(V.out);
  const end = t + dur + STOP_PAD;
  mod.start(t); mod.stop(end);
  car.start(t); car.stop(end);
  track(V, car, [car, mod, depth, g], end);
}

/** A run of evenly spaced notes. o is passed to tone(); o.d is the start offset. */
export function arp(V, type, freqs, dur, vol, gap, o = {}) {
  freqs.forEach((f, i) => tone(V, type, f, f, dur, vol, { ...o, d: (o.d || 0) + i * gap }));
}
