// Per-frame upkeep of the player's combat state: Aegis recharge, ailments taking effect,
// recouped Life, and charges running out. Allocates nothing.
import { PLAYER_AILMENT } from '../../systems/combatConst.js';
import { playerRes, resPenalty } from '../../systems/damage.js';
import { tickCharges } from './charges.js';
import { loseLife } from './defence.js';
import { ensureCombat, poolAdd, resetCombat } from './shared.js';

const DOT = { phys: 0, fire: 0, lightning: 0, cold: 0, styx: 0 };

function tickAegis(p, s, dt) {
  if (p.aegis > s.maxAegis) p.aegis = s.maxAegis;
  p.aegisT += dt;
  if (p.aegisT < s.aegisDelay || p.aegis >= s.maxAegis) return;
  p.aegis = Math.min(s.maxAegis, p.aegis + s.maxAegis * s.aegisRate * dt);
}

/** Count down one { dps, t } effect; returns its damage per second while it lasts. */
function run(a, dt) {
  if (!(a.t > 0)) return 0;
  a.t -= dt;
  if (a.t <= 0) { a.dps = 0; a.t = 0; if (a.n !== undefined) a.n = 0; return 0; }
  return a.dps;
}

/** Ignite, Bleed and Poison on the player: resisted like hits of their type, no armour. */
function tickPlayerDots(g, p, dt) {
  const A = p.ail, s = p.sheet;
  if (A.shock.t > 0) { A.shock.t -= dt; if (A.shock.t <= 0) A.shock.amt = 0; }
  const burn = run(A.ignite, dt), bleed = run(A.bleed, dt) * (p.moving ? PLAYER_AILMENT.bleedMoving : 1), poison = run(A.poison, dt);
  if (!(burn + bleed + poison > 0)) return;
  const pen = resPenalty(g.zone), res = k => 1 - playerRes(s, k, pen) / 100;
  DOT.fire = burn * dt * res('fire');
  DOT.phys = bleed * dt * (1 - (s.physReduction || 0) / 100);
  DOT.styx = poison * dt * res('styx');
  const total = (DOT.fire + DOT.phys + DOT.styx) * s.takenMore;
  DOT.fire *= s.takenMore; DOT.phys *= s.takenMore; DOT.styx *= s.takenMore;
  loseLife(g, p, DOT, total); // also holds the Aegis recharge back
}

/** Ailments, Aegis, recoup and charges. Called once per frame from updatePlayer. */
export function updateVitals(g, dt) {
  const p = ensureCombat(g.player), s = p.sheet;
  if (p.dead) return;
  if (p.combatLevel !== g.level) { p.combatLevel = g.level; resetCombat(p); }
  tickAegis(p, s, dt);
  const heal = run(p.recoupPool, dt);
  if (heal > 0) p.life = Math.min(s.maxLife, p.life + heal * dt);
  tickPlayerDots(g, p, dt);
  tickCharges(g, dt);
}

/** Bleed or poison the player from a monster's hit (monster modifiers use this). */
export function afflictPlayer(p, kind, dps) {
  ensureCombat(p);
  const A = PLAYER_AILMENT;
  if (kind === 'bleed') {
    const a = p.ail.bleed;
    if (!(a.t > 0) || dps >= a.dps) { a.dps = dps; a.t = A.bleedDur; }
  } else if (kind === 'poison') {
    const a = p.ail.poison;
    a.n = (a.t > 0 ? a.n : 0) + 1;
    poolAdd(a, dps, A.poisonDur);
  }
}
