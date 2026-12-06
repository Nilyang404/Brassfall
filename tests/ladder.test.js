import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN } from '../src/data/zones.js';
import { LADDER_KEY, MAX_ENTRIES, MAX_NAME, PROFILE_KEY } from '../src/data/ladder.js';
import {
  addRunDeath, addRunTime, cleanName, entryFromPlayer, formatDuration, newRun, noteThreadTier, noteZeusKill,
  rankEntries, runSignature, sanitizeEntries, sanitizeEntry, sanitizeRun, upsertEntry,
} from '../src/systems/ladder.js';
import { createLadder, loadProfile, localLadder, remoteLadder, saveProfile } from '../src/core/ladderStore.js';
import { newPlayer, parseSave, serializeGame } from '../src/game/state.js';
import { createGame, enterZone, update } from '../src/game/game.js';

const DONE = CAMPAIGN.length;
const entry = (id, over = {}) => ({
  id, name: 'Kadmos', classId: 'hoplite', ascendancy: null, level: 10, cleared: 3, bestTier: 0, pinnacles: 0,
  khaos: false, deaths: 0, time: 600, zeusTime: null, updatedAt: 1, ...over,
});
const fakeStorage = (seed = {}) => {
  const map = new Map(Object.entries(seed));
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => { map.set(k, String(v)); }, map };
};

test('a run record tracks time, deaths, thread tier and the Zeus kill without mutating', () => {
  const run = newRun(1000, () => 0.5);
  assert.match(run.id, /^[a-z0-9]{6,24}$/);
  const later = noteZeusKill(noteThreadTier(addRunDeath(addRunTime(run, 12.5)), 4));
  assert.deepEqual({ ...later, id: 0 }, { id: 0, time: 12.5, deaths: 1, bestTier: 4, zeusTime: 12 });
  assert.deepEqual({ ...run, id: 0 }, { id: 0, time: 0, deaths: 0, bestTier: 0, zeusTime: null });
  assert.equal(noteZeusKill(addRunTime(later, 100)).zeusTime, 12, 'only the first kill counts');
  assert.equal(noteThreadTier(later, 2), later, 'a lower tier changes nothing');
  assert.equal(addRunTime(run, -5), run);
});

test('sanitizeRun rejects hostile data and clamps the rest', () => {
  for (const bad of [null, 5, [], {}, { id: '../x' }, { id: 'ab' }, { id: '__proto__' }]) {
    const run = sanitizeRun(bad, 1, () => 0);
    assert.equal(run.time, 0);
    assert.match(run.id, /^[a-z0-9]{6,24}$/);
  }
  const run = sanitizeRun({ id: 'rabc123', time: 1e99, deaths: -4, bestTier: 99, zeusTime: 50 });
  assert.equal(run.deaths, 0);
  assert.equal(run.bestTier, 10);
  assert.equal(run.zeusTime, 50);
  assert.equal(sanitizeRun({ id: 'rabc123', time: 10, zeusTime: 500 }).zeusTime, null, 'a kill later than the clock is not believed');
  assert.equal(sanitizeRun({ id: 'rabc123', time: NaN, zeusTime: 'x' }).time, 0);
});

test('cleanName strips markup and control characters and limits length', () => {
  assert.equal(cleanName('  <b>Kad\u0000mos</b>   the  Bold '), 'bKadmos/b the Bo');
  assert.equal([...cleanName('誓'.repeat(40))].length, MAX_NAME);
  assert.equal(cleanName(42), '');
});

test('sanitizeEntry validates every field and drops impossible claims', () => {
  assert.equal(sanitizeEntry(null), null);
  assert.equal(sanitizeEntry(entry('ok12345', { classId: 'constructor' })), null);
  assert.equal(sanitizeEntry(entry('bad id!')), null);
  const early = sanitizeEntry(entry('early123', { cleared: 3, bestTier: 9, pinnacles: 4, khaos: true, zeusTime: 30, ascendancy: 'amazon', level: 1e9 }));
  assert.deepEqual([early.bestTier, early.pinnacles, early.khaos, early.zeusTime, early.ascendancy, early.level], [0, 0, false, null, null, 100]);
  const late = sanitizeEntry(entry('late1234', { cleared: DONE, bestTier: 9, pinnacles: 4, khaos: true, zeusTime: 900, ascendancy: 'spartiate' }));
  assert.deepEqual([late.bestTier, late.pinnacles, late.khaos, late.zeusTime, late.ascendancy], [9, 4, true, 900, 'spartiate']);
  assert.equal(sanitizeEntry(entry('late1234', { cleared: DONE, pinnacles: 3, khaos: true })).khaos, false);
  assert.deepEqual(sanitizeEntries([entry('aaaaaa1'), 'junk', { id: 1 }]).length, 1);
  assert.deepEqual(sanitizeEntries('nope'), []);
});

test('boards rank by progress, by deathless progress and by time to Zeus', () => {
  const list = [
    entry('zones05', { cleared: 5, level: 12 }),
    entry('zones05b', { cleared: 5, level: 12, time: 300 }),
    entry('tier0007', { cleared: DONE, level: 34, bestTier: 7, zeusTime: 4000, deaths: 3 }),
    entry('khaos001', { cleared: DONE, level: 40, bestTier: 5, pinnacles: 4, khaos: true, zeusTime: 5000, deaths: 9 }),
    entry('speedy01', { cleared: DONE, level: 30, zeusTime: 2500, classId: 'hunter' }),
  ].map(sanitizeEntry);
  assert.deepEqual(rankEntries(list, 'progress').map(r => r.entry.id), ['khaos001', 'tier0007', 'speedy01', 'zones05b', 'zones05']);
  assert.deepEqual(rankEntries(list, 'progress').map(r => r.rank), [1, 2, 3, 4, 5]);
  assert.deepEqual(rankEntries(list, 'deathless').map(r => r.entry.id), ['speedy01', 'zones05b', 'zones05']);
  assert.deepEqual(rankEntries(list, 'speed').map(r => r.entry.id), ['speedy01', 'tier0007', 'khaos001']);
  assert.deepEqual(rankEntries(list, 'progress', 'hunter').map(r => r.entry.id), ['speedy01']);
  assert.equal(rankEntries(list, '__proto__').length, 5, 'an unknown board falls back to progress');
});

test('upsertEntry replaces a run, ignores junk and keeps the best when full', () => {
  const a = [sanitizeEntry(entry('first001'))];
  const b = upsertEntry(a, entry('first001', { level: 20 }));
  assert.equal(b.length, 1);
  assert.equal(b[0].level, 20);
  assert.equal(a[0].level, 10, 'the old list is untouched');
  assert.equal(upsertEntry(a, { id: 'x' }), a);
  let full = [];
  for (let i = 0; i < MAX_ENTRIES; i++) full = upsertEntry(full, entry(`fill${String(i).padStart(4, '0')}`, { level: 50 }));
  const weak = upsertEntry(full, entry('weakling', { level: 1, cleared: 0 }));
  assert.equal(weak.length, MAX_ENTRIES);
  assert.ok(!weak.some(e => e.id === 'weakling'));
  const strong = upsertEntry(full, entry('strong01', { level: 99, cleared: 9 }));
  assert.ok(strong.some(e => e.id === 'strong01'));
});

test('an entry is built from the player and the signature changes with progress', () => {
  const p = newPlayer('mystes');
  const before = runSignature(p);
  const e = entryFromPlayer(p, ' Pythia ', 77);
  assert.deepEqual([e.id, e.name, e.classId, e.level, e.cleared, e.updatedAt], [p.run.id, 'Pythia', 'mystes', 1, 0, 77]);
  p.level = 2;
  assert.notEqual(runSignature(p), before);
});

test('the run is saved with the character and the clock runs during play', () => {
  const g = createGame(newPlayer('hunter'));
  g.state = 'play';
  enterZone(g, CAMPAIGN[0]);
  const id = g.player.run.id;
  for (let i = 0; i < 33; i++) update(g, 1 / 30);
  assert.ok(Math.abs(g.player.run.time - 1.1) < 1e-6);
  const back = parseSave(JSON.parse(JSON.stringify(serializeGame(g))));
  assert.equal(back.player.run.id, id);
  assert.ok(back.player.run.time >= 1);
  const raw = { ...serializeGame(g), run: { id: '<script>' } };
  assert.match(parseSave(raw).player.run.id, /^[a-z0-9]{6,24}$/);
});

test('the local ladder stores, merges and survives corrupt storage', async () => {
  const storage = fakeStorage({ [LADDER_KEY]: '{not json' });
  const ladder = localLadder(storage);
  assert.deepEqual(await ladder.list(), []);
  await ladder.submit(entry('first001'));
  const after = await ladder.submit(entry('second01', { level: 30 }));
  assert.equal(after.length, 2);
  assert.equal((await localLadder(storage).list()).length, 2);
  const broken = localLadder({ getItem: () => null, setItem: () => { throw new Error('quota'); } });
  await assert.rejects(broken.submit(entry('first001')), /could not be saved/);
  assert.equal(createLadder(storage, '').kind, 'local');
});

test('the remote ladder speaks the envelope and trusts nothing it receives', async () => {
  assert.throws(() => remoteLadder('http://plain.example'), /https/);
  const calls = [];
  const reply = body => async (url, init) => { calls.push([url, init.method, init.body]); return { ok: true, json: async () => body }; };
  const ok = remoteLadder('https://ladder.example/api', reply({ success: true, data: [entry('remote01'), { id: 'x' }], error: null }));
  assert.deepEqual((await ok.list()).map(e => e.id), ['remote01']);
  await ok.submit(entry('mine0001'));
  assert.equal(calls[1][1], 'POST');
  assert.equal(JSON.parse(calls[1][2]).entry.id, 'mine0001');
  await assert.rejects(ok.submit({ id: 'x' }), /not valid/);
  const refused = remoteLadder('https://ladder.example/api', reply({ success: false, data: null, error: 'Slow down' }));
  await assert.rejects(refused.list(), /Slow down/);
  const down = remoteLadder('https://ladder.example/api', async () => ({ ok: false, status: 503, json: async () => ({}) }));
  await assert.rejects(down.list(), /503/);
  assert.equal(createLadder(fakeStorage(), 'https://ladder.example/api').kind, 'remote');
});

test('the profile name is cleaned on the way in and out', () => {
  const storage = fakeStorage({ [PROFILE_KEY]: JSON.stringify({ name: '<i>Orpheus</i>' }) });
  assert.equal(loadProfile(storage).name, 'iOrpheus/i');
  assert.equal(saveProfile({ name: '  Eurydike  ' }, storage).name, 'Eurydike');
  assert.equal(loadProfile(storage).name, 'Eurydike');
  assert.equal(loadProfile(fakeStorage({ [PROFILE_KEY]: '[1,2' })).name, '');
});

test('durations read as m:ss and h:mm:ss', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(75.9), '1:15');
  assert.equal(formatDuration(3723), '1:02:03');
});
