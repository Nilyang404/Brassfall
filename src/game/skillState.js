// The skill half of player state: what is known, socketed and reserved, the per-skill sheets,
// and strict loading of those fields from untrusted saves. Rules live in systems/loadout.js.
import { computeSheet } from '../systems/stats.js';
import { HERALDS, SKILLS, SKILL_IDS, SLOT_KEYS } from '../data/skills/index.js';
import {
  buildLoadout, castSources, sanitizeKnown, sanitizeKnownSupports, sanitizeReserved, sanitizeSupports, starterSkills, supportId,
} from '../systems/loadout.js';
import { manaCapOf } from './skills/reservations.js';

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);

/** Skill fields of a fresh character of a class. */
export function newSkillState(cls) {
  return {
    slots: Object.fromEntries(SLOT_KEYS.map(k => [k, cls.slots[k] ?? null])),
    supports: Object.fromEntries(SKILL_IDS.map(id => [id, []])),
    heralds: Object.fromEntries(Object.keys(HERALDS).map(h => [h, cls.heralds.includes(h)])),
    known: starterSkills(cls), knownSupports: [], reserved: [], seals: {},
    loadout: null, allySheets: {},
  };
}

/**
 * Rebuild the loadout, every skill sheet (character sources + the skill's supports and links),
 * the aura-free sheets totems and minions use outside an aura, and the mana cap.
 * `sources` are the character's sources; `allySources` the same without auras.
 */
export function recomputeSkills(p, sources, allySources, ctx) {
  p.loadout = buildLoadout(p);
  const sheets = {}, ally = {};
  for (const id of SKILL_IDS) {
    const cast = p.loadout.casts[id], own = castSources(cast), sctx = { ...ctx, tags: cast.tags };
    sheets[id] = computeSheet([...sources, ...own], p.level, sctx);
    if (cast.form === 'totem' || SKILLS[id].kind === 'minion') ally[id] = computeSheet([...allySources, ...own], p.level, sctx);
  }
  p.skillSheets = sheets;
  p.allySheets = ally;
  p.manaCap = manaCapOf(p, p.sheet);
}

/** Plain-data snapshot of the skill fields worth persisting. */
export const serializeSkills = p => ({
  slots: p.slots, supports: p.supports, heralds: p.heralds, known: p.known, knownSupports: p.knownSupports, reserved: p.reserved,
});

/** Every support id any socket of a raw save names (legacy saves without knownSupports). */
const socketedIds = raw => (isObj(raw) ? Object.values(raw).flatMap(list => (Array.isArray(list) ? list.map(supportId) : [])) : []);

/**
 * Load the skill fields of a save into `p` (level and class already set). Missing fields fall back:
 * known → the class starters plus whatever is slotted; knownSupports → whatever is socketed.
 * Reserved auras are checked by `fixReserved` once the sheet exists.
 */
export function loadSkills(p, d, starters) {
  const slotted = isObj(d.slots) ? SLOT_KEYS.map(k => d.slots[k]).filter(id => has(SKILLS, id)) : [];
  p.known = sanitizeKnown(d.known, p.level, starters, d.known === undefined ? slotted : []);
  p.knownSupports = sanitizeKnownSupports(d.knownSupports, p.level, d.knownSupports === undefined ? socketedIds(d.supports) : []);
  if (isObj(d.slots)) {
    const used = new Set();
    for (const k of SLOT_KEYS) {
      const id = d.slots[k];
      p.slots[k] = has(SKILLS, id) && p.known.includes(id) && !used.has(id) ? id : null;
      if (p.slots[k]) used.add(id);
    }
  }
  p.supports = sanitizeSupports(d.supports, p);
  if (isObj(d.heralds)) for (const h of Object.keys(HERALDS)) p.heralds[h] = !!d.heralds[h] && p.level >= (HERALDS[h].reqLevel || 1);
}

/** Keep only the saved auras that are real, unlocked and still affordable. */
export function fixReserved(p, raw) {
  p.reserved = sanitizeReserved(raw, p, p.sheet);
}
