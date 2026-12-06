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
  arc: new THREE.TorusGeometry(1, 0.16, 8, 18, Math.PI), // half ring in the XY plane, opening down
  blade: new THREE.OctahedronGeometry(1).scale(1, 1, 0.16), // flat diamond: leaf blades, feathers, fins
  wedge: new THREE.CylinderGeometry(0.02, 1, 1, 4), // four-sided pyramid: teeth, claws, spear heads
  plate: new THREE.CylinderGeometry(1, 1, 1, 28).scale(1, 0.12, 1), // thin disc: shields, coins, discus
};

const GAIN = { iron: 2.4, leather: 1.25, brass: 1.1, obsidian: 2.2, wood: 1.3, rock: 1.2 };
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

/**
 * Toon material over a hand-painted swatch, tinted by `color`. Kinds:
 *   metals   'bronze' 'gold' 'brass' 'steel' 'iron'
 *   stone    'marble' 'rock' 'obsidian' 'bone'
 *   organic  'skin' 'fur' 'scales' 'feather' 'leather' 'wood'
 *   fabric   'linen' 'cloth'
 * Light swatches (skin, fur, scales, feather, linen, cloth, marble, steel) take any tint;
 * bronze, gold, brass, wood, obsidian carry their own colour, so tint them with near-white.
 */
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

const shapes = new Map();
const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);

/**
 * Tapered tube swept along a smooth curve through `pts` ([[x, y, z], ...]); `radii` are
 * spread evenly along its length. For horns, tusks, tails, serpent bodies, bows, tentacles.
 * Cached by key, so use a distinct key per shape.
 */
export function sweep(key, pts, radii, sides = 10, steps = 22) {
  if (shapes.has(key)) return shapes.get(key);
  const curve = new THREE.CatmullRomCurve3(pts.map(V));
  const frames = curve.computeFrenetFrames(steps, false);
  const pos = [], nor = [], uv = [], idx = [];
  const radiusAt = t => {
    const f = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f));
    return radii.length === 1 ? radii[0] : radii[i] + (radii[i + 1] - radii[i]) * (f - i);
  };
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, P = curve.getPointAt(t), N = frames.normals[i], B = frames.binormals[i], r = Math.max(0.02, radiusAt(t));
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * TAU, c = Math.cos(a), s2 = Math.sin(a);
      const nx = N.x * c + B.x * s2, ny = N.y * c + B.y * s2, nz = N.z * c + B.z * s2;
      pos.push(P.x + nx * r, P.y + ny * r, P.z + nz * r); nor.push(nx, ny, nz); uv.push(j / sides, t * 3);
    }
  }
  const row = sides + 1;
  for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) {
    const a = i * row + j, b = a + row;
    idx.push(a, a + 1, b, a + 1, b + 1, b); // outward-facing
  }
  for (const end of [0, steps]) { // caps
    const P = curve.getPointAt(end / steps), T = frames.tangents[end], sign = end ? 1 : -1, c0 = pos.length / 3;
    pos.push(P.x, P.y, P.z); nor.push(T.x * sign, T.y * sign, T.z * sign); uv.push(0.5, 0.5);
    for (let j = 0; j < sides; j++) { const a = end * row + j; if (end) idx.push(a, a + 1, c0); else idx.push(a, c0, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  shapes.set(key, g);
  return g;
}

/**
 * Cloth panel hanging down -Y from its top edge at y = 0: `w` wide along Z, `h` long, curling
 * back toward -X by `bend` (0..1) and widening by `flare` toward the hem. For capes, cloaks,
 * skirts panels, banners, loincloths, membranes. Rotate the mesh at its top edge to swing it.
 */
export function drape(key, w, h, bend = 0.25, flare = 0.2, thick = 0.7) {
  if (shapes.has(key)) return shapes.get(key);
  const g = new THREE.BoxGeometry(thick, h, w, 1, 6, 4).translate(0, -h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = -p.getY(i) / h, z = p.getZ(i);
    p.setX(i, p.getX(i) - bend * h * k * k - Math.abs(z / w) * Math.abs(z / w) * w * 0.25);
    p.setZ(i, z * (1 + flare * k));
  }
  g.computeVertexNormals();
  shapes.set(key, g);
  return g;
}

/**
 * A chain of n segments running along local +X, each a child of the last: rotate
 * `joints[i].rotation.z` to curl it up/down or `.rotation.y` to wave it sideways.
 * For tails, necks, tentacles, braids, whips, chains. Radii taper from r0 to r1.
 * Returns { root, joints, tip } (attach a head or a blade to `tip`).
 */
export function chain(parent, at, n, len, r0, r1, mat) {
  const root = group(parent, at[0], at[1], at[2]);
  const joints = [];
  let cur = root;
  for (let i = 0; i < n; i++) {
    const r = r0 + (r1 - r0) * (i / Math.max(1, n - 1));
    const j = i === 0 ? root : group(cur, len, 0, 0);
    part(j, G.sphere, mat, [0, 0, 0], r * 1.08);
    part(j, G.cyl, mat, [len / 2, 0, 0], [r, len, r], [0, 0, Math.PI / 2]);
    joints.push(j);
    cur = j;
  }
  return { root, joints, tip: group(cur, len, 0, 0) };
}

/**
 * A wing or fan of n flat feathers spreading in the local XY plane from the pivot, the
 * first along +X and the last rotated by `spread` radians. Returns { root, feathers };
 * rotate `root` to flap, scale it to fold. Also good for crests, fins, frills, sun rays.
 */
export function fan(parent, at, mat, n, len, width, spread, taper = 0.5) {
  const root = group(parent, at[0], at[1], at[2]);
  const feathers = [];
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : i / (n - 1), l = len * (1 - taper * k);
    const pivot = group(root);
    pivot.rotation.z = spread * k;
    part(pivot, G.blade, mat, [l / 2, 0, 0], [l / 2, width / 2, width * 1.6]);
    feathers.push(pivot);
  }
  return { root, feathers };
}

/** A pair of unlit eyes at +/- gap on Z. Returns the two meshes. */
export const eyes = (parent, at, color, size, gap) =>
  [-1, 1].map(side => part(parent, G.sphere, lit(color), [at[0], at[1], at[2] + side * gap], size));

/** See-through toon-free material for shades and spirits (no ink outline). */
export const ghost = (color, opacity = 0.55) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

/** Record base colours for state changes and add the rarity ring. */
export function finish(root, mats, anim) {
  for (const m of mats) m.userData = { c0: m.color.clone(), e0: m.emissive.clone(), i0: m.emissiveIntensity };
  const aura = new THREE.Mesh(bandGeo('smooth', 0.84), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }));
  aura.position.y = 1.4; aura.visible = false;
  root.add(aura);
  return { root, mats, anim, aura, stateKey: '' };
}
