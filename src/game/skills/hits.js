// Targeting and damage helpers shared by every executor. Every hit names its caster, so combat
// knows who dealt it (`o.source`) and with which skill (`o.skillId`).
import { rand } from '../../core/util.js';
import { rollHit } from '../../systems/damage.js';
import { hasLOS } from '../world.js';
import { hitEnemy } from '../combat.js';
import { bridgeHit } from './bridge.js';
import { FLAG_SPLASH, curseOnHit, flagOn, minionLeech } from './flags.js';
import { adjustHit, extraTargets } from './supportHits.js';

/** Base critical chance of a skill that does not name its own. */
const DEFAULT_CRIT = 5;
/** Reach of a splash around the struck enemy (melee splash support). */
const SPLASH_R = 75;

/** Per-family damage multiplier from the skill's sheet: totems, mines, traps and minions. */
function formMult(caster) {
  const fam = caster.kind === 'trigger' || caster.kind === 'player' ? null : caster.sheet[caster.kind];
  return fam && Number.isFinite(fam.damage) ? fam.damage : 1;
}

/** Options for rollHit: kind, crit base and, for attacks, the weapon bundle: a hit is the skill's
 *  level-scaled base plus (added + weapon damage) × effectiveness (docs/COMBAT.md → Roll). */
function rollOpts(caster, skill) {
  const w = skill.kind === 'attack' ? caster.weapon : null;
  if (!w) return { kind: skill.kind === 'attack' || skill.kind === 'spell' ? skill.kind : null, baseCrit: skill.baseCrit ?? DEFAULT_CRIT };
  const weapon = { phys: rand(w.min, w.max) };
  for (const t of Object.keys(w.added || {})) weapon[t] = rand(w.added[t].min, w.added[t].max);
  return { kind: 'attack', baseCrit: w.baseCrit ?? skill.baseCrit ?? DEFAULT_CRIT, weapon };
}

/** Roll one hit of a skill from a caster against a target (`e` may be null). */
export function skillHit(g, caster, skill, e, extra = 1) {
  const opts = rollOpts(caster, skill);
  const mult = (caster.mult ?? 1) * formMult(caster) * extra;
  return rollHit(skill.base, skill.eff, caster.sheet, caster.level, Math.random, mult, opts);
}

/** Hit one enemy. (dx, dy) is the knockback direction, `force` its strength. */
export function strike(g, caster, skill, e, dx = 0, dy = 0, force = 0, quiet = false, extra = 1) {
  if (e.dead || e.invuln) return;
  const sheet = caster.sheet, d = Math.hypot(dx, dy) || 1, k = (force * sheet.knockback) / d;
  const hit = adjustHit(g, caster, skill, e, skillHit(g, caster, skill, e, extra)); // support grants: supportHits.js
  const wasDead = e.dead;
  const dealt = hitEnemy(g, e, hit, { sheet, kx: dx * k, ky: dy * k, quiet, source: caster.kind, skillId: skill.id, ail: skill.ail });
  if (caster.kind === 'minion') minionLeech(g, sheet, dealt);
  if (dealt > 0) curseOnHit(g, sheet, e);
  bridgeHit(g, caster, skill, e, hit, wasDead);
}

/** A single-target melee blow: also splashes nearby enemies when the skill has the grant. */
export function strikeOne(g, caster, skill, e, dx, dy, force) {
  strike(g, caster, skill, e, dx, dy, force);
  for (const o of extraTargets(g, e, caster.grants && caster.grants.extraTargets)) strike(g, caster, skill, o, o.x - e.x, o.y - e.y, force, true); // Arms of Briareos
  const splash = (caster.grants && caster.grants.splash) || (flagOn(caster.sheet, 'flagMeleeSplash') ? FLAG_SPLASH : 0);
  if (!splash) return;
  for (const o of g.enemies) {
    if (o === e || o.dead || Math.hypot(o.x - e.x, o.y - e.y) > SPLASH_R + o.r) continue;
    strike(g, caster, skill, o, o.x - e.x, o.y - e.y, force * 0.5, true, splash);
  }
}

/** Hit every enemy within R of a point, pushing them outward. Returns the number hit. */
export function blast(g, caster, skill, x, y, R, force = 240) {
  let n = 0;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y;
    if (Math.hypot(dx, dy) < R + e.r) { strike(g, caster, skill, e, dx, dy, force, true); n++; }
  }
  return n;
}

export function nearestEnemy(g, x, y, range, exclude) {
  let best = null, bd = range * range;
  for (const e of g.enemies) {
    if (e.dead || (exclude && exclude.includes(e))) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

/** Nearest awake enemy the point can see. */
export function nearestAwake(g, x, y, range) {
  let target = null, bd = range * range;
  for (const e of g.enemies) {
    if (e.dead || !e.awake || e.invuln) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bd && hasLOS(g.level, x, y, e.x, e.y)) { bd = d; target = e; }
  }
  return target;
}

/** The aim point clamped to a maximum range from the caster. */
export function aimPoint(caster, aim, range) {
  const dx = aim.x - caster.x, dy = aim.y - caster.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, range / d);
  return { x: caster.x + dx * k, y: caster.y + dy * k };
}

/** Run `fn` after `delay` seconds of game time (the game's timer list). */
export function schedule(g, delay, fn) { g.timers.push({ t: delay, fn }); }

/** Signed angle between a direction and an aim angle, in (-π, π]. */
export function angleOff(dx, dy, ang) {
  const da = Math.atan2(dy, dx) - ang;
  return Math.atan2(Math.sin(da), Math.cos(da));
}
