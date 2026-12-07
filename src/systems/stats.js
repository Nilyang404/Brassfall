// Pure stat aggregation. Every source of power (passives, ascendancies, items, supports,
// heralds, buffs) is a bundle of modifiers folded into one sheet by computeSheet.
//
// A source is one of:
//   { statKey: value, ... }                              unconditional
//   { mods: { statKey: value }, tag, cond, not, per, max }   scoped:
//       tag  – string or array: applies only to skills having any of these tags
//       cond – applies only while the named condition holds (`not: true` inverts it)
//       per  – value is multiplied by a counter (capped by `max`)
//   an array of the above (nested freely)
import { clamp } from '../core/util.js';
import { CAPS, CHARGES } from './combatConst.js';
import { defenceSheet } from './sheet/defence.js';
import { kindOf, offenceSheet, tagLevels } from './sheet/offence.js';
import { collectFlags } from '../data/items/flags.js';

export const BASE = {
  life: 90, lifePerLevel: 10, mana: 60, manaPerLevel: 3,
  lifeRegen: 1, manaRegen: 6, moveSpeed: 235, critChance: 5, critMulti: 150,
};

/** Conditions a scoped source may depend on, with the phrase used in tooltips. */
export const CONDITIONS = {
  lowLife: 'while on Low Life', fullLife: 'while on Full Life', lowMana: 'while on Low Mana',
  recentKill: 'if you have Killed Recently', recentHit: 'if you have been Hit Recently',
  channeling: 'while Channelling', moving: 'while moving', still: 'while stationary',
  buffed: 'while a Buff skill is active',
  hasAegis: 'while you have Aegis', fullAegis: 'while on Full Aegis',
  recentBlock: 'if you have Blocked Recently', recentEvade: 'if you have Evaded Recently',
  recentCrit: 'if you have dealt a Critical Strike Recently',
  maxFury: 'while at maximum Fury Charges', maxInsight: 'while at maximum Insight Charges',
  maxResolve: 'while at maximum Resolve Charges',
  ignited: 'while Ignited', chilled: 'while Chilled', shocked: 'while Shocked',
  bleeding: 'while Bleeding', poisoned: 'while Poisoned',
  // weapon style (passive tree); set by game/conditions.js from the equipped weapon and offhand
  holdingShield: 'while holding a Shield', dualWielding: 'while Dual Wielding', twoHanded: 'while wielding a Two-Handed Weapon',
  unarmed: 'while Unarmed',
};
/** Counters a scoped source may scale with. */
export const COUNTERS = {
  recentKills: 'per enemy Killed Recently', heralds: 'per active Herald', sentries: 'per active Sentry',
  mines: 'per armed Mine', missingLife: 'per 10% missing Life', levels: 'per 5 character levels',
  fury: 'per Fury Charge', insight: 'per Insight Charge', resolve: 'per Resolve Charge',
  totems: 'per active Totem', minions: 'per active Minion',
};
/** What each charge is worth: ordinary scoped sources, so they show up in every sheet. */
const CHARGE_SOURCES = CHARGES.kinds.map(kind => ({ mods: CHARGES[kind], per: kind }));
export const SKILL_TAGS = ['projectile', 'area', 'melee', 'chain', 'channel', 'construct', 'movement', 'buff', 'physical', 'fire', 'lightning', 'cold', 'styx', 'spell', 'song', 'warcry', 'duration',
  // skill engine v0.4 (docs/SKILLS.md): kinds and forms are tags too, so modifiers can scope on them
  'attack', 'minion', 'totem', 'trap', 'mine', 'bow', 'curse', 'trigger', 'guard', 'aura',
  // melee families scoped by the passive tree (data/tree)
  'strike', 'slam'];

/** Flatten nested arrays of sources and drop empties. */
export function flattenSources(list, out = []) {
  for (const s of list) {
    if (!s) continue;
    if (Array.isArray(s)) flattenSources(s, out); else out.push(s);
  }
  return out;
}

const isScoped = src => src.mods && typeof src.mods === 'object';

/** How many times a source applies in a context: 0 = not at all. */
export function sourceWeight(src, ctx = {}) {
  if (!isScoped(src)) return 1;
  if (src.tag) {
    if (!ctx.tags) return 0;
    const want = Array.isArray(src.tag) ? src.tag : [src.tag];
    if (!want.some(t => ctx.tags.includes(t))) return 0;
  }
  if (src.cond) {
    const on = !!(ctx.conds && ctx.conds[src.cond]);
    if (on === !!src.not) return 0;
  }
  if (src.per) {
    const n = Math.floor((ctx.counts && ctx.counts[src.per]) || 0);
    return Math.max(0, Math.min(src.max ?? Infinity, n));
  }
  return 1;
}

/** Sum flat/increased keys; multiply keys prefixed with "more". Returns a new object. */
export function sumMods(sources, ctx = {}) {
  const out = {};
  for (const src of flattenSources(sources)) {
    const n = sourceWeight(src, ctx);
    if (n <= 0) continue;
    const mods = isScoped(src) ? src.mods : src;
    for (const k of Object.keys(mods)) {
      const v = mods[k];
      if (typeof v !== 'number' || Number.isNaN(v)) continue;
      if (k.startsWith('more')) out[k] = (out[k] ?? 1) * Math.max(0, 1 + (v * n) / 100);
      else out[k] = (out[k] || 0) + v * n;
    }
  }
  return out;
}

/**
 * Fold sources into a stat sheet.
 * ctx: { tags: string[] (the skill's tags; omit for the character sheet), conds: {name: bool}, counts: {name: n} }
 */
export function computeSheet(sources, level = 1, ctx = {}) {
  const m = sumMods([sources, CHARGE_SOURCES], ctx);
  const g = k => m[k] || 0;
  const mo = k => m[k] ?? 1;
  const kind = kindOf(ctx);
  // modifiers that only attacks or only spells receive
  const kindInc = kind === 'spell' ? g('incSpell') : kind === 'attack' ? g('incAttack') : 0;
  const kindSpeed = kind === 'spell' ? g('incCastSpeed') : kind === 'attack' ? g('incAttackSpeed') : 0;
  const incAll = g('incDamage') + kindInc, incEle = incAll + g('incElemental');
  const maxMines = Math.max(1, 5 + Math.round(g('maxMines')));
  const maxLife = Math.max(1, Math.round(
    (BASE.life + BASE.lifePerLevel * (level - 1) + g('life')) * (1 + g('incLife') / 100) * mo('moreLife')));
  const maxMana = Math.max(1, Math.round(
    (BASE.mana + BASE.manaPerLevel * (level - 1) + g('mana')) * (1 + g('incMana') / 100)));
  return {
    maxLife,
    maxMana,
    lifeRegen: BASE.lifeRegen + g('lifeRegen') + maxLife * g('lifeRegenPct') / 100,
    manaRegen: (BASE.manaRegen + maxMana * 0.02 + g('manaRegen')) * (1 + g('incManaRegen') / 100),
    armour: Math.max(0, g('armour') * (1 + g('incArmour') / 100)),
    allRes: clamp(g('allRes'), -60, 75),
    dodge: clamp(g('dodge'), 0, CAPS.dodge),
    ...defenceSheet(g, mo),
    takenMore: mo('moreTaken'),
    moveSpeed: BASE.moveSpeed * Math.max(0.3, 1 + g('moveSpeed') / 100),
    speed: Math.max(0.2, 1 + (g('incSpeed') + kindSpeed) / 100) * mo('moreSpeed'),
    critChance: clamp(BASE.critChance * (1 + g('critChance') / 100) + g('critFlat'), 0, CAPS.crit),
    critMulti: (BASE.critMulti + g('critMulti')) / 100,
    damageMore: mo('moreDamage'),
    inc: {
      phys: incAll + g('incPhys'),
      fire: incEle + g('incFire'),
      lightning: incEle + g('incLightning'),
      cold: incEle + g('incCold'),
      styx: incAll + g('incStyx'),
    },
    add: { phys: g('addPhys'), fire: g('addFire'), lightning: g('addLightning'), cold: g('addCold'), styx: g('addStyx') },
    physAsFire: g('physAsFire'),
    physAsLightning: g('physAsLightning'),
    physAsStyx: g('physAsStyx'),
    // multipliers that depend on the target, applied when the hit lands
    vs: {
      burning: mo('moreVsBurning'), shocked: mo('moreVsShocked'), elite: mo('moreVsElite'),
      fullLife: mo('moreVsFullLife'), lowLife: mo('moreVsLowLife'),
      bleeding: mo('moreVsBleeding'), poisoned: mo('moreVsPoisoned'), chilled: mo('moreVsChilled'), withered: mo('moreVsWithered'),
    },
    skillLevel: Math.round(g('skillLevel') + tagLevels(g, ctx)),
    projectiles: Math.max(0, Math.round(g('projectiles'))),
    pierce: Math.max(0, Math.round(g('pierce'))),
    chain: Math.max(0, Math.round(g('chain'))),
    repeat: Math.max(0, Math.round(g('repeat'))),
    area: Math.max(0.2, 1 + g('incArea') / 100) * mo('moreArea'),
    projSpeed: Math.max(0.3, 1 + g('incProjSpeed') / 100),
    duration: Math.max(0.2, 1 + g('incDuration') / 100),
    knockback: Math.max(0, 1 + g('incKnockback') / 100),
    ...offenceSheet(g, mo, ctx, maxMines),
    igniteSpread: g('igniteSpread') > 0,
    leech: g('leech'),
    lifeOnHit: g('lifeOnHit'),
    manaOnHit: g('manaOnHit'),
    lifeOnKill: g('lifeOnKill'),
    manaOnKill: g('manaOnKill'),
    cull: clamp(g('cullThreshold'), 0, 40),
    corpseExplode: clamp(g('corpseExplode'), 0, 100),
    bloodCost: g('bloodCost') > 0,
    maxSentries: Math.max(1, 3 + Math.round(g('maxSentries'))),
    maxMines,
    cdr: Math.max(0.3, 1 + g('incCdr') / 100),
    costMult: mo('moreCost'),
    heraldInc: g('incHerald'),
    heraldMore: mo('moreHerald'),
    heraldArea: Math.max(0.2, 1 + (g('heraldArea') + g('incArea')) / 100),
    reserveMult: Math.max(0, mo('moreReserve')) / Math.max(0.1, 1 + g('reserveEff') / 100),
    rarity: g('incRarity'),
    flags: collectFlags(g),   // rule flags from uniques (data/items/flags.js)
  };
}

/** Radius multiplier for an area multiplier (area scales with r²). */
export const radiusOf = area => Math.sqrt(area);
