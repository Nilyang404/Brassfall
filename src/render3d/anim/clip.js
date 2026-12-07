// Keyframed clips for the hero skeleton: a tiny keyframe player (no AnimationMixer, so a clip can
// be sampled at any normalised time — the cast progress — and layered per bone).
//   defineClip(name, opts, keys)   keys = [[t, pose, ease?], ...], t in 0..1 over the clip.
// A pose is { boneName: [x, y, z], drop, fwd, wpn, draw }: bone rotations plus scalars —
//   drop  root height (negative crouches; the knees bend to keep the feet down)
//   fwd   root slide along +X       wpn  world pitch of the right-hand weapon (0 up, −π/2 forward)
//   draw  bow draw 0..1
// A channel missing from a key keeps its previous value. `ease` shapes the segment that ends at
// the key: smooth (default), lin, snap (fast smear), in (slow wind-up), out, back (overshoot), step.
// opts: len (nominal seconds at 1×), loop, full (drives the legs while moving), gesture (mirror to
// the left hand when the right holds a weapon), hold [a, b] (loop range while channelling),
// impact (the hit frame), additive.
import { BONE_NAMES, LOWER_BONES } from './skeleton.js';

export const SCALARS = ['drop', 'fwd', 'wpn', 'draw'];
export const CHANNELS = [...BONE_NAMES, ...SCALARS];
export const LOWER = new Set([...LOWER_BONES, 'drop', 'fwd']);
const KNOWN = new Set(CHANNELS);

const back = u => { const c = 1.9, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
export const EASE = {
  smooth: u => u * u * (3 - 2 * u), lin: u => u, snap: u => 1 - (1 - u) ** 4,
  in: u => u * u * u, out: u => 1 - (1 - u) ** 3, back, step: u => (u < 1 ? 0 : 1),
};

const dimOf = ch => (SCALARS.includes(ch) ? 1 : 3);
const valueOf = (v, dim) => (dim === 1 ? [Number(v)] : [v[0], v[1], v[2]]);

function validate(name, keys) {
  if (!Array.isArray(keys) || keys.length < 2) throw new Error(`clip ${name}: needs at least two keys`);
  let last = -1;
  for (const [t, pose, ease] of keys) {
    if (!(t >= 0 && t <= 1) || t < last) throw new Error(`clip ${name}: key times must rise within 0..1`);
    if (ease && !EASE[ease]) throw new Error(`clip ${name}: unknown ease ${ease}`);
    for (const ch of Object.keys(pose)) if (!KNOWN.has(ch)) throw new Error(`clip ${name}: unknown channel ${ch}`);
    last = t;
  }
}

/** Compile keys into per-channel tracks. */
export function defineClip(name, opts, keys) {
  validate(name, keys);
  const channels = CHANNELS.filter(ch => keys.some(k => k[1][ch] !== undefined));
  const tracks = channels.map(ch => {
    const dim = dimOf(ch), first = keys.find(k => k[1][ch] !== undefined)[1][ch];
    let cur = valueOf(first, dim);
    const times = [], vals = [], eases = [];
    for (const [t, pose, ease] of keys) {
      if (pose[ch] !== undefined) cur = valueOf(pose[ch], dim);
      times.push(t); vals.push(...cur); eases.push(EASE[ease || 'smooth']);
    }
    return { ch, dim, times, vals, eases };
  });
  return Object.freeze({ name, len: 0.6, ...opts, channels, tracks, keys });
}

/** Write the clip's channels at time t (0..1; looped clips wrap) into `out`. */
export function sample(clip, t, out) {
  const u0 = clip.loop ? t - Math.floor(t) : Math.min(1, Math.max(0, t));
  for (const tr of clip.tracks) {
    const { times, vals, dim, eases } = tr, dst = out[tr.ch];
    let i = 1;
    while (i < times.length - 1 && u0 > times[i]) i++;
    const t0 = times[i - 1], t1 = times[i], span = t1 - t0;
    const u = u0 <= t0 ? 0 : u0 >= t1 ? 1 : span > 0 ? (u0 - t0) / span : 1;
    const e = eases[i](u), a = (i - 1) * dim, b = i * dim;
    for (let c = 0; c < dim; c++) dst[c] = vals[a + c] + (vals[b + c] - vals[a + c]) * e;
  }
  return out;
}

const swapSide = ch => (ch.endsWith('.L') ? `${ch.slice(0, -2)}.R` : ch.endsWith('.R') ? `${ch.slice(0, -2)}.L` : ch);

/** The same clip performed by the other hand: sides swap, x / y rotations flip; wpn / draw drop out. */
export function mirrorClip(clip) {
  const keys = clip.keys.map(([t, pose, ease]) => {
    const out = {};
    for (const [ch, v] of Object.entries(pose)) {
      if (ch === 'wpn' || ch === 'draw') continue;
      out[swapSide(ch)] = Array.isArray(v) ? [-v[0] || 0, -v[1] || 0, v[2]] : v;
    }
    return [t, out, ease];
  });
  return defineClip(`${clip.name}.mirror`, { ...clip, mirrored: true }, keys);
}

/** A pose buffer: one Float64Array per channel. */
export function newPose() {
  return Object.fromEntries(CHANNELS.map(ch => [ch, new Float64Array(dimOf(ch))]));
}

export function zeroPose(pose) {
  for (const ch of CHANNELS) pose[ch].fill(0);
  return pose;
}

/** dst ← lerp(dst, src, w) over `channels`; LOWER channels use `lowerW` instead. */
export function mixInto(dst, src, channels, w, lowerW = w) {
  for (const ch of channels) {
    const k = LOWER.has(ch) ? lowerW : w;
    if (!(k > 0)) continue;
    const d = dst[ch], s = src[ch];
    for (let c = 0; c < d.length; c++) d[c] += (s[c] - d[c]) * k;
  }
}

/** dst += src · w over `channels` (additive layers and stance offsets). */
export function addInto(dst, src, channels, w = 1, lowerW = w) {
  for (const ch of channels) {
    const k = LOWER.has(ch) ? lowerW : w;
    if (!k) continue;
    const d = dst[ch], s = src[ch];
    for (let c = 0; c < d.length; c++) d[c] += s[c] * k;
  }
}

/** Load a plain pose object ({ bone: [x, y, z], drop: n }) into a buffer; returns its channels. */
export function loadPose(pose, obj) {
  const chans = Object.keys(obj);
  for (const ch of chans) {
    if (!KNOWN.has(ch)) throw new Error(`unknown pose channel ${ch}`);
    pose[ch].set(valueOf(obj[ch], dimOf(ch)));
  }
  return chans;
}
