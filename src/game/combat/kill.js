// Monster deaths: rewards, the player's on-kill effects (heralds, charges, Ignite spread), loot
// and the 'kill' event. Boss deaths and zone guardians open the way on.
import { rand } from '../../core/util.js';
import { sfx } from '../../core/audio.js';
import { radiusOf } from '../../systems/stats.js';
import { skillMult } from '../../systems/damage.js';
import { rollItem } from '../../systems/loot.js';
import { HOSTILE } from '../../data/skins.js';
import { addFx, boltFx, explode, hitstop, shake, skinOf, stampDecal } from '../../fx/effects.js';
import { burst } from '../../fx/particles.js';
import { dropItem, dropMonsterCurrency } from '../drops.js';
import { onEnemyKilled } from '../leagues/index.js';
import { noteKill } from '../conditions.js';
import { onZoneCleared, rollThreadDrop } from '../progress.js';
import { applyBurn, applyShock } from './ailments.js';
import { gainCharge } from './charges.js';
import { hitEnemy } from './hit.js';
import { onMonsterDeath } from './monsterMods.js';
import { emitEvent, flatHit, listening, roll, schedule } from './shared.js';
import { gainXp } from './xp.js';

const SPREAD_R = 130;

function deathFx(g, e, big) {
  burst(g.ps, e.x, e.y, { n: big ? 16 : 6, kind: 'shard', color: e.def.color, speed: [90, 380], life: [0.5, 1.1], size: [4, big ? 12 : 8], drag: 3 });
  burst(g.ps, e.x, e.y, { n: 6, kind: 'spark', colors: ['#ffd9a0', '#ffffff'], speed: [100, 340], life: [0.15, 0.4], size: [3, 5], drag: 4 });
  stampDecal(g, e.x, e.y, e.r * 1.8, HOSTILE);
  sfx('thump');
  shake(g, big ? 0.35 : 0.05);
  if (big) hitstop(g, 0.07);
}

function rewardPlayer(g, e) {
  const p = g.player, s = p.sheet;
  if (e.xp > 0) gainXp(g, e.xp);
  if (!p.dead) {
    p.life = Math.min(s.maxLife, p.life + s.lifeOnKill);
    p.mana = Math.min(p.manaCap, p.mana + s.manaOnKill);
  }
  if (s.charges && roll(s.charges.furyOnKill)) gainCharge(g, 'fury');
  const f = p.flasks, cap = s.flask ? s.flask.max : 3;
  f.prog += (e.rarity === 'normal' ? 1 : e.rarity === 'magic' ? 3 : 10) * (s.flask ? s.flask.charges : 1);
  while (f.prog >= 10) { f.prog -= 10; f.life = Math.min(cap, f.life + 1); f.mana = Math.min(cap, f.mana + 1); }
}

/** Heralds, corpse explosions and spreading Ignites set off by the death at (x, y). */
function onKillEffects(g, e) {
  const p = g.player, s = p.sheet, { x, y, maxLife } = e;
  if (p.heralds.bronze) schedule(g, rand(0.07, 0.14), () => heraldBlast(g, x, y, maxLife));
  if (p.heralds.storm) for (let i = 0; i < 3; i++) schedule(g, 0.12 + i * 0.16, () => stormStrike(g, x, y));
  if (p.heralds.cinder) schedule(g, 0.05, () => cinderWave(g, x, y, maxLife));
  if (!p.heralds.bronze && roll(s.corpseExplode)) schedule(g, rand(0.07, 0.14), () => heraldBlast(g, x, y, maxLife));
  if (e.bleed && e.bleed.t > 0 && s.flags && s.flags.flagBleedExplode) schedule(g, 0.05, () => bloodBurst(g, x, y, maxLife));
  if (e.burn && e.burn.t > 0 && s.igniteSpread) {
    const dps = e.burn.dps;
    for (const o of g.enemies) if (!o.dead && o !== e && Math.hypot(o.x - x, o.y - y) < SPREAD_R + o.r) applyBurn(o, dps);
  }
}

export function killEnemy(g, e) {
  if (e.dead) return;
  e.dead = true;
  g.kills++;
  noteKill(g);
  deathFx(g, e, e.rarity === 'rare' || e.rarity === 'boss');
  rewardPlayer(g, e);
  if (!e.noLoot) dropLoot(g, e);
  onEnemyKilled(g, e);
  onMonsterDeath(g, e);
  if (e.def.ai === 'boss') bossDeath(g, e);
  else if (e.guardian) zoneCleared(g, e);
  onKillEffects(g, e);
  if (listening(g, 'kill')) emitEvent(g, 'kill', { source: e.lastSource || 'player', target: e, skillId: e.lastSkill || null });
}

function heraldBlast(g, x, y, maxLife) {
  const p = g.player, s = p.sheet;
  const R = 110 * radiusOf(s.heraldArea);
  const dmg = (maxLife * 0.12 + 5 * skillMult(p.level)) * (1 + (s.heraldInc + s.inc.phys) / 100) * s.heraldMore;
  explode(g, x, y, R, p.skin, 1);
  for (const e of g.enemies) {
    if (e.dead) continue;
    const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
    if (d > R + e.r) continue;
    hitEnemy(g, e, flatHit('phys', dmg * rand(0.9, 1.1)), { quiet: true, source: 'herald', kx: (dx / (d || 1)) * 220, ky: (dy / (d || 1)) * 220 });
  }
}

/** A bleeding corpse bursts for 10% of its maximum Life as physical damage (a unique's rule). */
function bloodBurst(g, x, y, maxLife) {
  const R = 110;
  burst(g.ps, x, y, { n: 12, kind: 'spark', colors: ['#c22f2f', '#ff8a7a'], speed: [120, 360], life: [0.2, 0.5], size: [3, 6], drag: 3 });
  for (const e of g.enemies) {
    if (!e.dead && Math.hypot(e.x - x, e.y - y) < R + e.r) hitEnemy(g, e, flatHit('phys', maxLife * 0.1), { quiet: true, source: 'player' });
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
  if (Math.random() < 0.3) applyShock(e);
  hitEnemy(g, e, flatHit('lightning', dmg * rand(0.8, 1.2)), { quiet: true, source: 'herald' });
}

function cinderWave(g, x, y, maxLife) {
  const p = g.player, s = p.sheet, skin = skinOf(p.skin);
  const R = 125 * radiusOf(s.heraldArea);
  const dps = (maxLife * 0.05 + 3 * skillMult(p.level)) * (1 + (s.heraldInc + s.inc.fire) / 100) * s.heraldMore * s.igniteMult;
  addFx(g, { kind: 'ring', dur: 0.5, x, y, r0: 10, r1: R, color: skin.secondary, width: 7, style: 'smooth', rot: 0, spin: 0 });
  burst(g.ps, x, y, { n: 14, kind: 'glow', colors: [skin.secondary, skin.primary], speed: [R * 1.2, R * 2.6], life: [0.3, 0.6], size: [8, 16], drag: 3 });
  for (const e of g.enemies) {
    if (!e.dead && Math.hypot(e.x - x, e.y - y) < R + e.r) { applyBurn(e, dps, 3); e.awake = true; e.lastSource = 'herald'; }
  }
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

const LOOT = { normal: [1, 0.1, 0], magic: [1, 0.5, 60], rare: [3, 0.8, 160], boss: [7, 1, 260] };

function dropLoot(g, e) {
  const p = g.player;
  const cfg = LOOT[e.rarity];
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
