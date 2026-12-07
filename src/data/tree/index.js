// The passive tree, built once at import. See docs/TREE.md.
//   PASSIVES[id]  = { id, name, kind: 'start'|'small'|'notable'|'keystone', mods, x, y, links, cluster, ring, theme, color, classId? }
//   CLUSTERS[id]  = { id, name, color, ring, at, archetypes, x, y, nodes, notables, keystone, mastery: [{ id, cluster, index, mods }] }
//   MASTERIES[id] = one mastery choice (ids look like '<cluster>.m<k>')
import { buildTree } from './build.js';
import { STARTS } from './travel.js';
import { LAYOUT } from './layout.js';

const TREE = buildTree();

export const PASSIVES = TREE.nodes;
export const CLUSTERS = TREE.clusters;
export const MASTERIES = TREE.masteries;

/** Class id → id of that class's start node. */
export const START_OF = Object.freeze(Object.fromEntries(STARTS.map(s => [s.classId, `start.${s.classId}`])));
export const START_IDS = Object.freeze(Object.values(START_OF));

/** The clusters each class is built to reach first: its own inner cluster and the two beside it. */
export const CLASS_CLUSTERS = Object.freeze(Object.fromEntries(STARTS.map(s => {
  const inner = Object.values(CLUSTERS).filter(c => c.ring === 'A');
  const at = k => inner.find(c => c.at === (k + 12) % 12).id;
  return [s.classId, Object.freeze([at(s.at * 2), at(s.at * 2 - 1), at(s.at * 2 + 1)])];
})));

const MARGIN = 60;
/** Half-width of the square that holds every node. */
export const TREE_EXTENT = Math.ceil(Math.max(...Object.values(PASSIVES).map(n => Math.max(Math.abs(n.x), Math.abs(n.y)))) + MARGIN);

/** Cluster captions, drawn just below each cluster's mastery: [{ name, x, y, color, cluster }]. */
export const TREE_LABELS = Object.freeze(Object.values(CLUSTERS).map(c => Object.freeze({
  name: c.name, color: c.color, cluster: c.id, x: c.x, y: Math.round(c.y + LAYOUT.orbit * 0.42),
})));
