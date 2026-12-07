// Classes and ascendancies: data integrity, allocation rules, point granting, persistence,
// a headless fight per class, and a fake-DOM smoke test of the two views.
import test from 'node:test';
import assert from 'node:assert/strict';
import { input } from '../src/core/input.js';
import { ASCENDANCIES, CLASSES, CLASS_IDS, DEFAULT_CLASS, classSources } from '../src/data/classes.js';
import { HERALDS, SKILLS, SKILL_IDS, SLOT_KEYS } from '../src/data/skills.js';
import { STAT_TEXT, describeSources } from '../src/data/text.js';
import { CAMPAIGN } from '../src/data/zones.js';
import { CONDITIONS, COUNTERS, SKILL_TAGS, computeSheet, flattenSources } from '../src/systems/stats.js';
import {
  ASC_DEPTHS, MAX_ASC_POINTS, allocBlocker, allocateAsc, ascPointsLeft, ascSpent, awardAscendancy, canRefundAsc,
  chooseAscendancy, grantAscendancyPoint, nextAscDepth, refundAsc, sanitizeAscension,
} from '../src/systems/ascend.js';
import { createGame, enterZone, startDepth } from '../src/game/game.js';
import { killEnemy } from '../src/game/combat.js';
import { newPlayer, parseSave, recompute, serializeGame, sheetSources } from '../src/game/state.js';
import { fightFor } from './helpers/sim.js';

const ASC_IDS = Object.keys(ASCENDANCIES);
const withPoints = (classId, n = MAX_ASC_POINTS) => {
  const p = newPlayer(classId);
  for (const d of ASC_DEPTHS.slice(0, n)) grantAscendancyPoint(p, d);
  return p;
};
const spineOf = asc => asc.nodes.filter(n => n.kind !== 'capstone');
const capsOf = asc => asc.nodes.filter(n => n.kind === 'capstone');
const nodeIds = ascId => ASCENDANCIES[ascId].nodes.map(n => n.id);

// Fixtures are looked up from the data so re-theming or re-tuning a class does not break the rules tests.
const [OWN_A, OWN_B] = CLASSES[DEFAULT_CLASS].ascendancies;                    // two paths of the default class
const OTHER_CLASS = CLASS_IDS.find(id => id !== DEFAULT_CLASS);
const OTHER_ASC = CLASSES[OTHER_CLASS].ascendancies[0];                        // a path of another class
const [D0, D1, D2] = ASC_DEPTHS;

function assertSourceValid(source, where) {
  const flat = flattenSources([source]);
  assert.ok(flat.length > 0, `${where}: has no modifiers`);
  for (const src of flat) {
    const scoped = !!src.mods;
    const mods = scoped ? src.mods : src;
    assert.ok(Object.keys(mods).length > 0, `${where}: empty mod bundle`);
    for (const k of Object.keys(mods)) {
      assert.ok(Object.hasOwn(STAT_TEXT, k), `${where}: unknown stat "${k}"`);
      assert.ok(Number.isFinite(mods[k]) && mods[k] !== 0, `${where}: bad value for ${k}`);
    }
    if (!scoped) continue;
    for (const k of Object.keys(src)) assert.ok(['mods', 'tag', 'cond', 'not', 'per', 'max'].includes(k), `${where}: unknown scope key ${k}`);
    for (const t of [].concat(src.tag || [])) assert.ok(SKILL_TAGS.includes(t), `${where}: unknown tag ${t}`);
    if (src.cond) assert.ok(Object.hasOwn(CONDITIONS, src.cond), `${where}: unknown condition ${src.cond}`);
    if (src.per) {
      assert.ok(Object.hasOwn(COUNTERS, src.per), `${where}: unknown counter ${src.per}`);
      assert.ok(Number.isInteger(src.max) && src.max > 0, `${where}: counters need a cap`);
    }
  }
  for (const line of describeSources(source)) assert.ok(!/^\w+: /.test(line), `${where}: untranslated line "${line}"`);
}

// ---------- data ----------

test('six classes, each well-formed with a valid loadout and three ascendancies', () => {
  assert.deepEqual(CLASS_IDS, ['hoplite', 'hunter', 'mystes', 'agonist', 'rhapsode', 'hierophant']);
  assert.equal(DEFAULT_CLASS, 'hoplite');
  assert.ok(Object.hasOwn(CLASSES, DEFAULT_CLASS));
  const starters = new Set();
  for (const id of CLASS_IDS) {
    const c = CLASSES[id];
    assert.equal(c.id, id);
    assert.ok(c.name && c.desc.length > 20 && /^#[0-9a-f]{6}$/i.test(c.color), id);
    assertSourceValid(c.mods, `class ${id}`);
    assert.deepEqual(Object.keys(c.slots), SLOT_KEYS);
    const used = SLOT_KEYS.map(k => c.slots[k]).filter(s => s !== null);
    assert.ok(used.length >= 3, `${id}: needs a real loadout`);
    assert.equal(new Set(used).size, used.length, `${id}: duplicate skill`);
    for (const s of used) { assert.ok(Object.hasOwn(SKILLS, s), `${id}: unknown skill ${s}`); starters.add(s); }
    assert.ok(c.slots.lmb, `${id}: needs a primary attack`);
    assert.ok(Object.keys(SKILLS[c.slots.lmb].base).length > 0, `${id}: the primary attack deals damage`);
    assert.ok(c.heralds.length >= 1 && c.heralds.every(h => Object.hasOwn(HERALDS, h)));
    assert.equal(c.ascendancies.length, 3);
    assert.equal(new Set(c.ascendancies).size, 3);
    for (const a of c.ascendancies) assert.equal(ASCENDANCIES[a].class, id);
  }
  assert.equal(new Set(CLASS_IDS.map(id => CLASSES[id].name)).size, CLASS_IDS.length);
  // any class may learn any skill; a class only chooses what it starts with
  for (const s of starters) assert.ok(SKILL_IDS.includes(s), s);
  for (const id of CLASS_IDS) assert.deepEqual(newPlayer(id).known, SLOT_KEYS.map(k => CLASSES[id].slots[k]).filter(Boolean), `${id} knows its starters`);
});

test('eighteen ascendancies of six nodes: a four-node spine and two capstones', () => {
  assert.equal(ASC_IDS.length, 18);
  const ids = new Set(), names = new Set();
  for (const id of ASC_IDS) {
    const a = ASCENDANCIES[id];
    assert.equal(a.id, id);
    assert.ok(a.name && a.desc && /^#[0-9a-f]{6}$/i.test(a.color));
    assert.ok(CLASSES[a.class].ascendancies.includes(id));
    assert.equal(a.nodes.length, 6);
    assert.deepEqual(a.nodes.map(n => n.kind), ['minor', 'notable', 'minor', 'notable', 'capstone', 'capstone']);
    for (const n of a.nodes) {
      assert.ok(!ids.has(n.id) && !names.has(n.name), `duplicate node ${n.id}/${n.name}`);
      ids.add(n.id); names.add(n.name);
      assertSourceValid(n.mods, `node ${n.id}`);
      assert.equal(n.cost, n.kind === 'capstone' ? 2 : 1);
      for (const r of n.requires) assert.ok(a.nodes.some(o => o.id === r && o !== n), `${n.id}: bad requirement ${r}`);
    }
    assert.deepEqual(a.nodes[0].requires, []);
    for (const cap of capsOf(a)) assert.deepEqual(cap.requires, [a.nodes[3].id]);
    // the full budget buys exactly the spine plus one capstone
    assert.equal(spineOf(a).reduce((s, n) => s + n.cost, 0) + capsOf(a)[0].cost, MAX_ASC_POINTS);
  }
  assert.equal(new Set(ASC_IDS.map(id => ASCENDANCIES[id].name)).size, ASC_IDS.length);
});

test('newPlayer applies the class loadout and falls back to the default class', () => {
  for (const id of CLASS_IDS) {
    const p = newPlayer(id);
    assert.equal(p.classId, id);
    assert.deepEqual(p.slots, CLASSES[id].slots);
    assert.notEqual(p.slots, CLASSES[id].slots, 'loadout is copied, not shared');
    for (const h of Object.keys(HERALDS)) assert.equal(p.heralds[h], CLASSES[id].heralds.includes(h));
    assert.deepEqual([p.ascendancy, p.ascNodes, p.ascPoints, p.ascDepths], [null, [], 0, []]);
  }
  assert.equal(newPlayer().classId, DEFAULT_CLASS);
  assert.equal(newPlayer('__proto__').classId, DEFAULT_CLASS);
  assert.equal(newPlayer(42).classId, DEFAULT_CLASS);
  assert.equal(newPlayer('gearwright').classId, DEFAULT_CLASS, 'class ids from before the retelling are unknown');
});

// ---------- sources ----------

test('classSources feeds class innates and allocated nodes into the sheet', () => {
  assert.deepEqual(classSources({ classId: 'nope' }), []);
  assert.deepEqual(classSources(null), []);
  const base = computeSheet([], 1);
  for (const id of CLASS_IDS) {
    const p = newPlayer(id), cls = CLASSES[id];
    p.equip = { ...p.equip, weapon: null }; // the starting weapon's base is random
    recompute(p);
    assert.deepEqual(classSources(p), [cls.mods]);
    const heralds = cls.heralds.map(h => HERALDS[h].mods);
    assert.deepEqual(p.sheet, computeSheet([heralds, cls.mods], 1), `${id}: the sheet is the innate plus its heralds`);
    assert.notDeepEqual(computeSheet([cls.mods], 1, { tags: SKILL_TAGS }), computeSheet([], 1, { tags: SKILL_TAGS }), `${id}: the innate does something`);
    // tag-scoped innates reach matching skills only
    for (const src of flattenSources([cls.mods]).filter(s => s.tag && !s.cond && !s.per)) {
      const tags = [].concat(src.tag);
      const hit = SKILL_IDS.find(k => tags.some(t => SKILLS[k].tags.includes(t)));
      const miss = SKILL_IDS.find(k => !tags.some(t => SKILLS[k].tags.includes(t)));
      assert.ok(hit && miss, `${id}: a "${tags}" innate needs skills with and without the tag`);
      const only = k => computeSheet([src], 1, { tags: SKILLS[k].tags });
      assert.notDeepEqual(only(hit), computeSheet([], 1, { tags: SKILLS[hit].tags }), `${id}: ${hit} gains the innate`);
      assert.deepEqual(only(miss), computeSheet([], 1, { tags: SKILLS[miss].tags }), `${id}: ${miss} does not`);
      assert.deepEqual(p.skillSheets[hit], computeSheet([heralds, cls.mods], 1, { tags: SKILLS[hit].tags, conds: {}, counts: {} }));
    }
  }
  const hop = newPlayer('hoplite');
  assert.ok(hop.sheet.maxLife > base.maxLife && hop.sheet.armour > base.armour, 'the Hoplite is sturdy');
  assert.ok(newPlayer('hunter').sheet.dodge > base.dodge, 'the Huntress is evasive');

  const p = withPoints(DEFAULT_CLASS);
  const before = classSources(p).length;
  const first = ASCENDANCIES[OWN_A].nodes[0];
  chooseAscendancy(p, OWN_A);
  allocateAsc(p, first.id);
  assert.equal(classSources(p).length, before + 1);
  assert.equal(classSources(p)[before], first.mods);
  recompute(p);
  assert.deepEqual(p.sheet, computeSheet(sheetSources(p), p.level, { conds: p.conds, counts: p.counts }));
  assert.notDeepEqual(p.sheet, newPlayer(DEFAULT_CLASS).sheet, 'the node reaches the sheet');
  // nodes of an ascendancy from another class never apply
  const stray = { classId: DEFAULT_CLASS, ascendancy: OTHER_ASC, ascNodes: [`${OTHER_ASC}1`] };
  assert.equal(classSources(stray).length, 1);
});

test('conditional and counted ascendancy nodes respond to context', () => {
  let conds = 0, counters = 0;
  for (const ascId of ASC_IDS) {
    const asc = ASCENDANCIES[ascId];
    for (const cap of capsOf(asc)) {
      const build = [...spineOf(asc), cap];
      const p = withPoints(asc.class);
      chooseAscendancy(p, ascId);
      for (const n of build) assert.ok(allocateAsc(p, n.id), n.id);
      const sheets = (c, n) => { p.conds = c; p.counts = n; recompute(p); return { sheet: p.sheet, skills: p.skillSheets }; };
      const idle = sheets({}, {});
      for (const src of flattenSources(build.map(n => n.mods))) {
        const where = `${cap.id}: ${JSON.stringify(src)}`;
        if (src.cond) {
          assert.notDeepEqual(sheets({ [src.cond]: !src.not }, {}), idle, `${where} reacts to its condition`);
          conds++;
        }
        if (src.per) {
          assert.notDeepEqual(sheets({}, { [src.per]: src.max }), idle, `${where} scales with its counter`);
          assert.deepEqual(sheets({}, { [src.per]: 1e6 }), sheets({}, { [src.per]: 1e3 }), `${where} is capped`);
          counters++;
        }
      }
    }
  }
  assert.ok(conds >= 10 && counters >= 6, `conditional ${conds}, counted ${counters}`);
});

// ---------- allocation rules ----------

test('choosing an ascendancy needs a point and must match the class', () => {
  const p = newPlayer(DEFAULT_CLASS);
  assert.equal(chooseAscendancy(p, OWN_A), false, 'no points yet');
  grantAscendancyPoint(p, D0);
  assert.equal(chooseAscendancy(p, OTHER_ASC), false, 'another class');
  assert.equal(chooseAscendancy(p, 'toString'), false);
  assert.equal(chooseAscendancy(p, undefined), false);
  assert.equal(chooseAscendancy(p, 'hivewarden'), false, 'ascendancies from before the retelling are gone');
  assert.equal(p.ascendancy, null);
  assert.equal(chooseAscendancy(p, OWN_A), true);
  assert.equal(p.ascendancy, OWN_A);
});

test('nodes follow requires, the point budget and capstone exclusivity', () => {
  const p = withPoints(DEFAULT_CLASS, 2);
  chooseAscendancy(p, OWN_A);
  const [n1, n2, n3, n4, capA, capB] = nodeIds(OWN_A);
  assert.equal(allocateAsc(p, n2), false, 'requires the first node');
  assert.equal(allocateAsc(p, `${OWN_B}1`), false, 'other ascendancy');
  assert.equal(allocateAsc(p, 'nope'), false);
  const first = p.ascNodes;
  assert.ok(allocateAsc(p, n1));
  assert.notEqual(p.ascNodes, first, 'allocation replaces the array');
  assert.deepEqual(first, []);
  assert.equal(allocateAsc(p, n1), false, 'no double allocation');
  assert.ok(allocateAsc(p, n2));
  assert.equal(ascPointsLeft(p), 0);
  assert.equal(allocateAsc(p, n3), false, 'out of points');
  assert.match(allocBlocker(p, n3), /point/);

  for (const d of ASC_DEPTHS.slice(2, 5)) grantAscendancyPoint(p, d);
  assert.ok(allocateAsc(p, n3) && allocateAsc(p, n4));
  assert.equal(ascPointsLeft(p), 1);
  assert.equal(allocateAsc(p, capA), false, 'a capstone costs two points');
  grantAscendancyPoint(p, ASC_DEPTHS[5]);
  assert.ok(allocateAsc(p, capA));
  assert.equal(ascSpent(p), 6);
  assert.equal(ascPointsLeft(p), 0);
  assert.equal(allocateAsc(p, capB), false);

  // exclusivity holds even with spare points
  p.ascPoints = 99;
  assert.equal(allocateAsc(p, capB), false);
  assert.match(allocBlocker(p, capB), /one capstone/);
  p.ascPoints = 6;

  assert.equal(canRefundAsc(p, n4), false, 'the capstone depends on it');
  assert.equal(refundAsc(p, n1), false);
  assert.ok(refundAsc(p, capA));
  assert.ok(allocateAsc(p, capB), 'capstones can be swapped after a refund');
  assert.ok(refundAsc(p, capB) && refundAsc(p, n4));
  assert.deepEqual(p.ascNodes, [n1, n2, n3]);

  // switching ascendancy refunds everything; re-choosing the same one keeps nodes
  assert.ok(chooseAscendancy(p, OWN_A));
  assert.equal(p.ascNodes.length, 3);
  assert.ok(chooseAscendancy(p, OWN_B));
  assert.deepEqual(p.ascNodes, []);
  assert.equal(ascPointsLeft(p), 6);
});

// ---------- points ----------

test('points come from the six milestone bosses of the campaign', () => {
  assert.equal(ASC_DEPTHS.length, 6);
  assert.equal(MAX_ASC_POINTS, 6);
  for (const [i, d] of ASC_DEPTHS.entries()) {
    if (i > 0) assert.ok(d > ASC_DEPTHS[i - 1], 'milestones ascend');
    const zones = CAMPAIGN.filter(z => z.level === d && z.ascend);
    assert.equal(zones.length, 1, `exactly one milestone zone at level ${d}`);
    assert.ok(zones[0].boss, `${zones[0].id}: a milestone is a boss fight`);
  }
  assert.ok(CAMPAIGN[CAMPAIGN.length - 1].ascend, 'the finale pays the last point');
});

test('points are granted once per listed depth and capped at six', () => {
  const p = newPlayer();
  assert.equal(nextAscDepth(p), D0);
  const unlisted = CAMPAIGN.map(z => z.level).filter(l => !ASC_DEPTHS.includes(l));
  assert.ok(unlisted.length > 0);
  for (const d of [...unlisted, 0, -2, D0 + 0.5, String(D0), NaN, undefined, 999]) assert.equal(grantAscendancyPoint(p, d), false, String(d));
  assert.equal(p.ascPoints, 0);
  assert.equal(grantAscendancyPoint(p, D1), true, 'depths may be cleared out of order');
  assert.equal(grantAscendancyPoint(p, D1), false);
  assert.equal(p.ascPoints, 1);
  assert.equal(nextAscDepth(p), D0);
  for (const d of ASC_DEPTHS) grantAscendancyPoint(p, d);
  for (const d of ASC_DEPTHS) assert.equal(grantAscendancyPoint(p, d), false);
  assert.equal(p.ascPoints, MAX_ASC_POINTS);
  assert.deepEqual([...p.ascDepths].sort((a, b) => a - b), ASC_DEPTHS);
  assert.equal(nextAscDepth(p), null);
});

test('killing a milestone boss awards a point with a toast, once', () => {
  const g = createGame(newPlayer(OTHER_CLASS));
  g.state = 'play';
  const milestone = CAMPAIGN.find(z => z.ascend);
  const plain = CAMPAIGN.find(z => z.boss && !z.ascend);
  const points = () => g.toasts.filter(t => /Ascendancy point/.test(t)).length;
  enterZone(g, milestone, { quiet: true });
  assert.equal(g.boss.type, milestone.boss);
  g.toasts.length = 0;
  g.dirty = false;
  killEnemy(g, g.boss);
  assert.equal(g.player.ascPoints, 1);
  assert.deepEqual(g.player.ascDepths, [milestone.level]);
  assert.equal(points(), 1);
  assert.equal(g.dirty, true);
  assert.equal(awardAscendancy(g, milestone.level), false);

  startDepth(g, milestone.level); // the legacy entry point lands in the same zone
  assert.equal(g.zone, milestone);
  g.toasts.length = 0;
  killEnemy(g, g.boss);
  assert.equal(g.player.ascPoints, 1, 'a repeat clear pays nothing');
  assert.equal(points(), 0);

  enterZone(g, plain, { quiet: true });
  killEnemy(g, g.boss);
  assert.equal(g.player.ascPoints, 1, 'other bosses pay nothing');

  const guarded = CAMPAIGN.find(z => z.guardian);
  enterZone(g, guarded, { quiet: true });
  killEnemy(g, g.enemies.find(e => e.guardian));
  assert.equal(g.player.ascPoints, 1, 'guardians pay nothing');
});

// ---------- persistence ----------

test('class and ascendancy survive a save round-trip', () => {
  const p = withPoints(OTHER_CLASS, 4);
  const ids = nodeIds(OTHER_ASC).slice(0, 3);
  chooseAscendancy(p, OTHER_ASC);
  for (const id of ids) assert.ok(allocateAsc(p, id));
  recompute(p);
  const g = createGame(p);
  p.story = { reached: 8, cleared: 8, at: CAMPAIGN[8].id };
  const back = parseSave(JSON.parse(JSON.stringify(serializeGame(g))));
  assert.equal(back.zone, CAMPAIGN[8].id);
  const q = back.player;
  assert.equal(q.classId, OTHER_CLASS);
  assert.equal(q.ascendancy, OTHER_ASC);
  assert.deepEqual(q.ascNodes, ids);
  assert.deepEqual(q.ascDepths, ASC_DEPTHS.slice(0, 4));
  assert.equal(q.ascPoints, 4);
  assert.deepEqual(q.slots, p.slots);
  assert.deepEqual(q.sheet, p.sheet);
});

test('a save without a class loads as the default class; older save versions are not read', () => {
  const [a, b, c] = SKILL_IDS.filter(id => !Object.values(CLASSES[DEFAULT_CLASS].slots).includes(id));
  const old = parseSave({ v: 4, level: 5, xp: 0, slots: { lmb: a, rmb: b, q: c, e: null, r: null } });
  assert.equal(old.player.classId, DEFAULT_CLASS);
  assert.deepEqual(old.player.slots, { lmb: a, rmb: b, q: c, e: null, r: null }, 'the saved loadout wins over the class loadout');
  assert.deepEqual([old.player.ascendancy, old.player.ascNodes, old.player.ascPoints], [null, [], 0]);
  // skills from before the retelling no longer exist: their slots come back empty
  const stale = parseSave({ v: 4, level: 5, slots: { lmb: 'rivet', rmb: 'mortar', q: 'tesla', e: 'saw', r: 'sentry' } });
  assert.deepEqual(Object.values(stale.player.slots), [null, null, null, null, null]);
  assert.equal(parseSave({ v: 3, level: 5, classId: DEFAULT_CLASS }), null, 'v3 saves are not migrated');
  assert.equal(parseSave({ v: 2, depth: 3, level: 5, classId: 'slagborn' }), null);
  assert.equal(parseSave({ v: 1, depth: 2, level: 2 }), null);
});

test('hostile ascendancy data is dropped or clamped by the loader', () => {
  const C = OTHER_CLASS, A = OTHER_ASC;
  const load = extra => parseSave({ v: 4, level: 3, ...extra }).player;
  assert.equal(load({ classId: 'constructor' }).classId, DEFAULT_CLASS);
  assert.equal(load({ classId: { toString: () => C } }).classId, DEFAULT_CLASS);

  // points come only from valid, distinct depths
  const pts = load({ classId: C, ascPoints: 9999, ascDepths: [D0, D0, D0, D0 + 1, 999, String(D1), null, D1, { valueOf: () => D2 }] });
  assert.deepEqual(pts.ascDepths, [D0, D1]);
  assert.equal(pts.ascPoints, 2);
  assert.equal(load({ classId: C, ascPoints: 6, ascDepths: 'all' }).ascPoints, 0);

  // an ascendancy needs points and must belong to the class
  assert.equal(load({ classId: C, ascendancy: A, ascNodes: [`${A}1`] }).ascendancy, null);
  const wrong = load({ classId: C, ascDepths: [D0], ascendancy: OWN_A, ascNodes: [`${OWN_A}1`] });
  assert.deepEqual([wrong.ascendancy, wrong.ascNodes], [null, []]);

  // nodes are replayed through the rules: budget, requirements, one capstone, no junk
  const all = nodeIds(A);
  const greedy = load({ classId: C, ascDepths: ASC_DEPTHS, ascendancy: A, ascNodes: [...all, ...all, `${OWN_A}1`, '__proto__', 7, null] });
  assert.deepEqual(greedy.ascNodes, all.slice(0, 5), 'both capstones requested, one kept');
  const broke = load({ classId: C, ascDepths: [D0, D1], ascendancy: A, ascNodes: all });
  assert.deepEqual(broke.ascNodes, all.slice(0, 2));
  const skip = load({ classId: C, ascDepths: ASC_DEPTHS, ascendancy: A, ascNodes: [all[4], all[2]] });
  assert.deepEqual(skip.ascNodes, [], 'nodes without their prerequisites are dropped');
  for (const junk of [{ ascNodes: 'x', ascendancy: 5 }, { ascNodes: { length: 3 }, ascDepths: {} }, { ascendancy: [] }]) {
    const p = load({ classId: C, ...junk });
    assert.deepEqual([p.ascendancy, p.ascNodes, p.ascPoints], [null, [], 0]);
    assert.ok(Number.isFinite(p.sheet.maxLife));
  }
  assert.deepEqual(sanitizeAscension(C, null), { ascendancy: null, ascNodes: [], ascDepths: [], ascPoints: 0 });
});

// ---------- simulation ----------

test('every class, with each ascendancy fully allocated, can fight headlessly', () => {
  for (const ascId of ASC_IDS) {
    const asc = ASCENDANCIES[ascId];
    for (const cap of capsOf(asc)) {
      const p = withPoints(asc.class);
      chooseAscendancy(p, ascId);
      for (const n of [...spineOf(asc), cap]) assert.ok(allocateAsc(p, n.id), n.id);
      recompute(p);
      p.life = p.sheet.maxLife;
      const g = createGame(p);
      g.state = 'play';
      startDepth(g, 1);
      const label = `${ascId}/${cap.id}`;
      // the layout is random, so judge by damage dealt rather than requiring a kill in time
      assert.ok(fightFor(g, 12).dealt, `${label}: dealt no damage`);
      assert.ok(Number.isFinite(p.life) && Number.isFinite(p.mana) && Number.isFinite(p.x) && Number.isFinite(p.y), label);
      for (const id of Object.keys(p.skillSheets)) assert.ok(Number.isFinite(p.skillSheets[id].damageMore), `${label}: ${id}`);
      input.keys.clear(); input.mouse.lmb = false; input.mouse.rmb = false;
    }
  }
});

// ---------- views (fake DOM: proves they render and their handlers work, not how they look) ----------

class El {
  constructor(tag) {
    this.tag = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = '';
    this.style = { cssText: '' }; this.text = null; this.onclick = null;
    const cls = () => this.className.split(/\s+/).filter(Boolean);
    this.classList = {
      add: c => { if (!cls().includes(c)) this.className = [...cls(), c].join(' '); },
      remove: c => { this.className = cls().filter(x => x !== c).join(' '); },
      contains: c => cls().includes(c),
    };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  appendChild(c) { this.children.push(c); return c; }
  replaceChildren(...c) { this.children = c; }
  getBoundingClientRect() { return { width: 100, height: 100 }; }
  get textContent() { return this.text !== null ? this.text : this.children.map(c => c.textContent).join(''); }
  fire(type) { for (const fn of this.listeners[type] || []) fn({ clientX: 5, clientY: 5 }); }
  all(pred, out = []) { if (pred(this)) out.push(this); for (const c of this.children) c.all(pred, out); return out; }
  byClass(name) { return this.all(e => e.className.split(/\s+/).includes(name)); }
}

function fakeDom() {
  const byId = new Map();
  const real = { document: globalThis.document, window: globalThis.window };
  globalThis.document = {
    createElement: tag => new El(tag),
    createElementNS: (_, tag) => new El(tag),
    createTextNode: s => { const e = new El('#text'); e.text = String(s); return e; },
    getElementById: id => { if (!byId.has(id)) byId.set(id, new El('div')); return byId.get(id); },
  };
  globalThis.window = { innerWidth: 1280, innerHeight: 800 };
  return { el: id => globalThis.document.getElementById(id), restore: () => { globalThis.document = real.document; globalThis.window = real.window; } };
}

test('class picker lists six cards and reports the chosen class once', async () => {
  const dom = fakeDom();
  try {
    const { showClassSelect } = await import('../src/ui/classSelect.js');
    dom.el('class-select').classList.add('hidden');
    const picked = [];
    showClassSelect(id => picked.push(id));
    assert.equal(dom.el('class-select').classList.contains('hidden'), false);
    const cards = dom.el('class-cards').children;
    assert.equal(cards.length, 6);
    for (const [i, id] of CLASS_IDS.entries()) {
      const text = cards[i].textContent;
      assert.ok(text.includes(CLASSES[id].name) && text.includes(CLASSES[id].desc));
      for (const line of describeSources(CLASSES[id].mods)) assert.ok(text.includes(line), `${id}: ${line}`);
      for (const k of SLOT_KEYS) if (CLASSES[id].slots[k]) assert.ok(text.includes(SKILLS[CLASSES[id].slots[k]].name), `${id}: ${k}`);
      for (const h of CLASSES[id].heralds) assert.ok(text.includes(HERALDS[h].name), `${id}: ${h}`);
      for (const a of CLASSES[id].ascendancies) assert.ok(text.includes(ASCENDANCIES[a].name), `${id}: ${a}`);
    }
    cards[2].fire('click');
    assert.deepEqual(picked, [CLASS_IDS[2]]);
    assert.equal(dom.el('class-select').classList.contains('hidden'), true);
    showClassSelect(id => picked.push(id));
    dom.el('btn-class-back').onclick();
    assert.equal(dom.el('class-select').classList.contains('hidden'), true);
    assert.equal(picked.length, 1);
  } finally { dom.restore(); }
});

test('ascendancy tab: locked, choose, allocate, refund and switch through the real handlers', async () => {
  const dom = fakeDom();
  try {
    const { renderTreePanel } = await import('../src/ui/treePanel.js');
    const p = newPlayer(OTHER_CLASS);
    const paths = CLASSES[OTHER_CLASS].ascendancies;
    const [first, second] = nodeIds(paths[1]);
    const g = { player: p, dirty: false, toasts: [] };
    const root = new El('div');
    renderTreePanel(root, g, () => {});
    const tab = label => root.all(e => e.tag === 'button' && e.className.includes('tab') && e.textContent.startsWith(label))[0];
    const button = label => root.all(e => e.tag === 'button' && e.textContent.startsWith(label));
    assert.ok(root.all(e => e.tag === 'svg').length === 1, 'opens on the passive tree');
    tab('Ascendancy').fire('click');
    assert.equal(root.byClass('asc-card').length, 3);
    assert.equal(button('Locked').length, 3);
    for (const id of paths) assert.ok(root.textContent.includes(ASCENDANCIES[id].name), id);
    const firstTrial = CAMPAIGN.find(z => z.ascend);
    assert.ok(root.textContent.includes(firstTrial.name), 'the next trial is named');
    button('Locked')[0].fire('click');
    assert.equal(p.ascendancy, null);

    for (const d of ASC_DEPTHS.slice(0, 3)) grantAscendancyPoint(p, d);
    renderTreePanel(root, g, () => {});
    assert.match(root.textContent, /3 ascendancy points available/);
    button('Choose')[1].fire('click');
    assert.equal(p.ascendancy, paths[1]);
    assert.equal(g.dirty, true);

    const nodes = () => root.byClass('asc-node');
    assert.equal(nodes().length, 6);
    const sheetBefore = p.sheet, skillsBefore = p.skillSheets;
    nodes()[1].fire('click');
    assert.deepEqual(p.ascNodes, [], 'out-of-order click is refused');
    nodes()[0].fire('click');
    nodes()[1].fire('click');
    assert.deepEqual(p.ascNodes, [first, second]);
    assert.notDeepEqual([p.sheet, p.skillSheets], [sheetBefore, skillsBefore], 'the sheet is recomputed');
    assert.ok(nodes()[0].className.includes('on') && nodes()[2].className.includes('avail'));
    nodes()[0].fire('mouseenter');
    const tip = dom.el('tooltip').textContent;
    assert.ok(tip.includes(ASCENDANCIES[paths[1]].nodes[0].name) && tip.includes('refund later nodes first'), tip);
    nodes()[0].fire('click');
    assert.equal(p.ascNodes.length, 2, 'cannot refund a node others depend on');
    nodes()[1].fire('click');
    assert.deepEqual(p.ascNodes, [first]);

    button('Switch')[0].fire('click');
    assert.equal(p.ascendancy, paths[0]);
    assert.deepEqual(p.ascNodes, []);
    nodes()[0].fire('click');
    button('Reset nodes')[0].fire('click');
    assert.deepEqual(p.ascNodes, []);
    tab('Passives').fire('click');
    assert.equal(root.all(e => e.tag === 'svg').length, 1);
  } finally { dom.restore(); }
});
