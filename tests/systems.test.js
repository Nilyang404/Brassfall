import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/core/util.js';
import { computeSheet, flattenSources, sumMods } from '../src/systems/stats.js';
import { mitigate, rollHit, skillMult, xpToNext } from '../src/systems/damage.js';
import { AFFIXES, ITEM_SLOTS, UNIQUES, itemMods, rollItem, rollRarity, validItem } from '../src/systems/loot.js';
import { PASSIVES, canAllocate, canRefund } from '../src/data/passives.js';
import { SKILLS, SUPPORTS, socketCount, supportFits } from '../src/data/skills.js';
import { STAT_TEXT } from '../src/data/text.js';
import { bfs, generateLevel } from '../src/game/world.js';

test('sumMods adds flat keys and multiplies "more" keys', () => {
  const m = sumMods([{ life: 10, moreDamage: 50 }, { life: 5, moreDamage: -20 }, null]);
  assert.equal(m.life, 15);
  assert.ok(Math.abs(m.moreDamage - 1.2) < 1e-9);
});

test('sumMods does not mutate its inputs and ignores junk', () => {
  const a = Object.freeze({ life: 10 });
  const m = sumMods([a, { life: 'x', mana: NaN }]);
  assert.deepEqual(m, { life: 10 });
});

test('computeSheet derives life from flat, increased and more', () => {
  const s = computeSheet([{ life: 10, incLife: 50, moreLife: -50 }], 1);
  assert.equal(s.maxLife, Math.round((90 + 10) * 1.5 * 0.5));
  assert.equal(computeSheet([], 5).maxLife, 130);
});

test('computeSheet clamps resistances and crit chance', () => {
  const s = computeSheet([{ allRes: 500, critChance: 100000 }]);
  assert.equal(s.allRes, 75);
  assert.equal(s.critChance, 95);
});

test('herald area includes generic area', () => {
  const s = computeSheet([{ incArea: 20, heraldArea: 30 }]);
  assert.ok(Math.abs(s.heraldArea - 1.5) < 1e-9);
  assert.ok(Math.abs(s.area - 1.2) < 1e-9);
});

test('rollHit scales with level, increased damage, conversion and crit', () => {
  const rngNoCrit = () => 0.5; // variance 1.0, crit roll 50 > chance
  const base = computeSheet([]);
  const h1 = rollHit({ phys: 10 }, 1, base, 1, rngNoCrit);
  assert.ok(Math.abs(h1.total - 10) < 1e-9);
  assert.equal(h1.crit, false);
  const h5 = rollHit({ phys: 10 }, 1, base, 5, rngNoCrit);
  assert.ok(Math.abs(h5.total - 10 * skillMult(5)) < 1e-9);
  const conv = rollHit({ phys: 10 }, 1, computeSheet([{ physAsFire: 50, incPhys: 100 }]), 1, rngNoCrit);
  assert.ok(Math.abs(conv.phys - 20) < 1e-9);
  assert.ok(Math.abs(conv.fire - 5) < 1e-9);
  const crit = rollHit({ phys: 10 }, 1, base, 1, () => 0);
  assert.equal(crit.crit, true);
  assert.ok(Math.abs(crit.total - 10 * 0.85 * 1.5) < 1e-9);
});

test('added damage is scaled by effectiveness', () => {
  const s = computeSheet([{ addFire: 10 }]);
  const hit = rollHit({ phys: 0 }, 0.5, s, 1, () => 0.5);
  assert.ok(Math.abs(hit.fire - 5) < 1e-9);
});

test('mitigate: armour is better against small hits; resist is linear', () => {
  const s = computeSheet([{ armour: 100, allRes: 40 }]);
  const small = mitigate(10, 'phys', s) / 10, big = mitigate(200, 'phys', s) / 200;
  assert.ok(small < big);
  assert.ok(Math.abs(mitigate(100, 'fire', s) - 60) < 1e-9);
  assert.equal(mitigate(0, 'phys', s), 0);
});

test('xp curve is strictly increasing', () => {
  for (let l = 1; l < 60; l++) assert.ok(xpToNext(l + 1) > xpToNext(l));
});

test('rollItem produces valid items for every slot and rarity', () => {
  const rng = mulberry32(42);
  for (const slot of ITEM_SLOTS) {
    for (const rarity of ['normal', 'magic', 'rare']) {
      for (let i = 0; i < 20; i++) {
        const it = rollItem(1 + (i % 12), { slot, rarity, rng });
        assert.ok(validItem(it), `${slot} ${rarity}`);
        assert.equal(it.slot, slot);
        const n = it.affixes.length;
        if (rarity === 'normal') assert.equal(n, 0);
        if (rarity === 'magic') assert.ok(n >= 1 && n <= 2);
        if (rarity === 'rare') assert.ok(n >= 3 && n <= 6);
        assert.equal(new Set(it.affixes.map(a => a.key)).size, n, 'affixes are distinct');
        for (const a of it.affixes) {
          const def = AFFIXES.find(d => d.key === a.key);
          assert.ok(def.slots.includes(slot));
          assert.ok(a.val > 0);
        }
      }
    }
  }
});

test('unique items resolve to their definition in every slot', () => {
  const rng = mulberry32(7);
  const u = rollItem(5, { rarity: 'unique', rng });
  assert.equal(u.rarity, 'unique');
  assert.ok(UNIQUES.some(d => d.id === u.unique));
  assert.ok(itemMods(u).length === 2);
  for (const slot of ITEM_SLOTS) {
    const it = rollItem(5, { rarity: 'unique', slot, rng });
    assert.equal(it.rarity, 'unique', slot);
    assert.equal(it.slot, slot);
  }
});

test('item affix values grow with item level', () => {
  const avg = lvl => {
    const rng = mulberry32(99);
    let total = 0, n = 0;
    for (let i = 0; i < 300; i++) {
      const it = rollItem(lvl, { slot: 'body', rarity: 'rare', rng });
      for (const a of it.affixes) if (a.key === 'life') { total += a.val; n++; }
    }
    return total / n;
  };
  assert.ok(avg(20) > avg(1) * 2);
});

test('rollRarity respects bonus and boundaries', () => {
  assert.equal(rollRarity(0, () => 0), 'unique');
  assert.equal(rollRarity(0, () => 0.99), 'normal');
  assert.equal(rollRarity(0, () => 0.1), 'rare');
  assert.equal(rollRarity(0, () => 0.3), 'magic');
  assert.equal(rollRarity(200, () => 0.3), 'rare');
});

test('validItem rejects malformed data', () => {
  assert.equal(validItem(null), false);
  assert.equal(validItem({ slot: 'weapon' }), false);
  assert.equal(validItem({ slot: 'nope', name: 'x', affixes: [], implicit: {} }), false);
  assert.equal(validItem({ slot: 'ring', name: 'x', affixes: [], implicit: {}, unique: 'bogus' }), false);
});

test('every stat used by data has display text', () => {
  const keys = new Set();
  const collect = def => flattenSources([def]).forEach(src => Object.keys(src.mods && typeof src.mods === 'object' ? src.mods : src).forEach(k => keys.add(k)));
  for (const n of Object.values(PASSIVES)) collect(n.mods);
  for (const s of Object.values(SUPPORTS)) collect(s.mods);
  for (const u of UNIQUES) collect(u.mods);
  for (const a of AFFIXES) keys.add(a.stat);
  for (const k of keys) assert.equal(typeof STAT_TEXT[k], 'function', `missing text for ${k}`);
});

test('passive tree is connected and allocation rules hold', () => {
  const seen = new Set(['start']);
  const queue = ['start'];
  while (queue.length) for (const l of PASSIVES[queue.pop()].links) if (!seen.has(l)) { seen.add(l); queue.push(l); }
  assert.equal(seen.size, Object.keys(PASSIVES).length);
  assert.equal(seen.size, 103);
  assert.equal(canAllocate('s0n0', []), true);
  assert.equal(canAllocate('s0n1', []), false);
  assert.equal(canAllocate('s0n1', ['s0n0']), true);
  assert.equal(canAllocate('s0n0', ['s0n0']), false);
  assert.equal(canRefund('s0n0', ['s0n0', 's0n1']), false);
  assert.equal(canRefund('s0n1', ['s0n0', 's0n1']), true);
  // a connector keeps a second spoke attached through the first
  assert.equal(canRefund('s1n0', ['s0n0', 's0n1', 'c0', 's1n1', 's1n0']), true);
});

test('support compatibility', () => {
  assert.equal(supportFits('multishot', 'splitShot'), true);
  assert.equal(supportFits('pierce', 'prophecy'), false, 'a lobbed spell is not a projectile');
  assert.equal(supportFits('echo', 'censer'), false, 'channelled skills cannot echo');
  assert.equal(supportFits('echo', 'phalanx'), false, 'nor can constructs');
  assert.equal(supportFits('swift', 'prophecy'), true);
  assert.equal(supportFits('frostbite', 'moonBlade'), true);
  assert.equal(supportFits('frostbite', 'splitShot'), false, 'Frostbite needs a cold skill');
  assert.equal(supportFits('lethe', 'spearThrust'), true);
  assert.equal(supportFits('bogus', 'splitShot'), false);
  assert.equal(supportFits('multishot', 'rivet'), false, 'skills from before the retelling are gone');
  assert.equal(socketCount(1), 2);
  assert.equal(socketCount(8), 3);
  assert.equal(socketCount(16), 4);
  for (const s of Object.values(SKILLS)) assert.ok(s.cost >= 0 && s.castTime > 0);
  assert.ok(Object.values(SKILLS).some(s => s.cost === 0), 'some basic attacks are free');
});

test('generated levels are fully connected with a distant boss room', () => {
  for (const seed of [1, 2, 3, 12345, 987654]) {
    const L = generateLevel(1 + (seed % 6), seed);
    const d = bfs(L.tiles, L.w, L.h, L.startRoom.x, L.startRoom.y);
    let floor = 0, reached = 0;
    for (let i = 0; i < L.tiles.length; i++) if (L.tiles[i]) { floor++; if (d[i] >= 0) reached++; }
    assert.equal(reached, floor, `seed ${seed} connected`);
    assert.ok(floor > 900, `seed ${seed} has room to fight (${floor})`);
    assert.ok(L.rooms.length >= 8);
    assert.ok(d[L.bossRoom.y * L.w + L.bossRoom.x] > 20, 'boss is far from the start');
    for (let x = 0; x < L.w; x++) { assert.equal(L.tiles[x], 0); assert.equal(L.tiles[(L.h - 1) * L.w + x], 0); }
  }
});

test('level generation is deterministic per seed', () => {
  const a = generateLevel(2, 555), b = generateLevel(2, 555);
  assert.deepEqual(Array.from(a.tiles), Array.from(b.tiles));
});
