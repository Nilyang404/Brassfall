// Headless tests for league mechanics: selection, and each encounter from idle to an end state.
import test from 'node:test';
import assert from 'node:assert/strict';
import { input } from '../src/core/input.js';
import { LEAGUE_IDS } from '../src/data/currency.js';
import { LEAGUES, LEAGUE_CAP, MIN_START_DIST, ROLES } from '../src/data/leagues.js';
import { ACT_NAMES, CAMPAIGN } from '../src/data/zones.js';
import { rollType } from '../src/game/leagues/common.js';
import { ENEMIES } from '../src/data/enemies.js';
import { hitEnemy } from '../src/game/combat.js';
import { respawn } from '../src/game/game.js';
import { initLeagues, pickLeagues } from '../src/game/leagues/index.js';
import { generateLevel, openPointNear } from '../src/game/world.js';
import { bootGame, runFor } from './helpers/sim.js';
import { readFileSync, readdirSync } from 'node:fs';

const TERMINAL = ['done', 'failed'];

/** Boot a depth with exactly one forced mechanic. */
function bootLeague(id, depth = Number(process.env.LEAGUE_DEPTH) || 2) {
  // other sim tests may leave skills held down; league bots drive everything explicitly
  input.keys.clear(); input.pressed.clear(); input.mouse.lmb = false; input.mouse.rmb = false;
  const g = bootGame(depth);
  initLeagues(g, { force: [id] });
  assert.equal(g.leagues.length, 1, 'mechanic placed');
  assert.equal(g.leagues[0].id, id);
  assert.equal(g.leagues[0].state, 'idle');
  assert.ok(g.props.length >= 1, 'idle props exist');
  return g;
}

function moveTo(g, x, y) {
  const sp = openPointNear(g.level, x, y) || { x, y };
  g.player.x = sp.x; g.player.y = sp.y;
}

/** Smite nearby league monsters so encounters resolve quickly. */
function smite(g, frac = 0.6) {
  const p = g.player;
  for (const e of [...g.enemies]) {
    if (e.dead || !e.league || Math.hypot(e.x - p.x, e.y - p.y) > 650) continue;
    const dmg = e.maxLife * frac;
    hitEnemy(g, e, { phys: dmg, fire: 0, lightning: 0, total: dmg, crit: false }, { quiet: true });
  }
}

/**
 * Bot for league tests: immortal, walks to the most relevant prop, taps F and smites.
 * o.fight=false disables smiting; o.goto(g, frame) may return a point to override position.
 */
function leagueBot(g, o = {}) {
  const home = { x: g.props[0].x, y: g.props[0].y };
  let frame = 0;
  return () => {
    const p = g.player;
    frame++;
    p.life = p.sheet.maxLife; p.iframes = 1;
    const target = (o.goto && o.goto(g, frame))
      || g.props.find(q => q.kind === 'chest' && !q.dead)
      || g.props.find(q => q.kind === 'pad' && !q.dead)
      || g.props.find(q => q.head && !q.dead)
      || home;
    moveTo(g, target.x, target.y);
    if (frame % 15 === 0) input.pressed.add('f');
    if (o.fight !== false && frame % 12 === 0) smite(g);
  };
}

function runUntilTerminal(g, step, maxSeconds = 150) {
  const hud = g.leagues[0];
  let sawActive = false, peak = 0;
  for (let s = 0; s < maxSeconds && !TERMINAL.includes(hud.state); s++) {
    runFor(g, 1, step);
    if (hud.state === 'active') sawActive = true;
    peak = Math.max(peak, g.enemies.filter(e => e.league && !e.dead).length);
    assert.ok(hud.progress === undefined || (hud.progress >= 0 && hud.progress <= 1), `progress in range: ${hud.progress}`);
  }
  assert.ok(sawActive || TERMINAL.includes(hud.state), 'encounter started');
  assert.ok(TERMINAL.includes(hud.state), `reached a terminal state (stuck in ${hud.state})`);
  assert.ok(peak <= LEAGUE_CAP, `league monster cap respected (${peak})`);
  return hud;
}

function assertCleanedUp(g, id) {
  runFor(g, 0.2, () => {});
  assert.equal(g.props.length, 0, `props cleaned up: ${g.props.map(p => p.kind)}`);
  assert.equal(g.enemies.filter(e => e.league === id && !e.dead).length, 0, 'league monsters removed');
  assert.ok(!g.enemies.some(e => e.frozen && !e.dead), 'nothing left frozen');
  assert.ok(Number.isFinite(g.player.x) && Number.isFinite(g.player.y));
}

function assertRewarded(g, id) {
  const banked = g.player.currency[id] || 0;
  const onFloor = g.loot.some(l => l.currency && l.currency.id === id);
  assert.ok(banked > 0 || onFloor, `${id} currency was dropped`);
}

test('selection yields 2–5 distinct mechanics, deterministically per seed', () => {
  const sizes = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const a = pickLeagues(seed), b = pickLeagues(seed);
    assert.deepEqual(a, b);
    assert.ok(a.length >= 2 && a.length <= 5, `count ${a.length}`);
    assert.equal(new Set(a).size, a.length);
    assert.ok(a.every(id => LEAGUE_IDS.includes(id)));
    sizes.add(a.length);
  }
  assert.equal(sizes.size, 4, 'all of 2,3,4,5 occur');
  assert.deepEqual(pickLeagues(7, ['rift', 'bogus', 'rift']), ['rift']);
});

test('placement is deterministic, in distinct rooms away from the entrance', () => {
  const g = bootGame(1);
  for (let seed = 11; seed < 41; seed++) {
    g.level = generateLevel(3, seed);
    initLeagues(g);
    const first = g.leagues.map(l => l.id), props = g.props.map(p => `${p.kind}:${p.x}:${p.y}`);
    assert.ok(first.length >= 2 && first.length <= 5, `seed ${seed}: ${first.length} placed`);
    const L = g.level, rooms = g.leagueRun.map(m => m.room);
    assert.equal(new Set(rooms).size, rooms.length);
    for (const m of g.leagueRun) {
      assert.ok(m.room !== L.startRoom && m.room !== L.bossRoom);
      assert.ok(Math.hypot(m.x - L.start.x, m.y - L.start.y) >= MIN_START_DIST);
    }
    for (const l of g.leagues) {
      assert.equal(l.state, 'idle');
      assert.ok(l.name && /^#[0-9a-f]{6}$/i.test(l.color));
    }
    g.level = generateLevel(3, seed);
    initLeagues(g);
    assert.deepEqual(g.leagues.map(l => l.id), first);
    assert.deepEqual(g.props.map(p => `${p.kind}:${p.x}:${p.y}`), props);
  }
});

test('league data is complete and league-only monsters reuse existing AI and shapes', () => {
  for (const id of LEAGUE_IDS) {
    assert.ok(LEAGUES[id] && LEAGUES[id].name && LEAGUES[id].tint, id);
    assert.ok(LEAGUES[id].pool.length > 0, `${id} has a pool`);
    for (const [type, w] of LEAGUES[id].pool) {
      assert.ok(w > 0, `${id} pool weight ${type}`);
      if (type[0] !== '@') { assert.ok(ENEMIES[type], `${id} pool type ${type}`); continue; }
      // '@role' tokens resolve through ROLES for whichever act the encounter is found in
      for (const act of Object.keys(ROLES)) assert.ok(ENEMIES[ROLES[act][type.slice(1)]], `${id} pool role ${type} in act ${act}`);
    }
  }
  assert.deepEqual(Object.keys(ROLES), Object.keys(ACT_NAMES), 'every act has a cast');
  const roleNames = Object.keys(ROLES[1]);
  for (const act of Object.keys(ROLES)) {
    assert.deepEqual(Object.keys(ROLES[act]), roleNames, `act ${act} fills every role`);
    for (const role of roleNames) {
      const def = ENEMIES[ROLES[act][role]];
      assert.ok(def && def.ai !== 'boss', `act ${act} ${role}: ${ROLES[act][role]}`);
    }
  }
  for (const def of Object.values(ENEMIES)) {
    if (def.shape) assert.ok(ENEMIES[def.shape] && !ENEMIES[def.shape].shape, `shape ${def.shape}`);
  }
});

test('rollType resolves role tokens to the monsters of the zone\'s act', () => {
  const g = bootGame(1);
  for (const zone of CAMPAIGN) {
    g.zone = zone; g.depth = zone.level;
    const cast = Object.values(ROLES[zone.act]);
    for (const id of LEAGUE_IDS) {
      for (let i = 0; i < 40; i++) {
        const type = rollType(g, LEAGUES[id].pool);
        assert.ok(ENEMIES[type], `${id} in ${zone.id}: ${type}`);
        assert.ok(cast.includes(type) || LEAGUES[id].pool.some(t => t[0] === type), `${type} is local to act ${zone.act} or league-only`);
      }
    }
  }
  g.zone = null;
  assert.ok(ENEMIES[rollType(g, [['@swarm', 1]])], 'no zone falls back to the first act');
  assert.equal(rollType(g, [['@nonsense', 1]]), ROLES[1].swarm, 'an unknown role falls back to the swarm');
});

for (const id of ['rite', 'stasis', 'rift', 'undercroft', 'demolition', 'contagion']) {
  test(`${id}: runs from idle to done, pays out and cleans up`, () => {
    const g = bootLeague(id);
    const hud = runUntilTerminal(g, leagueBot(g));
    assert.equal(hud.state, 'done');
    assertRewarded(g, id);
    assertCleanedUp(g, id);
    input.pressed.clear();
  });
}

test('gauntlet: continuing through every wave pays the full pot', () => {
  const g = bootLeague('gauntlet');
  const hud = runUntilTerminal(g, leagueBot(g));
  assert.equal(hud.state, 'done');
  assert.equal(g.leagueRun[0].cleared, LEAGUES.gauntlet.maxWaves);
  assertRewarded(g, 'gauntlet');
  assertCleanedUp(g, 'gauntlet');
});

test('gauntlet: walking out between waves cashes out early', () => {
  const g = bootLeague('gauntlet');
  const m = g.leagueRun[0];
  let pressed = false, choiceFrames = 0;
  const bot = leagueBot(g, {
    goto: () => {
      if (m.phase !== 'choice') return null;
      return ++choiceFrames > 20 ? { x: m.x + LEAGUES.gauntlet.radius + 80, y: m.y } : null;
    },
  });
  const step = () => {
    bot();
    if (pressed || m.phase === 'choice') input.pressed.delete('f'); // only the opening F
    if (input.pressed.has('f')) pressed = true;
  };
  const hud = runUntilTerminal(g, step);
  assert.equal(hud.state, 'done');
  assert.equal(m.cleared, 1);
  assertRewarded(g, 'gauntlet');
  assertCleanedUp(g, 'gauntlet');
});

test('gauntlet: leaving mid-wave forfeits with no reward', () => {
  const g = bootLeague('gauntlet');
  const m = g.leagueRun[0];
  const bot = leagueBot(g, {
    fight: false,
    goto: () => (m.phase === 'wave' ? { x: g.level.start.x, y: g.level.start.y } : null),
  });
  const hud = runUntilTerminal(g, bot, 30);
  assert.equal(hud.state, 'failed');
  assert.ok(!m.paid);
  assertCleanedUp(g, 'gauntlet');
});

test('contagion: an undefended urn is destroyed', () => {
  const g = bootLeague('contagion');
  const m = g.leagueRun[0];
  assert.equal(m.urn.kind, 'urn', 'the sealed urn is an urn prop');
  assert.ok(g.props.every(q => q.kind !== 'pump'));
  const hud = runUntilTerminal(g, leagueBot(g, { fight: false, goto: () => ({ x: m.x, y: m.y }) }), 90);
  assert.equal(hud.state, 'failed');
  assert.ok(!m.paid);
  assertCleanedUp(g, 'contagion');
});

test('contagion: tripods can be raised with spore oil and shoot walkers', () => {
  const g = bootLeague('contagion');
  const m = g.leagueRun[0];
  runUntilTerminal(g, leagueBot(g));
  assert.ok(m.cost > LEAGUES.contagion.cost, 'at least one tripod was bought');
});

test('stasis: nothing freed means failure and bystanders thaw', () => {
  const g = bootLeague('stasis');
  // no heralds and no native packs: a wisp's suicide can chain-detonate statues free
  g.player.heralds = { bronze: false, storm: false, cinder: false };
  g.enemies = g.enemies.filter(e => e.def.ai === 'boss');
  const hud = runUntilTerminal(g, leagueBot(g, { fight: false }), 40);
  assert.equal(hud.state, 'failed');
  assertCleanedUp(g, 'stasis');
});

for (const id of LEAGUE_IDS) {
  test(`${id}: player death mid-encounter fails it gracefully`, () => {
    const g = bootLeague(id);
    const hud = g.leagues[0];
    const bot = leagueBot(g, { fight: false });
    for (let i = 0; i < 20 && hud.state === 'idle'; i++) runFor(g, 0.5, bot);
    assert.equal(hud.state, 'active');
    runFor(g, 1.5, bot);
    if (hud.state === 'active') {
      g.player.dead = true; g.state = 'dead'; g.deaths++;
      respawn(g); // clears timers; the encounter must still resolve
      runFor(g, 0.5, () => {});
    }
    assert.ok(TERMINAL.includes(hud.state));
    assert.equal(hud.state, 'failed');
    assertCleanedUp(g, id);
    input.pressed.clear();
  });
}

test('several mechanics on one depth coexist and re-init replaces them', () => {
  const g = bootGame(4);
  initLeagues(g, { force: LEAGUE_IDS });
  assert.ok(g.leagues.length >= 2);
  runFor(g, 2, () => { g.player.iframes = 1; });
  assert.ok(g.leagues.every(l => l.state === 'idle'));
  initLeagues(g, { force: ['rift'] });
  assert.equal(g.leagues.length, 1);
  assert.ok(g.props.every(p => p.kind === 'rift'));
});

test('league rings use the rosette outline, not the retired cog style', () => {
  const dir = new URL('../src/game/leagues/', import.meta.url);
  for (const f of readdirSync(dir).filter(n => n.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /style: 'cog'|kind: 'pump'/, f);
  }
});
