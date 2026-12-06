// Character classes and their ascendancies. Everything here is data: a class or node is a
// bundle of modifier sources folded into the sheet by systems/stats.js. Shapes:
//   CLASSES[id]      = { id, name, desc, color, mods (source), slots: {lmb,rmb,q,e,r}, heralds: [id], ascendancies: [id, id] }
//   ASCENDANCIES[id] = { id, name, class, desc, color, nodes: [{ id, name, mods (source), kind, cost, requires: [nodeId] }] }
// Node kinds: 'minor' and 'notable' cost 1 point; a 'capstone' costs 2 and excludes the
// other capstone, so six points buy the four-node spine plus one capstone.
const tagged = (tag, mods) => ({ mods, tag });
const when = (cond, mods) => ({ mods, cond });
const per = (counter, max, mods) => ({ mods, per: counter, max });

export const CLASSES = {
  gearwright: {
    name: 'Gearwright', color: '#ffb84a',
    desc: 'A foundry engineer who never fights alone. Whatever she winds up keeps shooting after she has walked away.',
    mods: [{ life: 10, maxSentries: 1 }, tagged('construct', { incDamage: 15 })],
    slots: { lmb: 'rivet', rmb: 'saw', q: 'sentry', e: 'mine', r: null },
    heralds: ['gear'],
    ascendancies: ['hivewarden', 'fusewright'],
  },
  galvanist: {
    name: 'Galvanist', color: '#7fd4ff',
    desc: 'A lightning-reader from the upper coils. He treats a crowd as a circuit and looks for the shortest way through it.',
    mods: [{ mana: 15, critChance: 20 }, tagged('lightning', { incDamage: 15 })],
    slots: { lmb: 'tesla', rmb: 'nova', q: 'orb', e: 'overclock', r: null },
    heralds: ['storm'],
    ascendancies: ['arcweaver', 'fulminant'],
  },
  slagborn: {
    name: 'Slagborn', color: '#ff7a3a',
    desc: 'Poured, not born, in the smelting pits. Slow to anger, slower to cool, and wide enough to block a corridor.',
    mods: [{ life: 20, igniteChance: 10 }, tagged('area', { incArea: 10 })],
    slots: { lmb: 'hammer', rmb: 'mortar', q: 'jet', e: 'rain', r: null },
    heralds: ['cinder'],
    ascendancies: ['pyrewright', 'ironbelly'],
  },
  springheel: {
    name: 'Springheel', color: '#b6f09c',
    desc: 'A courier of the gantries with coiled steel in her calves. She is already somewhere else when the blow lands.',
    mods: [{ moveSpeed: 8, dodge: 8 }, tagged('melee', { incSpeed: 8 })],
    slots: { lmb: 'cyclone', rmb: 'lunge', q: 'saw', e: 'overclock', r: null },
    heralds: ['gear'],
    ascendancies: ['whirligig', 'deadbolt'],
  },
};

export const DEFAULT_CLASS = 'gearwright';

// Each row: [name, mods]. Order is fixed: minor, notable, minor, notable, capstone A, capstone B.
const ASC_DEFS = {
  hivewarden: {
    name: 'Hivewarden', class: 'gearwright', color: '#ffcf6b',
    desc: 'More barrels, more angles. A nest of sentries that grows deadlier with every one still ticking.',
    nodes: [
      ['Spare Springs', [{ maxSentries: 1 }, tagged('construct', { incDamage: 12 })]],
      ['Many Hands', [{ maxSentries: 1 }, per('sentries', 6, { incDamage: 8 })]],
      ['Oiled Bearings', [tagged('construct', { incSpeed: 12, incDuration: 25 })]],
      ['Crossfire Doctrine', [tagged('construct', { projectiles: 1, pierce: 2 })]],
      ['The Assembly Line', [{ maxSentries: 2 }, tagged('construct', { moreSpeed: 20 })]],
      ['Master Pattern', [{ maxSentries: -1 }, tagged('construct', { skillLevel: 2, moreDamage: 35 })]],
    ],
  },
  fusewright: {
    name: 'Fusewright', class: 'gearwright', color: '#ff9a4a',
    desc: 'Mines, fuses and bad arithmetic. Every corpse is a charge that has not gone off yet.',
    nodes: [
      ['Short Fuses', [{ maxMines: 1 }, tagged('area', { incDamage: 14 })]],
      ['Daisy Chain', [{ corpseExplode: 25, incArea: 12 }]],
      ['Packed Charges', [{ maxMines: 2 }, tagged('construct', { incArea: 15 })]],
      ['Minefield Arithmetic', [per('mines', 8, { incDamage: 6 })]],
      ['Controlled Demolition', [{ moreArea: 25, corpseExplode: 35, moreVsFullLife: 30 }]],
      ['Scatter Pattern', [tagged('projectile', { projectiles: 2, moreDamage: 10 }), per('recentKills', 10, { incDamage: 5 })]],
    ],
  },
  arcweaver: {
    name: 'Arcweaver', class: 'galvanist', color: '#9fe0ff',
    desc: 'One bolt, many throats. Lightning that keeps finding somewhere else to go.',
    nodes: [
      ['Braided Leads', [{ shockChance: 10 }, tagged('chain', { incDamage: 14 })]],
      ['Forked Path', [{ shockChance: 15 }, tagged('chain', { chain: 2 })]],
      ['Wet Air', [{ shockEffect: 20, incLightning: 10 }]],
      ['Ground Fault', [{ moreVsShocked: 25, shockChance: 15 }]],
      ['Living Circuit', [{ chain: 1, shockEffect: 30 }, per('recentKills', 10, { incDamage: 4 })]],
      ['Stormfront', [tagged('lightning', { moreArea: 30, moreDamage: 15 }), per('heralds', 3, { incHerald: 20 })]],
    ],
  },
  fulminant: {
    name: 'Fulminant', class: 'galvanist', color: '#d6c4ff',
    desc: 'The first strike is the only one that matters. Precise, brittle and very, very loud.',
    nodes: [
      ['Hair Trigger', [{ critChance: 30 }]],
      ['Opening Bolt', [{ moreVsFullLife: 40, critFlat: 2 }]],
      ['Tuned Coils', [{ critMulti: 25, mana: 20 }]],
      ['Cascade Failure', [per('recentKills', 8, { critChance: 15 }), when('recentKill', { critMulti: 30 })]],
      ['Terminal Voltage', [{ cullThreshold: 15, moreVsElite: 20 }]],
      ['Glass Capacitor', [{ critFlat: 6, moreTaken: 10 }, when('fullLife', { moreDamage: 30 })]],
    ],
  },
  pyrewright: {
    name: 'Pyrewright', class: 'slagborn', color: '#ff9d5c',
    desc: 'Fire is a tenant that wants more rooms. Light one enemy and let the pack do the rest.',
    nodes: [
      ['Banked Coals', [{ igniteChance: 15, incIgnite: 20 }]],
      ['Catching Fire', [{ igniteSpread: 1, igniteChance: 15 }]],
      ['Bellows', [{ incFire: 12 }, tagged('fire', { incArea: 15 })]],
      ['Rendering Heat', [{ moreVsBurning: 25, incDuration: 20 }]],
      ['White Heat', [{ moreIgnite: 60, igniteChance: 25 }]],
      ['Cinderfall', [tagged('fire', { moreArea: 25, moreDamage: 20 }), per('heralds', 3, { incHerald: 25 })]],
    ],
  },
  ironbelly: {
    name: 'Ironbelly', class: 'slagborn', color: '#e0b890',
    desc: 'A furnace with legs. The harder it is struck, the hotter it runs.',
    nodes: [
      ['Plated Hide', [{ armour: 60, life: 25 }]],
      ['Banked Fury', [{ lifeRegenPct: 1 }, per('missingLife', 8, { incDamage: 6 })]],
      ['Rivet Scars', [{ incLife: 8 }, when('recentHit', { incArmour: 40 })]],
      ['Anvil Stance', [{ moreTaken: -10, incKnockback: 30 }, tagged('melee', { moreDamage: 15 })]],
      ['Heart of the Furnace', [{ bloodCost: 1, moreDamage: 25, lifeOnHit: 3 }]],
      ['Last Shift', [{ lifeOnKill: 8 }, when('lowLife', { moreTaken: -20, moreDamage: 30 })]],
    ],
  },
  whirligig: {
    name: 'Whirligig', class: 'springheel', color: '#c8ffb0',
    desc: 'Never stop turning. A spinning top with knives on, safest at the centre of the mess.',
    nodes: [
      ['Balanced Rotor', [{ moveSpeed: 5 }, tagged('melee', { incSpeed: 10 })]],
      ['Momentum', [{ dodge: 6 }, when('moving', { moreDamage: 20 })]],
      ['Loose Joints', [{ dodge: 6 }, tagged('melee', { incArea: 12 })]],
      ['Perpetual Motion', [tagged('channel', { moreCost: -30, moreArea: 20 }), when('channeling', { lifeOnHit: 2 })]],
      ['Eye of the Gyre', [when('channeling', { moreDamage: 30, moreTaken: -12 })]],
      ['Slipstream', [when('moving', { dodge: 15, moreSpeed: 12 }), tagged('movement', { incCdr: 40 })]],
    ],
  },
  deadbolt: {
    name: 'Deadbolt', class: 'springheel', color: '#ff8fa0',
    desc: 'Arrive, end it, leave. Every kill winds the spring a little tighter for the next.',
    nodes: [
      ['Honed Stop', [{ incPhys: 15, critChance: 15 }]],
      ['Finishing Stroke', [{ cullThreshold: 10, moreVsLowLife: 25 }]],
      ['Quick Reset', [{ lifeOnKill: 6, manaOnKill: 3 }]],
      ['Killing Tempo', [per('recentKills', 10, { incSpeed: 4, moveSpeed: 2 })]],
      ['The Long Drop', [{ cullThreshold: 10, moreVsElite: 30 }]],
      ['Killing Floor', [{ corpseExplode: 30 }, when('recentKill', { moreDamage: 25 })]],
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
