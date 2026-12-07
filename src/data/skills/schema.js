// Constants and small pure helpers shared by every skill table. The schema itself is documented
// in docs/SKILLS.md; tests/content.test.js and tests/skillMatrix.test.js check every entry.
export const SLOT_KEYS = ['lmb', 'rmb', 'q', 'e', 'r'];
export const SLOT_LABEL = { lmb: 'LMB', rmb: 'RMB', q: 'Q', e: 'E', r: 'R' };

/** What a skill is. Supports and triggers gate on this; tags gate scoped modifiers. */
export const SKILL_KINDS = ['attack', 'spell', 'minion', 'aura', 'curse', 'warcry', 'movement', 'guard', 'placed'];

/** Character level at which each support socket opens: two at level 1, six at 45. */
export const SOCKET_LEVELS = [1, 1, 8, 18, 30, 45];
export const MAX_SOCKETS = SOCKET_LEVELS.length;
export const socketCount = level => SOCKET_LEVELS.filter(l => level >= l).length;

/** Critical strike chance (%) of a skill that does not name its own. */
export const DEFAULT_CRIT = 5;
/** Key that detonates laid mines (handled in game/skills/cast.js). */
export const DETONATE_KEY = 't';
export const DETONATE_LABEL = 'T';

/** Placed-caster kinds a form-changing support (or a native placed skill) can produce. */
export const FORMS = ['totem', 'mine', 'trap'];
/** Events a trigger support may listen to. `hurt` and `death` sit on the skill they fire. */
export const TRIGGER_EVENTS = ['crit', 'kill', 'channel', 'hurt', 'death'];

/** Give every entry of a table its own id and freeze it. */
export function table(defs) {
  for (const id of Object.keys(defs)) defs[id] = Object.freeze({ id, ...defs[id] });
  return Object.freeze(defs);
}
