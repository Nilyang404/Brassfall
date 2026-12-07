// Supports of the v0.4 roster (docs/roster.json → supports): data parity, form tags opening more
// supports, the form-changers and triggers in real fights, trigger caps, behaviour grants and the
// comic tells they leave behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SKILLS, SUPPORTS, formTags, supportCostMult, supportFits } from '../src/data/skills/index.js';
import { activeEntries, sanitizeSupports } from '../src/systems/loadout.js';
import { emit, on } from '../src/game/events.js';
import { recompute } from '../src/game/state.js';
import { makeCaster } from '../src/game/skills/casters.js';
import { strikeOne } from '../src/game/skills/hits.js';
import { minionsOf, placedOf } from '../src/game/skills/index.js';
import { CHAIN_MIN, chainOrder, placedLimit, triggerRadius } from '../src/game/skills/placed.js';
import { MAX_TRIGGERS_PER_SEC, fireTrigger, icdOf } from '../src/game/skills/triggers.js';
import { adjustHit, extraTargets, inspirationOf, pointBlankMult } from '../src/game/skills/supportHits.js';
import { SHADE, raiseShade } from '../src/game/skills/supportEvents.js';
import { fireShafts } from '../src/game/skills/executors/projectile.js';
import { SUPPORTS_VFX } from '../src/render3d/vfxSkills/supports.js';
import { damageTaken, equipSkill, play, releaseInput, skillArena } from './helpers/sim.js';

const ROSTER = JSON.parse(readFileSync(new URL('../docs/roster.json', import.meta.url), 'utf8')).supports;
const RENAMED = { bloodLibation: 'Ichor Tithe' }; // kept from v0.3 (docs/SKILLS.md); "Ichor of the Gods" is new
const castLog = g => { const log = []; on(g, 'cast', (gg, ev) => log.push(ev)); return log; };
const fxOf = (g, kind) => g.fx.filter(f => f.kind === kind);
const of = (g, kind) => placedOf(g).filter(s => s.kind === kind);
const hitOf = (o = {}) => ({ phys: 10, fire: 10, cold: 10, lightning: 10, styx: 10, total: 50, crit: false, critMult: 1, kind: 'attack', ...o });

// ---------- data ----------

test('every roster support exists with its name, level and cost multiplier', () => {
  for (const r of ROSTER) {
    const s = SUPPORTS[r.id];
    assert.ok(s, `${r.id} exists`);
    assert.equal(s.name, RENAMED[r.id] || r.name, r.id);
    assert.equal(s.reqLevel, r.reqLevel, `${r.id} level`);
    const cost = /cost ×\s*(\d+(?:\.\d+)?)/i.exec(r.effect);
    if (cost) assert.ok(Math.abs(supportCostMult(r.id) - Number(cost[1])) < 1e-9, `${r.id} cost ×${cost[1]} vs ×${supportCostMult(r.id)}`);
    if (r.trade && r.trade !== '—') assert.ok(s.trade, `${r.id} names its trade-off`);
  }
  assert.ok(supportCostMult('museBreath') < 1, 'Breath of the Muses is the cheaper one');
  for (const id of ['echo', 'ramrod', 'stoke', 'frostbite', 'flashCycle', 'overstock', 'hairTrigger']) assert.ok(SUPPORTS[id].desc, `${id} refined`);
  assert.deepEqual(SUPPORTS.echo.tags, ['slam']);
  assert.deepEqual(SUPPORTS.hairTrigger.tags, ['trap', 'mine', 'totem']);
  assert.ok(SUPPORTS.flashCycle.mods.incAilmentDuration < 0, 'Flash Cycle shortens ailments too');
  for (const id of Object.keys(SUPPORTS)) assert.ok(!SUPPORTS[id].group || ['form'].includes(SUPPORTS[id].group), `${id}: only forms are exclusive`);
});

test('every trigger support has an internal cooldown that the trigger engine reads', () => {
  const trig = Object.values(SUPPORTS).filter(s => s.trigger);
  assert.ok(trig.length >= 5);
  for (const s of trig) assert.ok(Number.isFinite(s.trigger.icd) && s.trigger.icd > 0, `${s.id} icd`);
  assert.equal(SUPPORTS.kairos.trigger.icd, 0.15);
  assert.equal(SUPPORTS.nemesisDue.trigger.icd, 0.25);
  assert.equal(icdOf({ cd: 0.4 }), 0.4, 'the older field still counts');
});

// ---------- form tags ----------

test('tags a form support adds open more supports: a mined skill takes mine supports', () => {
  assert.equal(supportFits('scatterSeed', 'stolenSpark'), false, 'not on its own tags');
  assert.equal(supportFits('scatterSeed', 'stolenSpark', ['dragonsTeeth']), true);
  assert.equal(supportFits('overstock', 'prophecy', ['waysideHerm']), true);
  assert.equal(supportFits('fieldOfHerms', 'prophecy', ['waysideHerm']), true);
  assert.equal(supportFits('hairTrigger', 'prophecy', ['deadfall']), true);
  assert.equal(supportFits('antiphon', 'prophecy', ['dragonsTeeth']), false, 'a mined spell cannot be repeated');
  assert.equal(supportFits('deadfall', 'prophecy', ['deadfall']), true, 'a form support does not exclude itself');
  assert.deepEqual(formTags('prophecy', ['pierce', 'dragonsTeeth']), ['mine']);
  assert.deepEqual(formTags('dissonance', ['dragonsTeeth']), [], 'a form that does not fit adds nothing');
  const g = skillArena();
  equipSkill(g, 'prophecy', ['dragonsTeeth', 'scatterSeed']);
  assert.deepEqual(activeEntries(g.player, 'prophecy').map(e => e.id), ['dragonsTeeth', 'scatterSeed']);
  const p = { ...g.player, supports: { prophecy: ['dragonsTeeth', 'scatterSeed'] } };
  assert.deepEqual(sanitizeSupports(p.supports, p).prophecy, ['dragonsTeeth', 'scatterSeed'], 'saves keep it');
  assert.deepEqual(sanitizeSupports({ prophecy: ['scatterSeed'] }, p).prophecy, [null], 'alone it does not fit');
});

// ---------- form changers in a fight ----------

test("Dragon's Teeth + Broadcast Sowing: three mines per throw, they arm with a tick, Detonate sets them off", () => {
  const g = skillArena({ dist: 200 });
  equipSkill(g, 'prophecy', ['dragonsTeeth', 'scatterSeed']);
  const log = castLog(g);
  play(g, 1, { tap: ['lmb'] });
  assert.equal(of(g, 'mine').length, 3);
  assert.equal(log[0].form, 'mine', 'the cast event names the form for the rig');
  assert.ok(of(g, 'mine').every(s => s.armed), 'armed');
  assert.ok(g.fx.some(f => f.kind === 'supArm') || of(g, 'mine').every(s => s.armed));
  play(g, 1, { tap: ['t'] });
  assert.equal(of(g, 'mine').length, 0);
  play(g, 2);
  assert.ok(damageTaken(g) > 0);
});

test('flagMinesChain sets mines off as a chain by distance, nearest first', () => {
  const mines = [{ x: 300, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }, { x: 1000, y: 0 }];
  const plan = chainOrder(mines, { x: 0, y: 0 });
  assert.deepEqual(plan.map(s => s.s.x), [100, 200, 300, 1000]);
  assert.equal(plan[0].delay, 0);
  for (let i = 1; i < plan.length; i++) assert.ok(plan[i].delay >= plan[i - 1].delay + CHAIN_MIN - 1e-9);
  assert.ok(plan[3].delay - plan[2].delay > plan[2].delay - plan[1].delay, 'a longer hop takes longer');
});

test('Wayside Herm + Field of Herms: two herms stand; Earthborn Vigour heals them', () => {
  const g = skillArena({ dist: 260 });
  equipSkill(g, 'prophecy', ['waysideHerm', 'fieldOfHerms', 'earthbornVigour']);
  play(g, 1, { tap: ['lmb'] });
  play(g, 1, { tap: ['lmb'] });
  assert.equal(of(g, 'totem').length, 2);
  const herm = of(g, 'totem')[0];
  herm.life = herm.maxLife * 0.5;
  play(g, 1);
  assert.ok(herm.life > herm.maxLife * 0.5, 'it regenerates');
  assert.ok(damageTaken(g) > 0, 'the herms cast');
});

test("Hunter's Deadfall + Vigilance: the trap springs from further away", () => {
  const near = skillArena({ dist: 160 });
  equipSkill(near, 'stolenSpark', ['deadfall', 'hairTrigger']);
  near.mouseW.x = near.enemies[0].x - 66; near.mouseW.y = near.enemies[0].y;
  play(near, 0.3, { tap: ['lmb'] });
  const t = of(near, 'trap')[0];
  assert.ok(t);
  const e = near.enemies[0];
  t.x = e.x - (60 + e.r + 8); t.y = e.y; // outside the bare 60, inside 72
  play(near, 1);
  assert.equal(of(near, 'trap').length, 0, 'sprang at the wider radius');
});

test('native placed skills honour their own limit, interval and trigger radius', () => {
  const g = skillArena({ dist: 260 });
  equipSkill(g, 'oxybeles', []);
  const sheet = g.player.skillSheets.oxybeles;
  assert.equal(placedLimit(SKILLS.oxybeles, sheet, 'totem'), SKILLS.oxybeles.placed.limit);
  for (let i = 0; i < 3; i++) play(g, 0.8, { tap: ['lmb'] });
  assert.equal(of(g, 'totem').length, SKILLS.oxybeles.placed.limit);
  const t = of(g, 'totem')[0];
  t.atk = 0;
  play(g, 1 / 60);
  assert.ok(t.atk <= SKILLS.oxybeles.placed.interval / Math.max(0.2, sheet.speed) + 1e-6, `interval ${t.atk}`);
  const trap = { skill: 'snare' }, want = (SKILLS.snare.placed && SKILLS.snare.placed.trigger) || 60;
  equipSkill(g, 'snare', []);
  assert.equal(triggerRadius(g, trap), want);
  equipSkill(g, 'snare', ['hairTrigger']);
  assert.ok(Math.abs(triggerRadius(g, trap) - want * 1.2) < 1e-9);
});

// ---------- triggers ----------

test('cast-on-crit: an ink flash where it fires; a crit storm never beats the cooldown or the global cap', () => {
  const g = skillArena({ dist: 140, count: 5 });
  equipSkill(g, 'splitShot', [{ id: 'kairos', link: 'stolenSpark' }, 'swift', 'pyrrhicStep']);
  g.player.buffs = [{ id: 'test', t: 99, mods: { critFlat: 100, incSpeed: 400 } }];
  recompute(g.player);
  const log = castLog(g);
  let flashes = 0;
  for (let i = 0; i < 120; i++) { play(g, 1 / 60, { hold: ['lmb'] }); flashes += fxOf(g, 'supInkFlash').filter(f => f.t === 0 || f.t < 1 / 59).length; }
  const fired = log.filter(c => c.triggered).length;
  assert.ok(fired >= 3, `fired ${fired}`);
  assert.ok(fired <= Math.ceil(2 / 0.15) + 1, `ICD holds: ${fired}`);
  assert.ok(flashes >= 1, 'an ink flash marks the proc');
  assert.ok(log.filter(c => c.triggered).every(c => c.source === 'trigger'), 'triggered casts say so (no hero animation)');
});

test('the global cap holds with several trigger links, and triggered casts trigger nothing', () => {
  const g = skillArena({ dist: 140, count: 3 });
  equipSkill(g, 'splitShot', [{ id: 'kairos', link: 'stolenSpark' }, { id: 'keres', link: 'prophecy' }]);
  play(g, 0.05);
  const p = g.player, log = castLog(g);
  const links = p.loadout.triggers.crit.concat(p.loadout.triggers.kill);
  assert.equal(links.length, 2);
  for (let i = 0; i < 60; i++) { // every frame for a second, both links try (each with no cooldown)
    for (const trig of links) fireTrigger(g, { ...trig, icd: 0, key: `${trig.key}#${i}` }, g.enemies[0]);
    play(g, 1 / 60);
  }
  assert.ok(log.length <= MAX_TRIGGERS_PER_SEC + 1, `per-second cap: ${log.length}`);
  const before = log.length;
  emit(g, 'crit', { source: 'trigger', target: g.enemies[0], skillId: 'splitShot' });
  emit(g, 'kill', { source: 'trigger', target: g.enemies[0], skillId: 'splitShot' });
  assert.equal(log.length, before, 'a trigger-sourced crit or kill fires nothing');
});

test("cast-when-hurt: a jagged outline snaps around the hero when Nemesis' Due fires", () => {
  const g = skillArena({ dist: 120 });
  equipSkill(g, 'dirge', ['nemesisDue'], 'q');
  play(g, 0.1);
  const pose = g.player.castAnim;
  emit(g, 'hurt', { amount: 1e4 });
  assert.equal(fxOf(g, 'supJagged').length, 1);
  assert.equal(g.player.castAnim, pose, 'no hero animation from the trigger');
  for (let i = 0; i < 10; i++) emit(g, 'hurt', { amount: 1e4 });
  assert.equal(fxOf(g, 'supJagged').length, 1, 'the cooldown holds');
});

// ---------- behaviour grants ----------

test('hit grants: point blank, physical only, elemental more, every third cut', () => {
  const g = skillArena({ dist: 100 });
  const e = g.enemies[0], c = { x: e.x, y: e.y, grants: {}, ownerSkill: 'shieldBash' };
  assert.ok(pointBlankMult(0) > 1.29 && pointBlankMult(600) < 0.81 && pointBlankMult(2000) === pointBlankMult(600));
  const near = adjustHit(g, { ...c, grants: { pointBlank: 1 } }, SKILLS.splitShot, e, hitOf());
  const far = adjustHit(g, { ...c, x: e.x - 600, grants: { pointBlank: 1 } }, SKILLS.splitShot, e, hitOf());
  assert.ok(near.total > far.total);
  const phys = adjustHit(g, { ...c, grants: { physOnly: 0.4 } }, SKILLS.shieldBash, e, hitOf());
  assert.equal(phys.fire + phys.cold + phys.lightning + phys.styx, 0);
  assert.ok(Math.abs(phys.phys - 14) < 1e-9 && Math.abs(phys.total - 14) < 1e-9);
  const ele = adjustHit(g, { ...c, grants: { elementalMore: 0.35 } }, SKILLS.prophecy, e, hitOf());
  assert.ok(Math.abs(ele.fire - 13.5) < 1e-9 && ele.phys === 10);
  const raw = hitOf();
  adjustHit(g, { ...c, grants: { physOnly: 0.4 } }, SKILLS.shieldBash, e, raw);
  assert.equal(raw.fire, 10, 'the rolled hit is not changed');
  const cuts = [1, 2, 3, 4, 5, 6].map(() => adjustHit(g, { ...c, grants: { thirdCut: 1 } }, SKILLS.shieldBash, e, hitOf()).total);
  assert.ok(cuts[2] > cuts[0] && cuts[5] > cuts[4] && cuts[0] < 50, 'every third hit is the cut');
  assert.ok(e.freeze > 0 || e.def.ai === 'boss', 'the cut stuns');
});

test('Arms of Briareos: a single-target blow reaches two more enemies', () => {
  const g = skillArena({ dist: 90, count: 4 });
  equipSkill(g, 'spearThrust', ['briareos']);
  const e = g.enemies[0];
  assert.equal(extraTargets(g, e, 2).length, 2);
  const caster = makeCaster(g, 'player', 'spearThrust');
  strikeOne(g, caster, SKILLS.spearThrust, e, 1, 0, 0);
  assert.ok(g.enemies.filter(o => o.life < o.maxLife).length >= 3, 'three enemies struck');
});

test('Massed Ranks fly side by side; Nostos shafts return', () => {
  const g = skillArena({ dist: 300 });
  equipSkill(g, 'splitShot', ['massedRanks']);
  g.proj = [];
  fireShafts(g, makeCaster(g, 'player', 'splitShot'), SKILLS.splitShot, 0, 0, 0);
  assert.ok(g.proj.length >= 3);
  assert.ok(g.proj.every(pr => Math.abs(pr.vy) < 1e-6), 'all parallel');
  assert.ok(new Set(g.proj.map(pr => Math.round(pr.y))).size === g.proj.length, 'in a rank');
  equipSkill(g, 'splitShot', ['nostos']);
  g.proj = [];
  fireShafts(g, makeCaster(g, 'player', 'splitShot'), SKILLS.splitShot, 0, 0, 0);
  assert.ok(g.proj.every(pr => pr.returns));
});

test('Echo: a slam is answered by an aftershock at the same spot', () => {
  const id = Object.keys(SKILLS).find(k => supportFits('echo', k));
  const g = skillArena({ dist: 80 });
  equipSkill(g, id, []);
  play(g, 1.5, { tap: ['lmb'] });
  const once = damageTaken(g);
  const h = skillArena({ dist: 80 });
  equipSkill(h, id, ['echo']);
  play(h, 1.5, { tap: ['lmb'] });
  assert.ok(once > 0 && damageTaken(h) > once * 1.15, `${id}: ${once} → ${damageTaken(h)}`);
});

test('Breath of the Muses builds Inspiration and is cheaper; Surge of Nous and Battering Ram grant buffs', () => {
  const g = skillArena({ dist: 200 });
  equipSkill(g, 'prophecy', ['museBreath']);
  for (let i = 0; i < 3; i++) play(g, 0.9, { tap: ['lmb'] });
  assert.equal(inspirationOf(g, 'prophecy'), 3);
  assert.ok(g.player.skillSheets.prophecy.costMult < 1);
  play(g, 3.5);
  assert.equal(inspirationOf(g, 'prophecy'), 0, 'lost when idle');
  const s = skillArena({ dist: 200 });
  equipSkill(s, 'prophecy', ['nousSurge', 'overpressure']);
  for (let i = 0; i < 8; i++) play(s, 0.6, { tap: ['lmb'] });
  assert.ok(s.player.buffs.some(b => b.id === 'support:nousSurge'), 'Surge');
  const r = skillArena({ dist: 70 });
  equipSkill(r, 'spearThrust', ['ramrod']);
  play(r, 0.6, { tap: ['lmb'] });
  assert.ok(r.player.buffs.some(b => b.id === 'support:fortify'), 'Fortify');
  assert.ok(r.player.sheet.takenMore < 1);
  releaseInput();
});

test('Frenzy of Lyssa: kills grant Fury; Restless Shades hunt with styx bolts; Maenad minions charge', () => {
  const g = skillArena({ dist: 150, count: 4, life: 5 });
  equipSkill(g, 'splitShot', ['lyssa']);
  play(g, 1, { hold: ['lmb'] });
  assert.ok(g.player.charges.fury > 0);
  const s = skillArena({ dist: 150 });
  equipSkill(s, 'splitShot', ['restlessShades']);
  for (let i = 0; i < SHADE.max + 2; i++) raiseShade(s, 'splitShot', s.player.x, s.player.y);
  assert.equal(s.shades.length, SHADE.max, 'capped');
  play(s, 2);
  assert.ok(damageTaken(s) > 0, 'the shades cast');
  assert.ok(s.fx.some(f => f.kind === 'supShade'));
  play(s, SHADE.life + 0.6);
  assert.equal(s.shades.length, 0, 'they fade');
  const m = skillArena({ dist: 400 });
  equipSkill(m, 'shadeChorus', ['maenadFrenzy'], 'q');
  play(m, 0.4, { tap: ['q'] });
  const shade = minionsOf(m)[0];
  assert.ok(shade);
  shade.x = m.player.x; shade.y = m.player.y; // start at heel
  const d0 = Math.hypot(shade.x - m.enemies[0].x, shade.y - m.enemies[0].y);
  play(m, 1.5);
  assert.ok(Math.hypot(shade.x - m.enemies[0].x, shade.y - m.enemies[0].y) < d0, 'a follower charged its target');
});

// ---------- presentation ----------

test('every support effect kind has a comic draw function that runs on a mock kit', () => {
  const calls = { n: 0 };
  const sink = { add: () => { calls.n++; } };
  const kit = { beams: sink, ghostBeams: sink, dots: sink, halo: sink, puffs: sink, star: () => { calls.n++; }, disc: () => {} };
  const kinds = ['supInkFlash', 'supJagged', 'supArm', 'supChain', 'supSurge', 'supShade'];
  for (const kind of kinds) {
    assert.equal(typeof SUPPORTS_VFX[kind], 'function', kind);
    for (const k of [0, 0.3, 0.9]) {
      const f = { kind, x: 0, y: 0, x0: -50, y0: 0, r: 30, color: '#ffe169', seed: 3, t: k * 2, dur: 2 };
      SUPPORTS_VFX[kind](kit, f, k, { time: 1 });
    }
  }
  assert.ok(calls.n > 50);
});
