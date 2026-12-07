// Stat lines for the v0.4 combat keys (defence layers, ailments, charges, minion/totem/trap/mine
// families …), merged into STAT_TEXT by data/text.js. Same conventions as that file: every line is
// an English template passed through t(); zh-CN wording lives in locales/zh-CN/stats.js.
import { t } from '../core/i18n.js';

const signed = v => `${v >= 0 ? '+' : ''}${v}`;
const scaled = (up, down) => label => v => t(v >= 0 ? up : down, { v: Math.abs(v), label: t(label), key: label });
const inc = scaled('{v}% increased {label}', '{v}% reduced {label}');
const more = scaled('{v}% more {label}', '{v}% less {label}');
const flat = label => v => t('{v} {label}', { v: signed(v), label: t(label) });
const pct = label => v => t('{v}% {label}', { v: signed(v), label: t(label) });
const line = source => v => t(source, { v });
const counted = (one, many) => v => t(v === 1 ? one : many, { v });

const LEVEL_TAGS = ['Fire', 'Cold', 'Lightning', 'Physical', 'Styx', 'Melee', 'Projectile', 'Spell', 'Minion', 'Area'];

/** addPhysToAttacks … addStyxToSpells. Templates are written out so the i18n scan can see them. */
const ADDED = {
  addPhysToAttacks: 'Adds {v} Physical Damage to Attacks', addFireToAttacks: 'Adds {v} Fire Damage to Attacks',
  addColdToAttacks: 'Adds {v} Cold Damage to Attacks', addLightningToAttacks: 'Adds {v} Lightning Damage to Attacks',
  addStyxToAttacks: 'Adds {v} Styx Damage to Attacks',
  addPhysToSpells: 'Adds {v} Physical Damage to Spells', addFireToSpells: 'Adds {v} Fire Damage to Spells',
  addColdToSpells: 'Adds {v} Cold Damage to Spells', addLightningToSpells: 'Adds {v} Lightning Damage to Spells',
  addStyxToSpells: 'Adds {v} Styx Damage to Spells',
};
const LEVELS = {
  Fire: '+{v} to Level of all Fire Skills', Cold: '+{v} to Level of all Cold Skills',
  Lightning: '+{v} to Level of all Lightning Skills', Physical: '+{v} to Level of all Physical Skills',
  Styx: '+{v} to Level of all Styx Skills', Melee: '+{v} to Level of all Melee Skills',
  Projectile: '+{v} to Level of all Projectile Skills', Spell: '+{v} to Level of all Spell Skills',
  Minion: '+{v} to Level of all Minion Skills', Area: '+{v} to Level of all Area Skills',
};

const generated = () => {
  const out = {};
  for (const [key, src] of Object.entries(ADDED)) out[key] = line(src);
  for (const tag of LEVEL_TAGS) out[`level${tag}`] = line(LEVELS[tag]);
  return out;
};

export const COMBAT_TEXT = {
  // life, mana, recovery
  manaLeech: line('{v}% of Damage Leeched as Mana'),
  lifeOnBlock: flat('Life gained when you Block'),
  recoup: line('{v}% of Damage taken Recouped as Life'),
  flaskEffect: inc('Flask Effect'),
  flaskCharges: inc('Flask Charges gained'),
  maxFlasks: flat('to maximum Flask Charges'),
  // defence
  physReduction: pct('additional Physical Damage Reduction'),
  evasion: flat('to Evasion Rating'),
  incEvasion: inc('Evasion Rating'),
  block: pct('Chance to Block'),
  maxBlock: pct('to maximum Chance to Block'),
  aegis: flat('to maximum Aegis'),
  incAegis: inc('maximum Aegis'),
  moreAegis: more('maximum Aegis'),
  aegisRecharge: inc('Aegis Recharge Rate'),
  aegisStart: v => t(v >= 0 ? '{v}% faster start of Aegis Recharge' : '{v}% slower start of Aegis Recharge', { v: Math.abs(v) }),
  aegisStopsStyx: () => t('Styx Damage does not bypass Aegis'),
  fireRes: pct('to Fire Resistance'),
  coldRes: pct('to Cold Resistance'),
  lightningRes: pct('to Lightning Resistance'),
  styxRes: pct('to Styx Resistance'),
  maxFireRes: pct('to maximum Fire Resistance'),
  maxColdRes: pct('to maximum Cold Resistance'),
  maxLightningRes: pct('to maximum Lightning Resistance'),
  maxStyxRes: pct('to maximum Styx Resistance'),
  maxAllRes: pct('to all maximum Resistances'),
  ailmentAvoid: pct('chance to avoid Ailments'),
  // damage
  incElemental: inc('Elemental Damage'),
  incAttack: inc('Attack Damage'),
  incSpell: inc('Spell Damage'),
  physAsCold: line('Gain {v}% of Physical Damage as extra Cold'),
  penFire: line('Damage Penetrates {v}% Fire Resistance'),
  penCold: line('Damage Penetrates {v}% Cold Resistance'),
  penLightning: line('Damage Penetrates {v}% Lightning Resistance'),
  penStyx: line('Damage Penetrates {v}% Styx Resistance'),
  penElemental: line('Damage Penetrates {v}% Elemental Resistances'),
  armourPen: line('Hits ignore {v}% of enemy Armour'),
  fireExposure: line('{v}% chance to inflict Fire Exposure on Hit'),
  coldExposure: line('{v}% chance to inflict Cold Exposure on Hit'),
  lightningExposure: line('{v}% chance to inflict Lightning Exposure on Hit'),
  moreVsBleeding: more('Damage against Bleeding enemies'),
  moreVsPoisoned: more('Damage against Poisoned enemies'),
  moreVsChilled: more('Damage against Chilled enemies'),
  moreVsWithered: more('Damage against Withered enemies'),
  incAttackSpeed: inc('Attack Speed'),
  incCastSpeed: inc('Cast Speed'),
  ...generated(),
  // ailments and damage over time
  freezeChance: pct('chance to Freeze'),
  bleedChance: pct('chance to cause Bleeding'),
  poisonChance: pct('chance to Poison'),
  incDot: inc('Damage over Time'),
  moreDot: more('Damage over Time'),
  dotMulti: pct('to Damage over Time Multiplier'),
  fireDotMulti: pct('to Fire Damage over Time Multiplier'),
  physDotMulti: pct('to Physical Damage over Time Multiplier'),
  styxDotMulti: pct('to Styx Damage over Time Multiplier'),
  incBleed: inc('Bleeding Damage'),
  moreBleed: more('Bleeding Damage'),
  incPoison: inc('Poison Damage'),
  morePoison: more('Poison Damage'),
  incIgniteDuration: inc('Ignite Duration'),
  incBleedDuration: inc('Bleeding Duration'),
  incPoisonDuration: inc('Poison Duration'),
  incShockDuration: inc('Shock Duration'),
  incChillDuration: inc('Chill Duration'),
  incFreezeDuration: inc('Freeze Duration'),
  incAilmentDuration: inc('Duration of Ailments'),
  chillEffect: inc('Effect of Chill'),
  witherEffect: inc('Effect of Wither'),
  maxWither: flat('to maximum Wither stacks'),
  // charges
  maxFury: flat('to maximum Fury Charges'),
  maxInsight: flat('to maximum Insight Charges'),
  maxResolve: flat('to maximum Resolve Charges'),
  incChargeDuration: inc('Charge Duration'),
  furyOnKill: line('{v}% chance to gain a Fury Charge on Kill'),
  insightOnCrit: line('{v}% chance to gain an Insight Charge on Critical Strike'),
  resolveOnHurt: line('{v}% chance to gain a Resolve Charge when Hit'),
  resolveOnBlock: line('{v}% chance to gain a Resolve Charge when you Block'),
  // reservation, minions, totems, traps, mines, curses
  reserveEff: inc('Reservation Efficiency'),
  minionDamage: inc('Minion Damage'),
  moreMinionDamage: more('Minion Damage'),
  minionLife: inc('Minion maximum Life'),
  minionSpeed: inc('Minion Attack and Cast Speed'),
  minionMoveSpeed: inc('Minion Movement Speed'),
  maxMinions: flat('to maximum Minions'),
  totemDamage: inc('Totem Damage'),
  moreTotemDamage: more('Totem Damage'),
  totemLife: inc('Totem Life'),
  totemPlaceSpeed: inc('Totem Placement Speed'),
  maxTotems: flat('to maximum Totems'),
  trapDamage: inc('Trap Damage'),
  moreTrapDamage: more('Trap Damage'),
  mineDamage: inc('Mine Damage'),
  moreMineDamage: more('Mine Damage'),
  throwSpeed: inc('Trap and Mine Throwing Speed'),
  maxTraps: flat('to maximum Traps'),
  curseEffect: inc('Effect of your Curses'),
  maxCurses: counted('Enemies can have {v} additional Curse', 'Enemies can have {v} additional Curses'),
};
