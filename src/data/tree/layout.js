// Geometry of the passive tree. Everything is computed from a handful of numbers, so a cluster
// definition never carries coordinates (docs/TREE.md → Layout model).
//
//   centre ── start ring (six class starts, joined by the ring road)
//          ── ring A: 12 clusters at -90° + 30°·k   (straight out from a start, or between two)
//          ── ring B: 12 clusters at -75° + 30°·k   (between two A clusters), keystone outward
//          ── ring C: 12 clusters at -90° + 30°·k   (between two B clusters), keystone on the rim
//
// A cluster is an orbit of six nodes around its centre (the mastery sits in the middle). Slot 0
// faces the centre of the tree; slots run clockwise 60° apart, so slot 3 faces outward.
import { polar } from './util.js';

export const LAYOUT = Object.freeze({
  startR: 200,
  rings: Object.freeze({
    A: Object.freeze({ r: 420, offset: -90 }),
    B: Object.freeze({ r: 700, offset: -75 }),
    C: Object.freeze({ r: 980, offset: -90 }),
  }),
  step: 30,           // degrees between neighbouring clusters on a ring
  orbit: 70,          // radius of a cluster's node orbit
  slots: 6,           // nodes per cluster orbit
  keystoneGap: 90,    // distance from the outward orbit node to the keystone
  roadNodes: 3,       // ring-road nodes between two neighbouring starts
  startBridge: 2,     // nodes from a start out to its own inner cluster
});

/** Orbit slots that hold the two notables; the rest are small nodes. Slot 3 also carries the keystone. */
export const NOTABLE_SLOTS = Object.freeze([2, 4]);
export const KEYSTONE_SLOT = 3;

/** Outward angle (degrees) of the cluster at clock position `at` on `ring`. */
export const clusterAngle = (ring, at) => LAYOUT.rings[ring].offset + LAYOUT.step * at;
export const clusterCentre = (ring, at) => polar(clusterAngle(ring, at), LAYOUT.rings[ring].r);
/** Position of orbit slot `slot` of a cluster. */
export const slotPos = (ring, at, slot) => {
  const c = clusterCentre(ring, at);
  return polar(clusterAngle(ring, at) + 180 + slot * (360 / LAYOUT.slots), LAYOUT.orbit, c.x, c.y);
};
export const keystonePos = (ring, at) => polar(clusterAngle(ring, at), LAYOUT.rings[ring].r + LAYOUT.orbit + LAYOUT.keystoneGap);
export const startAngle = at => -90 + 60 * at;
export const startPos = at => polar(startAngle(at), LAYOUT.startR);
export const roadPos = (at, j) => polar(startAngle(at) + (60 * (j + 1)) / (LAYOUT.roadNodes + 1), LAYOUT.startR);

/** `n` evenly spaced points strictly between a and b. */
export const between = (a, b, n) =>
  Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * (i + 1)) / (n + 1), y: a.y + ((b.y - a.y) * (i + 1)) / (n + 1) }));
