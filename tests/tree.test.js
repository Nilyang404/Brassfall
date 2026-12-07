// The passive tree: graph shape, layout, content validity, allocation rules, masteries, budget,
// respec, the save sanitiser, and six scripted 110-point builds.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASS_CLUSTERS, CLUSTERS, KEYSTONES, MASTERIES, PASSIVES, START_IDS, START_OF, TREE_EXTENT, TREE_LABELS,
} from '../src/data/passives.js';
import { CLASSES } from '../src/data/classes.js';
import { CONDITIONS, COUNTERS, SKILL_TAGS, computeSheet, flattenSources } from '../src/systems/stats.js';
import { STAT_TEXT, describeSources, sourceLines } from '../src/data/text.js';
import {
  FREE_RESPEC_LEVEL, MAX_CAMPAIGN_BONUS, RESPEC_CURRENCY, allocate, campaignBonus, canAllocate, canRefund, chooseMastery, chosenMastery,
  clearMastery, connectedFrom, masteryUnlocked, passiveBudget, passivePointsLeft, passiveSources, pathTo, payRespec,
  refund, refundBlocker, respecCharged, respecCost, sanitizePassives, startOf,
} from '../src/systems/passives.js';
import { NODE_RADIUS } from '../src/ui/treeView.js';

const nodes = Object.values(PASSIVES);
const CLASS_IDS = Object.keys(CLASSES);
const modsOf = src => (src.mods && typeof src.mods === 'object' ? src.mods : src);

/** Shortest allocation cost (points) from a class start to every node; other starts are walls. */
function costs(classId) {
  const start = START_OF[classId];
  const d = { [start]: 0 };
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    for (const l of PASSIVES[queue[i]].links) {
      if (l in d || START_IDS.includes(l)) continue;
      d[l] = d[queue[i]] + 1;
      queue.push(l);
    }
  }
  return d;
}

/** Allocate the shortest path to each target in turn, as a player clicking would. */
const walk = (classId, targets, alloc = []) =>
  targets.reduce((acc, id) => (acc.includes(id) ? acc : [...acc, ...pathTo(id, acc, classId)]), alloc);

// ---------- graph ----------

test('the tree has about 350 nodes in 36 clusters, 72 notables, 29 keystones and six starts', () => {
  const count = kind => nodes.filter(n => n.kind === kind).length;
  assert.ok(nodes.length >= 300 && nodes.length <= 360, `nodes: ${nodes.length}`);
  assert.equal(Object.keys(CLUSTERS).length, 36);
  assert.equal(count('notable'), 72);
  assert.equal(count('keystone'), 29);
  assert.equal(count('start'), 6);
  assert.ok(count('small') > count('notable') * 2, 'small nodes are the travel cost');
  assert.equal(Object.keys(KEYSTONES).length, 29);
  for (const c of Object.values(CLUSTERS)) {
    assert.ok(c.mastery.length >= 3 && c.mastery.length <= 5, `${c.id} masteries`);
    assert.equal(c.notables.length, 2, c.id);
  }
});

test('links are symmetric, unique and point at real nodes', () => {
  for (const n of nodes) {
    assert.equal(PASSIVES[n.id], n);
    assert.equal(new Set(n.links).size, n.links.length, `${n.id} has duplicate links`);
    assert.ok(n.links.length > 0, `${n.id} is isolated`);
    for (const l of n.links) {
      assert.ok(PASSIVES[l], `${n.id} → ${l}`);
      assert.ok(PASSIVES[l].links.includes(n.id), `${n.id}↔${l}`);
    }
    if (n.kind === 'keystone') assert.equal(n.links.length, 1, `${n.id} hangs off one node`);
  }
});

test('every class has a start, and every node is reachable from every start', () => {
  assert.deepEqual(Object.keys(START_OF).sort(), [...CLASS_IDS].sort());
  for (const cls of CLASS_IDS) {
    const d = costs(cls);
    const missing = nodes.filter(n => n.kind !== 'start' && !(n.id in d)).map(n => n.id);
    assert.deepEqual(missing, [], `${cls} cannot reach ${missing.join(', ')}`);
  }
});

test('a start reaches its own archetype notables in 4–8 points and the far side in about 25', () => {
  for (const cls of CLASS_IDS) {
    const d = costs(cls);
    for (const cid of CLASS_CLUSTERS[cls]) {
      for (const n of CLUSTERS[cid].notables) assert.ok(d[n] >= 4 && d[n] <= 8, `${cls} → ${n}: ${d[n]}`);
    }
    const opposite = CLASS_IDS[(CLASS_IDS.indexOf(cls) + 3) % 6];
    const far = CLUSTERS[CLASS_CLUSTERS[opposite][0]].notables.map(n => d[n]);
    for (const v of far) assert.ok(v >= 20 && v <= 32, `${cls} → far side: ${v}`);
    assert.ok(Math.max(...Object.values(d)) <= 40, `${cls}: the furthest node costs ${Math.max(...Object.values(d))}`);
  }
});

test('the clusters cover every archetype of the game', () => {
  const have = new Set(Object.values(CLUSTERS).flatMap(c => c.archetypes));
  const want = ['bow', 'strike', 'slam', 'channel', 'fire', 'cold', 'lightning', 'styx', 'bleed', 'poison', 'ignite', 'wither',
    'minion', 'totem', 'trap', 'mine', 'trigger', 'aura', 'reservation', 'curse', 'charges', 'block', 'aegis', 'evasion', 'armour',
    'life', 'mana', 'flask', 'movement', 'crit', 'area', 'projectile', 'twoHanded', 'dualWield', 'oneHandShield', 'spell', 'attack'];
  for (const a of want) assert.ok(have.has(a), `no cluster for ${a}`);
});

// ---------- layout ----------

test('nodes have finite positions, never overlap and fit inside the drawn square', () => {
  for (let a = 0; a < nodes.length; a++) {
    const n = nodes[a];
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y), n.id);
    assert.ok(Math.max(Math.abs(n.x), Math.abs(n.y)) + NODE_RADIUS[n.kind] < TREE_EXTENT, `${n.id} is outside the view`);
    for (let b = a + 1; b < nodes.length; b++) {
      const o = nodes[b];
      const gap = Math.hypot(n.x - o.x, n.y - o.y) - NODE_RADIUS[n.kind] - NODE_RADIUS[o.kind];
      assert.ok(gap >= 8, `${n.id} and ${o.id} are ${gap.toFixed(1)} apart`);
    }
  }
  assert.equal(TREE_LABELS.length, Object.keys(CLUSTERS).length);
  for (const l of TREE_LABELS) assert.ok(Math.max(Math.abs(l.x), Math.abs(l.y)) < TREE_EXTENT, l.name);
});

// ---------- content ----------

const SOURCES = [
  ...nodes.map(n => [`node ${n.id}`, n.mods]),
  ...Object.values(MASTERIES).map(m => [`mastery ${m.id}`, m.mods]),
];

test('every node and mastery uses known stats, tags, conditions and counters, all with text', () => {
  for (const [label, def] of SOURCES) {
    for (const src of flattenSources([def])) {
      for (const k of Object.keys(modsOf(src))) {
        assert.equal(typeof STAT_TEXT[k], 'function', `${label}: no text for ${k}`);
        assert.ok(Number.isFinite(modsOf(src)[k]), `${label}: ${k}`);
      }
      for (const tg of src.tag ? [].concat(src.tag) : []) assert.ok(SKILL_TAGS.includes(tg), `${label}: tag ${tg}`);
      if (src.cond) assert.ok(Object.hasOwn(CONDITIONS, src.cond), `${label}: condition ${src.cond}`);
      if (src.per) assert.ok(Object.hasOwn(COUNTERS, src.per), `${label}: counter ${src.per}`);
    }
    for (const line of describeSources(def)) assert.ok(line.length > 3 && !/undefined|NaN|: -?\d/.test(line), `${label}: "${line}"`);
  }
});

test('every node, notable and mastery changes the sheet; starts carry no modifiers', () => {
  const flat = { armour: 100, evasion: 100, aegis: 100, block: 10 };
  for (const [label, def] of SOURCES) {
    if (label.startsWith('node start.')) { assert.deepEqual(def, {}, label); continue; }
    for (const src of flattenSources([def])) {
      const ctx = { tags: src.tag ? [].concat(src.tag) : SKILL_TAGS, conds: src.cond ? { [src.cond]: !src.not } : {}, counts: src.per ? { [src.per]: 3 } : {} };
      assert.notDeepEqual(computeSheet([flat, src], 30, ctx), computeSheet([flat], 30, ctx), `${label}: ${JSON.stringify(src)} does nothing`);
    }
  }
});

test('every keystone has a real upside and a real downside', () => {
  for (const n of nodes.filter(k => k.kind === 'keystone')) {
    const lines = sourceLines(n.mods);
    assert.ok(lines.some(l => l.bad), `${n.name} has no downside`);
    assert.ok(lines.some(l => !l.bad), `${n.name} has no upside`);
  }
  const sheet = (...ids) => computeSheet(ids.map(id => PASSIVES[id].mods), 50);
  assert.equal(sheet('ks.fatedBlow').critChance, 0, 'Fated Blow never crits');
  assert.ok(sheet('ks.fatedBlow').damageMore > 1.25);
  assert.ok(sheet('ks.hollowShade').maxLife < 20 && sheet('ks.hollowShade').aegisStopsStyx);
  assert.equal(sheet('ks.ichorPrice').bloodCost, true);
  const totem = computeSheet([PASSIVES['ks.hermBound'].mods], 50, { tags: ['spell', 'totem'] });
  const self = computeSheet([PASSIVES['ks.hermBound'].mods], 50, { tags: ['spell'] });
  assert.ok(totem.damageMore > 0.9 && self.damageMore < 0.65 && self.totem.max === 2);
});

// ---------- rules ----------

test('allocation needs a connection to your own start; other starts are walls', () => {
  const [first] = pathTo('heracles.2', [], 'hoplite');
  assert.ok(PASSIVES[first].links.includes(START_OF.hoplite));
  assert.equal(canAllocate(first, [], 'hoplite'), true);
  assert.equal(canAllocate(first, [first], 'hoplite'), false, 'already taken');
  assert.equal(canAllocate('heracles.2', [], 'hoplite'), false, 'not adjacent');
  assert.equal(canAllocate(START_OF.hunter, [], 'hoplite'), false, 'starts are never allocated');
  assert.equal(canAllocate(first, [], 'nobody'), false);
  assert.equal(allocate([], first, 'hoplite', 0), null, 'no points left');
  assert.deepEqual(allocate([], first, 'hoplite', 1), [first]);
  // walking along the ring road never passes through the next class's start
  const road = PASSIVES[START_OF.hunter].links.find(l => l.startsWith('road.hoplite'));
  assert.ok(road);
  const path = pathTo(road, [], 'hoplite');
  assert.ok(!path.some(id => START_IDS.includes(id)));
  assert.equal(path.length, 3);
});

test('refunds must not orphan nodes, and inputs are never mutated', () => {
  const alloc = Object.freeze(walk('hunter', ['silverBow.2']));
  assert.equal(alloc.length, 5);
  assert.equal(canRefund(alloc[0], alloc, 'hunter'), false, 'the root holds the rest');
  assert.equal(refundBlocker(alloc[0], alloc, 'hunter'), 'orphans');
  assert.equal(canRefund(alloc[alloc.length - 1], alloc, 'hunter'), true, 'the tip is free');
  assert.deepEqual(refund(alloc, alloc[4], 'hunter'), alloc.slice(0, 4));
  assert.equal(refund(alloc, alloc[0], 'hunter'), null);
  assert.equal(refundBlocker('volley.0', alloc, 'hunter'), 'notAllocated');
  // a loop can be cut anywhere: both halves still reach the start the other way round
  const loop = walk('hunter', ['silverBow.0', 'silverBow.1', 'silverBow.2', 'silverBow.3', 'silverBow.4', 'silverBow.5']);
  assert.equal(canRefund('silverBow.3', loop, 'hunter'), true);
  assert.equal(connectedFrom('hunter', loop).size, loop.length + 1);
});

test('masteries unlock with a notable, take one point, one per cluster, and pin their notable', () => {
  const alloc = walk('hunter', ['silverBow.2']);
  const [m0, m1] = CLUSTERS.silverBow.mastery.map(m => m.id);
  assert.equal(masteryUnlocked('silverBow', walk('hunter', ['silverBow.1'])), false);
  assert.equal(chooseMastery(walk('hunter', ['silverBow.1']), m0), null, 'locked without a notable');
  assert.equal(masteryUnlocked('silverBow', alloc), true);
  assert.equal(chooseMastery(alloc, m0, 0), null, 'a first choice costs a point');
  const picked = chooseMastery(alloc, m0, 1);
  assert.deepEqual(picked, [...alloc, m0]);
  assert.equal(chosenMastery('silverBow', picked), m0);
  const swapped = chooseMastery(picked, m1, 0);
  assert.deepEqual(swapped.filter(id => id.includes('.m')), [m1], 'changing replaces, never stacks');
  assert.equal(chooseMastery(picked, m0, 5), null, 'already chosen');
  assert.equal(refundBlocker('silverBow.2', picked, 'hunter'), 'mastery', 'clear the mastery before the last notable');
  assert.deepEqual(clearMastery(picked, 'silverBow'), alloc);
  assert.equal(clearMastery(alloc, 'silverBow'), null);
  assert.equal(canRefund(m0, picked, 'hunter'), true);
  const sources = passiveSources(picked);
  assert.equal(sources.length, picked.length);
  assert.ok(sources.includes(MASTERIES[m0].mods));
});

test('pathTo returns the cheapest unallocated path, ending on the target', () => {
  const d = costs('mystes');
  for (const target of ['stolenFire.2', 'ks.hollowShade', 'ks.fatedBlow', 'lament.4']) {
    const path = pathTo(target, [], 'mystes');
    assert.equal(path.length, d[target], target);
    assert.equal(path[path.length - 1], target);
    let alloc = [];
    for (const id of path) { alloc = allocate(alloc, id, 'mystes'); assert.ok(alloc, `${target} via ${id}`); }
  }
  assert.deepEqual(pathTo('stolenFire.2', walk('mystes', ['stolenFire.2']), 'mystes'), []);
  assert.equal(pathTo('nope', [], 'mystes'), null);
  assert.equal(pathTo(START_OF.hoplite, [], 'mystes'), null);
});

// ---------- budget and respec ----------

test('budget: one point per level after the first plus one per campaign boss', () => {
  assert.equal(MAX_CAMPAIGN_BONUS, 12);
  assert.equal(campaignBonus(undefined), 0);
  assert.equal(campaignBonus({ cleared: 0 }), 0);
  assert.equal(campaignBonus({ cleared: 3 }), 1, 'the Hydra of Lerna is the first boss');
  assert.equal(campaignBonus({ cleared: 99 }), 12);
  assert.equal(campaignBonus({ cleared: NaN }), 0);
  assert.equal(passiveBudget(1, { cleared: 0 }), 0);
  assert.equal(passiveBudget(99, { cleared: 17 }), 110);
  assert.equal(passiveBudget('x', null), 0);
  assert.equal(passivePointsLeft({ level: 10, story: { cleared: 5 }, passives: ['a', 'b'] }), 9 + 3 - 2);
});

test('respec: free while young or without the currency, otherwise one currency per point', () => {
  assert.equal(respecCost(10, FREE_RESPEC_LEVEL - 1), 0);
  const wallet = Object.freeze({ other: 2 });
  if (!respecCharged()) {
    assert.equal(respecCost(10, 80), 0);
    assert.deepEqual(payRespec(wallet, 10, 80), { other: 2 });
    return;
  }
  assert.equal(respecCost(10, 80), 10);
  assert.equal(payRespec(wallet, 1, 80), null, 'cannot pay');
  const rich = Object.freeze({ [RESPEC_CURRENCY]: 3, other: 2 });
  assert.deepEqual(payRespec(rich, 2, 80), { [RESPEC_CURRENCY]: 1, other: 2 });
  assert.deepEqual(payRespec(rich, 3, 80), { other: 2 }, 'an emptied stack is removed');
  assert.deepEqual(payRespec(rich, 3, FREE_RESPEC_LEVEL - 1), { [RESPEC_CURRENCY]: 3, other: 2 }, 'free while young');
  assert.equal(rich[RESPEC_CURRENCY], 3, 'the wallet is not mutated');
});

// ---------- saves ----------

test('sanitizePassives keeps a valid allocation exactly', () => {
  const alloc = chooseMastery(walk('agonist', ['shakenEarth.2', 'ks.poseidonReach']), CLUSTERS.shakenEarth.mastery[1].id);
  const clean = sanitizePassives(alloc, 'agonist');
  assert.deepEqual([...clean].sort(), [...alloc].sort());
  assert.deepEqual(sanitizePassives({ passives: alloc }, 'agonist').length, alloc.length, 'accepts the save object');
});

test('sanitizePassives survives hostile and old data', () => {
  for (const raw of [null, undefined, 42, 'x', {}, { passives: 'no' }, [null, {}, [], 7, NaN]]) assert.deepEqual(sanitizePassives(raw, 'hoplite'), []);
  const good = walk('hoplite', ['hoplon.2']);
  const hostile = [
    '__proto__', 'constructor', 'toString', 'start', START_OF.hoplite, START_OF.hunter, 's0n0', 'g0k', 'c3',
    ...good, ...good, 'ks.fatedBlow', // far away and not connected
    'hoplon.m0', 'hoplon.m1', 'silverBow.m0', 'nope.m9',
  ];
  const clean = sanitizePassives(hostile, 'hoplite');
  assert.deepEqual(clean, [...good, 'hoplon.m0'], 'duplicates, walls, strays, a second mastery and a locked one are dropped');
  assert.deepEqual(sanitizePassives(good, 'nobody'), []);
  assert.deepEqual(sanitizePassives(good, 'hoplite', 0), []);
  // over budget: the nodes nearest the start are kept and stay connected
  const big = walk('hoplite', ['ks.fatedBlow', 'heracles.4']);
  const trimmed = sanitizePassives(big, 'hoplite', 6);
  assert.equal(trimmed.length, 6);
  assert.equal(connectedFrom('hoplite', trimmed).size, 7);
  assert.equal(sanitizePassives(Array(5000).fill(good[0]), 'hoplite').length, 1);
});

// ---------- sample builds ----------

const POINTS = 110;
const BUILDS = [
  { cls: 'hoplite', name: 'shield and bronze',
    targets: ['hoplon.2', 'hoplon.4', 'heracles.2', 'heracles.4', 'cuirass.2', 'cuirass.4', 'ks.skinOfBronze', 'spearpoint.2', 'templeWards.2', 'templeWards.4'],
    ctx: { tags: ['attack', 'melee', 'strike', 'physical'], conds: { holdingShield: true } },
    check: (s, b) => s.block >= b.block + 10 && s.armour > b.armour * 2 && s.maxLife > b.maxLife * 1.3 && s.maxRes.fire > b.maxRes.fire },
  { cls: 'hunter', name: 'bow crit',
    targets: ['silverBow.2', 'silverBow.4', 'augury.2', 'augury.4', 'volley.2', 'volley.4', 'ks.arrowThroat', 'windFooted.2', 'windFooted.4'],
    ctx: { tags: ['attack', 'bow', 'projectile', 'physical'] },
    check: (s, b) => s.inc.phys > b.inc.phys + 60 && s.critChance > b.critChance * 1.4 && s.damageMore > 1.05 && s.evasion > b.evasion && s.pierce >= 1 },
  { cls: 'mystes', name: 'fire spells and ignite',
    targets: ['stolenFire.2', 'stolenFire.4', 'harmonia.2', 'censer.2', 'censer.4', 'ks.pyreOeta', 'wovenAegis.2', 'wovenAegis.4'],
    ctx: { tags: ['spell', 'fire', 'projectile'] },
    check: (s, b) => s.inc.fire > b.inc.fire + 60 && s.ail.ignite.mult > b.ail.ignite.mult * 2 && s.maxAegis > b.maxAegis && s.pen.fire > 0 && s.res.fire < s.res.cold },
  { cls: 'agonist', name: 'strikes with fury',
    targets: ['spearpoint.2', 'spearpoint.4', 'ks.monomachia', 'laurels.2', 'laurels.4', 'ks.paeanVictory', 'wideningRings.2', 'redThirst.2'],
    ctx: { tags: ['attack', 'melee', 'strike', 'physical'] },
    check: (s, b) => s.damageMore > 1.25 && s.inc.phys > b.inc.phys + 40 && s.charges.max.fury >= b.charges.max.fury + 3 && s.leech > 0 },
  { cls: 'rhapsode', name: 'shades, auras and hexes',
    targets: ['chorus.2', 'chorus.4', 'shades.2', 'shades.4', 'ks.shepherdShades', 'crossroads.2', 'crossroads.4', 'herms.2'],
    ctx: { tags: ['minion', 'spell'] },
    check: (s, b) => s.minion.damage > b.minion.damage * 1.3 && s.minion.extra >= 2 && s.reserveMult < b.reserveMult && s.curseEffect > b.curseEffect },
  { cls: 'hierophant', name: 'poison and wither',
    targets: ['styxOath.2', 'styxOath.4', 'hydraVenom.2', 'hydraVenom.4', 'ks.hydraBlood', 'lament.2', 'lament.4', 'heracles.2'],
    ctx: { tags: ['spell', 'styx', 'duration'] },
    check: (s, b) => s.inc.styx > b.inc.styx + 40 && s.ail.poison.mult > b.ail.poison.mult * 2 && s.ail.poison.chance >= 30 && s.ail.wither.max > b.ail.wither.max && s.critMulti < b.critMulti },
];

/** Take every target, choose the first mastery of each unlocked cluster, then fill to POINTS with travel. */
function scriptBuild(cls, targets) {
  let alloc = walk(cls, targets);
  for (const c of Object.values(CLUSTERS)) {
    if (alloc.length < POINTS && masteryUnlocked(c.id, alloc) && !chosenMastery(c.id, alloc)) alloc = chooseMastery(alloc, c.mastery[0].id);
  }
  const fill = ['heracles.2', 'heracles.4', 'heracles.0', 'heracles.1', 'heracles.3', 'heracles.5', 'templeWards.2', 'templeWards.4'];
  for (const id of fill) {
    const path = pathTo(id, alloc, cls);
    if (path && alloc.length + path.length <= POINTS) alloc = [...alloc, ...path];
  }
  while (alloc.length < POINTS) {
    const next = nodes.find(n => n.kind === 'small' && canAllocate(n.id, alloc, cls));
    alloc = [...alloc, next.id];
  }
  return alloc;
}

for (const b of BUILDS) {
  test(`sample build: ${b.cls} — ${b.name} (110 points) pushes the sheet the expected way`, () => {
    const alloc = scriptBuild(b.cls, b.targets);
    assert.equal(alloc.length, POINTS);
    assert.ok(alloc.length <= passiveBudget(99, { cleared: 17 }));
    assert.equal(alloc.length, sanitizePassives(alloc, b.cls, POINTS).length, 'the build is a valid save');
    for (const id of b.targets) assert.ok(alloc.includes(id), `${id} was reached within budget`);
    const base = computeSheet([], 70, b.ctx);
    const built = computeSheet(passiveSources(alloc), 70, b.ctx);
    assert.ok(b.check(built, base), `${b.name}: ${JSON.stringify({ inc: built.inc, more: built.damageMore, life: built.maxLife })}`);
    assert.ok(built.maxLife > 0 && Number.isFinite(built.damageMore));
  });
}

test('startOf maps classes to their start and rejects anything else', () => {
  for (const cls of CLASS_IDS) assert.equal(startOf(cls), `start.${cls}`);
  assert.equal(startOf('constructor'), null);
  assert.equal(startOf(undefined), null);
});
