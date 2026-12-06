// Creating monsters. Entities are plain mutable objects (hot path).
import { TAU, pick, rand } from '../core/util.js';
import { DMG_GROWTH, ENEMIES, LIFE_GROWTH, MONSTER_MODS, RARITY, XP_GROWTH } from '../data/enemies.js';
import { BOSSES, DEFAULT_BOSS } from '../data/bosses.js';

const NAME_A = ['Oath', 'Ash', 'Bronze', 'Hollow', 'Grave', 'Storm', 'Blood', 'Dread', 'Night', 'Gold'];
const NAME_B = ['breaker', 'maw', 'fang', 'eater', 'caller', 'heart', 'claw', 'reaver', 'bound', 'singer'];

/** Zone-wide multipliers from a Loom thread's modifiers (see data/loom.js). */
const threadScale = g => (g.zone && g.zone.thread ? g.zone.thread.scale : null);

export function spawnEnemy(g, type, x, y, rarity = 'normal') {
  const def = ENEMIES[type], R = RARITY[rarity], L = g.depth, T = threadScale(g);
  if (!def || !R) throw new Error(`spawnEnemy: unknown ${def ? `rarity "${rarity}"` : `monster "${type}"`}`);
  const mods = [];
  const pool = Object.keys(MONSTER_MODS);
  while (mods.length < R.mods) { const m = pick(pool); if (!mods.includes(m)) mods.push(m); }
  let life = def.life * LIFE_GROWTH ** (L - 1) * R.life;
  let dmg = def.dmg * DMG_GROWTH ** (L - 1) * R.dmg;
  let speed = def.speed * rand(0.92, 1.08), atkMul = 1;
  for (const m of mods) {
    const md = MONSTER_MODS[m];
    life *= md.life || 1; dmg *= md.dmg || 1; speed *= md.speed || 1; atkMul *= md.atk || 1;
  }
  if (T) { life *= T.life; dmg *= T.dmg; speed *= T.speed; }
  const nameParts = rarity === 'rare' ? [pick(NAME_A), pick(NAME_B)] : null;
  const script = def.ai === 'boss' ? BOSSES[type] || DEFAULT_BOSS : null;
  const e = {
    type, def, x, y, r: def.r * R.scale, life, maxLife: life, dmg, speed, atkMul, rarity, mods,
    xp: def.xp * XP_GROWTH ** (L - 1) * R.xp,
    name: nameParts ? nameParts.join('') : def.name, nameParts, // parts let enemyDisplayName localise it
    awake: false, wakeT: rand(0.3), los: false, losT: 0, atkT: rand(0.4, 1.4),
    state: 'idle', st: 0, flash: 0, kx: 0, ky: 0, ang: rand(TAU), anim: rand(10),
    burn: null, wither: null, chill: 0, shock: 0, dead: false, strafe: Math.random() < 0.5 ? 1 : -1,
    cx: 0, cy: 0, hitP: false, seq: 0, fireT: 0, count: 0, spiralA: 0,
    el: def.element || 'phys', bolt: def.bolt || null,
    script, phase: 0, enraged: false, divine: !!(script && script.divine), move: null,
  };
  if (script) { e.el = script.el; e.bolt = script.bolt; }
  g.enemies.push(e);
  return e;
}
