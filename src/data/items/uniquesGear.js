// Unique weapons, offhands, helms and body armour. Each one bends a rule rather than only adding
// numbers. Schema: { id, slot, base (a base name), name, mods (any stat-source shape, see
// systems/stats.js), local? (local stats applied to the base itself), flavor }.
export const tag = (t, mods) => ({ mods, tag: t });
export const when = (cond, mods) => ({ mods, cond });
export const per = (counter, max, mods) => ({ mods, per: counter, max });

export const GEAR_UNIQUES = [
  // weapons
  { id: 'ferrymansDue', slot: 'weapon', base: 'Bronze Mace', name: "The Ferryman's Due", local: { localIncPhys: 60 },
    mods: [{ corpseExplode: 35 }, per('recentKills', 8, { incArea: 6 })], flavor: 'Every grave it fills opens another.' },
  { id: 'fennelStalk', slot: 'weapon', base: 'Olive Staff', name: 'Fennel Stalk',
    mods: { addFireToSpells: 12, igniteChance: 20, moreVsBurning: 25, igniteSpread: 1 }, flavor: 'A small flame, kept for when a large one is wanted.' },
  { id: 'ajaxsArgument', slot: 'weapon', base: 'Oak Maul', name: "Ajax's Argument", local: { localIncPhys: 80 },
    mods: [tag('melee', { moreDamage: 30, incArea: 20 }), { incKnockback: 60 }], flavor: 'He never raised his voice. He never had to.' },
  { id: 'hundredHander', slot: 'weapon', base: 'Bronze Labrys', name: 'The Hundred-Hander', local: { localIncPhys: 100, localAttackSpeed: -15 },
    mods: { incArea: 35, moreDamage: 20, flagMeleeSplash: 1 }, flavor: 'Subtlety was never in the prophecy.' },
  { id: 'erebusFang', slot: 'weapon', base: 'Bronze Dagger', name: 'Fang of Erebus', local: { localCrit: 40 },
    mods: { critChance: 60, poisonChance: 20, flagCritsPoison: 1 }, flavor: 'The dark does not bite twice. It does not need to.' },
  { id: 'guidesKerykeion', slot: 'weapon', base: 'Bone Wand', name: "The Guide's Kerykeion",
    mods: { minionDamage: 30, levelMinion: 1, flagMinionsExplode: 1 }, flavor: 'Those it leads down do not come back whole.' },
  { id: 'apollosRecurve', slot: 'weapon', base: 'Cretan Bow', name: "Apollo's Recurve",
    mods: { incProjSpeed: 20, addFireToAttacks: 10, flagArrowsFork: 1 }, flavor: 'Plague or cure, the god is generous with both.' },
  { id: 'moonbow', slot: 'weapon', base: 'Scythian Bow', name: 'The Huntress Moon', local: { localAttackSpeed: 10 },
    mods: { pierce: 1, critChance: 30, flagProjectilesReturn: 1 }, flavor: 'What she looses, she gathers again.' },
  { id: 'peleusAsh', slot: 'weapon', base: 'Ash Spear', name: "Peleus' Ash", local: { localIncPhys: 50 },
    mods: { cullThreshold: 10, moreVsFullLife: 25, lifeOnHit: 4 }, flavor: 'Cut on Pelion. Handed down to a son with one weak heel.' },
  { id: 'keraunosRod', slot: 'weapon', base: 'Storm Sceptre', name: 'Keraunos Rod',
    mods: { maxTotems: 1, totemDamage: 30, flagTotemsCastLinked: 1 }, flavor: 'Set it in the earth and the sky answers on your behalf.' },
  { id: 'harmodiusBlade', slot: 'weapon', base: 'Iron Kopis', name: "Harmodius' Blade", local: { localAddPhys: 10 },
    mods: { bleedChance: 30, incBleed: 30, flagBleedExplode: 1 }, flavor: 'Hidden in myrtle. Remembered in song.' },

  // offhands
  { id: 'threeHundred', slot: 'offhand', base: 'Bronze Hoplon', name: 'Shield of the Three Hundred',
    mods: { block: 8, resolveOnBlock: 50, lifeOnBlock: 30, allRes: 10 }, flavor: 'Come back with it, or on it.' },
  { id: 'gorgonAegis', slot: 'offhand', base: 'Moon Disc', name: 'Gorgon-faced Disc',
    mods: { block: 5, incAegis: 40, flagBlockRechargesAegis: 1 }, flavor: 'They looked at the shield and forgot to look away.' },
  { id: 'orionsQuiver', slot: 'offhand', base: 'Hide Quiver', name: "Orion's Quiver",
    mods: { projectiles: 1, moreDamage: -15, addColdToAttacks: 10 }, flavor: 'He boasted he could hunt every beast. The beasts heard.' },
  { id: 'perseusMirror', slot: 'offhand', base: 'Bronze Mirror', name: "Perseus' Mirror",
    mods: { curseEffect: 20, maxCurses: 1, flagCurseOnHit: 1 }, flavor: 'Look at them only through the glass.' },
  { id: 'hecatesTorch', slot: 'offhand', base: 'Clay Lamp', name: "Hecate's Torch",
    mods: { aegis: 60, incAegis: 20, flagAegisCost: 1 }, flavor: 'At the crossroads the light costs something else.' },

  // helms
  { id: 'helmOfArgus', slot: 'helm', base: 'Bronze Corinthian Helm', name: 'Helm of Argus',
    mods: [{ maxTotems: 1, totemLife: 30, flagTotemsTaunt: 1 }, per('totems', 4, { incDamage: 10 })], flavor: 'It watches the ones that do the watching.' },
  { id: 'sphinxRepose', slot: 'helm', base: 'Linen Circlet', name: "Sphinx's Repose",
    mods: [{ mana: 40 }, when('still', { moreDamage: 25, critFlat: 3 }), when('moving', { moreDamage: -10 })], flavor: 'Hold still. Let the answer come to you.' },
  { id: 'hubrisCrown', slot: 'helm', base: 'Iron Corinthian Helm', name: 'Hubris Crown',
    mods: { critChance: 80, critMulti: 40, incLife: -10 }, flavor: 'One step nearer the sun.' },
  { id: 'capOfUnseeing', slot: 'helm', base: 'Goatskin Pilos', name: 'Cap of the Unseen',
    mods: { evasion: 150, moveSpeed: 5, flagEvadeSpells: 1 }, flavor: 'Borrowed from the king below. He has not asked for it back. Yet.' },
  { id: 'psychopompHood', slot: 'helm', base: 'Dusk Hood', name: "Psychopomp's Hood",
    mods: { levelMinion: 1, minionLife: 25, flagMinionsLeech: 1 }, flavor: 'The dead walk ahead. You follow and take your toll.' },

  // body armour
  { id: 'libationCuirass', slot: 'body', base: 'Bronze Cuirass', name: 'Libation Cuirass',
    mods: [{ bloodCost: 1, life: 80, lifeRegenPct: 2 }, per('missingLife', 8, { moreDamage: 5 })], flavor: 'The gods drink first. You pour.' },
  { id: 'unscarredPanoply', slot: 'body', base: 'Votive Panoply', name: 'Unscarred Panoply',
    mods: [{ incLife: 8, allRes: -10 }, when('fullLife', { moreDamage: 30, moveSpeed: 10 })], flavor: 'Not a scratch on it. Keep it that way.' },
  { id: 'nephelesMantle', slot: 'body', base: 'Goatskin Exomis', name: "Nephele's Mantle",
    mods: [{ evasion: 200, life: 40 }, when('moving', { evasion: 300 })], flavor: 'They aimed at where the cloud was.' },
  { id: 'cinderplate', slot: 'body', base: 'Iron Cuirass', name: 'Cinderplate',
    mods: { physAsFire: 35, igniteChance: 25, life: 60 }, flavor: 'Quenched once. Never cooled.' },
  { id: 'nessusShirt', slot: 'body', base: 'Linen Chiton', name: "Nessus' Shirt",
    mods: { leech: 1, incAegis: 50, fireRes: -20, flagLeechToAegis: 1 }, flavor: 'A gift from a dying centaur. It fits like a second skin. Then a first.' },
  { id: 'goldenFleece', slot: 'body', base: 'Lionhide Exomis', name: 'The Golden Fleece',
    mods: { lifeRegenPct: 2, incRarity: 30, resolveOnHurt: 30, maxResolve: 1 }, flavor: 'Fifty oars, one dragon, and a princess who never forgave it.' },
];
