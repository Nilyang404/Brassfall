// Miasma Vigil: a lustral urn is drawing rot from the floor and the rot walks in to stop it.
// Hold the lanes until the urn has its fill; kills yield oil, and oil lights braziers on pads.
import { TAU, lerp, pick } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { LIFE_GROWTH } from '../../data/enemies.js';
import { LEAGUES } from '../../data/leagues.js';
import { HOSTILE } from '../../data/skins.js';
import { addFx, boltFx, explode, floatText } from '../../fx/effects.js';
import { hitEnemy } from '../combat.js';
import { openPointNear, solid } from '../world.js';
import { addProp, begin, finish, killProp, liveMobs, payout, playerNear, pressedF, rollType, secs, spawnMob } from './common.js';

const D = LEAGUES.contagion;
const RAYS = 16;

/** Straight walkable lanes out of the urn: the longest rays, kept apart from each other. */
function findLanes(L, x, y) {
  const rays = [];
  for (let i = 0; i < RAYS; i++) {
    const a = (i / RAYS) * TAU;
    let len = 0;
    while (len < D.laneLen && !solid(L, x + Math.cos(a) * (len + 22), y + Math.sin(a) * (len + 22))) len += 22;
    rays.push({ a, len, x: x + Math.cos(a) * len, y: y + Math.sin(a) * len });
  }
  rays.sort((p, q) => q.len - p.len);
  const lanes = [];
  for (const r of rays) {
    if (lanes.length >= D.lanes) break;
    const apart = lanes.every(o => Math.abs(Math.atan2(Math.sin(o.a - r.a), Math.cos(o.a - r.a))) > 0.9);
    if (apart && (r.len >= D.laneMin || !lanes.length)) lanes.push(r);
  }
  return lanes;
}

export function init(g, m) {
  m.lanes = findLanes(g.level, m.x, m.y);
  m.hp = 100; m.oil = D.oilStart; m.cost = D.cost; m.kills = 0;
  m.spawnT = 1; m.bruteT = D.bruteEvery;
  m.pads = []; m.towers = [];
  m.pump = addProp(g, m, { kind: 'pump', x: m.x, y: m.y, r: 0, color: D.color, active: false, progress: 1, label: D.prompt });
}

function start(g, m) {
  begin(g, m, t('{name} — the rot is coming. Guard the urn; [F] on a pad lights a brazier.', { name: t(D.name) }));
  m.pump.active = true;
  const base = m.lanes[0].a;
  for (let i = 0; i < D.pads; i++) {
    const a = base + ((i + 0.5) / D.pads) * TAU;
    const spot = openPointNear(g.level, m.x + Math.cos(a) * D.padR, m.y + Math.sin(a) * D.padR, 80);
    if (spot) m.pads.push(addProp(g, m, { kind: 'pad', x: spot.x, y: spot.y, r: 0, color: D.color, active: false, label: '' }));
  }
  for (const lane of m.lanes) addFx(g, { kind: 'line', dur: 2.5, x: lane.x, y: lane.y, x1: m.x, y1: m.y, width: 26, color: D.color });
}

function spawnWalker(g, m, type, rarity) {
  const lane = pick(m.lanes);
  const e = spawnMob(g, m, type, lane.x, lane.y, rarity);
  if (e) e.march = { x: m.x, y: m.y, stop: D.reach + e.r };
}

function raise(g, m, pad) {
  m.oil -= m.cost;
  m.cost += D.costStep;
  m.pads = m.pads.filter(p => p !== pad);
  killProp(m, pad);
  const prop = addProp(g, m, { kind: 'tower', x: pad.x, y: pad.y, r: 0, h: 46, color: D.color, active: true });
  m.towers.push({ prop, cd: 0.2 });
  addFx(g, { kind: 'ring', dur: 0.5, x: pad.x, y: pad.y, r0: 8, r1: D.towerRange, color: D.color, width: 3, style: 'cog', rot: 0, spin: 2 });
  floatText(g, pad.x, pad.y - 40, t('BRAZIER LIT'), D.color, 15);
  sfx('thump');
}

function fireTowers(g, m, dt) {
  const dmg = D.towerDmg * LIFE_GROWTH ** (g.depth - 1);
  for (const t of m.towers) {
    t.cd -= dt;
    if (t.cd > 0) continue;
    let best = null, bd = D.towerRange;
    for (const e of m.mobs) {
      const d = Math.hypot(e.x - t.prop.x, e.y - t.prop.y);
      if (!e.dead && d < bd) { bd = d; best = e; }
    }
    if (!best) { t.cd = 0.15; continue; }
    t.cd = D.towerCd;
    boltFx(g, t.prop.x, t.prop.y - t.prop.h, best.x, best.y, D.color, 3);
    sfx('zap');
    hitEnemy(g, best, { phys: 0, fire: 0, lightning: dmg, total: dmg, crit: false }, { quiet: true });
  }
}

function gnaw(g, m, dt) {
  let biters = 0;
  for (const e of m.mobs) {
    if (e.dead || Math.hypot(e.x - m.x, e.y - m.y) > D.reach + e.r + 10) continue;
    biters += e.rarity === 'normal' ? 1 : 3;
  }
  if (!biters) return;
  m.hp -= biters * D.gnaw * dt;
  if (Math.random() < dt * 4) addFx(g, { kind: 'flash', dur: 0.2, x: m.x, y: m.y, r: 70, color: '#ff5040' });
}

export function update(g, m, dt) {
  if (m.hud.state === 'idle') {
    if (playerNear(g, m.x, m.y, D.useR) && pressedF()) start(g, m);
    return;
  }
  m.t += dt;
  liveMobs(m);
  const k = Math.min(1, m.t / D.duration);
  m.spawnT -= dt;
  if (m.spawnT <= 0) {
    m.spawnT = lerp(D.spawn0, D.spawn1, k);
    spawnWalker(g, m, rollType(g, D.pool), Math.random() < 0.08 ? 'magic' : 'normal');
  }
  m.bruteT -= dt;
  if (m.bruteT <= 0) { m.bruteT = D.bruteEvery; spawnWalker(g, m, rollType(g, [['@brute', 1]]), 'magic'); }

  const pad = m.pads.find(p => playerNear(g, p.x, p.y, D.padUse));
  for (const p of m.pads) {
    p.active = m.oil >= m.cost;
    p.label = t('[F] Light brazier ({cost} oil)', { cost: m.cost });
  }
  if (pad && pressedF()) {
    if (m.oil >= m.cost) raise(g, m, pad);
    else floatText(g, pad.x, pad.y - 30, t('Need {cost} oil', { cost: m.cost }), '#ff8070', 13);
  }
  fireTowers(g, m, dt);
  gnaw(g, m, dt);

  const hp = Math.max(0, Math.round(m.hp));
  m.pump.progress = Math.max(0, m.hp / 100);
  m.pump.label = t('Urn {hp}% · {time}', { hp, time: secs(D.duration - m.t) });
  m.hud.progress = k;
  m.hud.hint = t('Oil {oil} · Urn {hp}%', { oil: m.oil, hp });
  if (m.hp <= 0) {
    explode(g, m.x, m.y, 130, HOSTILE, 1.3);
    finish(g, m, 'failed', t('{name} — the urn is shattered.', { name: t(D.name) }));
  } else if (m.t >= D.duration) {
    payout(g, m, m.x, m.y, Math.max(0.2, m.hp / 100) * Math.min(1, 0.5 + m.kills / 40));
    finish(g, m, 'done', t('{name} — the urn drinks its fill with {hp}% of its clay intact.', { name: t(D.name), hp }));
  }
}

export function onKill(g, m, e) {
  if (!m.mobs.includes(e)) return;
  m.kills++;
  const gain = e.rarity === 'normal' ? 1 : 3;
  m.oil += gain;
  floatText(g, e.x, e.y - e.r - 10, t('+{n} oil', { n: gain }), D.color, 12);
}
