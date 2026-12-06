// Pure derivation of what the music should be doing from the game state.
// Every field of `g` may be missing or malformed.

const RARITY_WEIGHT = { normal: 1, magic: 1.6, rare: 3, unique: 5, boss: 6 };
const COMBAT_SCALE = 7;        // threat weight at which combat ≈ 0.63
const DANGER_LIFE = 0.35;      // life fraction below which danger starts rising

const clamp01 = x => Math.max(0, Math.min(1, x));

/**
 * @returns {{mode:'title'|'play'|'dead', paused:boolean, combat:number, boss:number, danger:number, depth:number}}
 * combat/boss/danger are 0..1.
 */
export function deriveMusicState(g) {
  const s = { mode: 'title', paused: false, combat: 0, boss: 0, danger: 0, depth: 1 };
  if (!g || typeof g !== 'object') return s;
  if (g.state === 'play' || g.state === 'dead') s.mode = g.state;
  s.paused = !!g.paused;
  if (Number.isFinite(g.depth)) s.depth = Math.max(1, Math.floor(g.depth));
  if (s.mode !== 'play') return s;

  let threat = 0;
  if (Array.isArray(g.enemies)) {
    for (const e of g.enemies) {
      if (e && e.awake && !e.dead) threat += RARITY_WEIGHT[e.rarity] ?? 1;
    }
  }
  s.combat = clamp01(1 - Math.exp(-threat / COMBAT_SCALE));

  const b = g.boss;
  if (b && typeof b === 'object' && b.awake && !b.dead) s.boss = 1;

  const life = g.player?.life, maxLife = g.player?.sheet?.maxLife;
  if (Number.isFinite(life) && Number.isFinite(maxLife) && maxLife > 0) {
    s.danger = clamp01((DANGER_LIFE - life / maxLife) / DANGER_LIFE);
  }
  return s;
}
