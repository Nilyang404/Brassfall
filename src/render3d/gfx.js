// Low-level GPU helpers: colour cache, instanced "beams", point sprites, shared geometry.
import * as THREE from 'three';

const colors = new Map();
/** Cached linear THREE.Color for a '#rrggbb' string. Do not mutate the result. */
export function col(hex) {
  let c = colors.get(hex);
  if (!c) { c = new THREE.Color(hex); colors.set(hex, c); }
  return c;
}

/** Deterministic 0..1 hash for per-instance variation without storing state. */
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/**
 * Instanced oriented shapes. The geometry must extend along +X from the origin (length 1);
 * each instance is placed from a start point toward an end point with a width and height.
 */
export class Beams {
  constructor(scene, geo, mat, cap) {
    this.cap = cap; this.n = 0;
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
  }

  begin() { this.n = 0; }

  /** Colour components are linear and may exceed 1 (feeds bloom). */
  add(x0, y0, z0, x1, y1, z1, w, h, r, g, b) {
    if (this.n >= this.cap) return;
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-4) return;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let sx = -uz, sz = ux;
    const sl = Math.hypot(sx, sz);
    if (sl < 1e-4) { sx = 1; sz = 0; } else { sx /= sl; sz /= sl; }
    // v = u × s (s.y = 0)
    const vx = uy * sz, vy = uz * sx - ux * sz, vz = -uy * sx;
    const m = this.mesh.instanceMatrix.array, o = this.n * 16;
    m[o] = ux * len; m[o + 1] = uy * len; m[o + 2] = uz * len; m[o + 3] = 0;
    m[o + 4] = vx * h; m[o + 5] = vy * h; m[o + 6] = vz * h; m[o + 7] = 0;
    m[o + 8] = sx * w; m[o + 9] = 0; m[o + 10] = sz * w; m[o + 11] = 0;
    m[o + 12] = x0; m[o + 13] = y0; m[o + 14] = z0; m[o + 15] = 1;
    const c = this.mesh.instanceColor.array, k = this.n * 3;
    c[k] = r; c[k + 1] = g; c[k + 2] = b;
    this.n++;
  }

  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}

/** Instanced free-rotating meshes (debris chunks, loot gems, bullets). */
export class Chunks {
  constructor(scene, geo, mat, cap, shadows = false) {
    this.cap = cap; this.n = 0;
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadows;
    this.mesh.count = 0;
    this.dummy = new THREE.Object3D();
    scene.add(this.mesh);
  }

  begin() { this.n = 0; }

  add(x, y, z, rx, ry, scale, r, g, b) {
    if (this.n >= this.cap) return;
    const d = this.dummy;
    d.position.set(x, y, z); d.rotation.set(rx, ry, 0); d.scale.setScalar(scale);
    d.updateMatrix();
    d.matrix.toArray(this.mesh.instanceMatrix.array, this.n * 16);
    const c = this.mesh.instanceColor.array, k = this.n * 3;
    c[k] = r; c[k + 1] = g; c[k + 2] = b;
    this.n++;
  }

  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}

const POINT_VERT = `
attribute float size; attribute vec4 tint; varying vec4 vTint; uniform float scale;
void main() {
  vTint = tint;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * scale / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
// "cel": hard-edged disc with a light core and dark rim, like an inked comic spark.
const CEL_FRAG = `
varying vec4 vTint;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  vec3 c = d < 0.5 ? mix(vTint.rgb, vec3(1.0), 0.6) : (d < 0.8 ? vTint.rgb : vTint.rgb * 0.4);
  gl_FragColor = vec4(c, vTint.a);
}`;
const SOFT_FRAG = `
varying vec4 vTint;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vTint.rgb, pow(1.0 - d, 2.0) * vTint.a);
}`;

/** Round point sprites sized in world units. mode 'cel' = inked discs, 'soft' = faint additive halo. */
export class Glows {
  constructor(scene, cap, mode) {
    this.cap = cap; this.n = 0;
    this.pos = new Float32Array(cap * 3);
    this.tint = new Float32Array(cap * 4);
    this.size = new Float32Array(cap);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('tint', new THREE.BufferAttribute(this.tint, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: POINT_VERT, fragmentShader: mode === 'soft' ? SOFT_FRAG : CEL_FRAG,
      uniforms: { scale: { value: 1000 } },
      transparent: true, depthWrite: false,
      blending: mode === 'soft' ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.geo = geo;
    scene.add(this.points);
  }

  begin() { this.n = 0; }

  /** size is the sprite diameter in world units. */
  add(x, y, z, size, r, g, b, a) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
    this.tint[i * 4] = r; this.tint[i * 4 + 1] = g; this.tint[i * 4 + 2] = b; this.tint[i * 4 + 3] = a;
    this.size[i] = size;
  }

  end(pixelScale) {
    this.mat.uniforms.scale.value = pixelScale;
    this.geo.setDrawRange(0, this.n);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.tint.needsUpdate = true;
    this.geo.attributes.size.needsUpdate = true;
  }
}

let ramp = null;
/** Four-step shading ramp shared by every toon material. */
export function toonRamp() {
  if (!ramp) {
    ramp = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 130, 130, 130, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat);
    ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
    ramp.needsUpdate = true;
  }
  return ramp;
}
export const toon = (color, extra) => new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), ...extra });

// ---------- shared geometry ----------
const TAU = Math.PI * 2;

// Radius profile (0..1 of r) around the circle for each ring style; `a` is the angle, `n` a lobe count.
const PROFILE = {
  // flame tongues of uneven height
  ember: a => { const u = (a / TAU) * 13, f = u - Math.floor(u); return 0.8 + 0.2 * (1 - f) ** 2 * (0.55 + 0.45 * hash(Math.floor(u))); },
  // a wreath: leaves that swell slowly and end in a point, all leaning one way
  laurel: a => { const u = (a / TAU) * 16, f = u - Math.floor(u); return 0.84 + 0.16 * Math.sin(f * Math.PI * 0.5) ** 1.5; },
  // ripples on water
  wave: a => 0.95 + 0.05 * Math.sin(a * 9),
  // a rosette of rounded petals (phiale / shield boss)
  rosette: (a, n) => 0.87 + 0.13 * Math.abs(Math.sin(a * n * 0.5)),
};
const ALIAS = { eclipse: 'smooth' }; // legacy style names

export function outline(style, r, lobes = 12) {
  const pts = [], profile = PROFILE[ALIAS[style] || style];
  if (profile) {
    const n = 144;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, rr = r * profile(a, lobes); pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr)); }
  } else if (style === 'jag' || style === 'star') {
    const points = style === 'jag' ? 11 : 8, inner = style === 'jag' ? 0.8 : 0.66;
    for (let i = 0; i < points * 2; i++) {
      const a = (i / (points * 2)) * TAU, rr = i % 2 ? r * inner : r;
      pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr));
    }
  } else {
    for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  }
  return pts;
}

const geoCache = new Map();
const cached = (key, make) => { let g = geoCache.get(key); if (!g) { g = make(); geoCache.set(key, g); } return g; };

/** Flat band following a ring style, unit radius, lying on the ground plane. */
export const bandGeo = (style, inner = 0.9) => cached(`band${style}${inner}`, () => {
  const shape = new THREE.Shape(outline(style, 1));
  const hole = outline(style, inner);
  // an eclipse is a crescent: the dark disc sits off-centre inside the bright one
  if (style === 'eclipse') for (const p of hole) p.x += (1 - inner) * 0.7;
  shape.holes.push(new THREE.Path(hole));
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
});

export const fillGeo = style => cached(`fill${style}`, () => new THREE.ShapeGeometry(new THREE.Shape(outline(style, 1))).rotateX(-Math.PI / 2));

/** Solid petalled disc (a bronze phiale or shield boss), unit radius, axis +Y, centred. */
export const medallionGeo = (lobes = 10, depth = 0.25, hole = 0.3) => cached(`medal${lobes}:${depth}:${hole}`, () => {
  const shape = new THREE.Shape(outline('rosette', 1, lobes));
  if (hole > 0) shape.holes.push(new THREE.Path(outline('smooth', hole * 0.6)));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -depth / 2, 0);
});

export const unitBeamGeo = () => cached('beam', () => new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0));
export const spikeGeo = () => cached('spike', () => new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0).rotateZ(-Math.PI / 2));
/** Flat leaf-shaped blade (a spear head or a shard of plate), along +X like spikeGeo. */
export const bladeGeo = () => cached('blade', () => new THREE.ConeGeometry(0.5, 1, 4).scale(1, 1, 0.28).translate(0, 0.5, 0).rotateZ(-Math.PI / 2));
/** A rising spout of water: thick at the foot, rounded at the head, along +X. */
export const spoutGeo = () => cached('spout', () => {
  const pts = [[0.5, 0], [0.34, 0.25], [0.3, 0.6], [0.36, 0.82], [0.26, 0.95], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 10).rotateZ(-Math.PI / 2);
});

/** Flat comic impact star (unit radius) in the XY plane, for billboards. */
export const starGeo = (points = 8, inner = 0.38) => cached(`star${points}:${inner}`, () => {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * TAU, r = i % 2 ? inner : (i % 4 === 0 ? 1 : 0.72);
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return new THREE.ShapeGeometry(new THREE.Shape(pts));
});

/** Crescent slash (unit radius, on the ground plane) sweeping `arc` radians, fat in the middle. */
export const slashGeo = (arc = 1.5) => cached(`slash${arc}`, () => {
  const pts = [], n = 18;
  for (let i = 0; i <= n; i++) { const a = (i / n) * arc; pts.push(new THREE.Vector2(Math.cos(a), Math.sin(a))); }
  for (let i = n; i >= 0; i--) {
    const t = i / n, a = t * arc, r = 1 - Math.sin(t * Math.PI) ** 0.8 * 0.3 * (0.35 + t * 0.65);
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI / 2);
});
