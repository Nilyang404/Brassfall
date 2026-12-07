// Projectile family: straight shafts in a fan, returning discs, slow zapping orbs and the
// chaining arc. Flying projectiles are updated in ../projectiles.js.
//   projectile  { proj = 1, pierce, projLife, speed = 920 }  — `proj` extra shafts fan out
//   boomerang   { proj = 1, speed = 620 }  — flies out, rebounds from walls and returns
//   orb         { speed = 230, zap = 130 } — drifts forward zapping up to 3 enemies near it
//   arc         { range = 580, jumps = 3 } — leaps from the target to nearby enemies
import { TAU, rand } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { boltFx, skinOf } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { hasLOS } from '../../world.js';
import { nearestEnemy, schedule, strike } from '../hits.js';
import { FLAG_FORK, flagOn } from '../flags.js';

const PROJ_LIFE = 0.85;
const MAX_PROJ = 600; // hard cap on live projectiles, so triggers can never flood a frame

/** Forks of a shaft: the support's grant, or the unique flag for bow skills. */
const forkOf = (caster, skill) => (caster.grants && caster.grants.fork) || (flagOn(caster.sheet, 'flagArrowsFork') && skill.tags.includes('bow') ? FLAG_FORK : 0);

/** A projectile carries its caster (a snapshot), so a totem's arrows hit with the totem's stats. */
const shot = (g, caster, skill, fields) => {
  if (g.proj.length >= MAX_PROJ) return;
  g.proj.push({ skill: skill.id, caster, hit: [], ...fields });
};

/** Fire a skill's straight-flying projectiles (arrows, thrown spears, a thrust's reach) in a fan. */
export function fireShafts(g, caster, skill, x, y, ang) {
  const sheet = caster.sheet, n = (skill.proj || 1) + sheet.projectiles;
  const spread = fanStep(skill, n), sp = (skill.speed || 920) * sheet.projSpeed;
  // a skill with a `range` flies that far at its base speed, whatever the projectile speed
  const life = skill.range ? skill.range / (skill.speed || 920) : skill.projLife || PROJ_LIFE;
  const gr = caster.grants || {}, rank = gr.parallel || 0; // Massed Ranks: side by side, `rank` apart
  for (let i = 0; i < n; i++) {
    const off = i - (n - 1) / 2, a = rank ? ang : ang + off * spread;
    const sx = x - Math.sin(ang) * off * rank, sy = y + Math.cos(ang) * off * rank;
    shot(g, caster, skill, {
      kind: 'shaft', fresh: caster.kind !== 'player', x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, life,
      pierce: sheet.pierce + (skill.pierce || 0), chain: sheet.chain, fork: forkOf(caster, skill),
      returns: flagOn(sheet, 'flagProjectilesReturn') || !!gr.returning, home: caster.entity, // Nostos: gr.returning
      ...shaftExtras(skill, a),
    });
  }
}

/** Angle between neighbouring shafts: a skill's `fan` (total spread) or the default narrow fan. */
function fanStep(skill, n) {
  if (skill.fan && n > 1) return skill.fan / Math.max(2, n - 1);
  return Math.min(skill.proj ? 0.17 : 0.13, 0.8 / n);
}

/** Optional per-skill shaft fields (see data/skills/active/ranged.js): hook, noHit, distance bonus. */
function shaftExtras(skill, ang) {
  const out = {};
  if (skill.hook) { out.hook = skill.hook; out.ang0 = ang; }
  if (skill.noHit) out.noHit = true;
  if (skill.distMore) { out.distMore = skill.distMore; out.distFull = skill.distFull || 600; out.travel = 0; }
  return out;
}

export const PROJECTILE = {
  projectile(g, caster, skill, aim) {
    const off = caster.kind === 'player' ? 20 : 0; // a totem may stand right on its target
    const mx = caster.x + Math.cos(aim.ang) * off, my = caster.y + Math.sin(aim.ang) * off;
    fireShafts(g, caster, skill, mx, my, aim.ang);
    burst(g.ps, mx, my, { n: 4, kind: 'spark', color: skinOf(g.player.skin).primary, speed: [150, 400], life: [0.08, 0.2], size: [3, 5], angle: aim.ang, spread: 0.8 });
    sfx('shoot', { vol: caster.kind === 'player' ? 1 : 0.5 });
  },

  boomerang(g, caster, skill, aim) {
    const sheet = caster.sheet, n = (skill.proj || 1) + sheet.projectiles;
    for (let i = 0; i < n; i++) {
      const a = aim.ang + (i - (n - 1) / 2) * 0.3, sp = (skill.speed || 620) * sheet.projSpeed;
      shot(g, caster, skill, {
        kind: 'disc', x: caster.x + Math.cos(aim.ang) * 20, y: caster.y + Math.sin(aim.ang) * 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 17 * radiusOf(sheet.area), life: 3, t: 0, bounces: 2 + sheet.chain, hitT: new Map(), rot: 0, home: caster.entity || null,
      });
    }
    sfx('saw'); // sound id owned by core/audio; rename listed in docs/SKILLS.md
  },

  orb(g, caster, skill, aim) {
    const sheet = caster.sheet, n = 1 + sheet.projectiles;
    for (let i = 0; i < n; i++) {
      const a = aim.ang + (i - (n - 1) / 2) * 0.35, sp = (skill.speed || 230) * sheet.projSpeed;
      shot(g, caster, skill, { kind: 'orb', x: caster.x + Math.cos(a) * 24, y: caster.y + Math.sin(a) * 24, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 14, life: 2.6 * sheet.duration, zapT: 0.1 });
    }
    sfx('zap', { vol: 0.6 });
  },

  arc(g, caster, skill, aim) {
    const sheet = caster.sheet, skin = skinOf(g.player.skin);
    const mx = caster.x + Math.cos(aim.ang) * 20, my = caster.y + Math.sin(aim.ang) * 20, range = skill.range || 580;
    const cands = g.enemies
      .filter(e => !e.dead && Math.hypot(e.x - caster.x, e.y - caster.y) < range && hasLOS(g.level, caster.x, caster.y, e.x, e.y))
      .map(e => ({ e, d: Math.hypot(e.x - aim.x, e.y - aim.y) }))
      .filter(c => c.d < 280)
      .sort((a, b) => a.d - b.d)
      .slice(0, 1 + sheet.projectiles);
    sfx('zap');
    if (!cands.length) { boltFx(g, mx, my, caster.x + Math.cos(aim.ang) * 300, caster.y + Math.sin(aim.ang) * 300, skin.accent, 2); return; }
    const jump = 230 * radiusOf(sheet.area), struck = [];
    const leap = (fx, fy, e, left) => {
      if (e.dead) return;
      struck.push(e);
      boltFx(g, fx, fy, e.x, e.y, skin.accent, 3);
      const ex = e.x, ey = e.y;
      strike(g, caster, skill, e);
      if (left <= 0) return;
      schedule(g, 0.06, () => { const next = nearestEnemy(g, ex, ey, jump, struck); if (next) leap(ex, ey, next, left - 1); });
    };
    for (const c of cands) leap(mx, my, c.e, (skill.jumps ?? 3) + sheet.chain);
  },
};

/** A random point around a target, used by area skills that scatter. */
export const scatter = (x, y, R) => { const a = rand(TAU), d = Math.sqrt(Math.random()) * R; return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }; };
