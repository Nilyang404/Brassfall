// The world: zone and boss-script data integrity, level generation for every layout, entering
// every zone, and what winning a zone's end fight opens up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSSES, DEFAULT_BOSS } from '../src/data/bosses.js';
import { BOSS_IDS, ENEMIES } from '../src/data/enemies.js';
import { FINAL_BOSS, PINNACLE_IDS, STARTING_THREADS } from '../src/data/loom.js';
import {
  ACT_NAMES, ASCEND_LEVELS, CAMPAIGN, HUB, LAYOUTS, PINNACLES, THREAD_PACKS, ZONE_BY_ID, campaignIndex,
} from '../src/data/zones.js';
import { DAMAGE_TYPES } from '../src/systems/damage.js';
import { killEnemy } from '../src/game/combat.js';
import { createGame, enterZone, nextZone, startDepth, update, zoneForLevel } from '../src/game/game.js';
import { newPlayer } from '../src/game/state.js';
import { MAP, TILE, bfs, generateLevel, solid } from '../src/game/world.js';
import { releaseInput } from './helpers/sim.js';

const COLOR = /^#[0-9a-f]{6}$/i;
const MOVE_KINDS = ['chase', 'volley', 'spiral', 'nova', 'slam', 'rain', 'beam', 'charge', 'summon', 'blink'];
const WALKING_MOVES = ['chase', 'charge']; // patterns that need legs
const SAFE_RADIUS = 620;                   // enemies.js keeps packs this far from the entrance
const PINNACLE_ZONES = Object.values(PINNACLES);
const ALL_ZONES = [...CAMPAIGN, HUB, ...PINNACLE_ZONES];
const isMonster = id => Object.hasOwn(ENEMIES, id) && ENEMIES[id].ai !== 'boss';
const packTypes = packs => packs.flatMap(([, types]) => types.map(t => t[0]));
const endFight = g => g.boss || g.enemies.find(e => e.guardian) || null;

function newGame(classId) {
  const g = createGame(newPlayer(classId));
  g.state = 'play';
  return g;
}

function assertPacks(packs, where) {
  for (const [w, types] of packs) {
    assert.ok(w > 0, `${where}: pack weight`);
    assert.ok(types.length > 0, `${where}: empty pack`);
    for (const [type, lo, hi] of types) {
      assert.ok(isMonster(type), `${where}: unknown pack monster "${type}"`);
      assert.ok(Number.isInteger(lo) && Number.isInteger(hi) && lo >= 1 && hi >= lo, `${where}: ${type} count ${lo}–${hi}`);
    }
  }
}

// ---------- data ----------

test('the campaign is 17 zones in three acts, levels 1 to 30, each ending in a boss or a guardian', () => {
  assert.equal(CAMPAIGN.length, 17);
  assert.equal(new Set(CAMPAIGN.map(z => z.id)).size, 17);
  assert.equal(new Set(CAMPAIGN.map(z => z.name)).size, 17);
  assert.equal(CAMPAIGN[0].level, 1);
  assert.equal(CAMPAIGN[16].level, 30);
  assert.deepEqual([...new Set(CAMPAIGN.map(z => z.act))], [1, 2, 3], 'acts come in order');
  for (const [i, zone] of CAMPAIGN.entries()) {
    const where = `zone ${zone.id}`;
    if (i > 0) {
      assert.ok(zone.level > CAMPAIGN[i - 1].level, `${where}: levels ascend`);
      assert.ok(zone.act >= CAMPAIGN[i - 1].act, `${where}: acts never go back`);
    }
    assert.ok(Object.hasOwn(LAYOUTS, zone.layout), `${where}: unknown layout ${zone.layout}`);
    assert.ok(zone.layout !== 'hub' && zone.layout !== 'pit', `${where}: campaign zones are explored`);
    assert.ok(typeof zone.pack === 'string' && zone.pack.length > 0, `${where}: texture pack`);
    assert.ok(COLOR.test(zone.glow) && COLOR.test(zone.inlay), `${where}: tints`);
    assert.ok(zone.name && zone.intro && zone.intro.length > 20, `${where}: name and intro`);
    assert.ok(Object.hasOwn(ACT_NAMES, zone.act));
    assert.ok(zone.packs.length >= 2, `${where}: needs monsters`);
    assertPacks(zone.packs, where);
    assert.ok(!!zone.boss !== !!zone.guardian, `${where}: exactly one of boss and guardian`);
    if (zone.boss) assert.equal(ENEMIES[zone.boss]?.ai, 'boss', `${where}: boss "${zone.boss}"`);
    else {
      assert.ok(isMonster(zone.guardian), `${where}: guardian "${zone.guardian}"`);
      assert.ok(zone.guardianName && zone.guardianName !== ENEMIES[zone.guardian].name, `${where}: the guardian is named`);
    }
    if (zone.ascend) assert.ok(zone.boss, `${where}: ascendancy trials are boss fights`);
    assert.equal(campaignIndex(zone.id), i);
    assert.equal(ZONE_BY_ID[zone.id], zone);
  }
  assert.equal(CAMPAIGN.filter(z => z.finale).length, 1);
  assert.equal(CAMPAIGN[16].finale, true, 'the story ends at the last zone');
  assert.equal(campaignIndex('nowhere'), -1);
});

test('ascendancy trials, the hub and the pinnacle arenas are well-formed', () => {
  assert.equal(ASCEND_LEVELS.length, 6);
  assert.deepEqual(ASCEND_LEVELS, CAMPAIGN.filter(z => z.ascend).map(z => z.level));
  assert.equal(new Set(ASCEND_LEVELS).size, 6);

  assert.equal(HUB.hub, true);
  assert.equal(HUB.layout, 'hub');
  assert.deepEqual(HUB.packs, []);
  assert.ok(!HUB.boss && !HUB.guardian, 'nothing to fight at the Loom');
  assert.equal(ZONE_BY_ID[HUB.id], HUB);

  assert.deepEqual(Object.keys(PINNACLES), [...PINNACLE_IDS, FINAL_BOSS]);
  let level = CAMPAIGN[16].level;
  for (const id of Object.keys(PINNACLES)) {
    const zone = PINNACLES[id];
    assert.equal(zone.boss, id);
    assert.equal(ENEMIES[id].ai, 'boss');
    assert.ok(zone.level > level, `${id}: each pinnacle is harder than the last`);
    level = zone.level;
    assert.ok(Object.hasOwn(LAYOUTS, zone.layout));
    assert.deepEqual(zone.packs, [], `${id}: an arena holds only its boss`);
    assert.ok(COLOR.test(zone.glow) && COLOR.test(zone.inlay) && zone.pack);
    assert.equal(ZONE_BY_ID[zone.id], zone);
  }
  assert.equal(new Set(ALL_ZONES.map(z => z.id)).size, ALL_ZONES.length, 'zone ids are unique across the world');
  assert.equal(Object.keys(ZONE_BY_ID).length, ALL_ZONES.length);
  assertPacks(THREAD_PACKS, 'thread packs');
});

test('every boss is fought in exactly one place and every monster appears somewhere', () => {
  assert.equal(BOSS_IDS.length, 17);
  const monsters = Object.keys(ENEMIES).filter(isMonster);
  assert.equal(monsters.length - monsters.filter(id => ENEMIES[id].shape).length, 29, 'monsters outside the leagues');
  for (const id of BOSS_IDS) {
    assert.equal(ALL_ZONES.filter(z => z.boss === id).length, 1, `boss ${id}`);
    assert.ok(ENEMIES[id].name && ENEMIES[id].title && COLOR.test(ENEMIES[id].glow), `boss ${id} has a title and a glow`);
  }
  const summoned = Object.values(BOSSES).flatMap(b => b.phases.flat().filter(m => m.k === 'summon').flatMap(m => m.types));
  const seen = new Set([...CAMPAIGN.flatMap(z => [...packTypes(z.packs), z.guardian]), ...packTypes(THREAD_PACKS), ...summoned]);
  for (const id of monsters) {
    const def = ENEMIES[id];
    assert.ok(def.life > 0 && def.dmg > 0 && def.r > 0 && def.xp > 0 && def.atkCd > 0 && def.speed > 0 && COLOR.test(def.color), `${id}: numbers`);
    if (def.shape) continue; // league-only: spawned by encounters, checked in leagues.test.js
    assert.ok(seen.has(id), `${id} is never spawned by any zone, thread or boss`);
  }
  // monsters with a ranged attack know how far it reaches and what it deals
  for (const id of monsters) {
    const def = ENEMIES[id];
    if (['ranged', 'caster'].includes(def.ai)) assert.ok(def.range > 0, `${id}: range`);
    if (def.element) assert.ok(DAMAGE_TYPES.includes(def.element), `${id}: element ${def.element}`);
    if (def.bolt) assert.ok(COLOR.test(def.bolt), `${id}: bolt colour`);
  }
});

test('every boss has a script whose phases, thresholds and moves are well-formed', () => {
  assert.ok(Object.values(BOSSES).includes(DEFAULT_BOSS), 'the fallback is a real script');
  for (const id of Object.keys(BOSSES)) assert.equal(ENEMIES[id]?.ai, 'boss', `script for a non-boss: ${id}`);
  for (const id of BOSS_IDS) {
    const s = BOSSES[id] || DEFAULT_BOSS, where = `boss ${id}`;
    assert.ok(s, `${where}: no script and no fallback`);
    assert.ok(Object.hasOwn(BOSSES, id), `${where}: fights with the generic fallback script`);
    assert.ok(DAMAGE_TYPES.includes(s.el), `${where}: element ${s.el}`);
    assert.ok(COLOR.test(s.bolt), `${where}: bolt colour`);
    assert.ok(s.divine === undefined || s.divine === true, `${where}: divine flag`);
    assert.ok(s.phases.length >= 2, `${where}: at least two phases`);
    assert.equal(s.at.length, s.phases.length, `${where}: one threshold per phase`);
    assert.equal(s.at[0], 1, `${where}: the first phase starts at full life`);
    for (let i = 1; i < s.at.length; i++) assert.ok(s.at[i] < s.at[i - 1] && s.at[i] > 0, `${where}: thresholds descend`);
    if (s.rotate) for (const el of s.rotate) assert.ok(DAMAGE_TYPES.includes(el), `${where}: rotates through ${el}`);
    for (const [i, moves] of s.phases.entries()) {
      assert.ok(moves.length >= 2, `${where}: phase ${i} needs variety`);
      for (const m of moves) {
        assert.ok(MOVE_KINDS.includes(m.k), `${where}: unknown move "${m.k}"`);
        for (const k of Object.keys(m)) if (k !== 'k' && k !== 'types') assert.ok(Number.isFinite(m[k]), `${where}: ${m.k}.${k}`);
        if (['chase', 'volley', 'spiral'].includes(m.k)) assert.ok(m.dur > 0, `${where}: ${m.k} needs a duration`);
        if (['volley', 'nova'].includes(m.k)) assert.ok(m.n > 0, `${where}: ${m.k} needs shots`);
        if (m.k === 'spiral') assert.ok(m.arms > 0, `${where}: spiral arms`);
        if (m.k === 'rain') assert.ok(m.n > 0, `${where}: rain needs blasts`);
        if (m.k === 'summon') {
          assert.ok(m.n > 0 && m.types.length > 0, `${where}: summon`);
          for (const t of m.types) assert.ok(isMonster(t), `${where}: summons unknown "${t}"`);
        }
        if (ENEMIES[id].speed === 0) assert.ok(!WALKING_MOVES.includes(m.k), `${where}: is rooted but uses ${m.k}`);
      }
    }
  }
});

// ---------- level generation ----------

test('every layout carves a connected level with the end fight far from the entrance', () => {
  for (const name of Object.keys(LAYOUTS)) {
    const layout = LAYOUTS[name];
    for (let seed = 1; seed <= 25; seed++) {
      const where = `${name} seed ${seed}`;
      const L = generateLevel(5, seed * 7919, layout);
      assert.equal(L.w, MAP);
      assert.equal(L.tiles.length, L.w * L.h);
      const d = bfs(L.tiles, L.w, L.h, L.startRoom.x, L.startRoom.y);
      let floor = 0, reached = 0;
      for (let i = 0; i < L.tiles.length; i++) if (L.tiles[i]) { floor++; if (d[i] >= 0) reached++; }
      assert.equal(reached, floor, `${where}: every floor tile is reachable from the start`);
      assert.ok(floor > 100, `${where}: room to stand (${floor})`);
      for (let x = 0; x < L.w; x++) {
        assert.equal(L.tiles[x] + L.tiles[(L.h - 1) * L.w + x] + L.tiles[x * L.w] + L.tiles[x * L.w + L.w - 1], 0, `${where}: walled edge`);
      }
      assert.ok(!solid(L, L.start.x, L.start.y) && !solid(L, L.bossPos.x, L.bossPos.y), `${where}: start and boss stand on floor`);
      assert.ok(L.rooms.length >= 1 && L.rooms.length <= layout.rooms, `${where}: ${L.rooms.length} rooms`);
      assert.ok(L.rooms.includes(L.startRoom) && L.rooms.includes(L.bossRoom));
      const far = r => d[r.y * L.w + r.x];
      if (layout.rooms <= 1) { assert.equal(L.bossRoom, L.startRoom, `${where}: a single room`); continue; }
      assert.ok(L.rooms.length >= Math.ceil(layout.rooms / 2), `${where}: only ${L.rooms.length} of ${layout.rooms} rooms placed`);
      assert.notEqual(L.bossRoom, L.startRoom, `${where}: the end fight has its own room`);
      // (the boss room is the farthest room when chosen, but widening it into an arena can open
      // shortcuts, so "farthest of all rooms" does not hold on the finished map)
      assert.ok(far(L.bossRoom) >= layout.dist[0] - 2, `${where}: boss ${far(L.bossRoom)} tiles away`);
      assert.ok(Math.hypot(L.bossPos.x - L.start.x, L.bossPos.y - L.start.y) > 6 * TILE, `${where}: boss is not on top of the entrance`);
      if (layout.bossR) assert.ok(L.bossRoom.r > Math.max(...layout.roomR) || L.bossRoom.r >= 7, `${where}: arena-sized boss room`);
    }
    const a = generateLevel(3, 4242, layout), b = generateLevel(3, 4242, layout);
    assert.deepEqual(a.tiles, b.tiles, `${name}: the same seed carves the same level`);
    assert.deepEqual(a.rooms, b.rooms);
  }
  assert.ok(generateLevel(1, 9).rooms.length >= 8, 'a default layout still exists for callers that pass none');
});

// ---------- entering zones ----------

test('entering each campaign zone builds its level, its monsters and its end fight', () => {
  const g = newGame();
  const p = g.player;
  for (const [i, zone] of CAMPAIGN.entries()) {
    const where = `zone ${zone.id}`;
    g.toasts.length = 0;
    enterZone(g, zone);
    assert.equal(g.zone, zone);
    assert.equal(g.depth, zone.level);
    assert.equal(g.level.zone, zone);
    assert.deepEqual([p.x, p.y], [g.level.start.x, g.level.start.y]);
    assert.deepEqual([p.life, p.dead, g.portal, g.kills], [p.sheet.maxLife, false, null, 0]);
    assert.ok(g.toasts.some(t => t.includes(zone.name)) && g.toasts.includes(zone.intro), `${where}: announced`);
    assert.deepEqual(p.story, { reached: i, cleared: 0, at: zone.id }, `${where}: story follows the player`);
    assert.equal(g.total, g.enemies.length);
    assert.ok(Array.isArray(g.leagues) && g.leagues.length <= 5);

    const allowed = new Set(packTypes(zone.packs));
    const end = endFight(g);
    assert.ok(end, `${where}: has an end fight`);
    const pack = g.enemies.filter(e => e !== end);
    // an arena has two small antechambers, which now and then roll no pack clear of the entrance
    assert.ok(pack.length >= (zone.layout === 'arena' ? 0 : 12), `${where}: only ${pack.length} monsters`);
    for (const e of g.enemies) {
      assert.equal(e.def, ENEMIES[e.type]);
      for (const k of ['x', 'y', 'r', 'life', 'maxLife', 'dmg', 'speed', 'xp', 'atkMul']) assert.ok(Number.isFinite(e[k]), `${where}: ${e.type}.${k}`);
      assert.ok(e.life > 0 && e.life === e.maxLife && e.dmg > 0 && e.r > 0, `${where}: ${e.type} is alive and dangerous`);
      assert.ok(!solid(g.level, e.x, e.y), `${where}: ${e.type} stands on floor`);
      assert.ok(!e.awake && !e.dead && e.state === 'idle');
    }
    for (const e of pack) {
      assert.ok(allowed.has(e.type), `${where}: ${e.type} is not one of its monsters`);
      assert.ok(['normal', 'magic', 'rare'].includes(e.rarity));
      assert.ok(!e.guardian && e.def.ai !== 'boss');
      assert.ok(Math.hypot(e.x - p.x, e.y - p.y) >= SAFE_RADIUS, `${where}: ${e.type} spawned on top of the entrance`);
    }
    assert.deepEqual([end.x, end.y], [g.level.bossPos.x, g.level.bossPos.y], `${where}: the end fight waits in the last room`);
    if (zone.boss) {
      assert.equal(g.boss.type, zone.boss);
      assert.equal(g.boss.rarity, 'boss');
      assert.ok(g.boss.script && g.boss.phase === 0 && !g.boss.enraged);
      assert.equal(g.enemies.filter(e => e.def.ai === 'boss').length, 1);
      assert.ok(!g.enemies.some(e => e.guardian));
    } else {
      assert.equal(g.boss, null);
      assert.equal(g.enemies.filter(e => e.guardian).length, 1);
      assert.equal(end.type, zone.guardian);
      assert.equal(end.name, zone.guardianName);
      assert.equal(end.rarity, 'rare');
      assert.ok(end.maxLife > ENEMIES[zone.guardian].life, 'a guardian is tougher than its kind');
    }
  }
  // later zones are more dangerous for the same monster
  const lifeAt = level => { enterZone(g, CAMPAIGN[0], { level, quiet: true }); return g.enemies.find(e => e.guardian).maxLife; };
  assert.ok(lifeAt(20) > lifeAt(10) && lifeAt(10) > lifeAt(1));
});

test('the hub is safe and the pinnacle arenas hold only their boss', () => {
  const g = newGame();
  g.toasts.length = 0;
  enterZone(g, HUB, { quiet: true });
  assert.deepEqual(g.toasts, [], 'quiet entry announces nothing');
  assert.deepEqual([g.enemies.length, g.boss, g.leagues.length], [0, null, 0]);
  const loom = g.props.filter(q => q.loom);
  assert.equal(loom.length, 1, 'the Loom stands in the hub');
  assert.ok(Math.hypot(loom[0].x - g.player.x, loom[0].y - g.player.y) < 400 && !solid(g.level, loom[0].x, loom[0].y));
  assert.equal(g.player.story.at, HUB.id);
  assert.equal(g.level.rooms.length, 1);
  for (let i = 0; i < 120; i++) update(g, 1 / 60); // nothing to fight, nothing breaks
  assert.ok(Number.isFinite(g.player.x) && g.zone === HUB);

  for (const zone of PINNACLE_ZONES) {
    enterZone(g, zone, { quiet: true });
    assert.equal(g.depth, zone.level);
    assert.equal(g.enemies.length, 1, `${zone.id}: only the boss`);
    assert.equal(g.boss, g.enemies[0]);
    assert.equal(g.boss.type, zone.boss);
    assert.equal(g.leagues.length, 0, `${zone.id}: no encounters in an arena`);
    assert.ok(!g.props.some(q => q.loom));
    assert.equal(g.player.story.at, HUB.id, 'an arena is never resumed: you wake at the Loom');
    assert.equal(g.player.story.reached, 0, 'arenas are not campaign progress');
  }
});

test('zoneForLevel, startDepth and nextZone map levels and exits onto the campaign', () => {
  for (const [i, zone] of CAMPAIGN.entries()) {
    assert.equal(zoneForLevel(zone.level), zone);
    const next = CAMPAIGN[i + 1];
    if (next && next.level > zone.level + 1) assert.equal(zoneForLevel(next.level - 1), zone, 'levels between zones belong to the earlier one');
    assert.equal(nextZone(zone), next || HUB);
  }
  assert.equal(zoneForLevel(0), CAMPAIGN[0]);
  assert.equal(zoneForLevel(-5), CAMPAIGN[0]);
  assert.equal(zoneForLevel(999), CAMPAIGN[16]);
  assert.equal(nextZone(HUB), HUB);
  for (const zone of PINNACLE_ZONES) assert.equal(nextZone(zone), HUB);
  assert.equal(nextZone({ ...CAMPAIGN[2], id: 'thread:x' }), HUB, 'a copy of a zone is not the campaign zone');

  const g = newGame();
  const between = CAMPAIGN[2].level + 1;
  g.toasts.length = 0;
  startDepth(g, between);
  assert.equal(g.zone, zoneForLevel(between));
  assert.equal(g.depth, between, 'startDepth keeps the exact monster level');
  assert.deepEqual(g.toasts, []);
  assert.ok(g.enemies.length > 10 && endFight(g));
});

// ---------- winning ----------

test('killing the end fight opens a portal and advances the story, zone by zone', () => {
  const g = newGame();
  const p = g.player;
  p.heralds = { bronze: false, storm: false, cinder: false };
  for (const [i, zone] of CAMPAIGN.slice(0, -1).entries()) {
    const where = `zone ${zone.id}`;
    if (i === 0) enterZone(g, zone, { quiet: true });
    assert.equal(g.zone, zone, `${where}: the portal of the last zone led here`);
    assert.equal(p.story.cleared, i);
    const end = endFight(g), points = p.ascPoints;
    g.dirty = false;
    const fodder = g.enemies.find(e => e !== end); // an arena's antechambers are occasionally empty
    if (fodder) killEnemy(g, fodder);
    assert.equal(g.portal, null, `${where}: an ordinary kill opens nothing`);
    killEnemy(g, end);
    assert.ok(g.portal, `${where}: no portal`);
    assert.deepEqual([g.portal.x, g.portal.y], [end.x, end.y]);
    assert.equal(g.portal.to, undefined, `${where}: the way leads onward`);
    assert.equal(g.boss, null);
    assert.equal(p.story.cleared, i + 1);
    assert.equal(g.dirty, true);
    assert.equal(p.ascPoints, points + (zone.ascend ? 1 : 0), `${where}: ascendancy point`);
    assert.equal(p.loom.opened, false);
    // the portal needs a moment to open, then carries the player on
    p.x = g.portal.x; p.y = g.portal.y; p.iframes = 5;
    update(g, 1 / 60);
    assert.equal(g.zone, zone, `${where}: a fresh portal is not yet open`);
    for (let f = 0; f < 150 && g.zone === zone; f++) { p.x = g.portal.x; p.y = g.portal.y; p.iframes = 5; update(g, 1 / 60); }
    assert.equal(g.zone, CAMPAIGN[i + 1], `${where}: walking in leads to the next zone`);
    assert.equal(p.story.reached, i + 1);
  }
  assert.equal(p.ascPoints, 5, 'every trial but the last is behind you');
  releaseInput();
});

test('progress is never lost by replaying an earlier zone', () => {
  const g = newGame();
  const p = g.player;
  p.story = { reached: 9, cleared: 9, at: CAMPAIGN[9].id };
  enterZone(g, CAMPAIGN[2], { quiet: true });
  assert.deepEqual(p.story, { reached: 9, cleared: 9, at: CAMPAIGN[2].id });
  killEnemy(g, endFight(g));
  assert.equal(p.story.cleared, 9);
  assert.ok(g.portal);
  killEnemy(g, endFight(g) || g.enemies[0]);
  assert.equal(p.story.cleared, 9);
});

test('felling Zeus opens the Loom, grants the starting threads once, and the portal leads there', () => {
  const g = newGame();
  const p = g.player;
  const finale = CAMPAIGN[16];
  p.story = { reached: 16, cleared: 16, at: finale.id };
  enterZone(g, finale, { quiet: true });
  assert.equal(g.boss.type, 'zeus');
  assert.equal(g.boss.divine, true);
  assert.deepEqual([p.loom.opened, p.loom.threads.length], [false, 0]);
  g.toasts.length = 0;
  killEnemy(g, g.boss);
  assert.equal(p.story.cleared, CAMPAIGN.length);
  assert.equal(p.loom.opened, true);
  assert.equal(p.loom.threads.length, STARTING_THREADS);
  for (const t of p.loom.threads) assert.equal(t.tier, 1);
  assert.equal(new Set(p.loom.threads.map(t => t.id)).size, STARTING_THREADS);
  assert.equal(g.portal.to, HUB);
  assert.ok(g.toasts.some(t => /Loom/.test(t)));
  assert.ok(p.ascDepths.includes(finale.level), 'the finale is also the last trial');
  for (let f = 0; f < 150 && g.zone === finale; f++) { p.x = g.portal.x; p.y = g.portal.y; p.iframes = 5; update(g, 1 / 60); }
  assert.equal(g.zone, HUB);
  assert.equal(p.story.at, HUB.id);

  // a second victory is not a second inheritance
  enterZone(g, finale, { quiet: true });
  killEnemy(g, g.boss);
  assert.equal(p.loom.threads.length, STARTING_THREADS);
  assert.equal(p.story.cleared, CAMPAIGN.length);
  assert.equal(g.portal.to, HUB);
  releaseInput();
});
