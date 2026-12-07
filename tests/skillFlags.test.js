// Unique rule flags the skill engine honours, and the g.totems / g.minions counters.
import test from 'node:test';
import assert from 'node:assert/strict';
import { on } from '../src/game/events.js';
import { recompute } from '../src/game/state.js';
import { placedOf, minionsOf } from '../src/game/skills/index.js';
import { damageTaken, equipSkill, play, releaseInput, skillArena } from './helpers/sim.js';

const withFlags = (g, mods) => {
  g.player.buffs = [{ id: 'flags', t: 999, mods }];
  recompute(g.player);
};

test('flagAegisCost: skills are paid from Aegis while it lasts', () => {
  const g = skillArena({ dist: 200, free: false });
  equipSkill(g, 'stolenSpark', []);
  withFlags(g, { flagAegisCost: 1, aegis: 500 });
  g.player.aegis = 500; g.player.mana = g.player.manaCap;
  const mana = g.player.mana, casts = [];
  on(g, 'cast', (gg, ev) => casts.push(ev));
  let least = 500;
  for (let i = 0; i < 18; i++) { play(g, 1 / 60, { tap: i === 0 ? ['lmb'] : [], keepMana: false }); least = Math.min(least, g.player.aegis); }
  assert.equal(casts.length, 1, 'the skill was used');
  assert.ok(least < 500, 'aegis paid');
  assert.ok(g.player.mana >= mana - 1e-9, 'mana untouched');
  releaseInput();
});

test('flagCurseOnHit: hits lay the first curse skill', () => {
  const g = skillArena({ dist: 160, count: 2 });
  g.player.known = [...g.player.known, 'evilEye'];
  equipSkill(g, 'splitShot', []);
  withFlags(g, { flagCurseOnHit: 1 });
  play(g, 1, { hold: ['lmb'] });
  assert.ok(g.enemies.some(e => (e.debuffs || []).some(d => d.curse)), 'an enemy was cursed by a hit');
  releaseInput();
});

test('flagTrapsCluster and flagMinesChain', () => {
  const g = skillArena({ dist: 900, count: 1 });
  equipSkill(g, 'stolenSpark', ['deadfall']);
  withFlags(g, { flagTrapsCluster: 1 });
  play(g, 0.3, { tap: ['lmb'] });
  assert.equal(placedOf(g).filter(s => s.kind === 'trap').length, 3, 'three traps per throw');
  const m = skillArena({ dist: 200 });
  equipSkill(m, 'stolenSpark', ['dragonsTeeth']);
  withFlags(m, { flagMinesChain: 1 });
  for (let i = 0; i < 3; i++) play(m, 0.7, { tap: ['lmb'] });
  play(m, 1 / 60, { tap: ['t'] });
  play(m, 0.5);
  assert.equal(placedOf(m).filter(s => s.kind === 'mine').length, 0, 'every mine went off along the chain (order and delay: tests/contentSupports.test.js)');
  assert.ok(damageTaken(m) > 0);
  releaseInput();
});

test('flagArrowsFork forks bow shafts; flagProjectilesReturn turns them back', () => {
  const g = skillArena({ dist: 260, count: 1 });
  equipSkill(g, 'piercingArrow', []);
  withFlags(g, { flagArrowsFork: 1 });
  g.mouseW.x = g.enemies[0].x; g.mouseW.y = g.enemies[0].y;
  let most = 0;
  for (let i = 0; i < 30; i++) { play(g, 1 / 60, i === 0 ? { tap: ['lmb'] } : {}); most = Math.max(most, g.proj.length); }
  assert.equal(most, 2, 'the arrow forked');
  const r = skillArena({ dist: 900, count: 1 });
  equipSkill(r, 'splitShot', []);
  withFlags(r, { flagProjectilesReturn: 1 });
  let back = false;
  for (let i = 0; i < 90; i++) { play(r, 1 / 60, i === 0 ? { tap: ['lmb'] } : {}); back = back || r.proj.some(p => p.back); }
  assert.ok(back, 'a spent shaft came back');
  releaseInput();
});

test('g.minions and g.totems are live arrays; flagMinionsExplode bursts dying minions', () => {
  const g = skillArena({ dist: 60, count: 3 });
  equipSkill(g, 'houndCall', [], 'q');
  play(g, 0.4, { tap: ['q'] });
  assert.equal(g.minions.length, minionsOf(g).length);
  assert.ok(g.minions.length >= 1);
  assert.ok(Array.isArray(g.totems) && g.totems.length === 0);
  withFlags(g, { flagMinionsExplode: 1 });
  const before = damageTaken(g);
  for (const s of minionsOf(g)) { s.x = g.enemies[0].x; s.y = g.enemies[0].y; s.life = 0; }
  play(g, 1 / 60);
  assert.ok(damageTaken(g) > before, 'the burst hurt the enemy beside it');
  releaseInput();
});
