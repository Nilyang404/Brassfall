// Builds the passive-tree graph from the cluster definitions. Pure and deterministic: the same
// data always produces the same ids, links and positions. Node ids are save-stable:
//   start.<classId>     class start            road.<classId>.<j>   ring road after that start
//   <cluster>.<slot>    orbit node (0–5)       ks.<keystoneId>      keystone
//   br.<from>.<to>[.j]  bridge node            <cluster>.m<k>       mastery choice (not a graph node)
import { INNER_CLUSTERS } from './clustersInner.js';
import { MIDDLE_CLUSTERS } from './clustersMiddle.js';
import { OUTER_CLUSTERS } from './clustersOuter.js';
import { KEYSTONES } from './keystones.js';
import { ROAD, STARTS, TRAVEL } from './travel.js';
import {
  KEYSTONE_SLOT, LAYOUT, NOTABLE_SLOTS, between, clusterCentre, keystonePos, roadPos, slotPos, startPos,
} from './layout.js';
import { round1 } from './util.js';

export const CLUSTER_DEFS = [...INNER_CLUSTERS, ...MIDDLE_CLUSTERS, ...OUTER_CLUSTERS];
const START_COLOR = '#ffffff';
const TRAVEL_COLOR = '#b0b6c4';
const RING_SIZE = 12;

/** A mutable graph under construction; frozen by buildTree when done. */
function graph() {
  const nodes = {};
  const add = (id, props) => {
    if (nodes[id]) throw new Error(`passive tree: duplicate node id ${id}`);
    nodes[id] = { id, cluster: null, theme: 'Travel', color: TRAVEL_COLOR, mods: {}, ...props, x: round1(props.x), y: round1(props.y), links: [] };
  };
  const link = (a, b) => {
    if (!nodes[a] || !nodes[b]) throw new Error(`passive tree: link ${a}–${b} names a missing node`);
    if (a === b || nodes[a].links.includes(b)) return;
    nodes[a].links.push(b);
    nodes[b].links.push(a);
  };
  return { nodes, add, link };
}

function placeCluster(gr, def) {
  const ids = [];
  let smalls = 0;
  for (let slot = 0; slot < LAYOUT.slots; slot++) {
    const id = `${def.id}.${slot}`;
    const notable = NOTABLE_SLOTS.indexOf(slot);
    const [name, mods] = notable >= 0 ? def.notables[notable] : def.small[smalls++ % def.small.length];
    gr.add(id, { name, mods, kind: notable >= 0 ? 'notable' : 'small', cluster: def.id, ring: def.ring, theme: def.name, color: def.color, ...slotPos(def.ring, def.at, slot) });
    ids.push(id);
  }
  ids.forEach((id, i) => gr.link(id, ids[(i + 1) % ids.length]));
  if (!def.keystone) return;
  const ks = KEYSTONES[def.keystone];
  if (!ks) throw new Error(`passive tree: cluster ${def.id} names unknown keystone ${def.keystone}`);
  gr.add(`ks.${def.keystone}`, { name: ks.name, mods: ks.mods, kind: 'keystone', cluster: def.id, ring: def.ring, theme: def.name, color: def.color, ...keystonePos(def.ring, def.at) });
  gr.link(`ks.${def.keystone}`, `${def.id}.${KEYSTONE_SLOT}`);
}

const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** The orbit node of cluster `def` closest to point `p`. */
function nearestSlot(gr, def, p) {
  let best = null;
  for (let slot = 0; slot < LAYOUT.slots; slot++) {
    const id = `${def.id}.${slot}`;
    if (!best || dist2(gr.nodes[id], p) < dist2(gr.nodes[best], p)) best = id;
  }
  return best;
}

/** Join two existing nodes with `n` travel nodes named after the ring they lead into. */
function bridge(gr, fromId, toId, n, ring, counter) {
  const pts = between(gr.nodes[fromId], gr.nodes[toId], n);
  const chain = [fromId];
  pts.forEach((p, j) => {
    const id = n > 1 ? `br.${fromId}.${toId}.${j}` : `br.${fromId}.${toId}`;
    const pool = TRAVEL[ring];
    const [name, mods] = pool[(counter.n++) % pool.length];
    gr.add(id, { name, mods, kind: 'small', ring, ...p });
    chain.push(id);
  });
  chain.push(toId);
  for (let i = 1; i < chain.length; i++) gr.link(chain[i - 1], chain[i]);
}

/** Bridge two clusters, each end on the orbit node facing the other cluster. */
function joinClusters(gr, a, b, counter) {
  const from = nearestSlot(gr, a, clusterCentre(b.ring, b.at));
  const to = nearestSlot(gr, b, clusterCentre(a.ring, a.at));
  const outer = a.ring > b.ring ? a.ring : b.ring;
  bridge(gr, from, to, 1, outer, counter);
}

function placeStarts(gr, byRing, counter) {
  for (const s of STARTS) {
    gr.add(`start.${s.classId}`, { name: s.name, kind: 'start', classId: s.classId, theme: 'Class start', color: START_COLOR, ...startPos(s.at) });
  }
  STARTS.forEach((s, i) => {
    const next = STARTS[(i + 1) % STARTS.length];
    const road = Array.from({ length: LAYOUT.roadNodes }, (_, j) => `road.${s.classId}.${j}`);
    road.forEach((id, j) => gr.add(id, { name: ROAD[0], mods: ROAD[1], kind: 'small', ring: 'S', ...roadPos(s.at, j) }));
    [`start.${s.classId}`, ...road, `start.${next.classId}`].forEach((id, j, all) => j && gr.link(all[j - 1], id));
    const own = byRing.A[s.at * 2], shared = byRing.A[s.at * 2 + 1];
    bridge(gr, `start.${s.classId}`, nearestSlot(gr, own, startPos(s.at)), LAYOUT.startBridge, 'A', counter);
    const mid = road[(LAYOUT.roadNodes - 1) / 2];
    bridge(gr, mid, nearestSlot(gr, shared, gr.nodes[mid]), 1, 'A', counter);
  });
}

function buildGraph() {
  const gr = graph();
  const byRing = { A: [], B: [], C: [] };
  for (const def of CLUSTER_DEFS) byRing[def.ring][def.at] = def;
  for (const ring of Object.keys(byRing)) {
    if (byRing[ring].filter(Boolean).length !== RING_SIZE) throw new Error(`passive tree: ring ${ring} needs ${RING_SIZE} clusters`);
  }
  for (const def of CLUSTER_DEFS) placeCluster(gr, def);
  const counter = { n: 0 };
  placeStarts(gr, byRing, counter);
  for (let k = 0; k < RING_SIZE; k++) {
    const next = (k + 1) % RING_SIZE, prev = (k + RING_SIZE - 1) % RING_SIZE;
    joinClusters(gr, byRing.A[k], byRing.B[k], counter);
    joinClusters(gr, byRing.A[next], byRing.B[k], counter);
    joinClusters(gr, byRing.B[k], byRing.B[next], counter);
    joinClusters(gr, byRing.B[prev], byRing.C[k], counter);
    joinClusters(gr, byRing.B[k], byRing.C[k], counter);
  }
  return gr.nodes;
}

function clusterTable(nodes) {
  const out = {};
  for (const def of CLUSTER_DEFS) {
    const ids = Array.from({ length: LAYOUT.slots }, (_, s) => `${def.id}.${s}`);
    out[def.id] = Object.freeze({
      id: def.id, name: def.name, color: def.color, ring: def.ring, at: def.at,
      archetypes: Object.freeze([...def.archetypes]),
      ...clusterCentre(def.ring, def.at),
      nodes: Object.freeze(ids),
      notables: Object.freeze(ids.filter(id => nodes[id].kind === 'notable')),
      keystone: def.keystone ? `ks.${def.keystone}` : null,
      mastery: Object.freeze(def.mastery.map((mods, k) => Object.freeze({ id: `${def.id}.m${k}`, cluster: def.id, index: k, mods }))),
    });
  }
  return out;
}

/** Build everything once: { nodes, clusters, masteries }. Every object returned is frozen. */
export function buildTree() {
  const nodes = buildGraph();
  for (const n of Object.values(nodes)) {
    n.links = Object.freeze(n.links);
    Object.freeze(n);
  }
  const clusters = clusterTable(nodes);
  const masteries = {};
  for (const c of Object.values(clusters)) for (const m of c.mastery) masteries[m.id] = m;
  return { nodes: Object.freeze(nodes), clusters: Object.freeze(clusters), masteries: Object.freeze(masteries) };
}
