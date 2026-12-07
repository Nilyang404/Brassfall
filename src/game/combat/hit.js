// Hits landing on monsters: target multipliers, mitigation, ailments, leech, culling and the
// 'hit' / 'crit' events. Kills are handed to combat/kill.js.
import { sfx } from '../../core/audio.js';
import { floatText, hitSpark, hitstop } from '../../fx/effects.js';
import { DAMAGE_TYPES, LEECH_CAP } from '../../systems/combatConst.js';
import { mitigateHit } from '../../systems/damage.js';
import { hitTaken, inflictAilments, witherBonus } from './ailments.js';
import { gainCharge } from './charges.js';
import { modTaken, onMonsterHit } from './monsterMods.js';
import { HIT_COLOR, emitEvent, ensureCombat, fmt, listening, roll } from './shared.js';
import { killEnemy } from './kill.js';

export const SOURCES = ['player', 'totem', 'mine', 'trap', 'minion', 'trigger', 'herald'];
/** Sources whose hits heal the player through leech and "on hit" recovery. */
const SELF = { player: true, trigger: true };
const LOW_LIFE = 0.35;

/** The damage type that makes up most of a hit. */
export function mainType(hit) {
  let best = 'phys';
  for (const t of Object.keys(HIT_COLOR)) if (hit[t] > hit[best]) best = t;
  return best;
}

/** Every "more damage against …" multiplier of a sheet that holds for this target right now. */
export function vsMult(sheet, e) {
  const v = sheet && sheet.vs;
  if (!v) return 1;
  let m = 1;
  const f = e.life / e.maxLife;
  if (e.burn) m *= v.burning;
  if (e.shock > 0) m *= v.shocked;
  if (e.chill > 0) m *= v.chilled || 1;
  if (e.bleed) m *= v.bleeding || 1;
  if (e.poison) m *= v.poisoned || 1;
  if (e.wither) m *= v.withered || 1;
  if (e.rarity === 'rare' || e.rarity === 'boss') m *= v.elite;
  if (f >= 0.999) m *= v.fullLife; else if (f < LOW_LIFE) m *= v.lowLife;
  return m;
}

/** Leech and "on hit" recovery for the player's own hits. */
function recover(p, sheet, dmg) {
  if (p.dead) return;
  const s = p.sheet;
  const life = Math.min(dmg * sheet.leech / 100, s.maxLife * LEECH_CAP) + sheet.lifeOnHit;
  const mana = Math.min(dmg * (sheet.manaLeech || 0) / 100, s.maxMana * LEECH_CAP) + sheet.manaOnHit;
  if (life > 0) p.life = Math.min(s.maxLife, p.life + life);
  if (life > 0 && s.flags && s.flags.flagLeechToAegis) p.aegis = Math.min(s.maxAegis, (p.aegis || 0) + life);
  if (mana > 0) p.mana = Math.min(p.manaCap, p.mana + mana);
}

function knock(e, o) {
  if (o.kx === undefined || e.def.ai === 'boss') return;
  const mass = e.r / 13;
  e.kx += o.kx / mass; e.ky += (o.ky || 0) / mass;
}

function show(g, e, hit, dmg, o) {
  if (!o.quiet) {
    hitSpark(g, e.x, e.y, g.player.skin, hit.crit);
    sfx(hit.crit ? 'crit' : 'hit');
    if (hit.crit) hitstop(g, 0.03);
  }
  floatText(g, e.x, e.y - e.r, fmt(dmg) + (hit.crit ? '!' : ''), hit.crit ? '#ffe169' : HIT_COLOR[mainType(hit)], hit.crit ? 22 : 14);
}

function tell(g, type, source, e, o, hit) {
  if (listening(g, type)) emitEvent(g, type, { source, target: e, skillId: o.skillId || null, hit });
}

/** Charges and "recently" timestamps the player earns from a hit. */
function playerOnHit(g, sheet, hit) {
  const p = ensureCombat(g.player);
  if (!hit.crit) return;
  p.lastCrit = g.time;
  if (sheet && sheet.charges && roll(sheet.charges.insightOnCrit)) gainCharge(g, 'insight');
}

/**
 * Apply a rolled hit (see systems/damage.js rollHit) to a monster. Returns the damage dealt.
 * o: { sheet, source = 'player', skillId, kx, ky, quiet, ail: { ignite, shock, freeze, bleed, poison } }
 * `sheet` enables ailments, penetration, `vs` multipliers, leech and culling. Callers must not
 * apply `sheet.vs` themselves.
 */
export function hitEnemy(g, e, hit, o = {}) {
  if (e.dead || e.invuln || !(hit.total > 0)) return 0;
  const p = g.player, sheet = o.sheet || null, source = o.source || 'player';
  const k = hitTaken(e) * vsMult(sheet, e) * modTaken(g, e);
  const dealt = mitigateHit(hit, e, sheet);
  let dmg = 0;
  for (const t of DAMAGE_TYPES) { dealt[t] *= t === 'styx' ? k * (1 + witherBonus(e)) : k; dmg += dealt[t]; }
  dealt.total = dmg;
  e.life -= dmg;
  e.flash = 0.1;
  e.awake = true;
  e.lastSource = source; e.lastSkill = o.skillId || null;
  inflictAilments(e, hit, dealt, sheet, o.ail);
  if (sheet && SELF[source]) recover(p, sheet, dmg);
  knock(e, o);
  show(g, e, hit, dmg, o);
  onMonsterHit(g, e);
  if (source !== 'herald') playerOnHit(g, sheet, hit);
  tell(g, 'hit', source, e, o, hit);
  if (hit.crit) tell(g, 'crit', source, e, o, hit);
  const culled = sheet && e.def.ai !== 'boss' && e.life > 0 && (e.life / e.maxLife) * 100 < sheet.cull;
  if (e.life <= 0 || culled) killEnemy(g, e);
  return dmg;
}
