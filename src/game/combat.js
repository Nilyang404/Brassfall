// Damage application, kills, heralds, loot drops and experience.
import { rand } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { mitigate, skillMult, xpToNext } from '../systems/damage.js';
import { radiusOf } from '../systems/stats.js';
import { rollItem } from '../systems/loot.js';
import { HOSTILE } from '../data/skins.js';
import { addFx, boltFx, explode, floatText, hitSpark, hitstop, shake, skinOf, stampDecal } from '../fx/effects.js';
import { burst } from '../fx/particles.js';
import { recompute } from './state.js';
import { dropItem, dropMonsterCurrency } from './drops.js';
import { onEnemyKilled } from './leagues/index.js';
import { noteHurt, noteKill } from './conditions.js';
import { onZoneCleared, rollThreadDrop } from './progress.js';
import { addRunDeath } from '../systems/ladder.js';

export function schedule(g, delay, fn) { g.timers.push({ t: delay, fn }); }

const fmt = v => (v >= 10000 ? `${(v / 1000).toFixed(1)}k` : String(Math.max(1, Math.round(v))));
const flatHit = (type, dmg) => ({ phys: 0, fire: 0, lightning: 0, cold: 0, styx: 0, [type]: dmg, total: dmg, crit: false });

const CHILL_TIME = 3, WITHER_TIME = 4, WITHER_RATE = 0.3, WITHER_TAKEN = 1.1, DIVINE_RESIST = 0.25;
const HIT_COLOR = { phys: '#ffffff', fire: '#ffa25a', lightning: '#8fe0ff', cold: '#bfe4ff', styx: '#5fe0c8' };

/** The damage type that makes up most of a hit. */
function mainType(hit) {
  let best = 'phys';
  for (const t of Object.keys(HIT_COLOR)) if (hit[t] > hit[best]) best = t;
  return best;
}

/** Styx damage Withers: a stacking-by-strength rot, and the victim takes more damage. */
export function applyWither(e, dps, dur = WITHER_TIME) {
  if (!e.wither || dps >= e.wither.dps) e.wither = { dps, t: dur };
  else e.wither.t = Math.max(e.wither.t, dur * 0.5);
}

export function applyBurn(e, dps, dur) {
  if (!e.burn || dps >= e.burn.dps) e.burn = { dps, t: dur };
  else e.burn.t = Math.max(e.burn.t, dur * 0.5);
}

/**
 * Apply a rolled hit to an enemy.
 * o: { sheet, kx, ky, quiet } — sheet enables ailments/leech; kx/ky is knockback.
 */
export function hitEnemy(g, e, hit, o = {}) {
  if (e.dead || e.invuln || hit.total <= 0) return;
  const p = g.player;
  // the gods shrug off everything but the river they swore by
  const raw = e.divine ? hit.total - (hit.total - (hit.styx || 0)) * DIVINE_RESIST : hit.total;
  const dmg = raw * (e.shock > 0 ? p.sheet.shockEffect : 1) * (e.wither ? WITHER_TAKEN : 1);
  e.life -= dmg;
  if (hit.cold > 0) e.chill = CHILL_TIME;
  if (hit.styx > 0) applyWither(e, hit.styx * WITHER_RATE);
  e.flash = 0.1;
  e.awake = true;
  if (o.sheet) {
    if (hit.fire > 0 && Math.random() * 100 < o.sheet.igniteChance) applyBurn(e, hit.fire * 0.4 * o.sheet.igniteMult, 3);
    if (hit.lightning > 0 && Math.random() * 100 < o.sheet.shockChance) e.shock = 4;
    if (!p.dead) {
      p.life = Math.min(p.sheet.maxLife, p.life + dmg * o.sheet.leech / 100 + o.sheet.lifeOnHit);
      p.mana = Math.min(p.manaCap, p.mana + o.sheet.manaOnHit);
    }
  }
  if (o.kx !== undefined && e.def.ai !== 'boss') {
    const mass = e.r / 13;
    e.kx += o.kx / mass; e.ky += o.ky / mass;
  }
  if (!o.quiet) {
    hitSpark(g, e.x, e.y, p.skin, hit.crit);
    sfx(hit.crit ? 'crit' : 'hit');
  }
  const color = hit.crit ? '#ffe169' : HIT_COLOR[mainType(hit)];
  floatText(g, e.x, e.y - e.r, fmt(dmg) + (hit.crit ? '!' : ''), color, hit.crit ? 22 : 14);
  if (hit.crit && !o.quiet) hitstop(g, 0.03);
  const culled = o.sheet && e.def.ai !== 'boss' && e.life > 0 && (e.life / e.maxLife) * 100 < o.sheet.cull;
  if (e.life <= 0 || culled) killEnemy(g, e);
}

export function killEnemy(g, e) {
  if (e.dead) return;
  e.dead = true;
  g.kills++;
  noteKill(g);
  const p = g.player, s = p.sheet;
  const big = e.rarity === 'rare' || e.rarity === 'boss';

  burst(g.ps, e.x, e.y, { n: big ? 16 : 6, kind: 'shard', color: e.def.color, speed: [90, 380], life: [0.5, 1.1], size: [4, big ? 12 : 8], drag: 3 });
  burst(g.ps, e.x, e.y, { n: 6, kind: 'spark', colors: ['#ffd9a0', '#ffffff'], speed: [100, 340], life: [0.15, 0.4], size: [3, 5], drag: 4 });
  stampDecal(g, e.x, e.y, e.r * 1.8, HOSTILE);
  sfx('thump');
  shake(g, big ? 0.35 : 0.05);
  if (big) hitstop(g, 0.07);

  if (e.xp > 0) gainXp(g, e.xp);
  if (!p.dead) {
    p.life = Math.min(s.maxLife, p.life + s.lifeOnKill);
    p.mana = Math.min(p.manaCap, p.mana + s.manaOnKill);
  }
  const f = p.flasks;
  f.prog += e.rarity === 'normal' ? 1 : e.rarity === 'magic' ? 3 : 10;
  while (f.prog >= 10) { f.prog -= 10; f.life = Math.min(3, f.life + 1); f.mana = Math.min(3, f.mana + 1); }

  if (!e.noLoot) dropLoot(g, e);
  onEnemyKilled(g, e);
  if (e.mods.includes('volatile')) volatileBlast(g, e.x, e.y, e.dmg);
  if (e.def.ai === 'boss') bossDeath(g, e);
  else if (e.guardian) zoneCleared(g, e);

  const { x, y, maxLife } = e;
  if (p.heralds.gear) schedule(g, rand(0.07, 0.14), () => heraldBlast(g, x, y, maxLife));
  if (p.heralds.storm) for (let i = 0; i < 3; i++) schedule(g, 0.12 + i * 0.16, () => stormStrike(g, x, y));
  if (p.heralds.cinder) schedule(g, 0.05, () => cinderWave(g, x, y, maxLife));
  if (!p.heralds.gear && Math.random() * 100 < s.corpseExplode) schedule(g, rand(0.07, 0.14), () => heraldBlast(g, x, y, maxLife));
  if (e.burn && s.igniteSpread) {
    const dps = e.burn.dps;
    for (const o of g.enemies) if (!o.dead && o !== e && Math.hypot(o.x - x, o.y - y) < 130 + o.r) applyBurn(o, dps, 3);
  }
}

function heraldBlast(g, x, y, maxLife) {
  const p = g.player, s = p.sheet;
  const R = 95 * radiusOf(s.heraldArea);
  const dmg = (maxLife * 0.12 + 5 * skillMult(p.level)) * (1 + (s.heraldInc + s.inc.phys) / 100) * s.heraldMore;
  explode(g, x, y, R, p.skin, 1);
  for (const e of g.enemies) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
    if (d > R + e.r) continue;
    hitEnemy(g, e, flatHit('phys', dmg * rand(0.9, 1.1)), { quiet: true, kx: (dx / (d || 1)) * 220, ky: (dy / (d || 1)) * 220 });
  }
}

function stormStrike(g, x, y) {
  const p = g.player, s = p.sheet, skin = skinOf(p.skin);
  const near = g.enemies.filter(e => !e.dead && e.awake && Math.hypot(e.x - x, e.y - y) < 380);
  if (!near.length) return;
  const e = near[Math.floor(Math.random() * near.length)];
  const dmg = 11 * skillMult(p.level) * (1 + (s.heraldInc + s.inc.lightning) / 100) * s.heraldMore;
  boltFx(g, e.x + rand(-70, 70), e.y - 620, e.x, e.y, skin.accent, 4);
  addFx(g, { kind: 'ring', dur: 0.3, x: e.x, y: e.y, r0: 6, r1: 44, color: skin.accent, width: 3, style: 'smooth', rot: 0, spin: 0 });
  addFx(g, { kind: 'flash', dur: 0.16, x: e.x, y: e.y, r: 70, color: skin.accent });
  sfx('zap');
  if (Math.random() < 0.3) e.shock = 4;
  hitEnemy(g, e, flatHit('lightning', dmg * rand(0.8, 1.2)), { quiet: true });
}

function cinderWave(g, x, y, maxLife) {
  const p = g.player, s = p.sheet, skin = skinOf(p.skin);
  const R = 125 * radiusOf(s.heraldArea);
  const dps = (maxLife * 0.05 + 3 * skillMult(p.level)) * (1 + (s.heraldInc + s.inc.fire) / 100) * s.heraldMore * s.igniteMult;
  addFx(g, { kind: 'ring', dur: 0.5, x, y, r0: 10, r1: R, color: skin.secondary, width: 7, style: 'smooth', rot: 0, spin: 0 });
  burst(g.ps, x, y, { n: 14, kind: 'glow', colors: [skin.secondary, skin.primary], speed: [R * 1.2, R * 2.6], life: [0.3, 0.6], size: [8, 16], drag: 3 });
  for (const e of g.enemies) {
    if (!e.dead && Math.hypot(e.x - x, e.y - y) < R + e.r) { applyBurn(e, dps, 3); e.awake = true; }
  }
}

function volatileBlast(g, x, y, dmg) {
  const R = 90;
  addFx(g, { kind: 'tele', dur: 0.9, x, y, r: R, color: HOSTILE.primary });
  schedule(g, 0.9, () => {
    explode(g, x, y, R, HOSTILE, 0.9);
    const p = g.player;
    if (Math.hypot(p.x - x, p.y - y) < R + p.r) hurtPlayer(g, dmg * 1.6, 'fire');
  });
}

function bossDeath(g, e) {
  const skin = g.player.skin;
  for (let i = 0; i < 9; i++) {
    schedule(g, i * 0.13, () => explode(g, e.x + rand(-90, 90), e.y + rand(-90, 90), rand(70, 130), skin, 1.2));
  }
  hitstop(g, 0.25);
  shake(g, 1);
  for (const o of g.enemies) if (o.summoner === e && !o.dead) { o.dead = true; } // its retinue falls with it
  g.boss = null;
  zoneCleared(g, e);
}

/** The zone's end fight is won: open the way on and hand out what the victory earns. */
function zoneCleared(g, e) {
  g.portal = { x: e.x, y: e.y, t: 0 };
  sfx('portal');
  onZoneCleared(g, e);
}

function dropLoot(g, e) {
  const p = g.player;
  const cfg = { normal: [1, 0.1, 0], magic: [1, 0.5, 60], rare: [3, 0.8, 160], boss: [7, 1, 260] }[e.rarity];
  const bonus = g.zone && g.zone.thread ? g.zone.thread.reward : 0; // a thread's modifiers pay in rarity
  for (let i = 0; i < cfg[0]; i++) {
    if (Math.random() > cfg[1]) continue;
    const forced = e.rarity === 'boss' && i < 2 ? 'rare' : undefined;
    const item = rollItem(g.depth, { rarityBonus: p.sheet.rarity + cfg[2] + bonus, rarity: forced });
    dropItem(g, e.x, e.y, item);
  }
  dropMonsterCurrency(g, e);
  rollThreadDrop(g, e);
}

export function gainXp(g, amount) {
  const p = g.player;
  p.xp += amount;
  let leveled = false;
  while (p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    leveled = true;
  }
  if (!leveled) return;
  recompute(p);
  if (!p.dead) { p.life = p.sheet.maxLife; p.mana = p.manaCap; }
  const skin = skinOf(p.skin);
  addFx(g, { kind: 'ring', dur: 0.8, x: p.x, y: p.y, r0: 20, r1: 260, color: skin.accent, width: 6, style: skin.ring, rot: 0, spin: 1.5 });
  addFx(g, { kind: 'flash', dur: 0.5, x: p.x, y: p.y, r: 200, color: skin.accent });
  floatText(g, p.x, p.y - 40, t('LEVEL {n}', { n: p.level }), '#fff2b3', 24);
  sfx('levelup');
  g.toasts.push(t('Level {n} — passive point gained [P]', { n: p.level }));
  g.dirty = true;
}

export function hurtPlayer(g, amount, type = 'phys') {
  const p = g.player;
  if (p.dead || p.iframes > 0) return;
  if (Math.random() * 100 < p.sheet.dodge) { floatText(g, p.x, p.y - 24, t('Dodge'), '#b8f4ff', 15); p.iframes = 0.1; return; }
  const dmg = mitigate(amount, type, p.sheet) * p.sheet.takenMore;
  noteHurt(g);
  p.life -= dmg;
  if (type === 'cold') p.chillT = 2;
  p.iframes = 0.12;
  const severity = Math.min(1, 0.15 + (dmg / p.sheet.maxLife) * 4);
  g.hurtFlash = Math.max(g.hurtFlash, severity);
  shake(g, 0.1 + severity * 0.3);
  sfx('hurt');
  floatText(g, p.x, p.y - 24, `-${fmt(dmg)}`, '#ff5a5a', 16);
  burst(g.ps, p.x, p.y, { n: 8, kind: 'spark', colors: ['#ff5a5a', '#ffb0a0'], speed: [100, 320], life: [0.2, 0.4], size: [3, 5], drag: 4 });
  if (p.life <= 0) {
    p.life = 0;
    p.dead = true;
    g.state = 'dead';
    g.deaths++;
    p.run = addRunDeath(p.run);
    explode(g, p.x, p.y, 120, HOSTILE, 1.5);
    hitstop(g, 0.3);
    sfx('death');
  }
}
