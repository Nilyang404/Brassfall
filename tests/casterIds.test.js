// Every placed caster, minion, aura and curse resolves to a registered caster model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AURAS, SKILLS, SKILL_IDS } from '../src/data/skills/index.js';
import { CASTER_MODELS, MINE_ELEMENTS } from '../src/render3d/models/casters/index.js';
import { auraModelId, curseModelId, elementOf, minionModelId, placedModelId } from '../src/render3d/casterIds.js';

test('model ids exist for every form, minion, aura and curse', () => {
  for (const id of SKILL_IDS) {
    for (const kind of ['totem', 'mine', 'trap']) assert.ok(CASTER_MODELS[placedModelId({ kind, skill: id })], `${id} ${kind}`);
    assert.ok(MINE_ELEMENTS.includes(elementOf(SKILLS[id])), `${id} element`);
    if (SKILLS[id].kind === 'minion') assert.ok(CASTER_MODELS[minionModelId({ skill: id, mode: SKILLS[id].minion.mode })], id);
    if (SKILLS[id].kind === 'curse') assert.ok(CASTER_MODELS[curseModelId(id)], id);
  }
  Object.keys(AURAS).forEach((id, i) => assert.ok(CASTER_MODELS[auraModelId(id, i)], id));
  assert.equal(placedModelId({ kind: 'totem', skill: 'stolenSpark' }), 'totem_herm');
  assert.equal(placedModelId({ kind: 'totem', skill: 'splitShot' }), 'totem_ballista');
  assert.equal(minionModelId({ skill: 'houndCall' }), 'minion_hound');
  assert.equal(elementOf(SKILLS.stolenSpark), 'lightning');
});
