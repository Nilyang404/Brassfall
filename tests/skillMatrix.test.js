// Every skill with every support that fits it, used for three seconds in a fight: nothing throws,
// nothing goes non-finite, and the per-frame trigger cap holds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, SKILL_IDS, SUPPORTS, SUPPORT_IDS, supportFits } from '../src/data/skills/index.js';
import { linkTargets } from '../src/systems/loadout.js';
import { EXECUTE, MAX_TRIGGERS_PER_FRAME } from '../src/game/skills/index.js';
import { equipSkill, play, refill, releaseInput, skillArena } from './helpers/sim.js';

const SLOT = { minion: 'q' };

function socketFor(g, skillId, supId) {
  if (!SUPPORTS[supId].trigger || !SUPPORTS[supId].trigger.link) return supId;
  const target = linkTargets(g.player, skillId, supId)[0];
  return target ? { id: supId, link: target } : supId;
}

test('every skill names an executor; every summon names its minion attack', () => {
  for (const id of SKILL_IDS) {
    assert.equal(typeof EXECUTE[SKILLS[id].type], 'function', `${id}: ${SKILLS[id].type}`);
    if (SKILLS[id].minion) assert.equal(typeof EXECUTE[SKILLS[id].minion.attack], 'function', `${id} minion attack`);
    assert.ok(['attack', 'spell', 'minion', 'warcry', 'guard', 'curse', 'movement', 'placed'].includes(SKILLS[id].kind), id);
  }
});

test('every skill × every compatible support runs for 3 seconds without throwing', () => {
  let runs = 0, hits = 0;
  for (const id of SKILL_IDS) {
    const g = skillArena({ dist: 150, count: 4, free: true, life: 400 });
    for (const sup of SUPPORT_IDS.filter(s => supportFits(s, id))) {
      refill(g, { count: 5, life: 300 + Math.random() * 600 });
      g.proj = []; g.mines = []; g.sentries = []; g.timers = []; g.player.buffs = []; g.player.cds = {};
      g.player.dead = false; g.state = 'play'; g.player.life = g.player.sheet.maxLife;
      const slot = SLOT[SKILLS[id].kind] || 'lmb';
      equipSkill(g, id, [socketFor(g, id, sup)], slot);
      assert.doesNotThrow(() => play(g, 3, { hold: [slot], tap: ['t'] }), `${id} + ${sup}`);
      const p = g.player;
      assert.ok(Number.isFinite(p.life) && Number.isFinite(p.mana) && Number.isFinite(p.x), `${id} + ${sup}: sane player`);
      assert.ok(g.enemies.every(e => Number.isFinite(e.life) && Number.isFinite(e.x)), `${id} + ${sup}: sane enemies`);
      assert.ok(g.trig.budget >= 0 && g.trig.budget <= MAX_TRIGGERS_PER_FRAME);
      assert.ok(!g.eventErrors, `${id} + ${sup}: a listener threw: ${g.lastEventError}`);
      runs++;
      hits += g.enemies.some(e => e.life < e.maxLife) || g.enemies.length < 5 ? 1 : 0;
    }
    releaseInput();
  }
  assert.ok(runs > 300, `runs: ${runs}`);
  assert.ok(hits > runs * 0.6, `most combinations actually fought: ${hits} / ${runs}`);
});
