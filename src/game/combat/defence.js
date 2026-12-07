// The player's defences against a hit: dodge, entropy evasion (attacks only), block, armour,
// resistances with the act penalty, Shock, Aegis, then Life. Emits 'hurt', 'block', 'evade'.
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { HOSTILE } from '../../data/skins.js';
import { AILMENT, DAMAGE_TYPES, PLAYER_AILMENT, RECOUP_TIME } from '../../systems/combatConst.js';
import { ailmentMagnitude, entropyEvade, evadeChance, mitigate, monsterAccuracy, resPenalty } from '../../systems/damage.js';
import { addRunDeath } from '../../systems/ladder.js';
import { explode, floatText, hitstop, shake } from '../../fx/effects.js';
import { burst } from '../../fx/particles.js';
import { noteHurt } from '../conditions.js';
import { gainCharge } from './charges.js';
import { onPlayerHurt } from './monsterMods.js';
import { emitEvent, ensureCombat, fmt, listening, poolAdd, resetCombat, roll } from './shared.js';

export const HIT_KINDS = ['attack', 'spell', 'dot'];
const PART = { phys: 0, fire: 0, lightning: 0, cold: 0, styx: 0 };
const AVOID_IFRAMES = 0.1, HIT_IFRAMES = 0.12;

/** Split `amount` by a type name or a mix { phys: share, fire: share, … } into the scratch PART. */
function split(amount, type) {
  for (const k of DAMAGE_TYPES) PART[k] = 0;
  if (typeof type === 'string') { PART[DAMAGE_TYPES.includes(type) ? type : 'phys'] = amount; return PART; }
  let sum = 0;
  for (const k of DAMAGE_TYPES) sum += type && type[k] > 0 ? type[k] : 0;
  if (!(sum > 0)) { PART.phys = amount; return PART; }
  for (const k of DAMAGE_TYPES) PART[k] = type[k] > 0 ? amount * type[k] / sum : 0;
  return PART;
}

/** Roll evasion, dodge and block. Returns 'evade' | 'dodge' | 'block' | null. */
function avoid(g, p, kind, attacker) {
  const s = p.sheet;
  if (roll(s.dodge)) return 'dodge';
  const evadable = kind === 'attack' || (kind === 'spell' && s.flags && s.flags.flagEvadeSpells);
  if (evadable && s.evasion > 0) {
    const acc = monsterAccuracy(attacker && attacker.level ? attacker.level : g.depth || 1);
    if (entropyEvade(p, evadeChance(s.evasion, acc))) return 'evade';
  }
  return roll(s.block) ? 'block' : null;
}

const AVOID_TEXT = { dodge: ['Dodge', '#b8f4ff'], evade: ['Evade', '#b8f4ff'], block: ['Block', '#ffe3a0'] };

function avoided(g, p, how, amount, type, attacker) {
  const [label, color] = AVOID_TEXT[how];
  floatText(g, p.x, p.y - 24, t(label), color, 15);
  p.iframes = AVOID_IFRAMES;
  if (how === 'block') {
    p.lastBlock = g.time;
    sfx('thump', { vol: 0.5 });
    if (p.sheet.lifeOnBlock > 0) p.life = Math.min(p.sheet.maxLife, p.life + p.sheet.lifeOnBlock);
    if (p.sheet.flags && p.sheet.flags.flagBlockRechargesAegis) p.aegisT = Math.max(p.aegisT, p.sheet.aegisDelay);
    if (p.sheet.charges && roll(p.sheet.charges.resolveOnBlock)) gainCharge(g, 'resolve');
    if (listening(g, 'block')) emitEvent(g, 'block', { amount, type, attacker });
    return;
  }
  p.lastEvade = g.time;
  if (listening(g, 'evade')) emitEvent(g, 'evade', { attacker, how });
}

/** Mitigate every part in place; returns the total. DoT ignores armour. */
function mitigateParts(p, parts, kind, penalty) {
  const s = p.sheet, shock = p.ail.shock.t > 0 ? 1 + p.ail.shock.amt : 1;
  let total = 0;
  for (const k of DAMAGE_TYPES) {
    if (!(parts[k] > 0)) continue;
    const d = kind === 'dot' && k === 'phys' ? parts[k] * (1 - (s.physReduction || 0) / 100) : mitigate(parts[k], k, s, penalty);
    parts[k] = d * s.takenMore * shock;
    total += parts[k];
  }
  return total;
}

/** Aegis soaks everything except Styx (unless the sheet says otherwise). Returns what reaches Life. */
function soak(p, parts, total) {
  p.aegisT = 0;
  if (!(p.aegis > 0)) return total;
  const s = p.sheet, through = s.aegisStopsStyx ? 0 : parts.styx;
  const soaked = Math.min(p.aegis, total - through);
  p.aegis -= soaked;
  return total - soaked;
}

/** Ailments a monster's hit inflicts on the player, from the elements it dealt. */
function inflictOnPlayer(g, p, parts) {
  const A = PLAYER_AILMENT, s = p.sheet, max = s.maxLife;
  if (roll(s.ailmentAvoid)) return;
  if (parts.cold > 0) p.chillT = Math.max(p.chillT || 0, A.chillDur);
  if (parts.fire > 0 && Math.random() < A.igniteChance) {
    const a = p.ail.ignite, dps = parts.fire * A.igniteRate;
    if (!(a.t > 0) || dps >= a.dps) { a.dps = dps; a.t = A.igniteDur; }
  }
  if (parts.lightning > 0 && Math.random() < A.shockChance) {
    p.ail.shock.amt = Math.max(p.ail.shock.t > 0 ? p.ail.shock.amt : 0, ailmentMagnitude(AILMENT.shock, parts.lightning, max));
    p.ail.shock.t = A.shockDur;
  }
}

function hurtFx(g, p, dmg) {
  const severity = Math.min(1, 0.15 + (dmg / p.sheet.maxLife) * 4);
  g.hurtFlash = Math.max(g.hurtFlash || 0, severity);
  shake(g, 0.1 + severity * 0.3);
  sfx('hurt');
  floatText(g, p.x, p.y - 24, `-${fmt(dmg)}`, '#ff5a5a', 16);
  burst(g.ps, p.x, p.y, { n: 8, kind: 'spark', colors: ['#ff5a5a', '#ffb0a0'], speed: [100, 320], life: [0.2, 0.4], size: [3, 5], drag: 4 });
}

export function killPlayer(g) {
  const p = g.player;
  p.life = 0;
  p.dead = true;
  g.state = 'dead';
  g.deaths = (g.deaths || 0) + 1;
  p.run = addRunDeath(p.run);
  resetCombat(p);
  explode(g, p.x, p.y, 120, HOSTILE, 1.5);
  hitstop(g, 0.3);
  sfx('death');
}

/** Take `dmg` (already mitigated) from Aegis and Life. Shared by hits and damage over time. */
export function loseLife(g, p, parts, total) {
  const toLife = soak(p, parts, total);
  p.life -= toLife;
  if (p.sheet.recoup > 0 && toLife > 0) poolAdd(p.recoupPool, toLife * p.sheet.recoup / 100 / RECOUP_TIME, RECOUP_TIME);
  if (p.life <= 0) killPlayer(g);
  return toLife;
}

/**
 * The player is hit. `type` is a damage type or a mix { phys: share, fire: share, … };
 * `kind` is 'attack' (can be evaded), 'spell' (cannot) or 'dot' (no avoidance, no armour, no
 * hit reactions); `attacker` is the monster, if any. Returns the damage taken by Aegis and Life.
 */
export function hurtPlayer(g, amount, type = 'phys', kind = 'attack', attacker = null) {
  const p = g.player;
  if (p.dead || !(amount > 0) || (kind !== 'dot' && p.iframes > 0)) return 0;
  ensureCombat(p);
  if (kind !== 'dot') {
    const how = avoid(g, p, kind, attacker);
    if (how) { avoided(g, p, how, amount, type, attacker); return 0; }
  }
  const parts = split(amount, type);
  const total = mitigateParts(p, parts, kind, resPenalty(g.zone));
  if (kind !== 'dot') {
    noteHurt(g);
    p.iframes = HIT_IFRAMES;
    inflictOnPlayer(g, p, parts);
    hurtFx(g, p, total);
    if (p.sheet.charges && roll(p.sheet.charges.resolveOnHurt)) gainCharge(g, 'resolve');
    if (attacker) onPlayerHurt(g, attacker, total);
  }
  if (listening(g, 'hurt')) emitEvent(g, 'hurt', { amount: total, type, kind, attacker });
  loseLife(g, p, parts, total);
  return total;
}
