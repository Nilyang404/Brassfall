// Human-readable modifier text, shared by items, passives and supports.
const inc = label => v => `${Math.abs(v)}% ${v >= 0 ? 'increased' : 'reduced'} ${label}`;
const more = label => v => `${Math.abs(v)}% ${v >= 0 ? 'more' : 'less'} ${label}`;
const flat = label => v => `${v >= 0 ? '+' : ''}${v} ${label}`;
const pct = label => v => `${v >= 0 ? '+' : ''}${v}% ${label}`;

export const STAT_TEXT = {
  life: flat('to maximum Life'),
  incLife: inc('maximum Life'),
  moreLife: more('maximum Life'),
  mana: flat('to maximum Mana'),
  incMana: inc('maximum Mana'),
  lifeRegen: v => `Regenerate ${v} Life per second`,
  lifeRegenPct: v => `Regenerate ${v}% of Life per second`,
  manaRegen: v => `Regenerate ${v} Mana per second`,
  incManaRegen: inc('Mana Regeneration'),
  armour: flat('to Armour'),
  incArmour: inc('Armour'),
  allRes: pct('to Elemental Resistances'),
  moveSpeed: inc('Movement Speed'),
  incSpeed: inc('Skill Speed'),
  moreSpeed: more('Skill Speed'),
  critChance: inc('Critical Strike Chance'),
  critMulti: pct('to Critical Strike Multiplier'),
  incDamage: inc('Damage'),
  moreDamage: more('Skill Damage'),
  incPhys: inc('Physical Damage'),
  incFire: inc('Fire Damage'),
  incLightning: inc('Lightning Damage'),
  incCold: inc('Cold Damage'),
  incStyx: inc('Styx Damage'),
  addCold: v => `Adds ${v} Cold Damage`,
  addStyx: v => `Adds ${v} Styx Damage`,
  physAsStyx: v => `Gain ${v}% of Physical Damage as extra Styx`,
  addPhys: v => `Adds ${v} Physical Damage`,
  addFire: v => `Adds ${v} Fire Damage`,
  addLightning: v => `Adds ${v} Lightning Damage`,
  physAsFire: v => `Gain ${v}% of Physical Damage as extra Fire`,
  physAsLightning: v => `Gain ${v}% of Physical Damage as extra Lightning`,
  projectiles: v => `+${v} Projectile${v === 1 ? '' : 's'}`,
  pierce: v => `Projectiles Pierce ${v} additional target${v === 1 ? '' : 's'}`,
  chain: v => `Skills Chain +${v} time${v === 1 ? '' : 's'}`,
  repeat: v => `Skills repeat ${v} additional time${v === 1 ? '' : 's'}`,
  incArea: inc('Area of Effect'),
  incProjSpeed: inc('Projectile Speed'),
  igniteChance: pct('chance to Ignite'),
  shockChance: pct('chance to Shock'),
  incIgnite: inc('Ignite Damage'),
  moreIgnite: more('Ignite Damage'),
  leech: v => `${v}% of Damage Leeched as Life`,
  lifeOnKill: flat('Life gained on Kill'),
  manaOnKill: flat('Mana gained on Kill'),
  incCdr: inc('Cooldown Recovery'),
  moreCost: more('Mana Cost of Skills'),
  incHerald: inc('Herald Damage'),
  moreHerald: more('Herald Damage'),
  heraldArea: inc('Herald Area of Effect'),
  incRarity: inc('Rarity of Items found'),
  dodge: pct('chance to Dodge Hits'),
  moreTaken: more('Damage taken'),
  critFlat: pct('to Critical Strike Chance'),
  moreVsBurning: more('Damage against Burning enemies'),
  moreVsShocked: more('Damage against Shocked enemies'),
  moreVsElite: more('Damage against Rare and Boss enemies'),
  moreVsFullLife: more('Damage against enemies on Full Life'),
  moreVsLowLife: more('Damage against enemies on Low Life'),
  skillLevel: v => `+${v} to Level of all Skills`,
  moreArea: more('Area of Effect'),
  incDuration: inc('Skill Effect Duration'),
  incKnockback: inc('Knockback'),
  igniteSpread: () => 'Ignites spread to nearby enemies when a Burning enemy dies',
  shockEffect: inc('Effect of Shock'),
  lifeOnHit: flat('Life gained on Hit'),
  manaOnHit: flat('Mana gained on Hit'),
  cullThreshold: v => `Hits kill enemies below ${v}% Life`,
  corpseExplode: v => `${v}% chance for enemies you kill to Explode`,
  bloodCost: () => 'Skills cost Life instead of Mana',
  maxSentries: v => `${v >= 0 ? '+' : ''}${v} to maximum Sentries`,
  maxMines: v => `${v >= 0 ? '+' : ''}${v} to maximum Mines`,
  moreReserve: more('Mana Reserved by Heralds'),
};

import { CONDITIONS, COUNTERS, flattenSources } from '../systems/stats.js';

const TAG_LABEL = { projectile: 'Projectile', area: 'Area', melee: 'Melee', chain: 'Chaining', channel: 'Channelled', construct: 'Construct', movement: 'Movement', buff: 'Buff', physical: 'Physical', fire: 'Fire', lightning: 'Lightning', duration: 'Duration' };

/** Lines for any source shape (plain, scoped, or nested arrays), with scope phrases appended. */
export function describeSources(def) {
  const lines = [];
  for (const src of flattenSources([def])) {
    if (!src.mods || typeof src.mods !== 'object') { lines.push(...describeMods(src)); continue; }
    const tags = src.tag ? (Array.isArray(src.tag) ? src.tag : [src.tag]) : null;
    const scope = [
      tags && `with ${tags.map(t => TAG_LABEL[t] || t).join(' or ')} skills`,
      src.cond && (src.not ? `unless ${(CONDITIONS[src.cond] || src.cond).replace(/^(while|if) /, '')}` : CONDITIONS[src.cond] || src.cond),
      src.per && `${COUNTERS[src.per] || 'per ' + src.per}${src.max ? ` (up to ${src.max})` : ''}`,
    ].filter(Boolean).join(' ');
    for (const line of describeMods(src.mods)) lines.push(scope ? `${line} ${scope}` : line);
  }
  return lines;
}

// Stats where a positive value hurts; every other stat hurts when negative.
const HIGHER_IS_WORSE = new Set(['moreTaken', 'moreCost', 'moreReserve', 'bloodCost']);

/** True when a single modifier is a drawback (used to colour trade-offs in tooltips). */
export const isDrawback = (key, val) => (HIGHER_IS_WORSE.has(key) ? val > 0 : val < 0);

/** Like describeSources, but each line also says whether it is a drawback: [{ text, bad }]. */
export function sourceLines(def) {
  const out = [];
  for (const src of flattenSources([def])) {
    const mods = src.mods && typeof src.mods === 'object' ? src.mods : src;
    const texts = describeSources(src);
    Object.keys(mods).forEach((k, i) => out.push({ text: texts[i], bad: isDrawback(k, mods[k]) }));
  }
  return out;
}

export function describeMods(mods) {
  return Object.keys(mods).map(k => (STAT_TEXT[k] ? STAT_TEXT[k](mods[k]) : `${k}: ${mods[k]}`));
}
