// Combat events: the one seam between hit resolution (combat.js) and anything that reacts to
// it (triggered skills, charges, on-hit effects). Emitters know nothing about listeners.
//
//   emit(g, 'crit',   { source, target, skillId, hit })   a hit by the player's side was critical
//   emit(g, 'hit',    { source, target, skillId, hit })   any damaging hit by the player's side
//   emit(g, 'kill',   { source, target, skillId })        an enemy died to the player's side
//   emit(g, 'hurt',   { amount, type, attacker })         the player took damage (after mitigation)
//   emit(g, 'block',  { amount, type, attacker })         the player blocked a hit
//   emit(g, 'evade',  { attacker })                       the player evaded an attack
//   emit(g, 'cast',   { skillId, triggered })             the player used a skill
//
// `source` is who dealt it: 'player' | 'totem' | 'mine' | 'trap' | 'minion' | 'trigger' | 'herald'.
// Listeners are registered per game (never globally), so tests and new games start clean.
export const EVENT_TYPES = ['crit', 'hit', 'kill', 'hurt', 'block', 'evade', 'cast'];

/** Subscribe `fn(g, payload)` to an event on this game. Returns an unsubscribe function. */
export function on(g, type, fn) {
  if (!EVENT_TYPES.includes(type)) throw new Error(`events.on: unknown event "${type}"`);
  if (typeof fn !== 'function') throw new Error('events.on: listener must be a function');
  g.listeners = g.listeners || {};
  const list = g.listeners[type] || (g.listeners[type] = []);
  list.push(fn);
  return () => { g.listeners[type] = (g.listeners[type] || []).filter(f => f !== fn); };
}

/** Tell every listener. A listener that throws is reported once and does not stop the others. */
export function emit(g, type, payload = {}) {
  const list = g.listeners && g.listeners[type];
  if (!list || !list.length) return;
  for (const fn of [...list]) {
    try {
      fn(g, payload);
    } catch (err) {
      g.eventErrors = (g.eventErrors || 0) + 1;
      if (g.eventErrors === 1) g.lastEventError = err; // surfaced by tests; play continues
    }
  }
}
