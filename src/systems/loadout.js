// Pure rules of a character's skill loadout: which socketed supports are in effect, what they
// turn a skill into (its form, tags, triggers and links), what is known, and how much mana the
// reservations hold back. No game state is touched here; game/state.js calls in on recompute.
import {
  AURAS, HERALDS, MAX_RESERVED, MAX_SOCKETS, RESERVATIONS, SKILLS, SKILL_IDS, SLOT_KEYS, SUPPORTS, TRIGGER_EVENTS,
  socketCount, supportFits,
} from '../data/skills/index.js';

const has = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);

/** A socket holds null, a support id, or { id, link } for a trigger support and its target skill. */
export const supportId = entry => (typeof entry === 'string' ? entry : entry && typeof entry === 'object' && typeof entry.id === 'string' ? entry.id : null);
export const supportLink = entry => (entry && typeof entry === 'object' && typeof entry.link === 'string' ? entry.link : null);
export const needsLink = id => has(SUPPORTS, id) && !!(SUPPORTS[id].trigger && SUPPORTS[id].trigger.link);
/** The stored form of a socket: a plain id unless the support carries a link. */
export const socketEntry = (id, link) => (!id ? null : needsLink(id) && link ? { id, link } : id);

/** Supports in effect on a skill, in socket order: [{ id, link, def }]. Later duplicates and a second support of an exclusive group are ignored. */
export function activeEntries(p, skillId) {
  const list = (p.supports && p.supports[skillId]) || [], out = [], groups = [];
  const n = Math.min(list.length, socketCount(p.level)), ids = list.slice(0, n).map(supportId);
  for (let i = 0; i < n; i++) {
    const id = ids[i];
    if (!id || !supportFits(id, skillId, ids) || out.some(e => e.id === id)) continue;
    const def = SUPPORTS[id];
    if (def.group) { if (groups.includes(def.group)) continue; groups.push(def.group); }
    out.push({ id, link: supportLink(list[i]), def });
  }
  return out;
}

/**
 * Why `hostId`'s trigger support may not fire `targetId`, or null when the link is sound.
 * Codes: 'unknown' | 'self' | 'locked' | 'kind' | 'channel' | 'form' | 'chain'.
 */
export function linkError(p, hostId, supId, targetId) {
  if (!has(SKILLS, targetId) || !has(SKILLS, hostId) || !needsLink(supId)) return 'unknown';
  if (targetId === hostId) return 'self';
  if (Array.isArray(p.known) && !p.known.includes(targetId)) return 'locked';
  const target = SKILLS[targetId], spec = SUPPORTS[supId].trigger;
  if (!(spec.linkKinds || ['spell']).includes(target.kind)) return 'kind';
  if (target.channel) return 'channel';
  if (target.form) return 'form';
  for (const e of activeEntries(p, targetId)) {
    if (e.def.form || (e.def.trigger && !e.def.trigger.link)) return 'form'; // already cast some other way
    if (e.def.trigger && e.def.trigger.link && e.link) return 'chain'; // a triggered skill triggers nothing: depth 1, no cycles
  }
  return null;
}

/** Skills a trigger support on `hostId` could fire right now. */
export const linkTargets = (p, hostId, supId) => SKILL_IDS.filter(id => !linkError(p, hostId, supId, id));

function castOf(p, skillId) {
  const def = SKILLS[skillId], entries = activeEntries(p, skillId);
  const cast = { id: skillId, def, entries, tags: def.tags, form: def.form || null, formBy: null, grants: {}, links: [], self: null, by: [], linkMods: [], manual: true };
  for (const e of entries) {
    const s = e.def;
    if (s.form && !cast.form) { cast.form = s.form; cast.formBy = e.id; }
    for (const tag of s.addTags || []) if (!cast.tags.includes(tag)) cast.tags = [...cast.tags, tag];
    for (const k of Object.keys(s.grants || {})) cast.grants[k] = (cast.grants[k] || 0) + s.grants[k];
    if (!s.trigger) continue;
    if (!s.trigger.link) cast.self = { ...s.trigger, support: e.id, host: skillId, target: skillId, key: `${e.id}:${skillId}` };
    else if (e.link && !linkError(p, skillId, e.id, e.link)) {
      cast.links.push({ ...s.trigger, support: e.id, host: skillId, target: e.link, key: `${e.id}:${skillId}>${e.link}` });
    }
  }
  return cast;
}

/**
 * Everything the skill engine needs to know about the loadout:
 *   casts[id]     { id, def, entries, tags, form, grants, links, self, by, linkMods, manual }
 *   triggers[on]  every live trigger listening to that event
 */
export function buildLoadout(p) {
  const casts = {}, triggers = Object.fromEntries(TRIGGER_EVENTS.map(on => [on, []]));
  for (const id of SKILL_IDS) casts[id] = castOf(p, id);
  for (const id of SKILL_IDS) {
    const cast = casts[id];
    if (cast.self) triggers[cast.self.on].push(cast.self);
    for (const link of cast.links) {
      triggers[link.on].push(link);
      const target = casts[link.target];
      target.by.push(id);
      if (SUPPORTS[link.support].linkMods) target.linkMods.push(SUPPORTS[link.support].linkMods);
    }
  }
  for (const id of SKILL_IDS) {
    const cast = casts[id];
    cast.manual = !cast.self && cast.by.length === 0;
    if (!cast.manual && !cast.tags.includes('trigger')) cast.tags = [...cast.tags, 'trigger'];
  }
  return { casts, triggers };
}

/** Modifier sources a skill's own sheet adds on top of the character's. */
export const castSources = cast => [...cast.entries.map(e => e.def.mods), ...cast.linkMods];

// ---------- knowing skills and supports ----------
export const starterSkills = cls => SLOT_KEYS.map(k => cls && cls.slots[k]).filter(id => has(SKILLS, id));
const unlockable = (table, list, level, id) => has(table, id) && !list.includes(id) && level >= (table[id].reqLevel || 1);
export const canLearnSkill = (p, id) => unlockable(SKILLS, p.known, p.level, id);
export const canLearnSupport = (p, id) => unlockable(SUPPORTS, p.knownSupports, p.level, id);

// ---------- reservations ----------
/** Ids of every reservation that is switched on (heralds first, then auras). */
export function activeReservations(p) {
  const heralds = Object.keys(HERALDS).filter(id => p.heralds && p.heralds[id]);
  return [...heralds, ...(p.reserved || []).filter(id => has(AURAS, id))];
}

const efficiency = sheet => {
  const v = sheet && (sheet.reservationEfficiency ?? sheet.reserveEff);
  return Number.isFinite(v) && v > 0 ? v : 1;
};

/** Share of maximum mana the given reservations ask for, before the cap. */
export function reservationCost(ids, sheet) {
  let pct = 0;
  for (const id of ids) if (has(RESERVATIONS, id)) pct += RESERVATIONS[id].reserve;
  const mult = sheet && Number.isFinite(sheet.reserveMult) ? sheet.reserveMult : 1;
  return (pct / 100) * mult / efficiency(sheet);
}

/** Share of maximum mana held back right now (never the last 5%). */
export const reservedFraction = (p, sheet = p.sheet) => Math.min(MAX_RESERVED, reservationCost(activeReservations(p), sheet));

/** True when switching a reservation on would still leave it payable. */
export function canReserve(p, id, sheet = p.sheet) {
  if (!has(RESERVATIONS, id)) return false;
  const def = RESERVATIONS[id];
  if (def.reqLevel && p.level < def.reqLevel) return false;
  const next = [...activeReservations(p).filter(x => x !== id), id];
  return reservationCost(next, sheet) <= 1 + 1e-9;
}

// ---------- sanitising saved loadouts ----------
/** Known skills from a save: real ids the character is entitled to, starters always included. */
export function sanitizeKnown(raw, level, starters, legacy = []) {
  const want = Array.isArray(raw) ? raw.filter(id => has(SKILLS, id) && level >= (SKILLS[id].reqLevel || 1)) : legacy.filter(id => has(SKILLS, id));
  return SKILL_IDS.filter(id => starters.includes(id) || want.includes(id));
}

export function sanitizeKnownSupports(raw, level, legacy = []) {
  const want = Array.isArray(raw) ? raw.filter(id => has(SUPPORTS, id) && level >= (SUPPORTS[id].reqLevel || 1)) : legacy.filter(id => has(SUPPORTS, id));
  return Object.keys(SUPPORTS).filter(id => want.includes(id));
}

function cleanEntry(entry, skillId, taken, allowed, sockets) {
  const id = supportId(entry);
  if (!has(SUPPORTS, id) || taken.includes(id) || !supportFits(id, skillId, sockets) || (allowed && !allowed.includes(id))) return null;
  const link = supportLink(entry);
  return socketEntry(id, has(SKILLS, link) ? link : null);
}

/** Sockets from a save. `p` must already carry level, known and knownSupports. Unsound links are cut. */
export function sanitizeSupports(raw, p, allowed = p.knownSupports) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const id of SKILL_IDS) {
    const list = Object.hasOwn(src, id) && Array.isArray(src[id]) ? src[id].slice(0, MAX_SOCKETS) : [];
    const taken = [], sockets = list.map(supportId);
    out[id] = list.map(entry => {
      const clean = cleanEntry(entry, id, taken, allowed, sockets);
      if (clean) taken.push(supportId(clean));
      return clean;
    });
  }
  return cutBadLinks({ ...p, supports: out });
}

/** One pass over every socket, cutting the links `bad(code)` rejects; each cut is seen by later checks. */
function cutPass(p, bad) {
  const out = {};
  let view = p;
  for (const id of SKILL_IDS) {
    out[id] = (view.supports[id] || []).map(entry => {
      const link = supportLink(entry), code = link && linkError(view, id, supportId(entry), link);
      return code && bad(code) ? supportId(entry) : entry;
    });
    view = { ...view, supports: { ...view.supports, [id]: out[id] } };
  }
  return out;
}

/**
 * Drop the link (not the support) of every socket whose link breaks a rule. Returns new sockets.
 * Links that are wrong on their own go first, so a broken link never blocks a sound one; then
 * chains (a target that is itself a host) are resolved in skill order, which also breaks cycles.
 */
export function cutBadLinks(p) {
  const first = cutPass(p, code => code !== 'chain');
  return cutPass({ ...p, supports: first }, () => true);
}

/** Reserved auras from a save: real, unlocked, de-duplicated, and affordable together with the heralds. */
export function sanitizeReserved(raw, p, sheet = p.sheet) {
  const out = [];
  for (const id of Array.isArray(raw) ? raw : []) {
    if (!has(AURAS, id) || out.includes(id) || p.level < (AURAS[id].reqLevel || 1)) continue;
    if (canReserve({ ...p, reserved: out }, id, sheet)) out.push(id);
  }
  return out;
}
