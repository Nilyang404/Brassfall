// Tracks the conditions and counters that scoped modifiers depend on, and rebuilds the
// stat sheet only when one of them actually changes.
import { recompute } from './state.js';

const RECENT = 4; // seconds that "recently" lasts
const CHECK_EVERY = 0.1;

export function noteKill(g) { g.player.killTimes.push(g.time); }
export function noteHurt(g) { g.player.lastHurt = g.time; }

/** Current context for computeSheet, derived from live game state. */
export function readContext(g) {
  const p = g.player, s = p.sheet;
  const lifeFrac = s ? p.life / s.maxLife : 1;
  while (p.killTimes.length && g.time - p.killTimes[0] > RECENT) p.killTimes.shift();
  return {
    conds: {
      lowLife: lifeFrac < 0.35, fullLife: lifeFrac >= 0.99, lowMana: p.mana < p.manaCap * 0.25,
      recentKill: p.killTimes.length > 0, recentHit: g.time - p.lastHurt < RECENT,
      channeling: !!p.channel, moving: !!p.moving, still: !p.moving, buffed: p.buffs.length > 0,
    },
    counts: {
      recentKills: p.killTimes.length,
      heralds: Object.values(p.heralds).filter(Boolean).length,
      sentries: g.sentries.length, mines: (g.mines || []).length,
      missingLife: Math.floor(Math.max(0, 1 - lifeFrac) * 10), levels: Math.floor(p.level / 5),
    },
  };
}

const keyOf = ctx => Object.values(ctx.conds).map(v => (v ? 1 : 0)).join('') + Object.values(ctx.counts).join(',');

export function refreshConditions(g, dt) {
  const p = g.player;
  p.ctxT -= dt;
  if (p.ctxT > 0) return;
  p.ctxT = CHECK_EVERY;
  const ctx = readContext(g);
  const key = keyOf(ctx);
  if (key === p.ctxKey) return;
  p.ctxKey = key;
  p.conds = ctx.conds; p.counts = ctx.counts;
  recompute(p);
}
