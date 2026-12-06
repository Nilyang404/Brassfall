// Player skill execution. Skills are data (data/skills.js); each `type` maps to an executor here.
import { TAU, clamp, rand } from '../core/util.js';
import { slotDown } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { SKILLS, SLOT_KEYS } from '../data/skills.js';
import { rollHit } from '../systems/damage.js';
import { radiusOf } from '../systems/stats.js';
import { addFx, boltFx, explode, hitstop, shake, skinOf, stampDecal } from '../fx/effects.js';
import { input } from '../core/input.js';
import { burst } from '../fx/particles.js';
import { hasLOS, openPointNear, solid } from './world.js';
import { hitEnemy, schedule } from './combat.js';
import { recompute } from './state.js';

export const CYCLONE_R = 88;
const BUFFER_TIME = 0.22;
const LUNGE_SPEED = 1300;
const MINE_TRIGGER = 75;
const PROJ_LIFE = 0.85;
const HOUND = { speed: 300, reach: 46, bite: 0.55, leash: 620 };
const FOLLOW_DIST = 85;

/** Roll a hit of a skill against a target, including target-conditional multipliers. */
function skillHit(g, id, e) {
  const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id];
  let mult = 1;
  if (e) {
    const v = sheet.vs, f = e.life / e.maxLife;
    if (e.burn) mult *= v.burning;
    if (e.shock > 0) mult *= v.shocked;
    if (e.rarity === 'rare' || e.rarity === 'boss') mult *= v.elite;
    if (f >= 0.999) mult *= v.fullLife; else if (f < 0.35) mult *= v.lowLife;
  }
  return rollHit(def.base, def.eff, sheet, p.level + sheet.skillLevel, Math.random, mult);
}

/** Hit one enemy with a skill. (dx, dy) is the knockback direction, `force` its strength. */
function strike(g, id, e, dx = 0, dy = 0, force = 0, quiet = false) {
  const sheet = g.player.skillSheets[id], d = Math.hypot(dx, dy) || 1, k = (force * sheet.knockback) / d;
  hitEnemy(g, e, skillHit(g, id, e), { sheet, kx: dx * k, ky: dy * k, quiet });
}

/** Hit every enemy within R of a point, pushing them outward. Returns the number hit. */
function blast(g, id, x, y, R, force = 240) {
  let n = 0;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y;
    if (Math.hypot(dx, dy) < R + e.r) { strike(g, id, e, dx, dy, force, true); n++; }
  }
  return n;
}

function nearestEnemy(g, x, y, range, exclude) {
  let best = null, bd = range * range;
  for (const e of g.enemies) {
    if (e.dead || (exclude && exclude.includes(e))) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

const aimAngle = g => Math.atan2(g.mouseW.y - g.player.y, g.mouseW.x - g.player.x);

/** Cursor position clamped to a maximum cast range from the player. */
function aimPoint(g, range) {
  const p = g.player, dx = g.mouseW.x - p.x, dy = g.mouseW.y - p.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, range / d);
  return { x: p.x + dx * k, y: p.y + dy * k };
}

export function updateCasting(g, dt) {
  const p = g.player;
  p.lockT -= dt; p.castAnim -= dt; p.noManaT -= dt;
  if (p.buffer && (p.buffer.t -= dt) <= 0) p.buffer = null;
  for (const id of Object.keys(p.cds)) if (p.cds[id] > 0) p.cds[id] -= dt;
  if (p.buffs.length) {
    const before = p.buffs.length;
    for (const b of p.buffs) b.t -= dt;
    p.buffs = p.buffs.filter(b => b.t > 0);
    if (p.buffs.length !== before) recompute(p);
  }
  let channeling = false;
  for (const slot of SLOT_KEYS) {
    // a tap during another skill's recovery is remembered briefly instead of being dropped
    if (input.pressed.has(slot)) p.buffer = { slot, t: BUFFER_TIME };
    const buffered = p.buffer && p.buffer.slot === slot;
    if (!slotDown(slot) && !buffered) continue;
    const id = p.slots[slot], def = id && SKILLS[id];
    if (!def) continue;
    if (def.channel) { channeling = channel(g, id, dt) || channeling; continue; }
    if (p.lockT > 0 || channeling || (p.cds[id] || 0) > 0 || p.dash) continue;
    tryCast(g, id);
    if (buffered) p.buffer = null;
  }
  p.channel = channeling;
}

function spend(g, cost, sheet) {
  const p = g.player, blood = sheet.bloodCost;
  if (blood) {
    if (p.life > cost + 1) { p.life -= cost; return true; }
  } else if (p.mana >= cost) { p.mana -= cost; return true; }
  if (p.noManaT <= 0) { p.noManaT = 0.6; sfx('deny'); g.toasts.push(blood ? t('Not enough life') : t('Not enough mana')); }
  return false;
}

function tryCast(g, id) {
  const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id];
  if (!spend(g, Math.round(def.cost * sheet.costMult), sheet)) return;
  p.lockT = def.castTime / sheet.speed;
  p.castAnim = 0.12;
  p.castType = def.type;
  if (def.cd) p.cds[id] = def.cd / sheet.cdr;
  EXECUTE[def.type](g, id);
  for (let i = 1; i <= sheet.repeat; i++) schedule(g, 0.14 * i, () => { if (!p.dead) EXECUTE[def.type](g, id, true); });
}

/** Fire a skill's straight-flying projectiles (arrows, thrown spears, a thrust's reach) in a fan. */
function fireRivets(g, skill, x, y, aim, sheet) {
  const def = SKILLS[skill], n = (def.proj || 1) + sheet.projectiles;
  const spread = Math.min(def.proj ? 0.17 : 0.13, 0.8 / n);
  const sp = 920 * sheet.projSpeed;
  for (let i = 0; i < n; i++) {
    const a = aim + (i - (n - 1) / 2) * spread;
    g.proj.push({ kind: 'rivet', skill, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, life: def.projLife || PROJ_LIFE, pierce: sheet.pierce + (def.pierce || 0), chain: sheet.chain, hit: [] });
  }
}

const EXECUTE = {
  projectile(g, id) {
    const p = g.player, aim = aimAngle(g), skin = skinOf(p.skin);
    const mx = p.x + Math.cos(aim) * 20, my = p.y + Math.sin(aim) * 20;
    fireRivets(g, id, mx, my, aim, p.skillSheets[id]);
    burst(g.ps, mx, my, { n: 4, kind: 'spark', color: skin.primary, speed: [150, 400], life: [0.08, 0.2], size: [3, 5], angle: aim, spread: 0.8 });
    sfx('shoot');
  },

  boomerang(g, id) {
    const p = g.player, sheet = p.skillSheets[id], aim = aimAngle(g), n = (SKILLS[id].proj || 1) + sheet.projectiles;
    for (let i = 0; i < n; i++) {
      const a = aim + (i - (n - 1) / 2) * 0.3, sp = 620 * sheet.projSpeed;
      g.proj.push({ kind: 'saw', skill: id, x: p.x + Math.cos(aim) * 20, y: p.y + Math.sin(aim) * 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 17 * radiusOf(sheet.area), life: 3, t: 0, bounces: 2 + sheet.chain, hitT: new Map(), rot: 0 });
    }
    sfx('saw');
  },

  arc(g, id) {
    const p = g.player, sheet = p.skillSheets[id], skin = skinOf(p.skin), aim = aimAngle(g);
    const mx = p.x + Math.cos(aim) * 20, my = p.y + Math.sin(aim) * 20;
    const cands = g.enemies
      .filter(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 580 && hasLOS(g.level, p.x, p.y, e.x, e.y))
      .map(e => ({ e, d: Math.hypot(e.x - g.mouseW.x, e.y - g.mouseW.y) }))
      .filter(c => c.d < 280)
      .sort((a, b) => a.d - b.d)
      .slice(0, 1 + sheet.projectiles);
    sfx('zap');
    if (!cands.length) { boltFx(g, mx, my, p.x + Math.cos(aim) * 300, p.y + Math.sin(aim) * 300, skin.accent, 2); return; }
    const jump = 230 * radiusOf(sheet.area), struck = [];
    const arc = (fx, fy, e, left) => {
      if (e.dead) return;
      struck.push(e);
      boltFx(g, fx, fy, e.x, e.y, skin.accent, 3);
      const ex = e.x, ey = e.y;
      strike(g, id, e);
      if (left <= 0) return;
      schedule(g, 0.06, () => { const next = nearestEnemy(g, ex, ey, jump, struck); if (next) arc(ex, ey, next, left - 1); });
    };
    for (const c of cands) arc(mx, my, c.e, 3 + sheet.chain);
  },

  lob(g, id) {
    const p = g.player, sheet = p.skillSheets[id], skin = skinOf(p.skin);
    const n = 1 + sheet.projectiles, R = 105 * radiusOf(sheet.area), t = aimPoint(g, 620);
    sfx('thump');
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n - 1)) * TAU + rand(0.5);
      const x = i === 0 ? t.x : t.x + Math.cos(a) * R * 0.9, y = i === 0 ? t.y : t.y + Math.sin(a) * R * 0.9;
      const delay = 0.42 + i * 0.05;
      addFx(g, { kind: 'shell', dur: delay, x0: p.x, y0: p.y, x, y, h: 130, r: R, color: skin.secondary });
      schedule(g, delay, () => { explode(g, x, y, R, skin, 1.15); blast(g, id, x, y, R, 260); });
    }
  },

  sentry(g, id) {
    const p = g.player, sheet = p.skillSheets[id], skin = skinOf(p.skin), t = aimPoint(g, 360);
    const spot = openPointNear(g.level, t.x, t.y) || { x: p.x, y: p.y };
    g.sentries.push({ x: spot.x, y: spot.y, t: 16 * sheet.duration, atk: 0.3, ang: aimAngle(g), skill: id, mode: SKILLS[id].minion || 'post', walk: 0 });
    while (g.sentries.length > sheet.maxSentries) g.sentries.shift();
    addFx(g, { kind: 'ring', dur: 0.4, x: spot.x, y: spot.y, r0: 6, r1: 46, color: skin.primary, width: 3, style: skin.ring, rot: 0, spin: 4 });
    sfx(skin.sound || 'clank');
  },

  // A wide melee arc in front of the player.
  slam(g, id) {
    const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id], skin = skinOf(p.skin), aim = aimAngle(g);
    const R = def.range * radiusOf(sheet.area);
    let landed = 0;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (d > R + e.r) continue;
      let da = Math.atan2(dy, dx) - aim;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (d < 44 || Math.abs(da) < def.arc) { strike(g, id, e, Math.cos(aim), Math.sin(aim), 300); landed++; }
    }
    const cx = p.x + Math.cos(aim) * R * 0.55, cy = p.y + Math.sin(aim) * R * 0.55;
    addFx(g, { kind: 'flash', dur: 0.2, x: cx, y: cy, r: R * 0.9, color: skin.primary });
    addFx(g, { kind: 'ring', dur: 0.36, x: cx, y: cy, r0: R * 0.15, r1: R * 0.62, color: skin.primary, width: 5, style: 'jag', rot: aim, spin: 0 });
    if (def.light) { // quick strikes: no rubble, barely a tremor
      if (landed) shake(g, 0.06);
      sfx('thump', { vol: 0.5 });
      return;
    }
    addFx(g, { kind: 'spikes', dur: 0.5, x: cx, y: cy, r: R * 0.5, n: 8, color: skin.primary, accent: skin.accent, metal: skin.metal, pistons: !!skin.pistons, seed: Math.random() * 1000 });
    burst(g.ps, cx, cy, { n: 4, kind: 'smoke', speed: [60, 160], life: [0.4, 0.8], size: [22, 36], drag: 3 });
    burst(g.ps, cx, cy, { n: 6, kind: skin.debris, color: skin.metal, speed: [120, 360], life: [0.5, 1], size: [5, 9], drag: 3 });
    stampDecal(g, cx, cy, R * 0.45, skin);
    shake(g, landed ? 0.3 : 0.12);
    if (landed) hitstop(g, 0.05); // a heavy blow holds for a beat when it connects
    sfx('thump'); sfx('shatter', { vol: 0.5 });
  },

  // Fly to the cursor (invulnerable), then slam.
  lunge(g, id) {
    const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id], skin = skinOf(p.skin);
    const t = aimPoint(g, def.range), dx = t.x - p.x, dy = t.y - p.y, d = Math.max(40, Math.hypot(dx, dy));
    const time = d / LUNGE_SPEED;
    p.dash = { t: time, x: dx / d, y: dy / d, speed: LUNGE_SPEED };
    p.iframes = time + 0.15;
    sfx('dash');
    schedule(g, time, () => {
      if (p.dead) return;
      const R = 100 * radiusOf(sheet.area);
      explode(g, p.x, p.y, R, skin, 1);
      blast(g, id, p.x, p.y, R, 320);
    });
  },

  rain(g, id) {
    const p = g.player, sheet = p.skillSheets[id], skin = skinOf(p.skin), t = aimPoint(g, 620);
    const n = 7 + sheet.projectiles * 2, spread = 150 * radiusOf(sheet.area), R = 62 * radiusOf(sheet.area);
    addFx(g, { kind: 'tele', dur: 0.5, x: t.x, y: t.y, r: spread + R, color: skin.secondary });
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), d = Math.sqrt(Math.random()) * spread;
      const x = t.x + Math.cos(a) * d, y = t.y + Math.sin(a) * d, delay = 0.35 + (i / n) * 1.3 * sheet.duration;
      schedule(g, delay - 0.3, () => addFx(g, { kind: 'shell', dur: 0.3, x0: x - 90, y0: y - 40, x, y, h: 150, r: R, color: skin.secondary }));
      schedule(g, delay, () => { if (!p.dead) { explode(g, x, y, R, skin, 0.55); blast(g, id, x, y, R, 120); } });
    }
    sfx('thump');
  },

  nova(g, id) {
    const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id], skin = skinOf(p.skin);
    const R = 210 * radiusOf(sheet.area), sparks = def.tags.includes('lightning');
    let bolts = 0;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y;
      if (Math.hypot(dx, dy) > R + e.r) continue;
      if (sparks && bolts++ < 8) boltFx(g, p.x, p.y, e.x, e.y, skin.accent, 2.5);
      if (Math.random() * 100 < (def.shock || 0)) e.shock = 4;
      strike(g, id, e, dx, dy, 280, true);
    }
    addFx(g, { kind: 'flash', dur: 0.2, x: p.x, y: p.y, r: R * 0.7, color: skin.accent });
    addFx(g, { kind: 'ring', dur: 0.4, x: p.x, y: p.y, r0: 20, r1: R, color: skin.accent, width: 6, style: skin.ring, rot: rand(TAU), spin: 3 });
    addFx(g, { kind: 'ring', dur: 0.3, x: p.x, y: p.y, r0: 10, r1: R * 0.6, color: skin.primary, width: 3, style: 'smooth', rot: 0, spin: 0 });
    burst(g.ps, p.x, p.y, { n: 14, kind: 'spark', colors: [skin.accent, '#ffffff'], speed: [R * 2, R * 4], life: [0.15, 0.35], size: [3, 6], drag: 4 });
    shake(g, 0.16);
    sfx(sparks ? 'zap' : 'thump'); sfx('boom', { vol: 0.5 });
  },

  orb(g, id) {
    const p = g.player, sheet = p.skillSheets[id], aim = aimAngle(g), n = 1 + sheet.projectiles;
    for (let i = 0; i < n; i++) {
      const a = aim + (i - (n - 1) / 2) * 0.35, sp = 230 * sheet.projSpeed;
      g.proj.push({ kind: 'orb', skill: id, x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 24, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 14, life: 2.6 * sheet.duration, zapT: 0.1 });
    }
    sfx('zap', { vol: 0.6 });
  },

  mine(g, id) {
    const p = g.player, sheet = p.skillSheets[id], skin = skinOf(p.skin), t = aimPoint(g, 380);
    const n = 1 + sheet.projectiles;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, off = i === 0 ? 0 : 60;
      const spot = openPointNear(g.level, t.x + Math.cos(a) * off, t.y + Math.sin(a) * off) || { x: p.x, y: p.y };
      g.mines.push({ x: spot.x, y: spot.y, arm: 0.5, life: 9 * sheet.duration, skill: id });
      addFx(g, { kind: 'ring', dur: 0.3, x: spot.x, y: spot.y, r0: 4, r1: 30, color: skin.primary, width: 3, style: 'smooth', rot: 0, spin: 0 });
    }
    while (g.mines.length > sheet.maxMines) detonate(g, g.mines.shift());
    sfx('clank', { vol: 0.6 });
  },

  buff(g, id, echo) {
    if (echo) return;
    const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id], skin = skinOf(p.skin);
    p.buffs = [...p.buffs.filter(b => b.id !== id), { id, t: def.duration * sheet.duration, mods: def.buff }];
    recompute(p);
    addFx(g, { kind: 'ring', dur: 0.6, x: p.x, y: p.y, r0: 10, r1: 130, color: skin.accent, width: 5, style: skin.ring, rot: 0, spin: 5 });
    addFx(g, { kind: 'flash', dur: 0.3, x: p.x, y: p.y, r: 110, color: skin.accent });
    burst(g.ps, p.x, p.y, { n: 12, kind: 'spark', color: skin.accent, speed: [120, 380], life: [0.2, 0.5], size: [3, 6], up: [200, 500] });
    sfx('chime');
  },
};

// ---------- channelled skills ----------
const CHANNEL = {
  spin(g, id, sheet, skin) {
    const p = g.player, R = CYCLONE_R * radiusOf(sheet.area);
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y;
      if (Math.hypot(dx, dy) < R + e.r) strike(g, id, e, dx, dy, 60);
    }
    burst(g.ps, p.x + Math.cos(p.spin) * R, p.y + Math.sin(p.spin) * R, { n: 3, kind: 'spark', color: skin.primary, speed: [100, 300], life: [0.1, 0.3], size: [3, 5], angle: p.spin + 1.6, spread: 0.8 });
    sfx('saw', { vol: 0.5 });
  },

  jet(g, id, sheet, skin) {
    const p = g.player, def = SKILLS[id], aim = aimAngle(g), R = def.range * radiusOf(sheet.area);
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (d > R + e.r) continue;
      let da = Math.atan2(dy, dx) - aim;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > def.arc + e.r / Math.max(d, 1)) continue;
      const hit = skillHit(g, id, e);
      hitEnemy(g, e, hit, { sheet: { ...sheet, igniteChance: Math.min(100, sheet.igniteChance + (def.ignite || 0)) }, quiet: true });
    }
    const mx = p.x + Math.cos(aim) * 30, my = p.y + Math.sin(aim) * 30;
    burst(g.ps, mx, my, { n: 7, kind: 'glow', colors: [skin.secondary, skin.primary, '#fff2b3'], speed: [R * 1.6, R * 3], life: [0.22, 0.4], size: [9, 20], drag: 1.6, angle: aim, spread: def.arc * 1.7, z: 34 });
    if (Math.random() < 0.3) burst(g.ps, mx + Math.cos(aim) * R * 0.6, my + Math.sin(aim) * R * 0.6, { n: 1, kind: 'smoke', speed: [20, 80], life: [0.4, 0.7], size: [18, 30], drag: 2 });
    sfx('dash', { vol: 0.35 });
  },
};

function channel(g, id, dt) {
  const p = g.player, def = SKILLS[id], sheet = p.skillSheets[id];
  if (p.dash) return false;
  p.tickT -= dt;
  if (def.type === 'spin') p.spin += dt * 24;
  if (p.tickT > 0) return true;
  if (!spend(g, Math.max(1, Math.round(def.cost * sheet.costMult)), sheet)) return false;
  p.tickT = def.castTime / sheet.speed;
  p.castAnim = 0.06;
  p.castType = def.type;
  CHANNEL[def.type](g, id, sheet, skinOf(p.skin));
  return true;
}

// ---------- projectiles ----------
function removeAt(list, i) { list[i] = list[list.length - 1]; list.pop(); }

export function updateProjectiles(g, dt) {
  const L = g.level, skin = skinOf(g.player.skin);
  for (let i = g.proj.length - 1; i >= 0; i--) {
    const pr = g.proj[i];
    pr.life -= dt;
    let dead = pr.life <= 0;
    if (pr.kind === 'saw') dead = updateSaw(g, pr, dt) || dead;
    else if (pr.kind === 'orb') dead = updateOrb(g, pr, dt, skin) || dead;
    else {
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (solid(L, pr.x, pr.y)) {
        dead = true;
        burst(g.ps, pr.x, pr.y, { n: 4, kind: 'spark', color: skin.primary, speed: [80, 260], life: [0.1, 0.25], size: [2, 4] });
      } else dead = rivetCollide(g, pr) || dead;
    }
    if (dead) removeAt(g.proj, i);
  }
}

function rivetCollide(g, pr) {
  for (const e of g.enemies) {
    if (e.dead || pr.hit.includes(e)) continue;
    const rr = pr.r + e.r;
    if ((e.x - pr.x) ** 2 + (e.y - pr.y) ** 2 > rr * rr) continue;
    const sp = Math.hypot(pr.vx, pr.vy) || 1;
    strike(g, pr.skill, e, pr.vx, pr.vy, 90);
    pr.hit.push(e);
    if (pr.chain > 0) {
      const next = nearestEnemy(g, e.x, e.y, 300, pr.hit);
      if (next) {
        const a = Math.atan2(next.y - e.y, next.x - e.x);
        pr.chain--; pr.x = e.x; pr.y = e.y;
        pr.vx = Math.cos(a) * sp; pr.vy = Math.sin(a) * sp;
        pr.life = Math.max(pr.life, 0.4);
        return false;
      }
    }
    if (pr.pierce > 0) { pr.pierce--; continue; }
    return true;
  }
  return false;
}

function updateSaw(g, pr, dt) {
  const L = g.level, p = g.player;
  pr.t += dt;
  pr.rot += dt * 26;
  if (pr.t < 0.55) {
    const drag = Math.max(0, 1 - 1.6 * dt);
    pr.vx *= drag; pr.vy *= drag;
    if (solid(L, pr.x + pr.vx * dt, pr.y)) { pr.vx = -pr.vx; pr.bounces--; shake(g, 0.04); }
    if (solid(L, pr.x, pr.y + pr.vy * dt)) { pr.vy = -pr.vy; pr.bounces--; }
    if (pr.bounces < 0) pr.t = 0.55;
  } else {
    const dx = p.x - pr.x, dy = p.y - pr.y, d = Math.hypot(dx, dy) || 1;
    if (d < 30) return true;
    pr.vx = (dx / d) * 700; pr.vy = (dy / d) * 700;
  }
  pr.x += pr.vx * dt; pr.y += pr.vy * dt;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const rr = pr.r + e.r;
    if ((e.x - pr.x) ** 2 + (e.y - pr.y) ** 2 > rr * rr) continue;
    if (g.time - (pr.hitT.get(e) ?? -9) < 0.25) continue;
    pr.hitT.set(e, g.time);
    strike(g, pr.skill, e, pr.vx, pr.vy, 50);
  }
  return false;
}

function updateOrb(g, pr, dt, skin) {
  pr.x += pr.vx * dt; pr.y += pr.vy * dt;
  if (solid(g.level, pr.x, pr.y)) return true;
  pr.zapT -= dt;
  if (pr.zapT > 0) return false;
  pr.zapT = 0.22;
  const R = 130 * radiusOf(g.player.skillSheets[pr.skill].area);
  const near = g.enemies
    .filter(e => !e.dead && Math.hypot(e.x - pr.x, e.y - pr.y) < R + e.r)
    .sort((a, b) => Math.hypot(a.x - pr.x, a.y - pr.y) - Math.hypot(b.x - pr.x, b.y - pr.y))
    .slice(0, 3);
  for (const e of near) { boltFx(g, pr.x, pr.y, e.x, e.y, skin.accent, 2); strike(g, pr.skill, e, 0, 0, 0, true); }
  if (near.length) sfx('zap', { vol: 0.4 });
  return false;
}

// ---------- constructs ----------
function detonate(g, m) {
  const sheet = g.player.skillSheets[m.skill], R = 115 * radiusOf(sheet.area);
  explode(g, m.x, m.y, R, g.player.skin, 0.9);
  blast(g, m.skill, m.x, m.y, R, 280);
}

function nearestAwake(g, x, y, range) {
  let target = null, bd = range * range;
  for (const e of g.enemies) {
    if (e.dead || !e.awake) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bd && hasLOS(g.level, x, y, e.x, e.y)) { bd = d; target = e; }
  }
  return target;
}

function walkTo(g, s, x, y, speed, dt) {
  const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, speed * dt);
  if (!solid(g.level, s.x + (dx / d) * v, s.y + (dy / d) * v)) { s.x += (dx / d) * v; s.y += (dy / d) * v; }
  s.walk += v * 0.08;
  s.moving = v > 0.5;
}

/** A hound runs its quarry down and bites; it comes back to heel when nothing is near. */
function updateHound(g, s, sheet, dt) {
  const p = g.player, target = nearestAwake(g, s.x, s.y, HOUND.leash);
  if (!target) { if (Math.hypot(p.x - s.x, p.y - s.y) > FOLLOW_DIST) walkTo(g, s, p.x, p.y, HOUND.speed, dt); else s.moving = false; return; }
  s.ang = Math.atan2(target.y - s.y, target.x - s.x);
  if (Math.hypot(target.x - s.x, target.y - s.y) > HOUND.reach + target.r) { walkTo(g, s, target.x, target.y, HOUND.speed, dt); return; }
  s.moving = false;
  if (s.atk > 0) return;
  s.atk = HOUND.bite / clamp(sheet.speed, 0.3, 5);
  s.biteT = 0.2;
  strike(g, s.skill, target, Math.cos(s.ang), Math.sin(s.ang), 60);
}

/** Posted and following constructs throw the skill's projectiles at whatever they can see. */
function updateShooter(g, s, sheet, dt) {
  const p = g.player;
  if (s.mode === 'follow' && Math.hypot(p.x - s.x, p.y - s.y) > FOLLOW_DIST) walkTo(g, s, p.x, p.y, 230, dt); else s.moving = false;
  if (s.atk > 0) return;
  const target = nearestAwake(g, s.x, s.y, 480);
  if (!target) { s.atk = 0.15; return; }
  s.ang = Math.atan2(target.y - s.y, target.x - s.x);
  s.atk = 0.5 / clamp(sheet.speed, 0.3, 5);
  s.biteT = 0.2;
  fireRivets(g, s.skill, s.x + Math.cos(s.ang) * 14, s.y + Math.sin(s.ang) * 14, s.ang, sheet);
  sfx('shoot', { vol: 0.5 });
}

/** Summoned allies (shades, hounds) and traps. */
export function updateSentries(g, dt) {
  for (let i = g.sentries.length - 1; i >= 0; i--) {
    const s = g.sentries[i], sheet = g.player.skillSheets[s.skill];
    s.t -= dt; s.atk -= dt; s.biteT = (s.biteT || 0) - dt;
    if (s.t <= 0 || !sheet) { g.sentries.splice(i, 1); continue; }
    if (s.mode === 'chase') updateHound(g, s, sheet, dt); else updateShooter(g, s, sheet, dt);
  }
  if (!g.mines) g.mines = [];
  for (let i = g.mines.length - 1; i >= 0; i--) {
    const m = g.mines[i];
    m.arm -= dt; m.life -= dt;
    let trip = m.life <= 0;
    if (!trip && m.arm <= 0) {
      for (const e of g.enemies) if (!e.dead && Math.hypot(e.x - m.x, e.y - m.y) < MINE_TRIGGER + e.r) { trip = true; break; }
    }
    if (trip) { g.mines.splice(i, 1); detonate(g, m); }
  }
}
