export const ENEMIES = {
  crawler: { name: 'Scrap Crawler', life: 26, dmg: 6, speed: 150, r: 13, xp: 4, ai: 'melee', atkCd: 0.9, color: '#5b6272' },
  gunner: { name: 'Rivet Gunner', life: 21, dmg: 7, speed: 95, r: 14, xp: 5, ai: 'ranged', atkCd: 1.9, range: 430, color: '#7a5c3e' },
  brute: { name: 'Piston Brute', life: 100, dmg: 15, speed: 82, r: 23, xp: 12, ai: 'charger', atkCd: 2.4, color: '#454c5c' },
  wisp: { name: 'Furnace Wisp', life: 12, dmg: 13, speed: 190, r: 11, xp: 4, ai: 'bomber', atkCd: 1, color: '#ff7a2a', glow: '#ff7a2a' },
  conduit: { name: 'Arc Conduit', life: 32, dmg: 11, speed: 100, r: 15, xp: 7, ai: 'caster', atkCd: 2.6, range: 440, color: '#3f6f8a', glow: '#66d0ff' },
  warden: { name: 'Mainspring Warden', life: 1300, dmg: 11, speed: 78, r: 46, xp: 150, ai: 'boss', atkCd: 1, color: '#8a6a2e', glow: '#ff5a3a' },
  // League-only monsters: reuse an existing `ai` and render as the type named by `shape`.
  sporeling: { name: 'Sporeling', life: 13, dmg: 5, speed: 135, r: 11, xp: 3, ai: 'melee', atkCd: 0.8, color: '#6f9a4a', glow: '#a6ff6e', shape: 'crawler' },
  riftspawn: { name: 'Seam Gnawer', life: 15, dmg: 7, speed: 175, r: 12, xp: 4, ai: 'melee', atkCd: 0.75, color: '#6a4a8a', glow: '#c06bff', shape: 'crawler' },
};

export const LIFE_GROWTH = 1.3;
export const DMG_GROWTH = 1.17;
export const XP_GROWTH = 1.13;

export const RARITY = {
  normal: { life: 1, dmg: 1, scale: 1, xp: 1, mods: 0 },
  magic: { life: 2.4, dmg: 1.15, scale: 1.12, xp: 3, mods: 1 },
  rare: { life: 6, dmg: 1.3, scale: 1.3, xp: 9, mods: 2 },
  boss: { life: 1, dmg: 1, scale: 1, xp: 1, mods: 0 },
};

export const MONSTER_MODS = {
  fast: { name: 'Fast', speed: 1.4, atk: 0.7 },
  tough: { name: 'Tough', life: 1.6 },
  deadly: { name: 'Deadly', dmg: 1.4 },
  volatile: { name: 'Volatile' },
};

// Pack templates: weights shift toward nastier mixes with depth.
export const PACKS = [
  { w: 10, types: [['crawler', 7, 11]] },
  { w: 7, types: [['crawler', 4, 6], ['gunner', 2, 4]] },
  { w: 5, types: [['gunner', 4, 6]] },
  { w: 5, types: [['brute', 1, 2], ['crawler', 3, 5]] },
  { w: 5, types: [['wisp', 5, 8]] },
  { w: 4, minDepth: 2, types: [['conduit', 2, 3], ['crawler', 4, 6]] },
  { w: 3, minDepth: 2, types: [['brute', 2, 3], ['gunner', 2, 3]] },
  { w: 3, minDepth: 3, types: [['conduit', 2, 3], ['wisp', 4, 6], ['brute', 1, 1]] },
];

export const DEPTH_NAMES = ['The Slag Gate', 'Rivet Halls', 'The Boiler Warrens', 'Cogfall', 'The Dead Assembly', 'Mainspring Deep'];
