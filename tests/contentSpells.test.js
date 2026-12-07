// Spells area: the roster entries (docs/roster.json), their executors in simulated fights, the
// spell world (lingering entities, spell DoTs, corpses) and the comic VFX layer drawing it all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import '../src/locales/index.js';
import { hasTranslation } from '../src/core/i18n.js';
import { SKILLS } from '../src/data/skills/index.js';
import { radiusOf } from '../src/systems/stats.js';
import { SPELLS } from '../src/data/skills/active/spells.js';
import { EXECUTE, makeCaster } from '../src/game/skills/index.js';
import { killEnemy } from '../src/game/combat.js';
import { entitiesOf, segDist, spawnEntity, spellWorld } from '../src/game/skills/executors/spellWorld.js';
import { createSpellVfx, SPELL_FX_KINDS } from '../src/render3d/vfxSkills/spells.js';
import { SKILL_VFX, SKILL_VFX_LAYERS } from '../src/render3d/vfxSkills/index.js';
import { damageTaken, equipSkill, play, skillArena } from './helpers/sim.js';

const ROSTER = JSON.parse(readFileSync(new URL('../docs/roster.json', import.meta.url), 'utf8'));
const IDS = ['prometheanFire', 'khioneNeedle', 'demeterGrief', 'thunderOmen', 'phlegethonWall', 'hyperboreanMist', 'thanatosKiss', 'miasma',
  'funeralPyre', 'crossroads', 'prophecy', 'burntOffering', 'stolenSpark', 'moonBlade', 'dissonance', 'dirge'];

/** Cast a spell once from the player at a point (bypassing input, cost and cast time). */
function cast(g, id, x, y) {
  equipSkill(g, id, []);
  const p = g.player, c = makeCaster(g, 'player', id);
  EXECUTE[SKILLS[id].type](g, c, SKILLS[id], { x, y, ang: Math.atan2(y - p.y, x - p.x) });
}
const wait = (g, s) => play(g, s);
const first = g => g.enemies[0];

test('spells: every roster entry of the area is implemented with its roster numbers', () => {
  for (const id of IDS) {
    const r = ROSTER.actives.find(a => a.id === id), s = SKILLS[id];
    assert.ok(r && s, id);
    assert.equal(s.name, r.name, id);
    assert.equal(s.desc, r.desc, id);
    assert.equal(s.kind, 'spell', id);
    assert.deepEqual([...s.tags].sort(), [...r.tags].sort(), `${id} tags`);
    for (const [k, rk] of [['cost', 'cost'], ['castTime', 'time'], ['reqLevel', 'reqLevel'], ['eff', 'eff'], ['baseCrit', 'baseCrit']]) assert.equal(s[k], r[rk], `${id}.${k}`);
    assert.deepEqual(s.base, r.base, `${id} base`);
    assert.ok(!s.cd, `${id} has no cooldown`);
    assert.equal(typeof EXECUTE[s.type], 'function', `${id}: executor ${s.type}`);
    assert.ok(hasTranslation(s.name, 'zh-CN') && hasTranslation(s.desc, 'zh-CN'), `${id} zh`);
  }
  assert.equal(Object.keys(SPELLS).length, IDS.length, 'no stray spells in the table');
});

test('Promethean Fire: bursts on the first enemy it meets, bigger the farther it flew, and can ignite', () => {
  const g = skillArena({ dist: 300, count: 1, life: 1e6 });
  cast(g, 'prometheanFire', first(g).x, first(g).y);
  assert.equal(entitiesOf(g, 'prometheanFire', 'fireball').length, 1);
  wait(g, 0.6);
  assert.ok(damageTaken(g) > 0, 'the fireball hit');
  assert.equal(entitiesOf(g, 'prometheanFire').length, 0, 'it burst');
  assert.ok(g.fx.some(f => f.kind === 'spSmokeRing'));
  assert.deepEqual(SKILLS.prometheanFire.ail, { ignite: 25 });
});

test("Khione's Needle pierces every enemy in its path; Demeter's Grief bursts around live needles and freezes", () => {
  const g = skillArena({ dist: 160, count: 3, life: 1e6 });
  const p = g.player;
  const c = first(g), a = Math.atan2(c.y - p.y, c.x - p.x); // toward the open arena centre
  g.enemies.forEach((e, i) => { e.x = p.x + Math.cos(a) * (60 + i * 25); e.y = p.y + Math.sin(a) * (60 + i * 25); });
  cast(g, 'khioneNeedle', p.x + Math.cos(a) * 400, p.y + Math.sin(a) * 400);
  wait(g, 0.55);
  assert.ok(g.enemies.every(e => e.life < e.maxLife), 'all three pierced');
  const needles = entitiesOf(g, 'khioneNeedle', 'needle');
  assert.equal(needles.length, 1, 'the needle flies on (it lives 2.5 s)');
  const far = skillArena({ dist: 500, count: 1, life: 100 });
  const n = far.enemies[0];
  spawnEntity(far, { kind: 'needle', skill: 'khioneNeedle', x: n.x + 20, y: n.y, update: () => false });
  cast(far, 'demeterGrief', n.x, n.y);
  assert.ok(n.life < n.maxLife || n.dead, 'the nova burst at the needle, far from the caster');
  assert.ok(n.dead || n.freeze > 0, 'a hit over 15% of its life froze it');
});

test('Omen of the Thunderer: sigils strike on their own after 1.6 s; recasting once primed sets them off', () => {
  const g = skillArena({ dist: 200, count: 1, life: 1e6 });
  const e = first(g);
  cast(g, 'thunderOmen', e.x, e.y);
  wait(g, 1.0);
  assert.equal(damageTaken(g), 0, 'not yet');
  wait(g, 0.8);
  assert.ok(damageTaken(g) > 0, 'the sigil struck');
  const h = skillArena({ dist: 200, count: 1, life: 1e6 });
  cast(h, 'thunderOmen', first(h).x, first(h).y);
  cast(h, 'thunderOmen', first(h).x + 30, first(h).y);
  assert.equal(entitiesOf(h, 'thunderOmen', 'sigil').length, 2, 'unprimed: a second sigil');
  wait(h, 0.6);
  cast(h, 'thunderOmen', first(h).x, first(h).y);
  assert.ok(damageTaken(h) > 0, 'primed sigils went off at once');
  assert.equal(entitiesOf(h, 'thunderOmen', 'sigil').length, 0);
  for (let i = 0; i < 5; i++) cast(h, 'thunderOmen', first(h).x, first(h).y + i);
  assert.ok(entitiesOf(h, 'thunderOmen', 'sigil').length <= 3, 'at most three');
});

test('Wall of Phlegethon burns what stands in it and feeds fire to projectiles crossing it', () => {
  const g = skillArena({ dist: 200, count: 1, life: 1e6 });
  const e = first(g);
  cast(g, 'phlegethonWall', e.x, e.y);
  const wall = entitiesOf(g, 'phlegethonWall', 'wall')[0];
  assert.ok(Math.abs(Math.hypot(wall.bx - wall.ax, wall.by - wall.ay) - 280 * radiusOf(wall.caster.sheet.area)) < 1, 'a wall 280 long');
  assert.ok(segDist(e.x, e.y, wall.ax, wall.ay, wall.bx, wall.by) < 1, 'across the aim point');
  wait(g, 1);
  assert.ok(e.burn && e.burn.dps > 0 && damageTaken(g) > 0, 'standing in it burns');
  g.enemies = []; // nothing for the shaft to hit
  const caster = makeCaster(g, 'player', 'phlegethonWall');
  g.proj.push({ skill: 'splitShot', caster, hit: [], kind: 'shaft', x: wall.x, y: wall.y, vx: 0, vy: 0, r: 7, life: 1, pierce: 9, chain: 0, fork: 0 });
  wait(g, 1 / 60);
  const shaft = g.proj.find(pr => pr.phleg);
  assert.ok(shaft && shaft.caster.sheet.add.fire > caster.sheet.add.fire, 'the shaft gained added fire');
  wait(g, 4);
  assert.equal(entitiesOf(g, 'phlegethonWall').length, 0, 'the wall fades after 4 s');
});

test('Hyperborean Mist creeps to the aim point over 3 s, chilling, then bursts', () => {
  const g = skillArena({ dist: 260, count: 1, life: 1e6 });
  const e = first(g);
  cast(g, 'hyperboreanMist', e.x, e.y);
  wait(g, 1.5);
  const mist = entitiesOf(g, 'hyperboreanMist', 'mist')[0];
  assert.ok(mist && Math.hypot(mist.x - g.player.x, mist.y - g.player.y) > 60, 'it moved out');
  wait(g, 1.4);
  const before = damageTaken(g);
  assert.ok(e.chill > 0, 'chilled');
  wait(g, 0.3);
  assert.equal(entitiesOf(g, 'hyperboreanMist').length, 0, 'it stopped and burst');
  assert.ok(damageTaken(g) > before, 'the burst hit');
});

test('Kiss of Thanatos: a small hit, then Styx over time that heals you per afflicted enemy', () => {
  const g = skillArena({ dist: 160, count: 1, life: 1e6 });
  const e = first(g), p = g.player;
  cast(g, 'thanatosKiss', e.x, e.y);
  wait(g, 0.6);
  assert.ok(e.spellDots && e.spellDots.thanatosKiss, 'afflicted');
  const afterHit = damageTaken(g);
  p.life = p.sheet.maxLife * 0.5;
  const low = p.life;
  wait(g, 1);
  assert.ok(damageTaken(g) > afterHit, 'the DoT ticks');
  assert.ok(p.life > low, 'you drink the warmth');
  cast(g, 'thanatosKiss', e.x, e.y);
  wait(g, 0.6);
  assert.equal(Object.keys(e.spellDots).length, 1, 'refreshes, does not stack');
});

test('Ritual Miasma afflicts an area and spreads on death with what it had left', () => {
  const g = skillArena({ dist: 200, count: 3, life: 1e6 });
  const [a, b, c] = g.enemies;
  b.x = a.x + 300; b.y = a.y; c.x = a.x + 90; c.y = a.y;
  cast(g, 'miasma', a.x - 20, a.y);
  assert.ok(a.spellDots.miasma && !b.spellDots, 'near the aim point only');
  b.x = a.x + 60; // walks up to the dying host
  c.spellDots = null;
  killEnemy(g, a);
  assert.ok(b.spellDots && b.spellDots.miasma, 'spread to the neighbour');
  assert.ok(g.spellWorld.spreads.length > 0, 'a tendril is drawn');
});

test('Pyre of Patroklos detonates the corpse nearest the cursor for base + 6% of its life', () => {
  const g = skillArena({ dist: 200, count: 2, life: 1e6 });
  const [dead, near] = g.enemies;
  near.x = dead.x + 40; near.y = dead.y;
  spellWorld(g);
  dead.maxLife = 50000;
  killEnemy(g, dead);
  assert.equal(g.spellWorld.corpses.length, 1, 'the corpse is remembered');
  cast(g, 'funeralPyre', dead.x, dead.y);
  wait(g, 0.3);
  const dealt = near.maxLife - near.life;
  assert.ok(dealt > 50000 * 0.06 * 0.5, `the corpse's life fed the fire (${Math.round(dealt)})`);
  assert.equal(g.spellWorld.corpses.length, 0, 'consumed');
  const empty = skillArena({ dist: 200, count: 1 });
  cast(empty, 'funeralPyre', first(empty).x, first(empty).y);
  wait(empty, 0.3);
  assert.ok(damageTaken(empty) > 0, 'no corpse: a bare flare of the base damage');
});

test('Crossroads rots and Withers; Burnt Offering burns and feeds you kills; at most 3 / 2 of them', () => {
  const g = skillArena({ dist: 200, count: 1, life: 1e6 });
  const e = first(g);
  cast(g, 'crossroads', e.x, e.y);
  wait(g, 2.2);
  assert.ok(damageTaken(g) > 0 && e.wither && e.wither.n >= 2, 'Styx DoT and a Wither stack each second');
  for (let i = 0; i < 4; i++) cast(g, 'crossroads', e.x + i, e.y);
  assert.equal(entitiesOf(g, 'crossroads', 'zone').length, 3);
  const h = skillArena({ dist: 200, count: 1, life: 1e6 });
  const v = first(h), p = h.player;
  cast(h, 'burntOffering', v.x, v.y);
  wait(h, 0.5);
  assert.ok(v.burn && v.burn.dps > 0, 'burning');
  p.life = p.sheet.maxLife * 0.5;
  const low = p.life;
  killEnemy(h, v);
  assert.ok(p.life >= low + p.sheet.maxLife * 0.009, 'a death in the fire heals 1%');
  for (let i = 0; i < 3; i++) cast(h, 'burntOffering', v.x + i, v.y);
  assert.equal(entitiesOf(h, 'burntOffering', 'zone').length, 2);
});

test('Fulfilment: a marked point, a star 1.2 s later, then burning ground', () => {
  const g = skillArena({ dist: 220, count: 1, life: 1e6 });
  const e = first(g);
  cast(g, 'prophecy', e.x, e.y);
  assert.ok(g.fx.some(f => f.kind === 'spMark') && g.fx.some(f => f.kind === 'shell'));
  wait(g, 1.0);
  assert.equal(damageTaken(g), 0, 'not yet');
  wait(g, 0.4);
  const impact = damageTaken(g);
  assert.ok(impact > 0, 'the star fell');
  assert.equal(entitiesOf(g, 'prophecy', 'zone').length, 1, 'burning ground');
  wait(g, 1);
  assert.ok(damageTaken(g) > impact, 'the ground burns');
});

test('Dirge slows and Withers twice; Dissonance deepens the Chill each tick up to 30%', () => {
  const g = skillArena({ dist: 150, count: 1, life: 1e6 });
  const e = first(g);
  cast(g, 'dirge', e.x, e.y);
  wait(g, 0.5);
  assert.ok(e.wither && e.wither.n >= 2, 'two stacks');
  assert.ok(e.debuffs.some(d => d.id === 'slow:dirge' && d.slow > 0), 'slowed');
  const h = skillArena({ dist: 150, count: 1, life: 1e9 });
  equipSkill(h, 'dissonance', []);
  play(h, 2, { hold: ['lmb'] });
  assert.ok(first(h).chillAmt >= 0.29 && first(h).chillAmt <= 0.3001, `chill ${first(h).chillAmt}`);
});

test('spell world survives wiped timers and a new level', () => {
  const g = skillArena({ dist: 200, count: 1, life: 1e6 });
  cast(g, 'crossroads', first(g).x, first(g).y);
  g.timers = [];
  wait(g, 1);
  cast(g, 'crossroads', first(g).x, first(g).y);
  assert.equal(g.timers.filter(t => t === g.spellWorld.ticker).length, 1, 'one ticker');
  g.level = { ...g.level };
  assert.equal(entitiesOf(g, 'crossroads').length, 0, 'a new level starts clean');
});

test('spell VFX: the layer draws every fx kind and world entity without non-finite transforms', () => {
  const scene = new THREE.Scene();
  const kit = { dots: { add() {} }, disc() {}, star() {} };
  const layer = createSpellVfx(scene, kit);
  const g = skillArena({ dist: 200, count: 2, life: 1e6 });
  const e = first(g);
  for (const id of ['prometheanFire', 'khioneNeedle', 'thanatosKiss', 'thunderOmen', 'phlegethonWall', 'hyperboreanMist', 'crossroads', 'burntOffering', 'miasma']) cast(g, id, e.x, e.y);
  e.freeze = 1;
  wait(g, 0.3);
  layer.begin();
  for (const kind of SPELL_FX_KINDS) for (const k of [0, 0.3, 0.7, 1]) layer.fx[kind]({ kind, x: 10, y: 20, r: 100, el: 'fire', seed: 3, ang: 0.5, arc: 0.4 }, k);
  layer.draw(g);
  layer.end();
  let meshes = 0;
  scene.traverse(o => {
    if (!o.isInstancedMesh || !o.count) return;
    meshes++;
    assert.ok(o.instanceMatrix.array.slice(0, o.count * 16).every(Number.isFinite), 'finite');
  });
  assert.ok(meshes >= 6, `shapes were drawn (${meshes})`);
  for (const kind of SPELL_FX_KINDS) assert.equal(typeof SKILL_VFX[kind], 'function', kind);
  assert.ok(SKILL_VFX_LAYERS.length >= 1);
});
