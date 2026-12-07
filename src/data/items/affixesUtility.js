// Skill-shaping affix families (area, projectiles, cooldowns, durations, totems, traps, mines,
// reservation, curses) plus the meta-craft "seals", which never roll naturally.
import { G4, G5, P, S, fam } from './affixLadders.js';

export const UTILITY_AFFIXES = [
  fam('incProjDamage', P, 'Ballistic', { bow: 500, quiver: 500, wand: 300, gloves: 300, ring: 300 }, G5, [8, 14], [30, 42], { grants: ['incDamage'], tag: 'projectile' }),
  fam('incAreaDamage', P, 'Concussive', { mace: 500, staff: 500, sceptre: 300, amulet: 300, ring: 300 }, G5, [8, 14], [30, 42], { grants: ['incDamage'], tag: 'area' }),
  fam('incMeleeDamage', P, "Pugilist's", { melee: 500, gloves: 500, amulet: 300 }, G5, [8, 14], [30, 42], { grants: ['incDamage'], tag: 'melee' }),
  fam('incChannelDamage', P, 'Unrelenting', { weapon: 200, gloves: 300, ring: 200 }, G5, [10, 16], [34, 46], { grants: ['incDamage'], tag: 'channel' }),
  fam('totemDamage', P, "Herm-carver's", { sceptre: 500, mace: 300, staff: 300, amulet: 300, helm: 200 }, G5, [10, 14], [36, 40]),
  fam('trapDamage', P, 'Snaring', { bow: 300, dagger: 300, gloves: 300, belt: 300 }, G5, [10, 14], [36, 40]),
  fam('mineDamage', P, "Sapper's", { wand: 300, dagger: 300, helm: 300, belt: 300 }, G5, [10, 14], [36, 40]),
  fam('curseEffect', P, 'Baleful', { gloves: 300, helm: 300, focus: 300, amulet: 200 }, [12, 24, 36], [4, 6], [10, 12]),

  fam('incArea', S, 'of Reach', { amulet: 500, mace: 500, staff: 500, helm: 200 }, G5, [6, 10], [20, 26]),
  fam('incProjSpeed', S, 'of Flight', { bow: 1000, quiver: 1000, wand: 500 }, G5, [8, 14], [30, 42]),
  fam('pierce', S, 'of Piercing', { bow: 300, quiver: 300 }, [3, 18], [1, 1], [2, 2]),
  fam('projectiles', S, 'of Splitting', { bow: 100, quiver: 100 }, [24], [1, 1], [1, 1]),
  fam('incCdr', S, 'of Renewal', { boots: 500, helm: 500, amulet: 300 }, G5, [5, 8], [16, 20]),
  fam('incMoveCdr', S, 'of Hermes', { boots: 500 }, G5, [10, 15], [30, 40], { grants: ['incCdr'], tag: 'movement' }),
  fam('incDuration', S, 'of Persistence', { helm: 300, ring: 300, amulet: 300 }, G5, [6, 10], [22, 30]),
  fam('incHerald', S, 'of Heralding', { helm: 300, amulet: 300, ring: 300 }, G5, [10, 16], [32, 45]),
  fam('throwSpeed', S, 'of the Sling', { gloves: 500, belt: 300 }, G4, [6, 8], [16, 20]),
  fam('totemPlaceSpeed', S, 'of the Shrine', { belt: 300, boots: 300, gloves: 200 }, G4, [10, 14], [26, 30]),
  fam('totemLife', S, 'of Marble', { helm: 300, shield: 300, body: 300 }, G4, [8, 12], [26, 30]),
  fam('reserveEff', S, 'of Devotion', { helm: 300, amulet: 300, body: 200 }, [10, 24, 36], [4, 6], [12, 14]),
  fam('moreVsElite', S, 'of the Hunt', { weapon: 200, gloves: 200, amulet: 200 }, G5, [4, 6], [12, 16]),
];

/**
 * Meta-craft seals. A seal occupies one slot of the opposite kind and protects every affix of
 * its own kind from rerolls, strips and swaps; any craft that rerolls or strips also removes it.
 */
export const META_AFFIXES = [
  fam('sealPrefixes', S, "of the Ephor's Seal", {}, [1], [1, 1], [1, 1], { meta: 'prefix' }),
  fam('sealSuffixes', P, 'Archon-sealed', {}, [1], [1, 1], [1, 1], { meta: 'suffix' }),
];
