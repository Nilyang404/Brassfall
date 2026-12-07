// The combat rules running in the real game: Aegis, block, evasion, act penalties, player
// ailments, charges, events, monster ailments and the hit contract.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HUB } from '../src/data/zones.js';
import { createGame, enterZone, update } from '../src/game/game.js';
import { gainCharge, hitEnemy, hurtPlayer, inflictAilments, spendCharges, tickAilments, updateVitals } from '../src/game/combat.js';
import { on } from '../src/game/events.js';
import { spawnEnemy } from '../src/game/spawn.js';
import { newPlayer, recompute } from '../src/game/state.js';
import { gearConds, refreshConditions } from '../src/game/conditions.js';
import { BASES, WEAPON_CLASSES } from '../src/data/items/bases.js';
import { computeSheet } from '../src/systems/stats.js';
import { AILMENT } from '../src/systems/combatConst.js';
import { releaseInput } from './helpers/sim.js';

// the default class's dodge and armour, and the block a starting staff or shield grants, would blur exact numbers
const NEUTRAL = { dodge: -100, armour: -1e9, block: -100 };
const hit = (type, dmg, crit = false) => ({ phys: 0, fire: 0, lightning: 0, cold: 0, styx: 0, [type]: dmg, total: dmg, crit, critMult: crit ? 1.5 : 1 });

/** A game in the hub with a player whose sheet is replaced by `mods` (gear stand-ins). */
function arena(mods = [], zone = { act: 1 }) {
  releaseInput();
  const g = createGame(newPlayer());
  g.state = 'play';
  g.player.heralds = { bronze: false, storm: false, cinder: false };
  enterZone(g, HUB, { quiet: true });
  g.zone = { ...HUB, hub: false, ...zone };
  g.depth = 5;
  const p = g.player;
  p.buffs = [{ mods: [NEUTRAL, ...mods] }];
  recompute(p);
  p.life = p.sheet.maxLife;
  p.iframes = 0;
  updateVitals(g, 0);
  return g;
}

function quiet(e) { e.res = { fire: 0, cold: 0, lightning: 0, styx: 0 }; e.armour = 0; e.life = e.maxLife = 1e6; return e; }

test('Aegis takes hits first, Styx bypasses it, and it recharges after 4 s at a third per second', () => {
  const g = arena([{ aegis: 300 }]);
  const p = g.player;
  assert.equal(p.aegis, 300);
  const life = p.life;
  hurtPlayer(g, 100, 'phys', 'spell');
  assert.equal(p.life, life, 'life untouched');
  assert.equal(p.aegis, 200);
  p.iframes = 0;
  hurtPlayer(g, 50, 'styx', 'spell');
  assert.equal(p.aegis, 200, 'styx ignores the Aegis');
  assert.equal(p.life, life - 50);
  for (let i = 0; i < 60 * 3.9; i++) updateVitals(g, 1 / 60);
  assert.equal(p.aegis, 200, 'no recharge before the delay');
  for (let i = 0; i < 60 * 0.6; i++) updateVitals(g, 1 / 60);
  assert.ok(p.aegis > 230 && p.aegis < 270, `recharging at 100/s: ${p.aegis}`);
  for (let i = 0; i < 60 * 3; i++) updateVitals(g, 1 / 60);
  assert.equal(p.aegis, 300, 'full after about three seconds');
  const g2 = arena([{ aegis: 100, aegisStopsStyx: 1 }]);
  hurtPlayer(g2, 50, 'styx', 'spell');
  assert.equal(g2.player.aegis, 50, 'unless a rule stops Styx at the Aegis');
});

test('block negates whole hits at the capped chance and says so', () => {
  const g = arena([{ block: 200, lifeOnBlock: 3 }]) // +100 over NEUTRAL's −100;
  const p = g.player;
  assert.equal(p.sheet.block, 75);
  let blocks = 0, hurt = 0;
  on(g, 'block', () => blocks++);
  on(g, 'hurt', () => hurt++);
  for (let i = 0; i < 2000; i++) { p.iframes = 0; p.life = p.sheet.maxLife; hurtPlayer(g, 5, 'phys', 'attack'); }
  assert.ok(blocks > 1400 && blocks < 1600, `blocked ${blocks} of 2000`);
  assert.equal(blocks + hurt, 2000);
  assert.ok(g.time - p.lastBlock < 4);
});

test('evasion avoids attacks without streaks but never spells or damage over time', () => {
  const g = arena([{ evasion: 3000 }]);
  const p = g.player;
  let evades = 0;
  on(g, 'evade', () => evades++);
  for (let i = 0; i < 200; i++) { p.iframes = 0; p.life = p.sheet.maxLife; hurtPlayer(g, 5, 'phys', 'attack'); }
  assert.ok(evades > 20 && evades < 190, `evaded ${evades}`);
  evades = 0;
  for (let i = 0; i < 200; i++) { p.iframes = 0; p.life = p.sheet.maxLife; hurtPlayer(g, 5, 'fire', 'spell'); }
  assert.equal(evades, 0, 'spells cannot be evaded');
  p.life = p.sheet.maxLife;
  assert.ok(hurtPlayer(g, 5, 'phys', 'dot') > 0, 'nor damage over time');
});

test('resistances on the player, with the act penalty, and mixed hits', () => {
  const g1 = arena([{ allRes: 50 }], { act: 1 }), g3 = arena([{ allRes: 50 }], { act: 3 });
  assert.equal(hurtPlayer(g1, 100, 'fire', 'spell'), 50);
  assert.equal(hurtPlayer(g3, 100, 'fire', 'spell'), 80, 'Act III: −30%');
  const g = arena([{ allRes: 50, armour: 0 }]);
  assert.equal(hurtPlayer(g, 100, { phys: 0.5, cold: 0.5 }, 'spell'), 50 + 25, 'a mix is split by share');
  assert.equal(hurtPlayer(arena([]), 100, { fire: 3, styx: 1 }, 'spell'), 100, 'shares are normalised');
});

test('monster hits ignite, shock and chill the player; ailments tick and can be avoided', () => {
  const g = arena([]);
  const p = g.player;
  for (let i = 0; i < 40 && !(p.ail.ignite.t > 0); i++) { p.iframes = 0; p.life = p.sheet.maxLife; hurtPlayer(g, 20, 'fire', 'spell'); }
  assert.ok(p.ail.ignite.t > 0, 'ignited');
  const before = p.life;
  updateVitals(g, 1);
  assert.ok(p.life < before, 'the burn hurts with no further hits');
  for (let i = 0; i < 40 && !(p.ail.shock.t > 0); i++) { p.iframes = 0; p.life = p.sheet.maxLife; hurtPlayer(g, 20, 'lightning', 'spell'); }
  assert.ok(p.ail.shock.amt >= AILMENT.shock.min && p.ail.shock.amt <= AILMENT.shock.max);
  p.iframes = 0;
  p.life = p.sheet.maxLife;
  const shocked = hurtPlayer(g, 20, 'phys', 'spell');
  assert.ok(shocked > 20, 'shocked players take more');
  p.life = p.sheet.maxLife;
  p.iframes = 0;
  hurtPlayer(g, 5, 'cold', 'spell');
  assert.ok(p.chillT > 0);
  const immune = arena([{ ailmentAvoid: 100 }]);
  for (let i = 0; i < 40; i++) { immune.player.iframes = 0; immune.player.life = 1e6; hurtPlayer(immune, 20, 'fire', 'spell'); }
  assert.ok(!(immune.player.ail.ignite.t > 0), 'ailment avoidance');
});

test('charges: gained up to the maximum, expire together, reach the sheet and conditions', () => {
  const g = arena([]);
  const p = g.player;
  const speed = p.sheet.speed;
  for (let i = 0; i < 5; i++) gainCharge(g, 'fury');
  assert.equal(p.charges.fury, 3);
  refreshConditions(g, 1);
  assert.ok(p.sheet.speed > speed && p.conds.maxFury && p.counts.fury === 3);
  for (let i = 0; i < 60 * 9; i++) updateVitals(g, 1 / 60);
  assert.equal(p.charges.fury, 3);
  for (let i = 0; i < 60 * 1.2; i++) updateVitals(g, 1 / 60);
  assert.equal(p.charges.fury, 0, 'gone after 10 s');
  gainCharge(g, 'resolve', 2);
  assert.equal(spendCharges(g, 'resolve'), 2);
  assert.throws(() => gainCharge(g, 'rage'));
});

test('hitEnemy: mitigation, the hit contract and the hit / crit / kill events with their source', () => {
  const g = arena([]);
  const p = g.player;
  const e = quiet(spawnEnemy(g, 'satyr', p.x + 100, p.y));
  const seen = [];
  for (const type of ['hit', 'crit', 'kill']) on(g, type, (_, d) => seen.push([type, d.source, d.skillId, d.target === e]));
  const dealt = hitEnemy(g, e, hit('fire', 100, true), { quiet: true, source: 'totem', skillId: 'fireball' });
  assert.equal(dealt, 100);
  e.life = 1;
  hitEnemy(g, e, hit('phys', 10), { quiet: true, source: 'mine', skillId: 'x' });
  assert.deepEqual(seen, [
    ['hit', 'totem', 'fireball', true], ['crit', 'totem', 'fireball', true],
    ['hit', 'mine', 'x', true], ['kill', 'mine', 'x', true],
  ]);
  assert.equal(hitEnemy(g, e, hit('phys', 10)), 0, 'the dead take nothing');
  const armoured = spawnEnemy(g, 'petrified', p.x + 200, p.y);
  assert.ok(armoured.armour > 0 && armoured.res.fire > 0, 'profiles reach the monster');
  armoured.life = armoured.maxLife = 1e6;
  assert.ok(hitEnemy(g, armoured, hit('phys', 100), { quiet: true }) < 100);
});

test('the player recovers through leech (capped) and life on hit, and culls', () => {
  const g = arena([{ leech: 100, lifeOnHit: 2 }]);
  const p = g.player;
  const sheet = computeSheet([{ leech: 100, lifeOnHit: 2, cullThreshold: 20 }]);
  const e = quiet(spawnEnemy(g, 'satyr', p.x + 100, p.y));
  p.life = 10;
  hitEnemy(g, e, hit('phys', 1000), { quiet: true, sheet });
  assert.ok(Math.abs(p.life - (10 + p.sheet.maxLife * 0.1 + 2)) < 1e-6, `leech capped at 10% of life: ${p.life}`);
  const totemHit = p.life;
  hitEnemy(g, e, hit('phys', 1000), { quiet: true, sheet, source: 'totem' });
  assert.equal(p.life, totemHit, 'totems do not leech for you');
  e.life = e.maxLife * 0.19;
  hitEnemy(g, e, hit('phys', 1), { quiet: true, sheet });
  assert.ok(e.dead, 'culled');
});

test('monster ailments: ignite (strongest), bleed (more while moving), stacking poison, chill, freeze, shock', () => {
  const g = arena([]);
  const p = g.player;
  const sheet = computeSheet([{ igniteChance: 100, bleedChance: 100, poisonChance: 100, freezeChance: 100, shockChance: 100 }]);
  const e = quiet(spawnEnemy(g, 'satyr', p.x + 200, p.y));
  e.maxLife = 1000; e.life = 1000;
  hitEnemy(g, e, hit('fire', 100), { quiet: true, sheet });
  assert.ok(Math.abs(e.burn.dps - 100 * AILMENT.ignite.rate) < 1e-9);
  hitEnemy(g, e, hit('fire', 10), { quiet: true, sheet });
  assert.ok(Math.abs(e.burn.dps - 100 * AILMENT.ignite.rate) < 1e-9, 'a weaker ignite does not replace a stronger one');
  hitEnemy(g, e, { ...hit('phys', 100) }, { quiet: true, sheet });
  assert.ok(e.bleed && e.poison, 'physical hits bleed and poison');
  const p1 = e.poison.dps;
  hitEnemy(g, e, { ...hit('phys', 100) }, { quiet: true, sheet });
  assert.ok(e.poison.dps > p1 * 1.9 && e.poison.n === 2, 'poison stacks');
  const bleed = e.bleed.dps;
  e.burn = null; e.poison = null; e.wither = null; e.shock = 0;
  e.life = 1e6; e.mv = false; tickAilments(g, e, 1);
  const still = 1e6 - e.life;
  e.life = 1e6; e.mv = true; tickAilments(g, e, 1);
  assert.ok(Math.abs((1e6 - e.life) - still * AILMENT.bleed.moving) < 1e-6 && still >= bleed * 0.99, 'bleeding hurts more while moving');
  const cold = quiet(spawnEnemy(g, 'satyr', p.x + 250, p.y));
  cold.maxLife = 100; cold.life = 100;
  hitEnemy(g, cold, hit('cold', 30), { quiet: true, sheet });
  assert.ok(cold.chill > 0 && cold.freeze > 0, 'a big cold hit freezes');
  const zap = quiet(spawnEnemy(g, 'satyr', p.x + 250, p.y + 40));
  zap.maxLife = 100; zap.life = 100;
  hitEnemy(g, zap, hit('lightning', 30), { quiet: true, sheet });
  const shocked = zap.life;
  hitEnemy(g, zap, hit('phys', 10), { quiet: true });
  assert.ok(shocked - zap.life > 10, 'shocked monsters take more');
  assert.doesNotThrow(() => inflictAilments(zap, hit('fire', 5), hit('fire', 5), null));
});

test('gear conditions: holding a shield, two-handed weapons, dual wielding, unarmed; unknown bases are nothing', () => {
  const weapons = BASES.weapon, shield = BASES.offhand.find(b => b.cls === 'shield'), quiver = BASES.offhand.find(b => b.cls === 'quiver');
  const two = weapons.find(b => (b.hands || WEAPON_CLASSES[b.cls].hands) === 2), one = weapons.find(b => (b.hands || WEAPON_CLASSES[b.cls].hands) === 1);
  assert.ok(shield && two && one, 'the item data has shields and one- and two-handed weapons');
  const it = b => ({ base: b.name, slot: b.slot });
  assert.deepEqual(gearConds({ weapon: it(one), offhand: it(shield) }), { holdingShield: true, dualWielding: false, twoHanded: false, unarmed: false });
  assert.deepEqual(gearConds({ weapon: it(two), offhand: quiver ? it(quiver) : null }), { holdingShield: false, dualWielding: false, twoHanded: true, unarmed: false });
  assert.deepEqual(gearConds({ weapon: it(one), offhand: it(one) }), { holdingShield: false, dualWielding: true, twoHanded: false, unarmed: false });
  assert.deepEqual(gearConds({ weapon: { base: 'Nonexistent' }, offhand: { base: 'Nope' } }), { holdingShield: false, dualWielding: false, twoHanded: false, unarmed: false });
  assert.deepEqual(gearConds(null), { holdingShield: false, dualWielding: false, twoHanded: false, unarmed: true });
  assert.equal(gearConds({ weapon: null, offhand: it(shield) }).unarmed, true, 'no weapon is unarmed');
  const g = arena([]);
  g.player.equip = { ...g.player.equip, offhand: it(shield) };
  refreshConditions(g, 1);
  assert.equal(g.player.conds.holdingShield, true, 'read into the live context');
});

test('a player killed by damage over time dies cleanly', () => {
  const g = arena([]);
  const p = g.player;
  p.ail.poison.dps = p.sheet.maxLife * 10; p.ail.poison.t = 3;
  for (let i = 0; i < 60 && !p.dead; i++) update(g, 1 / 60);
  assert.equal(p.dead, true);
  assert.equal(g.state, 'dead');
  assert.equal(p.ail.poison.t, 0, 'ailments cleared on death');
});
