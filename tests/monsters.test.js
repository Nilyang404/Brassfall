// Monster behaviour run headlessly through the real update loop: every AI kind, the assassin's
// vanish, boss phase scripts, and the Chill, Wither and divine-resistance combat rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSSES } from '../src/data/bosses.js';
import { BOSS_IDS, ENEMIES } from '../src/data/enemies.js';
import { SKILLS, SKILL_IDS } from '../src/data/skills.js';
import { HUB, ZONE_BY_ID } from '../src/data/zones.js';
import { DAMAGE_TYPES } from '../src/systems/damage.js';
// game.js first: ai.js sits in an import cycle with enemies.js (via combat.js) and cannot be
// the first game module loaded.
import { createGame, enterZone, respawn, update } from '../src/game/game.js';
import { AI } from '../src/game/ai.js';
import { applyWither, hitEnemy } from '../src/game/combat.js';
import { spawnEnemy as spawnViaEnemies } from '../src/game/enemies.js';
import { approach, chillOf } from '../src/game/moves.js';
import { spawnEnemy } from '../src/game/spawn.js';
import { newPlayer, recompute } from '../src/game/state.js';
import { solid } from '../src/game/world.js';
import { releaseInput } from './helpers/sim.js';

const AI_KINDS = ['melee', 'ranged', 'charger', 'swooper', 'caster', 'brute', 'bomber', 'assassin'];
// State names are a contract with the models (tools/MODELLING.md): ordinary monsters, then bosses.
const MONSTER_STATES = ['idle', 'windup', 'aim', 'wind', 'charge', 'rest', 'fuse', 'cast', 'vanish'];
const BOSS_STATES = ['idle', 'chase', 'volley', 'spiral', 'nova', 'slam', 'rain', 'beam', 'summon', 'blink', 'wind', 'charge', 'rest'];
// The state that shows each kind got round to its signature attack.
const SIGNATURE = {
  melee: ['windup'], ranged: ['aim'], charger: ['wind', 'windup'], swooper: ['wind'], caster: ['cast'],
  brute: ['windup', 'aim'], bomber: ['fuse'], assassin: ['vanish', 'windup'],
};
const MONSTER_IDS = Object.keys(ENEMIES).filter(id => ENEMIES[id].ai !== 'boss');
const NUMERIC = ['x', 'y', 'life', 'maxLife', 'ang', 'st', 'atkT', 'kx', 'ky', 'chill', 'shock', 'speed', 'dmg'];
const hit = (type, dmg) => ({ phys: 0, fire: 0, lightning: 0, cold: 0, styx: 0, [type]: dmg, total: dmg, crit: false });

/** A game standing in the empty hub room at a chosen monster level, with a player nothing can kill. */
function arena(level = 1) {
  releaseInput();
  const g = createGame(newPlayer());
  g.state = 'play';
  g.player.heralds = { gear: false, storm: false, cinder: false };
  recompute(g.player);
  enterZone(g, HUB, { quiet: true });
  g.depth = level;
  return g;
}

/** Advance the real loop; the player stands still and cannot be hurt, so fights run their course. */
function tick(g, seconds, each) {
  const p = g.player;
  for (let i = 0; i < seconds * 60; i++) {
    p.iframes = 1; p.life = p.sheet.maxLife;
    update(g, 1 / 60);
    if (each && each() === false) return false;
  }
  return true;
}

function place(g, type, dist, rarity) {
  const p = g.player;
  const e = spawnEnemy(g, type, p.x + dist, p.y, rarity);
  e.awake = true;
  return e;
}

function assertSane(g, e, where) {
  for (const k of NUMERIC) assert.ok(Number.isFinite(e[k]), `${where}: ${k} is ${e[k]}`);
  assert.ok(!solid(g.level, e.x, e.y), `${where}: walked into a wall`);
}

// ---------- ordinary monsters ----------

test('every monster uses a known AI kind and every kind is used', () => {
  assert.deepEqual(Object.keys(AI).sort(), [...AI_KINDS].sort());
  const used = new Set(MONSTER_IDS.map(id => ENEMIES[id].ai));
  assert.deepEqual([...used].sort(), [...AI_KINDS].sort());
  assert.equal(spawnViaEnemies, spawnEnemy, 'game/enemies.js re-exports the spawner');
  for (const id of MONSTER_IDS) if (ENEMIES[id].shape) assert.ok(MONSTER_IDS.includes(ENEMIES[id].shape) && !ENEMIES[ENEMIES[id].shape].shape, `${id}: shape`);
  assert.equal(ENEMIES.sporeling.shape, 'satyr');
  assert.equal(ENEMIES.riftspawn.shape, 'shade');
});

test('every monster fights for a few seconds beside the player without corrupting its state', () => {
  for (const id of MONSTER_IDS) {
    const kind = ENEMIES[id].ai;
    const g = arena(1);
    const mobs = [place(g, id, 150), place(g, id, -260), place(g, id, 90, 'magic')];
    mobs[1].y += 60;
    const seen = new Set();
    tick(g, 9, () => {
      for (const e of mobs) {
        if (e.dead) continue;
        seen.add(e.state);
        assertSane(g, e, `${id} (${kind}) in state ${e.state}`);
      }
    });
    for (const s of seen) assert.ok(MONSTER_STATES.includes(s), `${id}: undocumented state "${s}"`);
    assert.ok(SIGNATURE[kind].some(s => seen.has(s)), `${id} (${kind}) never attacked: saw ${[...seen]}`);
    const p = g.player;
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.life) && !p.dead, `${id}: player state`);
    for (const b of g.eproj) assert.ok(Number.isFinite(b.x) && Number.isFinite(b.dmg) && DAMAGE_TYPES.includes(b.el), `${id}: projectile`);
    if (kind === 'bomber') assert.ok(mobs.every(e => e.dead), `${id}: bombers die in their own blast`);
    else assert.ok(mobs.every(e => !e.dead && e.life === e.maxLife), `${id}: nothing hurt it`);
    if (kind === 'ranged') assert.ok(g.eproj.length > 0 || seen.has('aim'), `${id}: shoots`);
  }
});

test('monsters really hurt a player who is not protected', () => {
  for (const id of ['satyr', 'stymphalian', 'maenad', 'goldmaid']) {
    // a hit can be dodged, and a bomber gets one try: allow a few fresh attempts
    let hurt = false;
    for (let attempt = 0; attempt < 5 && !hurt; attempt++) {
      const g = arena(1);
      const p = g.player;
      p.iframes = 0; // no grace period from entering the zone
      const never = p.lastHurt;
      place(g, id, 120); place(g, id, -160);
      for (let i = 0; i < 12 * 60 && !hurt; i++) {
        p.life = Math.max(p.life, p.sheet.maxLife * 0.6);
        update(g, 1 / 60);
        hurt = p.lastHurt !== never;
      }
      assert.ok(Number.isFinite(p.life) && p.life <= p.sheet.maxLife);
      if (hurt) assert.ok(p.life < p.sheet.maxLife || p.sheet.lifeRegen > 0, 'the hit cost life');
    }
    assert.ok(hurt, `${id} (${ENEMIES[id].ai}) never landed a hit`);
  }
});

test('an assassin vanishes untouchable, then reappears beside the player and can be hit', () => {
  const id = MONSTER_IDS.find(k => ENEMIES[k].ai === 'assassin');
  let vanishes = 0;
  for (let attempt = 0; attempt < 6; attempt++) {
    const g = arena(1);
    const p = g.player;
    const e = place(g, id, 280);
    e.atkT = 0;
    let wasVanished = false, checkedReturn = false;
    tick(g, 8, () => {
      if (e.state === 'vanish') {
        if (!wasVanished) {
          vanishes++;
          assert.equal(e.invuln, true, 'untouchable while gone');
          const life = e.life;
          hitEnemy(g, e, hit('phys', 1e6), { quiet: true });
          assert.equal(e.life, life, 'hits pass through it');
          assert.equal(e.dead, false);
        }
        wasVanished = true;
      } else if (wasVanished) {
        assert.equal(e.invuln, false, `left "vanish" for "${e.state}" still invulnerable`);
        if (!checkedReturn) {
          assert.equal(e.state, 'windup', 'it arrives already swinging');
          assert.ok(Math.hypot(e.x - p.x, e.y - p.y) < 200, 'it reappears next to the player');
          assert.ok(!solid(g.level, e.x, e.y));
          checkedReturn = true;
        }
        wasVanished = false;
      }
    });
    assert.ok(checkedReturn, 'the assassin used its ambush');
    assert.ok(e.state !== 'vanish' ? e.invuln === false : e.invuln === true);
    hitEnemy(g, e, hit('phys', 1e6), { quiet: true });
    if (e.state !== 'vanish') assert.equal(e.dead, true, 'once back it dies like anything else');
  }
  assert.ok(vanishes >= 6);
});

test('respawn wakes nothing, clears ailments and frees anything stuck mid-vanish', () => {
  const g = arena(1);
  const p = g.player;
  const stuck = place(g, MONSTER_IDS.find(k => ENEMIES[k].ai === 'assassin'), 250);
  const statue = place(g, 'satyr', -200);
  const add = place(g, 'shade', 180);
  Object.assign(stuck, { state: 'vanish', st: 0.4, invuln: true, burn: { dps: 5, t: 3 }, wither: { dps: 5, t: 3 }, chill: 2 });
  Object.assign(statue, { frozen: true, invuln: true }); // league statues stay sealed
  add.summoner = stuck;
  g.eproj.push({ x: p.x, y: p.y, vx: 0, vy: 0, r: 7, life: 4, dmg: 5, el: 'phys' });
  g.timers.push({ t: 1, fn: () => { throw new Error('a stale timer fired after respawn'); } });
  p.dead = true; g.state = 'dead';
  respawn(g);
  assert.deepEqual([stuck.invuln, stuck.state, stuck.awake, stuck.burn, stuck.wither, stuck.chill], [false, 'idle', false, null, null, 0]);
  assert.equal(statue.invuln, true, 'frozen statues keep their shell');
  assert.equal(add.dead, true, 'summoned adds do not outlive the attempt');
  assert.deepEqual([g.eproj.length, g.timers.length, g.state, p.dead], [0, 0, 'play', false]);
  assert.deepEqual([p.x, p.y, p.life], [g.level.start.x, g.level.start.y, p.sheet.maxLife]);
  hitEnemy(g, stuck, hit('phys', 1e6), { quiet: true });
  assert.equal(stuck.dead, true, 'the freed monster can be killed');
  assert.doesNotThrow(() => tick(g, 2));
});

// ---------- bosses ----------

test('every boss advances a phase at each life threshold, enrages last, and stays in documented states', () => {
  for (const id of BOSS_IDS) {
    const zone = Object.values(ZONE_BY_ID).find(z => z.boss === id);
    releaseInput();
    const g = createGame(newPlayer());
    g.state = 'play';
    g.player.heralds = { gear: false, storm: false, cinder: false };
    enterZone(g, zone, { quiet: true });
    const e = g.boss, script = BOSSES[id], p = g.player;
    assert.equal(e.script, script);
    assert.equal(e.divine, !!script.divine);
    assert.equal(e.el, script.el);
    p.x = e.x - 260; p.y = e.y; // inside the arena, within sight
    e.awake = true;
    const seen = new Set(), moves = new Set();
    let lastPhase = 0, adds = 0;
    const watch = () => {
      seen.add(e.state);
      if (e.move) moves.add(e.move.k);
      assert.ok(e.phase >= lastPhase, `${id}: phase went backwards`);
      lastPhase = e.phase;
      assertSane(g, e, `${id} phase ${e.phase} state ${e.state}`);
      adds = Math.max(adds, g.enemies.filter(o => !o.dead && o.summoner === e).length);
      if (e.state !== 'blink') assert.ok(!e.invuln, `${id}: invulnerable outside a blink (state ${e.state})`);
    };
    tick(g, 6, watch);
    assert.equal(e.phase, 0, `${id}: at full life it is in its first phase`);
    assert.equal(e.enraged, false);
    for (let k = 1; k < script.at.length; k++) {
      e.life = e.maxLife * script.at[k] - 1;
      const reached = !tick(g, 12, () => { watch(); return e.phase !== k; });
      assert.ok(reached, `${id}: never entered phase ${k + 1} at ${Math.round(script.at[k] * 100)}% life (stuck in ${e.state})`);
      assert.equal(e.enraged, k === script.at.length - 1, `${id}: enrage only in the last phase`);
      if (script.rotate) assert.equal(e.el, script.rotate[k % script.rotate.length], `${id}: element rotates with the phase`);
      else assert.equal(e.el, script.el);
      tick(g, 7, watch);
      assert.equal(e.phase, k, `${id}: holds its phase while life holds`);
    }
    for (const s of seen) assert.ok(BOSS_STATES.includes(s), `${id}: undocumented state "${s}"`);
    assert.ok(moves.size >= 3, `${id}: used ${[...moves]}`);
    for (const k of moves) assert.ok(script.phases.flat().some(m => m.k === k), `${id}: move ${k} is not in its script`);
    assert.ok(adds <= 14, `${id}: ${adds} adds alive at once`);
    for (const o of g.enemies) if (o.summoner === e) assert.ok(o.noLoot && o.xp === 0 && o.awake, `${id}: adds are worth nothing`);
    for (const b of g.eproj) assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.dmg) && DAMAGE_TYPES.includes(b.el), `${id}: projectile`);
    if (ENEMIES[id].speed === 0 && !script.phases.flat().some(m => m.k === 'blink')) {
      assert.deepEqual([e.x, e.y], [g.level.bossPos.x, g.level.bossPos.y], `${id}: a rooted boss stays put`);
    }
    assert.ok(!p.dead && Number.isFinite(p.x) && Number.isFinite(p.life));
  }
});

test('a dying boss takes its summoned adds with it and a respawn resets the fight', () => {
  const zone = Object.values(ZONE_BY_ID).find(z => z.boss === 'hades');
  const g = createGame(newPlayer());
  g.state = 'play';
  g.player.heralds = { gear: false, storm: false, cinder: false };
  enterZone(g, zone, { quiet: true });
  const e = g.boss, p = g.player;
  g.enemies = [e];
  p.x = e.x - 240; p.y = e.y;
  e.awake = true;
  e.life = e.maxLife * 0.2;
  tick(g, 20, () => !(e.phase === 2 && g.enemies.some(o => o.summoner === e)));
  if (!g.enemies.some(o => o.summoner === e)) { const add = spawnEnemy(g, 'shade', e.x + 80, e.y); add.summoner = e; }
  assert.ok(e.enraged);

  p.dead = true; g.state = 'dead';
  respawn(g);
  assert.deepEqual([e.life, e.phase, e.enraged, e.move, e.seq], [e.maxLife, 0, false, null, 0]);
  assert.deepEqual([e.x, e.y], [g.level.bossPos.x, g.level.bossPos.y]);
  assert.ok(g.enemies.filter(o => o.summoner === e).every(o => o.dead));

  const add = spawnEnemy(g, 'shade', e.x + 80, e.y);
  add.summoner = e;
  const bystander = spawnEnemy(g, 'shade', e.x - 80, e.y);
  const kills = g.kills;
  hitEnemy(g, e, hit('styx', e.maxLife * 2), { quiet: true });
  assert.equal(e.dead, true);
  assert.equal(add.dead, true, 'its retinue falls with it');
  assert.equal(bystander.dead, false);
  assert.equal(g.kills, kills + 1, 'adds are not counted as kills');
  assert.equal(g.boss, null);
  assert.ok(g.portal);
  assert.doesNotThrow(() => tick(g, 2));
});

// ---------- chill, wither, divine ----------

test('cold hits Chill: the monster is slowed for a while, bosses less so', () => {
  const g = arena(1);
  const a = place(g, 'drowned', 300), b = place(g, 'drowned', 300);
  a.speed = b.speed = ENEMIES.drowned.speed;
  a.los = b.los = true;
  assert.equal(chillOf(a), 1);
  hitEnemy(g, a, hit('cold', 1), { quiet: true });
  hitEnemy(g, b, hit('phys', 1), { quiet: true });
  assert.ok(a.chill > 0, 'cold chills');
  assert.ok(!(b.chill > 0), 'other damage does not');
  assert.ok(chillOf(a) < 1 && chillOf(b) === 1);
  const x0 = a.x;
  for (let i = 0; i < 30; i++) { approach(g, a, 1 / 60); approach(g, b, 1 / 60); }
  const movedA = x0 - a.x, movedB = x0 - b.x;
  assert.ok(movedB > 0 && movedA > 0 && movedA < movedB, `chilled ${movedA} vs ${movedB}`);
  assert.ok(Math.abs(movedA / movedB - chillOf(a)) < 0.02, 'slowed by exactly the chill factor');

  const boss = spawnEnemy(g, 'charon', a.x, a.y + 150, 'boss');
  hitEnemy(g, boss, hit('cold', 1), { quiet: true });
  assert.ok(boss.chill > 0 && chillOf(boss) < 1 && chillOf(boss) > chillOf(a), 'bosses shrug off part of it');

  // a mixed hit chills too, and the chill wears off in the real loop
  const c = place(g, 'drowned', 200);
  hitEnemy(g, c, { ...hit('phys', 2), cold: 1, total: 3 }, { quiet: true });
  assert.ok(c.chill > 0);
  tick(g, 1);
  assert.ok(c.chill > 0, 'still chilled a second later');
  tick(g, 9);
  assert.ok(c.chill <= 0 && chillOf(c) === 1, 'the chill wears off');
  // refreshing does not stack beyond one duration
  hitEnemy(g, c, hit('cold', 1), { quiet: true });
  const once = c.chill;
  hitEnemy(g, c, hit('cold', 1), { quiet: true });
  assert.equal(c.chill, once);
});

test('styx hits Wither: damage over time, more damage taken, and it can kill', () => {
  const g = arena(1);
  const fresh = place(g, 'cyclops', 250), rotting = place(g, 'cyclops', -250);
  for (const e of [fresh, rotting]) { e.life = e.maxLife = 1e6; }
  assert.equal(rotting.wither, null);
  hitEnemy(g, rotting, hit('styx', 100), { quiet: true });
  assert.ok(rotting.wither && rotting.wither.dps > 0 && rotting.wither.t > 0, 'styx withers');
  assert.equal(rotting.life, 1e6 - 100, 'the first hit lands at face value');
  hitEnemy(g, fresh, hit('fire', 100), { quiet: true });
  assert.equal(fresh.wither, null, 'other damage does not wither');

  // the rot ticks on its own in the real loop, then ends
  const before = rotting.life, dps = rotting.wither.dps;
  tick(g, 1);
  const lost = before - rotting.life;
  assert.ok(lost > 0, 'withered monsters lose life with no further hits');
  assert.ok(Math.abs(lost - dps) < dps * 0.1, `about one second of rot (${lost} of ${dps})`);
  assert.equal(fresh.life, 1e6 - 100, 'the fresh monster does not');
  tick(g, 10);
  assert.equal(rotting.wither, null, 'the wither runs out');
  const settled = rotting.life;
  tick(g, 1);
  assert.equal(rotting.life, settled);

  // a withered target takes more from every hit; a stronger wither replaces, a weaker one only lingers
  applyWither(rotting, 5, 4);
  const l0 = rotting.life, f0 = fresh.life;
  hitEnemy(g, rotting, hit('phys', 100), { quiet: true });
  hitEnemy(g, fresh, hit('phys', 100), { quiet: true });
  assert.equal(f0 - fresh.life, 100);
  assert.ok(l0 - rotting.life > 100, 'withered targets take more damage');
  applyWither(rotting, 50, 4);
  assert.equal(rotting.wither.dps, 50);
  rotting.wither.t = 0.5;
  applyWither(rotting, 1, 4);
  assert.equal(rotting.wither.dps, 50, 'a weaker wither does not overwrite a stronger one');
  assert.ok(rotting.wither.t > 0.5, 'but it extends it');

  const doomed = place(g, 'satyr', 220);
  const kills = g.kills;
  doomed.life = 3;
  applyWither(doomed, 30, 4);
  tick(g, 1);
  assert.equal(doomed.dead, true, 'wither finishes what it started');
  assert.equal(g.kills, kills + 1);

  // invulnerable things neither take the hit nor keep the rot
  const ghost = place(g, 'satyr', 260);
  ghost.invuln = true;
  hitEnemy(g, ghost, hit('styx', 100), { quiet: true });
  assert.equal(ghost.wither, null);
  assert.equal(ghost.life, ghost.maxLife);
});

test('the divine resist everything except Styx damage', () => {
  const g = arena(1);
  const mortal = place(g, 'cyclops', 300), god = place(g, 'cyclops', -300);
  god.divine = true;
  for (const e of [mortal, god]) { e.life = e.maxLife = 1e6; }
  const dealt = (e, h) => { const l = e.life; e.wither = null; e.shock = 0; hitEnemy(g, e, h, { quiet: true }); return l - e.life; };
  let resisted = null;
  for (const type of DAMAGE_TYPES) {
    const m = dealt(mortal, hit(type, 100)), d = dealt(god, hit(type, 100));
    assert.equal(m, 100, `${type} on a mortal`);
    if (type === 'styx') { assert.equal(d, 100, 'Styx damage is not resisted'); continue; }
    assert.ok(d < 100 && d > 0, `${type} on a god: ${d}`);
    if (resisted === null) resisted = d;
    assert.ok(Math.abs(d - resisted) < 1e-9, 'every other type is resisted alike');
  }
  // only the non-Styx part of a mixed hit is reduced
  const mixed = dealt(god, { ...hit('phys', 100), styx: 100, total: 200 });
  assert.ok(Math.abs(mixed - (resisted + 100)) < 1e-9, `mixed hit ${mixed}`);
  // styx still Withers a god, and the wither then amplifies resisted hits as usual
  hitEnemy(g, god, hit('styx', 50), { quiet: true });
  assert.ok(god.wither);
  const l = god.life;
  hitEnemy(g, god, hit('phys', 100), { quiet: true });
  assert.ok(l - god.life > resisted && l - god.life < 100);

  // divinity comes from the boss script, and only bosses have one
  for (const id of BOSS_IDS) assert.equal(spawnEnemy(g, id, 0, 0, 'boss').divine, !!BOSSES[id].divine, id);
  assert.ok(BOSS_IDS.some(id => BOSSES[id].divine) && BOSS_IDS.some(id => !BOSSES[id].divine));
  assert.equal(spawnEnemy(g, 'zeus', 0, 0, 'boss').divine, true);
  assert.equal(spawnEnemy(g, 'hydra', 0, 0, 'boss').divine, false);
  for (const id of MONSTER_IDS) assert.equal(spawnEnemy(g, id, 0, 0).divine, false, id);
});

// ---------- player minions ----------

test('sentry skills declare how their minion moves, and the game honours it', () => {
  const sentries = SKILL_IDS.filter(id => SKILLS[id].type === 'sentry');
  assert.ok(sentries.length >= 2);
  for (const id of SKILL_IDS) {
    if (SKILLS[id].type !== 'sentry') { assert.equal(SKILLS[id].minion, undefined, `${id}: only sentries have minions`); continue; }
    assert.ok([undefined, 'chase', 'follow'].includes(SKILLS[id].minion), `${id}: minion ${SKILLS[id].minion}`);
  }
  assert.ok(sentries.some(id => SKILLS[id].minion === 'chase') && sentries.some(id => SKILLS[id].minion === 'follow'));
});
