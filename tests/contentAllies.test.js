// The Allies area: minions, the hearth herm and the apple mine, marks and curses, the shadow step,
// heralds and auras (docs/roster.json), and monsters turning on the player's allies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AURAS, HERALDS, RESERVATIONS, SKILLS } from '../src/data/skills/index.js';
import { CLASSES } from '../src/data/classes.js';
import { STAT_TEXT } from '../src/data/text.js';
import { COUNTERS, computeSheet, flattenSources } from '../src/systems/stats.js';
import { recompute } from '../src/game/state.js';
import { minionsOf, placedOf } from '../src/game/skills/index.js';
import { EXECUTE } from '../src/game/skills/executors/index.js';
import { makeCaster } from '../src/game/skills/casters.js';
import { allyTarget, catchProjectile, hurtAlly } from '../src/game/allyAggro.js';
import { killEnemy } from '../src/game/combat.js';
import { SKILL_VFX } from '../src/render3d/vfxSkills/index.js';
import { equipSkill, play, releaseInput, skillArena } from './helpers/sim.js';

const ROSTER = JSON.parse(readFileSync(new URL('../docs/roster.json', import.meta.url), 'utf8'));
const ACTIVES = ['spartoi', 'gegenes', 'hearthHerm', 'erisApple', 'helmOfHades', 'niobeCurse', 'persephoneWinter',
  'phalanx', 'houndCall', 'shadeChorus', 'stygianVow', 'frenzySong', 'evilEye'];
const RESERVED = ['bronze', 'storm', 'cinder', 'rime', 'ferryman', 'aresBanner', 'aegisHymn', 'talaria', 'hestiaHearth', 'kastalia', 'thunderAura'];
const rosterOf = id => [...ROSTER.actives, ...ROSTER.reservations].find(r => r.id === id);
const summonQ = (g, id, sockets = []) => { equipSkill(g, id, sockets, 'q'); play(g, 0.2, { tap: ['q'] }); };
const at = (s, x, y) => { s.x = x; s.y = y; };

test('allies: every roster active and reservation exists with its roster name, level, cost and kind', () => {
  for (const id of ACTIVES) {
    const r = rosterOf(id), s = SKILLS[id];
    assert.ok(s && r, id);
    assert.equal(s.name, r.name, `${id} name`);
    assert.equal(s.reqLevel, r.reqLevel, `${id} level`);
    assert.equal(s.cost, r.cost, `${id} cost`);
    assert.equal(s.kind, r.kind, `${id} kind`);
    assert.equal(typeof EXECUTE[s.type], 'function', `${id} executor`);
  }
  for (const id of RESERVED) {
    const r = rosterOf(id), d = RESERVATIONS[id];
    assert.ok(d && r, id);
    assert.equal(d.name, r.name, `${id} name`);
    assert.equal(d.reserve, r.reserve, `${id} reserve`);
    assert.equal(d.kind, r.kind, `${id} kind`);
  }
  assert.ok(!('gear' in RESERVATIONS), 'the steampunk herald id is gone');
  for (const c of Object.values(CLASSES)) assert.ok(c.heralds.every(h => Object.hasOwn(HERALDS, h)), c.id);
});

test('allies: reservation bundles use known stats and counters and reach the sheet; Kastalia grows with level', () => {
  for (const [id, r] of Object.entries(RESERVATIONS)) {
    for (const src of flattenSources([r.mods])) {
      const mods = src.mods && typeof src.mods === 'object' ? src.mods : src;
      for (const k of Object.keys(mods)) assert.equal(typeof STAT_TEXT[k], 'function', `${id}: ${k}`);
      if (src.per) assert.ok(Object.hasOwn(COUNTERS, src.per), `${id}: ${src.per}`);
    }
    assert.notDeepEqual(computeSheet([r.mods], 20, { tags: ['lightning', 'spell'], counts: { levels: 4 } }), computeSheet([], 20, { tags: ['lightning', 'spell'], counts: { levels: 4 } }), id);
  }
  const regen = lv => computeSheet([AURAS.kastalia.mods], lv * 5, { counts: { levels: lv } }).manaRegen - computeSheet([], lv * 5, { counts: { levels: lv } }).manaRegen;
  assert.ok(regen(6) > regen(1), 'more mana regeneration at higher level');
});

test('Sown Men: two per cast, at most six; they take blows with half your Armour', () => {
  const g = skillArena({ dist: 200 });
  for (let i = 0; i < 4; i++) { summonQ(g, 'spartoi'); play(g, 0.5); }
  const men = minionsOf(g).filter(s => s.skill === 'spartoi');
  assert.equal(men.length, 6);
  g.player.sheet = { ...g.player.sheet, armour: 2000 };
  const life = men[0].life, taken = hurtAlly(g, men[0], 100);
  assert.ok(taken < 100 && taken > 0 && men[0].life === life - taken, 'armour softened the blow');
  releaseInput();
});

test('Phalanx: three shields in a wall across the aim; they stop enemy projectiles unharmed', () => {
  // maps are random and a shield that would stand in rock is moved to open floor, which can
  // fold the wall in a corridor: try a few fresh arenas and require a straight wall in one
  const across = w => {
    const ys = w.map(s => s.y), xs = w.map(s => s.x);
    return Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs);
  };
  let g, wall;
  for (let attempt = 0; attempt < 6; attempt++) {
    g = skillArena({ dist: 260 });
    summonQ(g, 'phalanx');
    wall = minionsOf(g);
    assert.equal(wall.length, 3);
    if (across(wall)) break;
    releaseInput();
  }
  assert.ok(across(wall), 'the wall stands across an eastward aim');
  const s = wall[1], life = s.life;
  assert.equal(catchProjectile(g, { x: s.x, y: s.y, r: 7, dmg: 50, el: 'phys' }), true);
  assert.equal(s.life, life, 'a shield-bearer is not hurt by what it blocks');
  releaseInput();
});

test('Earthborn Guardian: one, permanent, and it lends you Armour while it stands', () => {
  const g = skillArena({ dist: 200, level: 20 });
  const before = g.player.sheet.armour + 100;
  g.player.buffs = [{ id: 'base', t: 999, mods: { armour: 100 } }];
  recompute(g.player);
  summonQ(g, 'gegenes');
  play(g, 0.3);
  const giant = minionsOf(g).find(s => s.skill === 'gegenes');
  assert.ok(giant && giant.t === Infinity, 'it stays');
  assert.ok(g.player.sheet.armour > before, 'the ward raised your armour');
  giant.life = 0;
  play(g, 1);
  assert.ok(!minionsOf(g).includes(giant));
  assert.ok(g.player.sheet.armour <= before + 1e-6, 'the ward ends with it');
  releaseInput();
});

test('Call the Pack: hounds go for the enemy you last hit', () => {
  const g = skillArena({ dist: 120, count: 3, free: false });
  summonQ(g, 'houndCall');
  const prey = g.enemies[2];
  g.prey = prey;
  play(g, 2.5);
  assert.ok(prey.life < prey.maxLife, 'the prey was bitten');
  assert.ok(g.listeners.hit.length > 0, 'the hit listener follows your blows');
  releaseInput();
});

test('curses: Niobe lowers elemental resistances, Persephone chills and lowers cold', () => {
  const g = skillArena({ dist: 200, count: 2 });
  equipSkill(g, 'niobeCurse');
  play(g, 0.6, { tap: ['lmb'] });
  const e = g.enemies[0];
  assert.ok(e.resDown.fire < 0 && e.resDown.cold < 0 && e.resDown.lightning < 0, 'all three elements');
  equipSkill(g, 'persephoneWinter');
  g.player.cds = {};
  play(g, 0.6, { tap: ['lmb'] });
  assert.ok(e.chill > 0 && e.chillAmt > 0, 'always chilled');
  assert.ok(e.resDown.cold <= -25 * 0.99, 'cold resistance lowered');
  releaseInput();
});

test('Stygian Vow: one marked enemy at a time; it cannot regenerate; its death resets the cooldown and heals', () => {
  const g = skillArena({ dist: 200, count: 2 });
  const [a, b] = g.enemies;
  a.regen = 0.03;
  equipSkill(g, 'stygianVow');
  g.mouseW.x = a.x; g.mouseW.y = a.y;
  play(g, 0.5, { tap: ['lmb'] });
  assert.equal(g.mark.e, a);
  assert.equal(a.regen, 0);
  assert.ok(a.takenUp > 1.2, 'it takes more damage');
  g.player.cds = {};
  g.mouseW.x = b.x; g.mouseW.y = b.y;
  play(g, 0.5, { tap: ['lmb'] });
  assert.equal(g.mark.e, b, 'the oath moved');
  play(g, 0.1);
  assert.equal(a.regen, 0.03, 'the first may heal again');
  assert.ok(a.takenUp < 1.01, 'and is no longer marked');
  g.player.cds = { stygianVow: 5 };
  g.player.life = g.player.sheet.maxLife * 0.5;
  b.life = 0;
  killEnemy(g, b);
  assert.equal(g.player.cds.stygianVow, 0, 'the cooldown is reset');
  assert.ok(g.player.life > g.player.sheet.maxLife * 0.5, 'and you recover life');
  releaseInput();
});

test('Herm of Hestia breathes fire from a single herm; Apple of Eris bursts louder along a chain', () => {
  const g = skillArena({ dist: 200 });
  equipSkill(g, 'hearthHerm');
  play(g, 0.8, { tap: ['lmb'] });
  play(g, 0.8, { tap: ['lmb'] });
  assert.equal(placedOf(g).filter(s => s.kind === 'totem').length, 1);
  play(g, 2);
  assert.ok(g.enemies[0].life < g.enemies[0].maxLife, 'the flame reached the enemy');
  const h = skillArena({ dist: 200 });
  equipSkill(h, 'erisApple');
  const e = h.enemies[0];
  const burst = () => { const c = makeCaster(h, 'mine', 'erisApple', { x: e.x, y: e.y }); const l = e.life; EXECUTE.appleBurst(h, c, SKILLS.erisApple, { x: e.x, y: e.y, ang: 0 }); return l - e.life; };
  const orig = Math.random;
  Math.random = () => 0.5; // same roll for every burst (no crit, mid variance)
  try {
    h.time = 10; const first = burst();
    h.time = 10.1; const second = burst();
    h.time = 20; const fresh = burst();
    assert.ok(second > first * 1.05, `the second in a chain is louder (${first} → ${second})`);
    assert.ok(Math.abs(fresh - first) < first * 0.02, 'a new chain starts over');
  } finally { Math.random = orig; }
});

test('Cap of Darkness: you blink, and monsters that were not hit lose track of you', () => {
  const g = skillArena({ dist: 260, count: 1, free: true, type: 'satyr' });
  const e = g.enemies[0];
  equipSkill(g, 'helmOfHades');
  g.mouseW.x = g.player.x - 100; g.mouseW.y = g.player.y;
  const x0 = g.player.x;
  play(g, 0.3, { tap: ['lmb'] });
  assert.ok(g.player.x < x0 - 50, 'blinked');
  assert.ok(g.player.unseen.until > g.time);
  const ex = e.x, ey = e.y;
  play(g, 0.8);
  assert.ok(Math.hypot(e.x - ex, e.y - ey) < 5, 'the monster held still: it cannot find you');
  releaseInput();
});

test('monster AI: a taunt sends monsters at the totem; monsters sometimes turn on minions; bosses do not', () => {
  const g = skillArena({ dist: 160, count: 1, free: true });
  const e = g.enemies[0];
  summonQ(g, 'spartoi');
  const s = minionsOf(g)[0];
  e.taunt = { x: s.x, y: s.y, until: g.time + 5, by: s };
  assert.equal(allyTarget(g, e, 500, 1 / 60), s, 'the taunt wins');
  e.taunt = null;
  at(s, e.x + 30, e.y);
  let turned = 0;
  for (let i = 0; i < 200; i++) { e.allyFocus = null; e.allyT = 0; e.state = 'idle'; if (allyTarget(g, e, 400, 1 / 60)) turned++; }
  assert.ok(turned > 40 && turned < 160, `sometimes (${turned} / 200)`);
  e.def = { ...e.def, ai: 'boss' };
  e.allyT = 0;
  assert.equal(allyTarget(g, e, 400, 1 / 60), null, 'bosses ignore allies');
  releaseInput();
});

test('monster AI: a monster fighting a minion wears its life down until it falls', () => {
  const g = skillArena({ dist: 140, count: 2, free: true, life: 1e7 });
  summonQ(g, 'phalanx');
  const wall = minionsOf(g);
  for (const e of g.enemies) e.taunt = { x: wall[0].x, y: wall[0].y, until: g.time + 60, by: wall[0] };
  g.player.iframes = 99;
  const life = wall[0].life;
  let hurt = false;
  for (let i = 0; i < 40 && minionsOf(g).includes(wall[0]); i++) { play(g, 0.25); hurt = hurt || wall[0].life < life; }
  assert.ok(hurt, 'the minion took damage');
  releaseInput();
});

test('heralds: Boreas shatters cold corpses, the Ferryman passes Styx afflictions on, Bronze bursts', () => {
  const g = skillArena({ dist: 200, count: 3, life: 1e6 });
  const [a, b, c] = g.enemies;
  at(b, a.x + 40, a.y); at(c, a.x - 40, a.y);
  g.player.heralds = { ...g.player.heralds, rime: true, ferryman: true, bronze: true };
  recompute(g.player);
  play(g, 1 / 60); // the ally listeners subscribe on the first frame
  a.chill = 2; a.chillAmt = 0.2;
  a.poison = { dps: 100, t: 3, n: 1 };
  a.life = 0;
  killEnemy(g, a);
  play(g, 0.3);
  assert.ok(b.life < b.maxLife && c.life < c.maxLife, 'the shatter and the burst hit the neighbours');
  assert.ok(b.chill > 0, 'and chilled them');
  assert.ok(b.poison && b.poison.dps > 0 && c.poison, 'the poison passed on');
  releaseInput();
});

test('Dithyramb: kills stretch it and grant Fury at most once a second', () => {
  const g = skillArena({ dist: 200, count: 3, life: 10 });
  equipSkill(g, 'frenzySong');
  play(g, 0.4, { tap: ['lmb'] });
  const buff = () => g.player.buffs.find(b => b.id === 'frenzySong');
  const t0 = buff().t;
  killEnemy(g, g.enemies[0]);
  killEnemy(g, g.enemies[1]);
  assert.ok(buff().t > t0 + 0.9, 'two kills, one second longer');
  assert.equal(g.player.charges.fury, 1, 'one Fury charge per second');
  releaseInput();
});

test('allies: every ally effect the game emits has a comic draw in the skill VFX registry', () => {
  const src = ['src/game/skills/minions.js', 'src/game/skills/allyEvents.js', 'src/game/skills/heralds.js', 'src/game/skills/executors/allies.js', 'src/game/skills/executors/buffs.js']
    .map(f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('\n');
  const kinds = [...new Set([...src.matchAll(/kind: '(ally\w+)'/g)].map(m => m[1]))];
  assert.ok(kinds.length >= 8, kinds.join());
  for (const k of kinds) assert.equal(typeof SKILL_VFX[k], 'function', k);
});
