// Pure combat maths (docs/COMBAT.md): armour, evasion entropy, resistances and act penalties,
// block cap, charges in the sheet, crit, damage effectiveness, penetration, monster mitigation,
// ailment magnitudes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSheet } from '../src/systems/stats.js';
import { AILMENT, CAPS, CHARGES } from '../src/systems/combatConst.js';
import {
  ailmentMagnitude, armourDr, critChanceFor, entropyEvade, evadeChance, freezeDuration, mitigate, mitigateHit,
  monsterAccuracy, monsterArmour, playerRes, resPenalty, rollHit, skillMult,
} from '../src/systems/damage.js';

const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const NO_CRIT = () => 0.5; // variance exactly 1, crit roll 50

test('armour: DR = A / (A + 5·D), capped at 90% together with flat reduction', () => {
  assert.ok(near(armourDr(500, 100), 500 / 1000));
  assert.equal(armourDr(0, 100), 0);
  const s = computeSheet([{ armour: 1000 }]);
  assert.ok(near(mitigate(100, 'phys', s), 100 * (1 - 1000 / 1500)));
  assert.ok(mitigate(10, 'phys', s) / 10 < mitigate(1000, 'phys', s) / 1000, 'armour is better against small hits');
  const wall = computeSheet([{ armour: 1e9, physReduction: 50 }]);
  assert.ok(near(mitigate(100, 'phys', wall), 100 * (1 - CAPS.armourDr)), 'never more than 90%');
  const flatOnly = computeSheet([{ physReduction: 20 }]);
  assert.ok(near(mitigate(100, 'phys', flatOnly), 80));
});

test('evasion: a curve of accuracy against evasion, capped at 95%, attacks only', () => {
  assert.equal(evadeChance(0, 50), 0);
  const acc = monsterAccuracy(10);
  assert.ok(monsterAccuracy(20) > acc, 'accuracy grows with level');
  const a = evadeChance(500, acc), b = evadeChance(2000, acc);
  assert.ok(a > 0 && b > a && b <= CAPS.evade);
  assert.ok(near(a, 1 - 1.25 * acc / (acc + Math.pow(500 / 5, 0.9))));
  assert.equal(evadeChance(1e12, 1), CAPS.evade);
});

test('entropy evasion has no streaks: hits land on a fixed rhythm', () => {
  const state = { entropy: 0 };
  const results = Array.from({ length: 1000 }, () => entropyEvade(state, 0.75));
  const hits = results.filter(x => !x).length;
  assert.ok(Math.abs(hits - 250) <= 1, `hits ${hits}`);
  let run = 0, longest = 0;
  for (const evaded of results) { run = evaded ? run + 1 : 0; longest = Math.max(longest, run); }
  assert.ok(longest <= 3, `never more than 3 evades in a row at 75% (saw ${longest})`);
  assert.equal(entropyEvade({}, 0), false, 'no evasion, no evade');
});

test('resistances: per element, allRes feeds the elements not Styx, caps and max-res', () => {
  const s = computeSheet([{ allRes: 30, fireRes: 60, styxRes: 10 }]);
  assert.deepEqual([s.res.fire, s.res.cold, s.res.lightning, s.res.styx], [90, 30, 30, 10]);
  assert.equal(playerRes(s, 'fire'), CAPS.res, 'capped at 75');
  assert.equal(playerRes(s, 'phys'), 0);
  const raised = computeSheet([{ fireRes: 200, maxFireRes: 5, maxAllRes: 50 }]);
  assert.equal(raised.maxRes.fire, CAPS.resHard, 'never past 90');
  assert.equal(raised.maxRes.cold, CAPS.resHard);
  assert.equal(computeSheet([{ maxColdRes: 3 }]).maxRes.cold, 78);
  assert.equal(computeSheet([{ allRes: 500 }]).allRes, 75, 'the old allRes field stays clamped');
  assert.ok(near(mitigate(100, 'cold', s), 70));
});

test('campaign penalties: Act II −15, Act III and the Loom −30, Styx untouched', () => {
  assert.equal(resPenalty({ act: 1 }), 0);
  assert.equal(resPenalty({ act: 2 }), 15);
  assert.equal(resPenalty({ act: 3 }), 30);
  assert.equal(resPenalty({ act: 1, thread: {} }), 30, 'threads');
  assert.equal(resPenalty({ hub: true, act: 1 }), 30);
  assert.equal(resPenalty(null), 0);
  const s = computeSheet([{ allRes: 75, styxRes: 40 }]);
  assert.equal(playerRes(s, 'fire', resPenalty({ act: 2 })), 60);
  assert.equal(playerRes(s, 'styx', resPenalty({ act: 3 })), 40);
  assert.ok(near(mitigate(100, 'lightning', s, 30), 55));
  assert.equal(playerRes(computeSheet([]), 'fire', 30), -30, 'resistance can go negative');
});

test('block is capped at 75% unless max block raises it, never past 90%', () => {
  assert.equal(computeSheet([{ block: 200 }]).block, 75);
  assert.equal(computeSheet([{ block: 200, maxBlock: 5 }]).block, 80);
  assert.equal(computeSheet([{ block: 200, maxBlock: 50 }]).block, 90);
  assert.equal(computeSheet([{ block: 30 }]).block, 30);
});

test('aegis pool, recharge rate and delay come from the sheet', () => {
  const s = computeSheet([{ aegis: 100, incAegis: 50, moreAegis: 10 }]);
  assert.equal(s.maxAegis, Math.round(100 * 1.5 * 1.1));
  assert.ok(near(s.aegisRate, 1 / 3));
  assert.equal(s.aegisDelay, 4);
  const fast = computeSheet([{ aegisRecharge: 50, aegisStart: 100 }]);
  assert.ok(near(fast.aegisRate, 0.5) && near(fast.aegisDelay, 2));
});

test('charges are ordinary per-count modifiers folded into every sheet', () => {
  const none = computeSheet([]);
  const full = computeSheet([], 1, { counts: { fury: 3, insight: 3, resolve: 3 } });
  assert.ok(near(full.damageMore, 1 + 3 * CHARGES.fury.moreDamage / 100), 'a counted "more" scales its value');
  assert.ok(near(full.speed, 1 + 3 * CHARGES.fury.incSpeed / 100));
  assert.ok(full.critChance > none.critChance);
  assert.equal(full.physReduction, 3 * CHARGES.resolve.physReduction);
  assert.equal(full.res.fire, 3 * CHARGES.resolve.allRes);
  assert.deepEqual(full.charges.max, { fury: 3, insight: 3, resolve: 3 });
  const more = computeSheet([{ maxFury: 2, incChargeDuration: 50 }]);
  assert.equal(more.charges.max.fury, 5);
  assert.equal(more.charges.duration, 15);
});

test('crit: per-skill base chance scaled by increased crit; multiplier 150% base', () => {
  const s = computeSheet([{ critChance: 100, critFlat: 1 }]);
  assert.ok(near(critChanceFor(s, 8), 8 * 2 + 1));
  assert.equal(critChanceFor(s, undefined), s.critChance, 'no base: the sheet default');
  assert.equal(critChanceFor(computeSheet([{ critChance: 1e6 }]), 10), CAPS.crit);
  const crit = rollHit({ phys: 10 }, 1, computeSheet([]), 1, () => 0, 1, { baseCrit: 5 });
  assert.equal(crit.crit, true);
  assert.ok(near(crit.critMult, 1.5));
});

test('damage effectiveness scales every flat added damage; attacks add weapon damage, spells do not', () => {
  const s = computeSheet([{ addFire: 10, addColdToAttacks: 4, addLightningToSpells: 6 }], 1, { kind: 'attack' });
  const atk = rollHit({}, 0.5, s, 1, NO_CRIT, 1, { kind: 'attack', weapon: { phys: 20 } });
  assert.ok(near(atk.fire, 5) && near(atk.cold, 2) && near(atk.phys, 10) && near(atk.lightning, 0));
  const spell = rollHit({ fire: 10 }, 2, s, 3, NO_CRIT, 1, { kind: 'spell', weapon: { phys: 20 } });
  assert.ok(near(spell.phys, 0), 'spells ignore the weapon');
  assert.ok(near(spell.lightning, 12) && near(spell.fire, 10 * skillMult(3) + 20));
});

test('attack / spell scoped increases and speeds apply only to that kind', () => {
  const src = [{ incAttack: 50, incSpell: 20, incAttackSpeed: 10, incCastSpeed: 30 }];
  const atk = computeSheet(src, 1, { kind: 'attack' }), sp = computeSheet(src, 1, { tags: ['spell'] }), none = computeSheet(src);
  assert.deepEqual([atk.inc.fire, sp.inc.fire, none.inc.fire], [50, 20, 0]);
  assert.ok(near(atk.speed, 1.1) && near(sp.speed, 1.3) && near(none.speed, 1));
});

test('+levels by tag reach the sheet of a skill with that tag only', () => {
  const src = [{ levelFire: 2, levelMelee: 1, skillLevel: 1 }];
  assert.equal(computeSheet(src, 1, { tags: ['fire', 'spell'] }).skillLevel, 3);
  assert.equal(computeSheet(src, 1, { tags: ['fire', 'melee'] }).skillLevel, 4);
  assert.equal(computeSheet(src, 1, { tags: ['cold'] }).skillLevel, 1);
});

test('reservation efficiency divides what is reserved', () => {
  assert.ok(near(computeSheet([{ reserveEff: 25 }]).reserveMult, 1 / 1.25));
  assert.ok(near(computeSheet([{ moreReserve: 20, reserveEff: 20 }]).reserveMult, 1));
});

test('monster mitigation: resistances, penetration, curses, armour, armour penetration, divinity', () => {
  const hit = { phys: 100, fire: 100, cold: 0, lightning: 100, styx: 100, total: 400 };
  const target = { res: { fire: 50, cold: 0, lightning: 75, styx: 20 }, armour: 0 };
  let out = mitigateHit(hit, target);
  assert.deepEqual([out.phys, out.fire, out.lightning, out.styx].map(Math.round), [100, 50, 25, 80]);
  const pen = computeSheet([{ penFire: 20, penElemental: 10 }]);
  out = mitigateHit(hit, target, pen);
  assert.equal(Math.round(out.fire), 80, '50 − 30 penetration');
  out = mitigateHit(hit, { ...target, resDown: { fire: -25, cold: 0, lightning: 0, styx: 0 } });
  assert.equal(Math.round(out.fire), 75, 'a curse or exposure lowers it');
  out = mitigateHit(hit, { ...target, res: { ...target.res, fire: 300 } });
  assert.equal(Math.round(out.fire), 25, 'monsters cap at 75');
  out = mitigateHit({ phys: 100, total: 100 }, { armour: 500 });
  assert.ok(near(out.phys, 100 * (1 - 500 / 1000)));
  out = mitigateHit({ phys: 100, total: 100 }, { armour: 500 }, computeSheet([{ armourPen: 100 }]));
  assert.ok(near(out.phys, 100));
  out = mitigateHit({ phys: 100, styx: 100, total: 200 }, { divine: true });
  assert.ok(near(out.phys, 75) && near(out.styx, 100));
  assert.ok(monsterArmour(2, 30) > monsterArmour(2, 1) && monsterArmour(0, 30) === 0);
});

test('ailment magnitudes: shock and chill scale with the hit, floored and capped; freeze needs a big hit', () => {
  const small = ailmentMagnitude(AILMENT.shock, 1, 1000), big = ailmentMagnitude(AILMENT.shock, 400, 1000);
  assert.equal(small, AILMENT.shock.min);
  assert.ok(big > small && big <= AILMENT.shock.max);
  assert.equal(ailmentMagnitude(AILMENT.shock, 1e9, 1), 0.5, 'shock: at most 50% more damage taken');
  assert.equal(ailmentMagnitude(AILMENT.chill, 1e9, 1), AILMENT.chill.max);
  assert.ok(ailmentMagnitude(AILMENT.shock, 100, 1000, 2) > ailmentMagnitude(AILMENT.shock, 100, 1000));
  assert.equal(freezeDuration(1, 1000), 0, 'a scratch does not freeze');
  assert.ok(freezeDuration(200, 1000) > 0 && freezeDuration(1e9, 1) === AILMENT.freeze.max);
});

test('damage over time multipliers: incDot, per-ailment inc/more and the DoT multiplier', () => {
  const s = computeSheet([{ incDot: 20, incIgnite: 30, moreIgnite: 10, fireDotMulti: 15, dotMulti: 5, incBleedDuration: 50, poisonChance: 40 }]);
  assert.ok(near(s.ail.ignite.mult, 1.5 * 1.1 * 1.2));
  assert.ok(near(s.ail.bleed.mult, 1.2 * 1.05));
  assert.ok(near(s.ail.bleed.dur, 1.5));
  assert.equal(s.ail.poison.chance, 40);
  assert.equal(s.igniteMult, s.ail.ignite.mult, 'legacy field kept');
});
