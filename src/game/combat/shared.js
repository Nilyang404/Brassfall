// Small helpers shared by the combat modules.
import { emit as emitEvent } from '../events.js';

export function schedule(g, delay, fn) { g.timers.push({ t: delay, fn }); }

export const fmt = v => (v >= 10000 ? `${(v / 1000).toFixed(1)}k` : String(Math.max(1, Math.round(v))));
export const flatHit = (type, dmg) => ({ phys: 0, fire: 0, lightning: 0, cold: 0, styx: 0, [type]: dmg, total: dmg, crit: false });
export const HIT_COLOR = { phys: '#ffffff', fire: '#ffa25a', lightning: '#8fe0ff', cold: '#bfe4ff', styx: '#5fe0c8' };
export const roll = pct => pct > 0 && Math.random() * 100 < pct;

/** True when somebody subscribed to this event, so emitters can skip building the payload. */
export const listening = (g, type) => !!(g.listeners && g.listeners[type] && g.listeners[type].length);
export { emitEvent };

/**
 * Add `dps` for `dur` seconds to a pooled effect { dps, t }: rates add up and the remaining time
 * becomes the damage-weighted mean, so the total still to be dealt is exactly preserved.
 */
export function poolAdd(pool, dps, dur) {
  if (!(dps > 0) || !(dur > 0)) return;
  const left = pool.t > 0 ? pool.dps * pool.t : 0;
  pool.dps = (pool.t > 0 ? pool.dps : 0) + dps;
  pool.t = (left + dps * dur) / pool.dps;
}

/** Keep the stronger of an existing { dps, t } effect and a new one; a weaker one only prolongs it. */
export function strongest(slot, dps, dur) {
  if (!(slot.t > 0) || dps >= slot.dps) { slot.dps = dps; slot.t = dur; } else slot.t = Math.max(slot.t, dur * 0.5);
}

/**
 * Transient combat fields on the player (Aegis, charges, ailments). Created on first use so a
 * player object built anywhere — a save, a test — always has them.
 */
export function ensureCombat(p) {
  if (p.charges && p.ail) return p;
  p.aegis = p.sheet ? p.sheet.maxAegis : 0;
  p.aegisT = 99;
  p.charges = { fury: 0, insight: 0, resolve: 0, furyT: 0, insightT: 0, resolveT: 0 };
  p.ail = { ignite: { dps: 0, t: 0 }, bleed: { dps: 0, t: 0 }, poison: { dps: 0, t: 0, n: 0 }, shock: { amt: 0, t: 0 } };
  p.recoupPool = { dps: 0, t: 0 };
  p.entropy = Math.random() * 100;
  p.lastBlock = -99; p.lastEvade = -99; p.lastCrit = -99;
  return p;
}

/** Clear everything that should not survive a death or a zone change, and refill the Aegis. */
export function resetCombat(p) {
  ensureCombat(p);
  p.aegis = p.sheet ? p.sheet.maxAegis : 0;
  p.aegisT = 99;
  for (const k of ['ignite', 'bleed', 'poison']) { p.ail[k].dps = 0; p.ail[k].t = 0; }
  p.ail.poison.n = 0; p.ail.shock.amt = 0; p.ail.shock.t = 0;
  p.recoupPool.dps = 0; p.recoupPool.t = 0;
  p.chillT = 0;
}
