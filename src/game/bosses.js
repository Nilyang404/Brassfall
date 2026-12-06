// Boss fights: plays the phase scripts in data/bosses.js. Each pattern is { start, tick };
// `tick` returns true when the move is over. State names are part of the model contract.
import { TAU, pick, rand } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { addFx, floatText, shake } from '../fx/effects.js';
import { openPointNear } from './world.js';
import { spawnEnemy } from './spawn.js';
import { approach, boltOf, facePlayer, fan, lineAt, runCharge, shoot, startCharge, strikeAt } from './moves.js';

const SUMMON_CAP = 14;      // adds alive at once per boss
const ENRAGE_SPEED = 1.2;   // the last phase plays this much faster
const aim = (g, e) => Math.atan2(g.player.y - e.y, g.player.x - e.x);

function spotNear(g, x, y, r) {
  const a = rand(TAU);
  return openPointNear(g.level, x + Math.cos(a) * r, y + Math.sin(a) * r, 160);
}

/** A blast now, then (Kronos) the same blast again `echo` seconds later. */
function blast(g, e, m, x, y, r) {
  const tele = m.tele || 0.8, dmg = e.dmg * (m.mul || 1.5);
  strikeAt(g, x, y, r, tele, dmg, e.el, boltOf(e), 1.1);
  if (m.echo) strikeAt(g, x, y, r, tele + m.echo, dmg * 0.8, e.el, '#ffe27a', 0.9);
}

const PATTERNS = {
  chase: {
    start(g, e, m) { e.st = m.dur; e.fireT = 0.5; },
    tick(g, e, m, dt, d) {
      if (d > e.r + 60) approach(g, e, dt);
      if (m.n && e.fireT <= 0 && e.los) {
        e.fireT = m.every || 0.85;
        fan(g, e, aim(g, e), m.n, m.spread || 0.17, m.speed || 330, m.mul || 1);
        sfx('shoot', { vol: 0.7 });
      }
      return e.st <= 0;
    },
  },
  volley: {
    start(g, e, m) { e.st = m.dur; e.fireT = 0.35; },
    tick(g, e, m) {
      facePlayer(g, e);
      if (e.fireT <= 0) {
        e.fireT = m.every || 0.8;
        fan(g, e, e.ang, m.n, m.spread || 0.2, m.speed || 330, m.mul || 1);
        sfx('shoot', { vol: 0.7 });
      }
      return e.st <= 0;
    },
  },
  spiral: {
    start(g, e, m) { e.st = m.dur; e.fireT = 0.3; },
    tick(g, e, m, dt) {
      e.spiralA += dt * (m.turn || 2.3);
      while (e.fireT <= 0) {
        e.fireT += m.every || 0.085;
        for (let i = 0; i < m.arms; i++) shoot(g, e, e.spiralA + (i / m.arms) * TAU, m.speed || 250, m.mul || 0.8);
      }
      return e.st <= 0;
    },
  },
  nova: {
    start(g, e, m) { e.count = m.rings || 1; e.fireT = 0.5; e.st = 99; },
    tick(g, e, m) {
      if (e.fireT > 0) return false;
      if (e.count <= 0) return true;
      e.count--; e.fireT = e.count > 0 ? m.gap || 0.5 : 0.5;
      const off = rand(TAU);
      for (let i = 0; i < m.n; i++) shoot(g, e, off + (i / m.n) * TAU, m.speed || 270, m.mul || 0.9);
      addFx(g, { kind: 'ring', dur: 0.4, x: e.x, y: e.y, r0: e.r, r1: e.r + 120, color: boltOf(e), width: 5, style: 'smooth', rot: 0, spin: 0 });
      sfx('boom', { vol: 0.6 });
      return false;
    },
  },
  slam: {
    start(g, e, m) { e.count = m.count || 1; e.fireT = 0.3; e.st = 99; },
    tick(g, e, m) {
      facePlayer(g, e);
      if (e.fireT > 0) return false;
      if (e.count <= 0) return true;
      e.count--; e.fireT = e.count > 0 ? m.every || 0.55 : (m.tele || 0.8) + 0.2;
      blast(g, e, m, g.player.x, g.player.y, m.r || 125);
      return false;
    },
  },
  rain: {
    start(g, e, m) {
      const p = g.player, over = m.over || 2;
      for (let i = 0; i < m.n; i++) {
        const a = rand(TAU), dist = Math.sqrt(Math.random()) * (m.spread || 360);
        const x = p.x + Math.cos(a) * dist, y = p.y + Math.sin(a) * dist;
        g.timers.push({ t: (i / m.n) * over, fn: () => { if (!e.dead) blast(g, e, m, x, y, m.r || 85); } });
      }
      e.st = over + 0.4;
    },
    tick(g, e) { facePlayer(g, e); return e.st <= 0; },
  },
  beam: {
    start(g, e, m) { e.count = m.count || 1; e.fireT = 0.3; e.st = 99; },
    tick(g, e, m) {
      if (e.fireT > 0) return false;
      if (e.count <= 0) return true;
      const tele = m.tele || 0.9, n = m.fan || 1, a0 = aim(g, e), full = n > 5;
      e.count--; e.fireT = e.count > 0 ? m.every || tele + 0.15 : tele + 0.25;
      e.ang = a0;
      for (let i = 0; i < n; i++) {
        const a = full ? a0 + (i / n) * TAU : a0 + (i - (n - 1) / 2) * 0.42;
        lineAt(g, e.x, e.y, a, m.len || 640, m.width || 40, tele, e.dmg * (m.mul || 1.8), e.el, boltOf(e));
        if (m.echo) lineAt(g, e.x, e.y, a, m.len || 640, m.width || 40, tele + m.echo, e.dmg * (m.mul || 1.8) * 0.8, e.el, '#ffe27a');
      }
      return false;
    },
  },
  charge: {
    start(g, e, m) { startCharge(g, e, m.range || 620); },
    tick(g, e, m, dt, d) { return runCharge(g, e, dt, d, m.speed || 720, m.mul || 2); },
  },
  summon: {
    start(g, e, m) {
      e.st = 0.9;
      const alive = g.enemies.filter(o => !o.dead && o.summoner === e).length;
      const n = Math.max(0, Math.min(m.n, SUMMON_CAP - alive));
      for (let i = 0; i < n; i++) {
        const spot = spotNear(g, e.x, e.y, e.r + 90);
        if (!spot) continue;
        const add = spawnEnemy(g, pick(m.types), spot.x, spot.y);
        add.awake = true; add.summoner = e; add.xp = 0; add.noLoot = true;
        addFx(g, { kind: 'ring', dur: 0.4, x: spot.x, y: spot.y, r0: 4, r1: 40, color: boltOf(e), width: 3, style: 'smooth', rot: 0, spin: 0 });
      }
      sfx('boom');
    },
    tick(g, e) { return e.st <= 0; },
  },
  blink: {
    start(g, e) {
      e.st = 0.55; e.invuln = true;
      addFx(g, { kind: 'ring', dur: 0.4, x: e.x, y: e.y, r0: e.r * 2.5, r1: 4, color: boltOf(e), width: 4, style: 'smooth', rot: 0, spin: 0 });
    },
    tick(g, e) {
      if (e.st > 0) return false;
      const p = g.player, spot = e.def.speed > 0 ? spotNear(g, p.x, p.y, 210) : null;
      if (spot) { e.x = spot.x; e.y = spot.y; }
      e.invuln = false;
      facePlayer(g, e);
      addFx(g, { kind: 'flash', dur: 0.3, x: e.x, y: e.y, r: e.r * 4, color: boltOf(e) });
      return true;
    },
  },
};

// charge reports its own wind/charge/rest states; these moves pose as something else.
const STATE_NAME = { rain: 'rain', beam: 'beam', nova: 'nova', slam: 'slam', summon: 'summon', blink: 'blink', spiral: 'spiral', volley: 'volley', chase: 'chase' };

/** Advance to the phase the boss's life has reached. Returns true when it just changed. */
function syncPhase(g, e) {
  const at = e.script.at, f = e.life / e.maxLife;
  let phase = 0;
  for (let i = 0; i < at.length; i++) if (f <= at[i]) phase = i;
  if (phase === e.phase) return false;
  e.phase = phase; e.seq = 0;
  e.enraged = phase === at.length - 1;
  if (e.script.rotate) { e.el = e.script.rotate[phase % e.script.rotate.length]; }
  addFx(g, { kind: 'ring', dur: 0.8, x: e.x, y: e.y, r0: e.r, r1: e.r + 320, color: boltOf(e), width: 7, style: 'jag', rot: 0, spin: 1 });
  addFx(g, { kind: 'flash', dur: 0.5, x: e.x, y: e.y, r: e.r * 5, color: boltOf(e) });
  floatText(g, e.x, e.y - e.r - 20, e.enraged ? t('ENRAGED') : t('PHASE {n}', { n: phase + 1 }), '#ffd9a0', 22);
  shake(g, 0.5);
  sfx('boom');
  return true;
}

function nextMove(g, e) {
  const moves = e.script.phases[Math.min(e.phase, e.script.phases.length - 1)];
  const m = moves[e.seq++ % moves.length];
  e.move = m;
  e.invuln = false;
  if (STATE_NAME[m.k]) e.state = STATE_NAME[m.k];
  PATTERNS[m.k].start(g, e, m);
}

export function bossAI(g, e, dt0, d) {
  const dt = dt0 * (e.enraged ? ENRAGE_SPEED : 1);
  const busy = e.state === 'wind' || e.state === 'charge' || e.state === 'blink';
  if (!busy && syncPhase(g, e)) e.move = null;
  if (!e.move) nextMove(g, e);
  if (e.move.k !== 'charge') e.st -= dt; // runCharge keeps its own clock
  e.fireT -= dt;
  if (PATTERNS[e.move.k].tick(g, e, e.move, dt, d)) nextMove(g, e);
}
