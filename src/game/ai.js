// Behaviours for ordinary monsters, keyed by `def.ai`. Bosses live in game/bosses.js.
// Every state name used here is part of the model contract (tools/MODELLING.md).
import { rand } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { HOSTILE } from '../data/skins.js';
import { addFx, boltFx, explode } from '../fx/effects.js';
import { openPointNear } from './world.js';
import { hurtPlayer, killEnemy, schedule } from './combat.js';
import {
  approach, boltOf, chillOf, cooldown, facePlayer, fan, melee, retreat, runCharge, startCharge, strafe, strikeAt,
} from './moves.js';

const CASTER_R = 72, BOMB_R = 88, BOULDER_R = 85;
const inCharge = e => e.state === 'wind' || e.state === 'charge' || e.state === 'rest';

/** A caster's spell: a warning circle on the player, then a bolt from the sky. */
function skyBolt(g, e) {
  const p = g.player, x = p.x, y = p.y, dmg = e.dmg, el = e.el === 'phys' ? 'lightning' : e.el, color = boltOf(e);
  addFx(g, { kind: 'tele', dur: 0.9, x, y, r: CASTER_R, color });
  schedule(g, 0.9, () => {
    boltFx(g, x + rand(-50, 50), y - 600, x, y, color, 4);
    addFx(g, { kind: 'flash', dur: 0.2, x, y, r: CASTER_R * 1.4, color });
    addFx(g, { kind: 'ring', dur: 0.3, x, y, r0: 10, r1: CASTER_R, color, width: 4, style: 'smooth', rot: 0, spin: 0 });
    sfx('zap');
    if (Math.hypot(g.player.x - x, g.player.y - y) < CASTER_R + g.player.r * 0.5) hurtPlayer(g, dmg, el, 'spell', e);
  });
}

/** Step out of the world and reappear behind the player, already swinging. */
function ambush(g, e) {
  const p = g.player, a = p.ang + Math.PI + rand(-0.6, 0.6);
  const spot = openPointNear(g.level, p.x + Math.cos(a) * 70, p.y + Math.sin(a) * 70, 120);
  addFx(g, { kind: 'flash', dur: 0.25, x: e.x, y: e.y, r: e.r * 3, color: boltOf(e) });
  if (spot) { e.x = spot.x; e.y = spot.y; }
  addFx(g, { kind: 'ring', dur: 0.3, x: e.x, y: e.y, r0: 4, r1: e.r * 2.6, color: boltOf(e), width: 3, style: 'smooth', rot: 0, spin: 0 });
  facePlayer(g, e);
  e.invuln = false;
  e.state = 'windup'; e.st = 0.38;
}

export const AI = {
  melee(g, e, dt, d) { if (!melee(g, e, dt, d)) approach(g, e, dt); },

  ranged(g, e, dt, d) {
    if (e.state === 'aim') {
      facePlayer(g, e);
      e.st -= dt * chillOf(e);
      if (e.st > 0) return;
      e.state = 'idle';
      cooldown(e);
      fan(g, e, e.ang, e.def.volley || 1, 0.16, 340);
      sfx('shoot', { vol: 0.4 });
    } else if (!e.los || d > e.def.range) approach(g, e, dt);
    else if (d < 170) retreat(g, e, dt);
    else {
      facePlayer(g, e);
      strafe(g, e, dt);
      if (e.atkT <= 0) { e.state = 'aim'; e.st = 0.4; }
    }
  },

  charger(g, e, dt, d) {
    if (inCharge(e)) {
      if (runCharge(g, e, dt, d)) { e.state = 'idle'; cooldown(e); }
    } else if (melee(g, e, dt, d)) { /* swinging */ }
    else if (d < 330 && e.los && e.atkT <= 0) startCharge(g, e);
    else approach(g, e, dt);
  },

  // Flyers: circle out of reach, then dive through the player and land for a moment.
  swooper(g, e, dt, d) {
    if (inCharge(e)) {
      if (runCharge(g, e, dt, d, 640, 1.2)) { e.state = 'idle'; cooldown(e); }
    } else if (!e.los || d > 330) approach(g, e, dt);
    else if (e.atkT <= 0) startCharge(g, e, 400, 0.5);
    else {
      facePlayer(g, e);
      if (d < 200) retreat(g, e, dt, 0.6);
      strafe(g, e, dt, 0.8);
    }
  },

  bomber(g, e, dt, d) {
    if (e.state === 'fuse') {
      e.st -= dt;
      if (e.st > 0) return;
      explode(g, e.x, e.y, BOMB_R, HOSTILE, 0.8);
      if (d < BOMB_R + g.player.r) hurtPlayer(g, e.dmg, 'fire', 'spell', e);
      e.life = 0;
      killEnemy(g, e);
    } else if (d < 62) {
      e.state = 'fuse'; e.st = 0.5;
      addFx(g, { kind: 'tele', dur: 0.5, x: e.x, y: e.y, r: BOMB_R, color: HOSTILE.primary });
    } else approach(g, e, dt);
  },

  caster(g, e, dt, d) {
    if (e.state === 'cast') {
      facePlayer(g, e);
      e.st -= dt * chillOf(e);
      if (e.st <= 0) { e.state = 'idle'; cooldown(e); skyBolt(g, e); }
      return;
    }
    if (!e.los || d > e.def.range * 0.9) approach(g, e, dt);
    else if (d < 220) retreat(g, e, dt);
    else facePlayer(g, e);
    if (e.atkT <= 0 && e.los && d < e.def.range) { e.state = 'cast'; e.st = 0.45; }
  },

  // Giants: a slow, heavy swing up close; a hurled boulder at range.
  brute(g, e, dt, d) {
    if (e.state === 'aim') {
      facePlayer(g, e);
      e.st -= dt * chillOf(e);
      if (e.st > 0) return;
      e.state = 'idle';
      cooldown(e);
      const p = g.player;
      addFx(g, { kind: 'shell', dur: 0.75, x0: e.x, y0: e.y, x: p.x, y: p.y, h: 170, r: BOULDER_R, color: boltOf(e) });
      strikeAt(g, p.x, p.y, BOULDER_R, 0.75, e.dmg * 1.3, e.el, boltOf(e), 1, e);
      sfx('thump');
    } else if (melee(g, e, dt, d, { wind: 0.6, mul: 1.6, extra: 30 })) { /* swinging */ }
    else if (e.def.range && e.los && d > 190 && d < e.def.range && e.atkT <= 0) { e.state = 'aim'; e.st = 0.8; }
    else approach(g, e, dt);
  },

  // Stalkers: vanish, reappear at the player's back and strike.
  assassin(g, e, dt, d) {
    if (e.state === 'vanish') {
      e.st -= dt;
      if (e.st <= 0) ambush(g, e);
    } else if (melee(g, e, dt, d, { mul: 1.3 })) { /* swinging */ }
    else if (e.los && d > 170 && d < 520 && e.atkT <= 0) {
      e.state = 'vanish'; e.st = 0.5; e.invuln = true;
      addFx(g, { kind: 'ring', dur: 0.4, x: e.x, y: e.y, r0: e.r * 2, r1: 4, color: boltOf(e), width: 3, style: 'smooth', rot: 0, spin: 0 });
    } else approach(g, e, dt);
  },
};
