// Small helpers shared by the passive-tree data files. A node's `mods` is any source shape
// understood by systems/stats.js (plain, scoped, or nested arrays).

/** Applies only to skills with any of these tags. */
export const tag = (t, mods) => ({ mods, tag: t });
/** Applies only while a condition holds. */
export const when = (cond, mods) => ({ mods, cond });
/** Applies only while a condition does not hold. */
export const unless = (cond, mods) => ({ mods, cond, not: true });
/** Scales with a counter, capped at `max`. */
export const per = (counter, max, mods) => ({ mods, per: counter, max });

const DEG = Math.PI / 180;
/** Point at `deg` degrees (0 = east, 90 = south, as on screen) and radius `r`. */
export const polar = (deg, r, cx = 0, cy = 0) => ({ x: cx + Math.cos(deg * DEG) * r, y: cy + Math.sin(deg * DEG) * r });
export const round1 = v => Math.round(v * 10) / 10;
