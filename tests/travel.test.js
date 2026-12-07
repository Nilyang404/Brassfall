// Travel and the endgame in play: unlocking zones, walking threads, what clearing a thread or a
// pinnacle arena pays, thread drops, and how a thread's modifiers change its monsters.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES } from '../src/data/enemies.js';
import { BASE_LEVEL, FINAL_BOSS, MAX_THREADS, MAX_TIER, PINNACLE_IDS, SHARDS_NEEDED, THREAD_MOD_IDS } from '../src/data/loom.js';
import { CAMPAIGN, HUB, LAYOUTS, PINNACLES, THREAD_PACKS } from '../src/data/zones.js';
import { addShard, addThread, shardSources, threadEffect, threadZone } from '../src/systems/loom.js';
import { killEnemy } from '../src/game/combat.js';
import { createGame, enterZone } from '../src/game/game.js';
import { rollThreadDrop } from '../src/game/progress.js';
import { spawnEnemy } from '../src/game/spawn.js';
import { newPlayer } from '../src/game/state.js';
import { challenge, isUnlocked, runThread, travelTo, unlockedCount, weaveThreads } from '../src/game/travel.js';

const THREAD_ZONE_IDS = CAMPAIGN.filter(z => z.layout !== 'arena').map(z => z.id);
let uid = 0;
const thread = (tier, mods = [], zone = THREAD_ZONE_IDS[0]) => ({ id: `x${uid++}`, tier, zone, mods });
const endFight = g => g.boss || g.enemies.find(e => e.guardian);

/** Run `fn` with Math.random pinned to one value, so drop rolls are certain. */
function withRandom(value, fn) {
  const real = Math.random;
  Math.random = () => value;
  try { return fn(); } finally { Math.random = real; }
}

function newGame({ opened = true, cleared = CAMPAIGN.length } = {}) {
  const g = createGame(newPlayer());
  g.state = 'play';
  const p = g.player;
  p.heralds = { bronze: false, storm: false, cinder: false };
  p.story = { reached: Math.min(cleared, CAMPAIGN.length - 1), cleared, at: CAMPAIGN[0].id };
  p.loom = { ...p.loom, opened };
  return g;
}

// ---------- travel ----------

test('travel refuses zones not yet reached and the Loom until it is yours', () => {
  const g = newGame({ opened: false, cleared: 0 });
  const p = g.player;
  enterZone(g, CAMPAIGN[0], { quiet: true });
  assert.equal(unlockedCount(p), 1);
  const refused = id => { const why = travelTo(g, id); assert.ok(typeof why === 'string' && why.length > 0, `travel to ${String(id)}`); assert.equal(g.zone, CAMPAIGN[0]); };
  for (const id of [CAMPAIGN[1].id, CAMPAIGN[16].id, HUB.id, PINNACLES.typhon.id, `thread:${CAMPAIGN[0].id}`, 'nowhere', '__proto__', undefined, null, 5]) refused(id);
  assert.equal(travelTo(g, CAMPAIGN[0].id), null, 'the first zone is always open');

  p.story = { ...p.story, cleared: 3 };
  assert.equal(unlockedCount(p), 4, 'everything cleared, plus the next');
  assert.ok(isUnlocked(p, CAMPAIGN[3]) && !isUnlocked(p, CAMPAIGN[4]) && !isUnlocked(p, HUB));
  assert.equal(travelTo(g, CAMPAIGN[3].id), null);
  assert.equal(g.zone, CAMPAIGN[3]);
  assert.equal(g.depth, CAMPAIGN[3].level);
  assert.equal(typeof travelTo(g, CAMPAIGN[4].id), 'string');
  assert.equal(g.zone, CAMPAIGN[3]);

  p.story = { ...p.story, cleared: CAMPAIGN.length };
  assert.equal(unlockedCount(p), CAMPAIGN.length);
  assert.equal(typeof travelTo(g, HUB.id), 'string', 'finishing the story is not enough: the Loom must be opened');
  p.loom = { ...p.loom, opened: true };
  assert.equal(travelTo(g, HUB.id), null);
  assert.equal(g.zone, HUB);
  assert.equal(travelTo(g, CAMPAIGN[16].id), null, 'and back again');
});

test('walking a thread consumes it and enters its zone at level 30 + tier', () => {
  const g = newGame();
  const p = g.player;
  enterZone(g, HUB, { quiet: true });
  const walked = thread(4, ['stout', 'mighty'], THREAD_ZONE_IDS[1]), kept = thread(4);
  p.loom = { ...p.loom, threads: [walked, kept] };
  const story = p.story;
  assert.equal(typeof runThread(g, 'nope'), 'string');
  assert.equal(typeof runThread(g, undefined), 'string');
  assert.equal(g.zone, HUB);
  assert.equal(p.loom.threads.length, 2, 'a refusal costs nothing');

  assert.equal(runThread(g, walked.id), null);
  assert.deepEqual(p.loom.threads, [kept], 'the thread is spent');
  assert.equal(g.zone.id, `thread:${walked.zone}`);
  assert.equal(g.depth, BASE_LEVEL + 4);
  assert.deepEqual(g.zone.thread, { tier: 4, mods: ['stout', 'mighty'], ...threadEffect(walked) });
  assert.equal(g.level.zone, g.zone);
  assert.deepEqual(p.story, { ...story, at: HUB.id }, 'a thread is not campaign progress and is never resumed');
  assert.ok(g.enemies.length > 10 && endFight(g));
  const allowed = new Set([...CAMPAIGN.find(z => z.id === walked.zone).packs, ...THREAD_PACKS].flatMap(([, types]) => types.map(t => t[0])));
  for (const e of g.enemies) if (e !== endFight(g)) assert.ok(allowed.has(e.type), `${e.type} belongs to the zone or to the Empty Throne`);
  assert.equal(typeof runThread(g, walked.id), 'string', 'it cannot be walked twice');

  const shut = newGame({ opened: false, cleared: 2 });
  shut.player.loom = { ...shut.player.loom, threads: [thread(1)] };
  enterZone(shut, CAMPAIGN[0], { quiet: true });
  assert.equal(typeof runThread(shut, shut.player.loom.threads[0].id), 'string', 'threads cannot be walked before the Loom opens');
  assert.equal(shut.zone, CAMPAIGN[0]);
});

test('clearing a thread zone leaves another thread, and shards when its tier touches a pinnacle', () => {
  const tiersSeen = new Set();
  const run = (tier, mods = []) => {
    const g = newGame();
    const p = g.player, t = thread(tier, mods, THREAD_ZONE_IDS[tier % THREAD_ZONE_IDS.length]);
    p.loom = { ...p.loom, threads: [t] };
    assert.equal(runThread(g, t.id), null);
    const points = p.ascPoints, story = p.story;
    killEnemy(g, endFight(g));
    assert.ok(g.portal, 'the way back opens');
    assert.equal(g.portal.to, HUB);
    assert.equal(p.ascPoints, points, 'no ascendancy points from threads');
    assert.deepEqual(p.story, story, 'no campaign progress from threads');
    assert.equal(p.loom.threads.length, 1, 'one thread spent, one earned');
    const got = p.loom.threads[0];
    assert.ok(got.tier === Math.min(MAX_TIER, tier) || got.tier === Math.min(MAX_TIER, tier + 1), `tier ${tier} paid tier ${got.tier}`);
    tiersSeen.add(got.tier - tier);
    return p.loom;
  };
  for (let tier = 1; tier <= MAX_TIER; tier++) {
    const loom = run(tier), sources = shardSources(tier);
    const total = PINNACLE_IDS.reduce((n, id) => n + loom.shards[id], 0);
    assert.equal(total, sources.length ? 1 : 0, `tier ${tier} shards`);
    for (const id of PINNACLE_IDS) if (loom.shards[id]) assert.ok(sources.includes(id), `tier ${tier} dropped a ${id} shard`);
    assert.deepEqual(loom.tokens, []);
  }
  for (let i = 0; i < 30 && tiersSeen.size < 2; i++) run(2);
  assert.deepEqual([...tiersSeen].sort(), [0, 1], 'the reward is sometimes one tier higher');

  // a full loom simply gains nothing
  const g = newGame();
  const walked = thread(3);
  g.player.loom = { ...g.player.loom, threads: [walked, ...Array.from({ length: MAX_THREADS - 1 }, () => thread(1))] };
  runThread(g, walked.id);
  g.player.loom = addThread(g.player.loom, thread(1));
  assert.equal(g.player.loom.threads.length, MAX_THREADS);
  assert.doesNotThrow(() => killEnemy(g, endFight(g)));
  assert.equal(g.player.loom.threads.length, MAX_THREADS);
  assert.ok(g.portal);
});

test('monsters of level 30 and above sometimes drop a thread once the Loom is open', () => {
  const drops = (g, e, roll) => { const n = g.player.loom.threads.length; withRandom(roll, () => rollThreadDrop(g, e)); return g.player.loom.threads.length - n; };
  const g = newGame();
  enterZone(g, CAMPAIGN[16], { quiet: true });
  const commoner = game => spawnEnemy(game, 'satyr', game.player.x, game.player.y);
  const normal = commoner(g);
  assert.equal(drops(g, normal, 0), 1);
  assert.equal(g.player.loom.threads[0].tier, 1, 'outside a thread, drops are tier 1');
  assert.equal(drops(g, normal, 0.999), 0, 'most monsters drop nothing');
  assert.equal(drops(g, g.boss, 0), 0, 'the end fight pays through onZoneCleared instead');
  assert.equal(drops(g, { ...normal, guardian: true }, 0), 0);
  assert.equal(drops(g, { ...normal, rarity: 'bogus' }, 0), 0);

  const t = thread(6);
  g.player.loom = { ...g.player.loom, threads: [t] };
  runThread(g, t.id);
  assert.equal(drops(g, commoner(g), 0), 1);
  assert.equal(g.player.loom.threads[0].tier, 6, 'inside a thread, drops match its tier');

  enterZone(g, CAMPAIGN[15], { quiet: true });
  assert.ok(g.depth < BASE_LEVEL);
  assert.equal(drops(g, commoner(g), 0), 0, 'nothing below level 30');
  const shut = newGame({ opened: false, cleared: 16 });
  enterZone(shut, CAMPAIGN[16], { quiet: true });
  assert.equal(drops(shut, commoner(shut), 0), 0, 'nothing before the Loom is yours');
});

test('weaving and challenging through the game spend exactly what the rules say', () => {
  const g = newGame();
  const p = g.player;
  enterZone(g, HUB, { quiet: true });
  p.loom = { ...p.loom, threads: [thread(2), thread(2)] };
  g.dirty = false;
  assert.equal(typeof weaveThreads(g, 2), 'string');
  assert.equal(g.dirty, false);
  p.loom = addThread(p.loom, thread(2));
  assert.equal(weaveThreads(g, 2), null);
  assert.deepEqual(p.loom.threads.map(t => t.tier), [3]);
  assert.equal(g.dirty, true);

  for (const id of [...PINNACLE_IDS, FINAL_BOSS, 'nope', undefined, '__proto__', 'constructor', 'toString']) {
    assert.equal(typeof challenge(g, id), 'string', `${id} unpaid`);
    assert.equal(g.zone, HUB);
  }
  for (const id of PINNACLE_IDS) {
    for (let i = 0; i < SHARDS_NEEDED; i++) p.loom = addShard(p.loom, id);
    const held = p.loom.threads.length;
    assert.equal(challenge(g, id), null);
    assert.equal(g.zone, PINNACLES[id]);
    assert.equal(p.loom.shards[id], 0);
    assert.equal(g.boss.type, id);
    assert.equal(g.depth, PINNACLES[id].level);
    g.toasts.length = 0;
    killEnemy(g, g.boss);
    assert.ok(p.loom.tokens.includes(id) && p.loom.slain.includes(id), `${id} token`);
    assert.equal(g.portal.to, HUB);
    assert.equal(p.loom.threads.length, held + 1, 'a pinnacle leaves a fine thread');
    assert.ok(p.loom.threads[held].tier > 1);
    assert.ok(g.toasts.some(t => t.includes(ENEMIES[id].name)));
    assert.equal(p.story.cleared, CAMPAIGN.length);
  }
  assert.equal(challenge(g, FINAL_BOSS), null);
  assert.equal(g.zone, PINNACLES[FINAL_BOSS]);
  assert.deepEqual(p.loom.tokens, [], 'the tokens are spent at the door');
  killEnemy(g, g.boss);
  assert.ok(p.loom.slain.includes(FINAL_BOSS));
  assert.deepEqual(p.loom.tokens, []);
  assert.equal(g.portal.to, HUB);
  assert.equal(typeof challenge(g, FINAL_BOSS), 'string', 'the next Khaos must be earned again');
});

// ---------- thread zones and their monsters ----------

test('a thread\'s modifiers scale the monsters spawned in its zone', () => {
  const g = newGame();
  const spawn = zone => { g.zone = zone; g.depth = zone.level; g.enemies = []; return withRandom(0.5, () => spawnEnemy(g, 'satyr', 0, 0)); };
  const plain = spawn(threadZone(thread(3)));
  for (const mods of [...THREAD_MOD_IDS.map(id => [id]), ['stout', 'mighty', 'swift'], THREAD_MOD_IDS]) {
    const fx = threadEffect(thread(3, mods)).scale;
    const e = spawn(threadZone(thread(3, mods)));
    assert.ok(Math.abs(e.life / plain.life - fx.life) < 1e-9, `${mods}: life`);
    assert.ok(Math.abs(e.dmg / plain.dmg - fx.dmg) < 1e-9, `${mods}: damage`);
    assert.ok(Math.abs(e.speed / plain.speed - fx.speed) < 1e-9, `${mods}: speed`);
    assert.equal(e.maxLife, e.life);
    assert.equal(e.xp, plain.xp, 'modifiers pay in loot, not experience');
  }
  // the tier sets the level: a higher thread is deadlier with no modifiers at all
  const high = spawn(threadZone(thread(8)));
  assert.ok(high.life > plain.life && high.dmg > plain.dmg && high.xp > plain.xp);
  // outside a thread nothing is scaled
  const base = CAMPAIGN.find(z => z.id === THREAD_ZONE_IDS[0]);
  g.zone = base; g.depth = BASE_LEVEL + 3; g.enemies = [];
  const campaign = withRandom(0.5, () => spawnEnemy(g, 'satyr', 0, 0));
  assert.equal(campaign.life, plain.life);
  assert.throws(() => spawnEnemy(g, 'brute', 0, 0), /unknown monster/, 'stale monster ids fail loudly');
  assert.throws(() => spawnEnemy(g, 'satyr', 0, 0, 'legendary'), /unknown rarity/);
});

test('Teeming threads are more crowded, and every thread zone gains endgame packs', () => {
  const zoneId = CAMPAIGN.find(z => z.layout === 'open' && THREAD_ZONE_IDS.includes(z.id)).id;
  assert.ok(LAYOUTS.open);
  const g = newGame();
  const census = mods => {
    let n = 0;
    const types = new Set();
    for (let i = 0; i < 12; i++) {
      enterZone(g, threadZone(thread(1, mods, zoneId)), { quiet: true });
      n += g.enemies.length;
      for (const e of g.enemies) types.add(e.type);
    }
    return { avg: n / 12, types };
  };
  const plain = census([]), teeming = census(['teeming']);
  assert.ok(teeming.avg > plain.avg * 1.12, `teeming ${teeming.avg} vs ${plain.avg}`);
  const endgame = THREAD_PACKS.flatMap(([, types]) => types.map(t => t[0]));
  assert.ok(endgame.some(t => plain.types.has(t)), 'threadless things walk every thread');
});
