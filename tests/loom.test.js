// The endgame's rules: the pure Loom functions (threads, weaving, shards, tokens, sanitising)
// and how saves carry story and loom. Travel and thread zones in play are in travel.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/core/util.js';
import { ENEMIES } from '../src/data/enemies.js';
import {
  BASE_LEVEL, FINAL_BOSS, MAX_THREADS, MAX_TIER, PINNACLE, PINNACLE_IDS, SHARDS_NEEDED, THREAD_DROP, THREAD_MODS, THREAD_MOD_IDS, WEAVE_COST,
} from '../src/data/loom.js';
import { CAMPAIGN, HUB, PINNACLES } from '../src/data/zones.js';
import {
  addShard, addThread, canChallenge, canFaceKhaos, canWeave, emptyLoom, payChallenge, pinnacleZone, recordPinnacleKill, removeThread,
  rollThread, sanitizeLoom, shardSources, threadEffect, threadLevel, threadZone, tierCounts, weave,
} from '../src/systems/loom.js';
import { createGame } from '../src/game/game.js';
import { newPlayer, parseSave, serializeGame } from '../src/game/state.js';

const deepFreeze = o => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); }
  return o;
};
const THREAD_ZONE_IDS = CAMPAIGN.filter(z => z.layout !== 'arena').map(z => z.id);
const ARENA_IDS = CAMPAIGN.filter(z => z.layout === 'arena').map(z => z.id);
let uid = 0;
const thread = (tier, mods = [], zone = THREAD_ZONE_IDS[0]) => ({ id: `x${uid++}`, tier, zone, mods });
const loomWith = (threads, extra = {}) => deepFreeze({ ...emptyLoom(), opened: true, threads, ...extra });
function newGame({ opened = true, cleared = CAMPAIGN.length } = {}) {
  const g = createGame(newPlayer());
  g.state = 'play';
  const p = g.player;
  p.heralds = { bronze: false, storm: false, cinder: false };
  p.story = { reached: Math.min(cleared, CAMPAIGN.length - 1), cleared, at: CAMPAIGN[0].id };
  p.loom = { ...p.loom, opened };
  return g;
}

// ---------- threads ----------

test('data: tiers, modifiers and pinnacle shard ranges are consistent', () => {
  assert.ok(MAX_TIER >= 2 && WEAVE_COST >= 2 && SHARDS_NEEDED >= 1 && MAX_THREADS >= WEAVE_COST);
  assert.equal(BASE_LEVEL, CAMPAIGN[CAMPAIGN.length - 1].level, 'threads start where the campaign ends');
  assert.ok(THREAD_MOD_IDS.length >= 3);
  for (const id of THREAD_MOD_IDS) {
    const m = THREAD_MODS[id];
    assert.ok(m.name && m.desc && m.reward > 0, id);
    assert.ok(Object.keys(m.scale).length > 0);
    for (const k of Object.keys(m.scale)) {
      assert.ok(['life', 'dmg', 'speed', 'density'].includes(k), `${id}: unknown scale ${k}`);
      assert.ok(m.scale[k] > 1, `${id}: a modifier makes the zone harder`);
    }
  }
  assert.equal(PINNACLE_IDS.length, 4);
  assert.ok(!PINNACLE_IDS.includes(FINAL_BOSS));
  let lastLo = 0;
  for (const id of PINNACLE_IDS) {
    const [lo, hi] = PINNACLE[id].tiers;
    assert.ok(ENEMIES[id] && ENEMIES[id].ai === 'boss' && PINNACLES[id], id);
    assert.ok(PINNACLE[id].name && PINNACLE[id].shard);
    assert.ok(Number.isInteger(lo) && Number.isInteger(hi) && lo >= 1 && lo <= hi && hi <= MAX_TIER, `${id}: tiers ${lo}–${hi}`);
    assert.ok(lo >= lastLo, 'later pinnacles need higher threads');
    lastLo = lo;
  }
  assert.ok(PINNACLES[FINAL_BOSS]);
  assert.ok(THREAD_DROP.normal < THREAD_DROP.magic && THREAD_DROP.magic < THREAD_DROP.rare && THREAD_DROP.rare < 1);
});

test('rollThread yields a well-formed thread of a clamped tier', () => {
  const rng = mulberry32(7), ids = new Set(), modCounts = new Set();
  for (let i = 0; i < 400; i++) {
    const tier = 1 + (i % MAX_TIER);
    const t = rollThread(tier, rng);
    assert.deepEqual(Object.keys(t).sort(), ['id', 'mods', 'tier', 'zone']);
    assert.equal(t.tier, tier);
    assert.ok(THREAD_ZONE_IDS.includes(t.zone), `zone ${t.zone}`);
    assert.ok(t.mods.length <= 3 && new Set(t.mods).size === t.mods.length && t.mods.every(m => THREAD_MOD_IDS.includes(m)));
    ids.add(t.id); modCounts.add(t.mods.length);
  }
  assert.equal(ids.size, 400, 'ids are unique');
  assert.ok(modCounts.has(0) && modCounts.has(3), 'threads range from plain to triple-modified');
  for (const [given, want] of [[0, 1], [-3, 1], [NaN, 1], [undefined, 1], [2.9, 2], [MAX_TIER + 5, MAX_TIER], [Infinity, MAX_TIER]]) {
    assert.equal(rollThread(given).tier, want, `tier ${given}`);
  }
  // higher tiers roll more modifiers on average; the same rng stream rolls the same thread
  const avg = tier => { const r = mulberry32(3); let n = 0; for (let i = 0; i < 600; i++) n += rollThread(tier, r).mods.length; return n / 600; };
  assert.ok(avg(MAX_TIER) > avg(1));
  const a = rollThread(4, mulberry32(11)), b = rollThread(4, mulberry32(11));
  assert.deepEqual([a.tier, a.zone, a.mods], [b.tier, b.zone, b.mods]);
  assert.ok(!THREAD_ZONE_IDS.some(id => ARENA_IDS.includes(id)), 'boss arenas are never rolled');
});

test('threadEffect multiplies modifier scales and adds their rewards', () => {
  const plain = threadEffect(thread(1));
  assert.deepEqual(plain.scale, { life: 1, dmg: 1, speed: 1, density: 1 });
  assert.ok(plain.reward > 0);
  assert.ok(threadEffect(thread(5)).reward > plain.reward, 'higher tiers pay more');
  for (const id of THREAD_MOD_IDS) {
    const fx = threadEffect(thread(1, [id]));
    assert.equal(fx.reward, plain.reward + THREAD_MODS[id].reward);
    for (const k of Object.keys(plain.scale)) assert.equal(fx.scale[k], THREAD_MODS[id].scale[k] || 1, `${id}.${k}`);
  }
  const all = threadEffect(thread(1, THREAD_MOD_IDS));
  for (const k of Object.keys(plain.scale)) {
    const want = THREAD_MOD_IDS.reduce((n, id) => n * (THREAD_MODS[id].scale[k] || 1), 1);
    assert.ok(Math.abs(all.scale[k] - want) < 1e-9, k);
  }
  assert.deepEqual(threadEffect(thread(1, ['nope', 'bogus'])), plain, 'unknown modifiers are ignored');
});

test('threadZone reopens a campaign zone at level 30 + tier, carrying the thread', () => {
  for (const base of CAMPAIGN.filter(z => THREAD_ZONE_IDS.includes(z.id))) {
    const frozen = deepFreeze({ ...base });
    const t = deepFreeze(thread(4, ['stout'], base.id));
    const zone = threadZone(t);
    assert.deepEqual(base, frozen);
    assert.equal(zone.id, `thread:${base.id}`);
    assert.notEqual(zone.id, base.id);
    assert.equal(zone.level, BASE_LEVEL + 4);
    assert.equal(zone.level, threadLevel(t));
    assert.ok(zone.name.includes(base.name) && zone.name !== base.name);
    assert.deepEqual([zone.layout, zone.pack, zone.packs, zone.boss, zone.guardian], [base.layout, base.pack, base.packs, base.boss, base.guardian]);
    assert.deepEqual([zone.ascend, zone.finale, zone.intro, zone.act], [false, false, null, 4], 'no story rewards a second time');
    assert.deepEqual(zone.thread, { tier: 4, mods: ['stout'], ...threadEffect(t) });
    assert.ok(!CAMPAIGN.includes(zone));
  }
  assert.equal(threadZone(thread(2, [], 'nowhere')).id, `thread:${CAMPAIGN[0].id}`, 'an unknown zone falls back to the first');
  assert.equal(threadLevel(thread(99)), BASE_LEVEL + MAX_TIER);
});

test('addThread respects the cap and never mutates', () => {
  const empty = deepFreeze(emptyLoom());
  const t = thread(1);
  const one = addThread(empty, t);
  assert.deepEqual(empty.threads, []);
  assert.deepEqual(one.threads, [t]);
  const full = loomWith(Array.from({ length: MAX_THREADS }, () => thread(1)));
  assert.equal(addThread(full, thread(1)), full, 'a full loom takes no more');
  assert.equal(full.threads.length, MAX_THREADS);
  const less = removeThread(full, full.threads[3].id);
  assert.equal(less.threads.length, MAX_THREADS - 1);
  assert.equal(removeThread(full, 'nope').threads.length, MAX_THREADS);
  assert.equal(addThread(less, t).threads.length, MAX_THREADS);
  assert.deepEqual(tierCounts(loomWith([thread(1), thread(3), thread(1)])), { 1: 2, 3: 1 });
  assert.deepEqual(tierCounts(empty), {});
});

// ---------- weaving ----------

test('weaving needs three threads of one tier and yields one of the next', () => {
  for (let tier = 1; tier < MAX_TIER; tier++) {
    const keep = [thread(tier === 1 ? 2 : 1), thread(MAX_TIER)];
    const few = loomWith([...keep, ...Array.from({ length: WEAVE_COST - 1 }, () => thread(tier))]);
    assert.equal(canWeave(few, tier), false);
    assert.equal(weave(few, tier), few, 'too few threads: the same loom comes back');

    const spare = thread(tier, ['swift', 'stout', 'mighty']);
    const loom = loomWith([...keep, ...Array.from({ length: WEAVE_COST }, () => thread(tier)), spare]);
    assert.equal(canWeave(loom, tier), true);
    const before = JSON.stringify(loom);
    const out = weave(loom, tier, mulberry32(tier));
    assert.equal(JSON.stringify(loom), before, 'the input loom is untouched');
    assert.notEqual(out, loom);
    assert.equal(out.threads.length, loom.threads.length - WEAVE_COST + 1);
    const made = out.threads.filter(t => !loom.threads.includes(t));
    assert.equal(made.length, 1);
    assert.equal(made[0].tier, tier + 1);
    assert.ok(THREAD_ZONE_IDS.includes(made[0].zone));
    for (const t of keep) assert.ok(out.threads.includes(t), 'other tiers are kept');
    assert.ok(out.threads.includes(spare), 'the plainest threads are spent first');
    assert.deepEqual([out.shards, out.tokens, out.opened], [loom.shards, loom.tokens, loom.opened]);
  }
});

test('nothing is woven above the highest tier', () => {
  const top = loomWith(Array.from({ length: WEAVE_COST * 2 }, () => thread(MAX_TIER)));
  assert.equal(canWeave(top, MAX_TIER), false);
  assert.equal(weave(top, MAX_TIER), top);
  assert.equal(canWeave(top, MAX_TIER + 1), false);
  // weaving all the way up from tier 1 ends at exactly one thread of the top tier
  let loom = loomWith(Array.from({ length: MAX_THREADS }, () => thread(MAX_TIER - 1)));
  for (let guard = 0; guard < 100 && canWeave(loom, MAX_TIER - 1); guard++) loom = weave(loom, MAX_TIER - 1);
  assert.ok(loom.threads.every(t => t.tier <= MAX_TIER));
  assert.equal(loom.threads.filter(t => t.tier === MAX_TIER).length, Math.floor(MAX_THREADS / WEAVE_COST));
  for (const junk of [0, -1, 1.5, 'x', NaN, undefined]) assert.equal(weave(loom, junk), loom, `tier ${junk}`);
});

// ---------- shards, tokens, challenges ----------

test('shardSources follow the tier ranges; shards are counted per pinnacle', () => {
  for (let tier = 0; tier <= MAX_TIER + 1; tier++) {
    const want = PINNACLE_IDS.filter(id => tier >= PINNACLE[id].tiers[0] && tier <= PINNACLE[id].tiers[1]);
    assert.deepEqual(shardSources(tier), want, `tier ${tier}`);
  }
  assert.deepEqual(shardSources(1), [], 'the first threads lead nowhere yet');
  for (const id of PINNACLE_IDS) assert.ok(shardSources(PINNACLE[id].tiers[0]).includes(id) && shardSources(PINNACLE[id].tiers[1]).includes(id));

  const empty = deepFreeze(emptyLoom());
  assert.deepEqual(Object.keys(empty.shards), PINNACLE_IDS);
  const one = addShard(empty, PINNACLE_IDS[0]);
  assert.equal(empty.shards[PINNACLE_IDS[0]], 0);
  assert.equal(one.shards[PINNACLE_IDS[0]], 1);
  assert.equal(one.shards[PINNACLE_IDS[1]], 0);
  for (const junk of [FINAL_BOSS, 'nope', undefined]) assert.equal(addShard(empty, junk), empty, String(junk));
  let many = empty;
  for (let i = 0; i < 150; i++) many = addShard(many, PINNACLE_IDS[0]);
  assert.ok(many.shards[PINNACLE_IDS[0]] >= SHARDS_NEEDED && many.shards[PINNACLE_IDS[0]] < 150, 'shards are capped');
});

test('a pinnacle costs four of its own shards, paid exactly', () => {
  for (const id of PINNACLE_IDS) {
    const other = PINNACLE_IDS.find(o => o !== id);
    let loom = deepFreeze({ ...emptyLoom(), opened: true, shards: { ...emptyLoom().shards, [other]: SHARDS_NEEDED * 2 } });
    for (let n = 0; n < SHARDS_NEEDED; n++) {
      assert.equal(canChallenge(loom, id), false, `${id} with ${n} shards`);
      assert.equal(payChallenge(loom, id), null);
      loom = deepFreeze(addShard(loom, id));
    }
    loom = deepFreeze(addShard(loom, id)); // one to spare
    assert.equal(canChallenge(loom, id), true);
    const paid = payChallenge(loom, id);
    assert.equal(loom.shards[id], SHARDS_NEEDED + 1, 'the input loom is untouched');
    assert.equal(paid.shards[id], 1);
    assert.equal(paid.shards[other], SHARDS_NEEDED * 2, 'other shards are not spent');
    assert.equal(canChallenge(paid, id), false);
    assert.equal(pinnacleZone(id), PINNACLES[id]);
  }
  const rich = deepFreeze({ ...emptyLoom(), shards: Object.fromEntries(PINNACLE_IDS.map(id => [id, 50])) });
  for (const junk of ['nope', '__proto__', 'constructor', 'toString', undefined, null, 7]) {
    assert.equal(canChallenge(rich, junk), false, String(junk));
    assert.equal(payChallenge(rich, junk), null);
  }
  for (const junk of ['nope', HUB.id, undefined, null, 7]) assert.equal(pinnacleZone(junk), null, String(junk));
});

test('Khaos needs all four tokens and consumes them', () => {
  let loom = deepFreeze({ ...emptyLoom(), shards: Object.fromEntries(PINNACLE_IDS.map(id => [id, 50])) });
  assert.equal(canFaceKhaos(loom), false);
  assert.equal(payChallenge(loom, FINAL_BOSS), null, 'shards do not buy the last fight');
  for (const [i, id] of PINNACLE_IDS.entries()) {
    assert.equal(canFaceKhaos(loom), false, `${i} tokens`);
    assert.equal(payChallenge(loom, FINAL_BOSS), null);
    const next = recordPinnacleKill(loom, id);
    assert.deepEqual(loom.tokens.length, i, 'the input loom is untouched');
    loom = deepFreeze(next);
    assert.deepEqual(recordPinnacleKill(loom, id).tokens, loom.tokens, 'a repeat kill earns no second token');
    assert.deepEqual(recordPinnacleKill(loom, id).slain, loom.slain);
  }
  assert.deepEqual(loom.tokens, PINNACLE_IDS);
  assert.deepEqual(loom.slain, PINNACLE_IDS);
  assert.equal(canFaceKhaos(loom), true);
  const paid = payChallenge(loom, FINAL_BOSS);
  assert.deepEqual(paid.tokens, []);
  assert.deepEqual(paid.shards, loom.shards, 'tokens, not shards, are the price');
  assert.deepEqual(paid.slain, PINNACLE_IDS, 'the record of kills is kept');
  assert.equal(loom.tokens.length, 4);
  assert.equal(payChallenge(paid, FINAL_BOSS), null, 'the tokens must be earned again');
  const after = recordPinnacleKill(paid, FINAL_BOSS);
  assert.deepEqual(after.tokens, [], 'Khaos gives no token');
  assert.ok(after.slain.includes(FINAL_BOSS));
  assert.deepEqual(recordPinnacleKill(paid, PINNACLE_IDS[0]).tokens, [PINNACLE_IDS[0]], 'a spent token can be won back');
});

// ---------- untrusted data ----------

test('sanitizeLoom rebuilds from junk and hostile input without trusting any of it', () => {
  for (const junk of [null, undefined, 0, 7, 'loom', true, [], [1, 2], () => {}, { threads: 'many', shards: 5, tokens: {}, slain: 'all' }]) {
    const out = sanitizeLoom(junk);
    assert.deepEqual({ ...out, opened: false }, emptyLoom(), String(JSON.stringify(junk)));
  }
  const zone = THREAD_ZONE_IDS[2];
  const hostile = JSON.parse(`{
    "__proto__": { "opened": true, "threads": [{ "tier": 9, "zone": "${zone}", "mods": [] }] },
    "opened": "yes",
    "threads": [
      { "id": "<script>", "tier": 1e9, "zone": "${zone}", "mods": ["stout", "stout", "nope", "__proto__", "swift", "mighty", "teeming", 7, null] },
      { "tier": -4, "zone": "${zone}", "mods": "all" },
      { "tier": "3", "zone": "${zone}", "__proto__": { "tier": 10 } },
      { "tier": 2, "zone": "${ARENA_IDS[0]}" }, { "tier": 2, "zone": "__proto__" }, { "tier": 2, "zone": "constructor" }, { "tier": 2, "zone": "${HUB.id}" },
      { "tier": 2, "zone": "thread:${zone}" }, { "tier": 2 }, null, 5, "thread", [], { "tier": 5, "zone": ["${zone}"] }
    ],
    "shards": { "typhon": 1e9, "kronos": -5, "moirai": "3", "nyx": null, "khaos": 9, "constructor": 4, "__proto__": { "nyx": 50 } },
    "tokens": ["nyx", "nyx", "khaos", "constructor", "__proto__", 7, null, "typhon", ["kronos"]],
    "slain": ["khaos", "typhon", "typhon", "zeus", "toString", {}]
  }`);
  const before = JSON.stringify(hostile);
  const out = sanitizeLoom(hostile);
  assert.equal(JSON.stringify(hostile), before, 'the input is not modified');
  assert.equal(Object.getPrototypeOf(out), Object.prototype);
  assert.deepEqual(Object.keys(out).sort(), ['opened', 'shards', 'slain', 'threads', 'tokens']);
  assert.equal(out.opened, true);
  assert.deepEqual(out.threads.map(t => [t.tier, t.zone, t.mods]), [
    [MAX_TIER, zone, ['stout', 'swift', 'mighty']],
    [1, zone, []],
    [3, zone, []],
  ], 'tiers are clamped, zones must be real thread zones, modifiers known, distinct and at most three');
  assert.equal(new Set(out.threads.map(t => t.id)).size, out.threads.length);
  for (const t of out.threads) {
    assert.ok(/^\w+$/.test(t.id), 'ids are regenerated');
    assert.deepEqual(Object.keys(t).sort(), ['id', 'mods', 'tier', 'zone']);
    assert.ok(threadZone(t).level > BASE_LEVEL && Number.isFinite(threadEffect(t).reward));
  }
  assert.deepEqual(Object.keys(out.shards), PINNACLE_IDS);
  assert.ok(out.shards.typhon >= SHARDS_NEEDED && out.shards.typhon < 1000, 'shard counts are capped');
  assert.deepEqual([out.shards.kronos, out.shards.moirai, out.shards.nyx], [0, 3, 0], 'inherited counts are ignored');
  assert.deepEqual(out.tokens, ['typhon', 'nyx'], 'tokens are known, distinct and never Khaos');
  assert.deepEqual(out.slain, ['typhon', FINAL_BOSS]);
  assert.equal({}.opened, undefined, 'nothing leaked onto Object.prototype');
  assert.equal({}.nyx, undefined);

  const flood = sanitizeLoom({ threads: Array.from({ length: 5000 }, () => ({ tier: 2, zone, mods: [] })), shards: { typhon: NaN, kronos: Infinity, moirai: 2.9 } });
  assert.equal(flood.threads.length, MAX_THREADS);
  assert.deepEqual([flood.shards.typhon, flood.shards.kronos, flood.shards.moirai], [0, 0, 2]);
  assert.equal(flood.opened, false);
  // a clean loom survives unchanged apart from fresh ids
  const clean = loomWith([thread(3, ['fated']), thread(7, [], THREAD_ZONE_IDS[5])], { tokens: ['kronos'], slain: ['kronos'], shards: { typhon: 1, kronos: 0, moirai: 4, nyx: 2 } });
  const back = sanitizeLoom(JSON.parse(JSON.stringify(clean)));
  assert.deepEqual({ ...back, threads: back.threads.map(t => ({ ...t, id: 0 })) }, { ...clean, threads: clean.threads.map(t => ({ ...t, id: 0 })) });
});

test('saves carry story and loom, and the loader sanitises both', () => {
  const g = newGame();
  const p = g.player;
  p.loom = { ...loomWith([thread(2, ['swift']), thread(5)]), shards: { typhon: 3, kronos: 0, moirai: 0, nyx: 1 }, tokens: ['typhon'], slain: ['typhon'] };
  p.story = { reached: 16, cleared: CAMPAIGN.length, at: HUB.id };
  const data = JSON.parse(JSON.stringify(serializeGame(g)));
  const save = parseSave(data);
  assert.equal(save.zone, HUB.id, 'with the Loom open you wake there');
  assert.deepEqual(save.player.story, p.story);
  assert.deepEqual(save.player.loom.threads.map(t => [t.tier, t.zone, t.mods]), p.loom.threads.map(t => [t.tier, t.zone, t.mods]));
  assert.deepEqual([save.player.loom.shards, save.player.loom.tokens, save.player.loom.slain, save.player.loom.opened], [p.loom.shards, ['typhon'], ['typhon'], true]);

  const load = (story, loom) => parseSave({ ...data, story, loom });
  // the Loom cannot be open before the campaign is finished, and then the hub is no place to wake
  const early = load({ reached: 4, cleared: 4, at: HUB.id }, { ...data.loom, opened: true });
  assert.equal(early.player.loom.opened, false);
  assert.equal(early.zone, CAMPAIGN[4].id);
  assert.equal(load({ reached: 16, cleared: CAMPAIGN.length, at: HUB.id }, { opened: false }).zone, CAMPAIGN[16].id);
  // story: counts are clamped and `at` must be somewhere already reached
  assert.deepEqual(load({ reached: 3, cleared: 2, at: CAMPAIGN[1].id }, null).player.story, { reached: 3, cleared: 2, at: CAMPAIGN[1].id });
  assert.equal(load({ reached: 3, cleared: 2, at: CAMPAIGN[9].id }, null).zone, CAMPAIGN[3].id, 'a zone not yet reached');
  assert.equal(load({ reached: 2, cleared: 5, at: CAMPAIGN[5].id }, null).zone, CAMPAIGN[5].id, 'the zone after the last cleared one is open');
  for (const at of [`thread:${CAMPAIGN[1].id}`, PINNACLES.typhon.id, '__proto__', 'constructor', 7, null, undefined, {}]) {
    assert.equal(load({ reached: 3, cleared: 3, at }, null).zone, CAMPAIGN[3].id, `at ${String(at)}`);
  }
  const wild = load({ reached: 1e9, cleared: -7, at: CAMPAIGN[0].id }, null).player.story;
  assert.deepEqual(wild, { reached: CAMPAIGN.length - 1, cleared: 0, at: CAMPAIGN[0].id });
  const over = load({ reached: 2.7, cleared: 1e9, at: 'x' }, null).player.story;
  assert.deepEqual(over, { reached: 2, cleared: CAMPAIGN.length, at: CAMPAIGN[CAMPAIGN.length - 1].id });
  for (const junk of [null, undefined, 'done', 5, [], [3, 3], { reached: 'far', cleared: NaN, at: 3 }]) {
    const s = load(junk, junk);
    assert.deepEqual(s.player.story, { reached: 0, cleared: 0, at: CAMPAIGN[0].id }, String(JSON.stringify(junk)));
    assert.deepEqual(s.player.loom, emptyLoom());
    assert.equal(s.zone, CAMPAIGN[0].id);
  }
  const fresh = newPlayer();
  assert.deepEqual(fresh.story, { reached: 0, cleared: 0, at: CAMPAIGN[0].id });
  assert.deepEqual(fresh.loom, emptyLoom());
});
