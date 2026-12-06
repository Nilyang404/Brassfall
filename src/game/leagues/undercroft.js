// The Crawling Seam: a fissure splits the floor and crawls toward a buried pit, disgorging
// monsters as it goes. Keep pace and keep the swarm thin, and the pit's coffer is yours.
import { rand } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { LEAGUES, MIN_START_DIST } from '../../data/leagues.js';
import { addFx, shake } from '../../fx/effects.js';
import { addProp, alongPath, begin, finish, killProp, liveMobs, pathLength, payout, playerNear, pressedF, rollType, secs, spawnMob, tracePath } from './common.js';

const D = LEAGUES.undercroft;

export function init(g, m, rng) {
  const L = g.level;
  const ok = (x, y) => Math.hypot(x - L.start.x, y - L.start.y) >= MIN_START_DIST
    && Math.hypot(x - L.bossPos.x, y - L.bossPos.y) > 420;
  m.path = tracePath(L, m.x, m.y, D.pathLen, rng, ok);
  m.total = pathLength(m.path);
  m.dist = 0; m.slack = 0; m.spawnAcc = 0; m.trailAcc = 0;
  m.spawned = 0; m.kills = 0;
  m.trail = [];
  m.phase = 'idle';
  m.phaseT = 0;
  m.head = addProp(g, m, { kind: 'fissure', x: m.x, y: m.y, r: 0, color: D.color, active: false, progress: 0, ang: 0, head: true, label: D.prompt });
}

function start(g, m) {
  begin(g, m, t('{name} — the floor splits. Follow the seam to the pit!', { name: t(D.name) }));
  m.phase = 'crawl';
  m.head.active = true;
  m.head.r = D.keepR;
  sfx('thump');
}

function advance(g, m, step) {
  m.dist = Math.min(m.total, m.dist + step);
  const at = alongPath(m.path, m.dist);
  m.head.x = at.x; m.head.y = at.y; m.head.ang = at.ang;
  m.ax = at.x; m.ay = at.y;
  m.spawnAcc += step;
  while (m.spawnAcc >= D.spawnEvery) {
    m.spawnAcc -= D.spawnEvery;
    const rarity = Math.random() < 0.1 ? 'magic' : 'normal';
    if (spawnMob(g, m, rollType(g, D.pool), at.x + rand(-70, 70), at.y + rand(-70, 70), rarity)) m.spawned++;
  }
  m.trailAcc += step;
  if (m.trailAcc >= D.trailEvery) {
    m.trailAcc = 0;
    m.trail.push(addProp(g, m, { kind: 'fissure', x: at.x, y: at.y, r: 0, color: D.color, active: false, ang: at.ang }));
    if (m.trail.length > D.trailMax) killProp(m, m.trail.shift());
    addFx(g, { kind: 'ring', dur: 0.4, x: at.x, y: at.y, r0: 6, r1: 46, color: D.color, width: 3, style: 'jag', rot: rand(6), spin: 0 });
  }
}

function reachPit(g, m) {
  const pit = m.path[m.path.length - 1];
  for (const t of m.trail) killProp(m, t);
  m.trail = [];
  killProp(m, m.head);
  m.phase = 'pit';
  m.phaseT = D.pitTime;
  m.ax = pit.x; m.ay = pit.y;
  m.chest = addProp(g, m, { kind: 'chest', x: pit.x, y: pit.y, r: 0, color: D.color, active: false, label: 'Sealed — slay the pit guardians' });
  for (let i = 0; i < D.guards; i++) {
    const type = rollType(g, i === 0 ? [['@brute', 1]] : D.pool);
    if (spawnMob(g, m, type, pit.x + rand(-90, 90), pit.y + rand(-90, 90), i === 0 ? 'rare' : 'normal')) m.spawned++;
  }
  addFx(g, { kind: 'ring', dur: 0.8, x: pit.x, y: pit.y, r0: 10, r1: 240, color: D.color, width: 6, style: 'jag', rot: 0, spin: 1 });
  shake(g, 0.4);
  sfx('boom');
  g.toasts.push(t('The seam ends in a pit. Its guardians climb out.'));
}

function crawl(g, m, dt) {
  const alive = liveMobs(m);
  const near = playerNear(g, m.head.x, m.head.y, D.keepR);
  const stalled = alive >= D.stallAt;
  m.slack = near ? Math.max(0, m.slack - dt * 0.5) : m.slack + dt;
  if (m.slack > D.slackMax || m.t > D.hardCap) {
    finish(g, m, 'failed', t('{name} — the seam grinds shut without you.', { name: t(D.name) }));
    return;
  }
  if (near && !stalled) advance(g, m, (D.speed + g.depth * 2) * dt);
  m.head.progress = m.total ? m.dist / m.total : 1;
  m.head.label = !near ? t('Closing in {time} — keep up!', { time: secs(D.slackMax - m.slack) }) : stalled ? t('Choked — thin the swarm') : '';
  m.hud.progress = m.head.progress * 0.85;
  m.hud.hint = stalled ? t('Choked — thin the swarm') : t('To the pit: {pct}%', { pct: Math.round((1 - m.head.progress) * 100) });
  if (m.dist >= m.total) reachPit(g, m);
}

function open(g, m) {
  const ratio = m.spawned ? m.kills / m.spawned : 1;
  payout(g, m, m.chest.x, m.chest.y, Math.min(1, 0.35 + 0.65 * ratio));
  finish(g, m, 'done', t('{name} — the pit coffer cracks open.', { name: t(D.name) }));
}

export function update(g, m, dt) {
  if (m.hud.state === 'idle') {
    if (playerNear(g, m.x, m.y, D.useR) && pressedF()) start(g, m);
    return;
  }
  m.t += dt;
  m.phaseT -= dt;
  if (m.phase === 'crawl') { crawl(g, m, dt); return; }
  const c = m.chest;
  if (m.phase === 'pit') {
    const alive = liveMobs(m);
    m.hud.progress = 0.9;
    m.hud.hint = t('Pit guardians: {n}', { n: alive });
    c.label = t('Sealed — {n} guardians · {time}', { n: alive, time: secs(m.phaseT) });
    if (alive === 0) {
      m.phase = 'open'; m.phaseT = D.openTime;
      c.active = true; c.label = '[F] Open the pit coffer';
    } else if (m.phaseT <= 0) finish(g, m, 'failed', t('{name} — the pit swallows its coffer.', { name: t(D.name) }));
    return;
  }
  m.hud.progress = 0.95;
  m.hud.hint = t('Open the pit coffer');
  if (playerNear(g, c.x, c.y, 40) || (playerNear(g, c.x, c.y, 90) && pressedF()) || m.phaseT <= 0) open(g, m);
}

export function onKill(g, m, e) {
  if (m.mobs.includes(e)) m.kills++;
}
