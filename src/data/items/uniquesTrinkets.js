// Unique gloves, boots, belts, rings and amulets, and the seven encounter-exclusive uniques.
import { per, tag, when } from './uniquesGear.js';

export const TRINKET_UNIQUES = [
  // gloves
  { id: 'trappersMitts', slot: 'gloves', base: 'Goatskin Hand Wraps', name: "Trapper's Mitts",
    mods: [{ maxMines: 3, flagMinesChain: 1 }, per('mines', 8, { mineDamage: 6 })], flavor: 'Count your fingers before. Count them after.' },
  { id: 'sisyphusGrip', slot: 'gloves', base: 'Bronze Gauntlets', name: "Sisyphus' Grip",
    mods: [{ life: 30 }, tag('channel', { moreSpeed: 25, incArea: 20 }), when('channeling', { leech: 1.5, moreTaken: -12 })], flavor: 'It only works while you hold on.' },
  { id: 'keresTalons', slot: 'gloves', base: 'Deerhide Hand Wraps', name: 'Keres Talons',
    mods: { cullThreshold: 15, moreVsLowLife: 30, lifeOnHit: 3, furyOnKill: 30 }, flavor: 'The Keres do not wait for the nearly dead.' },
  { id: 'dioscuriGrips', slot: 'gloves', base: 'Hoplite Bracers', name: 'Dioscuri Grips',
    mods: { projectiles: 2, moreDamage: -20, incSpeed: 10 }, flavor: 'Two answers to every question.' },
  { id: 'daedalusGloves', slot: 'gloves', base: 'Linen Mitts', name: "Daedalus' Gloves",
    mods: { maxTraps: 3, trapDamage: 30, throwSpeed: 20, flagTrapsCluster: 1 }, flavor: 'He built a labyrinth. A few snares were no trouble.' },

  // boots
  { id: 'phaethonsTreads', slot: 'boots', base: 'Bronze Greaves', name: "Phaethon's Treads",
    mods: [{ moveSpeed: 20, life: 30 }, when('moving', { moreDamage: 20, evasion: 100 }), when('still', { moreDamage: -15 })], flavor: 'The horses do not slow for anyone.' },
  { id: 'atalantasStride', slot: 'boots', base: 'Deerhide Endromides', name: "Atalanta's Stride",
    mods: [{ moveSpeed: 15 }, per('recentKills', 10, { moveSpeed: 3, incSpeed: 2 }), tag('movement', { moreDamage: 35, incCdr: 40 })], flavor: 'The last thing they heard was the next thing coming.' },
  { id: 'talaria', slot: 'boots', base: 'Linen Sandals', name: 'Talaria',
    mods: { moveSpeed: 28, incCdr: 30, furyOnKill: 25, maxFury: 1 }, flavor: 'Stopping is the hard part.' },
  { id: 'antaeusKnemides', slot: 'boots', base: 'Hoplite Knemides', name: "Antaeus' Knemides",
    mods: [{ physReduction: 6, moveSpeed: -5 }, when('still', { physReduction: 10, lifeRegenPct: 1 })], flavor: 'Keep your feet on the ground and nothing can lift you.' },

  // belts
  { id: 'hippolytasGirdle', slot: 'belt', base: 'Leather Zoster', name: "Hippolyta's Girdle",
    mods: { maxFury: 1, maxInsight: 1, maxResolve: 1, life: 40 }, flavor: 'Given freely. Taken by a hero. Paid for by a war.' },
  { id: 'dionysusSash', slot: 'belt', base: 'Silk Sash', name: "Dionysus' Sash",
    mods: { flaskEffect: 30, flaskCharges: 30, maxFlasks: 1 }, flavor: 'The cup is never empty for long.' },
  { id: 'lionbelt', slot: 'belt', base: 'Bronze Zoster', name: 'Belt of the Nemean Hide',
    mods: { resolveOnHurt: 50, armour: 150, flagChargesLinger: 1 }, flavor: 'No blade cut the lion. Nothing cuts the belt.' },

  // rings
  { id: 'orphicHeart', slot: 'ring', base: 'Copper Band', name: 'Orphic Heart',
    mods: { moreHerald: 50, heraldArea: 30, incHerald: 30, life: 25 }, flavor: 'It still sings. The singer is long in pieces.' },
  { id: 'keraunosLoop', slot: 'ring', base: 'Topaz Ring', name: 'Keraunos Loop',
    mods: { chain: 2, incLightning: 35, mana: 25, flagCritsShock: 1 }, flavor: 'The bolt always finds another way.' },
  { id: 'moiraiSeal', slot: 'ring', base: 'Signet Ring', name: 'Moirai Seal',
    mods: [{ moreReserve: -15, mana: 20 }, per('heralds', 3, { incDamage: 14, incArea: 6 })], flavor: 'Three sisters, one thread.' },
  { id: 'frayedThread', slot: 'ring', base: 'Gold Ring', name: 'Frayed Thread',
    mods: [{ incLife: -8, allRes: 10 }, when('lowLife', { moreDamage: 35, incSpeed: 15, leech: 1.5 })], flavor: 'It runs fastest just before the shears.' },
  { id: 'thunderersBand', slot: 'ring', base: 'Iron Band', name: "Thunderer's Band",
    mods: { incLightning: 25, shockChance: 15, shockEffect: 30, moreVsShocked: 20 }, flavor: 'Everything is a path for the bolt if you insist.' },

  // amulets
  { id: 'tenthMuse', slot: 'amulet', base: 'Votive Charm', name: 'The Tenth Muse',
    mods: { skillLevel: 2, incDamage: 10, moreCost: 25 }, flavor: 'Nine sang of the gods. The tenth sings their end.' },
  { id: 'godbreakerCharm', slot: 'amulet', base: 'Owl Pendant', name: 'Godbreaker Charm',
    mods: { moreVsElite: 30, moreVsFullLife: 30, critMulti: 25, incRarity: 15 }, flavor: 'A keepsake from the first one. A promise to the rest.' },
  { id: 'klepsydraLocket', slot: 'amulet', base: 'Amber Pendant', name: 'Klepsydra Locket',
    mods: [{ incDuration: 40, incCdr: 15 }, tag('duration', { moreDamage: 25, incArea: 15 }), when('buffed', { incDamage: 30 })], flavor: 'Filled an hour ago. Empty any moment.' },
  { id: 'adamantineClasp', slot: 'amulet', base: 'Lapis Pendant', name: 'Adamantine Clasp',
    mods: [{ mana: 25 }, tag('chain', { chain: 2, moreDamage: 20, shockChance: 15 })], flavor: 'Each link certain it is the last.' },
  { id: 'medusasGaze', slot: 'amulet', base: 'Gorgoneion', name: "Medusa's Gaze",
    mods: { freezeChance: 15, coldRes: 30, flagChillAlways: 1 }, flavor: 'Wear it facing out.' },
];

/** Encounter-exclusive uniques: never in the normal pool, only granted by rollLeagueUnique. */
export const LEAGUE_UNIQUE_DEFS = [
  { id: 'titheTaker', league: 'rite', slot: 'amulet', base: 'Votive Charm', name: 'Tithe-Taker',
    mods: { moreDamage: 30, leech: 2.5, lifeOnKill: 12, moreLife: -18 }, flavor: 'The rite asks for a tenth. It never says of what.' },
  { id: 'heldMoment', league: 'stasis', slot: 'boots', base: 'Linen Sandals', name: 'The Held Moment',
    mods: { repeat: 1, incCdr: 45, moreSpeed: -12, mana: 40 }, flavor: 'Between one grain and the next there is room to do it twice.' },
  { id: 'riftglassVisor', league: 'rift', slot: 'helm', base: 'Linen Circlet', name: 'Riftglass Visor',
    mods: { pierce: 3, incProjSpeed: 45, physAsLightning: 30, allRes: -15 }, flavor: 'Seen through the tear, everything is in the way of something else.' },
  { id: 'ichorShroud', league: 'undercroft', slot: 'body', base: 'Linen Chiton', name: 'Ichor Shroud',
    mods: { moreLife: 22, lifeRegenPct: 3, armour: 150, moveSpeed: -8 }, flavor: 'What seeps below does not die. It only gets heavier.' },
  { id: 'victorsKnuckle', league: 'gauntlet', slot: 'gloves', base: 'Bronze Gauntlets', name: "Victor's Knuckle",
    mods: { moreSpeed: 20, critMulti: 45, addPhysToAttacks: 8, moreCost: 40 }, flavor: 'No rounds. No rest. No second place.' },
  { id: 'meleagersBrand', league: 'demolition', slot: 'weapon', base: 'Pyre Brand', name: "Meleager's Brand", local: { localAttackSpeed: -10 },
    mods: { incArea: 60, moreIgnite: 60, addFireToSpells: 16, igniteChance: 30 }, flavor: 'His mother kept it from the fire. Then she did not.' },
  { id: 'sporebloomBand', league: 'contagion', slot: 'ring', base: 'Copper Band', name: 'Sporebloom Band',
    mods: { chain: 1, heraldArea: 70, incIgnite: 50, lifeOnKill: 8, allRes: -10 }, flavor: 'One becomes two. Two becomes the room.' },
];
