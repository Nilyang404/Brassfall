// Content checks: the passive tree, uniques, scoped affixes and supports all feed the one
// modifier engine, so they are validated together against it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/core/util.js';
import { CONDITIONS, COUNTERS, SKILL_TAGS, computeSheet, flattenSources } from '../src/systems/stats.js';
import { STAT_TEXT, describeSources, isDrawback, sourceLines } from '../src/data/text.js';
import { MASTERIES, PASSIVES } from '../src/data/passives.js';
import { pathTo } from '../src/systems/passives.js';
import { SKILLS, SKILL_IDS, SUPPORTS, supportFits } from '../src/data/skills.js';
import { AFFIXES, affixDef, affixPool, affixSource, rollAffix, tierDef } from '../src/systems/affixes.js';
import { CRAFT_IDS, applyCurrency } from '../src/systems/crafting.js';
import { ITEM_SLOTS, LEAGUE_UNIQUES, UNIQUES, itemMods, rollItem, sanitizeItem, uniqueDef, uniqueItem, validItem } from '../src/systems/loot.js';
import { baseByName } from '../src/data/items/bases.js';
import { recompute, sheetSources } from '../src/game/state.js';
import { bootGame, fightFor, releaseInput } from './helpers/sim.js';

const modsOf = src => (src.mods && typeof src.mods === 'object' ? src.mods : src);
const tagsOf = src => (src.tag ? [].concat(src.tag) : []);

/** A context in which a single (flattened) source applies as strongly as it can. */
const ctxFor = src => ({
  tags: src.tag ? tagsOf(src) : SKILL_TAGS,
  conds: src.cond ? { [src.cond]: !src.not } : {},
  counts: src.per ? { [src.per]: src.max || 3 } : {},
});

const notSame = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

const CONTENT = [
  ...Object.values(PASSIVES).map(n => [`passive ${n.id} ${n.name}`, n.mods]),
  ...Object.values(MASTERIES).map(m => [`mastery ${m.id}`, m.mods]),
  ...[...UNIQUES, ...LEAGUE_UNIQUES].map(u => [`unique ${u.id}`, u.mods]),
  ...Object.keys(SUPPORTS).map(id => [`support ${id}`, SUPPORTS[id].mods]),
  // local affixes change the item itself (systems/itemStats.js) and seals are rules, so neither reaches the sheet
  ...AFFIXES.filter(a => !a.local && !a.meta).map(a => [`affix ${a.key}`, affixSource({ key: a.key, val: a.tiers[0].lo })]),
];

test('every modifier in the game uses known stats, tags, conditions and counters', () => {
  for (const [label, def] of CONTENT) {
    for (const src of flattenSources([def])) {
      for (const k of Object.keys(modsOf(src))) {
        assert.equal(typeof STAT_TEXT[k], 'function', `${label}: no text for ${k}`);
        assert.equal(typeof modsOf(src)[k], 'number', `${label}: ${k} is not a number`);
      }
      for (const t of tagsOf(src)) assert.ok(SKILL_TAGS.includes(t), `${label}: unknown tag ${t}`);
      if (src.cond) assert.ok(Object.hasOwn(CONDITIONS, src.cond), `${label}: unknown condition ${src.cond}`);
      if (src.per) assert.ok(Object.hasOwn(COUNTERS, src.per), `${label}: unknown counter ${src.per}`);
      if (src.not) assert.ok(src.cond, `${label}: "not" without a condition`);
      if (src.max !== undefined) assert.ok(src.per && src.max > 0, `${label}: "max" without a counter`);
    }
    const lines = describeSources(def);
    for (const line of lines) assert.ok(typeof line === 'string' && line.length > 3 && !/undefined|NaN|: \d/.test(line), `${label}: "${line}"`);
    assert.equal(sourceLines(def).length, lines.length, label);
  }
});

test('every modifier source changes the stat sheet in the context it is written for', () => {
  const flatBase = { armour: 100, evasion: 100, aegis: 100, block: 10 }; // gives percentage stats something to scale
  const base = computeSheet([flatBase], 20);
  for (const [label, def] of CONTENT) {
    if (label.startsWith('passive start')) continue;
    for (const src of flattenSources([def])) {
      const ctx = ctxFor(src);
      assert.notDeepEqual(computeSheet([flatBase, src], 20, ctx), computeSheet([flatBase], 20, ctx), `${label}: ${JSON.stringify(src)} does nothing`);
      // each stat on its own is read by the sheet too
      for (const k of Object.keys(modsOf(src))) {
        const one = [flatBase, { [k]: modsOf(src)[k] }];
        const read = [{}, { kind: 'attack' }, { kind: 'spell' }].some(c => notSame(computeSheet(one, 20, c), computeSheet([flatBase], 20, c)));
        assert.ok(read, `${label}: stat ${k} is not read by computeSheet`);
      }
    }
  }
});

// The passive tree itself is tested in tests/tree.test.js.

// ---------- uniques ----------

test('every unique rolls in its slot, validates, survives sanitizeItem and describes itself', () => {
  assert.ok(UNIQUES.length >= 40, `uniques: ${UNIQUES.length}`);
  assert.equal(new Set([...UNIQUES, ...LEAGUE_UNIQUES].map(u => u.id)).size, UNIQUES.length + LEAGUE_UNIQUES.length);
  assert.equal(new Set([...UNIQUES, ...LEAGUE_UNIQUES].map(u => u.name)).size, UNIQUES.length + LEAGUE_UNIQUES.length);
  for (const id of ['orphicHeart', 'cinderplate', 'ferrymansDue', 'helmOfArgus', 'moiraiSeal', 'tenthMuse']) {
    assert.ok(UNIQUES.some(u => u.id === id), `unique ${id} exists`);
  }
  for (const slot of ITEM_SLOTS) assert.ok(UNIQUES.filter(u => u.slot === slot).length >= 2, `${slot} has uniques`);

  const rolled = new Set();
  const rng = mulberry32(11);
  for (let i = 0; i < 8000 && rolled.size < UNIQUES.length; i++) rolled.add(rollItem(40, { rarity: 'unique', rng }).unique);
  assert.equal(rolled.size, UNIQUES.length, 'every unique can drop');

  for (const def of UNIQUES) {
    const forced = uniqueItem(def, 40, mulberry32(1));
    assert.ok(forced && validItem(forced), def.id);
    assert.equal(uniqueDef(forced), def);
    assert.ok(def.flavor.length > 0 && def.name.length > 0);
    const clean = sanitizeItem(JSON.parse(JSON.stringify(forced)));
    assert.deepEqual(clean, forced, `${def.id} round-trips through a save`);
    assert.equal(sanitizeItem({ ...forced, slot: def.slot === 'ring' ? 'helm' : 'ring' }), null, 'wrong slot is rejected');
    const mods = itemMods(forced);
    assert.equal(mods.length, 3);
    assert.equal(mods[2], def.mods);
    assert.ok(describeSources(def.mods).length >= 2, `${def.id} has at least two lines`);
    assert.equal(applyCurrency(forced, 'knucklebone').ok, false, 'uniques cannot be crafted');
  }
});

test('build-defining uniques do what they say in the right context', () => {
  const sheet = (id, ctx = {}) => computeSheet([UNIQUES.find(u => u.id === id).mods], 10, ctx);
  const plain = computeSheet([], 10);
  // counters
  assert.ok(sheet('helmOfArgus', { counts: { totems: 4 } }).inc.phys > sheet('helmOfArgus').inc.phys);
  assert.equal(sheet('helmOfArgus').flags.flagTotemsTaunt, true);
  assert.equal(sheet('trappersMitts').maxMines, plain.maxMines + 3);
  assert.equal(sheet('moiraiSeal', { counts: { heralds: 3 } }).inc.phys, 42);
  assert.ok(sheet('moiraiSeal').reserveMult < 1);
  assert.ok(sheet('atalantasStride', { counts: { recentKills: 4 } }).moveSpeed > sheet('atalantasStride').moveSpeed);
  assert.ok(sheet('libationCuirass', { counts: { missingLife: 6 } }).damageMore > 1.29);
  assert.equal(sheet('libationCuirass').bloodCost, true);
  // conditions
  assert.ok(sheet('frayedThread', { conds: { lowLife: true } }).damageMore > 1.3);
  assert.equal(sheet('frayedThread').damageMore, 1);
  assert.ok(sheet('unscarredPanoply', { conds: { fullLife: true } }).damageMore > 1.25);
  assert.ok(sheet('sphinxRepose', { conds: { still: true } }).damageMore > 1 && sheet('sphinxRepose', { conds: { moving: true } }).damageMore < 1);
  assert.ok(sheet('phaethonsTreads', { conds: { moving: true } }).evasion === 100 && sheet('phaethonsTreads', { conds: { still: true } }).damageMore < 1);
  assert.ok(sheet('sisyphusGrip', { conds: { channeling: true } }).takenMore < 1);
  // tags
  assert.ok(sheet('ajaxsArgument', { tags: ['melee'] }).damageMore > 1.25 && sheet('ajaxsArgument', { tags: ['fire'] }).damageMore === 1);
  assert.ok(sheet('sisyphusGrip', { tags: ['channel'] }).speed > 1.2);
  assert.equal(sheet('adamantineClasp', { tags: ['chain'] }).chain, 2);
  assert.equal(sheet('adamantineClasp', { tags: ['projectile'] }).chain, 0);
  assert.ok(sheet('klepsydraLocket', { tags: ['duration'] }).duration > 1.3);
  assert.ok(sheet('atalantasStride', { tags: ['movement'] }).cdr > 1.3);
  // behaviour and target-conditional stats
  assert.equal(sheet('keresTalons').cull, 15);
  assert.ok(sheet('keresTalons').vs.lowLife > 1.25);
  assert.equal(sheet('ferrymansDue').corpseExplode, 35);
  assert.equal(sheet('fennelStalk').igniteSpread, true);
  assert.ok(sheet('fennelStalk').vs.burning > 1.2 && sheet('thunderersBand').vs.shocked > 1.15);
  assert.ok(sheet('godbreakerCharm').vs.elite > 1.25 && sheet('godbreakerCharm').vs.fullLife > 1.25);
  assert.equal(sheet('tenthMuse').skillLevel, 2);
  assert.equal(sheet('nephelesMantle', { conds: { moving: true } }).evasion, 500);
});

// ---------- affixes ----------

test('scoped affixes roll, resolve to a scoped source and describe their scope', () => {
  const scoped = AFFIXES.filter(a => a.tag);
  assert.ok(scoped.length >= 6, `scoped affix families: ${scoped.length}`);
  assert.ok(AFFIXES.length >= 90, `affix families: ${AFFIXES.length}`);
  assert.equal(new Set(AFFIXES.map(a => a.key)).size, AFFIXES.length);
  assert.equal(new Set(AFFIXES.map(a => a.name)).size, AFFIXES.length);
  const rng = mulberry32(3);
  for (const def of scoped) {
    assert.notEqual(def.stat, def.key, `${def.key} has its own key`);
    assert.ok(SKILL_TAGS.includes(def.tag));
    const a = rollAffix(def, 30, rng);
    assert.deepEqual(Object.keys(a).sort(), ['key', 'tier', 'type', 'val'], 'stored shape is unchanged');
    const src = affixSource(a);
    assert.deepEqual(src, { mods: { [def.stat]: a.val }, tag: def.tag });
    const line = describeSources(src);
    assert.equal(line.length, 1);
    assert.match(line[0], new RegExp(`^${a.val}% increased .* with \\w+ skills$`), line[0]);
    // only skills with the tag benefit
    const on = computeSheet([src], 5, { tags: [def.tag] }), off = computeSheet([src], 5, { tags: ['buff'] });
    assert.notDeepEqual(on, computeSheet([], 5, { tags: [def.tag] }));
    assert.deepEqual(off, computeSheet([], 5, { tags: ['buff'] }));
    assert.deepEqual(computeSheet([src], 5), computeSheet([], 5), 'the character sheet ignores tag-scoped affixes');
  }
  for (const def of AFFIXES.filter(a => !a.tag)) {
    const want = def.local ? {} : Object.fromEntries(def.grants.map(k => [k, 7]));
    assert.deepEqual(affixSource({ key: def.key, val: 7 }), want, def.key);
  }
  assert.deepEqual(affixSource({ key: 'mystery', val: 3 }), { mystery: 3 });
  assert.match(describeSources(affixSource({ key: 'incProjDamage', val: 20 }))[0], /20% increased Damage with Projectile skills/);
  assert.match(describeSources(affixSource({ key: 'incMoveCdr', val: 20 }))[0], /20% increased Cooldown Recovery with Movement skills/);
});

test('every new affix family can appear on a rolled item, feed itemMods and survive a save', () => {
  const wanted = new Set(AFFIXES.map(a => a.key));
  const rng = mulberry32(17);
  for (let i = 0; i < 20000 && wanted.size; i++) {
    const it = rollItem(40, { rarity: 'rare', slot: ITEM_SLOTS[i % ITEM_SLOTS.length], rng });
    for (const a of it.affixes) {
      if (!wanted.delete(a.key)) continue;
      const def = affixDef(a.key);
      const mods = itemMods(it);
      assert.equal(mods.length, 2 + it.affixes.length);
      assert.deepEqual(mods[2 + it.affixes.indexOf(a)], affixSource(a));
      assert.deepEqual(sanitizeItem(JSON.parse(JSON.stringify(it))), it, `${a.key} round-trips`);
      const wild = sanitizeItem({ ...it, affixes: it.affixes.map(x => (x === a ? { key: a.key, val: 1e9, tier: 1 } : x)) });
      assert.equal(wild.affixes.find(x => x.key === a.key).val, tierDef(def, 1).hi, 'values are clamped to the tier');
      if (def.tag) assert.ok(computeSheet(mods, 30, { tags: [def.tag] }).inc.phys > 0 || def.stat !== 'incDamage');
    }
  }
  assert.deepEqual([...wanted], [], 'every affix family rolled at least once');
});

test('every craft works on items carrying scoped affixes and never corrupts them', () => {
  const rng = mulberry32(23);
  const proj = affixDef('incProjDamage');
  assert.ok(affixPool('weapon', 30, 'prefix').includes(proj));
  assert.ok(!affixPool(baseByName('Bronze Mace'), 30, 'prefix').includes(proj), 'a mace never rolls projectile damage');
  let crafted = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const base = rollItem(30, { rarity: 'rare', base: 'Cretan Bow', rng: mulberry32(seed) });
    const affixes = [rollAffix(proj, 30, rng), ...base.affixes.filter(a => a.key !== proj.key && a.type === 'suffix')];
    const item = Object.freeze({ ...base, affixes });
    assert.ok(validItem(item));
    for (const id of CRAFT_IDS) {
      const res = applyCurrency(item, id, rng);
      if (!res.ok) { assert.equal(res.item, item); continue; }
      crafted++;
      assert.ok(validItem(res.item), `${id} leaves a valid item`);
      assert.deepEqual(sanitizeItem(res.item), res.item, `${id} output is clean`);
      for (const a of res.item.affixes) {
        const t = tierDef(affixDef(a.key), a.tier);
        assert.ok(a.val >= t.lo && a.val <= t.hi, `${id}: ${a.key} inside its tier`);
        if (!affixDef(a.key).local && !affixDef(a.key).meta) assert.ok(describeSources(affixSource(a)).length >= 1);
      }
    }
  }
  assert.ok(crafted > 200, `crafts applied: ${crafted}`);
  // normal → magic → rare with only scoped affixes available still names and validates the item
  const castalia = applyCurrency(rollItem(30, { rarity: 'normal', slot: 'ring', rng }), 'castalia', rng);
  assert.ok(castalia.ok && validItem(castalia.item));
});

// ---------- supports ----------

test('supports are tag-gated: each fits at least two skills and every skill has six or more', () => {
  const ids = Object.keys(SUPPORTS);
  assert.ok(ids.length >= 22, `supports: ${ids.length}`);
  assert.equal(new Set(ids.map(id => SUPPORTS[id].name)).size, ids.length);
  for (const id of ids) {
    const s = SUPPORTS[id];
    assert.ok(s.tags === null || (Array.isArray(s.tags) && s.tags.every(t => SKILL_TAGS.includes(t))), `${id} tags`);
    const fits = SKILL_IDS.filter(k => supportFits(id, k));
    assert.ok(fits.length >= 2, `${id} fits ${fits.join(', ') || 'nothing'}`);
    for (const k of SKILL_IDS) {
      const byKind = !s.kinds || s.kinds.includes(SKILLS[k].kind);
      const byForm = !(s.form && SKILLS[k].form); // a native trap or totem already has its form
      const byTags = byKind && byForm && (!s.tags || s.tags.some(t => SKILLS[k].tags.includes(t))) && !(s.notTags || []).some(t => SKILLS[k].tags.includes(t));
      assert.equal(supportFits(id, k), byTags, `${id} on ${k}`);
    }
    // a fitting skill is actually changed by the support in some context
    const k = fits[0];
    const srcs = flattenSources([s.mods]);
    if (s.form || s.trigger || s.grants) continue; // changes behaviour, not only numbers: tests/skills*.test.js
    assert.ok(srcs.some(src => {
      const ctx = { ...ctxFor(src), tags: SKILLS[k].tags };
      return JSON.stringify(computeSheet([src], 10, ctx)) !== JSON.stringify(computeSheet([], 10, ctx));
    }), `${id} changes ${k}`);
  }
  for (const k of SKILL_IDS) {
    const n = ids.filter(id => supportFits(id, k)).length;
    assert.ok(n >= 6, `${k} has ${n} supports`);
  }
  assert.equal(supportFits('heavySwing', 'shieldBash'), true);
  assert.equal(supportFits('heavySwing', 'splitShot'), false);
  assert.equal(supportFits('pressureFeed', 'dissonance'), true);
  assert.equal(supportFits('pressureFeed', 'prophecy'), false);
  assert.equal(supportFits('overstock', 'snare'), true);
  assert.equal(supportFits('slowBurn', 'warPaean'), true);
  assert.equal(supportFits('chargeCoupling', 'leap'), true);
  // the two supports added with the new damage types
  assert.deepEqual(SUPPORTS.frostbite.tags, ['cold']);
  assert.ok(computeSheet([SUPPORTS.frostbite.mods], 1).vs.chilled > 1, 'Frostbite: more cold damage against chilled enemies');
  assert.equal(SUPPORTS.lethe.tags, null);
  assert.ok(computeSheet([SUPPORTS.lethe.mods], 1).physAsStyx > 0);
});

test('conditional supports scale the socketed skill only', () => {
  const g = bootGame(1);
  const p = g.player;
  p.level = 20;
  const socketed = { splitShot: ['rollingThunder', 'finisher'], phalanx: ['overstock'], shieldBash: ['tightTolerance', 'heavySwing'] };
  p.supports = { ...p.supports, ...socketed };
  p.conds = {}; p.counts = { recentKills: 6, sentries: 3 };
  recompute(p);
  const ctx = id => ({ conds: p.conds, counts: p.counts, tags: SKILLS[id].tags });
  const bare = id => computeSheet(sheetSources(p), p.level, ctx(id));
  for (const id of Object.keys(socketed)) {
    const want = computeSheet([...sheetSources(p), ...socketed[id].map(s => SUPPORTS[s].mods)], p.level, ctx(id));
    assert.deepEqual(p.skillSheets[id], want, `${id} carries exactly its own supports`);
    assert.ok(p.skillSheets[id].damageMore > bare(id).damageMore, `${id} is stronger for them`);
  }
  assert.ok(p.skillSheets.splitShot.cull > 0, 'Finisher culls');
  assert.ok(p.skillSheets.shieldBash.area < bare('shieldBash').area && p.skillSheets.shieldBash.knockback > bare('shieldBash').knockback);
  // counters feed the supports: fewer recent kills or sentries, less damage
  const hot = { splitShot: p.skillSheets.splitShot.damageMore, phalanx: p.skillSheets.phalanx.damageMore };
  p.counts = {};
  recompute(p);
  assert.ok(p.skillSheets.splitShot.damageMore < hot.splitShot && p.skillSheets.phalanx.damageMore < hot.phalanx);
  // skills without supports are untouched
  for (const id of ['prophecy', 'piercingArrow']) {
    assert.deepEqual(p.skillSheets[id], bare(id), id);
    assert.equal(p.skillSheets[id].cull, 0);
  }
  assert.deepEqual(p.sheet, computeSheet(sheetSources(p), p.level, { conds: p.conds, counts: p.counts }), 'the character sheet has no supports');
});

// ---------- headless play ----------

test('a build made of the new uniques, passives and supports fights without errors', () => {
  const g = bootGame(2);
  const p = g.player;
  const wear = { weapon: 'ferrymansDue', helm: 'helmOfArgus', body: 'libationCuirass', gloves: 'keresTalons', boots: 'atalantasStride', ring1: 'moiraiSeal', ring2: 'frayedThread', amulet: 'tenthMuse' };
  const rng = mulberry32(31);
  const equip = { ...p.equip };
  for (const slot of Object.keys(wear)) {
    const def = UNIQUES.find(u => u.id === wear[slot]);
    equip[slot] = uniqueItem(def, 10, rng);
    assert.ok(validItem(equip[slot]), wear[slot]);
  }
  p.equip = equip;
  p.level = 30;
  p.passives = ['heracles.2', 'ks.skinOfBronze', 'ks.marsyas'].reduce((acc, id) => [...acc, ...pathTo(id, acc, p.classId)], []);
  for (const id of p.passives) assert.ok(PASSIVES[id], id);
  p.slots = { lmb: 'shieldBash', rmb: 'censer', q: 'snare', e: 'phalanx', r: 'warPaean' };
  p.supports = {
    ...p.supports,
    shieldBash: ['heavySwing', 'tightTolerance', 'ramrod', 'finisher'], censer: ['pressureFeed', 'rollingThunder', 'desperation', 'stoke'],
    snare: ['hairTrigger', 'flashCycle', 'wardensBane', 'discharge'], phalanx: ['overstock', 'mastersTouch'], warPaean: ['slowBurn'],
    leap: ['chargeCoupling'],
  };
  for (const id of Object.keys(p.slots)) for (const s of p.supports[p.slots[id]]) assert.ok(supportFits(s, p.slots[id]), `${s} fits ${p.slots[id]}`);
  p.heralds = { bronze: false, storm: true, cinder: true };
  recompute(p);
  p.life = p.sheet.maxLife; p.mana = p.manaCap;
  assert.equal(p.sheet.bloodCost, true);
  assert.equal(p.skillSheets.phalanx.skillLevel, p.sheet.skillLevel + SUPPORTS.mastersTouch.mods.skillLevel);
  assert.ok(p.sheet.skillLevel > 0, 'the amulet raises skill levels on its own');
  const { kills } = fightFor(g, 30);
  assert.ok(kills > 5, `kills: ${kills}`);
  assert.ok(Number.isFinite(p.life) && Number.isFinite(p.mana) && Number.isFinite(p.x) && Number.isFinite(p.y));
  for (const id of SKILL_IDS) {
    const s = p.skillSheets[id];
    for (const v of [s.damageMore, s.speed, s.area, s.duration, s.knockback, s.cdr, s.costMult, s.critChance]) assert.ok(Number.isFinite(v) && v >= 0, id);
  }
  releaseInput();
});
