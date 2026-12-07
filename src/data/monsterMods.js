// Magic and rare monster modifiers. Each is plain data read by game/spawn.js (stat changes) and
// game/combat/monsterMods.js (behaviour). `tint` is the colour of the mote that tells it apart.
//   life / dmg / speed / atk   multipliers (atk < 1 attacks more often)
//   res  { fire, cold, lightning, styx } added resistances      armour  extra armour tiers
//   add  { type: share }  extra damage types folded into its hits (and dmg × addDmg)
//   regen  share of maximum Life regenerated per second
//   aura   { r, dmg, speed, res }  what nearby allies (not itself) gain
//   onHit  'bleed' | 'poison'      leech  share of damage dealt healed   manaBurn  share drained as Mana
//   shield  hits from beyond `shieldR` deal `shieldTaken` of their damage
//   soul / elusive / onDeath ('blast' | 'split')  see game/combat/monsterMods.js
export const MOD_RULES = {
  addDmg: 1.15, auraR: 320, shieldR: 170, shieldTaken: 0.3, soulR: 420, soulMax: 10, soulStep: 0.1, soulHeal: 0.1,
  elusiveChance: 0.35, elusiveCd: 2.5, elusiveDist: 150, splitLife: 0.4, bleedRate: 0.25, poisonRate: 0.15,
};

export const MONSTER_MODS = {
  fast: { name: 'Fast', desc: 'Moves and attacks faster', speed: 1.4, atk: 0.7, tint: '#e8f0ff' },
  tough: { name: 'Tough', desc: 'Has far more Life', life: 1.6 },
  deadly: { name: 'Deadly', desc: 'Hits much harder', dmg: 1.4, tint: '#ff3a2a' },
  volatile: { name: 'Volatile', desc: 'Its corpse bursts into flame', onDeath: 'blast', tint: '#ff9a3a' },
  pyre: { name: 'Pyre-touched', desc: 'Hits add Fire damage; resists Fire', add: { fire: 0.6 }, res: { fire: 40 }, tint: '#ff7a2a' },
  rime: { name: 'Rime-touched', desc: 'Hits add Cold damage; resists Cold', add: { cold: 0.6 }, res: { cold: 40 }, tint: '#9fd8ff' },
  thunder: { name: 'Thunder-touched', desc: 'Hits add Lightning damage; resists Lightning', add: { lightning: 0.6 }, res: { lightning: 40 }, tint: '#cfe4ff' },
  styxborn: { name: 'Styx-steeped', desc: 'Hits add Styx damage; resists Styx', add: { styx: 0.4 }, res: { styx: 30 }, tint: '#3fd0c0' },
  regenerating: { name: 'Hydra-blooded', desc: 'Regenerates 1.5% of its Life every second', regen: 0.015, tint: '#7dff9a' },
  mightAura: { name: 'War-banner', desc: 'Nearby allies deal 25% more damage', aura: { dmg: 1.25 }, tint: '#ff5a3a' },
  hasteAura: { name: 'Wind-crier', desc: 'Nearby allies move and attack 20% faster', aura: { speed: 1.2 }, tint: '#e8f0ff' },
  wardAura: { name: 'Bronze Ward', desc: 'Nearby allies gain 25% to all Resistances', aura: { res: 25 }, tint: '#d9a441' },
  soulDrinker: { name: 'Soul-drinker', desc: 'Grows stronger and heals as nearby allies die', soul: true, tint: '#5fe0c8' },
  lacerating: { name: 'Lacerating', desc: 'Hits cause Bleeding', onHit: 'bleed', tint: '#c22f2f' },
  venomous: { name: 'Venomous', desc: 'Hits Poison', onHit: 'poison', tint: '#9adf4a' },
  shieldBearer: { name: 'Hoplon-bearer', desc: 'Takes 70% less damage from hits beyond arm\'s reach', shield: true, tint: '#d9a441' },
  splitting: { name: 'Sown', desc: 'Splits in two when slain', onDeath: 'split', tint: '#cbbf9a' },
  bloodthirsty: { name: 'Bloodthirsty', desc: 'Heals for a third of the damage it deals', leech: 0.33, tint: '#c22f2f' },
  armoured: { name: 'Bronze-plated', desc: 'Heavily armoured', armour: 3, life: 1.15 },
  elusive: { name: 'Skittish', desc: 'Darts away when struck', elusive: true, speed: 1.15, tint: '#b8f4ff' },
  manaBurn: { name: 'Lethe-touched', desc: 'Hits drain your Mana', manaBurn: 0.5, tint: '#6b8cff' },
};

export const MONSTER_MOD_IDS = Object.keys(MONSTER_MODS);
