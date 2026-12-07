// Ranged area: the bow, bolt, jar, trap and feather skills behave as docs/roster.json describes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SKILLS } from '../src/data/skills/index.js';
import { EXECUTE, placedOf } from '../src/game/skills/index.js';
import { playerCaster, cursorAim } from '../src/game/skills/casters.js';
import { execute } from '../src/game/skills/use.js';
import { update as stepGame } from '../src/game/game.js';
import { armed, convertedSheet } from '../src/game/skills/executors/ranged.js';
import { zonesOf, fuseRadius } from '../src/game/skills/executors/projectileZones.js';
import { SHAFT_HOOKS } from '../src/game/skills/executors/projectileHooks.js';
import { hasTranslation } from '../src/core/i18n.js';
import '../src/locales/index.js';
import { damageTaken, equipSkill, play, releaseInput, skillArena } from './helpers/sim.js';

const ROSTER = JSON.parse(readFileSync(new URL('../docs/roster.json', import.meta.url), 'utf8'));
const OURS = ['splitShot', 'piercingArrow', 'snare', 'arrowRain', 'plagueArrows', 'thunderArrow', 'fuseArrow', 'oxybeles', 'kerykeionBolt', 'stymphalianFeathers', 'hydraVenom'];
const rosterOf = id => ROSTER.actives.find(a => a.id === id);

/** Use a skill once from the player at the cursor (no cost, no cast time). */
function useOnce(g, id) {
  equipSkill(g, id, []);
  execute(g, playerCaster(g, id), SKILLS[id], cursorAim(g));
}
const run = (g, seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(g, 1 / 60); };

test('ranged: every skill matches its roster entry and has an executor', () => {
  for (const id of OURS) {
    const s = SKILLS[id], r = rosterOf(id);
    assert.ok(s && r, id);
    assert.equal(typeof EXECUTE[s.type], 'function', `${id}: ${s.type}`);
    assert.equal(s.name, r.name, id);
    assert.equal(s.kind, r.kind, id);
    assert.equal(s.reqLevel, r.reqLevel, id);
    assert.equal(s.cost, r.cost, id);
    assert.deepEqual([...s.tags].sort(), [...r.tags].sort(), `${id} tags`);
    assert.ok(Object.keys(s.base).length > 0, `${id} has a base (weapon-only skills keep a small one)`);
    assert.ok(hasTranslation(s.name, 'zh-CN') && hasTranslation(s.desc, 'zh-CN'), `${id} zh`);
  }
  assert.equal(SKILLS.snare.form, 'trap');
  assert.equal(SKILLS.oxybeles.form, 'totem');
  assert.ok(!SKILLS.snare.tags.includes('construct'));
});

test('Split Shot fans three shafts over 30 degrees', () => {
  const g = skillArena();
  useOnce(g, 'splitShot');
  const angs = g.proj.map(p => Math.atan2(p.vy, p.vx)).sort((a, b) => a - b);
  assert.equal(angs.length, 3);
  assert.ok(Math.abs(angs[2] - angs[0] - 0.52) < 0.02, `spread ${angs[2] - angs[0]}`);
});

test('Starpiercer pierces every enemy and hits harder the further it flew', () => {
  const near = skillArena({ dist: 90, count: 1 }), far = skillArena({ dist: 640, count: 1 });
  for (const g of [near, far]) for (let i = 0; i < 40; i++) { useOnce(g, 'piercingArrow'); run(g, 0.05); }
  run(near, 1); run(far, 1);
  const ratio = damageTaken(far) / damageTaken(near);
  assert.ok(ratio > 1.2 && ratio < 1.8, `far / near = ${ratio}`);
  const line = skillArena({ dist: 200, count: 3 });
  useOnce(line, 'piercingArrow');
  assert.ok(line.proj[0].pierce >= 99);
});

test('Bronze Snare pins and bleeds the enemy on it, and never uses the weapon', () => {
  const g = skillArena({ dist: 260, count: 1, free: true, life: 1e6 });
  equipSkill(g, 'snare', []);
  const c = playerCaster(g, 'snare');
  assert.equal(armed({ ...c, weapon: { min: 999, max: 999 } }, SKILLS.snare).weapon, null);
  const e = g.enemies[0];
  const trap = { ...c, kind: 'trap', x: e.x, y: e.y };
  EXECUTE.snareJaw(g, trap, SKILLS.snare, { x: e.x, y: e.y, ang: 0 });
  assert.ok(e.life < e.maxLife, 'the jaws bit');
  assert.ok(e.bleed && e.bleed.dps > 0, 'it bleeds');
  assert.ok(e.slowed >= 0.85, `pinned (slow ${e.slowed})`);
});

test('Volley of Artemis: nothing lands at once, then arrows rain around the cursor', () => {
  const g = skillArena({ dist: 300, count: 3 });
  useOnce(g, 'arrowRain');
  run(g, 0.2);
  assert.equal(damageTaken(g), 0, 'the arrow is still in the sky');
  run(g, 0.6);
  assert.ok(damageTaken(g) > 0);
});

test("Apollo's Pestilence plants stakes (at most 12) that keep striking and slowing", () => {
  const g = skillArena({ dist: 300, count: 3 });
  useOnce(g, 'plagueArrows');
  run(g, 0.6);
  const stakes = () => zonesOf(g).filter(z => z.kind === 'stake');
  assert.equal(stakes().length, 4);
  const after = damageTaken(g);
  run(g, 1.5);
  assert.ok(damageTaken(g) > after, 'the stakes rot what is near');
  assert.ok(g.enemies.some(e => e.slowed > 0), 'and slow it');
  for (let i = 0; i < 6; i++) { useOnce(g, 'plagueArrows'); run(g, 0.6); }
  assert.equal(stakes().length, 12);
  run(g, 5);
  assert.equal(stakes().length, 0, 'stakes rot away after their duration');
});

test('Arrow of the Kyklopes converts half its physical damage and arcs to more enemies', () => {
  const sheet = convertedSheet({ inc: { phys: 0 }, physAsLightning: 0 }, { lightning: 50 });
  assert.equal(sheet.physAsLightning, 50);
  assert.equal(sheet.inc.phys, -50);
  const g = skillArena({ dist: 200, count: 4 });
  useOnce(g, 'thunderArrow');
  run(g, 1);
  assert.ok(g.enemies.filter(e => e.life < e.maxLife).length >= 2, 'the arc leapt');
  assert.equal(typeof SHAFT_HOOKS.thunder.hit, 'function');
});

test("Philoctetes' Brand: fuses pile up in an enemy and go off together", () => {
  const g = skillArena({ dist: 200, count: 1 });
  for (let i = 0; i < 3; i++) { useOnce(g, 'fuseArrow'); run(g, 0.3); }
  const fuse = zonesOf(g).find(z => z.kind === 'fuse');
  assert.ok(fuse && fuse.n === 3 && fuse.target === g.enemies[0], 'three fuses stuck in one enemy');
  assert.equal(damageTaken(g), 0, 'the arrows themselves do not hit');
  run(g, 1.7);
  assert.ok(damageTaken(g) > 0, 'the pile exploded');
  assert.equal(zonesOf(g).filter(z => z.kind === 'fuse').length, 0);
  const s = g.player.skillSheets.fuseArrow;
  assert.ok(fuseRadius(SKILLS.fuseArrow, s, 5) > fuseRadius(SKILLS.fuseArrow, s, 1));
  assert.equal(fuseRadius(SKILLS.fuseArrow, s, 9), fuseRadius(SKILLS.fuseArrow, s, 5), 'area stops growing after 5');
});

test('Kerykeion Bolt weaves and bursts where it ends', () => {
  const pr = { vx: 860, vy: 0, life: 0.7, ang0: 0 }, legs = [];
  for (let i = 0; i < 42; i++) { pr.life -= 1 / 60; SHAFT_HOOKS.zig.steer(pr, 1 / 60); legs.push(Math.sign(pr.vy)); }
  assert.deepEqual([...new Set(legs)], [1, -1], 'it leans one way, then the other');
  assert.equal(legs.filter((v, i) => i && v !== legs[i - 1]).length, 2, 'two turns');
  assert.ok(Math.abs(Math.hypot(pr.vx, pr.vy) - 860) < 1e-6, 'speed is kept');
  const hit = skillArena({ dist: 220, count: 3 });
  equipSkill(hit, 'kerykeionBolt', []);
  const e = hit.enemies[0], spent = { x: e.x, y: e.y, vx: 1, vy: 0, caster: playerCaster(hit, 'kerykeionBolt') };
  SHAFT_HOOKS.zig.end(hit, spent, SKILLS.kerykeionBolt);
  assert.ok(e.life < e.maxLife, 'the burst struck where the bolt ended');
});

test('Stymphalian Feathers stack to ten around the caster and cut what they pass', () => {
  const g = skillArena({ dist: 90, count: 1 });
  for (let i = 0; i < 12; i++) useOnce(g, 'stymphalianFeathers');
  const ring = zonesOf(g).find(z => z.kind === 'feathers');
  assert.equal(ring.n, 10);
  run(g, 1);
  assert.ok(damageTaken(g) > 0);
  run(g, 5);
  assert.equal(zonesOf(g).filter(z => z.kind === 'feathers').length, 0, 'they fall after 5 s');
});

test("Hydra's Venom poisons on the burst and leaves a pool", () => {
  const g = skillArena({ dist: 250, count: 2 });
  useOnce(g, 'hydraVenom');
  run(g, 0.6);
  assert.ok(g.enemies.some(e => e.poison && e.poison.dps > 0), 'poisoned');
  assert.equal(zonesOf(g).filter(z => z.kind === 'pool').length, 1);
  run(g, 3.2);
  assert.equal(zonesOf(g).filter(z => z.kind === 'pool').length, 0);
});

test('Oxybeles is placed as a bolt-thrower that shoots by itself', () => {
  const g = skillArena({ dist: 260 });
  equipSkill(g, 'oxybeles', []);
  play(g, 0.8, { tap: ['lmb'] });
  assert.equal(placedOf(g).filter(s => s.kind === 'totem').length, 1);
  const before = damageTaken(g);
  play(g, 2);
  assert.ok(damageTaken(g) > before, 'the totem shoots');
  releaseInput();
});

test('ranged zones are dropped when the level changes', () => {
  const g = skillArena({ dist: 120, count: 1 });
  useOnce(g, 'stymphalianFeathers');
  assert.equal(zonesOf(g).length, 1);
  g.level = { ...g.level };
  assert.equal(zonesOf(g).length, 0);
});

test('ranged VFX: every drawer and the layer draw finite shapes for live ranged play', async () => {
  const { RANGED_VFX, rangedLayer } = await import('../src/render3d/vfxSkills/ranged.js');
  let calls = 0;
  const check = (...args) => { calls++; for (const v of args) if (typeof v === 'number') assert.ok(Number.isFinite(v), `non-finite arg in ${args}`); };
  const sink = { add: check };
  const kit = { beams: sink, ghostBeams: sink, dots: sink, halo: sink, puffs: sink, crowns: { cone: sink, blade: sink, spout: sink }, debris: { shard: sink }, disc: check, star: check };
  const g = skillArena({ dist: 220, count: 3 });
  for (const id of ['stymphalianFeathers', 'plagueArrows', 'hydraVenom', 'fuseArrow', 'piercingArrow', 'thunderArrow', 'kerykeionBolt', 'splitShot']) useOnce(g, id);
  const seen = new Set();
  const layer = rangedLayer(null, kit);
  for (let i = 0; i < 90; i++) {
    stepGame(g, 1 / 60);
    layer.begin(); layer.draw(g); layer.end();
    for (const f of g.fx) if (RANGED_VFX[f.kind]) { seen.add(f.kind); RANGED_VFX[f.kind](kit, f, Math.min(1, f.t / f.dur), g); }
  }
  for (const kind of Object.keys(RANGED_VFX)) {
    const f = { kind, dur: 0.5, t: 0, x: 10, y: 20, x0: 0, y0: 0, r: 60, h: 100, n: 3, drop: 0.07, seed: 1 };
    for (const k of [0, 0.05, 0.3, 0.7, 1]) RANGED_VFX[kind](kit, f, k, g);
  }
  assert.ok(calls > 500, `drew ${calls} shapes`);
  assert.ok(seen.has('venomJar') && seen.has('arrowArc'), [...seen].join(','));
});
