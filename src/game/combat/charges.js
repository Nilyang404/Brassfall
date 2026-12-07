// Fury, Insight and Resolve charges: counts with a shared refresh timer per kind. What a charge
// is worth lives in the stat sheet (systems/stats.js folds `per: 'fury'` sources by the count).
import { CHARGES } from '../../systems/combatConst.js';
import { ensureCombat } from './shared.js';

const isKind = kind => CHARGES.kinds.includes(kind);
const maxOf = (p, kind) => (p.sheet && p.sheet.charges ? p.sheet.charges.max[kind] : CHARGES.max);
const durationOf = p => (p.sheet && p.sheet.charges ? p.sheet.charges.duration : CHARGES.duration);
/** Ask conditions.js to rebuild the sheet on its next pass instead of waiting for its timer. */
const touch = p => { p.ctxT = 0; };

export const chargeCount = (p, kind) => (p.charges ? p.charges[kind] || 0 : 0);

/** Gain `n` charges of a kind (capped) and refresh their duration. Returns the new count. */
export function gainCharge(g, kind, n = 1) {
  if (!isKind(kind)) throw new Error(`gainCharge: unknown charge "${kind}"`);
  const p = ensureCombat(g.player), c = p.charges;
  const next = Math.min(maxOf(p, kind), c[kind] + Math.max(0, Math.floor(n)));
  if (next > 0) c[`${kind}T`] = durationOf(p);
  if (next !== c[kind]) { c[kind] = next; touch(p); }
  return next;
}

/** Remove every charge of a kind (skills that consume them). Returns how many were spent. */
export function spendCharges(g, kind) {
  if (!isKind(kind)) throw new Error(`spendCharges: unknown charge "${kind}"`);
  const p = ensureCombat(g.player), had = p.charges[kind];
  if (had > 0) { p.charges[kind] = 0; p.charges[`${kind}T`] = 0; touch(p); }
  return had;
}

/** Charges of a kind all expire together when their timer runs out. */
export function tickCharges(g, dt) {
  const p = g.player, c = p.charges;
  const linger = !!(p.sheet && p.sheet.flags && p.sheet.flags.flagChargesLinger);
  for (const kind of CHARGES.kinds) {
    if (c[kind] <= 0) continue;
    const cap = maxOf(p, kind);
    if (c[kind] > cap) { c[kind] = cap; touch(p); }
    if (linger) continue;
    c[`${kind}T`] -= dt;
    if (c[`${kind}T`] <= 0) { c[kind] = 0; touch(p); }
  }
}
