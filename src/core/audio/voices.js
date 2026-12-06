// Sound registry and voice management: rate limiting, voice caps, repetition
// "heat" attenuation, routing, ducking and cleanup.
import { duck } from './engine.js';
import { COMBAT } from './sounds-combat.js';
import { UI } from './sounds-ui.js';

const PLAY = { ...COMBAT, ...UI };

// gap:  minimum seconds between triggers of this sound
// pri:  0 ordinary (ducked by big events), 1 feature (not ducked), 2 big (ducks others, survives the soft cap)
// rev:  reverb send 0 none / 1 light / 2 heavy
// max:  simultaneous voices of this sound
// heat: seconds over which rapid repeats keep attenuating each other
// duck/hold: how hard and how long a big event pushes down quiet sfx + music
const D = { gap: 0.03, pri: 0, rev: 1, max: 4, heat: 0.08, duck: 0, hold: 0.22 };
const META = {
  shoot: { max: 5 },
  hit: { gap: 0.035, max: 5 },
  crit: { gap: 0.05 },
  explode: { gap: 0.05, pri: 2, rev: 2, max: 5, heat: 0.35, duck: 0.45 },
  boom: { gap: 0.08, pri: 2, rev: 2, max: 3, heat: 0.35, duck: 0.4 },
  clank: { gap: 0.06, pri: 1, rev: 2, heat: 0.25 },
  void: { gap: 0.06, pri: 1, rev: 2, heat: 0.3 },
  chime: { gap: 0.06, pri: 1, rev: 2, heat: 0.3 },
  zap: { gap: 0.04 },
  saw: { gap: 0.05, heat: 0.15 },
  thump: { gap: 0.05, pri: 1, heat: 0.15 },
  dash: { gap: 0.08, max: 2 },
  hurt: { gap: 0.12, pri: 1, max: 2, duck: 0.2, hold: 0.12 },
  death: { gap: 1, pri: 2, rev: 2, max: 1, duck: 0.7, hold: 1 },
  shatter: { gap: 0.07, pri: 2, rev: 2, heat: 0.3, duck: 0.4 },
  pickup: { gap: 0.05, max: 3 },
  currency: { gap: 0.05, max: 3 },
  rare: { gap: 0.15, pri: 1, rev: 2, max: 2 },
  unique: { gap: 0.3, pri: 2, rev: 2, max: 2, duck: 0.3, hold: 0.4 },
  levelup: { gap: 0.5, pri: 2, rev: 2, max: 1, duck: 0.4, hold: 0.5 },
  flask: { gap: 0.1, max: 2 },
  ui: { rev: 0, max: 3 },
  deny: { gap: 0.1, rev: 0, max: 2 },
  portal: { gap: 0.5, pri: 1, rev: 2, max: 2 },
  league_start: { gap: 0.5, pri: 2, rev: 2, max: 1, duck: 0.35, hold: 0.6 },
  league_win: { gap: 0.5, pri: 2, rev: 2, max: 1, duck: 0.35, hold: 0.6 },
  league_fail: { gap: 0.5, pri: 2, rev: 2, max: 1, duck: 0.35, hold: 0.6 },
  craft: { gap: 0.06, pri: 1, max: 3 },
  chest: { gap: 0.2, pri: 1, rev: 2, max: 2 },
};

export const SOUND_NAMES = Object.freeze(Object.keys(PLAY));
export const MAX_VOICES = 22;
const HARD_EXTRA = 6;       // big events may exceed the soft cap by this many
const MAX_VOL = 1.5;
const SWEEP_GRACE = 0.5;

const metaOf = name => ({ ...D, ...META[name] });

/** Force-finish voices whose end time is long past (e.g. `ended` never fired). */
function sweep(E, now) {
  for (const v of E.live.slice()) if (v.end + SWEEP_GRACE < now) v.finish();
}

/**
 * Start one voice of `name`. Returns true if it actually played.
 * Unknown names, rate-limited triggers and over-cap triggers are dropped.
 */
export function trigger(E, name, opts = {}) {
  const play = Object.hasOwn(PLAY, name) ? PLAY[name] : null;
  if (!play) return false;
  const m = metaOf(name), ac = E.ac, now = ac.currentTime;
  const st = E.stats[name] || (E.stats[name] = { last: -1, heat: 0, heatT: now, active: 0 });
  if (now - st.last < m.gap) return false;

  const rawVol = Number(opts.vol ?? 1);
  if (!(rawVol > 0)) return false;                       // also rejects NaN
  const cap = m.pri >= 2 ? MAX_VOICES + HARD_EXTRA : MAX_VOICES;
  if (E.voices >= cap || st.active >= m.max) sweep(E, now);
  if (E.voices >= cap || st.active >= m.max) return false;

  // Rapid repeats of the same sound get progressively quieter instead of stacking.
  st.heat = st.heat * Math.exp(-(now - st.heatT) / m.heat) + 1;
  st.heatT = now; st.last = now;
  const level = Math.min(MAX_VOL, rawVol) / Math.sqrt(st.heat);

  const out = ac.createGain();
  out.gain.value = level;
  const own = [out];
  let tail = out;
  const pan = Number(opts.pan);
  if (E.canPan && Number.isFinite(pan) && pan !== 0) {
    tail = ac.createStereoPanner();
    tail.pan.value = Math.max(-1, Math.min(1, pan));
    out.connect(tail);
    own.push(tail);
  }
  tail.connect(m.pri >= 1 ? E.sfxHi : E.sfxLo);
  if (m.rev) tail.connect(m.rev === 2 ? E.revHi : E.revLo);

  const V = { E, t: now, out, level, parts: [] };
  play(V);

  const lastPart = V.parts.reduce((a, b) => (b.end > a.end ? b : a));
  const voice = { end: lastPart.end, done: false, finish: null };
  voice.finish = () => {
    if (voice.done) return;
    voice.done = true;
    for (const n of own) n.disconnect();
    E.voices--; st.active--;
    const i = E.live.indexOf(voice);
    if (i >= 0) E.live.splice(i, 1);
  };
  const releasePart = lastPart.src.onended;
  lastPart.src.onended = () => { releasePart(); voice.finish(); };
  E.voices++; st.active++;
  E.live.push(voice);

  if (m.duck > 0) duck(E, m.duck * Math.min(1, level + 0.3), m.hold);
  return true;
}
