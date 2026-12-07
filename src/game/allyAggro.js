// Monsters and the player's allies. Ordinary monsters sometimes turn on a minion or a totem
// instead of the player, so ally life matters:
//   - a taunt (`e.taunt = { x, y, until, by }`, set by flagTotemsTaunt) sends it at the taunter;
//   - otherwise, every RETHINK seconds, a monster with an ally closer than the player (within
//     AGGRO_R) goes for it with ALLY_CHANCE, for FOCUS_TIME seconds;
//   - while the player is unseen (Cap of Darkness, `p.unseen`), monsters that were not hit since
//     cannot find the player: they go for an ally if one is near, or hold still.
// Bosses ignore allies. A monster only changes its mind between actions (state 'idle').
// Melee monsters swing at the ally; ranged ones shoot at it (allies catch enemy projectiles in
// catchProjectile). Allies with `armourShare` mitigate physical blows with a share of your Armour.
import { rand } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { SKILLS } from '../data/skills/index.js';
import { armourDr } from '../systems/damage.js';
import { burst } from '../fx/particles.js';
import { addFx } from '../fx/effects.js';
import { hasLOS } from './world.js';
import { chillOf, cooldown, fan, step } from './moves.js';

export const AGGRO_R = 260, ALLY_CHANCE = 0.45, FOCUS_TIME = 3;
const RETHINK = [0.8, 1.4];
const SHOOTERS = { ranged: true, caster: true };
const ALLY_R = { minion: 16, totem: 22 };
const BRONZE = ['#d9a441', '#fff1c4'];

/** Every ally a monster may attack: live minions and armed totems. */
export function alliesOf(g) {
  const out = [];
  for (const s of g.sentries || []) if (s.life > 0) out.push(s);
  for (const s of g.mines || []) if (s.kind === 'totem' && s.life > 0 && !(s.arm > 0)) out.push(s);
  return out;
}

const allyR = s => s.r || ALLY_R[s.kind] || 16;
const standing = (g, s) => !!s && s.life > 0 && ((g.sentries || []).includes(s) || (g.mines || []).includes(s));
const specOf = s => (s.kind === 'minion' && SKILLS[s.skill] && SKILLS[s.skill].minion) || {};

/** True while the player is unseen by this monster (Cap of Darkness, and it has not been hit since). */
export function unseenBy(g, e) {
  const u = g.player.unseen;
  if (!u || !(u.until > g.time)) return false;
  if (e.flash > 0) e.spotted = u.id; // a monster that is hit finds you again
  return e.spotted !== u.id;
}

/** The player cannot be found at all right now (sleeping monsters stay asleep). */
export const playerUnseen = g => !!(g.player.unseen && g.player.unseen.until > g.time);

function nearestAlly(g, e, within) {
  let best = null, bd = within;
  for (const s of alliesOf(g)) {
    const d = Math.hypot(s.x - e.x, s.y - e.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

/** Which ally this monster attacks now, or null for the player. */
export function allyTarget(g, e, dPlayer, dt, hidden = false) {
  if (e.def.ai === 'boss' || e.march) return null;
  if (e.taunt && e.taunt.until > g.time && standing(g, e.taunt.by)) return e.taunt.by;
  const f = e.allyFocus;
  if (f && f.until > g.time && standing(g, f.s)) return f.s;
  if (f) e.allyFocus = null;
  if (e.state !== 'idle') return null; // finish what it started against the player
  e.allyT = (e.allyT ?? rand(...RETHINK)) - dt;
  if (e.allyT > 0 && !hidden) return null;
  e.allyT = rand(...RETHINK);
  const s = nearestAlly(g, e, hidden ? AGGRO_R * 1.5 : Math.min(AGGRO_R, dPlayer));
  if (!s || (!hidden && Math.random() >= ALLY_CHANCE)) return null;
  e.allyFocus = { s, until: g.time + FOCUS_TIME };
  return s;
}

/** Damage an ally. Physical blows are reduced by its share of the player's Armour. */
export function hurtAlly(g, s, dmg, type = 'phys') {
  if (!(dmg > 0) || !(s.life > 0)) return 0;
  const share = specOf(s).armourShare || 0, armour = ((g.player.sheet && g.player.sheet.armour) || 0) * share;
  const taken = type === 'phys' ? dmg * (1 - Math.min(0.9, armourDr(armour, dmg))) : dmg;
  s.life -= taken;
  s.hurtT = 0.15;
  burst(g.ps, s.x, s.y, { n: 4, kind: 'spark', colors: ['#ff8a6a', '#ffffff'], speed: [80, 220], life: [0.12, 0.3], size: [3, 5], drag: 4 });
  return taken;
}

/** Swing or shoot at the ally. Returns nothing; the monster's state carries the swing. */
function fightAlly(g, e, dt, s) {
  const dx = s.x - e.x, dy = s.y - e.y, d = Math.hypot(dx, dy) || 1, reach = e.r + allyR(s) + 8;
  if (e.state === 'windup' && e.allyWind) {
    e.st -= dt * chillOf(e);
    if (e.st > 0) return;
    e.state = 'idle'; e.allyWind = false;
    cooldown(e);
    if (d < reach + 18) hurtAlly(g, s, e.dmg, e.mix && typeof e.mix === 'string' ? e.mix : 'phys');
    return;
  }
  const shooter = SHOOTERS[e.def.ai] && d <= (e.def.range || 400) && hasLOS(g.level, e.x, e.y, s.x, s.y);
  if (shooter || d <= reach) {
    e.ang = Math.atan2(dy, dx);
    if (e.atkT > 0) return;
    if (shooter) { cooldown(e); fan(g, e, e.ang, e.def.volley || 1, 0.16, 340); sfx('shoot', { vol: 0.35 }); return; }
    e.state = 'windup'; e.st = 0.28; e.allyWind = true;
    return;
  }
  if (step(g, e, dx / d, dy / d, e.speed * chillOf(e), dt)) e.allyFocus = null; // blocked: give up
}

/**
 * Run a monster's turn against allies or in the dark. Returns true when it was handled here (the
 * normal AI must not run this frame), false to let the player-hunting AI act.
 */
export function allyTurn(g, e, dt, dPlayer) {
  const hidden = unseenBy(g, e);
  const s = allyTarget(g, e, dPlayer, dt, hidden);
  if (s) { fightAlly(g, e, dt, s); return true; }
  if (e.allyWind) { e.allyWind = false; e.state = 'idle'; } // its ally fell mid-swing
  return hidden && e.def.ai !== 'boss';
}

/**
 * An enemy projectile meeting an ally: a shield-bearer (`blocks`) stops it unharmed, any other
 * ally takes the hit. Returns true when the projectile is spent.
 */
export function catchProjectile(g, b) {
  if (!(g.sentries && g.sentries.length) && !(g.mines && g.mines.length)) return false;
  for (const s of alliesOf(g)) {
    if (Math.hypot(s.x - b.x, s.y - b.y) > allyR(s) + b.r) continue;
    if (specOf(s).blocks) {
      burst(g.ps, b.x, b.y, { n: 5, kind: 'spark', colors: BRONZE, speed: [120, 320], life: [0.1, 0.25], size: [3, 5], drag: 4 });
      addFx(g, { kind: 'flash', dur: 0.12, x: b.x, y: b.y, r: 26, color: BRONZE[0] });
      s.biteT = 0.15;
    } else hurtAlly(g, s, b.dmg, b.el || 'phys');
    return true;
  }
  return false;
}
