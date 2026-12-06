// Endgame tuning: the Loom of the Moirai. A thread is a rollable map item
// { id, tier, zone, mods } — it reopens a campaign zone at level 30 + tier with modifiers.
export const MAX_TIER = 10;
export const MAX_THREADS = 40;
export const WEAVE_COST = 3;          // threads of one tier woven into one of the next
export const SHARDS_NEEDED = 4;       // shards that open a pinnacle boss
export const BASE_LEVEL = 30;
export const STARTING_THREADS = 3;    // granted the first time Zeus falls

// Thread modifiers: `scale` multiplies monsters in the zone, `reward` is % more loot.
export const THREAD_MODS = {
  swift: { name: 'Hastened', desc: 'Monsters move 25% faster', scale: { speed: 1.25 }, reward: 15 },
  mighty: { name: 'Wrathful', desc: 'Monsters deal 30% more Damage', scale: { dmg: 1.3 }, reward: 20 },
  stout: { name: 'Unyielding', desc: 'Monsters have 50% more Life', scale: { life: 1.5 }, reward: 20 },
  teeming: { name: 'Teeming', desc: '40% larger packs', scale: { density: 1.4 }, reward: 30 },
  fated: { name: 'Fated', desc: 'Monsters have 25% more Life and deal 15% more Damage', scale: { life: 1.25, dmg: 1.15 }, reward: 25 },
};
export const THREAD_MOD_IDS = Object.keys(THREAD_MODS);

// Pinnacle bosses: threads of these tiers drop their shards.
export const PINNACLE = {
  typhon: { name: 'Typhon', shard: 'Ember of Etna', tiers: [3, 5] },
  kronos: { name: 'Kronos', shard: 'Sickle Fragment', tiers: [5, 7] },
  moirai: { name: 'The Moirai', shard: 'Cut Thread', tiers: [6, 8] },
  nyx: { name: 'Nyx', shard: 'Starless Feather', tiers: [7, 10] },
};
export const PINNACLE_IDS = Object.keys(PINNACLE);
export const FINAL_BOSS = 'khaos';

// Chance for a slain monster to drop a thread in a level 30+ zone, by rarity.
export const THREAD_DROP = { normal: 0.004, magic: 0.02, rare: 0.08, boss: 1 };
export const TIER_UP_CHANCE = 0.4;    // a dropped thread is one tier above the zone's
