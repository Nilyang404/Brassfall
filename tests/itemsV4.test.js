// Items v0.4: bases at every level band, affix weights and tiers, the weapon bundle, equip
// pairing, the class/family loot filter, the new currencies and unique data integrity.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/core/util.js';
import { STAT_TEXT, describeSources } from '../src/data/text.js';
import { ALL_BASES, BASES, ITEM_SLOTS, baseByName } from '../src/data/items/bases.js';
import { FLAG_KEYS, UNIQUE_FLAGS } from '../src/data/items/flags.js';
import {
  BASIC_IDS, CURRENCY, CURRENCY_IDS, CURRENCY_RENAMES, DROP_IDS, ESSENCE_IDS, LEAGUE_IDS, RESPEC_CURRENCY, rollBasicCurrency,
} from '../src/data/currency.js';
import { AFFIXES, affixDef, affixPool, countType, limitsFor, rollTier, weightFor } from '../src/systems/affixes.js';
import { CRAFT_IDS, applyCurrency, craftBlocker } from '../src/systems/crafting.js';
import { canEquipInto, offhandAllowed, sanitizeEquip, settleOffhand } from '../src/systems/equipRules.js';
import { UNARMED, equippedWeaponStats, itemDefences, weaponStats } from '../src/systems/itemStats.js';
import { LEAGUE_UNIQUES, UNIQUES, rollItem, sanitizeItem, uniqueItem, validItem } from '../src/systems/loot.js';
import { filterReason, itemClass, sanitizeFilter } from '../src/systems/lootFilter.js';
import { computeSheet } from '../src/systems/stats.js';

const LEVELS = [1, 10, 20, 30, 40];
const byCls = cls => ALL_BASES.find(b => b.cls === cls);
const make = (base, rarity, ilvl = 40, seed = 1) => rollItem(ilvl, { base: base.name, rarity, rng: mulberry32(seed) });

/** Every affix sits on a base that can roll it, inside a tier the item level reaches, within the caps. */
function assertRolled(it, label) {
  assert.ok(validItem(it), label);
  const lim = limitsFor(it);
  assert.ok(countType(it.affixes, 'prefix') <= lim.prefix && countType(it.affixes, 'suffix') <= lim.suffix, label);
  for (const a of it.affixes) {
    const def = affixDef(a.key);
    assert.ok(weightFor(def, it) > 0, `${label}: ${a.key} cannot roll here`);
    assert.ok(def.tiers.find(t => t.tier === a.tier).ilvl <= it.ilvl, `${label}: ${a.key} T${a.tier} above item level`);
  }
}

test('content sizes: bases, affix families, uniques and currencies', () => {
  assert.ok(ALL_BASES.length >= 150, `bases ${ALL_BASES.length}`);
  assert.ok(AFFIXES.length >= 90, `affix families ${AFFIXES.length}`);
  assert.ok(UNIQUES.length + LEAGUE_UNIQUES.length >= 45);
  assert.equal(LEAGUE_UNIQUES.length, 7);
  assert.equal(new Set(ALL_BASES.map(b => b.name)).size, ALL_BASES.length, 'base names are unique');
  for (const slot of ITEM_SLOTS) assert.ok(BASES[slot].length >= 3, slot);
  assert.ok(ESSENCE_IDS.length >= 6 && ESSENCE_IDS.length <= 8);
});

test('every base rolls valid normal, magic and rare items at levels 1, 10, 20, 30 and 40', () => {
  for (const base of ALL_BASES) {
    for (const lvl of LEVELS) {
      for (const rarity of ['normal', 'magic', 'rare']) {
        const it = make(base, rarity, lvl, lvl * 7 + base.drop);
        assert.equal(it.base, base.name);
        assertRolled(it, `${base.name} ${rarity} @${lvl}`);
        if (rarity === 'normal') assert.equal(it.affixes.length, 0);
        if (rarity === 'magic') assert.ok(it.affixes.length >= 1 && it.affixes.length <= 2 && countType(it.affixes, 'prefix') <= 1);
      }
      if (base.slot === 'weapon') {
        const w = weaponStats(make(base, 'normal', lvl));
        assert.ok(w.weaponDamage.min > 0 && w.weaponDamage.min <= w.weaponDamage.max && w.attackSpeed > 0 && w.baseCrit > 0, base.name);
      }
      if (['helm', 'body', 'gloves', 'boots'].includes(base.slot)) {
        const d = itemDefences(make(base, 'normal', lvl));
        assert.ok((d.armour || 0) + (d.evasion || 0) + (d.aegis || 0) > 0, `${base.name} has a defence`);
      }
    }
  }
});

test('rares hold three to six modifiers, at most three of each kind', () => {
  const rng = mulberry32(4);
  const counts = new Set();
  for (let i = 0; i < 600; i++) {
    const it = rollItem(40, { rarity: 'rare', slot: ITEM_SLOTS[i % ITEM_SLOTS.length], rng });
    counts.add(it.affixes.length);
    assert.ok(countType(it.affixes, 'prefix') <= 3 && countType(it.affixes, 'suffix') <= 3);
  }
  assert.ok(counts.has(6) && [...counts].every(n => n >= 3 && n <= 6), [...counts].join());
});

test('spawn weights: zero excludes a family, and the tags decide where it rolls', () => {
  const mace = baseByName('Bronze Mace'), bow = byCls('bow');
  assert.ok(!affixPool(mace, 40, 'prefix').some(d => d.key === 'incProjDamage'));
  assert.ok(affixPool(bow, 40, 'prefix').some(d => d.key === 'incProjDamage'));
  const moveSpeed = affixDef('moveSpeed');
  for (const b of ALL_BASES) assert.equal(weightFor(moveSpeed, b) > 0, b.slot === 'boots', b.name);
  assert.equal(weightFor(affixDef('life'), byCls('wand')), 0, 'no life on weapons');
  // statistically: boots roll movement speed often, nothing else ever does
  const rng = mulberry32(9);
  let boots = 0;
  for (let i = 0; i < 400; i++) if (rollItem(40, { rarity: 'rare', slot: 'boots', rng }).affixes.some(a => a.key === 'moveSpeed')) boots++;
  assert.ok(boots > 80, `boots with movement speed: ${boots}/400`);
});

test('tiers: gated by item level, the best tier is the rarest, values rise with tier', () => {
  const life = affixDef('life');
  const rng = mulberry32(12);
  const seen = {};
  for (let i = 0; i < 20000; i++) { const t = rollTier(life, 40, rng).tier; seen[t] = (seen[t] || 0) + 1; }
  assert.ok(seen[1] < seen[2] && seen[2] < seen[3], JSON.stringify(seen));
  assert.ok(rollTier(life, 1, rng).tier === life.tiers.length, 'level 1 reaches only the worst tier');
  for (const def of AFFIXES) {
    for (let i = 1; i < def.tiers.length; i++) {
      assert.ok(def.tiers[i].ilvl >= def.tiers[i - 1].ilvl && def.tiers[i].hi >= def.tiers[i - 1].hi, `${def.key} ladder`);
    }
    assert.ok(def.tiers[def.tiers.length - 1].ilvl <= 40, `${def.key} best tier reachable by 40`);
  }
  for (let i = 0; i < 200; i++) assert.ok(rollTier(life, 40, rng, { upper: true }).tier <= Math.ceil(life.tiers.length / 2));
});

test('the weapon bundle: local affixes change the weapon, unarmed is the fallback', () => {
  const base = baseByName('Bronze Mace');
  const plain = make(base, 'normal');
  const local = sanitizeItem({ ...plain, rarity: 'magic', affixes: [{ key: 'localIncPhys', val: 100 }] });
  assert.ok(local, 'local physical damage is valid on a mace');
  const a = weaponStats(plain), b = weaponStats(local);
  assert.deepEqual(Object.keys(a).sort(), ['attackSpeed', 'baseCrit', 'hands', 'weaponAdded', 'weaponClass', 'weaponDamage', 'weaponFamily']);
  assert.ok(b.weaponDamage.max > a.weaponDamage.max);
  assert.equal(equippedWeaponStats({}), UNARMED);
  assert.equal(weaponStats(make(byCls('ring') || BASES.ring[0], 'normal')), null);
  const armour = make(BASES.body.find(x => x.def && x.def.armour), 'normal');
  const plated = sanitizeItem({ ...armour, rarity: 'magic', affixes: [{ key: 'localIncArmour', val: 100 }] });
  assert.ok(itemDefences(plated).armour > itemDefences(armour).armour);
  assert.deepEqual(computeSheet([{ localIncArmour: 100 }], 10).armour, computeSheet([], 10).armour, 'local stats never reach the sheet');
});

test('equip rules: two-handers block the offhand, bows take quivers, quivers need bows', () => {
  const it = cls => make(byCls(cls), 'normal');
  const bow = it('bow'), quiver = it('quiver'), shield = it('shield'), sword = it('sword'), maul = it('mace2h');
  assert.ok(offhandAllowed(bow, quiver) && offhandAllowed(sword, shield) && offhandAllowed(null, quiver));
  assert.ok(!offhandAllowed(bow, shield) && !offhandAllowed(maul, shield) && !offhandAllowed(sword, quiver));
  assert.ok(canEquipInto({ weapon: bow }, 'offhand', quiver));
  assert.ok(!canEquipInto({ weapon: maul }, 'offhand', shield));
  assert.ok(!canEquipInto({}, 'ring1', shield) && canEquipInto({}, 'weapon', maul));
  const settled = settleOffhand({ inv: [sword, null], equip: { weapon: maul, offhand: shield } });
  assert.deepEqual(settled, { inv: [sword, shield], equip: { weapon: maul, offhand: null } });
  assert.equal(settleOffhand({ inv: [sword], equip: { weapon: maul, offhand: shield } }), null, 'no room in the bag');
  assert.equal(sanitizeEquip({ weapon: maul, offhand: shield }).offhand, null);
});

test('loot filter hides weapon classes and defence families; junk is dropped', () => {
  const bow = make(byCls('bow'), 'magic'), axe2h = make(byCls('axe2h'), 'magic');
  assert.equal(itemClass(axe2h), 'axe', 'two-handed variants count as their family');
  const f = sanitizeFilter({ hideClasses: ['bow', 'nope'], hideFamilies: ['ev', 7] });
  assert.deepEqual(f.hideClasses, ['bow']);
  assert.deepEqual(f.hideFamilies, ['ev']);
  assert.notEqual(filterReason(bow, f), null);
  assert.equal(filterReason(axe2h, f), null);
  const evBody = make(BASES.body.find(b => b.fam === 'ev'), 'magic');
  const arBody = make(BASES.body.find(b => b.fam === 'ar'), 'magic');
  assert.notEqual(filterReason(evBody, f), null);
  assert.equal(filterReason(arBody, f), null);
  assert.equal(filterReason(uniqueItem(UNIQUES.find(u => u.slot === 'weapon' && baseByName(u.base).cls === 'bow'), 20), f), null, 'uniques always pass');
});

test('every currency either works and leaves a clean item, or refuses and leaves it untouched', () => {
  const rng = mulberry32(21);
  const ring = BASES.ring[3], body = BASES.body[5];
  const rares = [1, 2, 3, 4, 5, 6].map(seed => make(body, 'rare', 40, seed));
  const items = [make(ring, 'normal'), make(ring, 'magic'), ...rares, uniqueItem(UNIQUES[0], 40)];
  const corrupted = { ...make(body, 'rare', 40, 3), corrupted: true };
  for (const id of CRAFT_IDS) {
    let worked = 0;
    for (const item of items) {
      const res = applyCurrency(item, id, rng);
      if (!res.ok) { assert.equal(res.item, item, id); assert.equal(typeof craftBlocker(item, id), 'string'); continue; }
      worked++;
      assert.deepEqual(sanitizeItem(res.item), res.item, `${id} on ${item.rarity} leaves a clean item`);
    }
    assert.ok(worked > 0, `${id} works on something`);
    assert.equal(applyCurrency(corrupted, id, rng).ok, false, `${id} refuses a corrupted item`);
  }
  assert.ok(!CRAFT_IDS.includes(RESPEC_CURRENCY), 'the respec currency is not a craft');
});

test('essences guarantee their family; seals protect their kind; the Styx dip always corrupts', () => {
  const rng = mulberry32(5);
  const ring = make(BASES.ring[3], 'normal');
  const zeus = applyCurrency(ring, 'tearZeus', rng);
  assert.ok(zeus.ok && zeus.item.rarity === 'rare' && zeus.item.affixes.some(a => a.key === 'lightningRes'));
  assert.equal(applyCurrency(make(BASES.ring[3], 'magic'), 'tearZeus', rng).ok, false, 'not on magic items');
  for (let seed = 1; seed <= 30; seed++) {
    const rare = make(BASES.body[5], 'rare', 40, seed);
    const sealed = applyCurrency(rare, 'sealArchon', rng);
    if (!sealed.ok) continue;
    assert.equal(applyCurrency(sealed.item, 'sealEphor', rng).ok, false, 'one seal at a time');
    const prefixes = sealed.item.affixes.filter(a => a.type === 'prefix');
    const rerolled = applyCurrency(sealed.item, 'knucklebone', rng);
    assert.ok(rerolled.ok);
    for (const a of prefixes) assert.ok(rerolled.item.affixes.some(b => JSON.stringify(b) === JSON.stringify(a)), 'sealed prefixes survive the reroll');
    assert.ok(!rerolled.item.affixes.some(a => a.key === 'sealPrefixes'), 'the reroll spends the seal');
  }
  const outcomes = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const res = applyCurrency(make(BASES.body[5], 'rare', 40, seed), 'styxPhial', mulberry32(seed));
    assert.ok(res.ok && res.item.corrupted);
    assert.deepEqual(sanitizeItem(res.item), res.item, 'dipped items survive a save');
    outcomes.add(res.item.styx || res.item.rarity);
  }
  for (const o of ['implicit', 'normal', 'rare']) assert.ok(outcomes.has(o), `${o} outcome seen`);
  assert.ok(outcomes.has('prefix') || outcomes.has('suffix'), 'over-cap outcome seen');
});

test('currency ids, renames and level-gated drops', () => {
  for (const [old, now] of Object.entries(CURRENCY_RENAMES)) {
    assert.ok(!CURRENCY_IDS.includes(old) && CURRENCY_IDS.includes(now), `${old} → ${now}`);
  }
  assert.equal(BASIC_IDS.length, 7);
  assert.equal(CURRENCY[RESPEC_CURRENCY].kind, 'respec');
  for (const id of LEAGUE_IDS) assert.ok(!DROP_IDS.includes(id));
  const rng = mulberry32(8);
  for (let i = 0; i < 2000; i++) {
    const id = rollBasicCurrency(rng, 1);
    assert.ok(DROP_IDS.includes(id) && (CURRENCY[id].minLevel || 1) <= 1, id);
  }
  const late = new Set();
  for (let i = 0; i < 4000; i++) late.add(rollBasicCurrency(rng, 40));
  assert.ok(late.has('styxPhial') && ESSENCE_IDS.some(id => late.has(id)), [...late].join());
});

test('uniques: real bases in their slot, describable mods, every flag has text and is used', () => {
  const used = new Set();
  for (const u of [...UNIQUES, ...LEAGUE_UNIQUES]) {
    const base = baseByName(u.base);
    assert.ok(base && base.slot === u.slot, `${u.id} base ${u.base}`);
    assert.ok(describeSources(u.mods).length >= 2, u.id);
    assert.ok(validItem(uniqueItem(u, 20)), u.id);
    for (const src of [].concat(u.mods)) for (const k of Object.keys(src.mods || src)) if (k.startsWith('flag')) used.add(k);
  }
  for (const u of LEAGUE_UNIQUES) assert.ok(LEAGUE_IDS.includes(u.league), u.id);
  for (const k of FLAG_KEYS) {
    assert.equal(typeof STAT_TEXT[k], 'function', `${k} has text`);
    assert.ok(UNIQUE_FLAGS[k].length > 10);
    assert.ok(used.has(k), `${k} is used by a unique`);
    assert.equal(computeSheet([{ [k]: 1 }], 10).flags[k], true, `${k} reaches sheet.flags`);
  }
});
