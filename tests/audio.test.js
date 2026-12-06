import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as audio from '../src/core/audio.js';
import { createEngine } from '../src/core/audio/engine.js';
import { trigger, SOUND_NAMES, MAX_VOICES } from '../src/core/audio/voices.js';
import { createMusic } from '../src/core/audio/music.js';
import { deriveMusicState } from '../src/core/audio/intensity.js';

// ---------------------------------------------------------------------------
// Minimal strict fake of the Web Audio API. Objects are sealed so a misspelled
// property throws, and params reject non-finite values and past scheduling.
// ---------------------------------------------------------------------------
const OSC_TYPES = ['sine', 'square', 'sawtooth', 'triangle'];
const FILTER_TYPES = ['lowpass', 'highpass', 'bandpass', 'lowshelf', 'highshelf', 'peaking', 'notch', 'allpass'];
const EPS = 1e-6;

class FakeParam {
  #value;
  constructor(ctx, value) { this.ctx = ctx; this.#value = value; this.inputs = 0; this.events = 0; Object.seal(this); }
  get value() { return this.#value; }
  set value(v) { assert.ok(Number.isFinite(v), `param value must be finite, got ${v}`); this.#value = v; }
  #at(t) {
    assert.ok(Number.isFinite(t), `param time must be finite, got ${t}`);
    assert.ok(t >= this.ctx.currentTime - EPS, `param event scheduled in the past (${t} < ${this.ctx.currentTime})`);
    this.events++;
    return this;
  }
  setValueAtTime(v, t) { assert.ok(Number.isFinite(v)); return this.#at(t); }
  linearRampToValueAtTime(v, t) { assert.ok(Number.isFinite(v)); return this.#at(t); }
  exponentialRampToValueAtTime(v, t) { assert.ok(Number.isFinite(v) && v > 0, `exponential ramp target must be > 0, got ${v}`); return this.#at(t); }
  setTargetAtTime(v, t, tc) { assert.ok(Number.isFinite(v)); assert.ok(tc > 0, 'time constant must be > 0'); return this.#at(t); }
  cancelScheduledValues(t) { return this.#at(t); }
}

class FakeNode {
  constructor(ctx, kind, params = {}, props = {}) {
    this.ctx = ctx; this.kind = kind; this.outs = new Set(); this.inputs = 0;
    for (const [k, v] of Object.entries(params)) this[k] = new FakeParam(ctx, v);
    Object.assign(this, props);
    ctx.nodes.push(this);
  }
  connect(dest) {
    assert.ok(dest instanceof FakeNode || dest instanceof FakeParam, 'connect() needs a node or param');
    this.outs.add(dest); dest.inputs++;
    return dest;
  }
  disconnect() { this.outs.clear(); }
}

class FakeTyped extends FakeNode {
  #type;
  constructor(ctx, kind, allowed, type, params) { super(ctx, kind, params); this.allowed = allowed; this.#type = type; }
  get type() { return this.#type; }
  set type(v) { assert.ok(this.allowed.includes(v), `bad ${this.kind} type "${v}"`); this.#type = v; }
}

function makeSource(node) {
  node.startAt = null; node.stopAt = null; node.onended = null; node.ended = false;
  node.start = function (t = this.ctx.currentTime, offset = 0) {
    assert.equal(this.startAt, null, 'start() called twice');
    assert.ok(Number.isFinite(t) && t >= this.ctx.currentTime - EPS, `source started in the past (${t})`);
    assert.ok(Number.isFinite(offset) && offset >= 0);
    this.startAt = t; this.ctx.sources.push(this);
  };
  node.stop = function (t = this.ctx.currentTime) {
    assert.notEqual(this.startAt, null, 'stop() before start()');
    assert.ok(Number.isFinite(t) && t >= this.startAt, 'stop() before start time');
    this.stopAt = t;
  };
  return Object.seal(node);
}

class FakeAudioContext {
  constructor() {
    this.currentTime = 0; this.sampleRate = 8000; this.state = 'running';
    this.nodes = []; this.sources = [];
    this.destination = Object.seal(new FakeNode(this, 'destination'));
  }
  createGain() { return Object.seal(new FakeNode(this, 'gain', { gain: 1 })); }
  createStereoPanner() { return Object.seal(new FakeNode(this, 'panner', { pan: 0 })); }
  createConvolver() { return Object.seal(new FakeNode(this, 'convolver', {}, { buffer: null, normalize: true })); }
  createWaveShaper() { return Object.seal(new FakeNode(this, 'shaper', {}, { curve: null, oversample: 'none' })); }
  createDynamicsCompressor() {
    return Object.seal(new FakeNode(this, 'compressor', { threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 }));
  }
  createBiquadFilter() {
    return Object.seal(new FakeTyped(this, 'filter', FILTER_TYPES, 'lowpass', { frequency: 350, Q: 1, gain: 0, detune: 0 }));
  }
  createOscillator() {
    return makeSource(new FakeTyped(this, 'osc', OSC_TYPES, 'sine', { frequency: 440, detune: 0 }));
  }
  createBufferSource() {
    const n = new FakeNode(this, 'buffer-source', { playbackRate: 1, detune: 0 }, { buffer: null, loop: false });
    return makeSource(n);
  }
  createBuffer(channels, length, sampleRate) {
    assert.ok(channels >= 1 && Number.isInteger(length) && length > 0 && sampleRate > 0);
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { numberOfChannels: channels, length, sampleRate, duration: length / sampleRate, getChannelData: c => data[c] };
  }
  resume() { return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
  /** Move the clock and fire `ended` on sources whose stop time has passed. */
  advance(dt) {
    this.currentTime += dt;
    const done = this.sources.filter(s => s.stopAt !== null && s.stopAt <= this.currentTime);
    this.sources = this.sources.filter(s => !done.includes(s));
    for (const s of done) { s.ended = true; if (s.onended) s.onended(); }
  }
}

const COMMON = ['shoot', 'hit'];
const REQUIRED = ['shoot', 'hit', 'crit', 'explode', 'boom', 'clank', 'void', 'chime', 'zap', 'saw', 'thump', 'dash',
  'hurt', 'pickup', 'rare', 'unique', 'levelup', 'flask', 'ui', 'deny', 'portal', 'death',
  'league_start', 'league_win', 'league_fail', 'craft', 'currency', 'chest', 'shatter'];

function freshEngine() {
  const ac = new FakeAudioContext();
  const E = createEngine(ac);
  return { ac, E, base: ac.nodes.length };
}

// ---------------------------------------------------------------------------

test('headless: every export is a safe no-op without AudioContext', () => {
  audio.resetAudioForTests();
  assert.equal(typeof globalThis.AudioContext, 'undefined');
  audio.initAudio();
  audio.initAudio();
  for (const name of [...REQUIRED, 'no_such_sound', undefined, null, '__proto__', 'constructor']) {
    audio.sfx(name);
    audio.sfx(name, { vol: 0.5, pan: -1 });
  }
  audio.updateMusic(undefined, 0.016);
  audio.updateMusic({}, 0.016);
  audio.updateMusic({ state: 'play', enemies: [null, {}], boss: {}, player: {} }, NaN);
  assert.equal(audio.toggleMute(), true);
  assert.equal(audio.toggleMute(), false);
  assert.deepEqual({ ...audio.audioStatus(), music: null }, { ready: false, failed: false, muted: false, errors: 0, voices: 0, music: null });
});

test('all required sound names are registered', () => {
  for (const name of REQUIRED) assert.ok(SOUND_NAMES.includes(name), `missing sound "${name}"`);
});

test('a throwing AudioContext leaves audio as a no-op', () => {
  audio.resetAudioForTests();
  audio.initAudio(function Broken() { throw new Error('no device'); });
  audio.sfx('hit');
  audio.updateMusic({ state: 'play' }, 0.016);
  assert.equal(audio.audioStatus().ready, false);
  assert.equal(audio.audioStatus().failed, true);
  audio.resetAudioForTests();
});

test('engine graph is fully connected through to the destination', () => {
  const { ac } = freshEngine();
  for (const n of ac.nodes) if (n.kind !== 'destination') assert.ok(n.outs.size > 0, `${n.kind} node is not connected`);
  assert.ok(ac.destination.inputs > 0);
});

for (const name of REQUIRED) {
  test(`sound "${name}" builds a connected voice and cleans up`, () => {
    const { ac, E, base } = freshEngine();
    ac.advance(1);
    assert.equal(trigger(E, name, { vol: 1, pan: 0.4 }), true);
    const made = ac.nodes.slice(base);
    assert.ok(made.length > 1);
    if (COMMON.includes(name)) assert.ok(made.length <= 10, `${name} uses ${made.length} nodes`);
    for (const n of made) assert.ok(n.outs.size > 0, `${name}: ${n.kind} node is not connected`);
    for (const n of made) if ('startAt' in n) {
      assert.notEqual(n.startAt, null, `${name}: source never started`);
      assert.notEqual(n.stopAt, null, `${name}: source never stopped`);
    }
    assert.equal(E.voices, 1);
    ac.advance(5);
    for (const n of made) assert.equal(n.outs.size, 0, `${name}: ${n.kind} node left connected`);
    assert.equal(E.voices, 0);
    assert.equal(E.live.length, 0);
  });
}

test('unknown names, zero/NaN volume and rate-limited repeats create nothing', () => {
  const { ac, E, base } = freshEngine();
  ac.advance(1);
  for (const name of ['nope', '__proto__', 'toString', undefined]) assert.equal(trigger(E, name), false);
  assert.equal(trigger(E, 'hit', { vol: 0 }), false);
  assert.equal(trigger(E, 'hit', { vol: NaN }), false);
  assert.equal(ac.nodes.length, base);
  assert.equal(trigger(E, 'hit'), true);
  const after = ac.nodes.length;
  assert.equal(trigger(E, 'hit'), false);
  assert.equal(ac.nodes.length, after);
  ac.advance(0.05);
  assert.equal(trigger(E, 'hit'), true);
});

test('chained explosions stay within the voice caps and get quieter', () => {
  const { ac, E } = freshEngine();
  ac.advance(1);
  let played = 0, peak = 0;
  for (let i = 0; i < 60; i++) {
    for (const name of ['explode', 'clank', 'shatter', 'hit', 'shoot', 'crit', 'zap']) if (trigger(E, name)) played++;
    peak = Math.max(peak, E.voices);
    ac.advance(1 / 30);
  }
  assert.ok(played > 20);
  assert.ok(peak <= MAX_VOICES + 6, `peak voices ${peak}`);
  assert.ok(E.stats.explode.heat > 1.5, 'repeated explosions should accumulate heat');
  ac.advance(5);
  assert.equal(E.voices, 0);
});

test('voices whose ended event never fires are swept', () => {
  const { ac, E } = freshEngine();
  ac.advance(1);
  for (let i = 0; i < 40; i++) { trigger(E, 'death'); ac.currentTime += 1.1; }   // no ended events
  assert.ok(E.voices <= 2, `leaked ${E.voices} voices`);
});

const play = (over = {}) => ({
  state: 'play', paused: false, depth: 1, boss: null,
  enemies: [], player: { life: 100, sheet: { maxLife: 100 } }, ...over,
});
const pack = n => Array.from({ length: n }, () => ({ awake: true, dead: false, rarity: 'rare' }));

test('deriveMusicState tolerates garbage and tracks threat', () => {
  for (const g of [null, undefined, 5, 'x', {}, { state: 'play', enemies: 'no', boss: 3, player: null, depth: 'deep' }]) {
    const s = deriveMusicState(g);
    for (const k of ['combat', 'boss', 'danger']) assert.ok(s[k] >= 0 && s[k] <= 1);
    assert.ok(s.depth >= 1);
  }
  assert.equal(deriveMusicState(play()).combat, 0);
  const few = deriveMusicState(play({ enemies: pack(2) })).combat;
  const many = deriveMusicState(play({ enemies: pack(12) })).combat;
  assert.ok(few > 0 && many > few && many <= 1);
  assert.equal(deriveMusicState(play({ enemies: [{ awake: false }, { awake: true, dead: true }] })).combat, 0);
  assert.equal(deriveMusicState(play({ boss: { awake: true, dead: false } })).boss, 1);
  assert.equal(deriveMusicState(play({ boss: { awake: true, dead: true } })).boss, 0);
  assert.ok(deriveMusicState(play({ player: { life: 10, sheet: { maxLife: 100 } } })).danger > 0.5);
  assert.equal(deriveMusicState({ state: 'title', enemies: pack(9) }).combat, 0);
});

test('music schedules ahead, crossfades layers and does not leak nodes', () => {
  const { ac, E } = freshEngine();
  ac.advance(1);
  const music = createMusic(E);
  const persistent = ac.nodes.length;
  const dt = 1 / 60;
  const run = (seconds, g) => {
    const ms = deriveMusicState(g);
    for (let i = 0; i < seconds / dt; i++) { music.update(ms, dt); ac.advance(dt); }
    return music.levels();
  };
  const liveNotes = () => ac.nodes.slice(persistent).filter(n => n.outs.size > 0).length;

  const title = run(10, { state: 'title' });
  assert.ok(title.level > 0.5 && title.pad > 0.3 && title.perc < 0.01 && title.boss < 0.01);
  assert.ok(ac.nodes.length > persistent, 'motif notes should be scheduled');

  const calm = run(10, play());
  assert.ok(calm.perc < 0.01);
  const fight = run(1, play({ enemies: pack(10) }));
  assert.ok(fight.perc > 0.05 && fight.perc < 0.9, 'percussion fades in over seconds, not instantly');
  const fought = run(12, play({ enemies: pack(10), depth: 3 }));
  assert.ok(fought.perc > 0.8);
  const boss = run(10, play({ enemies: pack(3), boss: { awake: true, dead: false }, depth: 6,
    player: { life: 10, sheet: { maxLife: 100 } } }));
  assert.ok(boss.boss > 0.9 && boss.cutoff < 5000);
  assert.ok(liveNotes() < 80, `too many live music nodes: ${liveNotes()}`);
  const paused = run(8, play({ paused: true, enemies: pack(10) }));
  assert.ok(paused.level < 0.6 && paused.perc < 0.2 && paused.cutoff < 1000);
  const dead = run(8, { state: 'dead' });
  assert.ok(dead.level < 0.55 && dead.boss < 0.2);

  // A long stall must resume cleanly instead of scheduling in the past or bursting.
  const before = ac.nodes.length;
  ac.advance(30);
  music.update(deriveMusicState(play({ enemies: pack(10) })), 30);
  assert.ok(ac.nodes.length - before < 60);
  run(5, play({ enemies: pack(10) }));
  ac.advance(10);
  assert.equal(liveNotes(), 0, 'all scheduled notes should have disconnected');
});

test('public API drives the fake context without errors', () => {
  audio.resetAudioForTests();
  audio.initAudio({ type: 'click' });               // an event object must not be used as a constructor
  assert.equal(audio.audioStatus().ready, false);
  let ac = null;
  audio.initAudio(class extends FakeAudioContext { constructor() { super(); ac = this; } });
  audio.initAudio();
  assert.equal(audio.audioStatus().ready, true);
  ac.advance(1);

  for (const name of [...REQUIRED, 'bogus']) { audio.sfx(name); audio.sfx(name, { vol: 0.3, pan: -0.5 }); ac.advance(0.02); }
  const g = play({ enemies: pack(8), boss: { awake: true, dead: false } });
  for (let i = 0; i < 600; i++) {
    audio.updateMusic(i % 200 < 100 ? g : { state: 'title' }, 1 / 60);
    if (i % 7 === 0) audio.sfx('hit');
    if (i % 31 === 0) audio.sfx('explode', { vol: 0.6 });
    ac.advance(1 / 60);
  }
  assert.ok(audio.audioStatus().music.level > 0.3);

  assert.equal(audio.toggleMute(), true);
  const count = ac.nodes.length;
  audio.sfx('explode');
  for (let i = 0; i < 120; i++) { audio.updateMusic(g, 1 / 60); ac.advance(1 / 60); }
  assert.equal(ac.nodes.length, count, 'muted audio must not build nodes');
  assert.equal(audio.toggleMute(), false);
  for (let i = 0; i < 60; i++) { audio.updateMusic(g, 1 / 60); ac.advance(1 / 60); }
  assert.ok(ac.nodes.length > count);

  ac.advance(10);
  assert.equal(audio.audioStatus().voices, 0);
  assert.equal(audio.audioStatus().errors, 0);
  audio.resetAudioForTests();
});
