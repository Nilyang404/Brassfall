// League mechanics: each depth rolls 2–5 of them. This file is the only entry point the
// rest of the game calls; individual mechanics live beside it.
import { mulberry32 } from '../../core/util.js';
import { t } from '../../core/i18n.js';
import { LEAGUES, LEAGUE_IDS, LEASH, MIN_START_DIST, PICK_MAX, PICK_MIN } from '../../data/leagues.js';
import { TILE, openPointNear } from '../world.js';
import { finish, pruneProps } from './common.js';
import * as rite from './rite.js';
import * as stasis from './stasis.js';
import * as rift from './rift.js';
import * as undercroft from './undercroft.js';
import * as gauntlet from './gauntlet.js';
import * as demolition from './demolition.js';
import * as contagion from './contagion.js';

const MECHANICS = { rite, stasis, rift, undercroft, gauntlet, demolition, contagion };
const SEED_SALT = 0x51ed270b;

function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Which mechanics a seed rolls: 2–5 distinct ids, or the valid entries of `force`. */
export function pickLeagues(seed, force) {
  if (Array.isArray(force)) return [...new Set(force.filter(id => MECHANICS[id]))];
  const rng = mulberry32((seed ^ SEED_SALT) >>> 0);
  const count = PICK_MIN + Math.floor(rng() * (PICK_MAX - PICK_MIN + 1));
  return shuffled(LEAGUE_IDS, rng).slice(0, count);
}

/** Room centres an encounter may occupy: not the entrance or boss room, and far from the start. */
function sites(L, rng) {
  const out = [];
  for (const room of L.rooms) {
    if (room === L.startRoom || room === L.bossRoom) continue;
    const spot = openPointNear(L, (room.x + 0.5) * TILE, (room.y + 0.5) * TILE);
    if (!spot || Math.hypot(spot.x - L.start.x, spot.y - L.start.y) < MIN_START_DIST) continue;
    out.push({ room, x: spot.x, y: spot.y });
  }
  return shuffled(out, rng);
}

/** Choose this depth's mechanics and place their props. opts.force: array of ids (tests). */
export function initLeagues(g, opts = {}) {
  for (const old of g.leagueRun || []) { // silent teardown: this may be a previous depth
    if (old.onEnd) old.onEnd(g, old);
    for (const e of old.mobs) e.dead = true;
  }
  g.props = [];
  g.leagues = [];
  g.leagueRun = [];
  const L = g.level;
  if (!L) return;
  const ids = pickLeagues(L.seed, opts.force);
  const rng = mulberry32((L.seed ^ (SEED_SALT * 3)) >>> 0);
  const spots = sites(L, rng);
  for (let i = 0; i < ids.length && i < spots.length; i++) {
    const id = ids[i], def = LEAGUES[id], site = spots[i];
    const hud = { id, name: def.name, color: def.color, state: 'idle', progress: 0, hint: '' };
    const m = {
      id, def, hud, room: site.room, x: site.x, y: site.y, ax: site.x, ay: site.y,
      props: [], mobs: [], t: 0, deaths: g.deaths, onEnd: null,
    };
    MECHANICS[id].init(g, m, rng);
    g.leagues.push(hud);
    g.leagueRun.push(m);
  }
}

/** Tick every unfinished mechanic; active ones fail if the player dies or wanders off. */
export function updateLeagues(g, dt) {
  if (!g.leagueRun || !g.level) return;
  const p = g.player;
  for (const m of g.leagueRun) {
    const state = m.hud.state;
    if (state === 'done' || state === 'failed') continue;
    if (state === 'active') {
      const lost = p.dead || g.deaths !== m.deaths;
      if (lost || Math.hypot(p.x - m.ax, p.y - m.ay) > LEASH) {
        finish(g, m, 'failed', t(lost ? '{name} — broken by your fall.' : '{name} — abandoned.', { name: t(m.def.name) }));
        continue;
      }
    }
    MECHANICS[m.id].update(g, m, dt);
  }
  pruneProps(g);
}

/** Notify active mechanics of a kill. */
export function onEnemyKilled(g, e) {
  if (!g.leagueRun) return;
  for (const m of g.leagueRun) {
    if (m.hud.state !== 'active') continue;
    const mod = MECHANICS[m.id];
    if (mod.onKill) mod.onKill(g, m, e);
  }
}
