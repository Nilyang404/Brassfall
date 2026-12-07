// Rule flags carried by uniques. Each is an ordinary stat key (value 1 = on) that the stat sheet
// collects into `sheet.flags`; the combat and skill code reads them. Each entry is the English
// line shown on the item. docs/ITEMS.md lists which system implements each one.
export const UNIQUE_FLAGS = {
  flagTotemsCastLinked: 'Totems also cast the first Spell linked to their skill',
  flagMinesChain: 'Detonating a Mine detonates every other Mine nearby',
  flagCritsShock: 'Critical Strikes always Shock',
  flagCritsPoison: 'Critical Strikes always Poison',
  flagLeechToAegis: 'Life Leech also recovers Aegis',
  flagMinionsExplode: 'Minions explode on death, dealing 15% of their Life as Fire Damage',
  flagMinionsLeech: 'Life Leeched by your Minions is also Leeched by you',
  flagEvadeSpells: 'Evasion also applies to Spells',
  flagChillAlways: 'Hits always Chill',
  flagBleedExplode: 'Bleeding enemies you kill explode for 10% of their Life as Physical Damage',
  flagCurseOnHit: 'Hits Curse enemies with your first Curse skill',
  flagChargesLinger: 'Your Charges do not expire',
  flagProjectilesReturn: 'Projectiles return to you',
  flagArrowsFork: 'Arrows Fork',
  flagMeleeSplash: 'Melee Strikes deal Splash Damage to nearby enemies',
  flagBlockRechargesAegis: 'Blocking a Hit starts Aegis recharge immediately',
  flagTrapsCluster: 'Traps are thrown in a cluster of three',
  flagTotemsTaunt: 'Totems Taunt nearby enemies',
  flagAegisCost: 'Skills cost Aegis instead of Mana while you have Aegis',
};

export const FLAG_KEYS = Object.keys(UNIQUE_FLAGS);

/** The flags a summed stat map turns on: { flagName: true } for every flag above zero. */
export function collectFlags(g) {
  const out = {};
  for (const k of FLAG_KEYS) if (g(k) > 0) out[k] = true;
  return out;
}
