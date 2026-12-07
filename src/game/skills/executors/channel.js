// Channel family. A channelled skill (`channel: true`) runs one of these every cast time while
// its key is held; a totem runs it on its own interval.
//   spin  { radius = 88 }         — strikes everything around the caster, who keeps walking
//   jet   { range, arc, chillStack?, chillMax = 0.3, jetFx? } — a cone in front of the caster; with
//         `chillStack` each tick deepens the Chill of what it hits (up to `chillMax`); `jetFx` names
//         a drawn effect kind (render3d/vfxSkills) instead of the default spray of motes
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { addFx, skinOf } from '../../../fx/effects.js';
import { applyChill } from '../../combat.js';
import { burst } from '../../../fx/particles.js';
import { angleOff, strike } from '../hits.js';

export const CYCLONE_R = 88;

export const CHANNEL = {
  spin(g, caster, skill) {
    const R = (skill.radius || CYCLONE_R) * radiusOf(caster.sheet.area), skin = skinOf(g.player.skin);
    const spin = caster.kind === 'player' ? g.player.spin : g.time * 24;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - caster.x, dy = e.y - caster.y;
      if (Math.hypot(dx, dy) < R + e.r) strike(g, caster, skill, e, dx, dy, 60);
    }
    burst(g.ps, caster.x + Math.cos(spin) * R, caster.y + Math.sin(spin) * R, { n: 3, kind: 'spark', color: skin.primary, speed: [100, 300], life: [0.1, 0.3], size: [3, 5], angle: spin + 1.6, spread: 0.8 });
    sfx('saw', { vol: 0.5 });
  },

  jet(g, caster, skill, aim) {
    const R = (skill.range || 250) * radiusOf(caster.sheet.area), arc = skill.arc ?? 0.45, skin = skinOf(g.player.skin);
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - caster.x, dy = e.y - caster.y, d = Math.hypot(dx, dy);
      if (d > R + e.r || Math.abs(angleOff(dx, dy, aim.ang)) > arc + e.r / Math.max(d, 1)) continue;
      strike(g, caster, skill, e, 0, 0, 0, true);
      if (skill.chillStack && !e.dead) applyChill(e, Math.min(skill.chillMax ?? 0.3, (e.chill > 0 ? e.chillAmt || 0 : 0) + skill.chillStack));
    }
    if (skill.jetFx) { addFx(g, { kind: skill.jetFx, dur: 0.3, x: caster.x, y: caster.y, ang: aim.ang, r: R, arc, seed: Math.random() * 1000 }); sfx('dash', { vol: 0.3 }); return; }
    const mx = caster.x + Math.cos(aim.ang) * 30, my = caster.y + Math.sin(aim.ang) * 30;
    burst(g.ps, mx, my, { n: 7, kind: 'glow', colors: [skin.secondary, skin.primary, '#fff2b3'], speed: [R * 1.6, R * 3], life: [0.22, 0.4], size: [9, 20], drag: 1.6, angle: aim.ang, spread: arc * 1.7, z: 34 });
    if (Math.random() < 0.3) burst(g.ps, mx + Math.cos(aim.ang) * R * 0.6, my + Math.sin(aim.ang) * R * 0.6, { n: 1, kind: 'smoke', speed: [20, 80], life: [0.4, 0.7], size: [18, 30], drag: 2 });
    sfx('dash', { vol: 0.35 });
  },
};
