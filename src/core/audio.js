// Fully synthesised audio (Web Audio API). No audio assets.
// Public entry point: everything here is a cheap no-op until initAudio() has
// succeeded, and in environments without an AudioContext (Node tests).
import { createEngine, setMuted } from './audio/engine.js';
import { trigger, SOUND_NAMES } from './audio/voices.js';
import { createMusic } from './audio/music.js';
import { deriveMusicState } from './audio/intensity.js';

export { SOUND_NAMES, deriveMusicState };

const MAX_ERRORS = 8;              // after this many runtime failures audio shuts itself off
const STATE_INTERVAL = 0.1;        // seconds between re-deriving music intensity

let engine = null, music = null, muted = false, failed = false, errors = 0;
let musicState = deriveMusicState(null), lastDerive = -1;

function shutdown() {
  const ac = engine && engine.ac;
  engine = null; music = null; failed = true;
  // Closing is best effort: the context may already be closed or closing.
  if (ac && typeof ac.close === 'function') Promise.resolve().then(() => ac.close()).catch(() => {});
}

/** A synthesis call threw. Audio is optional, so count it and carry on silently. */
function noteError() {
  errors++;
  if (errors >= MAX_ERRORS) shutdown();
}

/**
 * Create (or resume) the audio context. Call from a user gesture; safe to repeat.
 * @param {Function} [ctor] AudioContext constructor override (tests).
 */
export function initAudio(ctor) {
  if (engine) {
    // Resume only rejects if the context was closed; nothing useful to do then.
    const p = typeof engine.ac.resume === 'function' ? engine.ac.resume() : null;
    if (p && typeof p.catch === 'function') p.catch(() => {});
    return;
  }
  if (failed) return;
  const AC = typeof ctor === 'function' ? ctor : globalThis.AudioContext || globalThis.webkitAudioContext;
  if (typeof AC !== 'function') return;          // headless: stay a no-op, allow a later retry
  try {
    engine = createEngine(new AC(), { muted });
  } catch (err) {
    engine = null; failed = true;                // the game stays playable without audio
  }
}

/** Mutes/unmutes sfx and music. Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  if (engine) {
    try { setMuted(engine, muted); } catch (err) { noteError(); }
  }
  return muted;
}

/**
 * Play a sound effect.
 * @param {string} name one of SOUND_NAMES; unknown names are ignored
 * @param {{vol?: number, pan?: number}} [opts] vol 0..1+ (default 1), pan -1..1
 */
export function sfx(name, opts) {
  if (!engine || muted) return;
  try {
    trigger(engine, name, opts || {});
  } catch (err) {
    noteError();
  }
}

/** Adaptive music hook, called once per frame with the game state. */
export function updateMusic(g, dt) {
  if (!engine) return;
  try {
    const now = engine.ac.currentTime;
    if (now - lastDerive >= STATE_INTERVAL || now < lastDerive) {
      musicState = deriveMusicState(g);
      lastDerive = now;
    }
    if (!music) music = createMusic(engine);
    music.update(musicState, dt, muted);
  } catch (err) {
    noteError();
  }
}

/** Diagnostics for tests and debugging. */
export function audioStatus() {
  return {
    ready: !!engine, failed, muted, errors,
    voices: engine ? engine.voices : 0,
    music: music ? music.levels() : null,
  };
}

/** Test helper: forget all module state so each test starts clean. */
export function resetAudioForTests() {
  engine = null; music = null; muted = false; failed = false; errors = 0;
  musicState = deriveMusicState(null); lastDerive = -1;
}
