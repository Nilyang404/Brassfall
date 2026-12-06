// Classes and ascendancies: data integrity, allocation rules, point granting, persistence,
// a headless fight per class, and a fake-DOM smoke test of the two views.
import test from 'node:test';
import assert from 'node:assert/strict';
import { input } from '../src/core/input.js';
import { ASCENDANCIES, CLASSES, CLASS_IDS, DEFAULT_CLASS, classSources } from '../src/data/classes.js';
import { HERALDS, SKILLS, SLOT_KEYS } from '../src/data/skills.js';
import { STAT_TEXT, describeSources } from '../src/data/text.js';
import { CONDITIONS, COUNTERS, SKILL_TAGS, computeSheet, flattenSources } from '../src/systems/stats.js';
import {
  ASC_DEPTHS, MAX_ASC_POINTS, allocBlocker, allocateAsc, ascPointsLeft, ascSpent, awardAscendancy, canRefundAsc,
  chooseAscendancy, grantAscendancyPoint, nextAscDepth, refundAsc, sanitizeAscension,
} from '../src/systems/ascend.js';
import { createGame, startDepth } from '../src/game/game.js';
import { killEnemy } from '../src/game/combat.js';
import { newPlayer, parseSave, recompute, serializeGame } from '../src/game/state.js';
import { runFor } from './helpers/sim.js';

const ASC_IDS = Object.keys(ASCENDANCIES);
const withPoints = (classId, n = MAX_ASC_POINTS) => {
  const p = newPlayer(classId);
  for (const d of ASC_DEPTHS.slice(0, n)) grantAscendancyPoint(p, d);
  return p;
};
const spineOf = asc => asc.nodes.filter(n => n.kind !== 'capstone');
const capsOf = asc => asc.nodes.filter(n => n.kind === 'capstone');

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

test('four classes, each well-formed with a valid loadout and two ascendancies', () => {
  assert.equal(CLASS_IDS.length, 4);
  assert.ok(Object.hasOwn(CLASSES, DEFAULT_CLASS));
  for (const id of CLASS_IDS) {
    const c = CLASSES[id];
    assert.equal(c.id, id);
    assert.ok(c.name && c.desc.length > 20 && /^#[0-9a-f]{6}$/i.test(c.color), id);
    assertSourceValid(c.mods, `class ${id}`);
    assert.deepEqual(Object.keys(c.slots), SLOT_KEYS);
    const used = SLOT_KEYS.map(k => c.slots[k]).filter(s => s !== null);
    assert.ok(used.length >= 3, `${id}: needs a real loadout`);
    assert.equal(new Set(used).size, used.length, `${id}: duplicate skill`);
    for (const s of used) assert.ok(Object.hasOwn(SKILLS, s), `${id}: unknown skill ${s}`);
    assert.ok(c.slots.lmb, `${id}: needs a primary attack`);
    assert.ok(c.heralds.length >= 1 && c.heralds.every(h => Object.hasOwn(HERALDS, h)));
    assert.equal(c.ascendancies.length, 2);
    for (const a of c.ascendancies) assert.equal(ASCENDANCIES[a].class, id);
  }
  assert.equal(new Set(CLASS_IDS.map(id => CLASSES[id].name)).size, 4);
});

test('eight ascendancies of six nodes: a four-node spine and two capstones', () => {
  assert.equal(ASC_IDS.length, 8);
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
});

// ---------- sources ----------

test('classSources feeds class innates and allocated nodes into the sheet', () => {
  assert.deepEqual(classSources({ classId: 'nope' }), []);
  assert.deepEqual(classSources(null), []);
  const base = computeSheet([], 1);
  const slag = newPlayer('slagborn');
  assert.equal(slag.sheet.maxLife, base.maxLife + 20);
  assert.equal(slag.sheet.igniteChance, base.igniteChance + 10 + 15, 'innate plus the Herald of Cinders');
  assert.ok(newPlayer('springheel').sheet.dodge > base.dodge);
  assert.equal(newPlayer('gearwright').sheet.maxSentries, base.maxSentries + 1);
  // tag-scoped innate reaches matching skills only
  const galv = newPlayer('galvanist');
  assert.ok(galv.skillSheets.tesla.inc.lightning > galv.skillSheets.rivet.inc.lightning);

  const p = withPoints('slagborn');
  const before = classSources(p).length;
  chooseAscendancy(p, 'ironbelly');
  allocateAsc(p, 'ironbelly1');
  assert.equal(classSources(p).length, before + 1);
  recompute(p);
  assert.equal(p.sheet.armour, 60);
  assert.equal(p.sheet.maxLife, base.maxLife + 20 + 25);
  // nodes of an ascendancy from another class never apply
  const stray = { classId: 'slagborn', ascendancy: 'deadbolt', ascNodes: ['deadbolt1'] };
  assert.equal(classSources(stray).length, 1);
});

test('conditional and counted ascendancy nodes respond to context', () => {
  const p = withPoints('springheel');
  chooseAscendancy(p, 'deadbolt');
  for (const n of spineOf(ASCENDANCIES.deadbolt)) assert.ok(allocateAsc(p, n.id), n.id);
  recompute(p);
  const idle = p.sheet.speed;
  assert.equal(p.sheet.cull, 10);
  p.counts = { recentKills: 25 };
  recompute(p);
  assert.ok(Math.abs(p.sheet.speed - (idle + 0.4)) < 1e-9, 'Killing Tempo caps at 10 kills');
});

// ---------- allocation rules ----------

test('choosing an ascendancy needs a point and must match the class', () => {
  const p = newPlayer('gearwright');
  assert.equal(chooseAscendancy(p, 'hivewarden'), false, 'no points yet');
  grantAscendancyPoint(p, 2);
  assert.equal(chooseAscendancy(p, 'arcweaver'), false, 'another class');
  assert.equal(chooseAscendancy(p, 'toString'), false);
  assert.equal(chooseAscendancy(p, undefined), false);
  assert.equal(p.ascendancy, null);
  assert.equal(chooseAscendancy(p, 'hivewarden'), true);
  assert.equal(p.ascendancy, 'hivewarden');
});

test('nodes follow requires, the point budget and capstone exclusivity', () => {
  const p = withPoints('gearwright', 2);
  chooseAscendancy(p, 'hivewarden');
  const [n1, n2, n3, n4, capA, capB] = ASCENDANCIES.hivewarden.nodes.map(n => n.id);
  assert.equal(allocateAsc(p, n2), false, 'requires the first node');
  assert.equal(allocateAsc(p, 'fusewright1'), false, 'other ascendancy');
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

  for (const d of [6, 8, 10]) grantAscendancyPoint(p, d);
  assert.ok(allocateAsc(p, n3) && allocateAsc(p, n4));
  assert.equal(ascPointsLeft(p), 1);
  assert.equal(allocateAsc(p, capA), false, 'a capstone costs two points');
  grantAscendancyPoint(p, 12);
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
  assert.ok(chooseAscendancy(p, 'hivewarden'));
  assert.equal(p.ascNodes.length, 3);
  assert.ok(chooseAscendancy(p, 'fusewright'));
  assert.deepEqual(p.ascNodes, []);
  assert.equal(ascPointsLeft(p), 6);
});

// ---------- points ----------

test('points are granted once per listed depth and capped at six', () => {
  const p = newPlayer();
  assert.equal(nextAscDepth(p), 2);
  for (const d of [1, 3, 5, 14, 0, -2, 2.5, '2', NaN, undefined]) assert.equal(grantAscendancyPoint(p, d), false, String(d));
  assert.equal(p.ascPoints, 0);
  assert.equal(grantAscendancyPoint(p, 4), true, 'depths may be cleared out of order');
  assert.equal(grantAscendancyPoint(p, 4), false);
  assert.equal(p.ascPoints, 1);
  assert.equal(nextAscDepth(p), 2);
  for (const d of ASC_DEPTHS) grantAscendancyPoint(p, d);
  for (const d of ASC_DEPTHS) assert.equal(grantAscendancyPoint(p, d), false);
  assert.equal(p.ascPoints, MAX_ASC_POINTS);
  assert.deepEqual([...p.ascDepths].sort((a, b) => a - b), ASC_DEPTHS);
  assert.equal(nextAscDepth(p), null);
});

test('killing the depth boss awards a point with a toast, once', () => {
  const g = createGame(newPlayer('galvanist'));
  g.state = 'play';
  startDepth(g, 2);
  g.toasts.length = 0;
  g.dirty = false;
  killEnemy(g, g.boss);
  assert.equal(g.player.ascPoints, 1);
  assert.deepEqual(g.player.ascDepths, [2]);
  assert.equal(g.toasts.filter(t => /Ascendancy point/.test(t)).length, 1);
  assert.equal(g.dirty, true);
  assert.equal(awardAscendancy(g, 2), false);

  startDepth(g, 2);
  g.toasts.length = 0;
  killEnemy(g, g.boss);
  assert.equal(g.player.ascPoints, 1, 'a repeat clear pays nothing');
  assert.equal(g.toasts.filter(t => /Ascendancy point/.test(t)).length, 0);

  startDepth(g, 3);
  killEnemy(g, g.boss);
  assert.equal(g.player.ascPoints, 1, 'odd depths pay nothing');
});

// ---------- persistence ----------

test('class and ascendancy survive a save round-trip', () => {
  const p = withPoints('springheel', 4);
  chooseAscendancy(p, 'whirligig');
  for (const id of ['whirligig1', 'whirligig2', 'whirligig3']) allocateAsc(p, id);
  recompute(p);
  const g = createGame(p);
  g.depth = 9;
  const back = parseSave(JSON.parse(JSON.stringify(serializeGame(g))));
  assert.equal(back.depth, 9);
  const q = back.player;
  assert.equal(q.classId, 'springheel');
  assert.equal(q.ascendancy, 'whirligig');
  assert.deepEqual(q.ascNodes, ['whirligig1', 'whirligig2', 'whirligig3']);
  assert.deepEqual(q.ascDepths, [2, 4, 6, 8]);
  assert.equal(q.ascPoints, 4);
  assert.deepEqual(q.slots, p.slots);
  assert.equal(q.sheet.dodge, p.sheet.dodge);
});

test('saves from before classes load as the default class', () => {
  const old = parseSave({ v: 2, depth: 3, level: 5, xp: 0, slots: { lmb: 'rivet', rmb: 'mortar', q: 'tesla', e: 'saw', r: 'sentry' } });
  assert.equal(old.player.classId, DEFAULT_CLASS);
  assert.equal(old.player.slots.rmb, 'mortar', 'the saved loadout wins over the class loadout');
  assert.deepEqual([old.player.ascendancy, old.player.ascNodes, old.player.ascPoints], [null, [], 0]);
  assert.equal(parseSave({ v: 1, depth: 2, level: 2 }).player.classId, DEFAULT_CLASS);
});

test('hostile ascendancy data is dropped or clamped by the loader', () => {
  const load = extra => parseSave({ v: 2, depth: 1, level: 3, ...extra }).player;
  assert.equal(load({ classId: 'constructor' }).classId, DEFAULT_CLASS);
  assert.equal(load({ classId: { toString: () => 'slagborn' } }).classId, DEFAULT_CLASS);

  // points come only from valid, distinct depths
  const pts = load({ classId: 'slagborn', ascPoints: 9999, ascDepths: [2, 2, 2, 3, 999, '4', null, 4, { valueOf: () => 6 }] });
  assert.deepEqual(pts.ascDepths, [2, 4]);
  assert.equal(pts.ascPoints, 2);
  assert.equal(load({ classId: 'slagborn', ascPoints: 6, ascDepths: 'all' }).ascPoints, 0);

  // an ascendancy needs points and must belong to the class
  assert.equal(load({ classId: 'slagborn', ascendancy: 'pyrewright', ascNodes: ['pyrewright1'] }).ascendancy, null);
  const wrong = load({ classId: 'slagborn', ascDepths: [2], ascendancy: 'hivewarden', ascNodes: ['hivewarden1'] });
  assert.deepEqual([wrong.ascendancy, wrong.ascNodes], [null, []]);

  // nodes are replayed through the rules: budget, requirements, one capstone, no junk
  const all = ASCENDANCIES.pyrewright.nodes.map(n => n.id);
  const greedy = load({ classId: 'slagborn', ascDepths: ASC_DEPTHS, ascendancy: 'pyrewright', ascNodes: [...all, ...all, 'ironbelly1', '__proto__', 7, null] });
  assert.deepEqual(greedy.ascNodes, all.slice(0, 5), 'both capstones requested, one kept');
  const broke = load({ classId: 'slagborn', ascDepths: [2, 4], ascendancy: 'pyrewright', ascNodes: all });
  assert.deepEqual(broke.ascNodes, all.slice(0, 2));
  const skip = load({ classId: 'slagborn', ascDepths: ASC_DEPTHS, ascendancy: 'pyrewright', ascNodes: [all[4], all[2]] });
  assert.deepEqual(skip.ascNodes, [], 'nodes without their prerequisites are dropped');
  for (const junk of [{ ascNodes: 'x', ascendancy: 5 }, { ascNodes: { length: 3 }, ascDepths: {} }, { ascendancy: [] }]) {
    const p = load({ classId: 'galvanist', ...junk });
    assert.deepEqual([p.ascendancy, p.ascNodes, p.ascPoints], [null, [], 0]);
    assert.ok(Number.isFinite(p.sheet.maxLife));
  }
  assert.deepEqual(sanitizeAscension('slagborn', null), { ascendancy: null, ascNodes: [], ascDepths: [], ascPoints: 0 });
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
      const lifeBefore = g.enemies.reduce((n, e) => n + e.life, 0);
      runFor(g, 12);
      const label = `${ascId}/${cap.id}`;
      // the layout is random, so judge by damage dealt rather than requiring a kill in time
      const fought = g.kills > 0 || g.enemies.reduce((n, e) => n + e.life, 0) < lifeBefore;
      assert.ok(fought, `${label}: dealt no damage`);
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

test('class picker lists four cards and reports the chosen class once', async () => {
  const dom = fakeDom();
  try {
    const { showClassSelect } = await import('../src/ui/classSelect.js');
    dom.el('class-select').classList.add('hidden');
    const picked = [];
    showClassSelect(id => picked.push(id));
    assert.equal(dom.el('class-select').classList.contains('hidden'), false);
    const cards = dom.el('class-cards').children;
    assert.equal(cards.length, 4);
    for (const [i, id] of CLASS_IDS.entries()) {
      const text = cards[i].textContent;
      assert.ok(text.includes(CLASSES[id].name) && text.includes(CLASSES[id].desc));
      assert.ok(text.includes(describeSources(CLASSES[id].mods)[0]));
      assert.ok(text.includes(SKILLS[CLASSES[id].slots.lmb].name));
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
    const p = newPlayer('galvanist');
    const g = { player: p, dirty: false, toasts: [] };
    const root = new El('div');
    renderTreePanel(root, g, () => {});
    const tab = label => root.all(e => e.tag === 'button' && e.className.includes('tab') && e.textContent.startsWith(label))[0];
    const button = label => root.all(e => e.tag === 'button' && e.textContent.startsWith(label));
    assert.ok(root.all(e => e.tag === 'svg').length === 1, 'opens on the passive tree');
    tab('Ascendancy').fire('click');
    assert.equal(root.byClass('asc-card').length, 2);
    assert.equal(button('Locked').length, 2);
    button('Locked')[0].fire('click');
    assert.equal(p.ascendancy, null);

    for (const d of [2, 4, 6]) grantAscendancyPoint(p, d);
    renderTreePanel(root, g, () => {});
    assert.match(root.textContent, /3 ascendancy points available/);
    button('Choose')[1].fire('click');
    assert.equal(p.ascendancy, 'fulminant');
    assert.equal(g.dirty, true);

    const nodes = () => root.byClass('asc-node');
    assert.equal(nodes().length, 6);
    const critBefore = p.sheet.critChance;
    nodes()[1].fire('click');
    assert.deepEqual(p.ascNodes, [], 'out-of-order click is refused');
    nodes()[0].fire('click');
    nodes()[1].fire('click');
    assert.deepEqual(p.ascNodes, ['fulminant1', 'fulminant2']);
    assert.ok(p.sheet.critChance > critBefore, 'the sheet is recomputed');
    assert.ok(nodes()[0].className.includes('on') && nodes()[2].className.includes('avail'));
    nodes()[0].fire('mouseenter');
    assert.match(dom.el('tooltip').textContent, /Hair Trigger.*refund later nodes first/);
    nodes()[0].fire('click');
    assert.equal(p.ascNodes.length, 2, 'cannot refund a node others depend on');
    nodes()[1].fire('click');
    assert.deepEqual(p.ascNodes, ['fulminant1']);

    button('Switch')[0].fire('click');
    assert.equal(p.ascendancy, 'arcweaver');
    assert.deepEqual(p.ascNodes, []);
    nodes()[0].fire('click');
    button('Reset nodes')[0].fire('click');
    assert.deepEqual(p.ascNodes, []);
    tab('Passives').fire('click');
    assert.equal(root.all(e => e.tag === 'svg').length, 1);
  } finally { dom.restore(); }
});
