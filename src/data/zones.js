// The world: three acts of campaign zones, the Loom hub and the endgame arenas.
// A zone is { id, name, act, level, layout, pack, packs, boss | guardian, ... }:
//   level     monster level (also item level) — campaign runs 1 → 30
//   layout    a LAYOUTS key: how world.js carves the map
//   pack      painted texture pack (assets/packs/<pack>/), glow/inlay tint the floor overlay
//   packs     monster pack templates: [weight, [[type, min, max], ...]]
//   boss      enemy id fought in the last room; zones without one end at a `guardian` elite
//   ascend    killing this zone's boss earns an ascendancy point
export const LAYOUTS = {
  ruins: { rooms: 12, dist: [10, 16], roomR: [3.5, 6.5], corridor: [1.5, 2.4], linear: 0.7 },
  open: { rooms: 9, dist: [12, 17], roomR: [5.5, 8.2], corridor: [2.6, 3.6], linear: 0.6 },
  marsh: { rooms: 13, dist: [9, 14], roomR: [3, 6], corridor: [1.3, 2], linear: 0.5, ragged: 1.7 },
  maze: { rooms: 17, dist: [8, 11], roomR: [2.4, 3.3], corridor: [1.1, 1.3], linear: 0.35, square: true },
  ledge: { rooms: 11, dist: [11, 15], roomR: [3, 4.6], corridor: [1.3, 1.7], linear: 0.95 },
  halls: { rooms: 12, dist: [11, 15], roomR: [3.8, 5.6], corridor: [1.6, 2], linear: 0.6, square: true },
  arena: { rooms: 4, dist: [13, 16], roomR: [4.5, 5.5], corridor: [2.2, 2.6], linear: 1, bossR: 10.5 },
  pit: { rooms: 2, dist: [14, 16], roomR: [4, 4.5], corridor: [2.4, 2.6], linear: 1, bossR: 12.5 },
  hub: { rooms: 1, dist: [0, 0], roomR: [7.5, 7.5], corridor: [2, 2], linear: 1 },
};

const z = (id, name, act, level, layout, extra) => ({ id, name, act, level, layout, pack: id, ...extra });

export const CAMPAIGN = [
  // ── Act I: Hellas — the Oathbound ──
  z('kadmeia', 'Ruins of Kadmeia', 1, 1, 'ruins', {
    glow: '#ff8a3a', inlay: '#d9a070', guardian: 'spartoi', guardianName: 'The First Sown',
    intro: 'Your city burned in a night. The oracle names the thieves of fire.',
    packs: [[10, [['satyr', 6, 9]]], [6, [['spartoi', 3, 5]]], [5, [['satyr', 4, 6], ['spartoi', 2, 3]]]],
  }),
  z('arcadia', 'Wilds of Arcadia', 1, 3, 'open', {
    glow: '#e0b040', inlay: '#a8b060', guardian: 'cyclops', guardianName: 'Brontes the Hungry',
    intro: 'Dry hills, old oaks, and dust on the ridge where the centaurs ride.',
    packs: [[8, [['satyr', 6, 9]]], [6, [['harpy', 4, 6]]], [5, [['centaur', 1, 2], ['satyr', 3, 5]]], [5, [['maenad', 1, 2], ['satyr', 5, 7]]], [2, [['cyclops', 1, 1], ['harpy', 2, 3]]]],
  }),
  z('lerna', 'Marsh of Lerna', 1, 5, 'marsh', {
    glow: '#b6d94a', inlay: '#6f9a5a', boss: 'hydra', ascend: true,
    intro: 'A drowned temple in yellow fog. Something very large is breathing under the water.',
    packs: [[8, [['marshserpent', 3, 5], ['satyr', 2, 4]]], [7, [['stymphalian', 6, 9]]], [5, [['marshserpent', 5, 7]]], [3, [['maenad', 2, 2], ['stymphalian', 4, 6]]]],
  }),
  z('labyrinth', 'Labyrinth of Knossos', 1, 7, 'maze', {
    glow: '#ff8a3a', inlay: '#c0503a', boss: 'minotaur',
    intro: 'Red columns, moving walls, and a thread that someone else left behind.',
    packs: [[8, [['spartoi', 4, 6]]], [6, [['petrified', 2, 3]]], [5, [['spartoi', 3, 4], ['petrified', 1, 2]]]],
  }),
  z('gorgon', "The Gorgon's Fane", 1, 8, 'halls', {
    pack: 'labyrinth', glow: '#e6d86a', inlay: '#8fa08a', boss: 'medusa',
    intro: 'A hall of statues, all of them looking back over their shoulders.',
    packs: [[9, [['petrified', 3, 4]]], [5, [['marshserpent', 4, 6]]], [5, [['petrified', 2, 2], ['spartoi', 3, 5]]]],
  }),
  z('caucasus', 'Caucasus Crag', 1, 10, 'ledge', {
    glow: '#9fd0ff', inlay: '#c0d0e0', boss: 'eagle', ascend: true,
    intro: 'Chains the size of roads run up into the snow. At the top, an old prisoner and his torturer.',
    packs: [[8, [['harpy', 5, 8]]], [6, [['stymphalian', 6, 9]]], [4, [['centaur', 2, 3]]], [2, [['cyclops', 1, 1], ['harpy', 3, 4]]]],
  }),
  // ── Act II: Hades — the Theomachos ──
  z('acheron', 'Shore of Acheron', 2, 12, 'open', {
    glow: '#7dff9a', inlay: '#a8b8b8', boss: 'charon',
    intro: 'The oath was kept. You are with everyone you lost. Black sand, grey water, no coin for the ferry.',
    packs: [[10, [['shade', 7, 11]]], [7, [['drowned', 3, 5]]], [5, [['drowned', 2, 3], ['shade', 4, 6]]]],
  }),
  z('asphodel', 'Asphodel Meadows', 2, 13, 'open', {
    glow: '#bfffe0', inlay: '#d8d8d0', guardian: 'eurynomos', guardianName: 'The Flesh-Stripper',
    intro: 'Pale flowers to the horizon. The dead walk here without faces, and do not know you.',
    packs: [[9, [['shade', 8, 12]]], [6, [['keres', 3, 5]]], [5, [['lampad', 2, 3], ['shade', 4, 6]]], [3, [['keres', 2, 3], ['lampad', 1, 2]]]],
  }),
  z('phlegethon', 'Fields of Punishment', 2, 15, 'ruins', {
    glow: '#ff6a1f', inlay: '#ff9a4a', boss: 'cerberus', ascend: true,
    intro: 'A river of fire, a wheel, a boulder on a hill. Past them, the gate and its dog.',
    packs: [[9, [['hellhound', 5, 8]]], [5, [['sisyphean', 1, 2], ['hellhound', 3, 4]]], [4, [['eurynomos', 1, 2], ['lampad', 2, 3]]], [4, [['lampad', 2, 3], ['hellhound', 4, 5]]]],
  }),
  z('erebos', 'Court of Erebos', 2, 17, 'halls', {
    glow: '#3fd0c0', inlay: '#c9cdd2', boss: 'erinyes',
    intro: 'Obsidian halls and silver poplars. The three who hunt oathbreakers have your scent.',
    packs: [[8, [['shade', 6, 9], ['keres', 2, 3]]], [6, [['empusa', 2, 3]]], [5, [['drowned', 4, 6]]], [4, [['empusa', 1, 2], ['lampad', 2, 3]]]],
  }),
  z('hadesthrone', 'Throne of the Unseen', 2, 19, 'arena', {
    pack: 'erebos', glow: '#8f6fe0', inlay: '#c9cdd2', boss: 'hades', ascend: true,
    intro: 'Two thrones, one of iron and one in fruit. The warden of the dead stands up.',
    packs: [[6, [['empusa', 2, 3]]], [6, [['keres', 4, 6]]]],
  }),
  z('tartarus', 'Gates of Tartarus', 2, 20, 'ledge', {
    glow: '#ff4a3a', inlay: '#4f8f78', guardian: 'sisyphean', guardianName: 'The Unforgiven',
    intro: 'Three walls of bronze around a pit with no floor. This is the root of the mountain. Climb.',
    packs: [[7, [['hellhound', 6, 8]]], [5, [['eurynomos', 2, 3]]], [5, [['sisyphean', 1, 2], ['empusa', 1, 2]]], [4, [['empusa', 2, 3], ['keres', 3, 4]]]],
  }),
  // ── Act III: Olympus — Theomachy ──
  z('cloudgate', 'Gate of Clouds', 3, 22, 'ledge', {
    glow: '#ffe9a8', inlay: '#e6c04a', boss: 'hermes',
    intro: 'A stair above the weather. Every golden guard on it once believed an oracle, as you did.',
    packs: [[9, [['chrysos', 4, 6]]], [6, [['nephele', 3, 4]]], [5, [['hora', 2, 2], ['chrysos', 3, 4]]]],
  }),
  z('forge', 'Forge of Hephaestus', 3, 24, 'halls', {
    glow: '#ffb04a', inlay: '#e6b84a', guardian: 'khalkotauros', guardianName: 'The First Casting',
    intro: 'The lame god does not bar your way. His unfinished work does.',
    packs: [[9, [['goldmaid', 5, 8]]], [5, [['khalkotauros', 1, 2], ['goldmaid', 3, 4]]], [5, [['chrysos', 4, 6]]]],
  }),
  z('trophies', 'Field of Trophies', 3, 26, 'open', {
    glow: '#ff5a3a', inlay: '#e6b84a', boss: 'ares', ascend: true,
    intro: 'Wheat, spears, and ten thousand captured shields under a red sky.',
    packs: [[8, [['kourete', 5, 7]]], [6, [['nike', 1, 2], ['chrysos', 3, 5]]], [5, [['chrysos', 5, 7]]], [4, [['kourete', 3, 4], ['nike', 1, 1]]]],
  }),
  z('suncourt', 'Court of Sun and Moon', 3, 28, 'halls', {
    glow: '#cfe4ff', inlay: '#e6b84a', boss: 'twins',
    intro: 'Half the court is noon, half midnight. One bow, drawn from both ends.',
    packs: [[7, [['muse', 2, 3], ['kourete', 3, 4]]], [5, [['colossus', 1, 1], ['hora', 2, 2]]], [6, [['chrysos', 4, 6], ['muse', 1, 2]]], [4, [['hora', 2, 3], ['nephele', 2, 3]]]],
  }),
  z('throne', 'The Thunder Throne', 3, 30, 'arena', {
    glow: '#cfc4ff', inlay: '#e6b84a', boss: 'zeus', ascend: true, finale: true,
    intro: 'He kept every word of his oath. Show him the other way to read it.',
    packs: [[6, [['chrysos', 5, 7]]], [5, [['nike', 2, 2], ['nephele', 2, 3]]]],
  }),
];

export const HUB = z('loom', 'The Loom of the Moirai', 4, 30, 'hub', {
  glow: '#ffd257', inlay: '#ffd257', hub: true, packs: [],
  intro: 'The throne is empty. Athena left you the loom the Fates let fall. Weave, and walk the thread.',
});

// Endgame bosses: each is opened from the Loom with four shards (see data/loom.js).
export const PINNACLES = {
  typhon: z('etna', 'Etna Rift', 4, 34, 'pit', { glow: '#ff5a1f', inlay: '#ff9a4a', boss: 'typhon', packs: [] }),
  kronos: z('deeptartarus', 'The Sundial of Tartarus', 4, 36, 'pit', { pack: 'tartarus', glow: '#ffe27a', inlay: '#c9a23a', boss: 'kronos', packs: [] }),
  moirai: z('weave', 'Inside the Weave', 4, 37, 'pit', { pack: 'loom', glow: '#ffd257', inlay: '#ffd257', boss: 'moirai', packs: [] }),
  nyx: z('nyx', 'The Starless Dark', 4, 38, 'pit', { glow: '#c9d6ff', inlay: '#8f9fff', boss: 'nyx', packs: [] }),
  khaos: z('void', 'The Edge of the World', 4, 40, 'pit', { glow: '#f2efe6', inlay: '#d9a441', boss: 'khaos', packs: [] }),
};

export const ACT_NAMES = { 1: 'Act I — Hellas', 2: 'Act II — Hades', 3: 'Act III — Olympus', 4: 'The Empty Throne' };
export const ZONE_BY_ID = Object.fromEntries([...CAMPAIGN, HUB, ...Object.values(PINNACLES)].map(zn => [zn.id, zn]));
export const campaignIndex = id => CAMPAIGN.findIndex(zn => zn.id === id);

/** Area levels whose boss grants an ascendancy point, in campaign order. */
export const ASCEND_LEVELS = CAMPAIGN.filter(zn => zn.ascend).map(zn => zn.level);

/** Packs of endgame monsters woven into every thread zone. */
export const THREAD_PACKS = [[5, [['threadless', 5, 8]]], [3, [['gigas', 1, 1], ['threadless', 3, 4]]], [3, [['oneiros', 2, 3], ['threadless', 3, 5]]]];
