// Pure damage maths.
export const SKILL_GROWTH = 1.12;
export const skillMult = level => Math.pow(SKILL_GROWTH, Math.max(0, level - 1));

/**
 * Roll one hit of a skill.
 * @param base  {phys?, fire?, lightning?} level-1 base damage
 * @param eff   effectiveness of flat added damage
 * @param sheet computed stat sheet for the skill
 */
export function rollHit(base, eff, sheet, level, rng = Math.random, mult = 1) {
  const sm = skillMult(level);
  let phys = (base.phys || 0) * sm + sheet.add.phys * eff;
  let fire = (base.fire || 0) * sm + sheet.add.fire * eff;
  let lightning = (base.lightning || 0) * sm + sheet.add.lightning * eff;
  fire += phys * sheet.physAsFire / 100;
  lightning += phys * sheet.physAsLightning / 100;
  const variance = 0.85 + rng() * 0.3;
  const crit = rng() * 100 < sheet.critChance;
  const k = sheet.damageMore * mult * variance * (crit ? sheet.critMulti : 1);
  phys *= Math.max(0, 1 + sheet.inc.phys / 100) * k;
  fire *= Math.max(0, 1 + sheet.inc.fire / 100) * k;
  lightning *= Math.max(0, 1 + sheet.inc.lightning / 100) * k;
  return { phys, fire, lightning, total: phys + fire + lightning, crit };
}

/** Damage the player actually takes after armour / resistance. */
export function mitigate(amount, type, sheet) {
  if (amount <= 0) return 0;
  if (type === 'phys') {
    const a = sheet.armour;
    return amount * (1 - Math.min(0.85, a / (a + 5 * amount)));
  }
  return amount * (1 - sheet.allRes / 100);
}

export const xpToNext = level => Math.round(28 * Math.pow(level, 1.7) + 20);
