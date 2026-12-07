// Every skill is data: a `type` picks the executor in game/skills/executors and the rest are its
// parameters. Tags decide which supports fit and which scoped modifiers apply.
// The schema and the authoring rules are in docs/SKILLS.md.
import { table } from './schema.js';
import { MELEE } from './active/melee.js';
import { RANGED } from './active/ranged.js';
import { SPELLS } from './active/spells.js';
import { MINIONS, PLACED } from './active/minions.js';
import { UTILITY } from './active/utility.js';
import { SUPPORTS } from './supports/index.js';

export const SKILLS = table({ ...MELEE, ...RANGED, ...SPELLS, ...MINIONS, ...PLACED, ...UTILITY });
export const SKILL_IDS = Object.keys(SKILLS);

export { SUPPORTS, SUPPORT_IDS, supportCostMult } from './supports/index.js';
export { AURAS, AURA_IDS, HERALDS, HERALD_RESERVE, MAX_RESERVED, RESERVATIONS } from './reservations.js';
export {
  DEFAULT_CRIT, DETONATE_KEY, DETONATE_LABEL, FORMS, MAX_SOCKETS, SKILL_KINDS, SLOT_KEYS, SLOT_LABEL, SOCKET_LEVELS,
  TRIGGER_EVENTS, socketCount,
} from './schema.js';

/**
 * True when a support may be socketed into a skill: tags (any of), notTags (none of), kinds.
 * `sockets` (optional) are the other support ids socketed with it: the tags a form support among
 * them adds (mine, totem, trap) count as the skill's own, so a mined skill takes mine supports.
 */
export function supportFits(supportId, skillId, sockets = null) {
  const s = Object.hasOwn(SUPPORTS, supportId) && SUPPORTS[supportId], k = Object.hasOwn(SKILLS, skillId) && SKILLS[skillId];
  if (!s || !k) return false;
  const tags = sockets ? [...k.tags, ...formTags(skillId, sockets.filter(id => id !== supportId))] : k.tags;
  if (s.kinds && !s.kinds.includes(k.kind)) return false;
  if (s.form && k.form) return false; // a native trap or totem already has its form
  if (s.notTags && s.notTags.some(t => tags.includes(t))) return false;
  return !s.tags || s.tags.some(t => tags.includes(t));
}

/** Tags the form supports among `ids` add to a skill (only those that fit it on its own tags). */
export function formTags(skillId, ids) {
  const out = [];
  for (const id of ids || []) {
    const s = typeof id === 'string' && Object.hasOwn(SUPPORTS, id) ? SUPPORTS[id] : null;
    if (!s || !s.form || !s.addTags || !supportFits(id, skillId)) continue;
    for (const t of s.addTags) if (!out.includes(t)) out.push(t);
  }
  return out;
}
