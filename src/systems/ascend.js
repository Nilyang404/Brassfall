// Ascendancy rules: earning points from milestone bosses, choosing an ascendancy, and allocating
// or refunding its nodes. Functions mutate only the player's ascendancy fields, always by
// replacing arrays; callers recompute the sheet afterwards.
import { ASCENDANCIES, CLASSES, ascendancyOf } from '../data/classes.js';
import { ASCEND_LEVELS } from '../data/zones.js';
import { t } from '../core/i18n.js';

/** Zone levels whose boss grants one point the first time it dies (Hydra, the Eagle, Cerberus, Hades, Ares, Zeus). */
export const ASC_DEPTHS = ASCEND_LEVELS;
export const MAX_ASC_POINTS = ASC_DEPTHS.length;

const taken = p => (Array.isArray(p.ascNodes) ? p.ascNodes : []);
const nodeIn = (asc, id) => (asc ? asc.nodes.find(n => n.id === id) || null : null);

export const ascSpent = p => {
  const asc = ascendancyOf(p);
  return asc ? asc.nodes.filter(n => taken(p).includes(n.id)).reduce((sum, n) => sum + n.cost, 0) : 0;
};
export const ascPointsLeft = p => Math.max(0, (p.ascPoints || 0) - ascSpent(p));

/** The next depth whose boss will grant a point, or null when all are claimed. */
export function nextAscDepth(p) {
  const done = Array.isArray(p.ascDepths) ? p.ascDepths : [];
  return ASC_DEPTHS.find(d => !done.includes(d)) ?? null;
}

/** Record a boss kill at `depth`. Returns true when it earned a new point. */
export function grantAscendancyPoint(p, depth) {
  const done = Array.isArray(p.ascDepths) ? p.ascDepths : [];
  if (!ASC_DEPTHS.includes(depth) || done.includes(depth) || done.length >= MAX_ASC_POINTS) return false;
  p.ascDepths = [...done, depth];
  p.ascPoints = p.ascDepths.length;
  return true;
}

/** Called when a depth boss dies: grants a point if due and announces it. */
export function awardAscendancy(g, depth) {
  const p = g.player;
  if (!grantAscendancyPoint(p, depth)) return false;
  g.toasts.push(p.ascendancy
    ? t('Ascendancy point earned ({n} unspent) — press P', { n: ascPointsLeft(p) })
    : t('Ascendancy point earned — press P to choose your path'));
  g.dirty = true;
  return true;
}

export function canChooseAscendancy(p, id) {
  return (p.ascPoints || 0) > 0 && typeof id === 'string' && Object.hasOwn(ASCENDANCIES, id)
    && Object.hasOwn(CLASSES, p.classId) && ASCENDANCIES[id].class === p.classId;
}

/** Pick (or switch to) an ascendancy. Switching refunds every allocated node. */
export function chooseAscendancy(p, id) {
  if (!canChooseAscendancy(p, id)) return false;
  if (p.ascendancy === id) return true;
  p.ascendancy = id;
  p.ascNodes = [];
  return true;
}

/** Why a node cannot be allocated right now, or null when it can. */
export function allocBlocker(p, nodeId) {
  const asc = ascendancyOf(p);
  const node = nodeIn(asc, nodeId);
  if (!node) return t('Not part of your ascendancy');
  const have = taken(p);
  if (have.includes(nodeId)) return t('Already allocated');
  if (!node.requires.every(r => have.includes(r))) return t('Requires the previous node');
  if (node.kind === 'capstone' && asc.nodes.some(n => n.kind === 'capstone' && have.includes(n.id))) {
    return t('Only one capstone may be taken');
  }
  if (node.cost > ascPointsLeft(p)) return t(node.cost === 1 ? 'Needs {n} point' : 'Needs {n} points', { n: node.cost });
  return null;
}

export const canAllocateAsc = (p, nodeId) => allocBlocker(p, nodeId) === null;

export function allocateAsc(p, nodeId) {
  if (!canAllocateAsc(p, nodeId)) return false;
  p.ascNodes = [...taken(p), nodeId];
  return true;
}

/** A node can be refunded when no other allocated node depends on it. */
export function canRefundAsc(p, nodeId) {
  const asc = ascendancyOf(p);
  const have = taken(p);
  if (!nodeIn(asc, nodeId) || !have.includes(nodeId)) return false;
  return !asc.nodes.some(n => have.includes(n.id) && n.requires.includes(nodeId));
}

export function refundAsc(p, nodeId) {
  if (!canRefundAsc(p, nodeId)) return false;
  p.ascNodes = taken(p).filter(id => id !== nodeId);
  return true;
}

export function resetAscNodes(p) {
  p.ascNodes = [];
}

/**
 * Rebuild ascendancy state from untrusted data by replaying it through the rules above.
 * Returns { ascendancy, ascNodes, ascDepths, ascPoints } for a player of class `classId`.
 */
export function sanitizeAscension(classId, raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const depths = Array.isArray(d.ascDepths) ? ASC_DEPTHS.filter(n => d.ascDepths.includes(n)) : [];
  const p = { classId, ascendancy: null, ascNodes: [], ascDepths: depths, ascPoints: depths.length };
  if (chooseAscendancy(p, d.ascendancy) && Array.isArray(d.ascNodes)) {
    for (const id of d.ascNodes.slice(0, 32)) if (typeof id === 'string') allocateAsc(p, id);
  }
  return { ascendancy: p.ascendancy, ascNodes: p.ascNodes, ascDepths: p.ascDepths, ascPoints: p.ascPoints };
}
