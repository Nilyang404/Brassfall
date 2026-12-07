// Passive-tree rules. Pure functions over an "allocation": an array of node ids and mastery ids
// (both cost one point each). The class start is implicit and never stored; the other classes'
// starts are walls. Every function returns new arrays and never mutates its input.
import { CLUSTERS, MASTERIES, PASSIVES, START_IDS, START_OF } from '../data/tree/index.js';
import { CAMPAIGN } from '../data/zones.js';
import * as CURRENCIES from '../data/currency.js';

const { CURRENCY } = CURRENCIES;

/** Below this level every refund is free, so new players can experiment. */
export const FREE_RESPEC_LEVEL = 12;

const isStr = v => typeof v === 'string';
const isNode = id => isStr(id) && Object.hasOwn(PASSIVES, id) && PASSIVES[id].kind !== 'start';
export const isMasteryId = id => isStr(id) && Object.hasOwn(MASTERIES, id);
export const startOf = classId => (isStr(classId) && Object.hasOwn(START_OF, classId) ? START_OF[classId] : null);

/** Allocated graph nodes (no masteries) as a Set. */
const nodeSet = allocated => new Set(allocated.filter(isNode));

// ---------- budget ----------

/** Passive points earned from campaign bosses: one per boss zone cleared (12 in all). */
export function campaignBonus(story) {
  const cleared = story && Number.isFinite(story.cleared) ? Math.max(0, Math.min(CAMPAIGN.length, Math.floor(story.cleared))) : 0;
  return CAMPAIGN.slice(0, cleared).filter(z => z.boss).length;
}
export const MAX_CAMPAIGN_BONUS = CAMPAIGN.filter(z => z.boss).length;

/** Total points for a character: one per level after the first, plus campaign bosses. */
export function passiveBudget(level, story) {
  const lv = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return lv - 1 + campaignBonus(story);
}
export const pointsSpent = allocated => (Array.isArray(allocated) ? allocated.length : 0);
/** Points left for a player-like `{ level, story, passives }`. */
export const passivePointsLeft = p => passiveBudget(p.level, p.story) - pointsSpent(p.passives);

// ---------- graph ----------

/** Node ids reachable from the class start through allocated nodes (start included). */
export function connectedFrom(classId, allocated) {
  const start = startOf(classId);
  if (!start) return new Set();
  const have = nodeSet(allocated);
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    for (const l of PASSIVES[queue.pop()].links) {
      if (!seen.has(l) && have.has(l)) { seen.add(l); queue.push(l); }
    }
  }
  return seen;
}

/** A node may be allocated when it is free and touches the start or an allocated node. */
export function canAllocate(id, allocated, classId) {
  const start = startOf(classId);
  if (!start || !isNode(id) || allocated.includes(id)) return false;
  return PASSIVES[id].links.some(l => l === start || allocated.includes(l));
}

/** The allocated notables of a cluster. */
export const clusterNotables = (clusterId, allocated) =>
  (Object.hasOwn(CLUSTERS, clusterId) ? CLUSTERS[clusterId].notables.filter(n => allocated.includes(n)) : []);
export const masteryUnlocked = (clusterId, allocated) => clusterNotables(clusterId, allocated).length > 0;
/** The mastery id chosen in a cluster, or null. */
export const chosenMastery = (clusterId, allocated) => allocated.find(id => isMasteryId(id) && MASTERIES[id].cluster === clusterId) || null;

/**
 * Why a node cannot be refunded, or null if it can: 'notAllocated', 'orphans' (other nodes would
 * lose their path to the start) or 'mastery' (it is the last notable under a chosen mastery).
 */
export function refundBlocker(id, allocated, classId) {
  if (!allocated.includes(id)) return 'notAllocated';
  if (isMasteryId(id)) return null;
  const rest = allocated.filter(n => n !== id);
  const reach = connectedFrom(classId, rest);
  if (rest.some(n => isNode(n) && !reach.has(n))) return 'orphans';
  const cluster = PASSIVES[id].cluster;
  if (PASSIVES[id].kind === 'notable' && chosenMastery(cluster, rest) && !masteryUnlocked(cluster, rest)) return 'mastery';
  return null;
}
export const canRefund = (id, allocated, classId) => refundBlocker(id, allocated, classId) === null;

/** Allocate a node; returns the new allocation or null when not allowed or out of points. */
export function allocate(allocated, id, classId, pointsLeft = Infinity) {
  if (pointsLeft < 1 || !canAllocate(id, allocated, classId)) return null;
  return [...allocated, id];
}
export function refund(allocated, id, classId) {
  return canRefund(id, allocated, classId) ? allocated.filter(n => n !== id) : null;
}

/** Pick mastery `masteryId`, replacing the cluster's previous choice (which counts as one refund). */
export function chooseMastery(allocated, masteryId, pointsLeft = Infinity) {
  if (!isMasteryId(masteryId) || allocated.includes(masteryId)) return null;
  const { cluster } = MASTERIES[masteryId];
  if (!masteryUnlocked(cluster, allocated)) return null;
  const prior = chosenMastery(cluster, allocated);
  if (!prior && pointsLeft < 1) return null;
  return [...allocated.filter(id => id !== prior), masteryId];
}
export const clearMastery = (allocated, clusterId) => {
  const prior = chosenMastery(clusterId, allocated);
  return prior ? allocated.filter(id => id !== prior) : null;
};

/** Shortest list of unallocated nodes that would connect `id` to the allocation (id last), or null. */
export function pathTo(id, allocated, classId) {
  const start = startOf(classId);
  if (!start || !isNode(id)) return null;
  if (allocated.includes(id)) return [];
  const have = connectedFrom(classId, allocated);
  const prev = new Map([[id, null]]);
  const queue = [id];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    for (const l of PASSIVES[cur].links) {
      if (have.has(l)) return walkBack(prev, cur);
      if (prev.has(l) || START_IDS.includes(l)) continue;
      prev.set(l, cur);
      queue.push(l);
    }
  }
  return null;
}
/** Follow `prev` from the node touching the allocation back to the target. */
function walkBack(prev, from) {
  const out = [];
  for (let cur = from; cur !== null; cur = prev.get(cur)) out.push(cur);
  return out;
}

// ---------- sources ----------

/** Modifier sources of an allocation: nodes and masteries. Unknown ids are skipped. */
export const passiveSources = allocated =>
  (Array.isArray(allocated) ? allocated : []).map(id => (isNode(id) ? PASSIVES[id].mods : isMasteryId(id) ? MASTERIES[id].mods : null)).filter(Boolean);

// ---------- respec ----------

const RESPEC_FALLBACK = 'respec';
/** The respec currency: the id data/currency.js exports, else one of kind 'respec', else the fallback id. */
export const RESPEC_CURRENCY = CURRENCIES.RESPEC_CURRENCY
  || Object.keys(CURRENCY).find(id => CURRENCY[id] && CURRENCY[id].kind === 'respec') || RESPEC_FALLBACK;
/** True when refunds are actually charged (the currency exists in data/currency.js). */
export const respecCharged = () => Object.hasOwn(CURRENCY, RESPEC_CURRENCY);

/** Currency needed to refund `points` points at `level`. */
export function respecCost(points, level) {
  if (!respecCharged() || !(level >= FREE_RESPEC_LEVEL)) return 0;
  return Math.max(0, Math.floor(points) || 0);
}
/** The wallet after paying for `points` refunds, or null when it cannot pay. Never mutates. */
export function payRespec(wallet, points, level) {
  const cost = respecCost(points, level);
  if (cost === 0) return { ...wallet };
  const have = (wallet && wallet[RESPEC_CURRENCY]) || 0;
  if (have < cost) return null;
  const out = { ...wallet, [RESPEC_CURRENCY]: have - cost };
  if (out[RESPEC_CURRENCY] === 0) delete out[RESPEC_CURRENCY];
  return out;
}

// ---------- saves ----------

const MAX_SAVED_IDS = 2000;

/** Allocated node ids in breadth-first order from the start, so any prefix stays connected. */
function bfsOrder(start, wanted) {
  const order = [];
  const seen = new Set([start]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    for (const l of PASSIVES[queue[i]].links) {
      if (seen.has(l) || !wanted.has(l)) continue;
      seen.add(l);
      order.push(l);
      queue.push(l);
    }
  }
  return order;
}

/**
 * Rebuild an allocation from untrusted save data (an array, or an object with `passives`):
 * unknown, duplicate and disconnected ids are dropped, at most one mastery per unlocked cluster
 * is kept, and the result never exceeds `budget` (nodes nearest the start are kept first).
 */
export function sanitizePassives(raw, classId, budget = Infinity) {
  const start = startOf(classId);
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' && Array.isArray(raw.passives) ? raw.passives : [];
  const cap = Number.isFinite(budget) ? Math.max(0, Math.floor(budget)) : Infinity;
  if (!start || cap === 0) return [];
  const ids = list.slice(0, MAX_SAVED_IDS).filter(isStr);
  const nodes = bfsOrder(start, new Set(ids.filter(isNode))).slice(0, cap);
  const out = [...nodes];
  const clusters = new Set();
  for (const id of ids) {
    if (out.length >= cap) break;
    if (!isMasteryId(id) || out.includes(id)) continue;
    const { cluster } = MASTERIES[id];
    if (clusters.has(cluster) || !masteryUnlocked(cluster, nodes)) continue;
    clusters.add(cluster);
    out.push(id);
  }
  return out;
}
