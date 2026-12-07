// Content localisation: every string a player can read in the data modules has a zh-CN entry,
// the content catalogs hold no stale keys, and no translation is empty or drops a placeholder.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/locales/index.js';
import { hasTranslation } from '../src/core/i18n.js';
import ZH_CN from '../src/locales/zh-CN/index.js';
import zhClasses from '../src/locales/zh-CN/classes.js';
import zhSkills from '../src/locales/zh-CN/skills.js';
import zhSkillsRanged from '../src/locales/zh-CN/skillsRanged.js';
import zhSkillsMelee from '../src/locales/zh-CN/skillsMelee.js';
import zhSkillsSupports from '../src/locales/zh-CN/skillsSupports.js';
import zhPassives from '../src/locales/zh-CN/passives.js';
import zhItems from '../src/locales/zh-CN/items.js';
import zhWorld from '../src/locales/zh-CN/world.js';
import { ASCENDANCIES, CLASSES } from '../src/data/classes.js';
import { CURRENCY } from '../src/data/currency.js';
import { ENEMIES, MONSTER_MODS } from '../src/data/enemies.js';
import { LEAGUES } from '../src/data/leagues.js';
import { PINNACLE, THREAD_MODS } from '../src/data/loom.js';
import { CLUSTERS, PASSIVES, TREE_LABELS } from '../src/data/passives.js';
import { RESERVATIONS, SKILLS, SLOT_LABEL, SUPPORTS } from '../src/data/skills/index.js';
import { SKINS } from '../src/data/skins.js';
import { LEAGUE_UNIQUES, UNIQUES } from '../src/data/uniques.js';
import { ACT_NAMES, CAMPAIGN, HUB, PINNACLES } from '../src/data/zones.js';
import { AFFIXES, AFFIX_TYPES, META_DEFS } from '../src/systems/affixes.js';
import { ALL_BASES, FAMILY_IDS, OFFHAND_KINDS, WEAPON_CLASSES } from '../src/data/items/bases.js';
import { EQUIP_SLOTS, ITEM_SLOTS, RARE_A, RARE_B, RARITIES } from '../src/systems/loot.js';

const LOCALE = 'zh-CN';
const PLACEHOLDER = /\{\w+\}/g;
const values = table => Object.values(table);
const fields = (list, ...keys) => list.flatMap(entry => keys.map(k => entry[k]));
const strings = list => [...new Set(list.filter(s => typeof s === 'string' && s.length > 0))];

// Generated item names are composed by systems/names.js from these context-keyed entries.
const ITEM_NAME_KEYS = ['item-name|magic', 'item-name|rare', ...[...RARE_A, ...RARE_B].map(word => `item-name|${word}`)];
// Weapon classes, offhand kinds and defence families are shown under their own contexts.
const ITEM_KIND_KEYS = [
  ...[...Object.keys(WEAPON_CLASSES), ...OFFHAND_KINDS].map(id => `class|${id}`),
  ...FAMILY_IDS.map(id => `family|${id}`),
];

const ALL_ZONES = [...CAMPAIGN, HUB, ...values(PINNACLES)];

/** Every displayable string in the data, grouped by the catalog that should translate it. */
const CONTENT = {
  classes: {
    catalog: zhClasses,
    strings: strings([
      ...fields(values(CLASSES), 'name', 'desc'),
      ...fields(values(ASCENDANCIES), 'name', 'desc'),
      ...values(ASCENDANCIES).flatMap(asc => fields(asc.nodes, 'name', 'desc')),
    ]),
  },
  skills: {
    catalog: { ...zhSkills, ...zhSkillsRanged, ...zhSkillsMelee, ...zhSkillsSupports }, // per-area skill catalogs merge here
    strings: strings([
      ...fields(values(SKILLS), 'name', 'desc'),
      ...values(SKILLS).flatMap(skill => skill.tags),
      ...fields(values(SUPPORTS), 'name', 'desc', 'trade'),
      ...fields(values(RESERVATIONS), 'name', 'desc'), // heralds, auras
      ...fields(values(SKINS), 'name', 'desc'),
      ...values(SLOT_LABEL).filter(label => label.length > 1), // single key letters stay as they are
    ]),
  },
  passives: {
    catalog: zhPassives,
    strings: strings([
      ...fields(values(PASSIVES), 'name', 'theme'), // kinds and mastery titles are panel text (ui.js)
      ...fields(values(CLUSTERS), 'name'),
      ...fields(TREE_LABELS, 'name'),
    ]),
  },
  items: {
    catalog: zhItems,
    strings: strings([
      ...fields([...UNIQUES, ...LEAGUE_UNIQUES], 'name', 'flavor', 'desc'),
      ...fields(values(CURRENCY), 'name', 'desc'),
      ...fields(ALL_BASES, 'name'),
      ...fields([...AFFIXES, ...META_DEFS], 'name'),
      ...ITEM_SLOTS, ...EQUIP_SLOTS, ...RARITIES, ...AFFIX_TYPES,
      ...ITEM_NAME_KEYS, ...ITEM_KIND_KEYS,
    ]),
  },
  world: {
    catalog: zhWorld,
    strings: strings([
      ...fields(ALL_ZONES, 'name', 'intro', 'guardianName'),
      ...values(ACT_NAMES),
      ...fields(values(ENEMIES), 'name', 'title'),
      ...fields(values(MONSTER_MODS), 'name', 'desc'),
      ...fields(values(THREAD_MODS), 'name', 'desc'),
      ...fields(values(PINNACLE), 'name', 'shard'),
      ...fields(values(LEAGUES), 'name', 'desc', 'prompt'),
    ]),
  },
};

const show = list => list.map(s => JSON.stringify(s)).join('\n  ');

for (const [area, { catalog, strings: wanted }] of Object.entries(CONTENT)) {
  test(`i18n content: every ${area} string has a zh-CN translation`, () => {
    assert.ok(wanted.length > 0, `no ${area} strings were collected`);
    const missing = wanted.filter(s => !hasTranslation(s, LOCALE));
    assert.equal(missing.length, 0, `${missing.length} ${area} string(s) lack a zh-CN entry:\n  ${show(missing)}`);
  });

  test(`i18n content: the ${area} catalog translates its own strings and has no stale keys`, () => {
    const unowned = wanted.filter(s => !Object.hasOwn(catalog, s));
    assert.equal(unowned.length, 0, `${area} string(s) translated only by another catalog:\n  ${show(unowned)}`);
    const stale = Object.keys(catalog).filter(key => !wanted.includes(key));
    assert.equal(stale.length, 0, `${area} catalog key(s) match no source string:\n  ${show(stale)}`);
  });
}

test('i18n content: content catalogs agree wherever they share a key', () => {
  const seen = new Map();
  const clashes = [];
  for (const [area, { catalog }] of Object.entries(CONTENT)) {
    for (const key of Object.keys(catalog)) {
      const prior = seen.get(key);
      if (prior && prior.value !== catalog[key]) clashes.push(`${key}: ${prior.area}=${prior.value} / ${area}=${catalog[key]}`);
      seen.set(key, { area, value: catalog[key] });
    }
  }
  assert.equal(clashes.length, 0, `the same source string is translated two ways:\n  ${show(clashes)}`);
});

test('i18n content: content catalogs are not overridden by a different translation elsewhere', () => {
  const overridden = Object.values(CONTENT).flatMap(({ catalog }) =>
    Object.keys(catalog).filter(key => ZH_CN[key] !== catalog[key]).map(key => `${key}: ${catalog[key]} → ${String(ZH_CN[key])}`));
  assert.equal(overridden.length, 0, `the merged zh-CN catalog replaces content translations:\n  ${show(overridden)}`);
});

test('i18n content: no zh-CN translation is empty', () => {
  const empty = Object.keys(ZH_CN).filter(key => typeof ZH_CN[key] !== 'function'
    && (typeof ZH_CN[key] !== 'string' || ZH_CN[key].trim() === ''));
  assert.equal(empty.length, 0, `empty or non-string zh-CN entries:\n  ${show(empty)}`);
});

test('i18n content: translations keep every {placeholder} of their source', () => {
  const broken = Object.keys(ZH_CN).filter(key => typeof ZH_CN[key] === 'string'
    && (key.match(PLACEHOLDER) || []).some(token => !ZH_CN[key].includes(token)));
  assert.equal(broken.length, 0, `zh-CN entries that drop a placeholder:\n  ${show(broken)}`);
});
