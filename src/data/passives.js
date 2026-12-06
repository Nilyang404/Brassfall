// Passive tree layout: six spokes radiating from the centre (each forking near its keystone),
// connector nodes bridging neighbouring spokes, and an archetype cluster in every gap.
// Names and modifiers live in ./passiveData.js; node ids s{i}n{j} and c{i} are save-stable.
import { CLUSTERS, CONNECTORS, SPOKES } from './passiveData.js';

const DEG = Math.PI / 180;
const SPOKE_STEP = 60;
const RINGS = [78, 142, 208, 274, 350];
const CONNECTOR_R = 165;
// Fork nodes hang off s{i}n3: [nodeIndex, angle offset in degrees, radius]
const FORKS = [[5, 9, 318], [6, 12, 388], [7, -9, 318], [8, -12, 388]];
// Cluster nodes: key → [angle offset from the gap's centre line, radius]
const CLUSTER_AT = { n0: [0, 232], a0: [-8, 300], b0: [8, 300], a1: [-9, 372], b1: [9, 372], m: [0, 372], k: [0, 445] };
const CLUSTER_LINKS = [['n0', 'a0'], ['n0', 'b0'], ['a0', 'a1'], ['b0', 'b1'], ['a1', 'm'], ['m', 'b1'], ['a1', 'k'], ['b1', 'k']];
const LABEL_R = { spoke: 432, cluster: 492 };

/** Half-width of the square the tree panel must show. */
export const TREE_EXTENT = 525;

const polar = (deg, r) => ({ x: Math.cos(deg * DEG) * r, y: Math.sin(deg * DEG) * r });
const spokeAngle = i => -90 + i * SPOKE_STEP;

function buildTree() {
  const nodes = { start: { id: 'start', name: 'Oathsworn', kind: 'start', mods: {}, x: 0, y: 0, links: [], color: '#ffffff' } };
  const add = (id, [name, mods, kind], group, deg, r) => {
    nodes[id] = { id, name, mods, kind: kind || 'small', theme: group.theme, color: group.color, ...polar(deg, r), links: [] };
  };
  const link = (a, b) => { nodes[a].links.push(b); nodes[b].links.push(a); };

  SPOKES.forEach((spoke, i) => {
    const ang = spokeAngle(i);
    spoke.nodes.forEach((def, j) => {
      add(`s${i}n${j}`, def, spoke, ang, RINGS[j]);
      link(j === 0 ? 'start' : `s${i}n${j - 1}`, `s${i}n${j}`);
    });
    [...spoke.forkA, ...spoke.forkB].forEach((def, k) => {
      const [j, off, r] = FORKS[k];
      add(`s${i}n${j}`, def, spoke, ang + off, r);
      link(k % 2 ? `s${i}n${j - 1}` : `s${i}n3`, `s${i}n${j}`);
    });
  });

  const connector = { theme: 'Connector', color: '#b0b6c4' };
  CONNECTORS.forEach((def, i) => {
    add(`c${i}`, def, connector, spokeAngle(i) + SPOKE_STEP / 2, CONNECTOR_R);
    link(`s${i}n1`, `c${i}`);
    link(`s${(i + 1) % SPOKES.length}n1`, `c${i}`);
  });

  CLUSTERS.forEach((cluster, i) => {
    const mid = spokeAngle(i) + SPOKE_STEP / 2;
    for (const key of Object.keys(CLUSTER_AT)) add(`g${i}${key}`, cluster[key], cluster, mid + CLUSTER_AT[key][0], CLUSTER_AT[key][1]);
    link(`c${i}`, `g${i}n0`);
    for (const [a, b] of CLUSTER_LINKS) link(`g${i}${a}`, `g${i}${b}`);
    // the outer ring: each cluster notable touches the fork of the spoke beside it
    link(`s${i}n6`, `g${i}a1`);
    link(`s${(i + 1) % SPOKES.length}n8`, `g${i}b1`);
  });
  return nodes;
}

export const PASSIVES = buildTree();

/** Theme captions drawn around the tree: [{ name, x, y, color }]. */
export const TREE_LABELS = [
  ...SPOKES.map((s, i) => ({ name: s.theme, color: s.color, ...polar(spokeAngle(i), LABEL_R.spoke) })),
  ...CLUSTERS.map((c, i) => ({ name: c.theme, color: c.color, ...polar(spokeAngle(i) + SPOKE_STEP / 2, LABEL_R.cluster) })),
];

export function canAllocate(id, allocated) {
  const node = PASSIVES[id];
  if (!node || id === 'start' || allocated.includes(id)) return false;
  return node.links.some(l => l === 'start' || allocated.includes(l));
}

/** A node can be refunded only if the rest of the tree stays connected to the start. */
export function canRefund(id, allocated) {
  if (!allocated.includes(id)) return false;
  const rest = allocated.filter(n => n !== id);
  const seen = new Set(['start']);
  const queue = ['start'];
  while (queue.length) {
    for (const l of PASSIVES[queue.pop()].links) {
      if (!seen.has(l) && rest.includes(l)) { seen.add(l); queue.push(l); }
    }
  }
  return rest.every(n => seen.has(n));
}
