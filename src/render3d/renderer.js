// Three.js frame composition: tilted top-down camera, shadowed lighting, bloom, 2D overlay.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { input } from '../core/input.js';
import { fxLights, skinOf } from '../fx/effects.js';
import { buildLevelCanvas } from '../render/mapRender.js';
import { loadPack, resolvePack, selectPack, selectedPack } from '../render/packs.js';
import { col } from './gfx.js';
import { buildLevel3D } from './level3d.js';
import { createVfx } from './vfx.js';
import { createActors } from './actors.js';
import { drawOverlay } from './overlay.js';

const FOV = 30, CAM_DIST = 1260, CAM_PITCH = (57 * Math.PI) / 180;
const CAM_UP = Math.sin(CAM_PITCH) * CAM_DIST, CAM_BACK = Math.cos(CAM_PITCH) * CAM_DIST;
const FX_LIGHTS = 6;

export function createRenderer(canvas, overlayCanvas) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  gl.toneMapping = THREE.NeutralToneMapping; // keeps colours saturated for the comic look
  gl.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x10121f);
  const pmrem = new THREE.PMREMGenerator(gl);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.1;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 100, 6000);
  scene.add(new THREE.AmbientLight(0xc4ccf4, 1.5), new THREE.HemisphereLight(0xdfeaff, 0x6a4a30, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -1000; sc.right = 1000; sc.top = 1000; sc.bottom = -1000; sc.near = 100; sc.far = 3000;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 1.5;
  scene.add(sun, sun.target);
  const torch = new THREE.PointLight(0xffc890, 420, 900, 1);
  scene.add(torch);
  const lights = [];
  for (let i = 0; i < FX_LIGHTS; i++) { const l = new THREE.PointLight(0xffffff, 0, 600, 1); scene.add(l); lights.push(l); }

  const vfx = createVfx(scene);
  const actors = createActors(scene, vfx);

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(gl, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.1, 0.4, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const octx = overlayCanvas.getContext('2d');
  const R = { w: 1, h: 1, gl, scene, camera };
  let level3d = null;

  function resize() {
    R.w = window.innerWidth; R.h = window.innerHeight;
    gl.setSize(R.w, R.h, false);
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(R.w, R.h);
    camera.aspect = R.w / R.h;
    camera.updateProjectionMatrix();
    overlayCanvas.width = R.w; overlayCanvas.height = R.h;
  }
  window.addEventListener('resize', resize);
  resize();

  function placeCamera(g, ox = 0, oy = 0) {
    const cx = g.cam.x + ox, cy = g.cam.y + oy;
    camera.position.set(cx, CAM_UP, cy + CAM_BACK);
    camera.lookAt(cx, 0, cy);
    camera.updateMatrixWorld();
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -30), hit = new THREE.Vector3();
  const v = new THREE.Vector3(), out = { x: 0, y: 0, ok: false };
  const project = (x, height, y) => {
    v.set(x, height, y).project(camera);
    out.x = (v.x * 0.5 + 0.5) * R.w; out.y = (-v.y * 0.5 + 0.5) * R.h;
    out.ok = v.z < 1 && out.x > -80 && out.x < R.w + 80 && out.y > -40 && out.y < R.h + 60;
    return out;
  };

  /** Build floor texture and wall geometry for a freshly generated level. */
  let currentLevel = null;
  R.setLevel = L => {
    currentLevel = L;
    buildLevelCanvas(L, resolvePack(selectedPack(), L.zone));
    if (level3d) level3d.dispose();
    level3d = buildLevel3D(scene, L, gl.capabilities.getMaxAnisotropy());
    // a zone's painted pack loads on first visit; redraw once it arrives
    const zone = L.zone;
    if (zone && selectedPack() !== 'procedural' && !resolvePack('auto', zone)) {
      loadPack(zone.pack).then(ok => { if (ok && currentLevel === L) R.setLevel(L); });
    }
  };

  /** Switch texture pack and redraw the current level with it. */
  R.setPack = id => { selectPack(id); if (currentLevel) R.setLevel(currentLevel); };

  /** World position under the cursor (at weapon height, so aiming matches what you see). */
  R.updateMouse = g => {
    placeCamera(g);
    ndc.set((input.mouse.x / R.w) * 2 - 1, -(input.mouse.y / R.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(ground, hit)) { g.mouseW.x = hit.x; g.mouseW.y = hit.z; }
  };

  R.render = g => {
    const p = g.player, skin = skinOf(p.skin), time = g.time;
    const sh = g.trauma * g.trauma * 26;
    placeCamera(g, (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    g.cam.zoom = R.h / 860;

    sun.target.position.set(g.cam.x, 0, g.cam.y);
    sun.position.set(g.cam.x - 620, 1250, g.cam.y - 420);
    torch.position.set(p.x, 150, p.y);
    torch.intensity = p.dead ? 120 : 420;

    vfx.begin(camera);
    actors.sync(g, skin, time);
    const vents = g.level.vents, vc = col(g.level.theme.glow);
    for (let i = 0; i < vents.length; i += 2) {
      if (Math.abs(vents[i] - g.cam.x) > 1100 || Math.abs(vents[i + 1] - g.cam.y) > 950) continue;
      vfx.halo.add(vents[i], 6, vents[i + 1], 110, vc.r, vc.g, vc.b, 0.3 + Math.sin(time * 2 + vents[i]) * 0.08);
    }
    vfx.draw(g);
    vfx.end(gl.domElement.height / (2 * Math.tan((FOV * Math.PI) / 360)));

    // dynamic lights: strongest effects win the pool
    const list = [];
    fxLights(g, list);
    const idx = [];
    for (let i = 0; i < list.length; i += 5) idx.push(i);
    idx.sort((a, b) => list[b + 2] * list[b + 3] - list[a + 2] * list[a + 3]);
    for (let i = 0; i < FX_LIGHTS; i++) {
      const l = lights[i], o = idx[i];
      if (o === undefined) { l.intensity = 0; continue; }
      l.position.set(list[o], 70, list[o + 1]);
      l.distance = list[o + 2] * 1.6;
      l.intensity = list[o + 3] * 110;
      l.color.copy(col(list[o + 4] || '#ffffff'));
    }

    composer.render();
    drawOverlay(octx, R.w, R.h, g, project);
  };

  return R;
}
