// Buff family: skills that change the fight rather than deal the damage.
//   buff   { buff: mods, duration }       — a timed modifier bundle on the player (warcries, vows)
//   curse  { debuff: { moreTaken, slow, res, chill }, radius, range, duration } — curses enemies in an area
//   blink  { range = 320 }                — the player steps to the aim point (movement)
import { TAU, rand } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { addFx, skinOf } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { openPointNear } from '../../world.js';
import { recompute } from '../../state.js';
import { aimPoint } from '../hits.js';
import { applyCurse } from '../curses.js';

const SELF = { player: true, trigger: true };
const MAX_ZONES = 8;

/**
 * Remember where a curse was laid, for the ground glyph the renderer draws (g.curseZones:
 * { skill, x, y, r, born, until, level }). Only the newest few in the current level are kept.
 */
function markZone(g, skill, at, r, dur) {
  const keep = (g.curseZones || []).filter(z => z.level === g.level && z.until > g.time);
  g.curseZones = [...keep, { skill: skill.id, x: at.x, y: at.y, r, born: g.time, until: g.time + dur, level: g.level }].slice(-MAX_ZONES);
}

export const BUFFS = {
  buff(g, caster, skill) {
    if (caster.repeat > 0 || !SELF[caster.kind]) return; // a repeat or a totem does not stack the buff
    const p = g.player, skin = skinOf(p.skin);
    p.buffs = [...p.buffs.filter(b => b.id !== skill.id), { id: skill.id, t: (skill.duration || 6) * caster.sheet.duration, mods: skill.buff }];
    recompute(p);
    addFx(g, { kind: 'ring', dur: 0.6, x: caster.x, y: caster.y, r0: 10, r1: 130, color: skin.accent, width: 5, style: skin.ring, rot: 0, spin: 5 });
    addFx(g, { kind: 'flash', dur: 0.3, x: caster.x, y: caster.y, r: 110, color: skin.accent });
    burst(g.ps, caster.x, caster.y, { n: 12, kind: 'spark', color: skin.accent, speed: [120, 380], life: [0.2, 0.5], size: [3, 6], up: [200, 500] });
    sfx('chime');
  },

  curse(g, caster, skill, aim) {
    if (caster.repeat > 0) return;
    const sheet = caster.sheet, skin = skinOf(g.player.skin), t = aimPoint(caster, aim, skill.range || 560);
    const R = (skill.radius || 170) * radiusOf(sheet.area), dur = (skill.duration || 8) * sheet.duration;
    let n = 0;
    for (const e of g.enemies) {
      if (e.dead || Math.hypot(e.x - t.x, e.y - t.y) > R + e.r) continue;
      applyCurse(g, e, skill, sheet, dur);
      n++;
    }
    markZone(g, skill, t, R, dur);
    addFx(g, { kind: 'ring', dur: 0.5, x: t.x, y: t.y, r0: R * 0.2, r1: R, color: skin.secondary, width: 4, style: 'smooth', rot: rand(TAU), spin: -2 });
    addFx(g, { kind: 'allySigil', dur: 0.75, x: t.x, y: t.y, r: R, skill: skill.id, seed: rand(1000) }); // render3d/vfxSkills/allies.js
    sfx(n ? 'chime' : 'deny', { vol: 0.5 });
  },

  blink(g, caster, skill, aim) {
    if (caster.kind !== 'player') return;
    const p = g.player, t = aimPoint(caster, aim, skill.range || 320), spot = openPointNear(g.level, t.x, t.y);
    if (!spot) return;
    const skin = skinOf(p.skin);
    addFx(g, { kind: 'ghost', dur: 0.3, x: p.x, y: p.y, color: skin.primary });
    p.x = spot.x; p.y = spot.y; p.iframes = Math.max(p.iframes || 0, 0.2);
    addFx(g, { kind: 'ring', dur: 0.3, x: p.x, y: p.y, r0: 8, r1: 60, color: skin.primary, width: 3, style: skin.ring, rot: 0, spin: 5 });
    sfx('dash');
  },
};
