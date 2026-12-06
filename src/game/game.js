// Game container: creation, depth transitions and the per-frame update.
import { sfx } from '../core/audio.js';
import { DEPTH_NAMES } from '../data/enemies.js';
import { createParticles, updateParticles } from '../fx/particles.js';
import { addFx, updateFx } from '../fx/effects.js';
import { initLeagues, updateLeagues } from './leagues/index.js';
import { TILE, bfs, generateLevel } from './world.js';
import { populate, updateEnemies, updateEnemyProjectiles } from './enemies.js';
import { updateLoot, updatePlayer } from './player.js';
import { updateProjectiles, updateSentries } from './skills.js';
import { saveGame } from './state.js';

export function createGame(player) {
  return {
    state: 'title', paused: false, time: 0, depth: 1, level: null, player,
    enemies: [], proj: [], eproj: [], loot: [], sentries: [], fx: [], texts: [], timers: [],
    ps: createParticles(), cam: { x: 0, y: 0, zoom: 1 }, mouseW: { x: 0, y: 0 },
    trauma: 0, hitstop: 0, hurtFlash: 0, fade: 0, kills: 0, deaths: 0, boss: null, portal: null,
    flow: null, flowT: 0, toasts: [], dirty: true, fullT: 0, saveT: 20,
    props: [], leagues: [], onLevelBuilt: null, decals: [], decalSeq: 0,
  };
}

export const depthName = depth => DEPTH_NAMES[(depth - 1) % DEPTH_NAMES.length];

export function startDepth(g, depth) {
  const p = g.player;
  g.depth = depth;
  g.level = generateLevel(depth, Math.floor(Math.random() * 2 ** 31));
  if (g.onLevelBuilt) g.onLevelBuilt(g.level); // renderer builds textures/meshes; absent in headless tests
  g.enemies = []; g.proj = []; g.eproj = []; g.loot = []; g.sentries = []; g.mines = []; g.fx = []; g.texts = []; g.timers = [];
  g.ps.list.length = 0;
  g.portal = null; g.boss = null; g.kills = 0;
  g.props = []; g.leagues = []; g.decals = []; g.decalSeq++;
  placePlayer(g);
  populate(g);
  initLeagues(g);
  g.total = g.enemies.length;
  g.cam.x = p.x; g.cam.y = p.y;
  g.fade = 1;
  g.toasts.push(`Depth ${depth} — ${depthName(depth)}`);
  saveGame(g);
}

function placePlayer(g) {
  const p = g.player;
  p.x = g.level.start.x; p.y = g.level.start.y;
  p.dead = false; p.dash = null; p.lockT = 0; p.iframes = 1;
  p.life = p.sheet.maxLife; p.mana = p.manaCap;
  p.flasks = { life: 3, mana: 3, prog: 0 };
  g.flowT = 0;
}

export function respawn(g) {
  g.eproj = []; g.timers = []; g.sentries = []; g.mines = []; g.proj = [];
  g.fx = g.fx.filter(f => f.kind !== 'tele' && f.kind !== 'line');
  for (const e of g.enemies) {
    e.awake = false; e.state = 'idle'; e.burn = null;
    if (e.def.ai === 'boss') { e.life = e.maxLife; e.x = g.level.bossPos.x; e.y = g.level.bossPos.y; }
  }
  placePlayer(g);
  g.cam.x = g.player.x; g.cam.y = g.player.y;
  g.state = 'play';
  g.fade = 1;
}

function runTimers(g, dt) {
  for (let i = g.timers.length - 1; i >= 0; i--) {
    const t = g.timers[i];
    t.t -= dt;
    if (t.t > 0) continue;
    g.timers.splice(i, 1);
    t.fn();
  }
}

export function update(g, realDt) {
  let dt = realDt;
  if (g.hitstop > 0) { g.hitstop -= realDt; dt *= 0.06; }
  g.time += dt;
  g.trauma = Math.max(0, g.trauma - realDt * 1.9);
  g.hurtFlash = Math.max(0, g.hurtFlash - realDt * 2.5);
  g.fade = Math.max(0, g.fade - realDt * 1.4);
  const p = g.player, L = g.level;

  runTimers(g, dt);
  updatePlayer(g, dt);

  g.flowT -= dt;
  if (g.flowT <= 0) {
    g.flowT = 0.2;
    g.flow = bfs(L.tiles, L.w, L.h, Math.floor(p.x / TILE), Math.floor(p.y / TILE), 34);
  }
  updateEnemies(g, dt);
  updateProjectiles(g, dt);
  updateEnemyProjectiles(g, dt);
  updateSentries(g, dt);
  updateLeagues(g, dt);
  updateLoot(g, dt);
  updateFx(g, dt);
  updateParticles(g.ps, dt);

  if (g.portal) {
    g.portal.t += dt;
    if (!p.dead && g.portal.t > 1.2 && Math.hypot(p.x - g.portal.x, p.y - g.portal.y) < 42) {
      sfx('portal');
      startDepth(g, g.depth + 1);
      addFx(g, { kind: 'flash', dur: 0.6, x: p.x, y: p.y, r: 300, color: '#9fe8ff' });
    }
  }

  // camera: follow with a little look-ahead toward the cursor
  const tx = p.x + (g.mouseW.x - p.x) * 0.13, ty = p.y + (g.mouseW.y - p.y) * 0.13;
  const k = 1 - Math.exp(-9 * realDt);
  g.cam.x += (tx - g.cam.x) * k; g.cam.y += (ty - g.cam.y) * k;

  g.saveT -= realDt;
  if (g.saveT <= 0) { g.saveT = 20; saveGame(g); }
}
