// Unique item definitions. `mods` is any source shape understood by systems/stats.js:
// a plain bundle, a scoped source, or an array mixing both.
const tag = (t, mods) => ({ mods, tag: t });
const when = (cond, mods) => ({ mods, cond });
const per = (counter, max, mods) => ({ mods, per: counter, max });

/** Uniques that drop anywhere. */
export const UNIQUES = [
  { id: 'mainspringHeart', slot: 'ring', name: 'Mainspring Heart', mods: { moreHerald: 50, heraldArea: 30, incHerald: 30, life: 25 }, flavor: 'It still ticks. It has never been wound.' },
  { id: 'twinbarrel', slot: 'gloves', name: 'Twinbarrel Grips', mods: { projectiles: 2, moreDamage: -20, incSpeed: 10, armour: 40 }, flavor: 'Two answers to every question.' },
  { id: 'stormcoil', slot: 'ring', name: 'Stormcoil Loop', mods: { chain: 2, incLightning: 35, shockChance: 20, mana: 25 }, flavor: 'The current always finds another way.' },
  { id: 'cinderplate', slot: 'body', name: 'Cinderplate', mods: { physAsFire: 35, igniteChance: 25, life: 60, armour: 120 }, flavor: 'Quenched once. Never cooled.' },
  { id: 'flywheel', slot: 'boots', name: 'Flywheel Greaves', mods: { moveSpeed: 28, incCdr: 30, incSpeed: 8, life: 30 }, flavor: 'Stopping is the hard part.' },
  { id: 'overwound', slot: 'helm', name: 'Overwound Crown', mods: { critChance: 80, critMulti: 40, incLife: -10, armour: 60 }, flavor: 'One more turn of the key.' },
  { id: 'grandCaliber', slot: 'weapon', name: 'The Grand Caliber', mods: { addPhys: 14, incArea: 35, moreDamage: 20, incSpeed: -15 }, flavor: 'Subtlety was never in the blueprint.' },

  // weapons
  { id: 'undertakersRivet', slot: 'weapon', name: "The Undertaker's Rivet",
    mods: [{ addPhys: 10, corpseExplode: 35 }, per('recentKills', 8, { incArea: 6 })],
    flavor: 'Every coffin it closes opens another.' },
  { id: 'pilotLight', slot: 'weapon', name: 'Pilot Light',
    mods: { addFire: 12, igniteChance: 20, moreVsBurning: 25, igniteSpread: 1 },
    flavor: 'A small flame, kept for when a large one is wanted.' },
  { id: 'foremansArgument', slot: 'weapon', name: "Foreman's Argument",
    mods: [{ addPhys: 12, incSpeed: -12 }, tag('melee', { moreDamage: 30, incKnockback: 60, incArea: 20 })],
    flavor: 'He never raised his voice. He never had to.' },

  // helms
  { id: 'overseersMonocle', slot: 'helm', name: "Overseer's Monocle",
    mods: [{ maxSentries: 2, armour: 50 }, { mods: { incDamage: 10 }, tag: 'construct', per: 'sentries', max: 6 }],
    flavor: 'It watches the ones that do the watching.' },
  { id: 'idleGovernor', slot: 'helm', name: 'Idle Governor',
    mods: [{ mana: 40 }, when('still', { moreDamage: 25, critFlat: 3 }), when('moving', { moreDamage: -10 })],
    flavor: 'Hold still. Let the machine come to you.' },

  // body armour
  { id: 'bleedValve', slot: 'body', name: 'Bleed Valve Harness',
    mods: [{ bloodCost: 1, life: 80, lifeRegenPct: 2 }, per('missingLife', 8, { moreDamage: 5 })],
    flavor: 'The gauge reads in pints.' },
  { id: 'showroomCasing', slot: 'body', name: 'Showroom Casing',
    mods: [{ armour: 140, incLife: 8, allRes: -10 }, when('fullLife', { moreDamage: 30, moveSpeed: 10 })],
    flavor: 'Not a scratch on it. Keep it that way.' },
  { id: 'smokestackMantle', slot: 'body', name: 'Smokestack Mantle',
    mods: [{ dodge: 18, life: 40, incArmour: -50 }, when('moving', { dodge: 12 })],
    flavor: 'They aimed at where the smoke was.' },

  // gloves
  { id: 'sappersMitts', slot: 'gloves', name: "Sapper's Mitts",
    mods: [{ maxMines: 3, armour: 30 }, { mods: { moreDamage: 6 }, tag: 'construct', per: 'mines', max: 8 }],
    flavor: 'Count your fingers before. Count them after.' },
  { id: 'deadmansThrottle', slot: 'gloves', name: "Deadman's Throttle",
    mods: [{ life: 30 }, tag('channel', { moreSpeed: 25, incArea: 20 }), when('channeling', { leech: 1.5, moreTaken: -12 })],
    flavor: 'It only works while you hold on.' },
  { id: 'slaughterhouseHooks', slot: 'gloves', name: 'Slaughterhouse Hooks',
    mods: { cullThreshold: 15, moreVsLowLife: 30, lifeOnHit: 3, incSpeed: 8 },
    flavor: 'The line does not stop for the nearly dead.' },

  // boots
  { id: 'rollingStock', slot: 'boots', name: 'Rolling Stock',
    mods: [{ moveSpeed: 20, life: 30 }, when('moving', { moreDamage: 20, dodge: 10 }), when('still', { moreDamage: -15 })],
    flavor: 'Freight does not brake for anyone.' },
  { id: 'harrierTreads', slot: 'boots', name: 'Harrier Treads',
    mods: [{ moveSpeed: 15 }, per('recentKills', 10, { moveSpeed: 3, incSpeed: 2 }), tag('movement', { moreDamage: 35, incCdr: 40 })],
    flavor: 'The last thing they heard was the next thing coming.' },

  // rings
  { id: 'triumvirateSeal', slot: 'ring', name: 'Triumvirate Seal',
    mods: [{ moreReserve: -15, mana: 20 }, per('heralds', 3, { incDamage: 14, incArea: 6 })],
    flavor: 'Three voices, one verdict.' },
  { id: 'frayedMainspring', slot: 'ring', name: 'Frayed Mainspring',
    mods: [{ incLife: -8, allRes: 10 }, when('lowLife', { moreDamage: 35, incSpeed: 15, leech: 1.5 })],
    flavor: 'It runs fastest just before it snaps.' },
  { id: 'earthingBand', slot: 'ring', name: 'Earthing Band',
    mods: { incLightning: 25, shockChance: 15, shockEffect: 30, moreVsShocked: 20 },
    flavor: 'Everything is a path to ground if you insist.' },

  // amulets
  { id: 'ninthStroke', slot: 'amulet', name: 'The Ninth Stroke',
    mods: { skillLevel: 2, incDamage: 10, moreCost: 25 },
    flavor: 'The clock struck eight. Something else struck after.' },
  { id: 'wardenbreakerFob', slot: 'amulet', name: 'Wardenbreaker Fob',
    mods: { moreVsElite: 30, moreVsFullLife: 30, critMulti: 25, incRarity: 15 },
    flavor: 'A keepsake from the first one. A promise to the rest.' },
  { id: 'slowMatchLocket', slot: 'amulet', name: 'Slow Match Locket',
    mods: [{ incDuration: 40, incCdr: 15 }, tag('duration', { moreDamage: 25, incArea: 15 }), when('buffed', { incDamage: 30 })],
    flavor: 'Lit an hour ago. Due any moment.' },
  { id: 'daisyChainClasp', slot: 'amulet', name: 'Daisy-Chain Clasp',
    mods: [{ mana: 25 }, tag('chain', { chain: 2, moreDamage: 20, shockChance: 15 })],
    flavor: 'Each link certain it is the last.' },
];

/** League-exclusive uniques: never in the normal pool, only granted by rollLeagueUnique. */
export const LEAGUE_UNIQUES = [
  { id: 'titheTaker', league: 'rite', slot: 'amulet', name: 'Tithe-Taker', mods: { moreDamage: 30, leech: 2.5, lifeOnKill: 12, moreLife: -18 }, flavor: 'The rite asks for a tenth. It never says of what.' },
  { id: 'heldSecond', league: 'stasis', slot: 'boots', name: 'The Held Second', mods: { repeat: 1, incCdr: 45, moreSpeed: -12, mana: 40 }, flavor: 'Between the tick and the tock there is room to do it twice.' },
  { id: 'riftglassVisor', league: 'rift', slot: 'helm', name: 'Riftglass Visor', mods: { pierce: 3, incProjSpeed: 45, physAsLightning: 30, allRes: -15 }, flavor: 'Seen through the tear, everything is in the way of something else.' },
  { id: 'ichorShroud', league: 'undercroft', slot: 'body', name: 'Ichor Shroud', mods: { moreLife: 22, lifeRegenPct: 3, armour: 150, moveSpeed: -8 }, flavor: 'What seeps below does not die. It only gets heavier.' },
  { id: 'victorsKnuckle', league: 'gauntlet', slot: 'gloves', name: "Victor's Knuckle", mods: { moreSpeed: 20, critMulti: 45, addPhys: 8, moreCost: 40 }, flavor: 'No rounds. No bell. No second place.' },
  { id: 'lastFuse', league: 'demolition', slot: 'weapon', name: 'The Last Fuse', mods: { incArea: 60, moreIgnite: 60, addFire: 16, igniteChance: 30, incSpeed: -10 }, flavor: 'Measured twice. Lit once.' },
  { id: 'sporebloomBand', league: 'contagion', slot: 'ring', name: 'Sporebloom Band', mods: { chain: 1, heraldArea: 70, incIgnite: 50, lifeOnKill: 8, allRes: -10 }, flavor: 'One becomes two. Two becomes the room.' },
];
