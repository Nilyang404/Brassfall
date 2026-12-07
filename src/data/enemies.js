// Monsters and bosses of THEOMACHIA. Numbers are level-1 baselines (see DesignDoc/data/bestiary-*.mjs);
// actual values scale by LIFE_GROWTH / DMG_GROWTH per area level. `ai` picks the behaviour in
// game/enemies.js; bosses also need an entry in data/bosses.js. `bolt` colours a monster's
// spells and projectiles, `element` is the damage type of its ranged attacks.
const mon = (name, life, dmg, speed, r, xp, ai, atkCd, color, extra = {}) =>
  ({ name, life, dmg, speed, r, xp, ai, atkCd, color, ...extra });
const boss = (name, title, life, dmg, speed, r, xp, color, glow) =>
  ({ name, title, life, dmg, speed, r, xp, ai: 'boss', atkCd: 1, color, glow });

export const ENEMIES = {
  // ── Act I: Hellas ──
  satyr: mon('Satyr Reveler', 24, 6, 155, 13, 4, 'melee', 0.9, '#5e4630'),
  spartoi: mon('Spartoi', 38, 8, 110, 14, 6, 'melee', 1.1, '#cbbf9a', { glow: '#6fe08a' }),
  centaur: mon('Centaur Raider', 90, 14, 120, 22, 12, 'charger', 2.4, '#6a3f24'),
  harpy: mon('Harpy', 16, 9, 200, 12, 5, 'swooper', 2.0, '#6b5e4f'),
  maenad: mon('Maenad', 28, 10, 105, 13, 8, 'caster', 2.8, '#d9cfbb', { range: 420, bolt: '#b06bd8', element: 'styx' }),
  cyclops: mon('Cyclops Herdsman', 220, 18, 70, 30, 30, 'brute', 2.6, '#8b8372', { range: 520, glow: '#e0a23a', bolt: '#c9b48a' }),
  marshserpent: mon('Lernaean Spawn', 22, 8, 90, 13, 6, 'ranged', 2.0, '#24402f', { range: 440, bolt: '#9adf4a', element: 'styx' }),
  stymphalian: mon('Stymphalian Bird', 14, 7, 170, 11, 5, 'ranged', 1.6, '#a9772f', { range: 460, bolt: '#d9a441', volley: 3 }),
  petrified: mon('Petrified Sentinel', 70, 13, 80, 16, 10, 'melee', 1.5, '#b9b4a8', { glow: '#b6c94a' }),
  // ── Act II: Hades ──
  shade: mon('Restless Shade', 20, 6, 140, 12, 4, 'melee', 0.8, '#7fb0a8', { glow: '#7fffd8' }),
  drowned: mon('Coinless Drowned', 46, 9, 95, 14, 7, 'melee', 1.3, '#c9d2c8'),
  keres: mon('Ker', 26, 12, 210, 13, 8, 'swooper', 2.2, '#1f2433'),
  lampad: mon('Lampad', 30, 11, 100, 13, 8, 'caster', 2.6, '#b8c8cf', { range: 460, glow: '#7dff9a', bolt: '#7dff9a', element: 'fire' }),
  hellhound: mon('Hellhound Whelp', 30, 9, 205, 14, 6, 'melee', 0.9, '#1d1a18', { glow: '#ff6a1f' }),
  sisyphean: mon('Sisyphean', 200, 17, 65, 28, 28, 'brute', 3.0, '#8e7f72', { range: 700, bolt: '#5a5660' }),
  eurynomos: mon('Eurynomos', 120, 14, 125, 18, 20, 'melee', 1.2, '#16233a'),
  empusa: mon('Empusa', 85, 16, 170, 14, 18, 'assassin', 1.4, '#d8c9bd', { glow: '#ff7a2a' }),
  // ── Act III: Olympus ──
  chrysos: mon('Chrysos Guard', 44, 10, 120, 14, 8, 'melee', 1.0, '#d9a441', { glow: '#fff6d8' }),
  hora: mon('Hora', 36, 12, 100, 13, 10, 'caster', 3.0, '#e8c04a', { range: 480, bolt: '#ffe9a8', element: 'cold' }),
  nephele: mon('Nephele', 26, 13, 115, 14, 8, 'caster', 2.4, '#f2f4f8', { range: 460, bolt: '#b89cff', element: 'lightning' }),
  goldmaid: mon('Golden Handmaid', 40, 11, 135, 13, 8, 'bomber', 1.0, '#e6b84a', { glow: '#ff5a2a' }),
  khalkotauros: mon('Khalkotauros', 190, 18, 100, 28, 26, 'charger', 2.6, '#8a6a3a', { glow: '#ff5a2a' }),
  nike: mon('Nike', 110, 15, 190, 15, 22, 'swooper', 1.8, '#f4f1ea'),
  kourete: mon('Kourete', 60, 12, 150, 14, 10, 'melee', 1.1, '#e3dccb'),
  muse: mon('Muse', 34, 10, 105, 13, 10, 'caster', 3.2, '#f2efe6', { range: 520, bolt: '#ffe27a', element: 'lightning' }),
  colossus: mon('Marble Colossus', 260, 20, 60, 34, 34, 'brute', 3.0, '#f1eee6', { range: 600, glow: '#ffd257', bolt: '#f1eee6' }),
  // ── Endgame: the Empty Throne ──
  threadless: mon('Threadless', 50, 12, 165, 13, 10, 'melee', 0.9, '#cfc9bb', { glow: '#ffd257' }),
  gigas: mon('Gigas', 300, 22, 85, 34, 40, 'brute', 2.8, '#3a3536', { range: 650, glow: '#ff7a2a', bolt: '#ff7a2a', element: 'fire' }),
  oneiros: mon('Oneiros', 40, 14, 130, 13, 12, 'caster', 2.6, '#0c1024', { range: 480, bolt: '#8f7fff', element: 'styx' }),

  // ── Bosses ──
  hydra: boss('Hydra of Lerna', 'Keeper of the First Fire', 1500, 12, 0, 60, 180, '#1f4a44', '#ff9a3a'),
  minotaur: boss('Asterion the Minotaur', 'Keeper of the Second Fire', 1700, 15, 95, 40, 220, '#3a2a22', '#ffb04a'),
  medusa: boss('Medusa', 'Keeper of the Third Fire', 1400, 16, 115, 30, 240, '#7f9a8c', '#ffe27a'),
  eagle: boss('Aetos Kaukasios', "Zeus's Instrument", 2200, 17, 180, 55, 400, '#a9772f', '#bfe9ff'),
  charon: boss('Charon', 'The Ferryman', 1500, 14, 90, 34, 280, '#6b6256', '#7dff9a'),
  cerberus: boss('Cerberus', 'Warden of the Gate', 2200, 16, 130, 60, 360, '#17151a', '#ff6a1f'),
  erinyes: boss('The Erinyes', 'Hunters of Oathbreakers', 2400, 15, 150, 26, 420, '#151316', '#c22f2f'),
  hades: boss('Hades', 'Lord of the Dead', 3600, 19, 100, 38, 700, '#9ea3a8', '#3fd0c0'),
  hermes: boss('Hermes', 'The Liar', 1700, 16, 260, 24, 520, '#d8a878', '#ff9a3a'),
  ares: boss('Ares', 'God of War', 2500, 21, 125, 40, 640, '#a9683a', '#ff3a1f'),
  twins: boss('Apollo & Artemis', 'Sun and Moon', 3000, 19, 150, 26, 760, '#e6b84a', '#cfe4ff'),
  zeus: boss('Zeus', 'King of the Gods', 4400, 23, 110, 46, 1500, '#e9e4da', '#cfc4ff'),
  typhon: boss('Typhon', 'Father of Monsters', 6500, 24, 0, 120, 3000, '#201c1c', '#ff5a1f'),
  kronos: boss('Kronos', 'Devourer of Time', 7200, 25, 90, 60, 3600, '#8a6a3a', '#ffe27a'),
  moirai: boss('The Moirai', 'Weavers of Fate', 7000, 22, 0, 40, 3800, '#d8cfbb', '#ffd257'),
  nyx: boss('Nyx', 'Night Herself', 7800, 26, 140, 50, 4200, '#141a3a', '#c9d6ff'),
  khaos: boss('Khaos', 'The First Rift', 12000, 28, 0, 200, 9000, '#0a0a0c', '#f2efe6'),

  // League-only monsters: reuse an existing `ai` and render as the model named by `shape`.
  sporeling: mon('Blightling', 13, 5, 135, 11, 3, 'melee', 0.8, '#6f9a4a', { glow: '#a6ff6e', shape: 'satyr' }),
  riftspawn: mon('Rift Shade', 15, 7, 175, 12, 4, 'melee', 0.75, '#6a4a8a', { glow: '#c06bff', shape: 'shade' }),
};

export const BOSS_IDS = Object.keys(ENEMIES).filter(id => ENEMIES[id].ai === 'boss');

// Per-level growth. Life and experience follow the design's numbers table (DesignDoc/docs/08);
// damage grows slower than its 1.10 because player life here comes mostly from gear and levels.
// v0.4: 1.15 → 1.14, because monsters now resist and wear armour (≈ 10–30% mitigation by Act III).
export const LIFE_GROWTH = 1.14;
export const DMG_GROWTH = 1.075;
export const XP_GROWTH = 1.13;

export const RARITY = {
  normal: { life: 1, dmg: 1, scale: 1, xp: 1, mods: 0 },
  magic: { life: 2.4, dmg: 1.15, scale: 1.12, xp: 3, mods: 1 },
  rare: { life: 6, dmg: 1.3, scale: 1.3, xp: 9, mods: 2 },
  boss: { life: 1, dmg: 1, scale: 1, xp: 1, mods: 0 },
};

// Resistances, armour and damage mixes: data/monsterProfiles.js. Magic/rare modifiers: data/monsterMods.js.
export { MONSTER_MODS, MONSTER_MOD_IDS } from './monsterMods.js';
export { PROFILES, profileOf } from './monsterProfiles.js';
