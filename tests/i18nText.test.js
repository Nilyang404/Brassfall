// Localised text produced by game logic: stat lines, scopes, generated names and messages.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/locales/index.js';
import { DEFAULT_LOCALE, getLocale, setLocale, t } from '../src/core/i18n.js';
import { STAT_TEXT, describeMods, describeSources, sourceLines } from '../src/data/text.js';
import { mulberry32 } from '../src/core/util.js';
import { CONDITIONS, COUNTERS, SKILL_TAGS } from '../src/systems/stats.js';
import { AFFIXES } from '../src/systems/affixes.js';
import { applyCurrency, craftBlocker } from '../src/systems/crafting.js';
import { BASES, RARE_A, RARE_B, rollItem, sanitizeItem } from '../src/systems/loot.js';
import { describeFilter } from '../src/systems/lootFilter.js';
import { allocBlocker } from '../src/systems/ascend.js';
import { enemyDisplayName, itemDisplayName } from '../src/systems/names.js';
import { threadZone } from '../src/systems/loom.js';
import { travelTo } from '../src/game/travel.js';
import { spawnEnemy } from '../src/game/spawn.js';

const zh = fn => {
  setLocale('zh-CN', { persist: false });
  try { return fn(); } finally { setLocale(DEFAULT_LOCALE, { persist: false }); }
};
const CJK = /[一-鿿]/;
const LATIN_WORD = /[A-Za-z]{2,}/;
const isChinese = s => CJK.test(s) && !LATIN_WORD.test(s);
const VALUES = [12, -7, 1];

test('every stat line is Chinese in zh-CN, for gains, losses and singular values', () => {
  zh(() => {
    for (const key of Object.keys(STAT_TEXT)) {
      for (const v of VALUES) {
        const line = STAT_TEXT[key](v);
        assert.ok(isChinese(line), `${key}(${v}) → "${line}"`);
        assert.ok(!/[{}]/.test(line), `${key}(${v}) left a placeholder: "${line}"`);
      }
    }
  });
});

test('stat lines read as Chinese ARPG text', () => {
  zh(() => {
    assert.equal(STAT_TEXT.incFire(12), '火焰伤害提高 12%');
    assert.equal(STAT_TEXT.incFire(-12), '火焰伤害降低 12%');
    assert.equal(STAT_TEXT.moreDamage(10), '总伤害额外提高 10%');
    assert.equal(STAT_TEXT.moreTaken(-8), '受到的总伤害额外降低 8%');
    assert.equal(STAT_TEXT.moreSpeed(5), '总技能速度额外提高 5%');
    assert.equal(STAT_TEXT.life(12), '+12 最大生命');
    assert.equal(STAT_TEXT.life(-12), '-12 最大生命');
    assert.equal(STAT_TEXT.allRes(9), '+9% 元素抗性');
    assert.equal(STAT_TEXT.lifeRegen(3), '每秒回复 3 点生命');
    assert.deepEqual(describeMods({ addFire: 4, pierce: 1 }), ['附加 4 点火焰伤害', '投射物额外穿透 1 个目标']);
  });
});

test('scoped lines localise their tag, condition and counter', () => {
  zh(() => {
    assert.deepEqual(describeSources({ mods: { incDamage: 12 }, tag: 'melee' }), ['近战技能的伤害提高 12%']);
    assert.deepEqual(describeSources({ mods: { incDamage: 12 }, tag: ['projectile', 'area'] }), ['投射物或范围技能的伤害提高 12%']);
    assert.deepEqual(describeSources({ mods: { incDamage: 12 }, cond: 'lowLife' }), ['处于低血时，伤害提高 12%']);
    assert.deepEqual(describeSources({ mods: { incDamage: 12 }, cond: 'lowLife', not: true }), ['未处于低血时，伤害提高 12%']);
    assert.deepEqual(describeSources({ mods: { incDamage: 3 }, per: 'heralds', max: 4 }), ['每个激活的先驱（至多 4 次），伤害提高 3%']);
    assert.deepEqual(sourceLines({ mods: { moreTaken: 6 }, cond: 'moving' }), [{ text: '移动时，受到的总伤害额外提高 6%', bad: true }]);
  });
});

test('every tag, condition and counter a source may use has a Chinese scope', () => {
  zh(() => {
    for (const tag of SKILL_TAGS) {
      const [line] = describeSources({ mods: { incDamage: 5 }, tag });
      assert.ok(isChinese(line), `tag ${tag} → "${line}"`);
    }
    for (const cond of Object.keys(CONDITIONS)) {
      for (const not of [false, true]) {
        const [line] = describeSources({ mods: { incDamage: 5 }, cond, not });
        assert.ok(isChinese(line), `cond ${not ? '!' : ''}${cond} → "${line}"`);
      }
    }
    for (const per of Object.keys(COUNTERS)) {
      const [line] = describeSources({ mods: { incDamage: 5 }, per, max: 3 });
      assert.ok(isChinese(line), `per ${per} → "${line}"`);
    }
  });
});

test('English stat text is unchanged', () => {
  assert.equal(getLocale(), 'en');
  assert.equal(STAT_TEXT.incFire(12), '12% increased Fire Damage');
  assert.equal(STAT_TEXT.moreDamage(-10), '10% less Skill Damage');
  assert.equal(STAT_TEXT.life(12), '+12 to maximum Life');
  assert.equal(STAT_TEXT.critMulti(-5), '-5% to Critical Strike Multiplier');
  assert.equal(STAT_TEXT.projectiles(1), '+1 Projectile');
  assert.equal(STAT_TEXT.projectiles(2), '+2 Projectiles');
  assert.equal(STAT_TEXT.pierce(1), 'Projectiles Pierce 1 additional target');
  assert.equal(STAT_TEXT.chain(3), 'Skills Chain +3 times');
  assert.equal(STAT_TEXT.maxMines(-1), '-1 to maximum Mines');
  assert.equal(STAT_TEXT.bloodCost(1), 'Skills cost Life instead of Mana');
  assert.deepEqual(describeMods({ lifeRegen: 3, unknownStat: 2 }), ['Regenerate 3 Life per second', 'unknownStat: 2']);
  assert.deepEqual(
    describeSources([{ mods: { incDamage: 5, moreTaken: 3 }, tag: ['melee', 'cold'], cond: 'lowLife', not: true, per: 'heralds', max: 4 }, { armour: 4 }]),
    [
      '5% increased Damage with Melee or cold skills unless on Low Life per active Herald (up to 4)',
      '3% more Damage taken with Melee or cold skills unless on Low Life per active Herald (up to 4)',
      '+4 to Armour',
    ],
  );
  assert.deepEqual(describeSources({ mods: { life: 3 }, cond: 'recentKill' }), ['+3 to maximum Life if you have Killed Recently']);
});

test('a rolled rare item shows a Chinese name while its stored name stays English', () => {
  const item = rollItem(20, { rarity: 'rare', slot: 'weapon', rng: mulberry32(7) });
  const stored = item.name;
  assert.match(stored, /^[A-Z][a-z]+ [A-Z][a-z]+$/);
  assert.equal(itemDisplayName(item), stored, 'English shows the stored name');
  zh(() => {
    assert.ok(isChinese(itemDisplayName(item)), itemDisplayName(item));
    assert.equal(item.name, stored);
  });
  assert.deepEqual(Object.keys(sanitizeItem(item)).sort(), Object.keys(item).sort(), 'no extra field is saved');
  assert.equal(sanitizeItem(item).name, stored);
});

test('every rare word pair, magic affix pair and base has a Chinese display name', () => {
  zh(() => {
    for (const a of RARE_A) for (const b of RARE_B) {
      const name = itemDisplayName({ name: `${a} ${b}`, rarity: 'rare', affixes: [] });
      assert.ok(isChinese(name), `${a} ${b} → ${name}`);
    }
    for (const slot of Object.keys(BASES)) for (const base of BASES[slot]) {
      const plain = itemDisplayName({ name: base.name, base: base.name, rarity: 'normal', affixes: [] });
      assert.ok(isChinese(plain), `${base.name} → ${plain}`);
      for (const def of AFFIXES.filter(d => d.slots.includes(slot))) {
        const item = { name: 'x', base: base.name, rarity: 'magic', affixes: [{ key: def.key, type: def.type, val: 1, tier: 1 }] };
        assert.ok(isChinese(itemDisplayName(item)), `${def.name} + ${base.name} → ${itemDisplayName(item)}`);
      }
    }
  });
});

test('magic names are rebuilt from the affixes; hand-edited rare names and old saves fall back', () => {
  const magic = rollItem(20, { rarity: 'magic', slot: 'boots', rng: mulberry32(3) });
  assert.equal(itemDisplayName(magic), magic.name);
  zh(() => {
    assert.ok(isChinese(itemDisplayName(magic)) && itemDisplayName(magic).endsWith(t(magic.base)), itemDisplayName(magic));
    assert.equal(itemDisplayName({ name: 'Heirloom of Nobody', rarity: 'rare', affixes: [] }), 'Heirloom of Nobody');
    assert.equal(itemDisplayName(null), '');
  });
});

test('rare monsters keep their English name and show a Chinese one', () => {
  const g = { depth: 3, zone: null, enemies: [] };
  const rare = spawnEnemy(g, 'satyr', 0, 0, 'rare');
  const normal = spawnEnemy(g, 'satyr', 0, 0);
  assert.equal(rare.name, rare.nameParts.join(''));
  assert.equal(normal.nameParts, null);
  assert.equal(enemyDisplayName(rare), rare.name);
  assert.equal(enemyDisplayName(normal), normal.name);
  zh(() => {
    assert.ok(isChinese(enemyDisplayName(rare)), enemyDisplayName(rare));
    assert.equal(rare.name, rare.nameParts.join(''));
    assert.equal(enemyDisplayName({ name: 'Nobody At All' }), 'Nobody At All');
  });
});

test('refusals, crafting results and summaries from game logic are Chinese in zh-CN', () => {
  const player = { loom: { opened: false, threads: [] }, story: { reached: 0, cleared: 0 } };
  const normal = rollItem(10, { rarity: 'normal', slot: 'helm', rng: mulberry32(1) });
  const rare = rollItem(30, { rarity: 'rare', slot: 'weapon', rng: mulberry32(5) });
  assert.equal(travelTo({ player }, 'nowhere'), 'You have not reached that place');
  assert.equal(craftBlocker(normal, 'laurel'), 'Only a magic item can be crowned.');
  assert.equal(applyCurrency(normal, 'castalia', mulberry32(2)).note, 'Tempered into a magic item.');
  assert.match(applyCurrency(rare, 'stasis', mulberry32(2)).note, /^"[A-Za-z' ]+" is frozen in place\.$/);
  assert.equal(allocBlocker({ classId: 'none' }, 'nope'), 'Not part of your ascendancy');
  assert.equal(describeFilter({ minRarity: 'rare', hideSlots: ['ring', 'boots'], upgradesOnly: true }),
    'Picking up: rare or better · no ring, boots · likely upgrades only. Uniques and currency always.');
  assert.equal(threadZone({ zone: 'none', tier: 3, mods: [] }).name.endsWith(' · Thread 3'), true);
  zh(() => {
    for (const text of [
      travelTo({ player }, 'nowhere'),
      craftBlocker(normal, 'laurel'),
      craftBlocker(normal, 'themis'),
      applyCurrency(normal, 'castalia', mulberry32(2)).note,
      applyCurrency(rare, 'stasis', mulberry32(2)).note,
      applyCurrency(rare, 'rift', mulberry32(2)).note,
      allocBlocker({ classId: 'none' }, 'nope'),
      describeFilter({ minRarity: 'rare', hideSlots: ['ring', 'boots'], upgradesOnly: true }),
      describeFilter({ minRarity: 'normal', hideSlots: [], upgradesOnly: false }),
      threadZone({ zone: 'none', tier: 3, mods: [] }).name,
    ]) assert.ok(isChinese(text), text);
  });
});
