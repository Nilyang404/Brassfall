// Drawing kit for the spell effects: instanced inked shapes (a flat or toon fill plus a back-face
// ink hull, the comic outline), flat ground strokes and the shared unit geometries.
// Coordinates follow the rest of render3d: game (x, y) on the floor is THREE (x, ·, y), h is height.
import * as THREE from 'three';
import { Beams, col, toon, unitBeamGeo } from '../gfx.js';

const INK_GROW = 1.16;
const tmp = new THREE.Color();

/**
 * Instanced shapes with a full orientation and non-uniform scale, drawn with an ink hull.
 * add(x, h, y, yaw, tilt, sx, sy, sz, fillHex, inkHex): `yaw` turns about the vertical, then
 * `tilt` leans the shape's +Y toward the yaw direction (see dirYaw). inkHex null = no outline.
 */
export class Inked {
  constructor(scene, geo, mat, cap) {
    this.cap = cap; this.n = 0; this.m = 0;
    this.dummy = new THREE.Object3D();
    this.dummy.rotation.order = 'YXZ';
    this.fill = this.mesh(scene, geo, mat, cap);
    this.ink = this.mesh(scene, geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide }), cap);
  }

  mesh(scene, geo, mat, cap) {
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  }

  begin() { this.n = 0; this.m = 0; }

  put(mesh, i, x, h, y, yaw, tilt, sx, sy, sz, c) {
    const d = this.dummy;
    d.position.set(x, h, y); d.rotation.set(tilt, yaw, 0, 'YXZ'); d.scale.set(sx, sy, sz);
    d.updateMatrix();
    d.matrix.toArray(mesh.instanceMatrix.array, i * 16);
    const a = mesh.instanceColor.array;
    a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
  }

  add(x, h, y, yaw, tilt, sx, sy, sz, fillHex, inkHex = null) {
    if (this.n >= this.cap || !(sx > 0.01 && sy > 0.01 && sz > 0.01)) return;
    this.put(this.fill, this.n++, x, h, y, yaw, tilt, sx, sy, sz, col(fillHex));
    if (inkHex && this.m < this.cap) this.put(this.ink, this.m++, x, h, y, yaw, tilt, sx * INK_GROW, sy * INK_GROW, sz * INK_GROW, col(inkHex));
  }

  end() {
    for (const [mesh, n] of [[this.fill, this.n], [this.ink, this.m]]) {
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }
}

/** Yaw that points a tilted shape (or a +X-long one, with xYaw) along the floor angle `ang`. */
export const dirYaw = ang => Math.PI / 2 - ang;
export const xYaw = ang => -ang;

/** Flat strokes on the floor or in the air, each with an ink band under it. */
export class Strokes {
  constructor(scene, cap) {
    this.beams = new Beams(scene, unitBeamGeo(), new THREE.MeshBasicMaterial(), cap);
  }

  begin() { this.beams.begin(); }
  end() { this.beams.end(); }

  /** A ground stroke from (x0, y0) to (x1, y1), `w` wide, at height h. */
  ground(x0, y0, x1, y1, w, hex, inkHex, h = 1.6) {
    if (inkHex) { const c = col(inkHex); this.beams.add(x0, h - 0.4, y0, x1, h - 0.4, y1, w + 5, 0.6, c.r, c.g, c.b); }
    const c = col(hex);
    this.beams.add(x0, h, y0, x1, h, y1, w, 0.6, c.r, c.g, c.b);
  }

  /** A 3D segment (bolts, streaks): an ink ribbon with the colour ribbon in front of it. */
  air(x0, h0, y0, x1, h1, y1, w, hex, inkHex) {
    if (inkHex) { const c = col(inkHex); this.beams.add(x0, h0 - 1, y0, x1, h1 - 1, y1, w * 1.9, w * 1.5, c.r, c.g, c.b); }
    const c = col(hex);
    this.beams.add(x0, h0, y0, x1, h1, y1, w, w * 0.9, c.r, c.g, c.b);
  }

  /** A circle of ground strokes; `k` (0..1) draws only that much of it, from `start`. */
  circle(x, y, r, w, hex, inkHex, k = 1, start = 0, n = 28) {
    const m = Math.max(1, Math.round(n * Math.min(1, k)));
    for (let i = 0; i < m; i++) {
      const a0 = start + (i / n) * Math.PI * 2, a1 = start + ((i + 1) / n) * Math.PI * 2;
      this.ground(x + Math.cos(a0) * r, y + Math.sin(a0) * r, x + Math.cos(a1) * r, y + Math.sin(a1) * r, w, hex, inkHex);
    }
  }
}

/** Mix two hex colours into a THREE colour (k = share of b). For one-off tints only. */
export const mixHex = (a, b, k) => tmp.copy(col(a)).lerp(col(b), k);

// ── unit geometries (centred; +Y up unless noted) ──
export const GEO = {
  ball: () => new THREE.IcosahedronGeometry(1, 1),
  tongue: () => { // a flame tongue: wide base, bent point
    const g = new THREE.ConeGeometry(0.55, 1.8, 6, 3).translate(0, 0.9, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 1.6) * 0.18 * y); }
    g.computeVertexNormals();
    return g;
  },
  crystal: () => new THREE.OctahedronGeometry(1, 0).scale(0.34, 1.5, 0.34).translate(0, 1.2, 0),
  needle: () => new THREE.OctahedronGeometry(1, 0).scale(2.6, 0.32, 0.32),
  block: () => new THREE.BoxGeometry(1, 1, 1),
  log: () => new THREE.CylinderGeometry(0.28, 0.28, 2, 7).rotateZ(Math.PI / 2),
  wing: () => { // one moth wing in the XZ plane, root at the origin, reaching +X
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.quadraticCurveTo(0.6, -0.9, 1.1, -0.35); s.quadraticCurveTo(1.2, 0.2, 0.7, 0.45); s.quadraticCurveTo(0.3, 0.5, 0, 0);
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  },
};

export const flatMat = extra => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...extra });
export const toonMat = () => toon(0xffffff, { flatShading: true });
