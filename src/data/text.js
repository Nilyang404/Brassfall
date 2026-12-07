// Human-readable modifier text, shared by items, passives and supports.
// Every line is an English template passed through t(); the zh-CN wording lives in
// locales/zh-CN/stats.js, keyed by the templates and labels written here.
import { t } from '../core/i18n.js';
import { COMBAT_TEXT } from './textCombat.js';
import { ITEM_TEXT } from './items/textItems.js';

const signed = v => `${v >= 0 ? '+' : ''}${v}`;
// `key` is the untranslated label, for locales that word a label differently per sentence.
const scaled = (up, down) => label => v => t(v >= 0 ? up : down, { v: Math.abs(v), label: t(label), key: label });
const inc = scaled('{v}% increased {label}', '{v}% reduced {label}');
const more = scaled('{v}% more {label}', '{v}% less {label}');
const flat = label => v => t('{v} {label}', { v: signed(v), label: t(label) });
const pct = label => v => t('{v}% {label}', { v: signed(v), label: t(label) });
/** A whole-sentence line with the value at {v}. */
const line = source => v => t(source, { v });
/** A line whose English noun is pluralised: `one` is used when the value is exactly 1. */
const counted = (one, many) => v => t(v === 1 ? one : many, { v });

export const STAT_TEXT = {
  life: flat('to maximum Life'),
  incLife: inc('maximum Life'),
  moreLife: more('maximum Life'),
  mana: flat('to maximum Mana'),
  incMana: inc('maximum Mana'),
  lifeRegen: line('Regenerate {v} Life per second'),
  lifeRegenPct: line('Regenerate {v}% of Life per second'),
  manaRegen: line('Regenerate {v} Mana per second'),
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
  addCold: line('Adds {v} Cold Damage'),
  addStyx: line('Adds {v} Styx Damage'),
  physAsStyx: line('Gain {v}% of Physical Damage as extra Styx'),
  addPhys: line('Adds {v} Physical Damage'),
  addFire: line('Adds {v} Fire Damage'),
  addLightning: line('Adds {v} Lightning Damage'),
  physAsFire: line('Gain {v}% of Physical Damage as extra Fire'),
  physAsLightning: line('Gain {v}% of Physical Damage as extra Lightning'),
  projectiles: counted('+{v} Projectile', '+{v} Projectiles'),
  pierce: counted('Projectiles Pierce {v} additional target', 'Projectiles Pierce {v} additional targets'),
  chain: counted('Skills Chain +{v} time', 'Skills Chain +{v} times'),
  repeat: counted('Skills repeat {v} additional time', 'Skills repeat {v} additional times'),
  incArea: inc('Area of Effect'),
  incProjSpeed: inc('Projectile Speed'),
  igniteChance: pct('chance to Ignite'),
  shockChance: pct('chance to Shock'),
  incIgnite: inc('Ignite Damage'),
  moreIgnite: more('Ignite Damage'),
  leech: line('{v}% of Damage Leeched as Life'),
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
  skillLevel: line('+{v} to Level of all Skills'),
  moreArea: more('Area of Effect'),
  incDuration: inc('Skill Effect Duration'),
  incKnockback: inc('Knockback'),
  igniteSpread: () => t('Ignites spread to nearby enemies when a Burning enemy dies'),
  shockEffect: inc('Effect of Shock'),
  lifeOnHit: flat('Life gained on Hit'),
  manaOnHit: flat('Mana gained on Hit'),
  cullThreshold: line('Hits kill enemies below {v}% Life'),
  corpseExplode: line('{v}% chance for enemies you kill to Explode'),
  bloodCost: () => t('Skills cost Life instead of Mana'),
  maxSentries: flat('to maximum Sentries'),
  maxMines: flat('to maximum Mines'),
  moreReserve: more('Mana Reserved by Heralds'),
  ...COMBAT_TEXT,
  ...ITEM_TEXT,
};

import { CONDITIONS, COUNTERS, flattenSources } from '../systems/stats.js';

const TAG_LABEL = { projectile: 'Projectile', area: 'Area', melee: 'Melee', chain: 'Chaining', channel: 'Channelled', construct: 'Construct', movement: 'Movement', buff: 'Buff', physical: 'Physical', fire: 'Fire', lightning: 'Lightning', duration: 'Duration', strike: 'Strike', slam: 'Slam',
  attack: 'Attack', minion: 'Minion', totem: 'Totem', trap: 'Trap', mine: 'Mine', bow: 'Bow', curse: 'Curse', trigger: 'Triggered', guard: 'Guard', aura: 'Aura' };

/** Lines for any source shape (plain, scoped, or nested arrays), with scope phrases appended. */
export function describeSources(def) {
  const lines = [];
  for (const src of flattenSources([def])) {
    if (!src.mods || typeof src.mods !== 'object') { lines.push(...describeMods(src)); continue; }
    const scopes = scopePhrases(src);
    for (const text of describeMods(src.mods)) lines.push(scopes.reduce(withScope, text));
  }
  return lines;
}

const withScope = (text, scope) => t('{line} {scope}', { line: text, scope });

/** The scope phrases of a scoped source, in the order English appends them: tag, condition, counter. */
function scopePhrases(src) {
  const tags = src.tag ? (Array.isArray(src.tag) ? src.tag : [src.tag]) : null;
  const cond = src.cond && (CONDITIONS[src.cond] || src.cond);
  return [
    tags && t('with {tags} skills', { tags: tags.map(tag => t(TAG_LABEL[tag] || tag)).join(t(' or ')) }),
    cond && t(src.not ? `unless ${cond.replace(/^(while|if) /, '')}` : cond),
    src.per && t(COUNTERS[src.per] || 'per ' + src.per) + (src.max ? t(' (up to {max})', { max: src.max }) : ''),
  ].filter(Boolean);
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
