// Essences (a guaranteed affix), seals (meta-crafts) and the Styx dip (corruption gamble).
import { weighted } from '../core/util.js';
import { CURRENCY, ESSENCE_IDS } from '../data/currency.js';
import { baseByName } from '../data/items/bases.js';
import {
  addRandomAffix, addableTypes, affixDef, limitsFor, openSlots, rollAffix, rollAffixSet, tiersForIlvl, weightFor,
} from './affixes.js';
import { affixName, isMeta, protectedAffixes, rebuild } from './craftKit.js';
import { implicitFor } from './loot.js';

// ── essences ──

/** The family an essence guarantees on this item, given the affixes it keeps, or null. */
function essenceFamily(id, item, keep) {
  const room = openSlots(keep, 'rare');
  for (const key of CURRENCY[id].families) {
    const def = affixDef(key);
    if (def && weightFor(def, item) > 0 && tiersForIlvl(def, item.ilvl).length
      && room[def.type] > 0 && !keep.some(a => a.key === key)) return def;
  }
  return null;
}

const essenceKeep = item => (item.rarity === 'rare' ? protectedAffixes(item) : []);

function essenceRecipe(id) {
  return {
    check: item => (item.rarity !== 'normal' && item.rarity !== 'rare' ? 'An essence works only on a normal or rare item.'
      : essenceFamily(id, item, essenceKeep(item)) ? null : 'This essence finds nothing to bind to on this item.'),
    run: (item, rng) => {
      const keep = essenceKeep(item);
      const def = essenceFamily(id, item, keep);
      const sure = rollAffix(def, item.ilvl, rng, { upper: true });
      const affixes = rollAffixSet(item, item.ilvl, 'rare', rng, { keep: [...keep, sure], min: 4 });
      return { item: rebuild(item, affixes, 'rare', rng), note: ['Remade as a rare item bound to "{name}".', { name: affixName(def.key) }] };
    },
  };
}

// ── seals ──

const SEAL_KEY = { prefix: 'sealPrefixes', suffix: 'sealSuffixes' };

function sealRecipe(kind) {
  const def = affixDef(SEAL_KEY[kind]);
  return {
    check: item => {
      if (item.rarity !== 'rare') return 'Only a rare item can be sealed.';
      if (item.affixes.some(isMeta)) return 'This item already bears a seal.';
      if (!item.affixes.some(a => a.type === kind)) return kind === 'prefix' ? 'This item has no prefix to seal.' : 'This item has no suffix to seal.';
      return openSlots(item.affixes, limitsFor(item))[def.type] > 0 ? null : 'The seal needs an open slot of the other kind.';
    },
    run: (item, rng) => {
      const seal = { key: def.key, val: 1, type: def.type, tier: 1 };
      return { item: rebuild(item, [...item.affixes, seal], item.rarity, rng), note: kind === 'prefix' ? 'The prefixes are sealed.' : 'The suffixes are sealed.' };
    },
  };
}

// ── Styx dip ──

const withMods = item => item.rarity === 'magic' || item.rarity === 'rare';

/** One affix beyond the item's cap, or null when nothing more can roll. */
function overCap(item, rng) {
  const lim = limitsFor(item);
  const raised = { prefix: lim.prefix + 1, suffix: lim.suffix + 1 };
  const types = addableTypes(item.affixes, item, item.ilvl, raised)
    .filter(type => openSlots(item.affixes, lim)[type] === 0);
  if (!types.length) return null;
  const type = types[Math.floor(rng() * types.length)];
  const affixes = addRandomAffix(item.affixes, item, item.ilvl, { ...lim, [type]: lim[type] + 1 }, rng, { type });
  return affixes ? { ...rebuild(item, affixes, item.rarity, rng), styx: type } : null;
}

// Each outcome returns { item, note } or null when it cannot apply (the next weight is then tried).
const STYX_OUTCOMES = [
  { w: 25, run: item => ({ item, note: 'The Styx closes over it. Nothing changes, and nothing ever will.' }) },
  { w: 25, run: item => ({ item: { ...item, styx: 'implicit', implicit: implicitFor(baseByName(item.base), 'implicit') }, note: 'Its implicit modifier swells with Styx-water.' }) },
  { w: 20, run: (item, rng) => {
    const grown = withMods(item) ? overCap(item, rng) : null;
    return grown ? { item: grown, note: 'It drank deep: one modifier more than it should hold.' } : null;
  } },
  { w: 15, run: (item, rng) => (withMods(item) ? { item: rebuild(item, rollAffixSet(item, item.ilvl, 'rare', rng, { min: 4 }), 'rare', rng), note: 'The current tore its modifiers away and gave it others.' } : null) },
  { w: 15, run: (item, rng) => (withMods(item) ? { item: rebuild(item, [], 'normal', rng), note: 'The Styx took everything it had.' } : null) },
];

const styxRecipe = {
  check: () => null,
  run: (item, rng) => {
    const pickOutcome = weighted(STYX_OUTCOMES, rng);
    const out = pickOutcome.run(item, rng) || STYX_OUTCOMES[0].run(item, rng);
    return { item: { ...out.item, corrupted: true }, note: out.note };
  },
};

export const SPECIAL_RECIPES = {
  ...Object.fromEntries(ESSENCE_IDS.map(id => [id, essenceRecipe(id)])),
  sealArchon: sealRecipe('prefix'),
  sealEphor: sealRecipe('suffix'),
  styxPhial: styxRecipe,
};

/** Crafts that may also touch uniques. */
export const UNIQUE_SAFE = ['styxPhial'];

