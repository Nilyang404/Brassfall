// Shared modelling kit: painted toon materials, constant-width ink outlines, lathed
// bodies, jointed limbs. Models face +X and stand on y = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bandGeo, toonRamp } from './gfx.js';

export const TAU = Math.PI * 2;
const INK_WIDTH = 1.25; // world units, constant regardless of how a part is scaled

export const G = {
  box: new RoundedBoxGeometry(1, 1, 1, 3, 0.16),
  slab: new RoundedBoxGeometry(1, 1, 1, 2, 0.07),
  sphere: new THREE.SphereGeometry(1, 20, 14),
  dome: new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  taper: new THREE.CylinderGeometry(0.68, 1, 1, 18),
  flare: new THREE.CylinderGeometry(1, 0.6, 1, 18),
  hex: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone: new THREE.ConeGeometry(1, 1, 16),
  spike: new THREE.ConeGeometry(1, 1, 5),
  octa: new THREE.OctahedronGeometry(1),
  gem: new THREE.OctahedronGeometry(1, 1),
  torus: new THREE.TorusGeometry(1, 0.12, 8, 26),
  ring: new THREE.TorusGeometry(1, 0.22, 8, 26),
  capsule: new THREE.CapsuleGeometry(1, 1, 6, 16),
  disc: new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
};

const GAIN = { iron: 2.4, leather: 1.25, brass: 1.1 };
const loader = new THREE.TextureLoader();
const swatches = {};
function swatch(name) {
  if (!swatches[name]) {
    const t = loader.load(`assets/materials/${name}.jpg`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    swatches[name] = t;
  }
  return swatches[name];
}

/** Toon material over a hand-painted swatch ('brass' | 'steel' | 'iron' | 'cloth' | 'leather'), tinted. */
export function paint(kind, color = 0xffffff, extra) {
  const m = new THREE.MeshToonMaterial({ map: swatch(kind), color, gradientMap: toonRamp(), ...extra });
  m.color.multiplyScalar(GAIN[kind] || 1); // lift the darker paintings so tints stay readable
  return m;
}

/** Unlit accent colour (eyes, cores, lenses, flames). */
export const lit = color => new THREE.MeshBasicMaterial({ color });

// Back-face hull pushed out along the normal by a fixed world-space width.
const INK = new THREE.MeshBasicMaterial({ color: 0x100b16, side: THREE.BackSide });
INK.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vec3 inkScale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
  transformed += normalize(normal / inkScale) * (${INK_WIDTH.toFixed(2)} / inkScale);`);
};

/** Add a mesh. s may be a number or [x, y, z]; rot is Euler [x, y, z]. Toon parts get an ink hull. */
export function part(parent, geo, mat, pos, s = 1, rot) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  if (mat.isMeshToonMaterial) m.add(new THREE.Mesh(geo, INK));
  parent.add(m);
  return m;
}

export const newRoot = () => new THREE.Group();
/** Unlit see-through material (lantern glass, force fields). */
export const glass = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

const lathes = new Map();
/** Solid of revolution around +Y from a [[radius, height], ...] profile (cached by key). */
export function lathe(key, profile, segments = 20) {
  if (!lathes.has(key)) lathes.set(key, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments));
  return lathes.get(key);
}

/**
 * Two-segment limb hanging down -Y from a pivot. Returns { root, joint, end } groups:
 * rotate `root` at the shoulder/hip, `joint` at the elbow/knee, attach hands/feet to `end`.
 */
export function limb(parent, at, upper, lower) {
  const root = group(parent, at[0], at[1], at[2]);
  part(root, G.sphere, upper.mat, [0, 0, 0], upper.r * 1.15);
  part(root, G.taper, upper.mat, [0, -upper.len / 2, 0], [upper.r, upper.len, upper.r], [Math.PI, 0, 0]);
  const joint = group(root, 0, -upper.len, 0);
  part(joint, G.sphere, lower.mat, [0, 0, 0], lower.r * 1.1);
  part(joint, G.taper, lower.mat, [0, -lower.len / 2, 0], [lower.r, lower.len, lower.r], [Math.PI, 0, 0]);
  const end = group(joint, 0, -lower.len, 0);
  return { root, joint, end };
}

/** Record base colours for state changes and add the rarity ring. */
export function finish(root, mats, anim) {
  for (const m of mats) m.userData = { c0: m.color.clone(), e0: m.emissive.clone(), i0: m.emissiveIntensity };
  const aura = new THREE.Mesh(bandGeo('smooth', 0.84), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }));
  aura.position.y = 1.4; aura.visible = false;
  root.add(aura);
  return { root, mats, anim, aura, stateKey: '' };
}
