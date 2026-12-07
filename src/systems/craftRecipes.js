// The basic and league crafting recipes. check(item) returns a failure reason or null;
// run(item, rng) returns { item, note }. Reasons and notes are English sources (a note may be
// [source, params]); crafting.js translates them.
import { pick } from '../core/util.js';
import {
  AFFIX_LIMITS, addRandomAffix, addableTypes, affixDef, limitsFor, pickAffixDef, rollAffix, rollAffixSet, rollValue, tierDef,
} from './affixes.js';
import {
  ALL_FROZEN, NEEDS_MODS, NO_OPEN_SLOT, addOne, affixName, changeable, craftable, isMeta, keysOf, protectedAffixes,
  rebuild, replaceAffix, strippedRarity,
} from './craftKit.js';
import { t } from '../core/i18n.js';

const hasOpenSlot = item => addableTypes(item.affixes, item, item.ilvl, limitsFor(item)).length > 0;
const needsChangeable = item => (!craftable(item) ? NEEDS_MODS : changeable(item).length ? null : ALL_FROZEN);

/** Modifiers the rift can swap: changeable ones with at least one alternative of the same kind. */
const riftTargets = item => changeable(item).filter(a => pickAffixDef(item, item.ilvl, a.type, keysOf(item), () => 0) !== null);

const reroll = (item, rng, min = 0) => rollAffixSet(item, item.ilvl, item.rarity, rng, { keep: protectedAffixes(item), min });

export const BASIC_RECIPES = {
  castalia: {
    check: item => (item.rarity === 'normal' ? null : 'Only a normal item can be tempered.'),
    run: (item, rng) => ({ item: rebuild(item, rollAffixSet(item, item.ilvl, 'magic', rng), 'magic', rng), note: 'Tempered into a magic item.' }),
  },
  laurel: {
    check: item => (item.rarity === 'magic' ? null : 'Only a magic item can be crowned.'),
    run: (item, rng) => {
      const affixes = addRandomAffix(item.affixes, item, item.ilvl, 'rare', rng) || item.affixes;
      return { item: rebuild(item, affixes, 'rare', rng), note: 'Crowned as a rare item.' };
    },
  },
  knucklebone: {
    check: item => (!craftable(item) ? NEEDS_MODS : changeable(item).length || hasOpenSlot(item) ? null : ALL_FROZEN),
    run: (item, rng) => ({ item: rebuild(item, reroll(item, rng), item.rarity, rng), note: 'Every modifier rerolled.' }),
  },
  ambrosia: {
    check: item => (!craftable(item) ? NEEDS_MODS : hasOpenSlot(item) ? null : NO_OPEN_SLOT),
    run: (item, rng) => ({ item: addOne(item, rng), note: 'A modifier was bestowed.' }),
  },
  lethe: {
    check: item => (!craftable(item) ? 'There is nothing to strip from this item.' : changeable(item).length ? null : 'Only a frozen modifier remains.'),
    run: (item, rng) => {
      const keep = protectedAffixes(item);
      return { item: rebuild(item, keep, strippedRarity(item, keep), rng), note: keep.length ? 'Stripped to its frozen modifier.' : 'Stripped bare.' };
    },
  },
  themis: {
    check: needsChangeable,
    run: (item, rng) => {
      const free = new Set(changeable(item));
      const affixes = item.affixes.map(a => (free.has(a) ? { ...a, val: rollValue(affixDef(a.key), a.tier, rng) } : a));
      return { item: rebuild(item, affixes, item.rarity, rng), note: 'Values weighed anew.' };
    },
  },
  promethean: {
    check: item => (item.rarity === 'normal' ? null : 'Only a normal item can be kindled.'),
    run: (item, rng) => ({ item: rebuild(item, rollAffixSet(item, item.ilvl, 'rare', rng), 'rare', rng), note: 'Kindled into a rare item.' }),
  },
};

export const LEAGUE_RECIPES = {
  rite: {
    check: item => (!craftable(item) ? NEEDS_MODS
      : item.affixes.filter(a => !isMeta(a)).length < 2 ? 'The rite needs at least two modifiers: one to give, one to keep.'
        : changeable(item).length ? null : 'A frozen modifier cannot be sacrificed.'),
    run: (item, rng) => {
      const free = changeable(item);
      const victim = pick(free, rng);
      const affixes = item.affixes.filter(a => a !== victim)
        .map(a => (free.includes(a) ? { ...a, val: tierDef(affixDef(a.key), a.tier).hi } : a));
      return { item: rebuild(item, affixes, item.rarity, rng), note: ['Sacrificed "{name}"; the rest are perfected.', { name: affixName(victim.key) }] };
    },
  },
  stasis: {
    check: item => (!craftable(item) || !item.affixes.some(a => !isMeta(a)) ? NEEDS_MODS
      : item.affixes.some(a => a.locked) ? 'This item already holds a frozen modifier.' : null),
    run: (item, rng) => {
      const target = pick(item.affixes.filter(a => !isMeta(a)), rng);
      const affixes = replaceAffix(item, target, { ...target, locked: true });
      return { item: rebuild(item, affixes, item.rarity, rng), note: ['"{name}" is frozen in place.', { name: affixName(target.key) }] };
    },
  },
  rift: {
    check: item => (!craftable(item) ? NEEDS_MODS : riftTargets(item).length ? null : 'No modifier here can be exchanged.'),
    run: (item, rng) => {
      const target = pick(riftTargets(item), rng);
      const def = pickAffixDef(item, item.ilvl, target.type, keysOf(item), rng);
      const affixes = replaceAffix(item, target, rollAffix(def, item.ilvl, rng));
      return { item: rebuild(item, affixes, item.rarity, rng), note: ['"{from}" became "{to}".', { from: affixName(target.key), to: t(def.name) }] };
    },
  },
  undercroft: {
    check: item => (!craftable(item) ? NEEDS_MODS : changeable(item).some(a => a.tier > 1) ? null : 'Every modifier is already at its best tier.'),
    run: (item, rng) => {
      const pool = changeable(item).filter(a => a.tier > 1);
      const worst = Math.max(...pool.map(a => a.tier));
      const target = pick(pool.filter(a => a.tier === worst), rng);
      const tier = target.tier - 1;
      const affixes = replaceAffix(item, target, { ...target, tier, val: rollValue(affixDef(target.key), tier, rng) });
      return { item: rebuild(item, affixes, item.rarity, rng), note: ['"{name}" rose to tier {tier}.', { name: affixName(target.key), tier }] };
    },
  },
  gauntlet: {
    check: item => (!craftable(item) ? NEEDS_MODS : hasOpenSlot(item) ? null : NO_OPEN_SLOT),
    run: (item, rng) => ({ item: addOne(item, rng, { best: true }), note: 'A top-tier modifier was earned.' }),
  },
  demolition: {
    check: item => (item.rarity === 'normal' ? null : 'Only a normal item can be unearthed.'),
    run: (item, rng) => ({
      item: rebuild(item, rollAffixSet(item, item.ilvl, 'rare', rng, { min: 4 }), 'rare', rng), note: 'Unearthed as a rare item.',
    }),
  },
  contagion: {
    check: item => (!craftable(item) ? NEEDS_MODS : changeable(item).some(a => a.type === 'suffix') ? null : 'This item has no suffix to overgrow.'),
    run: (item, rng) => {
      const keep = new Set(protectedAffixes(item));
      let affixes = item.affixes.filter(a => (a.type === 'prefix' && !isMeta(a)) || keep.has(a));
      const kept = affixes.filter(a => a.type === 'suffix').length;
      const goal = Math.max(kept + 1, 1 + Math.floor(rng() * AFFIX_LIMITS[item.rarity].suffix));
      for (let n = kept; n < goal; n++) {
        const next = addRandomAffix(affixes, item, item.ilvl, item.rarity, rng, { type: 'suffix' });
        if (!next) break;
        affixes = next;
      }
      return { item: rebuild(item, affixes, item.rarity, rng), note: 'The suffixes were overgrown.' };
    },
  },
};
