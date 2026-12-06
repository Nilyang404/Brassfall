export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const easeOut = t => 1 - (1 - t) ** 3;

/** Deterministic PRNG so levels and tests are reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick from [{w: weight, ...}] proportionally to weight. */
export function weighted(items, rng = Math.random) {
  let total = 0;
  for (const it of items) total += it.w;
  let roll = rng() * total;
  for (const it of items) {
    roll -= it.w;
    if (roll <= 0) return it;
  }
  return items[items.length - 1];
}
