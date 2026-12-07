// Creating monsters. Entities are plain mutable objects (hot path).
import { TAU, pick, rand } from '../core/util.js';
import { DMG_GROWTH, ENEMIES, LIFE_GROWTH, RARITY, XP_GROWTH } from '../data/enemies.js';
import { MONSTER_MODS, MONSTER_MOD_IDS, MOD_RULES } from '../data/monsterMods.js';
import { profileOf } from '../data/monsterProfiles.js';
import { BOSSES, DEFAULT_BOSS } from '../data/bosses.js';
import { monsterArmour } from '../systems/damage.js';

const NAME_A = ['Oath', 'Ash', 'Bronze', 'Hollow', 'Grave', 'Storm', 'Blood', 'Dread', 'Night', 'Gold'];
const NAME_B = ['breaker', 'maw', 'fang', 'eater', 'caller', 'heart', 'claw', 'reaver', 'bound', 'singer'];

/** Zone-wide multipliers from a Loom thread's modifiers (see data/loom.js). */
const threadScale = g => (g.zone && g.zone.thread ? g.zone.thread.scale : null);

function rollMods(n) {
  const mods = [];
  while (mods.length < n) { const m = pick(MONSTER_MOD_IDS); if (!mods.includes(m)) mods.push(m); }
  return mods;
}

/** Stats a monster's modifiers change, folded over its base numbers and profile. */
function applyMods(base, mods, profile) {
  const out = { ...base, res: { ...profile.res }, mix: { ...profile.mix }, armourTier: profile.armour, regen: 0 };
  for (const m of mods) {
    const md = MONSTER_MODS[m];
    out.life *= md.life || 1; out.dmg *= md.dmg || 1; out.speed *= md.speed || 1; out.atkMul *= md.atk || 1;
    out.armourTier += md.armour || 0;
    out.regen += md.regen || 0;
    if (md.res) for (const t of Object.keys(md.res)) out.res[t] = (out.res[t] || 0) + md.res[t];
    if (md.add) {
      for (const t of Object.keys(md.add)) out.mix[t] = (out.mix[t] || 0) + md.add[t];
      out.dmg *= MOD_RULES.addDmg;
    }
  }
  return out;
}

/** Combat fields every monster starts with (ailments, debuffs, modifier state). */
const freshCombat = () => ({
  burn: null, bleed: null, poison: null, wither: null, chill: 0, chillAmt: 0, shock: 0, shockAmt: 0, freeze: 0,
  debuffs: [], resUp: 0, resDown: null, takenUp: 1, slowed: 0,
  soul: 0, auraDmg: 1, auraSpeed: 1, auraRes: 0, auraT: 0, dmgF: 1, speedF: 1, dartT: 0, lastSource: null, lastSkill: null,
});

/** `forced` (optional) replaces the rolled modifiers: tests and scripted encounters use it. */
export function spawnEnemy(g, type, x, y, rarity = 'normal', forced = null) {
  const def = ENEMIES[type], R = RARITY[rarity], L = g.depth, T = threadScale(g);
  if (!def || !R) throw new Error(`spawnEnemy: unknown ${def ? `rarity "${rarity}"` : `monster "${type}"`}`);
  if (forced && !forced.every(m => MONSTER_MODS[m])) throw new Error(`spawnEnemy: unknown modifier in ${forced}`);
  const mods = forced ? [...forced] : rollMods(R.mods);
  const base = { life: def.life * LIFE_GROWTH ** (L - 1) * R.life, dmg: def.dmg * DMG_GROWTH ** (L - 1) * R.dmg, speed: def.speed * rand(0.92, 1.08), atkMul: 1 };
  const s = applyMods(base, mods, profileOf(type));
  if (T) { s.life *= T.life; s.dmg *= T.dmg; s.speed *= T.speed; }
  const nameParts = rarity === 'rare' ? [pick(NAME_A), pick(NAME_B)] : null;
  const script = def.ai === 'boss' ? BOSSES[type] || DEFAULT_BOSS : null;
  const e = {
    type, def, x, y, r: def.r * R.scale, life: s.life, maxLife: s.life, dmg: s.dmg, speed: s.speed, atkMul: s.atkMul, rarity, mods,
    level: L,
    res: s.res, mix: s.mix, armour: monsterArmour(s.armourTier, L), regen: s.regen,
    xp: def.xp * XP_GROWTH ** (L - 1) * R.xp,
    name: nameParts ? nameParts.join('') : def.name, nameParts, // parts let enemyDisplayName localise it
    awake: false, wakeT: rand(0.3), los: false, losT: 0, atkT: rand(0.4, 1.4),
    state: 'idle', st: 0, flash: 0, kx: 0, ky: 0, ang: rand(TAU), anim: rand(10),
    dead: false, strafe: Math.random() < 0.5 ? 1 : -1,
    cx: 0, cy: 0, hitP: false, seq: 0, fireT: 0, count: 0, spiralA: 0,
    el: def.element || 'phys', bolt: def.bolt || null,
    script, phase: 0, enraged: false, divine: !!(script && script.divine), move: null,
    ...freshCombat(),
  };
  if (script) { e.el = script.el; e.bolt = script.bolt; }
  g.enemies.push(e);
  return e;
}
