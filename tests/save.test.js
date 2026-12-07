// Saves: version gating (no migration from the old game), item sanitising on load, a full
// round-trip, hostile data, and the localStorage key. Story and loom sanitising: loom.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/core/util.js';
import { LEAGUE_IDS, MAX_CURRENCY } from '../src/data/currency.js';
import { CAMPAIGN } from '../src/data/zones.js';
import { DEFAULT_SKIN } from '../src/data/skins.js';
import { AFFIX_LIMITS, affixDef, bestTier, inferTier, tierDef } from '../src/systems/affixes.js';
import { applyCurrency } from '../src/systems/crafting.js';
import { STASH_SIZE, STASH_TABS } from '../src/systems/inventory.js';
import { BASES, LEAGUE_UNIQUES, MAX_ILVL, UNIQUES, rollItem, rollLeagueUnique, sanitizeItem, validItem } from '../src/systems/loot.js';
import { createGame } from '../src/game/game.js';
import { clearSave, hasSave, loadGame, newPlayer, parseSave, saveGame, serializeGame } from '../src/game/state.js';

const prefixes = it => it.affixes.filter(a => a.type === 'prefix');
const suffixes = it => it.affixes.filter(a => a.type === 'suffix');

function assertWellFormed(it, label = '') {
  assert.ok(validItem(it), `valid ${label}`);
  const lim = AFFIX_LIMITS[it.rarity];
  assert.ok(prefixes(it).length <= lim.prefix && suffixes(it).length <= lim.suffix, `affix limits ${label}`);
  assert.equal(new Set(it.affixes.map(a => a.key)).size, it.affixes.length, `distinct keys ${label}`);
  for (const a of it.affixes) {
    const def = affixDef(a.key), t = tierDef(def, a.tier);
    assert.equal(a.type, def.type);
    assert.ok(def.slots.includes(it.slot));
    assert.ok(t && a.val >= t.lo && a.val <= t.hi, `${a.key} ${a.val} inside tier ${a.tier} ${label}`);
  }
  assert.ok(it.affixes.filter(a => a.locked).length <= 1);
  assert.deepEqual(sanitizeItem(it), it, `sanitize is a no-op on a clean item ${label}`);
}

// Items written before affixes carried a type and a tier: the loader still infers both.
const UNTYPED_SAVE = {
  v: 4, level: 6, xp: 120, story: { reached: 3, cleared: 3, at: CAMPAIGN[3].id },
  supports: {}, heralds: { bronze: true }, skin: 'automaton', passives: [],
  equip: {
    weapon: { uid: 'iold1', slot: 'weapon', base: BASES.weapon[0].name, name: BASES.weapon[0].name, rarity: 'normal', ilvl: 1, implicit: { addPhys: 3 }, affixes: [] },
    ring1: { uid: 'iold2', slot: 'ring', base: BASES.ring[0].name, name: 'An Old Name', rarity: 'unique', ilvl: 3, implicit: { mana: 14 }, affixes: [], unique: 'orphicHeart' },
  },
  inv: [
    { uid: 'iold3', slot: 'body', base: BASES.body[0].name, name: 'Grim Shell', rarity: 'rare', ilvl: 4, implicit: { armour: 60 }, affixes: [{ key: 'life', val: 22 }, { key: 'localArmour', val: 31 }, { key: 'fireRes', val: 9 }] },
    { uid: 'iold4', slot: 'ring', base: BASES.ring[1].name, name: 'Sturdy Band', rarity: 'magic', ilvl: 2, implicit: { life: 11 }, affixes: [{ key: 'life', val: 15 }, { key: 'incDamage', val: 12 }] },
    null,
    { slot: 'helm', name: 'junk' },
  ],
};
const SAVE_KEY = 'theomachia-save-v1';
const OLD_KEYS = ['brassfall-save-v1', 'brassfall-save-v2'];

test('saves from older versions are not read: there is no migration from v1, v2 or v3', () => {
  const v1 = { v: 1, depth: 4, level: 6, xp: 120, slots: { lmb: 'rivet', rmb: 'mortar', q: 'tesla', e: 'saw', r: 'sentry' }, equip: {}, inv: [] };
  assert.equal(parseSave(v1), null);
  assert.equal(parseSave({ ...v1, v: 2, classId: 'gearwright', currency: { flux: 3 }, stash: [] }), null);
  assert.equal(parseSave({ ...UNTYPED_SAVE, v: 2 }), null, 'even a well-formed body is refused under an old version');
  assert.equal(parseSave({ ...UNTYPED_SAVE, v: 3 }), null, 'v3 (before the skill and support rework) is refused too');
  assert.equal(parseSave({ ...UNTYPED_SAVE, v: 5 }), null, 'and under a future one');
  assert.ok(parseSave(JSON.parse(JSON.stringify(UNTYPED_SAVE))));
});

test('items saved without affix types or tiers gain them on load; stash and currency appear', () => {
  const save = parseSave(JSON.parse(JSON.stringify(UNTYPED_SAVE)));
  assert.ok(save);
  const p = save.player;
  assert.equal(save.zone, CAMPAIGN[3].id);
  assert.equal(p.level, 6);
  assert.equal(p.equip.ring1.unique, 'orphicHeart');
  assert.equal(p.equip.ring1.name, UNIQUES.find(u => u.id === 'orphicHeart').name, 'unique names follow the data, not the save');
  assert.deepEqual(p.equip.ring1.implicit, BASES.ring[0].imp, 'implicits follow the base, not the save');
  assert.equal(p.equip.weapon.name, BASES.weapon[0].name);
  assert.equal(p.skin, 'oathfire', 'a skin id from before the re-theme is renamed on load');
  assert.deepEqual(p.currency, {});
  assert.equal(p.stash.length, STASH_TABS);
  assert.ok(p.stash.every(t => t.length === STASH_SIZE && t.every(c => c === null)));
  const body = p.inv[0];
  assert.equal(body.name, 'Grim Shell');
  assert.deepEqual(body.affixes.map(a => [a.key, a.type]), [['life', 'prefix'], ['localArmour', 'prefix'], ['fireRes', 'suffix']]);
  assert.equal(body.affixes[0].val, 22);
  assertWellFormed(body);
  assert.equal(p.inv[1], null, 'a magic item holding two prefixes is refused, not promoted');
  assert.equal(p.inv[2], null);
  assert.equal(p.inv[3], null);
  assert.equal(inferTier(affixDef('life'), 22), tierDef(affixDef('life'), body.affixes[0].tier).tier);
  // an item whose base was renamed in the retelling cannot be placed and is dropped, not guessed at
  const stale = parseSave({ v: 4, level: 2, inv: [{ ...UNTYPED_SAVE.inv[0], base: 'Boilerplate' }] });
  assert.equal(stale.player.inv[0], null);
});

test('a version 4 save round-trips through JSON', () => {
  const g = createGame(newPlayer());
  const p = g.player;
  assert.equal(p.skin, DEFAULT_SKIN, 'a new character wears the default skin');
  p.story = { reached: 7, cleared: 6, at: CAMPAIGN[6].id };
  p.inv = p.inv.map((_, i) => (i < 6 ? rollItem(9, { rng: mulberry32(i + 1), rarity: ['normal', 'magic', 'rare', 'unique'][i % 4] }) : null));
  p.inv[5] = applyCurrency(rollItem(9, { rarity: 'rare', rng: mulberry32(50) }), 'stasis', mulberry32(1)).item;
  p.stash = p.stash.map((tab, t) => tab.map((_, i) => (i === t ? rollLeagueUnique(LEAGUE_IDS[t], 12, mulberry32(t)) : null)));
  p.currency = { castalia: 12, rite: 3, asphodel: 2 };
  const data = serializeGame(g);
  assert.equal(data.v, 4);
  assert.equal(data.depth, undefined, 'progress is the story, not a depth');
  const save = parseSave(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(Object.keys(save).sort(), ['player', 'zone']);
  assert.equal(save.zone, CAMPAIGN[6].id);
  assert.deepEqual(save.player.story, p.story);
  assert.deepEqual(save.player.loom, p.loom);
  assert.deepEqual(save.player.inv, p.inv);
  assert.deepEqual(save.player.stash, p.stash);
  assert.deepEqual(save.player.equip, p.equip);
  assert.deepEqual(save.player.currency, p.currency);
  assert.equal(save.player.inv[5].affixes.filter(a => a.locked).length, 1);
  assert.equal(save.player.stash[1][1].league, 'stasis');
});

test('hostile save data is rejected or clamped, never trusted', () => {
  for (const junk of [null, 0, 'x', [], [3], { v: 1 }, { v: 2 }, { v: 3 }, { v: '4' }, { v: 4.5 }, {}]) assert.equal(parseSave(junk), null);
  const ringBase = BASES.ring[0];
  const item = (over = {}) => ({ uid: 'ix', slot: 'ring', base: ringBase.name, name: 'Ring', rarity: 'rare', ilvl: 5, implicit: { mana: 9e9, moreDamage: 9e9 }, affixes: [{ key: 'fireRes', val: 10 }], ...over });
  const tithe = LEAGUE_UNIQUES.find(u => u.id === 'titheTaker');
  const save = parseSave({
    v: 4, story: { reached: 1e9, cleared: 'all', at: 'constructor' }, loom: 'mine', level: -4, xp: 'lots',
    slots: 'nope', supports: [], heralds: 5, skin: 42, passives: [{}, 'start', 'constructor'],
    currency: { castalia: -3, themis: 1e99, ambrosia: '7', bogus: 5, flux: 6, laurel: 4.8, lethe: NaN, __proto__: { knucklebone: 9 } },
    stash: [[item(), 'x', item({ slot: 'weapon' })], 'tab', null, [], [item()], [item()]],
    equip: { weapon: item(), ring1: item({ affixes: [{ key: 'life', val: 1e9, tier: 1, type: 'suffix' }] }), helm: 7 },
    inv: [
      item({ affixes: Array.from({ length: 50 }, () => ({ key: 'life', val: 20 })) }),
      item({ affixes: [{ key: 'moveSpeed', val: 20 }, { key: 'nope', val: 1 }, { key: 'life', val: 'big' }, null, { key: 'mana', val: 10, tier: 99, locked: true }, { key: 'allRes', val: 5, locked: true }] }),
      item({ rarity: 'legendary' }), item({ unique: 'bogus' }), item({ unique: 'cinderplate' }), item({ base: 'Sword of Lies' }),
      item({ ilvl: 1e9, name: 'x'.repeat(5000), uid: '<script>' }), item({ affixes: 'many' }), item({ rarity: 'unique', unique: 'titheTaker', slot: 'amulet', base: tithe.base, affixes: [] }),
      item({ rarity: 'normal', affixes: [{ key: 'life', val: 20 }] }),
      item({ rarity: 'magic', affixes: [{ key: 'sealPrefixes', val: 1 }] }),
      item({ affixes: [{ key: 'sealPrefixes', val: 1 }, { key: 'sealSuffixes', val: 1 }] }),
      item({ corrupted: true, styx: 'everything', affixes: [{ key: 'fireRes', val: 10 }, { key: 'coldRes', val: 10 }, { key: 'lightningRes', val: 10 }, { key: 'styxRes', val: 10 }] }),
      item({ rarity: 'unique', unique: 'titheTaker', slot: 'amulet', base: BASES.amulet[1].name, affixes: [] }),
      item({ rarity: 'unique', unique: 'orphicHeart', slot: 'ring', base: 'Copper Band', affixes: [{ key: 'life', val: 20 }] }),
    ],
  });
  const p = save.player;
  assert.ok(CAMPAIGN.some(z => z.id === save.zone), `wakes in a real zone (${save.zone})`);
  assert.equal(save.zone, p.story.at);
  assert.ok(p.story.reached < CAMPAIGN.length && p.story.cleared === 0);
  assert.equal(p.loom.opened, false);
  assert.deepEqual(p.loom.threads, []);
  assert.equal(p.level, 1);
  assert.equal(p.xp, 0);
  assert.equal(p.skin, DEFAULT_SKIN, 'a non-string skin falls back to the default');
  assert.deepEqual(p.passives, []);
  assert.deepEqual(p.currency, { themis: MAX_CURRENCY, laurel: 4 }, 'retired ids such as flux are not read');
  assert.equal(p.stash.length, STASH_TABS);
  assert.ok(p.stash.every(t => t.length === STASH_SIZE));
  assert.ok(p.stash[0][0] && p.stash[0][1] === null && p.stash[0][2] === null);
  assert.equal(p.equip.weapon, null, 'a ring cannot sit in the weapon slot');
  assert.deepEqual(p.equip.ring1.implicit, ringBase.imp, 'implicits are recomputed, not read');
  assert.deepEqual(p.equip.ring1.affixes, [{ key: 'life', val: bestTier(affixDef('life')).hi, type: 'prefix', tier: 1 }]);
  // the sanitiser is strict: one bad affix (duplicate, unknown, never rollable on the base, over
  // the cap, a seal off a rare, two seals, a bad corruption) refuses the whole item
  for (const i of [0, 1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13, 14]) assert.equal(p.inv[i], null, `inv ${i}`);
  assert.equal(p.inv[6].ilvl, MAX_ILVL);
  assert.ok(p.inv[6].name.length <= 48);
  assert.notEqual(p.inv[6].uid, '<script>');
  assert.equal(p.inv[8].league, 'rite');
  assert.equal(p.inv[8].name, LEAGUE_UNIQUES.find(u => u.id === 'titheTaker').name);
  for (const it of [...p.inv, ...p.stash.flat(), ...Object.values(p.equip)]) if (it) assertWellFormed(it);
  assert.ok(Number.isFinite(p.sheet.maxLife) && p.sheet.maxLife < 1e6);
});

test('loadGame reads only the theomachia key, ignores legacy keys, and clearSave removes it', () => {
  const store = new Map();
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
  });
  try {
    assert.equal(hasSave(), false);
    assert.equal(loadGame(), null);
    // a save left behind by the old game is neither offered nor loaded, under its own key or the new one
    for (const k of OLD_KEYS) store.set(k, JSON.stringify({ v: 2, depth: 4, level: 6 }));
    assert.equal(hasSave(), false);
    assert.equal(loadGame(), null);
    store.set(SAVE_KEY, JSON.stringify({ v: 2, depth: 4, level: 6 }));
    assert.equal(loadGame(), null);
    assert.equal(hasSave(), false, 'an old save under our key is not offered on the title screen');
    store.set(SAVE_KEY, JSON.stringify({ ...UNTYPED_SAVE, v: 3 }));
    assert.equal(loadGame(), null);
    assert.equal(hasSave(), false, 'nor is a v3 save from before the rework');

    store.set(SAVE_KEY, JSON.stringify(UNTYPED_SAVE));
    assert.equal(hasSave(), true);
    assert.equal(loadGame().zone, CAMPAIGN[3].id);
    const g = createGame(loadGame().player);
    g.player.story = { reached: 9, cleared: 9, at: CAMPAIGN[9].id };
    g.player.currency = { castalia: 3 };
    assert.equal(saveGame(g), true);
    assert.equal(JSON.parse(store.get(SAVE_KEY)).v, 4);
    const again = loadGame();
    assert.equal(again.zone, CAMPAIGN[9].id);
    assert.deepEqual(again.player.currency, { castalia: 3 });
    store.set(SAVE_KEY, '{not json');
    assert.equal(loadGame(), null, 'a corrupt save is not replaced by a legacy one');
    assert.equal(hasSave(), false, 'a corrupt save is not offered either');
    store.set(SAVE_KEY, JSON.stringify(UNTYPED_SAVE));
    clearSave();
    assert.equal(store.has(SAVE_KEY), false);
    assert.equal(hasSave(), false);
    assert.deepEqual([...store.keys()], OLD_KEYS, 'keys that are not ours are left alone');
  } finally {
    if (real) Object.defineProperty(globalThis, 'localStorage', real); else delete globalThis.localStorage;
  }
});
