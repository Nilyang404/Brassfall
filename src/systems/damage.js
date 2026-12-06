// Pure damage maths.
export const SKILL_GROWTH = 1.12;
export const DAMAGE_TYPES = ['phys', 'fire', 'lightning', 'cold', 'styx'];
export const skillMult = level => Math.pow(SKILL_GROWTH, Math.max(0, level - 1));

/**
 * Roll one hit of a skill.
 * @param base  {phys?, fire?, lightning?, cold?, styx?} level-1 base damage
 * @param eff   effectiveness of flat added damage
 * @param sheet computed stat sheet for the skill
 */
export function rollHit(base, eff, sheet, level, rng = Math.random, mult = 1) {
  const sm = skillMult(level);
  const raw = {};
  for (const t of DAMAGE_TYPES) raw[t] = (base[t] || 0) * sm + sheet.add[t] * eff;
  raw.fire += raw.phys * sheet.physAsFire / 100;
  raw.lightning += raw.phys * sheet.physAsLightning / 100;
  raw.styx += raw.phys * sheet.physAsStyx / 100;
  const variance = 0.85 + rng() * 0.3;
  const crit = rng() * 100 < sheet.critChance;
  const k = sheet.damageMore * mult * variance * (crit ? sheet.critMulti : 1);
  const hit = { total: 0, crit };
  for (const t of DAMAGE_TYPES) {
    hit[t] = raw[t] * Math.max(0, 1 + sheet.inc[t] / 100) * k;
    hit.total += hit[t];
  }
  return hit;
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

/** Experience for the next level. Grows with monster experience (1.13 per level) so the campaign's 30 levels of zones yield about 30 levels. */
export const xpToNext = level => Math.round(48 * level * Math.pow(1.13, level - 1));
