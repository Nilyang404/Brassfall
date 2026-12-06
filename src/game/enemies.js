// Enemy spawning and AI. Entities are mutated in place (hot path).
import { TAU, pick, rand, randInt, weighted } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { DMG_GROWTH, ENEMIES, LIFE_GROWTH, MONSTER_MODS, PACKS, RARITY, XP_GROWTH } from '../data/enemies.js';
import { HOSTILE } from '../data/skins.js';
import { addFx, boltFx, explode, shake } from '../fx/effects.js';
import { burst, emit } from '../fx/particles.js';
import { TILE, flowDir, hasLOS, moveCircle, openPointNear } from './world.js';
import { hurtPlayer, killEnemy, schedule } from './combat.js';

const NAME_A = ['Grinder', 'Cinder', 'Rust', 'Hollow', 'Vile', 'Iron', 'Shriek', 'Dread'];
const SAFE_RADIUS = 620; // no monsters this close to the depth entrance
const NAME_B = ['maw', 'coil', 'fang', 'spindle', 'jaw', 'heart', 'claw', 'gear'];

export function spawnEnemy(g, type, x, y, rarity = 'normal') {
  const def = ENEMIES[type], R = RARITY[rarity], L = g.depth;
  const mods = [];
  const pool = Object.keys(MONSTER_MODS);
  while (mods.length < R.mods) { const m = pick(pool); if (!mods.includes(m)) mods.push(m); }
  let life = def.life * LIFE_GROWTH ** (L - 1) * R.life;
  let dmg = def.dmg * DMG_GROWTH ** (L - 1) * R.dmg;
  let speed = def.speed * rand(0.92, 1.08), atkMul = 1;
  for (const m of mods) {
    const md = MONSTER_MODS[m];
    life *= md.life || 1; dmg *= md.dmg || 1; speed *= md.speed || 1; atkMul *= md.atk || 1;
  }
  const e = {
    type, def, x, y, r: def.r * R.scale, life, maxLife: life, dmg, speed, atkMul, rarity, mods,
    xp: def.xp * XP_GROWTH ** (L - 1) * R.xp,
    name: rarity === 'rare' ? `${pick(NAME_A)}${pick(NAME_B)}` : def.name,
    awake: false, wakeT: rand(0.3), los: false, losT: 0, atkT: rand(0.4, 1.4),
    state: 'idle', st: 0, flash: 0, kx: 0, ky: 0, ang: rand(TAU), anim: rand(10),
    burn: null, shock: 0, dead: false, strafe: Math.random() < 0.5 ? 1 : -1,
    cx: 0, cy: 0, hitP: false, seq: 0, fireT: 0, count: 0, spiralA: 0,
  };
  g.enemies.push(e);
  return e;
}

export function populate(g) {
  const L = g.level;
  const density = 1 + g.depth * 0.05;
  const templates = PACKS.filter(t => (t.minDepth || 1) <= g.depth);
  for (const room of L.rooms) {
    if (room === L.startRoom || room === L.bossRoom) continue;
    const packs = 1 + (room.r > 4.8 ? 1 : 0);
    for (let k = 0; k < packs; k++) {
      const t = weighted(templates);
      const roll = Math.random();
      const packRarity = roll < 0.18 ? 'magic' : 'normal';
      let leader = roll > 0.86;
      for (const [type, lo, hi] of t.types) {
        const n = Math.round(randInt(lo, hi) * density * (packRarity === 'magic' ? 0.6 : 1));
        for (let i = 0; i < n; i++) {
          const a = rand(TAU), d = rand(room.r * TILE * 0.8);
          const spot = openPointNear(L, (room.x + 0.5) * TILE + Math.cos(a) * d, (room.y + 0.5) * TILE + Math.sin(a) * d);
          if (!spot || Math.hypot(spot.x - L.start.x, spot.y - L.start.y) < SAFE_RADIUS) continue;
          spawnEnemy(g, type, spot.x, spot.y, leader ? 'rare' : packRarity);
          leader = false;
        }
      }
    }
  }
  const boss = spawnEnemy(g, 'warden', L.bossPos.x, L.bossPos.y, 'boss');
  boss.life = boss.maxLife = boss.life * (1 + (g.depth - 1) * 0.22);
  g.boss = boss;
}

function step(g, e, ux, uy, speed, dt) {
  let da = Math.atan2(uy, ux) - e.ang;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  e.ang += da * Math.min(1, dt * 10);
  return moveCircle(g.level, e, ux * speed * dt, uy * speed * dt);
}

function approach(g, e, dt, mul = 1) {
  const p = g.player;
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
  let ux = dx / d, uy = dy / d;
  if (!e.los) {
    const f = flowDir(g.level, g.flow, e.x, e.y);
    if (f) { ux = f.x; uy = f.y; }
  }
  step(g, e, ux, uy, e.speed * mul, dt);
}

function retreat(g, e, dt, mul = 0.8) {
  const p = g.player, d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
  moveCircle(g.level, e, ((e.x - p.x) / d) * e.speed * mul * dt, ((e.y - p.y) / d) * e.speed * mul * dt);
}

const facePlayer = (g, e) => { e.ang = Math.atan2(g.player.y - e.y, g.player.x - e.x); };

function shoot(g, e, ang, speed = 340, dmgMul = 1) {
  g.eproj.push({ x: e.x + Math.cos(ang) * e.r, y: e.y + Math.sin(ang) * e.r, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: 7, life: 4, dmg: e.dmg * dmgMul });
}

function melee(g, e, dt, d) {
  const reach = e.r + g.player.r + 8;
  if (e.state === 'windup') {
    e.st -= dt;
    if (e.st <= 0) {
      e.state = 'idle';
      e.atkT = e.def.atkCd * e.atkMul;
      if (d < reach + 18) hurtPlayer(g, e.dmg, 'phys');
    }
    return true;
  }
  if (d > reach) return false;
  facePlayer(g, e);
  if (e.atkT <= 0) { e.state = 'windup'; e.st = 0.28; }
  return true;
}

function startCharge(g, e, range = 440) {
  const p = g.player, d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
  e.cx = (p.x - e.x) / d; e.cy = (p.y - e.y) / d;
  e.state = 'wind'; e.st = 0.65;
  addFx(g, { kind: 'line', dur: 0.65, x: e.x, y: e.y, x1: e.x + e.cx * range, y1: e.y + e.cy * range, width: e.r * 1.7, color: HOSTILE.primary });
}

/** Runs wind → charge → rest. Returns true when the sequence has finished. */
function runCharge(g, e, dt, d, speed = 600) {
  if (e.state === 'wind') {
    e.st -= dt;
    e.ang = Math.atan2(e.cy, e.cx);
    if (e.st <= 0) { e.state = 'charge'; e.st = 0.6; e.hitP = false; }
  } else if (e.state === 'charge') {
    e.st -= dt;
    const blocked = moveCircle(g.level, e, e.cx * speed * dt, e.cy * speed * dt);
    if (Math.random() < 0.6) emit(g.ps, { x: e.x, y: e.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.3, size: 5, kind: 'spark', color: '#ffb070', drag: 2, rot: 0, vr: 0 });
    if (!e.hitP && d < e.r + g.player.r + 4) { e.hitP = true; hurtPlayer(g, e.dmg * 1.5, 'phys'); }
    if (blocked) { shake(g, 0.25); sfx('thump'); e.state = 'rest'; e.st = 0.8; } else if (e.st <= 0) { e.state = 'rest'; e.st = 0.45; }
  } else if (e.state === 'rest') {
    e.st -= dt;
    if (e.st <= 0) return true;
  }
  return false;
}

const AI = {
  melee(g, e, dt, d) { if (!melee(g, e, dt, d)) approach(g, e, dt); },

  ranged(g, e, dt, d) {
    if (e.state === 'aim') {
      facePlayer(g, e);
      e.st -= dt;
      if (e.st <= 0) { e.state = 'idle'; e.atkT = e.def.atkCd * e.atkMul; shoot(g, e, e.ang); sfx('shoot', { vol: 0.4 }); }
    } else if (!e.los || d > e.def.range) approach(g, e, dt);
    else if (d < 170) retreat(g, e, dt);
    else {
      facePlayer(g, e);
      if (moveCircle(g.level, e, -Math.sin(e.ang) * e.strafe * e.speed * 0.5 * dt, Math.cos(e.ang) * e.strafe * e.speed * 0.5 * dt)) e.strafe = -e.strafe;
      if (e.atkT <= 0) { e.state = 'aim'; e.st = 0.4; }
    }
  },

  charger(g, e, dt, d) {
    if (e.state === 'wind' || e.state === 'charge' || e.state === 'rest') {
      if (runCharge(g, e, dt, d)) { e.state = 'idle'; e.atkT = e.def.atkCd * e.atkMul; }
    } else if (melee(g, e, dt, d)) { /* swinging */ }
    else if (d < 330 && e.los && e.atkT <= 0) startCharge(g, e);
    else approach(g, e, dt);
  },

  bomber(g, e, dt, d) {
    if (e.state === 'fuse') {
      e.st -= dt;
      if (e.st <= 0) {
        explode(g, e.x, e.y, 88, HOSTILE, 0.8);
        if (d < 88 + g.player.r) hurtPlayer(g, e.dmg, 'fire');
        e.life = 0;
        killEnemy(g, e);
      }
    } else if (d < 62) {
      e.state = 'fuse'; e.st = 0.5;
      addFx(g, { kind: 'tele', dur: 0.5, x: e.x, y: e.y, r: 88, color: HOSTILE.primary });
    } else approach(g, e, dt);
  },

  caster(g, e, dt, d) {
    const p = g.player;
    if (!e.los || d > e.def.range * 0.9) approach(g, e, dt);
    else if (d < 220) retreat(g, e, dt);
    else facePlayer(g, e);
    if (e.atkT <= 0 && e.los && d < e.def.range) {
      e.atkT = e.def.atkCd * e.atkMul;
      const x = p.x, y = p.y, dmg = e.dmg, R = 72;
      addFx(g, { kind: 'tele', dur: 0.95, x, y, r: R, color: '#66d0ff' });
      schedule(g, 0.95, () => {
        boltFx(g, x + rand(-50, 50), y - 600, x, y, '#66d0ff', 4);
        addFx(g, { kind: 'flash', dur: 0.2, x, y, r: R * 1.4, color: '#66d0ff' });
        addFx(g, { kind: 'ring', dur: 0.3, x, y, r0: 10, r1: R, color: '#66d0ff', width: 4, style: 'smooth', rot: 0, spin: 0 });
        sfx('zap');
        if (Math.hypot(g.player.x - x, g.player.y - y) < R + g.player.r * 0.5) hurtPlayer(g, dmg, 'lightning');
      });
    }
  },

  boss(g, e, dt0, d) {
    const p = g.player;
    const dt = dt0 * (e.life < e.maxLife * 0.35 ? 1.35 : 1);
    const next = () => {
      const order = ['chase', 'spiral', 'chase', 'slam', 'charge', 'summon'];
      e.state = order[e.seq++ % order.length];
      e.st = { chase: 2.2, spiral: 3, slam: 2.4, summon: 0.9, charge: 9 }[e.state];
      e.fireT = 0.3; e.count = 3;
      if (e.state === 'charge') startCharge(g, e, 620);
      if (e.state === 'summon') {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          const spot = openPointNear(g.level, e.x + Math.cos(a) * 110, e.y + Math.sin(a) * 110);
          if (!spot) continue;
          const add = spawnEnemy(g, Math.random() < 0.3 ? 'wisp' : 'crawler', spot.x, spot.y);
          add.awake = true;
          addFx(g, { kind: 'ring', dur: 0.4, x: spot.x, y: spot.y, r0: 4, r1: 40, color: HOSTILE.primary, width: 3, style: 'smooth', rot: 0, spin: 0 });
        }
        sfx('boom');
      }
    };
    if (e.state === 'idle') next();
    if (e.state === 'wind' || e.state === 'charge' || e.state === 'rest') {
      if (runCharge(g, e, dt, d, 720)) next();
      return;
    }
    e.st -= dt; e.fireT -= dt;
    if (e.state === 'chase') {
      if (d > e.r + 60) approach(g, e, dt);
      if (e.fireT <= 0 && e.los) {
        e.fireT = 0.85;
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        for (let i = -2; i <= 2; i++) shoot(g, e, a + i * 0.17, 330);
        sfx('shoot', { vol: 0.7 });
      }
    } else if (e.state === 'spiral') {
      e.spiralA += dt * 2.3;
      while (e.fireT <= 0) {
        e.fireT += 0.085;
        shoot(g, e, e.spiralA, 250, 0.8);
        shoot(g, e, e.spiralA + Math.PI, 250, 0.8);
      }
    } else if (e.state === 'slam') {
      if (e.fireT <= 0 && e.count > 0) {
        e.count--; e.fireT = 0.55;
        const x = p.x, y = p.y, R = 125, dmg = e.dmg * 1.7;
        addFx(g, { kind: 'tele', dur: 0.8, x, y, r: R, color: HOSTILE.primary });
        schedule(g, 0.8, () => {
          explode(g, x, y, R, HOSTILE, 1.2);
          if (Math.hypot(g.player.x - x, g.player.y - y) < R + g.player.r * 0.5) hurtPlayer(g, dmg, 'fire');
        });
      }
    }
    if (e.st <= 0) next();
  },
};

/** Frozen monsters are statues: no AI, no movement, but burns still tick unless invulnerable. */
function tickFrozen(g, e, dt) {
  e.flash -= dt;
  e.kx = 0; e.ky = 0;
  if (!e.burn) return;
  if (e.invuln) { e.burn = null; return; }
  e.life -= e.burn.dps * dt;
  e.burn.t -= dt;
  if (e.burn.t <= 0) e.burn = null;
  if (e.life <= 0) killEnemy(g, e);
}

/** Scripted walk for league monsters: e.march = { x, y, stop } replaces the normal AI. */
function march(g, e, dt) {
  const t = e.march;
  const dx = t.x - e.x, dy = t.y - e.y, d = Math.hypot(dx, dy) || 1;
  if (d <= (t.stop || 0)) { e.ang = Math.atan2(dy, dx); return; }
  step(g, e, dx / d, dy / d, e.speed, dt);
}

export function updateEnemies(g, dt) {
  const p = g.player, L = g.level;
  const awake = [];
  let anyDead = false;
  for (const e of g.enemies) {
    if (e.dead) { anyDead = true; continue; }
    if (e.frozen) { tickFrozen(g, e, dt); continue; }
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (!e.awake) {
      e.wakeT -= dt;
      if (e.wakeT <= 0) {
        e.wakeT = 0.3;
        if (d < 620 && (d < 240 || hasLOS(L, e.x, e.y, p.x, p.y))) e.awake = true;
      }
      if (!e.awake) continue;
    }
    if (d > 1700 && e.def.ai !== 'boss' && !e.march) { e.awake = false; continue; }
    awake.push(e);
    e.anim += dt; e.flash -= dt; e.atkT -= dt; e.shock -= dt;
    e.losT -= dt;
    if (e.losT <= 0) { e.losT = rand(0.2, 0.35); e.los = hasLOS(L, e.x, e.y, p.x, p.y); }
    if (e.burn && e.invuln) e.burn = null;
    if (e.burn) {
      e.life -= e.burn.dps * dt;
      e.burn.t -= dt;
      if (Math.random() < dt * 14) emit(g.ps, { x: e.x + rand(-e.r, e.r), y: e.y + rand(-e.r, e.r), vx: rand(-15, 15), vy: rand(-90, -40), life: 0.45, size: 9, kind: 'glow', color: '#ff7a2a', drag: 1, rot: 0, vr: 0 });
      if (e.burn.t <= 0) e.burn = null;
      if (e.life <= 0) { killEnemy(g, e); continue; }
    }
    if (e.shock > 0 && Math.random() < dt * 6) burst(g.ps, e.x, e.y, { n: 1, kind: 'spark', color: '#8fe0ff', speed: [80, 200], life: [0.1, 0.2], size: [2, 4] });
    if (e.kx || e.ky) {
      moveCircle(L, e, e.kx * dt, e.ky * dt);
      const k = Math.max(0, 1 - 9 * dt);
      e.kx *= k; e.ky *= k;
      if (Math.abs(e.kx) + Math.abs(e.ky) < 4) { e.kx = 0; e.ky = 0; }
    }
    if (e.march) march(g, e, dt);
    else if (!p.dead) AI[e.def.ai](g, e, dt, d);
  }
  // soft separation so packs spread instead of stacking
  for (let i = 0; i < awake.length; i++) {
    const a = awake[i];
    for (let j = i + 1; j < awake.length; j++) {
      const b = awake[j];
      const dx = b.x - a.x, dy = b.y - a.y, min = (a.r + b.r) * 0.85;
      if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= min) continue;
      const push = (min - d) * 0.5, ux = dx / d, uy = dy / d;
      if (a.def.ai !== 'boss' && a.state !== 'charge') moveCircle(L, a, -ux * push, -uy * push);
      if (b.def.ai !== 'boss' && b.state !== 'charge') moveCircle(L, b, ux * push, uy * push);
    }
  }
  if (anyDead) g.enemies = g.enemies.filter(e => !e.dead);
}

export function updateEnemyProjectiles(g, dt) {
  const p = g.player, L = g.level;
  for (let i = g.eproj.length - 1; i >= 0; i--) {
    const b = g.eproj[i];
    b.life -= dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    let dead = b.life <= 0;
    const tx = Math.floor(b.x / TILE), ty = Math.floor(b.y / TILE);
    if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h || !L.tiles[ty * L.w + tx]) {
      dead = true;
      burst(g.ps, b.x, b.y, { n: 3, kind: 'spark', color: HOSTILE.primary, speed: [60, 200], life: [0.1, 0.25], size: [2, 4] });
    } else if (!p.dead && p.iframes <= 0 && Math.hypot(p.x - b.x, p.y - b.y) < b.r + p.r * 0.75) {
      dead = true;
      hurtPlayer(g, b.dmg, 'phys');
    }
    if (dead) { g.eproj[i] = g.eproj[g.eproj.length - 1]; g.eproj.pop(); }
  }
}
