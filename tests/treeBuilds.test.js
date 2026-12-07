// The passive tree against the skill roster: every mainstream build archetype has a cluster with
// the right stats, notables and a play-changing keystone, reachable within a level-40 budget;
// every class has several such paths; and every stat key the tree uses is read by the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MASTERIES, PASSIVES, START_OF } from '../src/data/passives.js';
import { computeSheet, flattenSources } from '../src/systems/stats.js';
import { passiveBudget, passiveSources, pathTo } from '../src/systems/passives.js';

/** Points a character has at level 40 before any campaign bonus. */
const LEVEL_40 = passiveBudget(40, {});
const CLASSES = Object.keys(START_OF);
const walk = (cls, targets) => targets.reduce((acc, id) => (acc.includes(id) ? acc : [...acc, ...pathTo(id, acc, cls)]), []);

/**
 * Archetype → the route a build takes (notables and keystone), the skill context it scales, and
 * the sheet change that proves the route works for it. `home` lists the classes the route is
 * built for (docs/TREE.md → Build paths).
 */
const ARCHETYPES = {
  strike: { home: ['agonist', 'hoplite'], route: ['spearpoint.2', 'spearpoint.4', 'ks.monomachia'], ctx: { tags: ['attack', 'melee', 'strike', 'physical'] },
    check: (s, b) => s.inc.phys > b.inc.phys + 40 && s.damageMore > 1.25 && s.critChance > b.critChance },
  unarmed: { home: ['agonist'], route: ['spearpoint.3', 'spearpoint.4', 'spearpoint.5', 'ks.monomachia'],
    ctx: { tags: ['attack', 'melee', 'strike', 'physical'], conds: { unarmed: true } },
    check: (s, b) => s.addAttack.phys >= 3 && s.inc.phys > b.inc.phys + 40 && s.speed > b.speed * 1.1 && s.critMulti > b.critMulti },
  slam: { home: ['hoplite', 'hunter'], route: ['shakenEarth.2', 'shakenEarth.4', 'ks.titanTread'], ctx: { tags: ['attack', 'melee', 'slam', 'area'] },
    check: (s, b) => s.area > b.area * 1.4 && s.damageMore > 1.2 && s.speed < b.speed },
  shieldBlock: { home: ['hoplite'], route: ['hoplon.2', 'hoplon.4', 'cuirass.2', 'ks.skinOfBronze'], ctx: { tags: ['attack', 'strike'], conds: { holdingShield: true } },
    check: (s, b) => s.block >= b.block + 8 && s.armour > b.armour && s.physReduction > 0 },
  bow: { home: ['hunter'], route: ['silverBow.2', 'silverBow.4', 'volley.2', 'volley.4', 'ks.arrowThroat'], ctx: { tags: ['attack', 'bow', 'projectile'] },
    check: (s, b) => s.inc.phys > b.inc.phys + 60 && s.pierce >= 2 && s.chain >= 1 && s.damageMore > 1.2 },
  trap: { home: ['hunter', 'hoplite'], route: ['snares.2', 'snares.4', 'ks.hephaestusNet'], ctx: { tags: ['trap', 'area'] },
    check: (s, b) => s.trap.damage > b.trap.damage * 1.5 && s.trap.max >= b.trap.max + 4 },
  mine: { home: ['hunter', 'mystes'], route: ['sownField.2', 'sownField.4', 'ks.kadmosSowing'], ctx: { tags: ['mine', 'spell'] },
    check: (s, b) => s.mine.damage > b.mine.damage * 1.4 && s.mine.max >= b.mine.max + 6 },
  critTrigger: { home: ['mystes', 'agonist'], route: ['augury.2', 'augury.4', 'answered.2', 'answered.4', 'ks.overchargedHeavens'],
    ctx: { tags: ['spell', 'lightning', 'trigger'], conds: { recentCrit: true } },
    check: (s, b) => s.critChance > b.critChance * 1.5 && s.damageMore > 1.3 && s.cdr > b.cdr },
  coldFreeze: { home: ['mystes', 'rhapsode', 'agonist'], route: ['boreas.2', 'boreas.4', 'ks.demeterWinter'], ctx: { tags: ['spell', 'cold'] },
    check: (s, b) => s.inc.cold > b.inc.cold + 40 && s.ail.freeze.chance >= 25 && s.ail.chill.effect > b.ail.chill.effect && s.pen.cold > 0 },
  lightningShock: { home: ['mystes', 'agonist'], route: ['stolenThunder.2', 'stolenThunder.4', 'ks.thunderTithe'], ctx: { tags: ['spell', 'lightning'] },
    check: (s, b) => s.inc.lightning > b.inc.lightning + 20 && s.ail.shock.chance >= 20 && s.ail.shock.effect > 1.5 && s.costMult > 1 },
  ignite: { home: ['hierophant', 'mystes'], route: ['censer.2', 'censer.4', 'ks.pyreOeta'], ctx: { tags: ['spell', 'fire'] },
    check: (s, b) => s.ail.ignite.mult > b.ail.ignite.mult * 2 && s.ail.ignite.chance >= 35 && s.ail.ignite.dur > b.ail.ignite.dur },
  poison: { home: ['hunter', 'mystes'], route: ['hydraVenom.2', 'hydraVenom.4', 'ks.hydraBlood'], ctx: { tags: ['attack', 'styx'] },
    check: (s, b) => s.ail.poison.mult > b.ail.poison.mult * 1.8 && s.ail.poison.chance >= 35 },
  bleed: { home: ['hoplite', 'hunter'], route: ['flaying.2', 'flaying.4', 'ks.marsyas'], ctx: { tags: ['attack', 'physical'] },
    check: (s, b) => s.ail.bleed.mult > b.ail.bleed.mult * 1.8 && s.ail.bleed.chance >= 35 },
  witherDot: { home: ['hierophant', 'rhapsode'], route: ['styxOath.2', 'styxOath.4', 'lament.2', 'lament.4', 'ks.eurydiceLament'], ctx: { tags: ['spell', 'styx'] },
    check: (s, b) => s.inc.styx > b.inc.styx + 40 && s.ail.wither.effect > 1.5 && s.ail.wither.max > b.ail.wither.max && s.ail.poison.mult > b.ail.poison.mult },
  channel: { home: ['agonist', 'rhapsode', 'hierophant'], route: ['maenad.2', 'maenad.4', 'ks.unbrokenHymn'], ctx: { tags: ['channel', 'area'], conds: { channeling: true } },
    check: (s, b) => s.damageMore > 1.3 && s.takenMore > 1 && s.inc.phys > b.inc.phys },
  warcryCharges: { home: ['agonist', 'rhapsode'], route: ['laurels.2', 'laurels.4', 'ks.paeanVictory'], ctx: { tags: ['warcry', 'area', 'duration'] },
    check: (s, b) => s.cdr > b.cdr * 1.3 && s.duration > b.duration && s.charges.max.fury >= b.charges.max.fury + 3 && s.area > b.area },
  minion: { home: ['rhapsode', 'hierophant'], route: ['shades.2', 'shades.4', 'ks.shepherdShades'], ctx: { tags: ['minion'] },
    check: (s, b) => s.minion.damage > b.minion.damage * 1.5 && s.minion.extra >= 2 && s.maxLife < b.maxLife },
  totem: { home: ['hierophant', 'rhapsode'], route: ['herms.2', 'herms.4', 'ks.hermBound'], ctx: { tags: ['spell', 'totem', 'fire'] },
    check: (s, b) => s.totem.damage > b.totem.damage * 1.2 && s.totem.max >= b.totem.max + 2 && s.damageMore > 0.9 },
  auraHerald: { home: ['rhapsode', 'agonist', 'hierophant'], route: ['chorus.2', 'chorus.4', 'ks.manyVoices'], ctx: { tags: ['aura', 'area'] },
    check: (s, b) => s.reserveMult < b.reserveMult * 0.7 && s.heraldMore > 1 && s.heraldInc > 0 },
  curse: { home: ['rhapsode', 'hierophant'], route: ['crossroads.2', 'crossroads.4', 'ks.hekateCrown'], ctx: { tags: ['curse', 'spell', 'area'] },
    check: (s, b) => s.curseEffect > b.curseEffect * 1.3 && s.maxCurses === b.maxCurses + 1 && s.area > b.area },
};

const cost = (cls, a) => walk(cls, ARCHETYPES[a].route).length;

test('every archetype route works on the sheet of the skills it is for', () => {
  for (const [id, a] of Object.entries(ARCHETYPES)) {
    const alloc = walk(a.home[0], a.route);
    const base = computeSheet([], 40, a.ctx);
    const built = computeSheet(passiveSources(alloc), 40, a.ctx);
    assert.ok(a.check(built, base), `${id}: ${JSON.stringify({ inc: built.inc, more: built.damageMore, area: built.area })}`);
  }
});

test('the unarmed route only pays off without a weapon, and its mastery scales with level', () => {
  const alloc = walk('agonist', ARCHETYPES.unarmed.route);
  const tags = ARCHETYPES.unarmed.ctx.tags;
  const armed = computeSheet(passiveSources(alloc), 40, { tags, conds: { unarmed: false } });
  const bare = computeSheet(passiveSources(alloc), 40, ARCHETYPES.unarmed.ctx);
  assert.ok(bare.inc.phys > armed.inc.phys + 30 && armed.addAttack.phys === 0);
  const m = MASTERIES['spearpoint.m4'].mods;
  const at = level => computeSheet([m], level, { tags, conds: { unarmed: true }, counts: { levels: Math.floor(level / 5) } }).addAttack.phys;
  assert.ok(at(60) > at(20) && at(20) > 0 && at(99) <= 40);
});

test('every archetype (notables and keystone) is reachable from its home classes within a level-40 budget', () => {
  for (const [id, a] of Object.entries(ARCHETYPES)) {
    for (const cls of a.home) assert.ok(cost(cls, id) <= LEVEL_40, `${cls} → ${id}: ${cost(cls, id)} > ${LEVEL_40}`);
  }
});

test('every class has at least two full archetype routes within 20 points and three within a level-40 budget', () => {
  for (const cls of CLASSES) {
    const near = Object.keys(ARCHETYPES).filter(a => cost(cls, a) <= 20);
    const mid = Object.keys(ARCHETYPES).filter(a => cost(cls, a) <= LEVEL_40);
    assert.ok(near.length >= 2, `${cls}: only ${near.join(', ')} within 20`);
    assert.ok(mid.length >= 3, `${cls}: only ${mid.join(', ')} within ${LEVEL_40}`);
  }
});

test('a home class can pair two of its archetypes into one level-40 build', () => {
  const pairs = { hoplite: ['shieldBlock', 'strike'], hunter: ['bow', 'trap'], mystes: ['critTrigger', 'lightningShock'],
    agonist: ['strike', 'warcryCharges'], rhapsode: ['minion', 'auraHerald'], hierophant: ['ignite', 'totem'] };
  for (const [cls, [a, b]] of Object.entries(pairs)) {
    const n = walk(cls, [...ARCHETYPES[a].route, ...ARCHETYPES[b].route]).length;
    assert.ok(n <= LEVEL_40, `${cls}: ${a} + ${b} costs ${n}`);
  }
});

// ---------- dead stat keys ----------

/** Every .js file under a folder. */
function sources(dir) {
  return readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : p.endsWith('.js') ? [readFileSync(p, 'utf8')] : [];
  });
}
/** Game code that consumes the sheet (the UI and the sheet builder itself do not count). */
const GAME = [...sources('src/game'), readFileSync('src/systems/damage.js', 'utf8'), readFileSync('src/systems/loadout.js', 'utf8')].join('\n');

/** Families the game reads by name, as `sheet[form]` (skills/placed.js) or `sheet[caster.kind]` (skills/hits.js). */
const BY_FORM = ['totem', 'trap', 'mine', 'minion'];

test('placed and minion families are read through the caster form', () => {
  assert.ok(/sheet\[form\]/.test(GAME) && /sheet\[caster\.kind\]/.test(GAME));
});

function changedPaths(a, b, path = '', out = []) {
  if (typeof a !== 'object' || a === null) {
    if (JSON.stringify(a) !== JSON.stringify(b)) out.push(path);
    return out;
  }
  for (const k of Object.keys(a)) changedPaths(a[k], b && b[k], path ? `${path}.${k}` : k, out);
  return out;
}

test('every stat key the tree uses changes a sheet field the game reads', () => {
  const keys = new Set();
  for (const def of [...Object.values(PASSIVES).map(n => n.mods), ...Object.values(MASTERIES).map(m => m.mods)]) {
    for (const src of flattenSources([def])) for (const k of Object.keys(src.mods && typeof src.mods === 'object' ? src.mods : src)) keys.add(k);
  }
  // two floors: block below its cap (block itself shows) and above it (raising the cap shows)
  const floors = [{ armour: 100, evasion: 100, aegis: 100, block: 40 }, { block: 100 }];
  const ctx = { tags: ['attack', 'spell'] };
  for (const k of keys) {
    const mod = { [k]: k.startsWith('more') ? 20 : 5 };
    const paths = floors.flatMap(f => changedPaths(computeSheet([f, mod], 30, ctx), computeSheet([f], 30, ctx)));
    const read = paths.filter(p => new RegExp(`\\.${p.split('.')[0]}\\b`).test(GAME) || BY_FORM.includes(p.split('.')[0]));
    assert.ok(read.length > 0, `${k} only changes ${paths.join(', ') || 'nothing'}, which the game never reads`);
  }
});
