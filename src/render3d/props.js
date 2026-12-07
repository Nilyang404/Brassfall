// Encounter props and the zone portal, built from the model kit (see tools/MODELLING.md).
// A prop builder returns [root, emissive]: `emissive` is one unlit mesh the engine recolours
// with the encounter colour and turns slowly, so it must read well spinning about +Y.
// Prop `kind` ids are written by game logic (src/game/leagues/*) and predate the re-theme;
// KIND maps each of them to the object it now is.
import * as THREE from 'three';
import { bandGeo } from './gfx.js';
import { G, group, lathe, lit, paint, part } from './modelkit.js';

const PI = Math.PI;
const WHITE = 0xffffff;
const marble = () => paint('marble', 0xe9e2d2);
const darkMarble = () => paint('marble', 0x6f6a78);
const bronze = () => paint('bronze', WHITE);
const gold = () => paint('gold', WHITE);
const rock = () => paint('rock', 0x8a8478);
const wood = () => paint('wood', WHITE);

/** A flame the engine recolours: a fat teardrop that still reads while it spins. */
const flame = (parent, c, at, s) => part(parent, lathe('propFlame', [[0, 0], [0.62, 0.18], [0.7, 0.42], [0.42, 0.72], [0.12, 0.92], [0, 1]], 7), lit(c), at, s);

/** Three stepped slabs: the foot of every altar and column. */
function steps(parent, mat, w, h = 4) {
  for (let i = 0; i < 3; i++) part(parent, G.slab, mat, [0, h * (i + 0.5), 0], [w - i * 6, h, w - i * 6]);
  return h * 3;
}

/** A shallow bronze bowl on a short stem, its rim at `y`. */
function bowl(parent, y, r) {
  const m = bronze();
  part(parent, G.taper, m, [0, y - r * 0.75, 0], [r * 0.3, r * 0.7, r * 0.3]);
  part(parent, G.flare, m, [0, y - r * 0.22, 0], [r, r * 0.45, r]);
  part(parent, G.torus, gold(), [0, y, 0], r, [PI / 2, 0, 0]);
}

const PROP = {
  // Ember Rite: a marble altar with a bronze fire bowl.
  emberAltar(c) {
    const r = new THREE.Group(), stone = marble();
    const top = steps(r, stone, 34);
    part(r, G.slab, stone, [0, top + 6, 0], [20, 12, 20]);
    part(r, G.slab, paint('marble', 0xa63a2e), [0, top + 6, 0], [20.6, 3, 20.6]); // painted red band
    part(r, G.slab, stone, [0, top + 13.5, 0], [25, 3, 25]);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(r, G.spike, stone, [x * 10.5, top + 18, z * 10.5], [2.4, 6, 2.4]); // horns of the altar
    bowl(r, top + 23, 9);
    return [r, flame(r, c, [0, top + 22, 0], [8, 17, 8])];
  },
  // The Hour of Kronos: a bronze-framed sand-glass, the sand is the emissive.
  kronosGlass(c) {
    const r = new THREE.Group(), frame = bronze(), stone = darkMarble();
    part(r, G.hex, stone, [0, 3, 0], [22, 6, 22]);
    for (const y of [8, 62]) { part(r, G.plate, frame, [0, y, 0], [17, 22, 17]); part(r, G.torus, gold(), [0, y, 0], 16.4, [PI / 2, 0, 0]); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.5; part(r, G.cyl, frame, [Math.cos(a) * 14, 35, Math.sin(a) * 14], [1.5, 54, 1.5]); }
    const glass = new THREE.MeshBasicMaterial({ color: 0xcfd8e6, transparent: true, opacity: 0.28, depthWrite: false });
    part(r, G.cone, glass, [0, 48, 0], [11, 24, 11], [PI, 0, 0]);
    part(r, G.cone, glass, [0, 22, 0], [11, 24, 11]);
    part(r, G.torus, gold(), [0, 35, 0], 2.6, [PI / 2, 0, 0]);
    part(r, G.cone, lit(c), [0, 15, 0], [8, 9, 8]).castShadow = false; // the fallen heap
    return [r, part(r, G.cone, lit(c), [0, 45, 0], [7.5, 17, 7.5], [PI, 0, 0])];
  },
  // The Unseaming: a tear in the air between two split standing stones.
  seamTear(c) {
    const r = new THREE.Group(), stone = rock(), dark = paint('obsidian', 0x8a78b0);
    part(r, G.disc, lit(0x08040e), [0, 1, 0], [24, 1, 11]).castShadow = false;
    for (const s of [-1, 1]) {
      part(r, G.wedge, stone, [0, 23, s * 17], [9, 46, 7], [s * 0.32, 0.4, 0]);
      part(r, G.wedge, stone, [5, 9, s * 22], [6, 18, 5], [s * 0.6, 1.1, 0]);
      part(r, G.spike, dark, [-6, 6, s * 12], [3, 12, 3], [s * -0.5, 0, 0.3]);
    }
    return [r, part(r, G.octa, lit(c), [0, 36, 0], [4, 34, 9])];
  },
  // The Crawling Seam: a crack in the earth with broken lips.
  earthSeam(c) {
    const r = new THREE.Group(), stone = rock();
    part(r, G.disc, lit(0x000000), [0, 1, 0], [26, 1, 10]).castShadow = false;
    for (const [x, z, s, a] of [[-16, 8, 7, 0.5], [-4, -10, 9, -0.4], [9, 10, 8, 0.3], [18, -6, 6, -0.6], [-21, -4, 5, 0.2]]) {
      part(r, G.wedge, stone, [x, s * 0.5, z], [s, s * 1.3, s * 0.8], [z > 0 ? 0.5 : -0.5, a, 0]);
    }
    return [r, part(r, G.spike, lit(c), [0, 7, 0], [5, 14, 5])];
  },
  // The Proving Spire: a victor's column, wreathed, with a fire bowl on its capital.
  provingColumn(c) {
    const r = new THREE.Group(), stone = marble();
    const top = steps(r, stone, 32);
    part(r, G.cyl, stone, [0, top + 2, 0], [8.5, 4, 8.5]);
    part(r, G.taper, stone, [0, top + 32, 0], [7, 58, 7]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; part(r, G.cyl, paint('marble', 0xbdb6a6), [Math.cos(a) * 6.3, top + 32, Math.sin(a) * 6.3], [0.7, 54, 0.7], [Math.sin(a) * -0.02, 0, Math.cos(a) * 0.02]); } // fluting
    part(r, G.flare, stone, [0, top + 63, 0], [9.5, 5, 9.5]);
    part(r, G.slab, stone, [0, top + 67, 0], [21, 3.4, 21]);
    part(r, G.ring, gold(), [0, top + 40, 0], [8.4, 8.4, 6], [PI / 2, 0, 0]); // laurel wreath
    bowl(r, top + 76, 8);
    return [r, flame(r, c, [0, top + 75, 0], [7, 15, 7])];
  },
  // The Pyre Line: a small stacked pyre.
  pyre(c) {
    const r = new THREE.Group(), log = wood(), dark = paint('wood', 0x8a7a6a);
    for (let layer = 0; layer < 3; layer++) {
      for (const o of [-5, 5]) {
        const across = layer % 2 === 1;
        part(r, G.cyl, layer === 1 ? dark : log, [across ? o : 0, 3 + layer * 5, across ? 0 : o], [2.6, 21 - layer * 2, 2.6], across ? [PI / 2, 0, 0] : [0, 0, PI / 2]);
      }
    }
    part(r, G.plate, paint('linen', 0xd8ccb0), [0, 16.5, 0], [7, 10, 5]); // the shrouded offering
    return [r, flame(r, c, [0, 16, 0], [5.5, 13, 5.5])];
  },
  // Miasma Vigil: the sealed urn, a tall black-banded pithos.
  miasmaUrn(c) {
    const r = new THREE.Group(), clay = paint('rock', 0xd98a52), black = paint('obsidian', 0xb0a8a0);
    part(r, G.hex, darkMarble(), [0, 2, 0], [22, 4, 22]);
    part(r, lathe('propUrn', [[0, 0], [7, 0], [9, 3], [15, 14], [17, 24], [15, 34], [9, 42], [8, 46], [11, 49], [0, 49]], 16), clay, [0, 4, 0]);
    for (const y of [18, 30]) part(r, G.torus, black, [0, y + 4, 0], [y === 18 ? 16.3 : 16.6, y === 18 ? 16.3 : 16.6, 14], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) part(r, G.arc, clay, [0, 42, s * 11.5], [5, 7, 5], [0, PI / 2, s * -PI / 2]);
    part(r, G.plate, bronze(), [0, 54, 0], [10, 12, 10]); // the lid
    return [r, part(r, G.gem, lit(c), [0, 62, 0], 5.5)];
  },
  // Miasma Vigil: a censer on a bronze tripod, bought to burn the swarm.
  tripod(c) {
    const r = new THREE.Group(), m = bronze();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2, leg = group(r, Math.cos(a) * 5, 34, Math.sin(a) * 5);
      leg.rotation.y = -a;
      part(leg, G.taper, m, [3.5, -17, 0], [1.3, 35, 1.3], [0, 0, 0.2]);
      part(leg, G.sphere, m, [7.2, -33, 0], [2.2, 1.4, 2.2]);
    }
    part(r, G.torus, m, [0, 20, 0], 6.6, [PI / 2, 0, 0]);
    bowl(r, 44, 9);
    return [r, flame(r, c, [0, 43, 0], [6.5, 14, 6.5])];
  },
  // Miasma Vigil: an empty offering slab where a tripod may be raised.
  offeringSlab(c) {
    const r = new THREE.Group();
    part(r, G.hex, marble(), [0, 2, 0], [17, 4, 17]);
    part(r, G.plate, bronze(), [0, 4.4, 0], [9, 5, 9]);
    return [r, part(r, G.torus, lit(c), [0, 5.4, 0], 12.5, [PI / 2, 0, 0])];
  },
  // A larnax: a cedar chest with a gabled lid, bound in bronze.
  larnax(c) {
    const r = new THREE.Group(), cedar = wood(), band = bronze();
    part(r, G.slab, cedar, [0, 9, 0], [28, 14, 18]);
    part(r, G.hex, cedar, [0, 16.5, 0], [10, 28, 6.5], [0, 0, PI / 2]);
    for (const x of [-9, 9]) part(r, G.slab, band, [x, 10, 0], [3, 16.6, 19]);
    for (const [x, z] of [[-12, -7.5], [12, -7.5], [-12, 7.5], [12, 7.5]]) part(r, G.cone, band, [x, 1.5, z], [2.2, 3, 2.2], [PI, 0, 0]);
    part(r, G.plate, gold(), [0, 11, 9.3], [3.6, 6, 3.6], [PI / 2, 0, 0]);
    return [r, part(r, G.gem, lit(c), [0, 11, 9.9], 2.1)];
  },
  // The Loom of the Moirai (the endgame hub prop; it is not turned by the engine).
  loom(c) {
    const r = new THREE.Group(), beam = wood(), thread = lit(c), weight = paint('rock', 0xb8a890);
    for (const z of [-30, 30]) part(r, G.cyl, beam, [0, 45, z], [3.2, 90, 3.2]);
    part(r, G.cyl, beam, [0, 88, 0], [3.6, 70, 3.6], [PI / 2, 0, 0]);
    part(r, G.cyl, beam, [0, 30, 0], [2.4, 62, 2.4], [PI / 2, 0, 0]);
    part(r, G.hex, marble(), [0, 3, 0], [44, 6, 44]);
    for (let i = -5; i <= 5; i++) { part(r, G.cyl, thread, [0, 58, i * 4.6], [0.5, 58, 0.5]); part(r, G.sphere, weight, [0, 25, i * 4.6], [2, 3, 2]); }
    return [r, part(r, G.box, thread, [0.6, 70, 0], [0.6, 22, 44])];
  },
  // A plain marble kouros on a plinth.
  statue(c) {
    const r = new THREE.Group(), s = marble();
    part(r, G.slab, s, [0, 4, 0], [20, 8, 20]);
    part(r, G.taper, s, [0, 24, 0], [8, 32, 8]);
    part(r, G.sphere, s, [0, 45, 0], 7);
    return [r, part(r, G.sphere, lit(c), [0, 45, 0], 3)];
  },
};

// Game-side kind id → the prop it is drawn as.
const KIND = {
  altar: 'emberAltar', monolith: 'kronosGlass', rift: 'seamTear', fissure: 'earthSeam', obelisk: 'provingColumn',
  charge: 'pyre', urn: 'miasmaUrn', tower: 'tripod', pad: 'offeringSlab', chest: 'larnax', loom: 'loom', statue: 'statue',
};

/** The model for an encounter prop: { root, emissive, kind }. Unknown kinds draw as a column. */
export function propModel(kind, color) {
  const build = PROP[KIND[kind]] || PROP[kind] || PROP.provingColumn;
  const [root, emissive] = build(color);
  return { root, emissive, kind };
}

/** The way onward: a pool of black Styx water ringed by ripples the engine turns and bobs. */
export function portalModel() {
  const root = new THREE.Group();
  const rings = [[46, 'wave', 0x1c7f86], [34, 'rosette', 0x5fd6c8], [22, 'wave', 0xd8fff6]].map(([r, style, color], i) => {
    const m = part(root, bandGeo(style, 0.86), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), [0, 4 + i * 6, 0], r);
    m.castShadow = false;
    return m;
  });
  part(root, G.disc, lit(0x03080a), [0, 1, 0], 38).castShadow = false;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.3; part(root, G.wedge, rock(), [Math.cos(a) * 44, 5, Math.sin(a) * 44], [6, 10 + (i % 3) * 5, 5], [0, -a, 0]); }
  return { root, rings };
}
