// Defensive and utility-of-survival affix families: life, mana, the three defences (local to
// armour pieces), resistances, block, recovery, flasks and movement.
import { G3, G4, G5, G6, G7, G9, L11, P, RES, RES_W, S, fam } from './affixLadders.js';

const DUAL_RES = { ring: 1000, amulet: 500, belt: 1000, boots: 500, gloves: 500, helm: 500 };
const PURE_ONLY = fam => ({ ar_ev: 0, ar_ae: 0, ev_ae: 0, [fam]: 1000 });

export const DEFENCE_AFFIXES = [
  fam('life', P, 'Sturdy', { weapon: 0, focus: 0, default: 1000 }, L11, [3, 9], [100, 109]),
  fam('mana', P, 'Inspired', { ring: 1000, amulet: 1000, caster: 1000, armourPiece: 500 }, G9, [15, 19], [70, 74]),
  fam('aegisJewel', P, "Athena's", { ring: 1000, amulet: 1000, belt: 1000 }, [2, 5, 8, 11, 14, 16, 20, 23, 27, 32], [1, 3], [38, 43], { grants: ['aegis'] }),
  fam('incLife', P, 'Vital', { body: 500, amulet: 500, belt: 500, shield: 300 }, [8, 18, 28, 36], [3, 5], [11, 13]),

  // local defences: they raise the item's own base defence (see systems/itemStats.js)
  fam('localArmour', P, 'Plated', { ar: 1000 }, G9, [6, 10], [100, 130], { local: true }),
  fam('localIncArmour', P, 'Tempered', PURE_ONLY('ar'), G7, [15, 26], [100, 110], { local: true }),
  fam('localEvasion', P, 'Nimble', { ev: 1000 }, G9, [6, 10], [100, 130], { local: true }),
  fam('localIncEvasion', P, 'Elusive', PURE_ONLY('ev'), G7, [15, 26], [100, 110], { local: true }),
  fam('localAegis', P, 'Hallowed', { ae: 1000 }, G9, [3, 5], [40, 48], { local: true }),
  fam('localIncAegis', P, 'Consecrated', PURE_ONLY('ae'), G7, [15, 26], [100, 110], { local: true }),
  fam('localIncArEv', P, "Hoplite's", { ar_ev: 1000 }, G7, [15, 26], [100, 110], { local: true, grants: ['localIncArmour', 'localIncEvasion'] }),
  fam('localIncArAe', P, 'Priestly', { ar_ae: 1000 }, G7, [15, 26], [100, 110], { local: true, grants: ['localIncArmour', 'localIncAegis'] }),
  fam('localIncEvAe', P, 'Shadowed', { ev_ae: 1000 }, G7, [15, 26], [100, 110], { local: true, grants: ['localIncEvasion', 'localIncAegis'] }),

  // global defences from jewellery and belts
  fam('incArmour', P, 'Stalwart', { belt: 1000, amulet: 500 }, G5, [6, 10], [22, 26]),
  fam('incEvasion', P, 'Windswept', { amulet: 500, belt: 500, ring: 300 }, G5, [6, 10], [22, 26]),
  fam('incAegis', P, 'Blessed', { amulet: 1000, belt: 300, ring: 300 }, G5, [4, 6], [16, 20]),
  fam('moveSpeed', P, 'Winged', { boots: 1000 }, [1, 5, 13, 25, 34], [8, 10], [28, 30]),
  fam('flaskEffect', P, 'Brimming', { belt: 1000 }, [8, 20, 32], [4, 6], [12, 15]),

  // resistances
  fam('fireRes', S, 'of the Salamander', RES_W, RES, [6, 11], [46, 48]),
  fam('coldRes', S, 'of the Hyperboreans', RES_W, RES, [6, 11], [46, 48]),
  fam('lightningRes', S, 'of the Oak', RES_W, RES, [6, 11], [46, 48]),
  fam('styxRes', S, 'of the Ferry', { weapon: 0, armourPiece: 250, jewellery: 250, belt: 250, quiver: 250, focus: 250 }, [8, 17, 26, 35], [5, 10], [31, 35]),
  fam('allRes', S, 'of Warding', { jewellery: 1000, shield: 500, focus: 500 }, [5, 12, 20, 30, 38], [3, 5], [15, 16]),
  fam('fireColdRes', S, 'of the Seasons', DUAL_RES, [10, 20, 28, 36], [8, 10], [14, 16], { grants: ['fireRes', 'coldRes'] }),
  fam('fireLightningRes', S, 'of Etna', DUAL_RES, [10, 20, 28, 36], [8, 10], [14, 16], { grants: ['fireRes', 'lightningRes'] }),
  fam('coldLightningRes', S, 'of the Squall', DUAL_RES, [10, 20, 28, 36], [8, 10], [14, 16], { grants: ['coldRes', 'lightningRes'] }),
  fam('maxAllRes', S, 'of the Titans', { shield: 400, body: 200 }, [30, 38], [1, 1], [2, 2]),

  // block and recovery
  fam('blockChance', S, 'of the Phalanx', { shield: 1000, staff: 500 }, [10, 22, 34], [2, 3], [6, 8], { grants: ['block'] }),
  fam('lifeOnBlock', S, 'of the Shield-wall', { shield: 500 }, G4, [5, 10], [25, 35]),
  fam('aegisRecharge', S, 'of the Aegis', { ae: 500, amulet: 300, belt: 300 }, G4, [10, 15], [30, 40]),
  fam('ailmentAvoid', S, 'of Purity', { boots: 500, body: 300, shield: 300 }, G4, [6, 10], [20, 25]),
  fam('resolveOnHurt', S, 'of Defiance', { body: 300, belt: 300, shield: 300 }, G3, [5, 10], [20, 25]),
  fam('lifeRegen', S, 'of Mending', { ring: 1000, amulet: 1000, belt: 1000, body: 500, helm: 500, shield: 500 }, G7, [1, 2], [10, 14]),
  fam('incManaRegen', S, 'of the Wellspring', { ring: 1000, amulet: 1000, caster: 1000, helm: 500 }, G6, [10, 19], [60, 69]),
  fam('flaskCharges', S, 'of the Amphora', { belt: 1000 }, G4, [10, 15], [30, 40]),
  fam('incRarity', S, 'of Fortune', { ring: 1000, amulet: 1000, helm: 1000, boots: 500, gloves: 500 }, G5, [6, 10], [22, 26]),
  fam('lifeOnKill', S, 'of Spoils', { weapon: 1000, gloves: 1000, ring: 1000 }, G6, [2, 4], [16, 20]),
  fam('manaOnKill', S, 'of Recovery', { weapon: 1000, ring: 1000, amulet: 1000 }, G5, [1, 2], [7, 9]),
  fam('lifeOnHit', S, 'of Blooddrinking', { weapon: 1000, gloves: 1000, ring: 1000, quiver: 1000 }, G5, [1, 2], [6, 8]),
  fam('manaOnHit', S, 'of the Muse', { weapon: 500, ring: 500, amulet: 500 }, G3, [1, 1], [2, 3]),
  fam('leech', S, 'of the Leech', { weapon: 500, ring: 500, gloves: 500, amulet: 300, quiver: 300 }, [1, 10, 22], [0.3, 0.6], [1, 1.6], { dec: 1 }),
  fam('manaLeech', S, 'of the Lamia', { weapon: 300, ring: 500, gloves: 300 }, [1, 10, 22], [0.3, 0.6], [1, 1.6], { dec: 1 }),
];
