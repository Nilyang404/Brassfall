// Form-changing supports in simulated fights: mines, totems, traps, triggers, repeats and seals.
import test from 'node:test';
import assert from 'node:assert/strict';
import { on, emit } from '../src/game/events.js';
import { FORM_CAP, placedOf, minionsOf } from '../src/game/skills/index.js';
import { recompute } from '../src/game/state.js';
import { damageTaken, equipSkill, play, releaseInput, skillArena } from './helpers/sim.js';

const casts = g => {
  const log = [];
  on(g, 'cast', (gg, ev) => log.push(ev));
  return log;
};
const of = (g, kind) => placedOf(g).filter(s => s.kind === kind);

test("Dragon's Teeth: the skill is sown as mines that wait for Detonate, then go off in sequence", () => {
  const g = skillArena();
  equipSkill(g, 'stolenSpark', ['dragonsTeeth']);
  for (let i = 0; i < 4; i++) play(g, 0.7, { tap: ['lmb'] });
  assert.equal(of(g, 'mine').length, 4, 'four mines lie in wait');
  assert.equal(damageTaken(g), 0, 'a mine does nothing until detonated');
  assert.equal(g.player.castFamily, 'throw');
  play(g, 1, { tap: ['t'] });
  assert.equal(of(g, 'mine').length, 0, 'Detonate sets every armed mine off');
  assert.ok(damageTaken(g) > 0, 'each mine used the skill at the enemy');
  releaseInput();
});

test("Dragon's Teeth: no more than 15 mines, and mines deal more damage", () => {
  const g = skillArena();
  equipSkill(g, 'stolenSpark', ['dragonsTeeth']);
  for (let i = 0; i < 20; i++) play(g, 0.45, { tap: ['lmb'] });
  assert.equal(of(g, 'mine').length, FORM_CAP);
  const bare = skillArena();
  equipSkill(bare, 'stolenSpark', []);
  assert.ok(g.player.skillSheets.stolenSpark.damageMore > bare.player.skillSheets.stolenSpark.damageMore);
});

test('Wayside Herm: a totem casts the spell at enemies; the spell is not cast by hand; one totem by default', () => {
  const g = skillArena({ dist: 260 });
  equipSkill(g, 'stolenSpark', ['waysideHerm']);
  play(g, 0.4, { tap: ['lmb'] });
  play(g, 0.4, { tap: ['lmb'] });
  assert.equal(of(g, 'totem').length, 1, 'a second herm replaces the first');
  assert.equal(g.player.castFamily, 'totem');
  const before = damageTaken(g);
  play(g, 3);
  assert.ok(damageTaken(g) > before, 'the herm keeps casting');
  assert.ok(of(g, 'totem')[0].maxLife > 0, 'totems have life');
  g.player.passives = []; // more totems come from stats
  g.player.buffs = [{ id: 'test', t: 99, mods: { maxTotems: 1 } }];
  recompute(g.player);
  play(g, 0.4, { tap: ['lmb'] });
  assert.equal(of(g, 'totem').length, 2, 'maxTotems raises the limit');
});

test('Gastraphetes: an attack totem looses the attack; it expires with its duration', () => {
  const g = skillArena({ dist: 260 });
  equipSkill(g, 'splitShot', ['gastraphetes']);
  play(g, 0.5, { tap: ['lmb'] });
  assert.equal(of(g, 'totem').length, 1);
  play(g, 2);
  assert.ok(damageTaken(g) > 0);
  play(g, 14);
  assert.equal(of(g, 'totem').length, 0, 'the totem crumbles when its time runs out');
});

test("Hunter's Deadfall: a thrown trap arms and springs on the first enemy near it; at most 15", () => {
  const g = skillArena({ dist: 160 });
  equipSkill(g, 'prophecy', ['deadfall']);
  g.mouseW.x = g.enemies[0].x; g.mouseW.y = g.enemies[0].y;
  play(g, 0.2, { tap: ['lmb'] });
  assert.equal(of(g, 'trap').length, 1);
  play(g, 2);
  assert.equal(of(g, 'trap').length, 0, 'the trap sprang');
  assert.ok(damageTaken(g) > 0);
  const far = skillArena({ dist: 900, count: 1 });
  equipSkill(far, 'stolenSpark', ['deadfall']);
  far.player.cds = {};
  for (let i = 0; i < 18; i++) play(far, 0.4, { tap: ['lmb'] });
  assert.ok(of(far, 'trap').length <= FORM_CAP && of(far, 'trap').length >= 10, `traps: ${of(far, 'trap').length}`);
});

test('Kairos: critical strikes of the attack cast the linked spell, at most once per 0.15 s', () => {
  const g = skillArena({ dist: 160, count: 3 });
  equipSkill(g, 'splitShot', [{ id: 'kairos', link: 'stolenSpark' }]);
  g.player.buffs = [{ id: 'test', t: 99, mods: { critFlat: 100 } }];
  recompute(g.player);
  const log = casts(g);
  play(g, 3, { hold: ['lmb'] });
  const fired = log.filter(c => c.triggered && c.skillId === 'stolenSpark').length;
  assert.ok(fired >= 3, `triggered ${fired}`);
  assert.ok(fired <= 3 / 0.15 + 1, `cooldown respected: ${fired}`);
  assert.ok(g.player.loadout.casts.stolenSpark.tags.includes('trigger'));
});

test("Nemesis' Due: the skill casts itself once enough damage was taken; its level is capped", () => {
  const g = skillArena({ dist: 120 });
  equipSkill(g, 'dirge', ['nemesisDue'], 'q');
  const log = casts(g);
  play(g, 0.1);
  const trig = g.player.loadout.triggers.hurt[0];
  assert.ok(trig.levelCap > 0 && trig.levelCap < 1, 'the self-cast skill is used below your level');
  const need = trig.threshold + trig.thresholdPerLevel * (g.player.level - 1);
  emit(g, 'hurt', { amount: need * 0.5 });
  play(g, 0.1);
  assert.equal(log.filter(c => c.triggered).length, 0, 'below the threshold nothing happens');
  emit(g, 'hurt', { amount: need * 0.6 });
  play(g, 0.1);
  assert.equal(log.filter(c => c.triggered).length, 1);
  emit(g, 'hurt', { amount: need * 2 });
  assert.equal(log.filter(c => c.triggered).length, 1, '0.25 s cooldown');
  play(g, 0.4, { hold: ['q'] });
  assert.equal(log.filter(c => !c.triggered).length, 0, 'it cannot be used by hand');
  assert.ok(damageTaken(g) > 0);
});

test('Flight of the Keres: kills with the host cast the linked spell where the enemy fell', () => {
  const g = skillArena({ dist: 150, count: 6, life: 5 });
  equipSkill(g, 'splitShot', [{ id: 'keres', link: 'prophecy' }]);
  const log = casts(g), kills = [];
  on(g, 'kill', (gg, ev) => kills.push(ev));
  play(g, 1.5, { hold: ['lmb'] });
  assert.ok(kills.some(k => k.skillId === 'splitShot'), 'the host killed');
  assert.ok(log.some(c => c.triggered && c.skillId === 'prophecy'));
  assert.ok(kills.filter(k => k.source === 'trigger').every(k => k.skillId === 'prophecy'), 'a triggered kill triggers nothing more');
});

test('Last Libation: the skill is cast, free, when the player dies', () => {
  const g = skillArena({ dist: 150 });
  equipSkill(g, 'prophecy', ['lastLibation'], 'e');
  const log = casts(g);
  play(g, 0.1);
  g.player.life = 0; g.player.dead = true; g.state = 'dead';
  play(g, 0.1, { keepMana: false });
  assert.equal(log.filter(c => c.triggered && c.skillId === 'prophecy').length, 1);
  play(g, 0.5, { keepMana: false });
  assert.equal(log.filter(c => c.triggered).length, 1, 'once per death');
});

test('Strophe: while channelling, the linked spell is cast every 0.35 s', () => {
  const g = skillArena({ dist: 150 });
  equipSkill(g, 'dissonance', [{ id: 'strophe', link: 'stolenSpark' }]);
  const log = casts(g);
  play(g, 2.1, { hold: ['lmb'] });
  const n = log.filter(c => c.triggered && c.skillId === 'stolenSpark').length;
  assert.ok(n >= 4 && n <= 7, `channel casts: ${n}`);
});

/** Count distinct effects of a kind that appear while the game runs. */
function countFx(g, seconds, match, opts = {}) {
  const seen = new Set();
  for (let i = 0; i < Math.round(seconds / 0.05); i++) {
    play(g, 0.05, i === 0 ? opts : {});
    for (const f of g.fx) if (match(f)) seen.add(f);
  }
  return seen.size;
}

test('Antiphon and Hundred Hands repeat; Sealed Pithos gathers seals and breaks them on cast', () => {
  const shells = g => g.fx.filter(f => f.kind === 'shell').length;
  const g = skillArena({ dist: 200 });
  equipSkill(g, 'prophecy', ['antiphon']);
  play(g, 0.2, { tap: ['lmb'] });
  assert.equal(shells(g), 2, 'the spell answers itself once');
  const m = skillArena({ dist: 60 });
  equipSkill(m, 'shieldBash', ['hundredHands']);
  assert.equal(countFx(m, 0.45, f => f.kind === 'ring' && f.style === 'jag', { tap: ['lmb'] }), 3, 'three blows');
  const s = skillArena({ dist: 200 });
  equipSkill(s, 'prophecy', ['sealedPithos']);
  play(s, 3);
  assert.equal(Math.floor(s.player.seals.prophecy), 3, 'three seals gathered');
  const n = countFx(s, 0.8, f => f.kind === 'shell', { tap: ['lmb'] });
  assert.ok(Math.floor(s.player.seals.prophecy) <= 1, 'casting breaks them');
  assert.equal(n, 4, 'the cast and one repeat per seal');
});

test('generic behaviour supports: fork splits shafts, melee splash hits beside the victim, minions scale', () => {
  const g = skillArena({ dist: 260, count: 1 });
  equipSkill(g, 'piercingArrow', ['hydraFork']);
  g.mouseW.x = g.enemies[0].x; g.mouseW.y = g.enemies[0].y;
  let most = 0;
  for (let i = 0; i < 30; i++) { play(g, 1 / 60, i === 0 ? { tap: ['lmb'] } : {}); most = Math.max(most, g.proj.length); }
  assert.equal(most, 2, 'one shaft became two behind the enemy');
  const s = skillArena({ dist: 90, count: 4, free: false });
  equipSkill(s, 'houndCall', ['nekyia', 'scythingSweep'], 'q');
  play(s, 0.4, { tap: ['q'] });
  assert.equal(minionsOf(s).length, 2, 'two hounds per call');
  play(s, 3);
  assert.ok(s.enemies.filter(e => e.life < e.maxLife).length >= 2, 'the bite splashed onto a neighbour');
  const bare = skillArena();
  equipSkill(bare, 'houndCall', [], 'q');
  assert.ok(s.player.skillSheets.houndCall.damageMore > bare.player.skillSheets.houndCall.damageMore, 'minion supports reach the minion');
});
