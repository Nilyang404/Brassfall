// Melee family: sweeping arcs, single blows, rings around the caster and the leap.
//   slam    { range, arc, light }  — every enemy in a cone of half-angle `arc` within `range`
//   strike  { range = 90 }          — the nearest enemy in front; splashes with the splash grant
//   nova    { radius = 210 }        — everything around the caster
//   lunge   { range, radius = 100, stun } — the player leaps to the aim point (untouchable) and
//           lands with a blast that stuns for `stun` s; any other caster lands it at the aim point
// More melee executors (thrust, bash, cut, flurry, reap, tremor, quake, thunderStrike, feint,
// charge, whirl, discus, warcry, hide) live in meleeExtra.js, meleeMove.js and meleeCry.js.
import { rand, TAU } from '../../../core/util.js';
import { sfx } from '../../../core/audio.js';
import { radiusOf } from '../../../systems/stats.js';
import { addFx, boltFx, hitstop, shake, skinOf, stampDecal } from '../../../fx/effects.js';
import { burst } from '../../../fx/particles.js';
import { aimPoint, angleOff, blast, schedule, strike, strikeOne } from '../hits.js';
import { landFx, leapFx } from './meleeFx.js';
import { CLOSE, STUN_AFTER_KNOCK, stun } from './meleeKit.js';

const LUNGE_SPEED = 1300;

function slamFx(g, skill, cx, cy, R, ang, landed) {
  const skin = skinOf(g.player.skin);
  addFx(g, { kind: 'flash', dur: 0.2, x: cx, y: cy, r: R * 0.9, color: skin.primary });
  addFx(g, { kind: 'ring', dur: 0.36, x: cx, y: cy, r0: R * 0.15, r1: R * 0.62, color: skin.primary, width: 5, style: 'jag', rot: ang, spin: 0 });
  if (skill.light) { // quick strikes: no rubble, barely a tremor
    if (landed) shake(g, 0.06);
    sfx('thump', { vol: 0.5 });
    return;
  }
  addFx(g, { kind: 'spikes', dur: 0.5, x: cx, y: cy, r: R * 0.5, n: 8, color: skin.primary, accent: skin.accent, metal: skin.metal, crown: skin.crown, seed: Math.random() * 1000 });
  burst(g.ps, cx, cy, { n: 4, kind: 'smoke', speed: [60, 160], life: [0.4, 0.8], size: [22, 36], drag: 3 });
  burst(g.ps, cx, cy, { n: 6, kind: skin.debris, color: skin.metal, speed: [120, 360], life: [0.5, 1], size: [5, 9], drag: 3 });
  stampDecal(g, cx, cy, R * 0.45, skin);
  shake(g, landed ? 0.3 : 0.12);
  if (landed) hitstop(g, 0.05); // a heavy blow holds for a beat when it connects
  sfx('thump'); sfx('shatter', { vol: 0.5 });
}

function novaFx(g, x, y, R, sparks) {
  const skin = skinOf(g.player.skin);
  addFx(g, { kind: 'flash', dur: 0.2, x, y, r: R * 0.7, color: skin.accent });
  addFx(g, { kind: 'ring', dur: 0.4, x, y, r0: 20, r1: R, color: skin.accent, width: 6, style: skin.ring, rot: rand(TAU), spin: 3 });
  addFx(g, { kind: 'ring', dur: 0.3, x, y, r0: 10, r1: R * 0.6, color: skin.primary, width: 3, style: 'smooth', rot: 0, spin: 0 });
  burst(g.ps, x, y, { n: 14, kind: 'spark', colors: [skin.accent, '#ffffff'], speed: [R * 2, R * 4], life: [0.15, 0.35], size: [3, 6], drag: 4 });
  shake(g, 0.16);
  sfx(sparks ? 'zap' : 'thump'); sfx('boom', { vol: 0.5 });
}

export const MELEE = {
  slam(g, caster, skill, aim) {
    const R = (skill.range || 120) * radiusOf(caster.sheet.area), arc = skill.arc ?? 1;
    let landed = 0;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - caster.x, dy = e.y - caster.y, d = Math.hypot(dx, dy);
      if (d > R + e.r) continue;
      if (d < CLOSE || Math.abs(angleOff(dx, dy, aim.ang)) < arc) { strike(g, caster, skill, e, Math.cos(aim.ang), Math.sin(aim.ang), 300); landed++; }
    }
    slamFx(g, skill, caster.x + Math.cos(aim.ang) * R * 0.55, caster.y + Math.sin(aim.ang) * R * 0.55, R, aim.ang, landed);
  },

  strike(g, caster, skill, aim) {
    const R = (skill.range || 90) * radiusOf(caster.sheet.area);
    let best = null, bd = Infinity;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - caster.x, dy = e.y - caster.y, d = Math.hypot(dx, dy) - e.r;
      if (d > R || (d > CLOSE && Math.abs(angleOff(dx, dy, aim.ang)) > 1.1)) continue;
      if (d < bd) { bd = d; best = e; }
    }
    if (best) strikeOne(g, caster, skill, best, Math.cos(aim.ang), Math.sin(aim.ang), 120);
    if (caster.kind !== 'minion') slamFx(g, { light: true }, caster.x + Math.cos(aim.ang) * R * 0.6, caster.y + Math.sin(aim.ang) * R * 0.6, R, aim.ang, !!best);
  },

  nova(g, caster, skill) {
    const R = (skill.radius || 210) * radiusOf(caster.sheet.area), sparks = skill.tags.includes('lightning');
    let bolts = 0;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const dx = e.x - caster.x, dy = e.y - caster.y;
      if (Math.hypot(dx, dy) > R + e.r) continue;
      if (sparks && bolts++ < 8) boltFx(g, caster.x, caster.y, e.x, e.y, skinOf(g.player.skin).accent, 2.5);
      strike(g, caster, skill, e, dx, dy, 280, true);
    }
    novaFx(g, caster.x, caster.y, R, sparks);
  },

  lunge(g, caster, skill, aim) {
    const t = aimPoint(caster, aim, skill.range || 340), R = (skill.radius || 100) * radiusOf(caster.sheet.area);
    const land = (x, y) => {
      landFx(g, x, y, R);
      for (const e of g.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < R + e.r) stun(g, e, skill.stun || 0, STUN_AFTER_KNOCK);
      blast(g, { ...caster, x, y }, skill, x, y, R, 320);
    };
    if (caster.kind !== 'player') { schedule(g, 0.25, () => land(t.x, t.y)); return; }
    const p = g.player, dx = t.x - caster.x, dy = t.y - caster.y, d = Math.max(40, Math.hypot(dx, dy)), time = d / LUNGE_SPEED;
    p.dash = { t: time, x: dx / d, y: dy / d, speed: LUNGE_SPEED };
    p.iframes = time + 0.15;
    leapFx(g, { x: caster.x, y: caster.y }, t, time);
    schedule(g, time, () => { if (!p.dead) land(p.x, p.y); });
  },
};
