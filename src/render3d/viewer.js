// Development model viewer (viewer.html): characters on a turntable under game lighting.
//   ?set=heroes|ch1|ch2|ch3|end   one chapter (default: everything)
//   ?m=id[,id]                    only these models
//   ?state=windup|aim|wind|charge|rest|cast|vanish|slam|...   enemy state to pose
//   ?walk=1  ?spin=0  ?a=radians  ?pitch=degrees  ?zoom=2  ?cast=1 (heroes mid-cast)  ?phase=n (bosses)
//   ?sheet=casters|minions|markers|anim   placed casters, minions, markers or hero animation clips
//                                        (&clip=slam &bones=1 …, see viewer-sheets.js)
//                                        (panel top right; [ and ] step states / families)
import * as THREE from 'three';
import { ENEMIES } from '../data/enemies.js';
import { enemyModel, heroModel, setEnemyState } from './models.js';
import { SETS } from './models/index.js';
import { buildSheet } from './viewer-sheets.js';

const params = new URLSearchParams(location.search);
const state = params.get('state') || 'idle';
const walking = params.get('walk') === '1', spinning = params.get('spin') !== '0';
const casting = params.get('cast') === '1', phase = Number(params.get('phase')) || 0;

const canvas = document.getElementById('view');
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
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
Object.assign(sun.shadow.camera, { left: -900, right: 900, top: 900, bottom: -900, near: 50, far: 2500 });
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x565a74 }));
ground.receiveShadow = true;
scene.add(ground);

const heroIds = new Set(SETS.heroes);
const all = [...SETS.heroes, ...SETS.ch1, ...SETS.ch2, ...SETS.ch3, ...SETS.end];
const only = params.get('m') ? params.get('m').split(',') : null;
const ids = (params.get('set') ? SETS[params.get('set')] || [] : all).filter(id => !only || only.includes(id));
for (const id of only || []) if (!ids.includes(id) && (ENEMIES[id] || heroIds.has(id))) ids.push(id);

const sheet = buildSheet(params);
const actors = [];
let x = 0, tallest = 60;
function place(model, extra) {
  const box = new THREE.Box3().setFromObject(model.root);
  const width = Math.max(50, box.max.x - box.min.x, box.max.z - box.min.z) + 24;
  tallest = Math.max(tallest, box.max.y);
  x += width / 2;
  model.root.position.set(x, 0, 0);
  scene.add(model.root);
  actors.push({ model, ...extra });
  x += width / 2;
}
if (sheet) {
  sheet.update(0);
  for (const e of sheet.entries) place(e.model, { id: e.id, sheet: true });
  if (sheet.bones) for (const e of sheet.entries) scene.add(new THREE.SkeletonHelper(e.model.root));
}
for (const id of sheet ? [] : ids) {
  const hero = heroIds.has(id);
  const model = hero ? heroModel(id) : enemyModel(id);
  const ent = hero
    ? { classId: id, moving: walking, walk: 0, castAnim: 0, dash: null, channel: false, spin: 0 }
    : { def: ENEMIES[id], rarity: 'normal', flash: 0, anim: 0, state, st: 0.1, life: 1, maxLife: 1, ang: 0, fireT: 0, phase, enraged: phase > 1, speed: ENEMIES[id].speed };
  if (!hero) { model.root.scale.setScalar(1.18); setEnemyState(model, ent); }
  if (hero) model.anim(ent, 0); else model.anim(ent, { move: 0 });
  place(model, { id, ent, hero });
}
for (const a of actors) a.model.root.position.x -= x / 2;

const span = Math.max(120, x);
const camera = new THREE.PerspectiveCamera(30, 1, 10, 9000);
const pitch = (Number(params.get('pitch')) || 38) * Math.PI / 180;
function resize() {
  gl.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  const dist = Math.max(span / camera.aspect, tallest * 1.5) / (2 * Math.tan((15 * Math.PI) / 180)) * 1.15 / (Number(params.get('zoom')) || 1);
  const lookY = tallest * 0.42;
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
  if (sheet) sheet.update(t);
  for (const a of actors) {
    a.model.root.rotation.y = fixedAngle !== null ? Number(fixedAngle) : spinning ? t * 0.6 : 0.6;
    if (a.sheet) continue;
    if (a.hero) {
      a.ent.walk = t * 14;
      a.ent.castAnim = casting ? 0.06 + Math.sin(t * 6) * 0.06 : 0;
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
