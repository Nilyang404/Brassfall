// The Unseaming: touching the tear rips a widening circle in the floor. Things crawl out of
// its edge as it grows; every kill holds it open a little longer before it snaps shut.
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { LEAGUES } from '../../data/leagues.js';
import { addFx, shake } from '../../fx/effects.js';
import { addProp, begin, finish, liveMobs, payout, playerNear, ringSpot, rollType, secs, spawnMob } from './common.js';

const D = LEAGUES.rift;

export function init(g, m) {
  m.kills = 0;
  m.life = 0;
  m.spawnT = 0;
  m.radius = D.r0;
  m.peaked = false;
  m.tear = addProp(g, m, { kind: 'rift', x: m.x, y: m.y, r: 0, color: D.color, active: false, progress: 0, label: D.prompt });
}

function start(g, m) {
  begin(g, m, t('{name} — the floor comes apart. Kill to hold it open!', { name: t(D.name) }));
  m.life = D.life0;
  m.tear.active = true;
  sfx('portal');
}

function spill(g, m) {
  const spot = ringSpot(g, m.x, m.y, m.radius);
  let rarity = Math.random() < D.magicChance ? 'magic' : 'normal';
  if (!m.peaked && m.radius >= D.maxR) { m.peaked = true; rarity = 'rare'; }
  spawnMob(g, m, rollType(g, D.pool), spot.x, spot.y, rarity);
}

function collapse(g, m) {
  addFx(g, { kind: 'ring', dur: 0.5, x: m.x, y: m.y, r0: m.radius, r1: 12, color: D.color, width: 7, style: 'jag', rot: 0, spin: 4 });
  addFx(g, { kind: 'flash', dur: 0.35, x: m.x, y: m.y, r: 200, color: D.color });
  shake(g, 0.35);
  sfx('boom');
  if (m.kills === 0) {
    finish(g, m, 'failed', t('{name} — the tear closes on nothing.', { name: t(D.name) }));
    return;
  }
  payout(g, m, m.x, m.y, Math.min(1, m.kills / D.killsFull));
  finish(g, m, 'done', t('{name} snaps shut — {kills} dragged out of the seam.', { name: t(D.name), kills: m.kills }));
}

export function update(g, m, dt) {
  if (m.hud.state === 'idle') {
    if (playerNear(g, m.x, m.y, D.touchR)) start(g, m);
    return;
  }
  m.t += dt;
  m.life -= dt;
  m.radius = Math.min(D.maxR, D.r0 + D.grow * m.t);
  liveMobs(m);
  m.spawnT -= dt;
  if (m.spawnT <= 0) {
    m.spawnT = Math.max(D.spawnMin, D.spawnEvery - m.t * 0.012);
    spill(g, m);
    if (m.radius > D.maxR * 0.5) spill(g, m);
  }
  const left = Math.min(m.life, D.hardCap - m.t);
  m.tear.r = m.radius;
  m.tear.progress = Math.max(0, Math.min(1, left / D.life0));
  m.tear.label = t('{time} · {kills} slain', { time: secs(left), kills: m.kills });
  m.hud.progress = Math.min(1, m.kills / D.killsFull);
  m.hud.hint = t('{kills} slain · closes in {time}', { kills: m.kills, time: secs(left) });
  if (left <= 0) collapse(g, m);
}

export function onKill(g, m, e) {
  if (!m.mobs.includes(e)) return;
  m.kills++;
  m.life = Math.min(D.life0, m.life + D.perKill * (e.rarity === 'normal' ? 1 : 3));
}
