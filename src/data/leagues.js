// League mechanic definitions and tuning. Ids are a fixed contract shared with currency.js.
import { LEAGUE_IDS } from './currency.js';

export { LEAGUE_IDS };

export const LEAGUE_CAP = 70;        // league monsters alive at once, across all mechanics
export const MIN_START_DIST = 620;   // no encounter this close to the zone entrance
export const LEASH = 1500;           // walking this far from an active encounter abandons it
export const PICK_MIN = 2;
export const PICK_MAX = 5;

export const REWARD = {
  depthScale: 0.12,      // +12% league currency per depth
  uniqueScore: 0.75,     // minimum performance for a shot at the league unique
  uniqueChance: 0.06,
  basics: [
    { id: 'castalia', w: 10 }, { id: 'lethe', w: 6 }, { id: 'themis', w: 5 },
    { id: 'laurel', w: 4 }, { id: 'knucklebone', w: 4 }, { id: 'ambrosia', w: 2 },
  ],
};

// Spawn pools are [type, weight, minDepth?]. '@role' entries resolve to the current act's
// monster for that role (ROLES below), so encounters are always fought by the locals.
const MIXED = [['@swarm', 6], ['@ranged', 3], ['@brute', 1.5], ['@flyer', 2], ['@caster', 1.5, 2]];

export const ROLES = {
  1: { swarm: 'satyr', ranged: 'stymphalian', brute: 'cyclops', flyer: 'harpy', caster: 'maenad' },
  2: { swarm: 'shade', ranged: 'lampad', brute: 'sisyphean', flyer: 'keres', caster: 'lampad' },
  3: { swarm: 'chrysos', ranged: 'nephele', brute: 'colossus', flyer: 'nike', caster: 'hora' },
  4: { swarm: 'threadless', ranged: 'oneiros', brute: 'gigas', flyer: 'keres', caster: 'oneiros' },
};

export const LEAGUES = {
  rite: {
    name: 'Ember Rite', color: '#ff5a6a', tint: '#ff7a6a', riseTint: '#ffd0a0', tithe: 5,
    prompt: '[F] Kindle the Ember Rite',
    pool: MIXED, useR: 80, radius: 260,
    wave: 8, wavePerDepth: 0.6, waveMax: 16,
    gatherTime: 30, omenTime: 1.4, riseTime: 60,
    ashCap: 22, ashFull: 14, riseLife: 1.6, riseDmg: 1.25,
  },
  stasis: {
    name: 'The Hour of Kronos', color: '#c9b8ff', tint: '#b9b0d8', freedTint: '#fff0b0', tithe: 5,
    prompt: '[F] Turn the glass of Kronos',
    pool: [['@swarm', 5], ['@ranged', 3], ['@brute', 2], ['@caster', 1.5, 2]],
    useR: 80, fieldR: 520, statues: 14, statuesPerDepth: 0.8, statuesMax: 24,
    stillTime: 9, fightTime: 45, shellFrac: 0.3,
  },
  rift: {
    name: 'The Unseaming', color: '#c06bff', tint: '#d08aff', tithe: 5,
    prompt: 'Touch the tear',
    pool: [['riftspawn', 4], ['@swarm', 3], ['@ranged', 2], ['@flyer', 2], ['@brute', 1]],
    touchR: 42, r0: 60, grow: 44, maxR: 440,
    life0: 7, perKill: 0.4, hardCap: 28,
    spawnEvery: 0.42, spawnMin: 0.2, magicChance: 0.12, killsFull: 32,
  },
  undercroft: {
    name: 'The Crawling Seam', color: '#5fd0a0', tint: '#7fe0b0', tithe: 5,
    prompt: '[F] Pry open the seam',
    pool: [['@swarm', 6], ['@ranged', 2], ['@brute', 1.5], ['@flyer', 1.5]],
    useR: 80, pathLen: 16, speed: 92, keepR: 330, stallAt: 12,
    slackMax: 7, hardCap: 110, spawnEvery: 70, trailEvery: 110, trailMax: 12,
    pitTime: 60, openTime: 40, guards: 5,
  },
  gauntlet: {
    name: 'The Proving Spire', color: '#ff8a3c', tint: '#ffa860', tithe: 4,
    prompt: '[F] Take the Proving',
    pool: MIXED, useR: 80, radius: 240,
    base: 6, perWave: 2, countMax: 22, lifePerWave: 0.15,
    waveTime: 32, choiceTime: 20, grace: 2.5, maxWaves: 5,
  },
  demolition: {
    name: 'The Pyre Line', color: '#e0c890', tint: '#e8d4a0', tithe: 4,
    prompt: '[F] Light the pyre line',
    pool: [['@swarm', 5], ['@ranged', 2], ['@brute', 2], ['@flyer', 1]],
    useR: 80, chain: 6, spacing: 2, blastR: 96,
    fuseFirst: 1.3, fuseGap: 1.0, blastDmg: 16, blastHit: 30,
    mobsMin: 2, mobsMax: 4, chestChance: 0.45, salvageTime: 30,
    chestTouch: 40, chestUse: 85,
  },
  contagion: {
    name: 'Miasma Vigil', color: '#a6ff6e', tint: '#b6f080', tithe: 5,
    prompt: '[F] Unseal the urn',
    pool: [['sporeling', 6], ['@swarm', 3], ['@brute', 1]],
    useR: 80, duration: 40, laneLen: 460, laneMin: 150, lanes: 3,
    spawn0: 1.5, spawn1: 0.6, bruteEvery: 9, gnaw: 3.2, reach: 34,
    pads: 4, padR: 115, padUse: 62,
    oilStart: 3, cost: 4, costStep: 2,
    towerRange: 270, towerCd: 0.65, towerDmg: 13,
  },
};
