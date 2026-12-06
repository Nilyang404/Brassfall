// Procedural toon-shaded 3D models with inked outlines. Every model faces +X and stands on y = 0.
// A model is { root, mats, anim(entity, rig) }; `mats` are the body materials that
// flash / tint / petrify with the entity's state. `rig.move` (0..1) is how fast it is walking.
import * as THREE from 'three';
import { bandGeo, gearGeo, toon } from './gfx.js';
import { HEROES, MONSTER_MODELS } from './models/index.js';

const TAU = Math.PI * 2;
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 18, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
  taper: new THREE.CylinderGeometry(0.7, 1, 1, 16),
  hex: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 14),
  octa: new THREE.OctahedronGeometry(1),
  torus: new THREE.TorusGeometry(1, 0.11, 8, 24),
  disc: new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
};
const INK = new THREE.MeshBasicMaterial({ color: 0x0d0a12, side: THREE.BackSide });
const INK_WIDTH = 1.5;

/** Unlit accent colour (eyes, cores, lenses). */
const lit = color => new THREE.MeshBasicMaterial({ color });

/** Add a mesh to a parent. s may be a number or [x, y, z]. Toon parts get an inked back-face hull. */
function part(parent, geo, mat, pos, s = 1, rot) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  const sx = typeof s === 'number' ? s : s[0], sy = typeof s === 'number' ? s : s[1], sz = typeof s === 'number' ? s : s[2];
  m.scale.set(sx, sy, sz);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  if (mat.isMeshToonMaterial) {
    const hull = new THREE.Mesh(geo, INK);
    hull.scale.set(1 + Math.min(0.7, INK_WIDTH / sx), 1 + Math.min(0.7, INK_WIDTH / sy), 1 + Math.min(0.7, INK_WIDTH / sz));
    m.add(hull);
  }
  parent.add(m);
  return m;
}

const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

function finish(root, mats, anim) {
  for (const m of mats) m.userData = { c0: m.color.clone(), e0: m.emissive.clone(), i0: m.emissiveIntensity };
  const aura = new THREE.Mesh(bandGeo('smooth', 0.84), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }));
  aura.position.y = 1.4; aura.visible = false;
  root.add(aura);
  return { root, mats, anim, aura, stateKey: '' };
}

/** The model for an enemy shape; an unknown shape falls back to the plainest monster. */
export const enemyModel = shape => (MONSTER_MODELS[shape] || MONSTER_MODELS.satyr)();
/** The hero model for a class id: { root, metal, accent, anim(player, time) }. */
export const heroModel = classId => (HEROES[classId] || HEROES.hoplite)();

const AURA = { magic: 0x4f8cff, rare: 0xffc22a, boss: 0xff4a2a };

/** Apply flash / tint / frozen / rarity state to a model (cheap when unchanged). */
export function setEnemyState(model, e, forceFlash = false) {
  const flash = forceFlash || e.flash > 0;
  const key = `${flash ? 1 : 0}${e.frozen ? 1 : 0}${e.tint || ''}${e.rarity}${forceFlash ? 'd' : ''}`;
  if (key === model.stateKey) return;
  model.stateKey = key;
  for (const m of model.mats) {
    const u = m.userData;
    if (e.frozen) m.color.setHex(0x9aa0aa); else m.color.copy(u.c0);
    if (flash) { m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1; }
    else if (e.tint && !e.frozen) { m.emissive.set(e.tint); m.emissiveIntensity = 0.45; }
    else { m.emissive.copy(u.e0); m.emissiveIntensity = u.i0; }
  }
  const a = AURA[e.rarity];
  model.aura.visible = !!a && !forceFlash;
  if (a) { model.aura.material.color.setHex(a); model.aura.scale.setScalar(e.def.r * 1.45); }
}

// Summoned allies wear a monster's body at a smaller size (see actors.syncSentries).
const ALLY = { post: ['spartoi', 0.95], chase: ['hellhound', 0.8], follow: ['shade', 0.9] };
export function allyModel(mode) {
  const [shape, size] = ALLY[mode] || ALLY.post;
  const m = enemyModel(shape);
  m.aura.visible = false;
  return { root: m.root, anim: m.anim, size };
}

// ---------- league / encounter props ----------
const STONE = 0x4a4a6a, BRASS = 0xe8a83c;
const PROP = {
  altar(c) { const r = new THREE.Group(); part(r, G.hex, toon(STONE), [0, 7, 0], [26, 14, 26]); part(r, G.hex, toon(0x6a4a5a), [0, 17, 0], [18, 6, 18]); return [r, part(r, G.octa, lit(c), [0, 38, 0], [7, 12, 7])]; },
  monolith(c) { const r = new THREE.Group(); part(r, G.box, toon(STONE), [0, 36, 0], [20, 72, 12], [0, 0.4, 0.06]); return [r, part(r, G.box, lit(c), [0, 40, 0], [21, 40, 3], [0, 0.4, 0.06])]; },
  rift(c) { const r = new THREE.Group(); const m = part(r, G.octa, lit(c), [0, 34, 0], [5, 34, 14]); part(r, G.torus, lit(c), [0, 34, 0], 20, [0, Math.PI / 2, 0]); return [r, m]; },
  fissure(c) { const r = new THREE.Group(); part(r, G.disc, lit(0x000000), [0, 1, 0], [26, 1, 12]); return [r, part(r, G.cone, lit(c), [0, 9, 0], [7, 18, 7])]; },
  obelisk(c) { const r = new THREE.Group(); part(r, G.box, toon(STONE), [0, 5, 0], [26, 10, 26]); part(r, G.cone, toon(0x7a6a8a), [0, 44, 0], [11, 70, 11]); return [r, part(r, G.octa, lit(c), [0, 86, 0], 7)]; },
  charge(c) { const r = new THREE.Group(); part(r, G.cyl, toon(0xa0503a), [0, 9, 0], [9, 18, 9]); part(r, G.torus, toon(BRASS), [0, 10, 0], 9.5, [Math.PI / 2, 0, 0]); return [r, part(r, G.sphere, lit(c), [0, 21, 0], 3.5)]; },
  pump(c) { const r = new THREE.Group(); part(r, G.taper, toon(0x5a8a6a), [0, 16, 0], [20, 32, 20]); part(r, gearGeo(10, 0.3, 0.3), toon(BRASS), [0, 34, 0], 24); return [r, part(r, G.sphere, lit(c), [0, 46, 0], 9)]; },
  tower(c) { const r = new THREE.Group(); part(r, G.hex, toon(STONE), [0, 20, 0], [10, 40, 10]); part(r, G.hex, toon(BRASS), [0, 42, 0], [14, 5, 14]); return [r, part(r, G.octa, lit(c), [0, 54, 0], 6)]; },
  pad(c) { const r = new THREE.Group(); part(r, G.hex, toon(STONE), [0, 2, 0], [16, 4, 16]); return [r, part(r, G.torus, lit(c), [0, 5, 0], 12, [Math.PI / 2, 0, 0])]; },
  chest(c) { const r = new THREE.Group(); part(r, G.box, toon(0x9a5a2a), [0, 9, 0], [28, 18, 18]); part(r, G.cyl, toon(BRASS), [0, 18, 0], [9, 28.5, 9], [0, 0, Math.PI / 2]); return [r, part(r, G.box, lit(c), [0, 12, 9.6], [5, 7, 1.4])]; },
  loom(c) {
    const r = new THREE.Group(), wood = toon(0x6a4a2e), gold = lit(c);
    for (const z of [-30, 30]) part(r, G.cyl, wood, [0, 45, z], [3.2, 90, 3.2]);
    part(r, G.cyl, wood, [0, 88, 0], [3.6, 70, 3.6], [Math.PI / 2, 0, 0]);
    part(r, G.cyl, wood, [0, 30, 0], [2.4, 62, 2.4], [Math.PI / 2, 0, 0]);
    part(r, G.hex, toon(STONE), [0, 3, 0], [44, 6, 44]);
    for (let i = -5; i <= 5; i++) { part(r, G.cyl, gold, [0, 58, i * 4.6], [0.5, 58, 0.5]); part(r, G.sphere, toon(0xb8a890), [0, 25, i * 4.6], [2, 3, 2]); }
    return [r, part(r, G.box, gold, [0.6, 70, 0], [0.6, 22, 44])];
  },
  statue(c) { const r = new THREE.Group(); const s = toon(0x9aa0aa); part(r, G.box, s, [0, 4, 0], [20, 8, 20]); part(r, G.cyl, s, [0, 24, 0], [8, 32, 8]); part(r, G.sphere, s, [0, 45, 0], 7); return [r, part(r, G.sphere, lit(c), [0, 45, 0], 3)]; },
};

export function propModel(kind, color) {
  const [root, emissive] = (PROP[kind] || PROP.obelisk)(color);
  return { root, emissive, kind };
}

export function portalModel() {
  const root = new THREE.Group();
  const rings = [46, 34, 22].map((r, i) => {
    const m = part(root, gearGeo(12 - i * 2, 0.12, 0.8), lit([0x2f7fff, 0x7fd0ff, 0xe8fbff][i]), [0, 4 + i * 6, 0], r);
    m.castShadow = false;
    return m;
  });
  part(root, G.disc, lit(0x05060c), [0, 1, 0], 36).castShadow = false;
  return { root, rings };
}
