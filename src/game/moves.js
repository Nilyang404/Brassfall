// Movement and attack building blocks shared by monster AI and boss patterns.
import { rand } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { HOSTILE } from '../data/skins.js';
import { addFx, explode, shake } from '../fx/effects.js';
import { emit } from '../fx/particles.js';
import { flowDir, moveCircle } from './world.js';
import { chillFactor, hurtPlayer, schedule } from './combat.js';

/** Monsters slowed by Chill (and curses that slow) move and act at this fraction of their speed. */
export const chillOf = e => chillFactor(e) * (1 - (e.slowed || 0));

/** A hostile effect palette in a monster's own colour. */
export const hostileSkin = color => (color ? { ...HOSTILE, primary: color, secondary: color } : HOSTILE);
export const boltOf = e => e.bolt || HOSTILE.primary;

export function step(g, e, ux, uy, speed, dt) {
  let da = Math.atan2(uy, ux) - e.ang;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  e.ang += da * Math.min(1, dt * 10);
  return moveCircle(g.level, e, ux * speed * dt, uy * speed * dt);
}

export function approach(g, e, dt, mul = 1) {
  const p = g.player;
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
  let ux = dx / d, uy = dy / d;
  if (!e.los) {
    const f = flowDir(g.level, g.flow, e.x, e.y);
    if (f) { ux = f.x; uy = f.y; }
  }
  step(g, e, ux, uy, e.speed * mul * chillOf(e), dt);
}

export function retreat(g, e, dt, mul = 0.8) {
  const p = g.player, d = Math.hypot(p.x - e.x, p.y - e.y) || 1, v = e.speed * mul * chillOf(e) * dt;
  moveCircle(g.level, e, ((e.x - p.x) / d) * v, ((e.y - p.y) / d) * v);
}

/** Circle the player. Reverses direction when a wall is in the way. */
export function strafe(g, e, dt, mul = 0.5) {
  const v = e.speed * mul * chillOf(e) * dt;
  if (moveCircle(g.level, e, -Math.sin(e.ang) * e.strafe * v, Math.cos(e.ang) * e.strafe * v)) e.strafe = -e.strafe;
}

export const facePlayer = (g, e) => { e.ang = Math.atan2(g.player.y - e.y, g.player.x - e.x); };
export const cooldown = e => { e.atkT = e.def.atkCd * e.atkMul; };

export function shoot(g, e, ang, speed = 340, dmgMul = 1) {
  g.eproj.push({
    x: e.x + Math.cos(ang) * e.r, y: e.y + Math.sin(ang) * e.r, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
    r: 7, life: 4, dmg: e.dmg * dmgMul, el: e.el, color: boltOf(e), kind: 'attack', src: e,
  });
}

/** A fan of `n` shots centred on `ang`. */
export function fan(g, e, ang, n, spread, speed, dmgMul = 1) {
  for (let i = 0; i < n; i++) shoot(g, e, ang + (i - (n - 1) / 2) * spread, speed, dmgMul);
}

/** A telegraphed blast: a warning circle, then damage to the player if still inside. */
export function strikeAt(g, x, y, R, delay, dmg, el, color = HOSTILE.primary, power = 1, attacker = null) {
  addFx(g, { kind: 'tele', dur: delay, x, y, r: R, color });
  schedule(g, delay, () => {
    explode(g, x, y, R, hostileSkin(color), power);
    if (Math.hypot(g.player.x - x, g.player.y - y) < R + g.player.r * 0.5) hurtPlayer(g, dmg, el, 'spell', attacker);
  });
}

/** A telegraphed line from (x, y) along `ang`: warning, then damage to the player if inside it. */
export function lineAt(g, x, y, ang, len, width, delay, dmg, el, color = HOSTILE.primary, attacker = null) {
  const x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len;
  addFx(g, { kind: 'line', dur: delay, x, y, x1, y1, width, color });
  schedule(g, delay, () => {
    addFx(g, { kind: 'bolt', dur: 0.22, pts: [x, y, x1, y1], color, width: width * 0.22, x: x1, y: y1, r: 120 });
    addFx(g, { kind: 'flash', dur: 0.2, x: (x + x1) / 2, y: (y + y1) / 2, r: width * 2.2, color });
    sfx('zap', { vol: 0.5 });
    const p = g.player, px = p.x - x, py = p.y - y;
    const along = px * Math.cos(ang) + py * Math.sin(ang), across = Math.abs(-px * Math.sin(ang) + py * Math.cos(ang));
    if (along > -p.r && along < len + p.r && across < width / 2 + p.r * 0.5) hurtPlayer(g, dmg, el, 'spell', attacker);
  });
}

export function melee(g, e, dt, d, o = {}) {
  const reach = e.r + g.player.r + 8;
  if (e.state === 'windup') {
    e.st -= dt * chillOf(e);
    if (e.st <= 0) {
      e.state = 'idle';
      cooldown(e);
      if (d < reach + 18 + (o.extra || 0)) hurtPlayer(g, e.dmg * (o.mul || 1), e.mix || 'phys', 'attack', e);
    }
    return true;
  }
  if (d > reach) return false;
  facePlayer(g, e);
  if (e.atkT <= 0) { e.state = 'windup'; e.st = o.wind || 0.28; }
  return true;
}

export function startCharge(g, e, range = 440, wind = 0.65) {
  const p = g.player, d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
  e.cx = (p.x - e.x) / d; e.cy = (p.y - e.y) / d;
  e.state = 'wind'; e.st = wind;
  e.chargeT = range / 730;
  addFx(g, { kind: 'line', dur: wind, x: e.x, y: e.y, x1: e.x + e.cx * range, y1: e.y + e.cy * range, width: e.r * 1.7, color: HOSTILE.primary });
}

/** Runs wind → charge → rest. Returns true when the sequence has finished. */
export function runCharge(g, e, dt, d, speed = 600, dmgMul = 1.5) {
  if (e.state === 'wind') {
    e.st -= dt;
    e.ang = Math.atan2(e.cy, e.cx);
    if (e.st <= 0) { e.state = 'charge'; e.st = e.chargeT || 0.6; e.hitP = false; }
  } else if (e.state === 'charge') {
    e.st -= dt;
    const blocked = moveCircle(g.level, e, e.cx * speed * dt, e.cy * speed * dt);
    if (Math.random() < 0.6) emit(g.ps, { x: e.x, y: e.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.3, size: 5, kind: 'spark', color: '#ffb070', drag: 2, rot: 0, vr: 0 });
    if (!e.hitP && d < e.r + g.player.r + 4) { e.hitP = true; hurtPlayer(g, e.dmg * dmgMul, e.mix || 'phys', 'attack', e); }
    if (blocked) { shake(g, 0.25); sfx('thump'); e.state = 'rest'; e.st = 0.8; } else if (e.st <= 0) { e.state = 'rest'; e.st = 0.45; }
  } else if (e.state === 'rest') {
    e.st -= dt;
    if (e.st <= 0) return true;
  }
  return false;
}
