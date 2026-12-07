// Kill effects of the newer heralds (the first three live in game/combat/kill.js):
//   rime      a chilled or frozen enemy that dies shatters: cold damage around it, and a chill
//   ferryman  the dead enemy's Styx afflictions (poison and wither) pass, at 60%, to up to three
//             enemies near it
// Called from the 'kill' listener in skills/allyEvents.js. Herald kills do not set off another
// shatter, so a pack cannot chain-shatter itself in one frame.
import { rand } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { RESERVATIONS } from '../../data/skills/index.js';
import { radiusOf } from '../../systems/stats.js';
import { skillMult } from '../../systems/damage.js';
import { addFx } from '../../fx/effects.js';
import { burst } from '../../fx/particles.js';
import { applyChill, applyPoison, applyWither, hitEnemy, schedule } from '../combat.js';
import { flatHit } from '../combat/shared.js';

export const SHATTER_BASE = 9;      // cold damage at level 1 (× the level multiplier)
export const SHATTER_CHILL = 0.2;
export const FERRY_SHARE = 0.6, FERRY_TARGETS = 3;
const ICE = ['#dff4ff', '#9fd8ff', '#5f9fd0'];

const radiusFor = (id, sheet) => (RESERVATIONS[id].radius || 120) * radiusOf(sheet.heraldArea);

function shatter(g, x, y) {
  const p = g.player, s = p.sheet, R = radiusFor('rime', s);
  const dmg = SHATTER_BASE * skillMult(p.level) * (1 + (s.heraldInc + s.inc.cold) / 100) * s.heraldMore;
  addFx(g, { kind: 'allyShatter', dur: 0.5, x, y, r: R, seed: rand(1000) });
  burst(g.ps, x, y, { n: 12, kind: 'shard', colors: ICE, speed: [160, 420], life: [0.4, 0.8], size: [4, 9], drag: 3 });
  sfx('shatter', { vol: 0.6 });
  for (const e of g.enemies) {
    if (e.dead || Math.hypot(e.x - x, e.y - y) > R + e.r) continue;
    applyChill(e, SHATTER_CHILL);
    hitEnemy(g, e, flatHit('cold', dmg * rand(0.9, 1.1)), { quiet: true, source: 'herald' });
  }
}

/** The enemies nearest to (x, y) within R, at most n. */
function nearest(g, x, y, R, n, except) {
  return g.enemies
    .filter(e => !e.dead && e !== except && Math.hypot(e.x - x, e.y - y) <= R + e.r)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
    .slice(0, n);
}

function ferry(g, dead) {
  const poison = dead.poison && dead.poison.t > 0 ? dead.poison : null, wither = dead.wither && dead.wither.t > 0 ? dead.wither : null;
  if (!poison && !wither) return;
  const targets = nearest(g, dead.x, dead.y, radiusFor('ferryman', g.player.sheet), FERRY_TARGETS, dead);
  if (!targets.length) return;
  for (const e of targets) {
    if (poison) applyPoison(e, poison.dps * FERRY_SHARE, poison.t);
    if (wither) applyWither(e, Math.max(1, Math.ceil(wither.n * FERRY_SHARE)), wither.t);
    e.awake = true;
  }
  addFx(g, { kind: 'allyObol', dur: 0.5, x: dead.x, y: dead.y, pts: targets.flatMap(e => [e.x, e.y]), seed: rand(1000) });
}

/** On a kill by the player's side. */
export function heraldsOnKill(g, ev) {
  const p = g.player, e = ev.target;
  if (!e || !p.heralds) return;
  if (p.heralds.rime && ev.source !== 'herald' && (e.chill > 0 || e.freeze > 0)) {
    const { x, y } = e;
    schedule(g, 0.06, () => shatter(g, x, y));
  }
  if (p.heralds.ferryman) ferry(g, e);
}
