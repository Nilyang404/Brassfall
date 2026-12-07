// Player-facing skill input fixes: a fresh press outranks a held skill, holding a totem skill does
// not churn totems, and a capped Philoctetes' Brand pile still goes off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { input } from '../src/core/input.js';
import { SKILLS } from '../src/data/skills/index.js';
import { on } from '../src/game/events.js';
import { update as stepGame } from '../src/game/game.js';
import { placedOf } from '../src/game/skills/index.js';
import { playerCaster } from '../src/game/skills/casters.js';
import { addFuse, zonesOf } from '../src/game/skills/executors/projectileZones.js';
import { HOLD_REPLACE_DIST } from '../src/game/skills/placed.js';
import { damageTaken, equipSkill, releaseInput, skillArena } from './helpers/sim.js';

const castLog = g => {
  const log = [];
  on(g, 'cast', (gg, ev) => log.push(ev.skillId));
  return log;
};

/** Step one frame holding `held` slots; `press` slots go down this frame. */
function frame(g, held, press = []) {
  g.player.mana = g.player.manaCap;
  input.mouse.lmb = held.includes('lmb'); input.mouse.rmb = held.includes('rmb');
  for (const k of ['q', 'e', 'r']) { if (held.includes(k)) input.keys.add(k); else input.keys.delete(k); }
  for (const k of press) input.pressed.add(k);
  stepGame(g, 1 / 60);
  input.pressed.clear();
}
const hold = (g, seconds, held) => { for (let i = 0; i < Math.round(seconds * 60); i++) frame(g, held); };
const totems = g => placedOf(g).filter(s => s.kind === 'totem');

test('a fresh press of another slot casts after the current lock, even while the main skill is held', () => {
  const g = skillArena();
  equipSkill(g, 'stolenSpark', [], 'lmb');
  equipSkill(g, 'prophecy', [], 'q');
  const log = castLog(g);
  hold(g, 0.3, ['lmb']);
  assert.ok(log.includes('stolenSpark'));
  g.player.lockT = 0.6; // a long recovery: longer than the buffer window
  frame(g, ['lmb'], ['q']);
  hold(g, 0.7, ['lmb']);
  const qAt = log.indexOf('prophecy');
  assert.ok(qAt >= 0, 'the pressed skill was cast');
  assert.equal(log.slice(1, qAt).filter(id => id === 'stolenSpark').length, 0, 'the held skill waited for it');
  hold(g, 1, ['lmb']);
  assert.ok(log.slice(qAt).includes('stolenSpark'), 'the held skill resumes afterwards');
  releaseInput();
});

test('a fresh press interrupts a channel; the channel resumes once that use has finished', () => {
  const g = skillArena();
  equipSkill(g, 'dissonance', [], 'rmb');
  equipSkill(g, 'stolenSpark', [], 'q');
  const log = castLog(g);
  hold(g, 0.3, ['rmb']);
  assert.equal(g.player.channel, true);
  frame(g, ['rmb'], ['q']);
  assert.ok(log.includes('stolenSpark'), 'the pressed skill cast at once');
  assert.equal(g.player.channel, false, 'the channel stopped for it');
  hold(g, 1, ['rmb']);
  assert.equal(g.player.channel, true, 'the channel resumed');
  releaseInput();
});

test('the buffer still forgets a tap of a skill that stays on cooldown', () => {
  const g = skillArena();
  equipSkill(g, 'stolenSpark', [], 'lmb');
  equipSkill(g, 'prophecy', [], 'q');
  g.player.cds = { ...g.player.cds, prophecy: 5 };
  frame(g, ['lmb'], ['q']);
  assert.equal(g.player.buffer, null);
  releaseInput();
});

test('holding a totem skill at its limit keeps the totem standing so it can shoot', () => {
  const g = skillArena({ dist: 260 });
  equipSkill(g, 'stolenSpark', ['waysideHerm']);
  hold(g, 3, ['lmb']);
  assert.equal(totems(g).length, 1);
  const first = totems(g)[0];
  assert.ok(first.shot > 0, 'the totem got to shoot');
  assert.ok(damageTaken(g) > 0);
  hold(g, 1, ['lmb']);
  assert.equal(totems(g)[0], first, 'held: no re-placing near the standing totem');
  frame(g, ['lmb'], ['lmb']);
  assert.notEqual(totems(g)[0], first, 'a fresh press always re-places');
  releaseInput();
});

test('a held totem skill re-places once the new spot is far from every standing totem', () => {
  const g = skillArena({ dist: 260 });
  equipSkill(g, 'stolenSpark', ['waysideHerm']);
  hold(g, 1, ['lmb']);
  const first = totems(g)[0];
  const p = g.player;
  g.mouseW.x = p.x - 400; g.mouseW.y = p.y; // aim the other way: the new spot is far from the totem
  assert.ok(Math.hypot(first.x - (p.x - 360), first.y - p.y) > HOLD_REPLACE_DIST);
  hold(g, 1, ['lmb']);
  assert.equal(totems(g).length, 1);
  assert.notEqual(totems(g)[0], first, 'the totem followed the player');
  releaseInput();
});

test('native totems (Oxybeles, Herm of Hestia) are not churned by a held key', () => {
  for (const id of ['oxybeles', 'hearthHerm']) {
    const g = skillArena({ dist: 220 });
    equipSkill(g, id, []);
    hold(g, 4, ['lmb']);
    const standing = totems(g);
    assert.equal(standing.length, SKILLS[id].placed.limit, id);
    assert.ok(standing.every(s => s.shot > 0), `${id}: every totem shot`);
    releaseInput();
  }
});

test("Philoctetes' Brand: a capped pile keeps counting down while more arrows land", () => {
  const g = skillArena();
  equipSkill(g, 'fuseArrow', [], 'lmb');
  const caster = playerCaster(g, 'fuseArrow'), skill = SKILLS.fuseArrow, e = g.enemies[0];
  const z = addFuse(g, caster, skill, e, e.x, e.y);
  addFuse(g, caster, skill, e, e.x, e.y);
  assert.equal(z.n, 2);
  assert.equal(z.t, skill.fuse.delay, 'below the cap a new arrow restarts the countdown');
  z.n = skill.fuse.max; z.t = 0.4;
  addFuse(g, caster, skill, e, e.x, e.y);
  assert.equal(z.n, skill.fuse.max);
  assert.equal(z.t, 0.4, 'at the cap the countdown is not restarted');
  const before = damageTaken(g);
  for (let i = 0; i < 40; i++) { addFuse(g, caster, skill, e, e.x, e.y); stepGame(g, 1 / 60); }
  assert.ok(!zonesOf(g).includes(z), 'the pile went off');
  assert.ok(damageTaken(g) > before);
});
