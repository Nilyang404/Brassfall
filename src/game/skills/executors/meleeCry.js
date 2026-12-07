// Warcries, the guard hide and the Offering: melee skills that change the fight around a blow.
//   warcry { radius, taunt, buff, duration, perEnemy, perMax, debuff, empower, cry }
//          taunts enemies within `radius` for `taunt` s; the buff lasts `duration` + `perEnemy` s per
//          enemy taunted (at most `perMax` more); `debuff: { taken, perEnemy, max, dur }` makes them
//          take more damage; `empower: { count, more, stun, dur }` makes your next `count` attacks
//          deal `more`% more damage and stun for `stun` s
//   hide   { prevent, pool, poolPerLevel, duration, cleanse } — `prevent`% of hit damage is
//          prevented until `pool` (+ per level) damage has been prevented; removes Bleeding;
//          guard skills share one cooldown
// Offering (Sacrificial Cut, meleeExtra.js `cut`): every kill restores `life`% of maximum Life and
// the next skill used within `dur` s deals `more`% more damage.
import { SKILLS } from '../../../data/skills/index.js';
import { radiusOf } from '../../../systems/stats.js';
import { applyDebuff } from '../../combat.js';
import { on } from '../../events.js';
import { recompute } from '../../state.js';
import { hideFx, paeanFx, stentorFx } from './meleeFx.js';
import { stun, taunt } from './meleeKit.js';

const SELF = { player: true, trigger: true };
const OFFERING = 'offering';
const hasTag = (id, tag) => !!(id && SKILLS[id] && SKILLS[id].tags.includes(tag));
const hasBuff = (p, id) => p.buffs.some(b => b.id === id);

/** Put a timed modifier bundle on the player (replacing one with the same id). */
function setBuff(p, id, t, mods) {
  p.buffs = [...p.buffs.filter(b => b.id !== id), { id, t, mods }];
  recompute(p);
}

function dropBuff(p, id) {
  if (!hasBuff(p, id)) return;
  p.buffs = p.buffs.filter(b => b.id !== id);
  recompute(p);
}

/** Spend one empowered attack; the bundle ends with the last one. */
function spendEmpower(p) {
  const em = p.empower;
  if (!em) return;
  const left = em.left - 1;
  p.empower = left > 0 ? { ...em, left } : null;
  if (left <= 0) dropBuff(p, em.id);
}

function onCast(g, ev) {
  const p = g.player;
  if (p.offering && g.time > p.offering.at) { p.offering = null; dropBuff(p, OFFERING); }
  if (p.empower && !hasBuff(p, p.empower.id)) p.empower = null;
  if (p.empower && g.time > p.empower.at && hasTag(ev.skillId, 'attack') && !SKILLS[ev.skillId].channel) spendEmpower(p);
}

function onHit(g, ev) {
  const p = g.player, em = p.empower;
  if (!em || !(em.left > 0) || (ev.source !== 'player' && ev.source !== 'trigger') || !hasTag(ev.skillId, 'attack')) return;
  if (!hasBuff(p, em.id)) { p.empower = null; return; }
  stun(g, ev.target, em.stun);
  if (SKILLS[ev.skillId].channel && em.tick !== g.time) { p.empower = { ...em, tick: g.time }; spendEmpower(p); }
}

function onHurt(g, ev) {
  const p = g.player, h = p.hide;
  if (!h || !(ev.amount > 0)) return;
  if (!hasBuff(p, h.id)) { p.hide = null; return; }
  const prevented = ev.amount * h.prevent / Math.max(1, 100 - h.prevent);
  const pool = h.pool - prevented;
  p.hide = pool > 0 ? { ...h, pool } : null;
  if (pool <= 0) dropBuff(p, h.id);
}

/** The listeners these skills need, registered once per game. */
export function ensureMeleeHooks(g) {
  if (g.meleeHooks) return;
  g.meleeHooks = true;
  on(g, 'cast', onCast);
  on(g, 'hit', onHit);
  on(g, 'hurt', onHurt);
}

/** Sacrificial Cut's Offering: Life back per kill and more damage for the next skill. */
export function grantOffering(g, caster, skill, kills) {
  if (!SELF[caster.kind] || !(kills > 0)) return;
  const p = g.player, o = skill.offering || {}, max = p.sheet.maxLife;
  ensureMeleeHooks(g);
  p.life = Math.min(max, p.life + max * ((o.life ?? 2) / 100) * kills);
  p.offering = { at: g.time };
  setBuff(p, OFFERING, o.dur ?? 3, { moreDamage: o.more ?? 20 });
}

function cryDebuff(g, skill, near, sheet) {
  const d = skill.debuff;
  if (!d) return;
  const taken = Math.min(d.max ?? Infinity, (d.taken || 0) + (d.perEnemy || 0) * near.length);
  for (const e of near) applyDebuff(e, { id: `warcry:${skill.id}`, dur: (d.dur || 4) * sheet.duration, taken });
}

function cryEmpower(g, skill, sheet) {
  const em = skill.empower;
  if (!em) return;
  const p = g.player, id = `${skill.id}:empower`;
  p.empower = { id, left: em.count || 3, stun: em.stun || 0.3, at: g.time };
  setBuff(p, id, (em.dur || 8) * sheet.duration, { mods: { moreDamage: em.more || 30 }, tag: 'attack' });
}

export const MELEE_CRY = {
  warcry(g, caster, skill, aim) {
    if (caster.repeat > 0 || !SELF[caster.kind]) return; // a repeat or a totem does not stack it
    const p = g.player, sheet = caster.sheet, R = (skill.radius || 350) * radiusOf(sheet.area || 1);
    ensureMeleeHooks(g);
    const near = g.enemies.filter(e => !e.dead && Math.hypot(e.x - caster.x, e.y - caster.y) < R + e.r);
    let taunted = 0;
    for (const e of near) if (taunt(g, e, caster.x, caster.y, skill.taunt || 2, p)) taunted++;
    if (skill.buff) {
      const extra = Math.min(skill.perMax ?? 0, (skill.perEnemy || 0) * taunted);
      setBuff(p, skill.id, (skill.duration || 6) * sheet.duration + extra, skill.buff);
    }
    cryDebuff(g, skill, near, sheet);
    cryEmpower(g, skill, sheet);
    if (skill.cry === 'stentor') stentorFx(g, caster.x, caster.y, aim.ang, R);
    else paeanFx(g, caster.x, caster.y);
  },

  hide(g, caster, skill) {
    if (caster.repeat > 0 || !SELF[caster.kind]) return;
    const p = g.player, sheet = caster.sheet, prevent = Math.min(90, skill.prevent || 70);
    const t = (skill.duration || 1.5) * sheet.duration;
    ensureMeleeHooks(g);
    p.hide = { id: skill.id, prevent, pool: (skill.pool || 60) + (skill.poolPerLevel || 0) * Math.max(0, caster.level - 1) };
    setBuff(p, skill.id, t, { moreTaken: -prevent });
    if ((skill.cleanse || []).includes('bleed') && p.ail && p.ail.bleed) p.ail = { ...p.ail, bleed: { dps: 0, t: 0 } };
    shareGuardCooldown(p, skill, sheet);
    hideFx(g, t);
  },
};

/** Guard skills share a cooldown: using one puts the others on cooldown too. */
function shareGuardCooldown(p, skill, sheet) {
  if (!skill.cd) return;
  const cd = skill.cd / (sheet.cdr || 1), cds = { ...p.cds };
  for (const id of p.known || []) if (id !== skill.id && SKILLS[id] && SKILLS[id].kind === 'guard') cds[id] = Math.max(cds[id] || 0, cd);
  p.cds = cds;
}
