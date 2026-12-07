// The seam between skill hits and combat events (src/game/events.js).
// combat's hitEnemy emits 'crit' and 'kill' itself; while an older combat module that does not
// is loaded, this bridge emits them for skill hits instead. It remembers what it has seen, so an
// event is never delivered twice: once combat emits, the bridge stays silent.
import { emit, on } from '../events.js';

/** Record every crit and kill event, whoever emitted it. Registered once per game. */
export function watchEvents(g) {
  on(g, 'crit', (gg, ev) => { gg.skillSeen = { ...(gg.skillSeen || {}), crit: ev.hit }; });
  on(g, 'kill', (gg, ev) => { gg.skillSeen = { ...(gg.skillSeen || {}), kill: ev.target }; });
}

/** After a skill hit: emit the crit / kill events combat did not emit. */
export function bridgeHit(g, caster, skill, e, hit, wasDead) {
  if (wasDead) return;
  const seen = g.skillSeen || {};
  const payload = { source: caster.kind, target: e, skillId: skill.id, hit };
  if (hit.crit && seen.crit !== hit) emit(g, 'crit', payload);
  if (e.dead && seen.kill !== e) emit(g, 'kill', payload);
}
