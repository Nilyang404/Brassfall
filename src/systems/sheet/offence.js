// Offensive half of the stat sheet: ailments, damage over time, penetration, and the minion,
// totem, trap and mine families. `g(key)` reads a summed stat, `mo(key)` a multiplied one.
import { AILMENT, DAMAGE_TYPES, RES_TYPES } from '../combatConst.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cap = s => s[0].toUpperCase() + s.slice(1);
const TYPE_NAME = { phys: 'Phys', fire: 'Fire', lightning: 'Lightning', cold: 'Cold', styx: 'Styx' };
const mult = (g, key) => Math.max(0, 1 + g(key) / 100);

/** Is this sheet being built for an attack or a spell? (`ctx.kind`, or the matching skill tag.) */
export function kindOf(ctx) {
  if (ctx.kind === 'attack' || ctx.kind === 'spell') return ctx.kind;
  const tags = ctx.tags || [];
  return tags.includes('spell') ? 'spell' : tags.includes('attack') ? 'attack' : null;
}

/** Flat added damage that only attacks or only spells receive. */
function addedBy(g, suffix) {
  const out = {};
  for (const t of DAMAGE_TYPES) out[t] = g(`add${TYPE_NAME[t]}To${suffix}`);
  return out;
}

/** One damaging ailment: chance, duration multiplier and total damage multiplier. */
function dotAilment(g, mo, name, type) {
  const N = cap(name);
  const multi = 1 + (g('dotMulti') + g(`${type}DotMulti`)) / 100;
  return {
    chance: clamp(g(`${name}Chance`), 0, 100),
    dur: Math.max(0.1, 1 + (g(`inc${N}Duration`) + g('incAilmentDuration')) / 100),
    mult: Math.max(0, 1 + (g('incDot') + g(`inc${N}`)) / 100) * mo(`more${N}`) * mo('moreDot') * Math.max(0, multi),
  };
}

function ailmentSheet(g, mo) {
  const dur = name => Math.max(0.1, 1 + (g(`inc${cap(name)}Duration`) + g('incAilmentDuration')) / 100);
  return {
    ignite: dotAilment(g, mo, 'ignite', 'fire'),
    bleed: dotAilment(g, mo, 'bleed', 'phys'),
    poison: dotAilment(g, mo, 'poison', 'styx'),
    shock: { chance: clamp(g('shockChance'), 0, 100), dur: dur('shock'), effect: mult(g, 'shockEffect') },
    chill: { dur: dur('chill'), effect: mult(g, 'chillEffect') },
    freeze: { chance: clamp(g('freezeChance'), 0, 100), dur: dur('freeze') },
    wither: { effect: mult(g, 'witherEffect'), max: Math.max(1, AILMENT.wither.max + Math.round(g('maxWither'))) },
  };
}

function penetration(g) {
  const pen = {};
  for (const t of RES_TYPES) pen[t] = g(`pen${cap(t)}`) + (t === 'styx' ? 0 : g('penElemental'));
  return pen;
}

/** Damage / life / count multipliers for things that fight on the player's behalf. */
function proxies(g, mo, maxMines) {
  const dmg = name => mult(g, `${name}Damage`) * mo(`more${cap(name)}Damage`);
  const throwSpeed = mult(g, 'throwSpeed');
  return {
    minion: { damage: dmg('minion'), life: mult(g, 'minionLife'), speed: mult(g, 'minionSpeed'), moveSpeed: mult(g, 'minionMoveSpeed'), extra: Math.round(g('maxMinions')) },
    totem: { damage: dmg('totem'), life: mult(g, 'totemLife'), max: Math.max(0, 1 + Math.round(g('maxTotems'))), placeSpeed: mult(g, 'totemPlaceSpeed') },
    trap: { damage: dmg('trap'), max: Math.max(1, 5 + Math.round(g('maxTraps'))), throwSpeed },
    mine: { damage: dmg('mine'), max: maxMines, throwSpeed },
  };
}

export function offenceSheet(g, mo, ctx, maxMines) {
  const ail = ailmentSheet(g, mo);
  return {
    kind: kindOf(ctx),
    // attack / spell only modifiers as written (the sheet of a skill of that kind folds them in)
    byKind: { attack: g('incAttack'), spell: g('incSpell'), attackSpeed: g('incAttackSpeed'), castSpeed: g('incCastSpeed') },
    // "+N to Level of all <tag> Skills" as written; a skill's sheet folds its own tags into skillLevel
    tagLevel: Object.fromEntries(LEVEL_TAGS.map(tag => [tag, g(`level${cap(tag)}`)])),
    critInc: g('critChance'),
    critFlat: g('critFlat'),
    addAttack: addedBy(g, 'Attacks'),
    addSpell: addedBy(g, 'Spells'),
    physAsCold: g('physAsCold'),
    pen: penetration(g),
    armourPen: clamp(g('armourPen'), 0, 100),
    exposure: { fire: clamp(g('fireExposure'), 0, 100), cold: clamp(g('coldExposure'), 0, 100), lightning: clamp(g('lightningExposure'), 0, 100) },
    ail,
    // legacy flat names, kept for callers that read them directly
    igniteChance: ail.ignite.chance,
    shockChance: ail.shock.chance,
    igniteMult: ail.ignite.mult,
    shockEffect: ail.shock.effect,
    manaLeech: g('manaLeech'),
    curseEffect: mult(g, 'curseEffect'),
    maxCurses: Math.max(1, 1 + Math.round(g('maxCurses'))),
    ...proxies(g, mo, maxMines),
  };
}

/** Skill levels granted by "+N to Level of all <tag> Skills" for the skill this sheet is for. */
export const LEVEL_TAGS = ['fire', 'cold', 'lightning', 'physical', 'styx', 'melee', 'projectile', 'spell', 'minion', 'area'];
export function tagLevels(g, ctx) {
  let n = 0;
  for (const tag of ctx.tags || []) if (LEVEL_TAGS.includes(tag)) n += g(`level${cap(tag)}`);
  return n;
}
