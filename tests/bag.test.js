// Drag-and-drop item moves, dropping items by hand, and the loot filter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { input } from '../src/core/input.js';
import { mulberry32 } from '../src/core/util.js';
import { rollItem } from '../src/systems/loot.js';
import { moveItem, takeItem } from '../src/systems/inventory.js';
import { DEFAULT_FILTER, describeFilter, filterReason, passesFilter, sanitizeFilter } from '../src/systems/lootFilter.js';
import { newPlayer, parseSave, serializeGame } from '../src/game/state.js';
import { dropByHand, dropItem } from '../src/game/drops.js';
import { update } from '../src/game/game.js';
import { bootGame } from './helpers/sim.js';

const rng = mulberry32(11);
const make = (slot, rarity, ilvl = 5) => rollItem(ilvl, { slot, rarity, rng });
const bare = () => { const p = newPlayer(); p.inv = p.inv.map(() => null); return p; };
const apply = (p, res) => { assert.ok(res.ok, res.reason); return Object.assign(p, res.patch); };

test('moveItem rearranges the bag and swaps occupied cells without mutating', () => {
  const p = bare();
  const a = make('helm', 'rare'), b = make('boots', 'magic');
  p.inv = p.inv.map((x, i) => (i === 0 ? a : i === 1 ? b : null));
  const before = p.inv;
  const moved = moveItem(p, { area: 'inv', idx: 0 }, { area: 'inv', idx: 7 });
  assert.equal(moved.patch.inv[7], a);
  assert.equal(moved.patch.inv[0], null);
  assert.equal(p.inv, before, 'input untouched');
  assert.equal(before[0], a);
  const swapped = moveItem(p, { area: 'inv', idx: 0 }, { area: 'inv', idx: 1 });
  assert.equal(swapped.patch.inv[0], b);
  assert.equal(swapped.patch.inv[1], a);
});

test('moveItem equips by dragging and swaps with the worn item', () => {
  const p = bare();
  const worn = p.equip.weapon, fresh = make('weapon', 'rare');
  p.inv = p.inv.map((x, i) => (i === 3 ? fresh : null));
  apply(p, moveItem(p, { area: 'inv', idx: 3 }, { area: 'equip', slot: 'weapon' }));
  assert.equal(p.equip.weapon, fresh);
  assert.equal(p.inv[3], worn);
  // a ring can go into either ring slot, but not into the helm slot
  const ring = make('ring', 'magic');
  p.inv = p.inv.map((x, i) => (i === 0 ? ring : x));
  assert.equal(moveItem(p, { area: 'inv', idx: 0 }, { area: 'equip', slot: 'helm' }).ok, false);
  apply(p, moveItem(p, { area: 'inv', idx: 0 }, { area: 'equip', slot: 'ring2' }));
  assert.equal(p.equip.ring2, ring);
});

test('moveItem refuses swaps that would put the wrong item in an equipment slot', () => {
  const p = bare();
  const helm = make('helm', 'rare');
  p.inv = p.inv.map((x, i) => (i === 0 ? helm : null));
  // dragging the weapon onto a bag cell holding a helm would move the helm into the weapon slot
  const res = moveItem(p, { area: 'equip', slot: 'weapon' }, { area: 'inv', idx: 0 });
  assert.equal(res.ok, false);
  assert.deepEqual(res.patch, {});
});

test('moveItem works between bag and stash and rejects bad locations', () => {
  const p = bare();
  const it = make('amulet', 'rare');
  p.inv = p.inv.map((x, i) => (i === 2 ? it : null));
  apply(p, moveItem(p, { area: 'inv', idx: 2 }, { area: 'stash', tab: 1, idx: 40 }));
  assert.equal(p.stash[1][40], it);
  assert.equal(p.inv[2], null);
  apply(p, moveItem(p, { area: 'stash', tab: 1, idx: 40 }, { area: 'inv', idx: 0 }));
  assert.equal(p.inv[0], it);
  for (const bad of [{ area: 'inv', idx: 999 }, { area: 'stash', tab: 9, idx: 0 }, { area: 'stash', tab: 0, idx: -1 }, { area: 'nowhere' }, null]) {
    assert.equal(moveItem(p, { area: 'inv', idx: 0 }, bad).ok, false);
  }
  assert.equal(moveItem(p, { area: 'inv', idx: 5 }, { area: 'inv', idx: 6 }).ok, false, 'empty source');
  assert.equal(moveItem(p, { area: 'inv', idx: 0 }, { area: 'inv', idx: 0 }).ok, true, 'dropping in place is a no-op');
});

test('takeItem removes an item from any location and returns it', () => {
  const p = bare();
  const res = takeItem(p, { area: 'equip', slot: 'weapon' });
  assert.ok(res.ok);
  assert.equal(res.patch.equip.weapon, null);
  assert.ok(res.item && res.item.slot === 'weapon');
  assert.ok(p.equip.weapon, 'input untouched');
  assert.equal(takeItem(p, { area: 'inv', idx: 0 }).ok, false);
});

test('filter rules: rarity floor, hidden slots, upgrades only, uniques always pass', () => {
  const equip = { helm: make('helm', 'rare', 10) };
  const normal = make('helm', 'normal', 1), magic = make('boots', 'magic'), rare = make('ring', 'rare');
  const unique = rollItem(5, { rarity: 'unique', rng });
  assert.equal(passesFilter(normal, DEFAULT_FILTER, {}), true);
  const rareUp = sanitizeFilter({ minRarity: 'rare' });
  assert.equal(passesFilter(normal, rareUp, {}), false);
  assert.equal(passesFilter(magic, rareUp, {}), false);
  assert.equal(passesFilter(rare, rareUp, {}), true);
  assert.equal(passesFilter(unique, sanitizeFilter({ minRarity: 'unique', hideSlots: [unique.slot], upgradesOnly: true }), equip), true);
  assert.match(filterReason(magic, sanitizeFilter({ hideSlots: ['boots'] }), {}), /boots hidden/);
  const up = sanitizeFilter({ upgradesOnly: true });
  assert.equal(passesFilter(normal, up, equip), false, 'worse than the worn helm');
  assert.equal(passesFilter(make('helm', 'rare', 30), up, equip), true);
  assert.equal(passesFilter(magic, up, equip), true, 'empty slot: anything is an upgrade');
});

test('sanitizeFilter tolerates junk and describeFilter summarises', () => {
  for (const junk of [null, 7, 'x', [], { minRarity: 'legendary', hideSlots: 'ring', upgradesOnly: 'yes' }, { hideSlots: ['ring', 'bogus', 'ring'] }]) {
    const f = sanitizeFilter(junk);
    assert.ok(['normal', 'magic', 'rare', 'unique'].includes(f.minRarity));
    assert.ok(Array.isArray(f.hideSlots) && f.hideSlots.every(s => s !== 'bogus'));
    assert.equal(typeof f.upgradesOnly, 'boolean');
  }
  assert.deepEqual(sanitizeFilter({ hideSlots: ['ring', 'bogus', 'ring'] }).hideSlots, ['ring']);
  assert.match(describeFilter(sanitizeFilter(null)), /everything/i);
  assert.match(describeFilter(sanitizeFilter({ minRarity: 'rare', hideSlots: ['boots'], upgradesOnly: true })), /rare or better.*no boots.*upgrades/);
});

test('the filter survives a save round-trip', () => {
  const g = bootGame(1);
  g.player.filter = sanitizeFilter({ minRarity: 'magic', hideSlots: ['gloves'], upgradesOnly: true });
  const save = parseSave(JSON.parse(JSON.stringify(serializeGame(g))));
  assert.deepEqual(save.player.filter, { minRarity: 'magic', hideSlots: ['gloves'], hideClasses: [], hideFamilies: [], upgradesOnly: true });
  const hostile = parseSave(JSON.parse(JSON.stringify({ ...serializeGame(g), filter: { minRarity: { evil: 1 }, hideSlots: [null, "ring"] } })));
  assert.deepEqual(hostile.player.filter, { minRarity: 'normal', hideSlots: ['ring'], hideClasses: [], hideFamilies: [], upgradesOnly: false });
});

/** A game with no monsters, so only loot behaviour is under test. */
function quiet() {
  const g = bootGame(1);
  g.enemies = []; g.leagueRun = []; g.props = []; g.leagues = [];
  g.player.inv = g.player.inv.map(() => null);
  return g;
}
const step = (g, seconds) => { for (let i = 0; i < seconds * 60; i++) { update(g, 1 / 60); input.pressed.clear(); } };
const held = (p, it) => p.inv.includes(it) || Object.values(p.equip).includes(it);

test('filtered items stay on the ground until taken by hand with F', () => {
  const g = quiet(), p = g.player;
  p.filter = sanitizeFilter({ minRarity: 'rare' }); p.filterSeq++;
  const junk = make('weapon', 'magic'), good = make('weapon', 'rare');
  g.loot.push({ x0: p.x, y0: p.y, x: p.x, y: p.y, t: 1, item: junk }, { x0: p.x, y0: p.y, x: p.x + 10, y: p.y, t: 1, item: good });
  step(g, 1);
  assert.equal(held(p, good), true, 'passing item collected');
  assert.equal(held(p, junk), false, 'filtered item left alone');
  assert.equal(g.loot.length, 1);
  assert.equal(g.loot[0].hidden, true);
  input.pressed.add('f');
  update(g, 1 / 60);
  input.pressed.clear();
  assert.equal(held(p, junk), true, 'F takes it anyway');
  assert.equal(g.loot.length, 0);
});

test('loosening the filter collects what was held back', () => {
  const g = quiet(), p = g.player;
  p.filter = sanitizeFilter({ hideSlots: ['ring'] }); p.filterSeq++;
  const ring = make('ring', 'rare');
  dropItem(g, p.x, p.y, ring);
  g.loot[0].x = p.x; g.loot[0].y = p.y;
  step(g, 1);
  assert.equal(held(p, ring), false);
  p.filter = sanitizeFilter(null); p.filterSeq++;
  step(g, 1);
  assert.equal(held(p, ring), true);
});

test('an item dropped by hand is not picked straight back up', () => {
  const g = quiet(), p = g.player;
  const it = make('boots', 'rare');
  p.inv = p.inv.map((x, i) => (i === 0 ? it : null));
  const res = takeItem(p, { area: 'inv', idx: 0 });
  Object.assign(p, res.patch);
  dropByHand(g, res.item);
  g.loot[0].x = p.x; g.loot[0].y = p.y;
  step(g, 2);
  assert.equal(held(p, it), false, 'still on the ground');
  assert.equal(g.loot.length, 1);
  assert.equal(g.loot[0].near, true);
  input.pressed.add('f');
  update(g, 1 / 60);
  input.pressed.clear();
  assert.equal(held(p, it), true);
});
