// Unique and keystone rule flags the skill engine honours (sheet.flags, collected by
// data/items/flags.js). Combat honours the others (docs/COMBAT.md → Unique rule flags).
//   flagAegisCost         skills cost Aegis instead of Mana while you have Aegis
//   flagCurseOnHit        hits curse enemies with your first curse skill
//   flagMinionsLeech      life leeched by minions is also leeched by you
//   flagMinionsExplode    minions burst for 15% of their life as fire when they die
//   flagTotemsCastLinked  totems also cast the first spell linked to their skill
//   flagTotemsTaunt       totems taunt nearby enemies (sets e.taunt; monster AI decides)
//   flagMinesChain        Detonate sets every armed mine off at once
//   flagTrapsCluster      traps are thrown in a cluster of three
//   flagProjectilesReturn shafts turn back to their thrower once spent
//   flagArrowsFork        bow projectiles fork
//   flagMeleeSplash       single-target melee blows splash
import { SKILLS, SLOT_KEYS } from '../../data/skills/index.js';
import { hitEnemy } from '../combat.js';
import { applyCurse } from './curses.js';

const LEECH_CAP = 0.1;           // share of max life one hit may leech (matches combat)
const BURST_SHARE = 0.15, BURST_R = 110;
export const TAUNT_R = 260, TAUNT_TIME = 1.5;
/** Splash share and fork count granted by the flags (the supports' own values). */
export const FLAG_SPLASH = 0.6, FLAG_FORK = 1;
const CURSE_REFRESH = 0.5;       // re-curse only once less than half the duration is left

export const flagOn = (sheet, k) => !!(sheet && sheet.flags && sheet.flags[k]);
export const playerFlag = (g, k) => flagOn(g.player.sheet, k);

/** Pay a cost from Aegis (flagAegisCost) when there is enough of it. True when paid. */
export function payWithAegis(g, cost) {
  const p = g.player;
  if (!playerFlag(g, 'flagAegisCost') || !(p.aegis >= cost) || cost <= 0) return false;
  p.aegis -= cost;
  return true;
}

/** The player's first curse skill: slotted ones first, then the rest of what is known. */
function firstCurse(p) {
  const order = [...SLOT_KEYS.map(k => p.slots[k]), ...(p.known || [])];
  return order.find(id => id && SKILLS[id] && SKILLS[id].type === 'curse' && p.skillSheets[id]) || null;
}

/** flagCurseOnHit: lay the first curse skill on an enemy that does not carry it (fresh enough). */
export function curseOnHit(g, sheet, e) {
  if (!flagOn(sheet, 'flagCurseOnHit') || e.dead) return;
  const p = g.player, id = firstCurse(p);
  if (!id) return;
  const skill = SKILLS[id], cs = p.skillSheets[id], dur = (skill.duration || 8) * cs.duration;
  const have = (e.debuffs || []).find(d => d.id === `curse:${id}`);
  if (have && have.t > dur * CURSE_REFRESH) return;
  applyCurse(g, e, skill, cs, dur);
}

/** flagMinionsLeech: the player leeches from a minion's hit as if it were their own. */
export function minionLeech(g, sheet, dmg) {
  const p = g.player;
  if (!flagOn(sheet, 'flagMinionsLeech') || p.dead || !(dmg > 0) || !(sheet.leech > 0)) return;
  p.life = Math.min(p.sheet.maxLife, p.life + Math.min((dmg * sheet.leech) / 100, p.sheet.maxLife * LEECH_CAP));
}

/** flagMinionsExplode: a dying minion bursts for a share of its life as fire. */
export function minionBurst(g, s, sheet) {
  if (!playerFlag(g, 'flagMinionsExplode')) return;
  const fire = (s.maxLife || 0) * BURST_SHARE;
  if (!(fire > 0)) return;
  for (const e of g.enemies) {
    if (e.dead || Math.hypot(e.x - s.x, e.y - s.y) > BURST_R + e.r) continue;
    const hit = { phys: 0, fire, cold: 0, lightning: 0, styx: 0, total: fire, crit: false, critMult: 1, kind: null };
    hitEnemy(g, e, hit, { sheet, source: 'minion', skillId: s.skill, quiet: true });
  }
}

/** flagTotemsTaunt: enemies near a totem are told to go for it (monster AI reads `e.taunt`). */
export function totemTaunt(g, s) {
  if (!playerFlag(g, 'flagTotemsTaunt')) return;
  for (const e of g.enemies) {
    if (e.dead || e.def.ai === 'boss' || Math.hypot(e.x - s.x, e.y - s.y) > TAUNT_R) continue;
    e.taunt = { x: s.x, y: s.y, until: g.time + TAUNT_TIME, by: s };
  }
}

/** flagTotemsCastLinked: the first spell a totem's skill links to. */
export function totemLinkedSpell(g, skillId) {
  if (!playerFlag(g, 'flagTotemsCastLinked')) return null;
  const cast = g.player.loadout && g.player.loadout.casts[skillId];
  const link = cast && cast.links.find(l => SKILLS[l.target] && SKILLS[l.target].kind === 'spell');
  return link ? link.target : null;
}
