// Pure damage maths: rolling hits, mitigation on both sides, avoidance and ailment magnitudes.
// Nothing here touches game state; formulas are documented in docs/COMBAT.md.
import { ACCURACY, ACT_PENALTY, AILMENT, CAPS, DAMAGE_TYPES, DIVINE_RESIST, MONSTER_ARMOUR } from './combatConst.js';

export { DAMAGE_TYPES };
export const SKILL_GROWTH = 1.12;
export const skillMult = level => Math.pow(SKILL_GROWTH, Math.max(0, level - 1));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const NONE = Object.freeze({});

/** Chance to crit for a skill whose own base chance is `baseCrit` (percent). */
export function critChanceFor(sheet, baseCrit) {
  if (baseCrit === undefined || baseCrit === null) return sheet.critChance;
  return clamp(baseCrit * (1 + (sheet.critInc || 0) / 100) + (sheet.critFlat || 0), 0, CAPS.crit);
}

/**
 * Roll one hit of a skill.
 * @param base  {phys?, fire?, lightning?, cold?, styx?} level-1 base damage (scaled by skill level)
 * @param eff   damage effectiveness: multiplies every flat added damage (sheet and weapon)
 * @param sheet the skill's stat sheet
 * @param opts  { kind: 'attack'|'spell', baseCrit: percent, weapon: {phys?, ...} flat weapon damage for attacks }
 * @returns { phys, fire, lightning, cold, styx, total, crit, critMult, kind }
 */
export function rollHit(base, eff, sheet, level, rng = Math.random, mult = 1, opts = NONE) {
  const sm = skillMult(level), kind = opts.kind || sheet.kind || null;
  const extra = kind === 'attack' ? sheet.addAttack : kind === 'spell' ? sheet.addSpell : null;
  const weapon = kind === 'attack' && opts.weapon ? opts.weapon : NONE;
  const raw = {};
  for (const t of DAMAGE_TYPES) {
    raw[t] = (base[t] || 0) * sm + (sheet.add[t] + (extra ? extra[t] : 0) + (weapon[t] || 0)) * eff;
  }
  raw.fire += raw.phys * sheet.physAsFire / 100;
  raw.lightning += raw.phys * sheet.physAsLightning / 100;
  raw.cold += raw.phys * (sheet.physAsCold || 0) / 100;
  raw.styx += raw.phys * sheet.physAsStyx / 100;
  const variance = 0.85 + rng() * 0.3;
  const crit = rng() * 100 < critChanceFor(sheet, opts.baseCrit);
  const critMult = crit ? sheet.critMulti : 1;
  const k = sheet.damageMore * mult * variance * critMult;
  const hit = { total: 0, crit, critMult, kind };
  for (const t of DAMAGE_TYPES) {
    hit[t] = raw[t] * Math.max(0, 1 + sheet.inc[t] / 100) * k;
    hit.total += hit[t];
  }
  return hit;
}

/** Share of a physical hit of `amount` that `armour` removes (before the cap). */
export const armourDr = (armour, amount) => (armour > 0 && amount > 0 ? armour / (armour + 5 * amount) : 0);

/** Elemental resistance lost in a zone: Act II −15, Act III and everything after it −30. */
export function resPenalty(zone) {
  if (!zone) return 0;
  if (zone.thread || zone.hub || zone.arena) return ACT_PENALTY[3];
  return ACT_PENALTY[zone.act] ?? ACT_PENALTY[3];
}

/** The player's effective resistance to a type, in percent, after the cap and the zone penalty. */
export function playerRes(sheet, type, penalty = 0) {
  if (type === 'phys') return 0;
  const lost = type === 'styx' ? 0 : penalty;
  return clamp(sheet.res[type] - lost, CAPS.resFloor, sheet.maxRes[type]);
}

/** Damage the player actually takes after armour / resistance. `penalty` comes from resPenalty. */
export function mitigate(amount, type, sheet, penalty = 0) {
  if (amount <= 0) return 0;
  if (type === 'phys') {
    const dr = armourDr(sheet.armour, amount) + (sheet.physReduction || 0) / 100;
    return amount * (1 - Math.min(CAPS.armourDr, dr));
  }
  return amount * (1 - playerRes(sheet, type, penalty) / 100);
}

// ── avoidance ──

/** Accuracy of a monster of this level (what the player's Evasion is measured against). */
export const monsterAccuracy = level => ACCURACY.base + ACCURACY.perLevel * Math.max(1, level);

/** Chance (0–1) that an attack with `accuracy` is evaded by `evasion`. */
export function evadeChance(evasion, accuracy) {
  if (evasion <= 0) return 0;
  const toHit = 1.25 * accuracy / (accuracy + Math.pow(evasion / 5, 0.9));
  return clamp(1 - toHit, 0, CAPS.evade);
}

/**
 * Entropy evasion: no streaks. `state.entropy` (0–100) gains the chance to be hit on every attack;
 * the attack lands when it reaches 100. Returns true when the attack is evaded.
 */
export function entropyEvade(state, chance, rng = Math.random) {
  if (chance <= 0) return false;
  if (!Number.isFinite(state.entropy)) state.entropy = rng() * 100;
  state.entropy += (1 - chance) * 100;
  if (state.entropy < 100) return true;
  state.entropy -= 100;
  return false;
}

// ── monster mitigation ──

const OUT = { phys: 0, fire: 0, lightning: 0, cold: 0, styx: 0, total: 0 };

/** Armour of a monster with `tier` plates at a level; grows as fast as skill damage does. */
export const monsterArmour = (tier, level) => (tier > 0 ? tier * MONSTER_ARMOUR * skillMult(level) : 0);

/** A monster's resistance to a type after auras, curses and the attacker's penetration. */
export function monsterRes(target, type, pen = 0) {
  const res = target.res ? target.res[type] || 0 : 0;
  const mod = (target.resUp || 0) + (target.resDown && type !== 'phys' ? target.resDown[type] || 0 : 0);
  return clamp(Math.min(CAPS.monsterRes, res + (type === 'phys' ? 0 : mod)) - pen, CAPS.resFloor, CAPS.monsterRes);
}

/**
 * A hit after the target's resistances, armour and divinity.
 * target: { res: {phys, fire, cold, lightning, styx}, armour, divine, resUp, resDown }
 * sheet (optional) supplies `pen` and `armourPen`.
 * Returns a shared scratch object { phys, fire, lightning, cold, styx, total }: read it before the next call.
 */
export function mitigateHit(hit, target, sheet = null) {
  const pen = sheet && sheet.pen, divine = target.divine ? 1 - DIVINE_RESIST : 1;
  OUT.total = 0;
  for (const t of DAMAGE_TYPES) {
    let d = hit[t] || 0;
    if (d > 0) {
      d *= 1 - monsterRes(target, t, pen && t !== 'phys' ? pen[t] : 0) / 100;
      if (t === 'phys') {
        const armour = (target.armour || 0) * (sheet ? 1 - (sheet.armourPen || 0) / 100 : 1);
        d *= 1 - Math.min(CAPS.armourDr, armourDr(armour, d));
      }
      if (t !== 'styx') d *= divine;
    }
    OUT[t] = d;
    OUT.total += d;
  }
  return OUT;
}

// ── ailment magnitudes ──

/** Chill or Shock strength for a hit of `damage` against `maxLife`: grows with the hit, floored and capped. */
export function ailmentMagnitude(spec, damage, maxLife, effect = 1) {
  if (damage <= 0 || maxLife <= 0) return 0;
  return clamp(AILMENT.scale * Math.pow(damage / maxLife, AILMENT.power) * effect, spec.min, spec.max);
}

/** Seconds a cold hit of `damage` freezes a target with `maxLife`; 0 when the hit is too small. */
export function freezeDuration(damage, maxLife, mult = 1) {
  const dur = AILMENT.freeze.perPct * (damage / maxLife) * 100 * mult;
  return dur < AILMENT.freeze.min ? 0 : Math.min(AILMENT.freeze.max, dur);
}

/** Experience for the next level. Grows with monster experience (1.13 per level) so the campaign's 30 levels of zones yield about 30 levels. */
export const xpToNext = level => Math.round(48 * level * Math.pow(1.13, level - 1));
