// Turns a generated level into 3D: a textured floor plane and instanced wall blocks.
import * as THREE from 'three';
import { TILE } from '../game/world.js';
import { hash, toon } from './gfx.js';

function wallTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#d2d2d2'; x.fillRect(0, 0, 128, 128);
  const grime = x.createLinearGradient(0, 0, 0, 128);
  grime.addColorStop(0, 'rgba(255,255,255,0.25)'); grime.addColorStop(0.5, 'rgba(0,0,0,0)'); grime.addColorStop(1, 'rgba(0,0,0,0.45)');
  x.fillStyle = grime; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(10,6,16,0.85)'; x.lineWidth = 6;
  x.strokeRect(1.5, 1.5, 125, 125); x.strokeRect(1.5, 1.5, 125, 62);
  x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 126); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(9, 56); x.lineTo(9, 9); x.lineTo(118, 9); x.stroke();
  x.fillStyle = 'rgba(20,14,6,0.8)';
  for (const [px, py] of [[10, 10], [118, 10], [10, 54], [118, 54], [10, 74], [54, 74], [74, 74], [118, 74], [10, 118], [54, 118], [74, 118], [118, 118]]) { x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,220,160,0.35)';
  for (const [px, py] of [[10, 10], [118, 10], [10, 54], [118, 54]]) { x.beginPath(); x.arc(px - 0.8, py - 0.8, 1.2, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildLevel3D(scene, L, maxAnisotropy) {
  const { w, h, tiles } = L;
  const T = TILE;
  const group = new THREE.Group();

  const tex = new THREE.CanvasTexture(L.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  const floorGeo = new THREE.PlaneGeometry(w * T, h * T).rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshLambertMaterial({ map: tex });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set((w * T) / 2, 0, (h * T) / 2);
  floor.receiveShadow = true;
  group.add(floor);

  const isFloor = (x, y) => x >= 0 && y >= 0 && x < w && y < h && tiles[y * w + x] === 1;
  const nearFloor = (x, y) => {
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (isFloor(x + ox, y + oy)) return true;
    return false;
  };
  let count = 0;
  for (let i = 0; i < tiles.length; i++) if (!tiles[i]) count++;

  const wallGeo = new THREE.BoxGeometry(T, 1, T).translate(0, 0.5, 0);
  const wallTex = wallTexture();
  const wallMat = toon(0xffffff, { map: wallTex });
  const walls = new THREE.InstancedMesh(wallGeo, wallMat, count);
  const dummy = new THREE.Object3D();
  const base = new THREE.Color(L.theme.wall), hi = new THREE.Color(L.theme.hi), dark = new THREE.Color(0x181a2a), c = new THREE.Color();
  let n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (tiles[y * w + x]) continue;
      const edge = nearFloor(x, y), r = hash(x * 13.7 + y * 71.3);
      dummy.position.set((x + 0.5) * T, 0, (y + 0.5) * T);
      dummy.scale.set(1, edge ? 56 + r * 30 : 88, 1);
      dummy.updateMatrix();
      walls.setMatrixAt(n, dummy.matrix);
      if (edge) c.copy(base).lerp(hi, r * 0.6).multiplyScalar(1.1 + r * 0.6); else c.copy(dark);
      walls.setColorAt(n++, c);
    }
  }
  walls.castShadow = true;
  walls.receiveShadow = true;
  walls.frustumCulled = false;
  group.add(walls);
  scene.add(group);

  return {
    dispose() {
      scene.remove(group);
      tex.dispose(); wallTex.dispose(); floorGeo.dispose(); floorMat.dispose(); wallGeo.dispose(); wallMat.dispose(); walls.dispose();
    },
  };
}
