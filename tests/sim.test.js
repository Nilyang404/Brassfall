// Headless integration test of the real game loop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { input } from '../src/core/input.js';
import { bootGame, runFor } from './helpers/sim.js';

test('a depth can be fought through headlessly without errors', () => {
  const g = bootGame(1);
  assert.ok(g.enemies.length > 30);
  const p = g.player;
  p.heralds = { gear: true, storm: true, cinder: true };
  runFor(g, 40);
  assert.ok(g.kills > 8, `kills: ${g.kills}`);
  assert.ok(p.level > 1);
  assert.ok(Number.isFinite(p.life) && Number.isFinite(p.x));
  input.keys.clear(); input.mouse.lmb = false; input.mouse.rmb = false;
});
