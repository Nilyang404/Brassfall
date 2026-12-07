// Ground loot. Entries are { x0, y0, x, y, t, item } or { x0, y0, x, y, t, currency: { id, count } }.
import { TAU, rand } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { isCurrency, rollBasicCurrency } from '../data/currency.js';
import { openPointNear } from './world.js';

function landingSpot(g, x, y) {
  const a = rand(TAU), d = rand(20, 70);
  return openPointNear(g.level, x + Math.cos(a) * d, y + Math.sin(a) * d) || { x, y };
}

export function dropItem(g, x, y, item) {
  if (!item) return;
  const spot = landingSpot(g, x, y);
  g.loot.push({ x0: x, y0: y, x: spot.x, y: spot.y, t: 0, item });
  if (item.rarity === 'unique') sfx('unique'); else if (item.rarity === 'rare') sfx('rare');
}

/** Drop an item the player threw away: it lies where it lands until picked up with F. */
export function dropByHand(g, item) {
  const p = g.player;
  const spot = landingSpot(g, p.x, p.y);
  g.loot.push({ x0: p.x, y0: p.y, x: spot.x, y: spot.y, t: 0, item, manual: true });
}

export function dropCurrency(g, x, y, id, count = 1) {
  if (!isCurrency(id) || !(count >= 1)) return;
  const spot = landingSpot(g, x, y);
  g.loot.push({ x0: x, y0: y, x: spot.x, y: spot.y, t: 0, currency: { id, count: Math.floor(count) } });
}

// Basic currency per monster rarity: [guaranteed stacks, extra attempts, chance per attempt].
export const CURRENCY_DROPS = {
  normal: [0, 1, 0.045],
  magic: [0, 1, 0.16],
  rare: [0, 2, 0.4],
  boss: [3, 3, 0.5],
};

/** How many basic-currency stacks a monster of this rarity drops. */
export function rollCurrencyStacks(rarity, rng = Math.random) {
  const cfg = CURRENCY_DROPS[rarity];
  if (!cfg) return 0;
  let n = cfg[0];
  for (let i = 0; i < cfg[1]; i++) if (rng() < cfg[2]) n++;
  return n;
}

/**
 * Monsters shed crafting currency (basic orbs, essences, seals, the Styx phial, Asphodel seeds),
 * gated by the zone level; league currencies come from league content.
 */
export function dropMonsterCurrency(g, e, rng = Math.random) {
  const stacks = rollCurrencyStacks(e.rarity, rng);
  const level = Number.isFinite(e.level) ? e.level : g.depth;
  for (let i = 0; i < stacks; i++) dropCurrency(g, e.x, e.y, rollBasicCurrency(rng, level), 1);
}
