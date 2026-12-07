// Support rules that react to combat events or tick with the game, read from each skill's summed
// `grants` (data/skills/supports/behaviour.js and combat.js):
//   inspire        each use of the skill adds Inspiration (supportHits.js turns it into damage)
//   surge          mana spent on the spell builds to Surge, a short buff
//   fortify        the player's own hits with the skill grant Fortify
//   shades         hits may raise a shade that hunts and casts small styx bolts
//   furyOnKill / furyOnEliteHit   Fury charges from the skill's kills and its hits on rare enemies
//   frenzy         the skill's minions' kills hasten the player
//   allyRegen      the skill's minions and totems regenerate life
// Registered once per game by triggers.js (ensureTriggers); ticked by placed.js (updatePlaced).
import { SKILLS } from '../../data/skills/index.js';
import { addFx, boltFx } from '../../fx/effects.js';
import { gainCharge } from '../combat/charges.js';
import { on } from '../events.js';
import { recompute } from '../state.js';
import { makeCaster } from './casters.js';
import { nearestAwake, strike } from './hits.js';
import { supportState } from './supportHits.js';

export const SURGE = { dur: 4, mods: [{ mods: { moreDamage: 10, moreSpeed: 10 }, tag: 'spell' }, { incManaRegen: 30 }] };
export const FORTIFY = { mods: { moreTaken: -20 } };
export const FRENZY = { dur: 4, per: 5, max: 3 };
export const SHADE = { life: 8, max: 8, speed: 280, range: 560, reach: 170, every: 0.75, color: '#3fd0c0' };
/** A shade's bolt: a small styx spell scaled by the raising skill's sheet and level. */
const SHADE_BOLT = { kind: 'spell', base: { styx: 7 }, eff: 0.3, baseCrit: 5, tags: ['spell', 'projectile', 'styx', 'minion'] };
const OWN_HITS = ['player', 'trigger'];
const RAISERS = ['player', 'trigger', 'totem', 'mine', 'trap'];
const roll = pct => Math.random() * 100 < pct;
const isElite = e => e && (e.rarity === 'rare' || e.rarity === 'unique' || e.rarity === 'boss');

const grantsOf = (g, id) => {
  const cast = id && g.player.loadout && g.player.loadout.casts[id];
  return cast ? cast.grants : null;
};

/** Put (or refresh) a timed buff on the player; the sheet is rebuilt only when its mods change. */
export function grantBuff(g, id, t, mods) {
  const p = g.player, had = p.buffs.find(b => b.id === id);
  p.buffs = [...p.buffs.filter(b => b.id !== id), { id, t, mods }];
  if (!had || JSON.stringify(had.mods) !== JSON.stringify(mods)) recompute(p);
}

/** Listen to the events the support rules need. Called once per game. */
export function watchSupports(g) {
  supportState(g);
  g.shades = g.shades || [];
  on(g, 'cast', (gg, ev) => onCast(gg, ev || {}));
  on(g, 'hit', (gg, ev) => onHit(gg, ev || {}));
  on(g, 'kill', (gg, ev) => onKill(gg, ev || {}));
}

function onCast(g, ev) {
  const id = ev.skillId, skill = id && SKILLS[id], st = supportState(g);
  if (!skill) return;
  if (skill.kind === 'movement') st.lastMove = g.time;
  const gr = grantsOf(g, id);
  if (!gr) return;
  if (gr.inspire) {
    const cur = st.insp[id], n = cur && g.time - cur.t <= 3 ? cur.n : 0;
    st.insp = { ...st.insp, [id]: { n: Math.min(gr.inspire, n + 1), t: g.time } };
  }
  if (gr.surge && !ev.triggered) buildSurge(g, id, gr.surge);
}

/** Surge of Nous: mana spent on the spell gathers until it reaches a share of maximum mana. */
function buildSurge(g, id, pct) {
  const p = g.player, sheet = p.skillSheets[id], st = supportState(g);
  if (!sheet) return;
  const acc = (st.surge[id] || 0) + Math.round(SKILLS[id].cost * sheet.costMult);
  const need = (p.sheet.maxMana * pct) / 100;
  if (acc < need) { st.surge = { ...st.surge, [id]: acc }; return; }
  st.surge = { ...st.surge, [id]: 0 };
  grantBuff(g, 'support:nousSurge', SURGE.dur, SURGE.mods);
  addFx(g, { kind: 'supSurge', dur: 0.45, x: p.x, y: p.y, r: 60, color: '#b9a8ff' });
}

function onHit(g, ev) {
  const gr = grantsOf(g, ev.skillId), e = ev.target;
  if (!gr || ev.source === 'herald') return;
  if (gr.fortify && OWN_HITS.includes(ev.source)) grantBuff(g, 'support:fortify', gr.fortify, FORTIFY.mods);
  if (gr.furyOnEliteHit && isElite(e) && roll(gr.furyOnEliteHit)) gainCharge(g, 'fury');
  if (gr.shades && e && RAISERS.includes(ev.source) && roll(gr.shades)) raiseShade(g, ev.skillId, e.x, e.y);
}

function onKill(g, ev) {
  const gr = grantsOf(g, ev.skillId);
  if (!gr || ev.source === 'herald') return;
  if (gr.furyOnKill) gainCharge(g, 'fury');
  if (gr.frenzy && ev.source === 'minion') {
    const had = g.player.buffs.find(b => b.id === 'support:maenad'), n = Math.min(FRENZY.max, ((had && had.n) || 0) + 1);
    const mods = { incAttackSpeed: FRENZY.per * n, incCastSpeed: FRENZY.per * n };
    grantBuff(g, 'support:maenad', FRENZY.dur, mods);
    g.player.buffs = g.player.buffs.map(b => (b.id === 'support:maenad' ? { ...b, n } : b));
  }
}

// ---------- shades ----------

/** Raise a shade for the skill at a point; past the cap the oldest fades. */
export function raiseShade(g, hostId, x, y) {
  const list = g.shades || (g.shades = []);
  while (list.length >= SHADE.max) fadeShade(list.shift());
  const fx = { kind: 'supShade', dur: SHADE.life + 0.5, x, y, r: 18, color: SHADE.color, seed: Math.random() * 1000 };
  addFx(g, fx);
  list.push({ host: hostId, x, y, t: SHADE.life, atk: 0.35, fx });
}

function fadeShade(s) { if (s && s.fx) s.fx.t = Math.max(s.fx.t, s.fx.dur - 0.3); }

function shadeBolt(g, s, target) {
  s.atk = SHADE.every;
  const caster = makeCaster(g, 'minion', s.host, { x: s.x, y: s.y, ang: Math.atan2(target.y - s.y, target.x - s.x) });
  if (!caster.sheet) return;
  boltFx(g, s.x, s.y, target.x, target.y, SHADE.color, 2);
  strike(g, caster, { ...SHADE_BOLT, id: s.host }, target, target.x - s.x, target.y - s.y, 40, true);
}

function stepShade(g, s, dt) {
  s.t -= dt; s.atk -= dt;
  const p = g.player, target = nearestAwake(g, s.x, s.y, SHADE.range);
  const to = target || p, d = Math.hypot(to.x - s.x, to.y - s.y) || 1;
  const keep = target ? SHADE.reach * 0.6 : 70;
  if (d > keep) { const v = Math.min(d - keep, SHADE.speed * dt); s.x += ((to.x - s.x) / d) * v; s.y += ((to.y - s.y) / d) * v; }
  if (target && s.atk <= 0 && d <= SHADE.reach) shadeBolt(g, s, target);
  s.fx.x = s.x; s.fx.y = s.y;
}

function tickShades(g, dt) {
  const list = g.shades;
  if (!list || !list.length) return;
  if (!g.player.skillSheets || g.player.dead) { list.forEach(fadeShade); g.shades = []; return; }
  for (const s of list) if (s.t > 0 && SKILLS[s.host]) stepShade(g, s, dt);
  const gone = list.filter(s => s.t <= 0 || !SKILLS[s.host] || !g.fx.includes(s.fx));
  if (gone.length) { gone.forEach(fadeShade); g.shades = list.filter(s => !gone.includes(s)); }
}

// ---------- regeneration ----------

/** Earthborn Vigour: minions and totems of the skill regenerate a share of their life. */
function tickRegen(g, dt) {
  const allies = [...(g.sentries || []), ...(g.mines || []).filter(s => s.kind === 'totem')];
  for (const s of allies) {
    const gr = grantsOf(g, s.skill);
    if (!gr || !gr.allyRegen || !(s.maxLife > 0) || !(s.life > 0)) continue;
    s.life = Math.min(s.maxLife, s.life + (s.maxLife * gr.allyRegen * dt) / 100);
  }
}

/** Per frame: shades hunt, allies regenerate. */
export function tickSupports(g, dt) {
  if (!(dt > 0)) return;
  tickShades(g, dt);
  tickRegen(g, dt);
}
