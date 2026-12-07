// Item systems: affix tiers, league uniques, crafting, bag/stash operations and drops. Saves: save.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/core/util.js';
import { input } from '../src/core/input.js';
import { BASIC_IDS, CURRENCY, CURRENCY_IDS, DROP_IDS, LEAGUE_IDS, MAX_CURRENCY, RESPEC_CURRENCY, addCurrency, rollBasicCurrency } from '../src/data/currency.js';
import { STAT_TEXT } from '../src/data/text.js';
import { ALL_BASES } from '../src/data/items/bases.js';
import {
  AFFIXES, affixDef, affixPool, bestTier, countType, limitsFor, openSlots, rollAffix, rollTier, tierDef, tiersForIlvl, weightFor,
} from '../src/systems/affixes.js';
import { CRAFT_IDS, applyCurrency, craftBlocker, scrapYield } from '../src/systems/crafting.js';
import {
  STASH_SIZE, STASH_TABS, bagToStash, craftAt, emptyStash, equipFromBag, equipTarget, scrapBag, scrapOne, sortItems,
  stashToBag, unequipToBag,
} from '../src/systems/inventory.js';
import {
  ITEM_SLOTS, LEAGUE_UNIQUES, UNIQUES, itemMods, itemScore, rollItem, rollLeagueUnique, sanitizeItem, uniqueDef, validItem,
} from '../src/systems/loot.js';
import { computeSheet } from '../src/systems/stats.js';
import { killEnemy } from '../src/game/combat.js';
import { createGame, startDepth, update } from '../src/game/game.js';
import { CURRENCY_DROPS, dropCurrency, dropItem, dropMonsterCurrency, rollCurrencyStacks } from '../src/game/drops.js';
import { newPlayer } from '../src/game/state.js';

const deepFreeze = o => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); }
  return o;
};
const mk = (rarity, slot = 'ring', ilvl = 12, seed = 1) => deepFreeze(rollItem(ilvl, { rarity, slot, rng: mulberry32(seed) }));
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const prefixes = it => it.affixes.filter(a => a.type === 'prefix');
const suffixes = it => it.affixes.filter(a => a.type === 'suffix');

function assertWellFormed(it, label = '') {
  assert.ok(validItem(it), `valid ${label}`);
  const lim = limitsFor(it);
  assert.ok(prefixes(it).length <= lim.prefix && suffixes(it).length <= lim.suffix, `affix limits ${label}`);
  assert.equal(new Set(it.affixes.map(a => a.key)).size, it.affixes.length, `distinct keys ${label}`);
  for (const a of it.affixes) {
    const def = affixDef(a.key), t = tierDef(def, a.tier);
    assert.equal(a.type, def.type);
    assert.ok(def.slots.includes(it.slot));
    assert.ok(def.meta || weightFor(def, it) > 0, `${a.key} may roll on ${it.base}`);
    assert.ok(t && a.val >= t.lo && a.val <= t.hi, `${a.key} ${a.val} inside tier ${a.tier} ${label}`);
  }
  assert.ok(it.affixes.filter(a => a.locked).length <= 1);
  assert.deepEqual(sanitizeItem(it), it, `sanitize is a no-op on a clean item ${label}`);
}

// ---------- affixes ----------

test('affix definitions: typed, tiered, gated and described', () => {
  for (const def of AFFIXES) {
    assert.ok(['prefix', 'suffix'].includes(def.type), def.key);
    assert.equal(typeof STAT_TEXT[def.stat], 'function', `text for ${def.key}`);
    assert.ok(def.tiers.length >= 1 && def.name.length > 0);
    def.tiers.forEach((t, i) => {
      assert.equal(t.tier, def.tiers.length - i, 'tier 1 is the best and last');
      assert.ok(t.lo > 0 && t.lo <= t.hi);
      if (i > 0) {
        const prev = def.tiers[i - 1];
        assert.ok(t.ilvl > prev.ilvl, `${def.key} gates rise`);
        assert.ok(t.lo >= prev.lo && t.hi >= prev.hi && t.hi > prev.lo, `${def.key} values rise`);
      }
    });
    assert.equal(bestTier(def).tier, 1);
  }
  assert.equal(new Set(AFFIXES.map(a => a.key)).size, AFFIXES.length);
});

test('every slot can fill three prefixes and three suffixes from item level 1', () => {
  for (const slot of ITEM_SLOTS) {
    assert.ok(affixPool(slot, 1, 'prefix').length >= 3, `${slot} prefixes`);
    assert.ok(affixPool(slot, 1, 'suffix').length >= 3, `${slot} suffixes`);
  }
  for (const base of ALL_BASES) {
    const target = { slot: base.slot, base: base.name };
    assert.ok(affixPool(target, 12, 'prefix').length >= 3, `${base.name} prefixes`);
    assert.ok(affixPool(target, 12, 'suffix').length >= 3, `${base.name} suffixes`);
  }
});

test('rolled items respect prefix/suffix limits, tier ranges and item-level gates', () => {
  const rng = mulberry32(11);
  let sawSix = false, sawTwo = false;
  for (const slot of ITEM_SLOTS) {
    for (const rarity of ['normal', 'magic', 'rare']) {
      for (let i = 0; i < 60; i++) {
        const ilvl = 1 + (i % 35);
        const it = rollItem(ilvl, { slot, rarity, rng });
        assertWellFormed(it, `${slot} ${rarity}`);
        assert.equal(it.rarity, rarity);
        const n = it.affixes.length;
        if (rarity === 'normal') assert.equal(n, 0);
        if (rarity === 'magic') { assert.ok(n >= 1 && n <= 2); sawTwo = sawTwo || n === 2; }
        if (rarity === 'rare') { assert.ok(n >= 3 && n <= 6); sawSix = sawSix || n === 6; }
        for (const a of it.affixes) assert.ok(tierDef(affixDef(a.key), a.tier).ilvl <= ilvl, 'tier is unlocked at this item level');
      }
    }
  }
  assert.ok(sawSix && sawTwo);
});

test('tiers are gated by item level and the best tier is the rarest', () => {
  const life = affixDef('life');
  assert.equal(tiersForIlvl(life, 1).length, 1);
  assert.equal(rollTier(life, 1, mulberry32(1)).tier, life.tiers.length);
  assert.equal(tiersForIlvl(life, 40).length, life.tiers.length);
  assert.equal(rollAffix(affixDef('projectiles'), 23), null, 'not rollable below its first gate');
  assert.equal(affixPool('weapon', 23, 'suffix').some(a => a.key === 'projectiles'), false);
  assert.equal(affixPool('weapon', 24, 'suffix').some(a => a.key === 'projectiles'), true);

  const rng = mulberry32(5), counts = {};
  for (let i = 0; i < 11000; i++) { const t = rollTier(life, 40, rng).tier; counts[t] = (counts[t] || 0) + 1; }
  assert.equal(Object.keys(counts).length, life.tiers.length, 'every unlocked tier can roll');
  assert.ok(counts[1] < counts[2] && counts[2] < counts[5], 'the best tiers are the rarest');
  assert.ok(counts[1] > 200, 'the best tier still shows up');
  assert.equal(rollAffix(life, 40, rng, { best: true }).tier, 1);
  assert.equal(rollAffix(life, 9, rng, { best: true }).tier, tiersForIlvl(life, 9).pop().tier);
});

test('magic names come from their affixes; rolls are reproducible from a seed', () => {
  const rng = mulberry32(3);
  for (let i = 0; i < 80; i++) {
    const it = rollItem(8, { rarity: 'magic', rng });
    for (const a of it.affixes) assert.ok(it.name.includes(affixDef(a.key).name), it.name);
    assert.ok(it.name.includes(it.base));
  }
  const strip = ({ uid, ...rest }) => rest;
  assert.deepEqual(strip(rollItem(14, { rng: mulberry32(77), rarity: 'rare' })), strip(rollItem(14, { rng: mulberry32(77), rarity: 'rare' })));
});

test('early items stay modest and a perfect high-level item scores higher', () => {
  const rng = mulberry32(8);
  for (let i = 0; i < 200; i++) {
    const it = rollItem(1 + (i % 10), { slot: 'body', rarity: 'rare', rng });
    const life = it.affixes.find(a => a.key === 'life');
    if (life) assert.ok(life.val <= 60, `life ${life.val} at ilvl ${it.ilvl}`);
  }
  const low = rollItem(2, { slot: 'ring', rarity: 'rare', rng: mulberry32(4) });
  const high = rollItem(30, { slot: 'ring', rarity: 'rare', rng: mulberry32(4) });
  assert.ok(itemScore(high) > itemScore(low));
  assert.equal(itemScore(null), 0);
});

// ---------- league uniques ----------

test('each league has one exclusive unique that only rollLeagueUnique grants', () => {
  const ids = new Set();
  for (const league of LEAGUE_IDS) {
    const it = rollLeagueUnique(league, 9, mulberry32(2));
    assert.ok(it, league);
    assert.equal(it.rarity, 'unique');
    assert.equal(it.league, league);
    assert.equal(it.ilvl, 9);
    assert.equal(typeof it.name, 'string');
    assert.ok(ITEM_SLOTS.includes(it.slot));
    assertWellFormed(it, league);
    const def = uniqueDef(it);
    assert.equal(def.league, league);
    assert.ok(def.flavor.length > 0);
    assert.equal(itemMods(it).length, 3, 'implicit, defences, unique modifiers');
    for (const k of Object.keys(def.mods)) {
      assert.equal(typeof STAT_TEXT[k], 'function', `text for ${k}`);
      assert.notDeepEqual(computeSheet([{ [k]: def.mods[k] }], 5), computeSheet([], 5), `${k} affects the sheet`);
    }
    ids.add(it.unique);
  }
  assert.equal(ids.size, 7);
  assert.equal(LEAGUE_UNIQUES.length, 7);
  assert.equal(rollLeagueUnique('nope', 5), null);
  assert.equal(rollLeagueUnique(undefined, 5), null);
});

test('league uniques never drop from the normal unique pool', () => {
  assert.ok(UNIQUES.every(u => !u.league));
  const leagueIds = new Set(LEAGUE_UNIQUES.map(u => u.id));
  assert.ok(UNIQUES.every(u => !leagueIds.has(u.id)));
  const rng = mulberry32(21);
  for (let i = 0; i < 3000; i++) {
    const it = rollItem(10, { rarity: i % 2 ? 'unique' : undefined, rarityBonus: 5000, rng });
    assert.equal(it.league, undefined);
    assert.ok(!leagueIds.has(it.unique));
  }
});

// ---------- crafting ----------

test('every currency has a craft, a name, a colour and a description', () => {
  assert.deepEqual([...CRAFT_IDS].sort(), CURRENCY_IDS.filter(id => id !== RESPEC_CURRENCY).sort());
  assert.deepEqual(LEAGUE_IDS, ['rite', 'stasis', 'rift', 'undercroft', 'gauntlet', 'demolition', 'contagion']);
  for (const id of CURRENCY_IDS) {
    const c = CURRENCY[id];
    assert.ok(c.name && /^#[0-9a-f]{6}$/i.test(c.color) && c.desc.length > 20, id);
  }
  for (const id of LEAGUE_IDS) assert.equal(CURRENCY[id].league, id);
  assert.equal(BASIC_IDS.length, 7);
});

test('crafts reject uniques, missing items and unknown currencies without touching the item', () => {
  const u = mk('unique', 'ring');
  for (const id of CURRENCY_IDS.filter(c => c !== 'styxPhial' && c !== RESPEC_CURRENCY)) {
    const res = applyCurrency(u, id, mulberry32(1));
    assert.equal(res.ok, false);
    assert.equal(res.item, u);
    assert.match(res.reason, /Unique/);
  }
  assert.equal(applyCurrency(null, 'castalia').ok, false);
  assert.equal(applyCurrency(mk('normal'), 'bogus').ok, false);
  assert.equal(applyCurrency(mk('normal'), 'toString').ok, false);
  assert.equal(typeof craftBlocker(mk('normal'), 'lethe'), 'string');
  assert.equal(craftBlocker(mk('normal'), 'castalia'), null);
});

test('castalia: normal becomes magic', () => {
  for (const seed of SEEDS) {
    const src = mk('normal', ITEM_SLOTS[seed % ITEM_SLOTS.length], seed, seed);
    const res = applyCurrency(src, 'castalia', mulberry32(seed));
    assert.equal(res.ok, true);
    assert.equal(res.item.rarity, 'magic');
    assert.ok(res.item.affixes.length >= 1 && res.item.affixes.length <= 2);
    assert.equal(res.item.uid, src.uid);
    assertWellFormed(res.item);
  }
  for (const r of ['magic', 'rare']) assert.equal(applyCurrency(mk(r), 'castalia').ok, false);
});

test('laurel: magic becomes rare, keeping its modifiers and gaining one', () => {
  for (const seed of SEEDS) {
    const src = mk('magic', ITEM_SLOTS[seed % ITEM_SLOTS.length], 10, seed);
    const res = applyCurrency(src, 'laurel', mulberry32(seed));
    assert.equal(res.ok, true);
    assert.equal(res.item.rarity, 'rare');
    assert.equal(res.item.affixes.length, src.affixes.length + 1);
    assert.deepEqual(res.item.affixes.slice(0, src.affixes.length), src.affixes);
    assert.notEqual(res.item.name, src.name);
    assertWellFormed(res.item);
  }
  assert.equal(applyCurrency(mk('normal'), 'laurel').ok, false);
  assert.equal(applyCurrency(mk('rare'), 'laurel').ok, false);
});

test('knucklebone: rerolls every modifier but keeps the rarity', () => {
  let changed = 0;
  for (const seed of SEEDS) {
    for (const rarity of ['magic', 'rare']) {
      const src = mk(rarity, 'gloves', 15, seed);
      const res = applyCurrency(src, 'knucklebone', mulberry32(seed + 100));
      assert.equal(res.ok, true);
      assert.equal(res.item.rarity, rarity);
      assert.ok(res.item.affixes.length >= (rarity === 'rare' ? 3 : 1));
      if (rarity === 'rare') assert.equal(res.item.name, src.name);
      assertWellFormed(res.item);
      if (JSON.stringify(res.item.affixes) !== JSON.stringify(src.affixes)) changed++;
    }
  }
  assert.ok(changed > 70);
  assert.equal(applyCurrency(mk('normal'), 'knucklebone').ok, false);
});

test('ambrosia: adds one modifier until the item is full', () => {
  let it = mk('rare', 'weapon', 20, 3);
  for (let i = 0; i < 10; i++) {
    const res = applyCurrency(it, 'ambrosia', mulberry32(i));
    if (!res.ok) { assert.match(res.reason, /open/); break; }
    assert.equal(res.item.affixes.length, it.affixes.length + 1);
    assert.deepEqual(res.item.affixes.slice(0, it.affixes.length), it.affixes);
    assertWellFormed(res.item);
    it = deepFreeze(res.item);
  }
  assert.equal(it.affixes.length, 6);
  assert.deepEqual(openSlots(it.affixes, 'rare'), { prefix: 0, suffix: 0 });
  assert.equal(applyCurrency(it, 'ambrosia').ok, false);
  assert.equal(applyCurrency(it, 'gauntlet').ok, false);

  const magic = SEEDS.map(s => mk('magic', 'ring', 9, s)).find(m => m.affixes.length === 1);
  const filled = applyCurrency(magic, 'ambrosia', mulberry32(1));
  assert.equal(filled.ok, true);
  assert.equal(countType(filled.item.affixes, 'prefix'), 1);
  assert.equal(countType(filled.item.affixes, 'suffix'), 1);
  assert.equal(applyCurrency(deepFreeze(filled.item), 'ambrosia').ok, false);
  assert.equal(applyCurrency(mk('normal'), 'ambrosia').ok, false);
});

test('lethe: strips an item back to normal', () => {
  for (const rarity of ['magic', 'rare']) {
    const src = mk(rarity, 'helm', 9, 6);
    const res = applyCurrency(src, 'lethe', mulberry32(1));
    assert.equal(res.ok, true);
    assert.equal(res.item.rarity, 'normal');
    assert.equal(res.item.name, src.base);
    assert.deepEqual(res.item.affixes, []);
    assert.deepEqual(res.item.implicit, src.implicit);
    assertWellFormed(res.item);
  }
  const res = applyCurrency(mk('normal'), 'lethe');
  assert.equal(res.ok, false);
  assert.equal(typeof res.reason, 'string');
});

test('themis: rerolls values inside each modifier\'s tier', () => {
  let changed = 0;
  for (const seed of SEEDS) {
    const src = mk('rare', 'body', 25, seed);
    const res = applyCurrency(src, 'themis', mulberry32(seed + 9));
    assert.equal(res.ok, true);
    assert.deepEqual(res.item.affixes.map(a => [a.key, a.tier, a.type]), src.affixes.map(a => [a.key, a.tier, a.type]));
    assertWellFormed(res.item);
    if (res.item.affixes.some((a, i) => a.val !== src.affixes[i].val)) changed++;
  }
  assert.ok(changed > 30);
  assert.equal(applyCurrency(mk('normal'), 'themis').ok, false);
});

test('rite: sacrifices one modifier and perfects the rest', () => {
  for (const seed of SEEDS) {
    const src = mk('rare', 'amulet', 18, seed);
    const res = applyCurrency(src, 'rite', mulberry32(seed));
    assert.equal(res.ok, true);
    assert.equal(res.item.affixes.length, src.affixes.length - 1);
    for (const a of res.item.affixes) {
      assert.ok(src.affixes.some(s => s.key === a.key && s.tier === a.tier));
      assert.equal(a.val, tierDef(affixDef(a.key), a.tier).hi);
    }
    assertWellFormed(res.item);
  }
  const single = SEEDS.map(s => mk('magic', 'ring', 9, s)).find(m => m.affixes.length === 1);
  const res = applyCurrency(single, 'rite');
  assert.equal(res.ok, false);
  assert.match(res.reason, /two/);
  assert.equal(applyCurrency(mk('normal'), 'rite').ok, false);
});

test('stasis: freezes one modifier, which then survives every other craft', () => {
  for (const seed of SEEDS) {
    const src = mk('rare', 'gloves', 20, seed);
    const frozen = applyCurrency(src, 'stasis', mulberry32(seed));
    assert.equal(frozen.ok, true);
    const lock = frozen.item.affixes.filter(a => a.locked);
    assert.equal(lock.length, 1);
    assert.equal(frozen.item.affixes.length, src.affixes.length);
    assertWellFormed(frozen.item);
    const item = deepFreeze(frozen.item);
    assert.equal(applyCurrency(item, 'stasis').ok, false, 'only one frozen modifier per item');
    for (const id of ['knucklebone', 'themis', 'rift', 'contagion', 'rite', 'undercroft', 'ambrosia', 'gauntlet', 'lethe']) {
      const res = applyCurrency(item, id, mulberry32(seed * 7 + id.length));
      if (!res.ok) continue;
      assert.deepEqual(res.item.affixes.filter(a => a.locked), lock, `${id} keeps the frozen modifier`);
      assertWellFormed(res.item, id);
    }
  }
  const stripped = applyCurrency(deepFreeze(applyCurrency(mk('rare'), 'stasis', mulberry32(1)).item), 'lethe', mulberry32(1));
  assert.equal(stripped.item.rarity, 'magic');
  assert.equal(stripped.item.affixes.length, 1);
  assert.equal(applyCurrency(deepFreeze(stripped.item), 'lethe').ok, false);
  assert.equal(applyCurrency(deepFreeze(stripped.item), 'themis').ok, false);
  assert.equal(applyCurrency(mk('normal'), 'stasis').ok, false);
});

test('rift: swaps exactly one modifier for a different one of the same kind', () => {
  for (const seed of SEEDS) {
    const src = mk('rare', 'weapon', 16, seed);
    const res = applyCurrency(src, 'rift', mulberry32(seed));
    assert.equal(res.ok, true);
    assert.equal(res.item.affixes.length, src.affixes.length);
    const diff = res.item.affixes.map((a, i) => [a, src.affixes[i]]).filter(([a, b]) => a !== b);
    assert.equal(diff.length, 1);
    assert.equal(diff[0][0].type, diff[0][1].type);
    assert.ok(!src.affixes.some(a => a.key === diff[0][0].key), 'the new modifier was not on the item');
    assertWellFormed(res.item);
  }
  assert.equal(applyCurrency(mk('normal'), 'rift').ok, false);
});

test('undercroft: raises the weakest modifier a tier, even past the item-level gate', () => {
  let it = mk('rare', 'ring', 1, 4);
  for (const a of it.affixes) assert.equal(a.tier, affixDef(a.key).tiers.length, 'ilvl 1 rolls only the lowest tier');
  let steps = 0;
  for (; steps < 200; steps++) {
    const res = applyCurrency(it, 'undercroft', mulberry32(steps));
    if (!res.ok) { assert.match(res.reason, /best tier/); break; }
    const worst = Math.max(...it.affixes.map(a => a.tier));
    const diff = res.item.affixes.map((a, i) => [a, it.affixes[i]]).filter(([a, b]) => a !== b);
    assert.equal(diff.length, 1);
    assert.equal(diff[0][1].tier, worst);
    assert.equal(diff[0][0].tier, worst - 1);
    assert.equal(diff[0][0].key, diff[0][1].key);
    assertWellFormed(res.item);
    it = deepFreeze(res.item);
  }
  assert.ok(steps > 5);
  assert.ok(it.affixes.every(a => a.tier === 1));
  assert.equal(applyCurrency(mk('normal'), 'undercroft').ok, false);
});

test('gauntlet: adds a modifier of the best tier the item level allows', () => {
  for (const seed of SEEDS) {
    const ilvl = 1 + (seed % 30);
    const src = SEEDS.map(s => mk('rare', 'amulet', ilvl, s + seed)).find(r => r.affixes.length < 6);
    const res = applyCurrency(src, 'gauntlet', mulberry32(seed));
    assert.equal(res.ok, true);
    assert.equal(res.item.affixes.length, src.affixes.length + 1);
    const added = res.item.affixes[res.item.affixes.length - 1];
    assert.equal(added.tier, tiersForIlvl(affixDef(added.key), ilvl).pop().tier);
    assertWellFormed(res.item);
  }
  assert.equal(applyCurrency(mk('normal'), 'gauntlet').ok, false);
});

test('demolition: unearths a normal item as a rare with at least four modifiers', () => {
  for (const seed of SEEDS) {
    const res = applyCurrency(mk('normal', ITEM_SLOTS[seed % ITEM_SLOTS.length], 7, seed), 'demolition', mulberry32(seed));
    assert.equal(res.ok, true);
    assert.equal(res.item.rarity, 'rare');
    assert.ok(res.item.affixes.length >= 4 && res.item.affixes.length <= 6);
    assertWellFormed(res.item);
  }
  assert.equal(applyCurrency(mk('magic'), 'demolition').ok, false);
  assert.equal(applyCurrency(mk('rare'), 'demolition').ok, false);
});

test('contagion: rerolls suffixes and leaves prefixes untouched', () => {
  let changed = 0, tested = 0;
  for (const seed of SEEDS) {
    const src = mk('rare', 'gloves', 14, seed);
    const res = applyCurrency(src, 'contagion', mulberry32(seed + 3));
    if (!suffixes(src).length) { assert.equal(res.ok, false); continue; }
    tested++;
    assert.equal(res.ok, true);
    assert.deepEqual(prefixes(res.item), prefixes(src));
    assert.ok(suffixes(res.item).length >= 1 && suffixes(res.item).length <= 3);
    assertWellFormed(res.item);
    if (JSON.stringify(suffixes(res.item)) !== JSON.stringify(suffixes(src))) changed++;
  }
  assert.ok(tested > 20 && changed > tested * 0.8);
  const onlyPrefix = SEEDS.map(s => mk('magic', 'ring', 9, s)).find(m => m.affixes.length === 1 && m.affixes[0].type === 'prefix');
  const res = applyCurrency(onlyPrefix, 'contagion');
  assert.equal(res.ok, false);
  assert.match(res.reason, /suffix/);
});

test('crafting never mutates its input and failure hands back the same object', () => {
  for (const seed of SEEDS) {
    for (const rarity of ['normal', 'magic', 'rare']) {
      const src = mk(rarity, ITEM_SLOTS[seed % ITEM_SLOTS.length], 1 + seed, seed);
      const snapshot = JSON.stringify(src);
      for (const id of CURRENCY_IDS) {
        const res = applyCurrency(src, id, mulberry32(seed)); // frozen input: a write would throw
        assert.equal(JSON.stringify(src), snapshot);
        if (res.ok) { assert.notEqual(res.item, src); assert.equal(res.reason, null); assert.equal(typeof res.note, 'string'); }
        else { assert.equal(res.item, src); assert.ok(res.reason.length > 0); }
        assert.equal(res.ok, craftBlocker(src, id) === null);
      }
    }
  }
});

test('scrapping yields only basic currency, more often from better items', () => {
  const rate = rarity => {
    const rng = mulberry32(13);
    let hits = 0;
    for (let i = 0; i < 2000; i++) {
      const y = scrapYield(mk(rarity), rng);
      for (const id of Object.keys(y)) { assert.ok(BASIC_IDS.includes(id)); assert.ok(y[id] >= 1); }
      if (Object.keys(y).length) hits++;
    }
    return hits / 2000;
  };
  const n = rate('normal'), m = rate('magic'), r = rate('rare'), u = rate('unique');
  assert.ok(n > 0.05 && n < m && m < r && r < u);
  assert.equal(u, 1);
  assert.deepEqual(scrapYield(mk('normal'), () => 0.99), {});
  assert.deepEqual(scrapYield(null), {});
});

// ---------- bag, stash, bench ----------

function playerWith(items) {
  const p = newPlayer();
  p.inv = p.inv.map((_, i) => items[i] || null);
  return p;
}

test('craftAt spends one currency on success and none on failure', () => {
  const p = playerWith([mk('normal', 'ring'), mk('rare', 'helm')]);
  assert.match(craftAt(p, { area: 'inv', idx: 0 }, 'castalia', mulberry32(1)).reason, new RegExp(`no ${CURRENCY.castalia.name}`));
  p.currency = { castalia: 2, rite: 1 };
  deepFreeze(p.inv); deepFreeze(p.currency); deepFreeze(p.equip);
  const ok = craftAt(p, { area: 'inv', idx: 0 }, 'castalia', mulberry32(1));
  assert.equal(ok.ok, true);
  assert.equal(ok.patch.currency.castalia, 1);
  assert.equal(ok.patch.inv[0].rarity, 'magic');
  assert.equal(ok.patch.inv[1], p.inv[1]);
  assert.equal(p.inv[0].rarity, 'normal', 'player untouched until the patch is assigned');
  const bad = craftAt(p, { area: 'inv', idx: 1 }, 'castalia', mulberry32(1));
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.patch, {});
  assert.equal(craftAt(p, { area: 'inv', idx: 5 }, 'castalia').ok, false);
  assert.equal(craftAt(p, { area: 'inv', idx: 0 }, 'nope').ok, false);
  const worn = craftAt(p, { area: 'equip', slot: 'weapon' }, 'castalia', mulberry32(2));
  assert.equal(worn.patch.equip.weapon.rarity, 'magic');
  assert.equal(p.equip.weapon.rarity, 'normal');
});

test('items move between bag and stash and both can fill up', () => {
  const p = playerWith([mk('magic', 'ring', 5, 1), mk('rare', 'body', 5, 2)]);
  deepFreeze(p.inv); deepFreeze(p.stash);
  const a = bagToStash(p, 0, 2);
  assert.equal(a.ok, true);
  assert.equal(a.patch.inv[0], null);
  assert.equal(a.patch.stash[2][0], p.inv[0]);
  assert.equal(a.patch.stash[0], p.stash[0], 'other tabs are shared, not copied');
  assert.equal(bagToStash(p, 9, 0).ok, false);
  assert.equal(bagToStash(p, 0, 7).ok, false);
  assert.equal(bagToStash(p, 0, '__proto__').ok, false);
  Object.assign(p, a.patch);
  const b = stashToBag(p, 2, 0);
  assert.equal(b.patch.inv[0].uid, a.patch.stash[2][0].uid);
  assert.equal(b.patch.stash[2][0], null);
  assert.equal(stashToBag(p, 2, 5).ok, false);

  const full = playerWith([mk('magic')]);
  full.stash = full.stash.map(tab => tab.map(() => mk('normal')));
  assert.match(bagToStash(full, 0, 1).reason, /full/);
  full.inv = full.inv.map(() => mk('normal'));
  assert.match(stashToBag(full, 0, 0).reason, /full/);
  assert.match(unequipToBag(full, 'weapon').reason, /full/);
  assert.equal(emptyStash().length, STASH_TABS);
  assert.ok(emptyStash().every(t => t.length === STASH_SIZE && t.every(c => c === null)));
});

test('sortItems groups by slot then rarity and keeps the grid size', () => {
  const list = deepFreeze([null, mk('normal', 'ring', 3, 1), mk('rare', 'weapon', 2, 2), null, mk('rare', 'ring', 9, 3), mk('magic', 'weapon', 4, 4), mk('unique', 'ring', 5, 6)]);
  const out = sortItems(list);
  assert.equal(out.length, list.length);
  assert.deepEqual(out.map(i => i && `${i.slot}:${i.rarity}`), ['weapon:rare', 'weapon:magic', 'ring:unique', 'ring:rare', 'ring:normal', null, null]);
  assert.deepEqual(sortItems(out), out);
});

test('equipping swaps with the worn item and rings replace the weaker one', () => {
  const strong = rollItem(30, { slot: 'ring', rarity: 'rare', rng: mulberry32(1) });
  const weak = rollItem(1, { slot: 'ring', rarity: 'normal', rng: mulberry32(2) });
  const fresh = rollItem(20, { slot: 'ring', rarity: 'rare', rng: mulberry32(3) });
  const p = playerWith([fresh]);
  assert.equal(equipTarget(p, fresh), 'ring1');
  p.equip = { ...p.equip, ring1: strong };
  assert.equal(equipTarget(p, fresh), 'ring2');
  p.equip = { ...p.equip, ring2: weak };
  assert.equal(equipTarget(p, fresh), 'ring2');
  p.equip = { ...p.equip, ring1: weak, ring2: strong };
  assert.equal(equipTarget(p, fresh), 'ring1');
  const res = equipFromBag(p, 0);
  assert.equal(res.patch.equip.ring1, fresh);
  assert.equal(res.patch.inv[0], weak);
  assert.equal(equipFromBag(p, 3).ok, false);
  const off = unequipToBag(p, 'ring2');
  assert.equal(off.patch.equip.ring2, null);
  assert.equal(off.patch.inv[1], strong);
});

test('bulk scrap removes matching items and banks the salvage', () => {
  const p = playerWith([mk('normal', 'ring', 3, 1), mk('magic', 'ring', 3, 2), mk('normal', 'helm', 3, 3), mk('unique', 'ring', 3, 5)]);
  p.currency = { castalia: 5 };
  deepFreeze(p.inv); deepFreeze(p.currency);
  const res = scrapBag(p, it => it.rarity === 'normal', () => 0); // rng 0: always salvages the first entry
  assert.equal(res.count, 2);
  assert.deepEqual(res.gained, { castalia: 2 });
  assert.equal(res.patch.currency.castalia, 7);
  assert.deepEqual(res.patch.inv.slice(0, 4).map(i => i && i.rarity), [null, 'magic', null, 'unique']);
  assert.equal(scrapBag(p, it => it.rarity === 'rare').ok, false);
  const one = scrapOne(p, 3, () => 0);
  assert.equal(one.count, 1);
  assert.equal(one.patch.inv[3], null);
  assert.equal(one.patch.currency.laurel, 3);
  assert.equal(scrapOne(p, 20).ok, false);
});

test('addCurrency is immutable, ignores junk and clamps', () => {
  const w = Object.freeze({ castalia: 2 });
  assert.deepEqual(addCurrency(w, { castalia: 1, bogus: 4, themis: NaN, ambrosia: 2.9 }), { castalia: 3, ambrosia: 2 });
  assert.equal(addCurrency(w, { castalia: -5 }).castalia, 0);
  assert.equal(addCurrency(w, { castalia: 1e12 }).castalia, MAX_CURRENCY);
  assert.equal(addCurrency({}, { __proto__: 5, constructor: 2 }).constructor, Object.prototype.constructor);
});

// ---------- drops ----------

test('monsters drop basic currency at rising rates; bosses always pay out', () => {
  const avg = rarity => { const rng = mulberry32(31); let n = 0; for (let i = 0; i < 4000; i++) n += rollCurrencyStacks(rarity, rng); return n / 4000; };
  const n = avg('normal'), m = avg('magic'), r = avg('rare'), b = avg('boss');
  assert.ok(n > 0.02 && n < 0.08, `normal ${n}`);
  assert.ok(n < m && m < r && r < b);
  assert.ok(r > 0.5 && r < 1.2);
  assert.equal(rollCurrencyStacks('boss', () => 0.999), CURRENCY_DROPS.boss[0]);
  assert.equal(rollCurrencyStacks('weird'), 0);
  const seenAt = level => { const rng = mulberry32(2), seen = new Set(); for (let i = 0; i < 6000; i++) seen.add(rollBasicCurrency(rng, level)); return [...seen].sort(); };
  assert.deepEqual(seenAt(1), DROP_IDS.filter(id => CURRENCY[id].minLevel <= 1).sort(), 'only early currency in the first zones');
  assert.deepEqual(seenAt(40), [...DROP_IDS].sort(), 'everything drops by the endgame');
  assert.ok(seenAt(1).length < seenAt(40).length);
});

function boot(depth = 1) {
  const g = createGame(newPlayer());
  g.state = 'play';
  startDepth(g, depth);
  return g;
}
const tick = (g, seconds) => { for (let i = 0; i < seconds * 60; i++) { update(g, 1 / 60); input.pressed.clear(); } };

test('drops land as contract-shaped ground loot and are picked up end to end', () => {
  const g = boot(3);
  const p = g.player;
  g.enemies = []; // a quiet level: this test is about loot only
  dropCurrency(g, p.x, p.y, 'bogus', 3);
  dropCurrency(g, p.x, p.y, 'castalia', 0);
  assert.equal(g.loot.length, 0);
  for (let i = 0; i < 200; i++) dropMonsterCurrency(g, { x: p.x, y: p.y, rarity: 'boss' });
  const dropped = {};
  for (const l of g.loot) {
    assert.deepEqual(Object.keys(l).sort(), ['currency', 't', 'x', 'x0', 'y', 'y0']);
    assert.ok(DROP_IDS.includes(l.currency.id) && !LEAGUE_IDS.includes(l.currency.id), 'monsters never drop league currency');
    assert.equal(l.currency.count, 1);
    dropped[l.currency.id] = (dropped[l.currency.id] || 0) + 1;
  }
  assert.equal(Object.keys(dropped).length, DROP_IDS.filter(id => CURRENCY[id].minLevel <= g.depth).length);
  dropCurrency(g, p.x, p.y, 'rift', 2.7);
  const ring = rollItem(3, { slot: 'ring', rarity: 'rare' });
  const relic = rollLeagueUnique('gauntlet', 3);
  dropItem(g, p.x, p.y, ring);
  dropItem(g, p.x, p.y, relic);
  assert.deepEqual(Object.keys(g.loot[g.loot.length - 1]).sort(), ['item', 't', 'x', 'x0', 'y', 'y0']);
  for (const l of g.loot) { l.x = p.x; l.y = p.y; }
  tick(g, 1);
  assert.equal(g.loot.length, 0);
  assert.deepEqual(p.currency, { ...dropped, rift: 2 });
  assert.equal(p.equip.ring1, ring, 'auto-equipped into the empty slot');
  assert.equal(p.equip.gloves, relic);
  assert.equal(p.inv.filter(Boolean).length, 0, 'currency takes no bag space');
  assert.ok(p.sheet.critMulti > 1.9, 'the relic counts toward the stat sheet');
});

test('killing real monsters produces item and currency drops', () => {
  const g = boot(2);
  const p = g.player;
  p.heralds = { bronze: false, storm: false, cinder: false };
  for (const e of g.enemies) { e.x = p.x + 4000; e.y = p.y + 4000; } // out of pickup range
  for (const e of [...g.enemies]) killEnemy(g, e); // the real kill path, which calls dropLoot
  let items = 0, coins = 0;
  for (const l of g.loot) {
    if (l.currency) { coins++; assert.ok(DROP_IDS.includes(l.currency.id)); } else { items++; assert.ok(validItem(l.item)); assert.equal(l.item.league, undefined); }
  }
  assert.ok(g.kills > 30);
  assert.ok(items > 0, `items ${items}`);
  assert.ok(coins > 0, `currency ${coins}`);
  assert.ok(coins < g.kills, 'currency is a treat, not a flood');
});
