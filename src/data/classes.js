// Character classes and their ascendancies. Everything here is data: a class or node is a
// bundle of modifier sources folded into the sheet by systems/stats.js. Shapes:
//   CLASSES[id]      = { id, name, desc, color, mods (source), slots: {lmb,rmb,q,e,r}, heralds: [id], ascendancies: [id, id, id] }
//   ASCENDANCIES[id] = { id, name, class, desc, color, nodes: [{ id, name, mods (source), kind, cost, requires: [nodeId] }] }
// Node kinds: 'minor' and 'notable' cost 1 point; a 'capstone' costs 2 and excludes the
// other capstone, so six points buy the four-node spine plus one capstone.
const tagged = (tag, mods) => ({ mods, tag });
const when = (cond, mods) => ({ mods, cond });
const per = (counter, max, mods) => ({ mods, per: counter, max });

export const CLASSES = {
  hoplite: {
    name: 'Hoplite', color: '#c8553d',
    desc: 'The last man standing of the Kadmeian shield wall. He trusts what a shield can stop, and has learned what it cannot.',
    mods: [{ life: 20, armour: 30, dodge: 5 }, tagged('melee', { incArea: 10 })],
    slots: { lmb: 'spearThrust', rmb: 'shieldBash', q: 'phalanx', e: 'earthshaker', r: null },
    heralds: ['bronze'],
    ascendancies: ['spartiate', 'myrmidon', 'titanblood'],
  },
  hunter: {
    name: 'Huntress', color: '#6fae5a',
    desc: 'A lone hunter of the Arcadian hills. She gave the goddess ninety-nine pelts. The hundredth will be different game.',
    mods: [{ dodge: 10, moveSpeed: 6 }, tagged('projectile', { incDamage: 12 })],
    slots: { lmb: 'splitShot', rmb: 'piercingArrow', q: 'snare', e: 'houndCall', r: null },
    heralds: ['bronze'],
    ascendancies: ['stalker', 'amazon', 'sunpiercer'],
  },
  mystes: {
    name: 'Mystes', color: '#7a6fd0',
    desc: 'An initiate and temple scribe who read the ruin in the entrails and was laughed at. Oracles, he found, are not prophecy. They are notice.',
    mods: [{ mana: 20, incManaRegen: 15, critChance: 15 }],
    slots: { lmb: 'stolenSpark', rmb: 'moonBlade', q: 'crossroads', e: 'prophecy', r: null },
    heralds: ['storm'],
    ascendancies: ['hekatean', 'pyrphoros', 'pythia'],
  },
  agonist: {
    name: 'Agonist', color: '#d9a441',
    desc: 'Four times champion of the sacred games. The prize for a life made into a weapon was a crown of leaves. He burned all four.',
    mods: [{ life: 12, incSpeed: 8 }, per('recentKills', 5, { incDamage: 3 })],
    slots: { lmb: 'pankration', rmb: 'discus', q: 'leap', e: 'warPaean', r: null },
    heralds: ['bronze'],
    ascendancies: ['pankratiast', 'laureate', 'argonaut'],
  },
  rhapsode: {
    name: 'Rhapsode', color: '#4fb6c4',
    desc: "She sang the praises of the gods at every festival in Hellas. One string of her lyre is her sister's hair. She sings dirges now.",
    mods: [{ mana: 12, incCdr: 10 }, tagged('song', { incArea: 15 })],
    slots: { lmb: 'dissonance', rmb: 'dirge', q: 'shadeChorus', e: 'frenzySong', r: null },
    heralds: ['storm'],
    ascendancies: ['orphic', 'sirenvoice', 'bacchant'],
  },
  hierophant: {
    name: 'Hierophant', color: '#b84a6a',
    desc: 'High priest of Zeus at Kadmeia. He presided over ten thousand sacrifices and was never once answered. The gods were watching the harvest.',
    mods: [{ life: 15, mana: 10, lifeRegenPct: 0.5 }, tagged('fire', { incDamage: 12 })],
    slots: { lmb: 'sacrificialBlade', rmb: 'censer', q: 'burntOffering', e: 'stygianVow', r: null },
    heralds: ['cinder'],
    ascendancies: ['oathkeeper', 'nemesis', 'hecatomb'],
  },
};

export const DEFAULT_CLASS = 'hoplite';

// Each row: [name, mods]. Order is fixed: minor, notable, minor, notable, capstone A, capstone B.
const ASC_DEFS = {
  spartiate: {
    name: 'Spartiate', class: 'hoplite', color: '#d0463a',
    desc: 'Not one step back, until the enemy takes it first. Plant your feet and become the wall.',
    nodes: [
      ['Wall of Bronze', [{ armour: 60, dodge: 6 }]],
      ['With Your Shield', [when('recentHit', { critChance: 60, incKnockback: 40 })]],
      ['Phalanx Discipline', [when('still', { moreTaken: -12, incDamage: 24 })]],
      ['Shield Riposte', [{ incArmour: 30 }, when('recentHit', { moreDamage: 20 })]],
      ['The Three Hundred', [{ moreTaken: -6 }, when('still', { moreArea: 30, leech: 1.5 })]],
      ['Molon Labe', [{ lifeOnKill: 10 }, when('lowLife', { dodge: 20, moreDamage: 35 })]],
    ],
  },
  myrmidon: {
    name: 'Myrmidon', class: 'hoplite', color: '#8a8a96',
    desc: 'Wrath is the one thing that never breaks its oath. Every kill winds the next one faster.',
    nodes: [
      ['Blood of the Ant-Folk', [{ incSpeed: 10, moveSpeed: 5 }]],
      ['Wrath of Achilles', [per('recentKills', 10, { incSpeed: 3, incPhys: 5 })]],
      ['All but the Heel', [{ dodge: 8 }, when('recentKill', { moreTaken: -10 })]],
      ['Dragged Round the Walls', [when('recentKill', { moveSpeed: 12 }), tagged('movement', { incCdr: 40 })]],
      ['The Mortal Heel', [{ moreTaken: 12 }, when('recentKill', { moreDamage: 40, critFlat: 10 })]],
      ['Black Blood', [{ leech: 2, lifeOnKill: 8, moreVsElite: 25 }]],
    ],
  },
  titanblood: {
    name: 'Titanblood', class: 'hoplite', color: '#e08a4a',
    desc: 'His forebears threw mountains at the sky. Slow, wide, and final.',
    nodes: [
      ['Bones of the Mountain', [{ incLife: 8, incArea: 12 }]],
      ['Mountain-Lifter', [tagged('area', { moreDamage: 35, moreSpeed: -15, incKnockback: 60 })]],
      ['Child of Earth', [{ lifeRegenPct: 1.5, incArmour: 30 }]],
      ['Aftershock', [tagged('area', { repeat: 1, moreDamage: -20 })]],
      ['Burden of Atlas', [{ moreTaken: -18, moreArea: 35, dodge: -100 }]],
      ['Cry of Othrys', [{ moreVsFullLife: 50, moreVsElite: 15 }]],
    ],
  },
  stalker: {
    name: 'Arcadian Stalker', class: 'hunter', color: '#8fb86a',
    desc: 'Mark it, track it, and only then the arrow. Traps, hounds and one clean kill.',
    nodes: [
      ['Reading Sign', [{ critChance: 25, moreVsElite: 10 }]],
      ["Quarry's Mark", [{ moreVsElite: 25 }]],
      ['Game Trails', [{ maxMines: 2 }, tagged('construct', { incSpeed: 30 })]],
      ['The Pack', [{ maxSentries: 1 }, tagged('construct', { moreDamage: 20 })]],
      ['One Arrow', [{ moreVsElite: 40, cullThreshold: 15 }]],
      ['A Hundred Pelts', [per('recentKills', 10, { incDamage: 4 }), tagged('construct', { critChance: 60 })]],
    ],
  },
  amazon: {
    name: 'Amazon', class: 'hunter', color: '#d06a4a',
    desc: 'No chariot outruns her, and her javelins outrun chariots. Never stand still.',
    nodes: [
      ['Daughter of the Steppe', [{ moveSpeed: 6, incSpeed: 8 }]],
      ['Returning Javelin', [tagged('projectile', { projectiles: 1, moreDamage: -5 })]],
      ['Crescent Shield', [{ dodge: 8 }, when('moving', { moreTaken: -12 })]],
      ['Mounted Archery', [when('moving', { moreDamage: 20 })]],
      ['Girdle of Hippolyta', [tagged('melee', { moreDamage: 30 }), tagged('projectile', { moreDamage: 15 })]],
      ['Penthesilea', [when('moving', { incSpeed: 20, moveSpeed: 15 })]],
    ],
  },
  sunpiercer: {
    name: 'Sunpiercer', class: 'hunter', color: '#ffc04a',
    desc: 'She turned the arrowhead toward the place she used to pray. Burning, piercing volleys.',
    nodes: [
      ['Tempered Heads', [{ physAsFire: 25, igniteChance: 15 }]],
      ['Through the Sun', [tagged('projectile', { pierce: 2, moreDamage: 12 })]],
      ["The Oathbreaker's Bow", [{ physAsLightning: 20, shockChance: 15 }]],
      ['Eclipse', [{ moreVsElite: 20, moreVsShocked: 20 }]],
      ['The Fallen Chariot', [{ corpseExplode: 30 }, tagged('fire', { moreArea: 30 })]],
      ['Nine Suns', [{ critFlat: 9, critMulti: 40 }, tagged('projectile', { pierce: 9 })]],
    ],
  },
  hekatean: {
    name: 'Hekatean', class: 'mystes', color: '#7fd08a',
    desc: 'Every crossroads has three ways and she walks all of them. Echoing spells and slow ruin.',
    nodes: [
      ['Three Faces', [{ incStyx: 15 }, tagged('spell', { incDamage: 14 })]],
      ['The Three Ways', [tagged('spell', { repeat: 1, moreDamage: -25 })]],
      ['The Black Hound', [{ moreTaken: -6 }, tagged('styx', { incArea: 30 })]],
      ['Aconite and Mandrake', [{ incStyx: 30, incDuration: 25 }]],
      ['Moonless Night', [{ critMulti: 40 }, tagged('styx', { moreDamage: 40 })]],
      ['Torchbearer', [{ corpseExplode: 35 }, tagged('styx', { moreArea: 25 })]],
    ],
  },
  pyrphoros: {
    name: 'Pyrphoros', class: 'mystes', color: '#ff9a4a',
    desc: 'The fire was stolen in the first place. He is only stealing it again.',
    nodes: [
      ['The Fennel Stalk', [{ incFire: 12, incLightning: 12, mana: 20 }]],
      ['Theft of Fire', [per('recentKills', 8, { incDamage: 5 })]],
      ['Liver and Eagle', [{ lifeRegenPct: 1.5, allRes: 8 }]],
      ['Foresight', [{ igniteChance: 20, shockChance: 20, moreVsBurning: 20, moreVsShocked: 20 }]],
      ['The Spark of Man', [{ bloodCost: 1, moreDamage: 30, lifeOnKill: 10 }]],
      ['The Bolt Thrown Back', [{ moreVsElite: 25 }, tagged('lightning', { chain: 2 })]],
    ],
  },
  pythia: {
    name: 'Pythia', class: 'mystes', color: '#d6c4ff',
    desc: 'She saw how it ends and decided on another ending. Precise, brittle and merciless.',
    nodes: [
      ['Breath of the Chasm', [{ critChance: 30, incSpeed: 6 }]],
      ['Foretold', [{ dodge: 12, critFlat: 4 }]],
      ['The Tripod', [when('still', { incArea: 20, critMulti: 25 })]],
      ['Already Happened', [tagged('spell', { repeat: 1, moreDamage: -30 })]],
      ['Silence of Delphi', [{ critMulti: 60, moreDamage: -8 }]],
      ['Rewrite', [{ lifeRegenPct: 1, incCdr: 25 }, when('lowLife', { moreTaken: -25 })]],
    ],
  },
  pankratiast: {
    name: 'Pankratiast', class: 'agonist', color: '#e0b890',
    desc: 'There are two rules: no biting, no gouging. He never meant to keep either.',
    nodes: [
      ['Iron Knuckles', [tagged('melee', { incDamage: 16, incSpeed: 6 })]],
      ['Combination', [per('recentKills', 10, { incDamage: 4 }), tagged('melee', { critChance: 30 })]],
      ['Clinch', [{ moreVsLowLife: 25, critChance: 30 }]],
      ['Reading the Guard', [{ dodge: 8 }, when('recentHit', { dodge: 12, incSpeed: 10 })]],
      ['Arrhichion', [when('lowLife', { moreSpeed: 20, moreDamage: 20 })]],
      ['No Rules', [{ corpseExplode: 35 }, tagged('melee', { moreDamage: 25 })]],
    ],
  },
  laureate: {
    name: 'Laureate', class: 'agonist', color: '#ffd46b',
    desc: 'If the gods will not give glory, he will take it. Stronger for every eye upon him.',
    nodes: [
      ['All Eyes', [per('recentKills', 10, { incDamage: 3, incArmour: 5 })]],
      ['Kleos', [{ moreVsElite: 20, lifeRegenPct: 0.8 }]],
      ['Victory Song', [tagged('warcry', { incCdr: 30, incDuration: 25 })]],
      ['Four Crowns', [when('buffed', { physAsFire: 20, physAsLightning: 20 })]],
      ['The Undying Name', [when('buffed', { critFlat: 8, moreTaken: -10 })]],
      ['A Festival for Himself', [when('buffed', { moreDamage: 25 }), tagged('warcry', { incDuration: 50 })]],
    ],
  },
  argonaut: {
    name: 'Argonaut', class: 'agonist', color: '#6ab0d0',
    desc: 'He has been to the edge of the map and brought back what was there.',
    nodes: [
      ['Sea Salt', [{ incPhys: 15, critChance: 15 }]],
      ['Two Oars', [tagged('melee', { moreSpeed: 12, moreDamage: 8 })]],
      ['The Golden Fleece', [{ incRarity: 25, lifeOnKill: 6 }]],
      ['Clashing Rocks', [{ dodge: 10 }, tagged('movement', { incArea: 25, incCdr: 30 })]],
      ['Colchian Salve', [{ lifeRegenPct: 1.5, allRes: 10 }, when('recentHit', { moreTaken: -12 })]],
      ['Fifty Oars', [{ allRes: 10 }, per('levels', 8, { incDamage: 5 })]],
    ],
  },
  orphic: {
    name: 'Orphic', class: 'rhapsode', color: '#8fe0d0',
    desc: 'Do not look back. This time she remembers. A choir of the dead walks behind her.',
    nodes: [
      ['Requiem', [tagged('construct', { incDamage: 20, incDuration: 20 })]],
      ['She Who Went Below', [{ maxSentries: 2, corpseExplode: 15 }]],
      ['Stones Weep', [tagged('song', { incArea: 25 })]],
      ['Chorus', [per('sentries', 8, { incDamage: 5 })]],
      ['Do Not Look Back', [tagged('construct', { moreDamage: 40 }), when('moving', { moreTaken: -10 })]],
      ['Eurydice', [{ maxSentries: 1 }, tagged('construct', { skillLevel: 2, moreSpeed: 20 })]],
    ],
  },
  sirenvoice: {
    name: 'Sirenvoice', class: 'rhapsode', color: '#7fb8ff',
    desc: 'The sailors stopped their ears. The gods, unfortunately, did not.',
    nodes: [
      ["Siren's Mode", [{ incCold: 14, moveSpeed: 4 }]],
      ['Beguile', [tagged('song', { incDuration: 30, moreDamage: 10 })]],
      ['The Reef', [{ moreVsLowLife: 20, incCold: 16 }]],
      ['Echo', [tagged('song', { repeat: 1, moreDamage: -25 })]],
      ['Song of the Wreck', [{ corpseExplode: 30 }, tagged('cold', { moreArea: 25 })]],
      ['Swan Song', [tagged('song', { moreArea: 35, moreDamage: 25, moreCost: 40 })]],
    ],
  },
  bacchant: {
    name: 'Bacchant', class: 'rhapsode', color: '#b06bd8',
    desc: 'The sober saw the truth. She would rather kill drunk.',
    nodes: [
      ['Unmixed Wine', [{ incSpeed: 8, leech: 1 }]],
      ['Frenzy', [per('recentKills', 6, { incSpeed: 4, critChance: 10, moveSpeed: 2 })]],
      ['The Thyrsus', [{ incStyx: 20 }, tagged('area', { incArea: 20 })]],
      ['Sparagmos', [{ moreVsLowLife: 40 }]],
      ['Head of Pentheus', [{ moreTaken: 8 }, when('recentKill', { moreDamage: 40 })]],
      ['Twice-Born', [per('recentKills', 10, { moreTaken: -2 }), when('buffed', { moreSpeed: 15 })]],
    ],
  },
  oathkeeper: {
    name: 'Stygian Oathkeeper', class: 'hierophant', color: '#3fd0c0',
    desc: 'A god may break an oath. He may not. That is how he is stronger than a god.',
    nodes: [
      ['Witness', [{ incStyx: 16, incLife: 6 }]],
      ['The Vow', [{ lifeRegenPct: 1.5 }, when('still', { moreDamage: 30 })]],
      ['Water of the Styx', [{ physAsStyx: 25 }]],
      ["Nine Years' Exile", [when('recentHit', { moreDamage: 20 })]],
      ['A Year Without Breath', [{ moreTaken: -16 }]],
      ['By the River', [{ moreVsElite: 30, incStyx: 25 }]],
    ],
  },
  nemesis: {
    name: 'Hand of Nemesis', class: 'hierophant', color: '#b0b0c0',
    desc: 'Every debt is written down by someone. He is the one who writes.',
    nodes: [
      ['The Scales', [{ incArmour: 25, allRes: 6 }]],
      ['The Ledger', [per('missingLife', 8, { incDamage: 8 })]],
      ['Scourge and Bridle', [{ moreTaken: -6 }, when('recentHit', { critChance: 60 })]],
      ['Hubris', [{ moreVsFullLife: 30, moreVsElite: 15 }]],
      ['Repayment', [{ lifeOnHit: 3 }, per('missingLife', 8, { moreDamage: 4 })]],
      ["The Griffin's Wheel", [{ corpseExplode: 40, incHerald: 60 }]],
    ],
  },
  hecatomb: {
    name: 'Hecatomb', class: 'hierophant', color: '#ff6a4a',
    desc: 'The gods love a sacrifice. Let them watch one.',
    nodes: [
      ['The Knife', [{ incFire: 12, lifeOnKill: 6 }]],
      ['Blood Price', [{ bloodCost: 1, moreDamage: 25 }]],
      ['Fat and Bone', [{ lifeRegenPct: 1.5 }, tagged('fire', { incArea: 20 })]],
      ['Holocaust', [{ corpseExplode: 35, igniteChance: 25, igniteSpread: 1 }]],
      ['The Hundred Oxen', [when('lowLife', { moreDamage: 30 }), per('recentKills', 10, { incFire: 6 })]],
      ['Smoke That Does Not Rise', [tagged('fire', { incDuration: 60, moreArea: 20 }), when('still', { moreTaken: -15, lifeRegenPct: 2 })]],
    ],
  },
};

const NODE_KINDS = ['minor', 'notable', 'minor', 'notable', 'capstone', 'capstone'];
export const NODE_COST = { minor: 1, notable: 1, capstone: 2 };

/** Expand the compact rows into full nodes: a four-node spine, then two capstones off its end. */
function buildNodes(ascId, rows) {
  return rows.map(([name, mods], i) => {
    const kind = NODE_KINDS[i];
    const parent = i === 0 ? [] : [`${ascId}${Math.min(i, 4)}`];
    return { id: `${ascId}${i + 1}`, name, mods, kind, cost: NODE_COST[kind], requires: parent };
  });
}

for (const id of Object.keys(CLASSES)) CLASSES[id] = { id, ...CLASSES[id] };

export const ASCENDANCIES = Object.fromEntries(Object.keys(ASC_DEFS).map(id =>
  [id, { id, ...ASC_DEFS[id], nodes: buildNodes(id, ASC_DEFS[id].nodes) }]));

export const CLASS_IDS = Object.keys(CLASSES);

const own = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);

export const classOf = p => (p && own(CLASSES, p.classId) ? CLASSES[p.classId] : null);

/** The player's ascendancy, or null when none is chosen or it belongs to another class. */
export function ascendancyOf(p) {
  if (!p || !own(ASCENDANCIES, p.ascendancy)) return null;
  const asc = ASCENDANCIES[p.ascendancy];
  return asc.class === p.classId ? asc : null;
}

/** Mod sources a player gains from their class and allocated ascendancy nodes. */
export function classSources(p) {
  const cls = classOf(p);
  if (!cls) return [];
  const asc = ascendancyOf(p);
  const taken = Array.isArray(p.ascNodes) ? p.ascNodes : [];
  return [cls.mods, ...(asc ? asc.nodes.filter(n => taken.includes(n.id)).map(n => n.mods) : [])];
}
