// Scoped modifier engine and every skill executor, exercised through the real game loop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { input } from '../src/core/input.js';
import { computeSheet, sourceWeight, sumMods } from '../src/systems/stats.js';
import { describeSources } from '../src/data/text.js';
import { SKILLS, SKILL_IDS } from '../src/data/skills.js';
import { recompute, sheetSources } from '../src/game/state.js';
import { bootGame, fightFor } from './helpers/sim.js';

test('tag-scoped sources apply only to matching skills', () => {
  const src = [{ mods: { moreDamage: 50 }, tag: ['projectile', 'area'] }];
  assert.equal(computeSheet(src, 1).damageMore, 1);
  assert.equal(computeSheet(src, 1, { tags: ['melee'] }).damageMore, 1);
  assert.equal(computeSheet(src, 1, { tags: ['fire', 'area'] }).damageMore, 1.5);
});

test('conditions gate sources and `not` inverts them', () => {
  const on = { mods: { incFire: 40 }, cond: 'lowLife' }, off = { mods: { incFire: 10 }, cond: 'lowLife', not: true };
  assert.equal(computeSheet([on, off], 1, { conds: { lowLife: true } }).inc.fire, 40);
  assert.equal(computeSheet([on, off], 1, { conds: {} }).inc.fire, 10);
});

test('per-counter sources scale, cap, and stack `more` linearly', () => {
  const src = { mods: { moreDamage: 4, life: 5 }, per: 'recentKills', max: 10 };
  assert.equal(sourceWeight(src, { counts: { recentKills: 3 } }), 3);
  assert.equal(sourceWeight(src, { counts: { recentKills: 99 } }), 10);
  assert.equal(sourceWeight(src, {}), 0);
  const m = sumMods([src], { counts: { recentKills: 5 } });
  assert.ok(Math.abs(m.moreDamage - 1.2) < 1e-9);
  assert.equal(m.life, 25);
});

test('nested arrays of sources flatten and inputs are not mutated', () => {
  const a = Object.freeze({ life: 10 }), b = Object.freeze({ mods: Object.freeze({ life: 5 }), cond: 'moving' });
  const m = sumMods([[a, [b, null]], undefined], { conds: { moving: true } });
  assert.equal(m.life, 15);
});

test('describeSources words every scope', () => {
  const lines = describeSources([{ incFire: 10 }, { mods: { moreDamage: 4 }, per: 'recentKills', max: 10 }, { mods: { incDamage: 30 }, tag: 'projectile', cond: 'lowLife' }]);
  assert.equal(lines.length, 3);
  assert.match(lines[1], /per enemy Killed Recently \(up to 10\)/);
  assert.match(lines[2], /with Projectile skills while on Low Life/);
});

test('behaviour stats reach the sheet with sane clamps', () => {
  const s = computeSheet([{ dodge: 500, cullThreshold: 90, corpseExplode: 250, bloodCost: 1, maxSentries: 2, moreTaken: -20, skillLevel: 2 }]);
  assert.equal(s.dodge, 60);
  assert.equal(s.cull, 40);
  assert.equal(s.corpseExplode, 100);
  assert.equal(s.bloodCost, true);
  assert.equal(s.maxSentries, 5);
  assert.ok(Math.abs(s.takenMore - 0.8) < 1e-9);
  assert.equal(s.skillLevel, 2);
});

test('every skill has an executor and can be used in a real fight', () => {
  for (const id of SKILL_IDS) {
    // maps are random: a placed or lobbed skill can land behind a wall, so a skill gets up to
    // three fresh fights to deal damage before it counts as broken
    let g, p, fight = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      g = bootGame(2);
      p = g.player;
      p.slots = { lmb: id, rmb: null, q: null, e: null, r: null };
      recompute(p);
      assert.doesNotThrow(() => { fight = fightFor(g, 12); }, `skill ${id}`);
      if (fight.dealt || !Object.keys(SKILLS[id].base).length) break;
      input.keys.clear(); input.mouse.lmb = false; input.mouse.rmb = false;
    }
    if (Object.keys(SKILLS[id].base).length) assert.ok(fight.dealt, `${id} dealt damage (kills ${fight.kills})`);
    else if (SKILLS[id].kind === 'curse') assert.ok(g.enemies.some(e => (e.debuffs || []).some(d => d.curse)), `${id} cursed something`);
    else assert.ok(p.buffs.length > 0 || (p.cds[id] || 0) > 0, `${id} applied its buff`);
    assert.ok(Number.isFinite(p.life) && Number.isFinite(p.x) && Number.isFinite(p.mana), `${id} left sane state`);
    input.keys.clear(); input.mouse.lmb = false; input.mouse.rmb = false;
  }
});

test('conditions update the sheet during play', () => {
  const g = bootGame(1);
  const p = g.player;
  p.passives = [];
  const base = p.sheet.inc.phys;
  // inject a kill-scaling source through a buff, then fight
  p.buffs = [{ id: 'test', t: 999, mods: { mods: { incPhys: 10 }, per: 'recentKills', max: 5 } }];
  // the nearest monster can be the zone's guardian, which a level-1 character needs a while to fell
  let kills = 0;
  for (let round = 0; round < 4 && kills === 0; round++) kills += fightFor(g, 15).kills;
  assert.ok(kills > 0, 'something died within a minute');
  assert.ok(p.counts.recentKills >= 0);
  // the live sheet must match a fresh computation from the tracked context
  const fresh = computeSheet(sheetSources(p), p.level, { conds: p.conds, counts: p.counts });
  assert.equal(p.sheet.inc.phys, fresh.inc.phys);
  assert.ok(fresh.inc.phys >= base, 'kill-scaling source never lowers damage');
  input.keys.clear(); input.mouse.lmb = false; input.mouse.rmb = false;
});
