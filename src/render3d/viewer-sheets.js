// Viewer sheets for placed casters, minions, ground markers and hero animation clips, with a small
// control panel to step through states (viewer.html?sheet=casters|minions|markers|cast|anim).
//   casters / minions / markers: &state=idle|cast|attack|arming|armed|trigger|die|spawn
//   &m=id,id filters the sheet.
//   anim (alias cast): every hero playing one clip — &clip=<clip> (or &skill=<id> / &fam=<family> to
//   see what the skill map picks) &mirror=1 &weapon=<class> &off=<offhand> &prog=0..1 (fixed)
//   &rapid=1 &channel=1 &hurt=1 &walk=1 &die=1 &bones=1 (skeleton overlay); [ and ] step clips.
import { CASTER_MODELS, CASTER_SETS, CASTER_STATES, HEROES, MINE_ELEMENTS } from './models/index.js';
import { CAST_FAMILIES } from '../game/skills/pose.js';
import { CLIPS } from './anim/library.js';
import { BY_ID } from './anim/skillAnims.js';
import { OFFHAND_CLASSES, WEAPON_CLASSES } from './models/heroes/weapons.js';

const CYCLE = 2.6, CAST_LEN = 1.1, CAST_GAP = 0.5;

const SHEETS = {
  casters: () => [...CASTER_SETS.totems, ...MINE_ELEMENTS.map(el => ['mine_tooth', el]), ...CASTER_SETS.traps],
  minions: () => CASTER_SETS.minions,
  markers: () => CASTER_SETS.markers,
};
const STATES = [...new Set(['spawn', ...Object.values(CASTER_STATES).flat()])];

function select(panel, label, options, value, onChange) {
  const wrap = document.createElement('label'), sel = document.createElement('select');
  wrap.textContent = `${label} `;
  for (const o of options) { const opt = document.createElement('option'); opt.value = o; opt.textContent = o || '(default)'; sel.appendChild(opt); }
  sel.value = value;
  sel.addEventListener('change', () => onChange(sel.value));
  wrap.appendChild(sel);
  panel.appendChild(wrap);
  return sel;
}

function makePanel() {
  const panel = document.createElement('div');
  panel.id = 'sheetPanel';
  panel.style.cssText = 'position:fixed;right:12px;top:10px;display:flex;flex-direction:column;gap:6px;background:#0008;padding:8px 10px;border-radius:6px';
  document.body.appendChild(panel);
  return panel;
}

/** Caster / minion / marker sheet: one entity per model, all sharing the selected state. */
function casterSheet(name, params) {
  const ui = { state: params.get('state') || 'idle', move: params.get('walk') === '1' };
  const only = params.get('m') ? params.get('m').split(',') : null;
  const specs = SHEETS[name]().filter(spec => !only || only.some(o => String(spec).startsWith(o) || (Array.isArray(spec) && `${spec[0]}:${spec[1]}` === o)));
  const entries = specs.map(spec => {
    const [id, element] = Array.isArray(spec) ? spec : [spec];
    const model = CASTER_MODELS[id]({ element });
    model.aura.visible = false;
    const ent = { state: 'idle', t: 2, life: 1, maxLife: 1, dur: 8, armT: 0.5, ang: 0, aim: 0, shot: 0, element };
    return { id: element ? `${id}:${element}` : id, model, ent };
  });
  const panel = makePanel();
  const states = select(panel, 'state', STATES, ui.state, v => { ui.state = v; });
  select(panel, 'walk', ['0', '1'], ui.move ? '1' : '0', v => { ui.move = v === '1'; });
  addEventListener('keydown', ev => {
    const i = STATES.indexOf(ui.state), step = ev.key === ']' ? 1 : ev.key === '[' ? -1 : 0;
    if (step) { ui.state = STATES[(i + step + STATES.length) % STATES.length]; states.value = ui.state; }
  });
  const update = time => {
    const cyc = time % CYCLE, spawn = ui.state === 'spawn';
    for (const e of entries) {
      e.ent.state = spawn ? 'idle' : ui.state;
      e.ent.t = spawn ? cyc : 1 + cyc;
      e.ent.shot = Math.floor(cyc / 1.2);
      e.ent.aim = Math.sin(time * 0.7) * 1.2;
      e.model.anim(e.ent, { move: ui.move ? 1 : 0 });
    }
  };
  return { entries, update, hero: false };
}

const CLIP_NAMES = Object.keys(CLIPS).filter(n => n !== 'hurt');
const flag = (params, k) => params.get(k) === '1';

/** Hero animation sheet: every class playing the selected clip, skill or family. */
function animSheet(params) {
  const ui = {
    clip: params.get('clip') || (params.has('fam') || params.has('skill') ? '' : 'slashA'), skill: params.get('skill') || '',
    fam: params.get('fam') || '', weapon: params.get('weapon') || '', off: params.get('off') || '',
    prog: params.has('prog') ? Number(params.get('prog')) : null, mirror: flag(params, 'mirror'), rapid: flag(params, 'rapid'),
    channel: flag(params, 'channel'), hurt: flag(params, 'hurt'), walk: flag(params, 'walk'), die: flag(params, 'die'),
  };
  const only = params.get('m') ? params.get('m').split(',') : null;
  const entries = Object.keys(HEROES).filter(id => !only || only.includes(id)).map(id => ({ id, model: HEROES[id](), ent: { classId: id, moving: false, walk: 0, dash: null, castAnim: 0, channel: false, spin: 0 } }));
  const panel = makePanel();
  const clips = select(panel, 'clip', ['', ...CLIP_NAMES], ui.clip, v => { ui.clip = v; });
  select(panel, 'skill', ['', ...Object.keys(BY_ID)], ui.skill, v => { ui.skill = v; });
  select(panel, 'family', ['', ...CAST_FAMILIES], ui.fam, v => { ui.fam = v; });
  select(panel, 'weapon', ['', ...WEAPON_CLASSES], ui.weapon, v => { ui.weapon = v; });
  select(panel, 'offhand', ['', ...OFFHAND_CLASSES], ui.off, v => { ui.off = v; });
  select(panel, 'progress', ['loop', '0.15', '0.3', '0.38', '0.45', '0.55', '0.62', '0.8'], ui.prog === null ? 'loop' : String(ui.prog), v => { ui.prog = v === 'loop' ? null : Number(v); });
  for (const k of ['mirror', 'rapid', 'channel', 'hurt', 'walk', 'die']) select(panel, k, ['0', '1'], ui[k] ? '1' : '0', v => { ui[k] = v === '1'; });
  addEventListener('keydown', ev => {
    const i = CLIP_NAMES.indexOf(ui.clip), step = ev.key === ']' ? 1 : ev.key === '[' ? -1 : 0;
    if (step) { ui.clip = CLIP_NAMES[(i + step + CLIP_NAMES.length) % CLIP_NAMES.length]; clips.value = ui.clip; }
  });
  const update = time => {
    const cyc = time % (CAST_LEN + CAST_GAP);
    for (const e of entries) {
      const p = e.ent;
      p.animClip = ui.clip || undefined; p.animMirror = ui.mirror;
      p.castSkill = ui.skill || undefined; p.castFamily = ui.fam || undefined; p.castKind = ui.skill || ui.fam ? undefined : 'attack';
      p.weaponClass = ui.weapon || undefined; p.offhandClass = ui.off || undefined;
      p.castAnim = ui.prog !== null ? ui.prog : cyc < CAST_LEN ? cyc / CAST_LEN : 0;
      p.castRapid = ui.rapid ? 1 : 0;
      p.channel = ui.channel; p.spin = time * 9;
      p.hurtAnim = ui.hurt ? Math.max(0, 1 - (time % 1.2) / 0.35) : 0;
      p.dead = ui.die; p.dieAnim = ui.die ? (ui.prog !== null ? ui.prog : Math.min(1, cyc / CAST_LEN)) : undefined;
      p.moving = ui.walk; p.walk = time * 14;
      e.model.anim(p, time);
    }
  };
  return { entries, update, hero: true, bones: flag(params, 'bones') };
}

/** Build the sheet named by ?sheet=, or null when the viewer should show characters. */
export function buildSheet(params) {
  const name = params.get('sheet');
  if (name === 'cast' || name === 'anim') return animSheet(params);
  if (SHEETS[name]) return casterSheet(name, params);
  return null;
}
