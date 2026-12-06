// Development model viewer (viewer.html): every character on a turntable under game lighting.
import * as THREE from 'three';
import { ENEMIES } from '../data/enemies.js';
import { enemyModel, playerModel, setEnemyState } from './models.js';

const params = new URLSearchParams(location.search);
const only = params.get('m'), state = params.get('state') || 'idle';
const walking = params.get('walk') === '1', spinning = params.get('spin') !== '0';

const canvas = document.getElementById('view');
const gl = new THREE.WebGLRenderer({ canvas, antialias: true });
gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFSoftShadowMap;
gl.toneMapping = THREE.NeutralToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a2d3c);
scene.add(new THREE.AmbientLight(0xc4ccf4, 1.5), new THREE.HemisphereLight(0xdfeaff, 0x6a4a30, 0.9));
const sun = new THREE.DirectionalLight(0xfff0d8, 1.7);
sun.position.set(-300, 600, 250);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -400, right: 400, top: 400, bottom: -400, near: 50, far: 1500 });
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x565a74 }));
ground.receiveShadow = true;
scene.add(ground);

const ids = ['hero', 'crawler', 'gunner', 'brute', 'wisp', 'conduit', 'warden'].filter(id => !only || id === only);
const spacing = { hero: 70, crawler: 70, gunner: 70, brute: 100, wisp: 70, conduit: 80, warden: 150 };
const actors = [];
let x = 0;
for (const id of ids) {
  x += spacing[id] / 2;
  const hero = id === 'hero';
  const model = hero ? playerModel() : enemyModel(id);
  const ent = hero
    ? { moving: walking, walk: 0, castAnim: 0, dash: null, channel: false, spin: 0 }
    : { def: ENEMIES[id], rarity: 'normal', flash: 0, anim: 0, state, st: 0.1, life: 1, maxLife: 1, ang: 0, fireT: 0 };
  model.root.position.set(x, 0, 0);
  if (!hero) { model.root.scale.setScalar(1.18); setEnemyState(model, ent); }
  scene.add(model.root);
  actors.push({ id, model, ent, hero });
  x += spacing[id] / 2;
}
for (const a of actors) a.model.root.position.x -= x / 2;

const span = Math.max(120, x);
const camera = new THREE.PerspectiveCamera(30, 1, 10, 5000);
const pitch = (Number(params.get('pitch')) || 38) * Math.PI / 180;
function resize() {
  gl.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  const dist = Math.max(span / camera.aspect, only === 'warden' ? 190 : 130) / (2 * Math.tan((15 * Math.PI) / 180)) * 1.15;
  const lookY = only === 'warden' ? 45 : 26;
  camera.position.set(0, lookY + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
  camera.lookAt(0, lookY, 0);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const fixedAngle = params.get('a');
const clock = new THREE.Clock();
function frame() {
  const t = clock.getElapsedTime();
  for (const a of actors) {
    a.model.root.rotation.y = fixedAngle !== null ? Number(fixedAngle) : spinning ? t * 0.6 : 0.6;
    if (a.hero) {
      a.ent.walk = t * 14;
      a.model.anim(a.ent, t);
    } else {
      a.ent.anim = t; a.ent.ang = 0;
      a.model.anim(a.ent, { move: walking ? 1 : 0 });
    }
  }
  gl.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
