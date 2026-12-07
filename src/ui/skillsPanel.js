// Skill slots, support sockets and links, the skill and support books, reservations and skins.
import { sfx } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { DETONATE_LABEL, MAX_SOCKETS, SKILLS, SLOT_KEYS, SLOT_LABEL, SOCKET_LEVELS, SUPPORTS, socketCount, supportFits } from '../data/skills/index.js';
import { SKINS } from '../data/skins.js';
import { linkTargets, needsLink, socketEntry, supportId, supportLink, cutBadLinks } from '../systems/loadout.js';
import { costOf } from '../game/skills/cast.js';
import { skillIcon } from './icons.js';
import { PACKS, PACK_IDS, selectPack, selectedPack } from '../render/packs.js';
import { recompute } from '../game/state.js';
import { h, hideTip, withTip } from './dom.js';
import { reservationRow, skillBook, supportBook, supportTip } from './skillBook.js';

const formNote = form => (form === 'totem' ? t('Placed as a totem') : form === 'mine'
  ? t('Sown as a mine — Detonate with {key}', { key: DETONATE_LABEL }) : t('Thrown as a trap'));

function setSocket(p, skillId, idx, entry) {
  const list = Array.from({ length: MAX_SOCKETS }, (_, i) => (p.supports[skillId] || [])[i] || null);
  list[idx] = entry;
  p.supports = cutBadLinks({ ...p, supports: { ...p.supports, [skillId]: list } });
}

function linkPicker(p, skillId, idx, entry, refresh) {
  const id = supportId(entry), link = supportLink(entry), targets = linkTargets(p, skillId, id);
  return h('select', { onchange: ev => { setSocket(p, skillId, idx, socketEntry(id, ev.target.value || null)); sfx('ui'); refresh(); } },
    h('option', { value: '' }, t('→ choose a skill to fire')),
    targets.map(s => h('option', { value: s, selected: s === link }, `→ ${t(SKILLS[s].name)}`)));
}

function socket(p, skillId, idx, refresh) {
  const entry = (p.supports[skillId] || [])[idx] || null, cur = supportId(entry) || '';
  const locked = idx >= socketCount(p.level);
  const others = (p.supports[skillId] || []).map(supportId).filter(s => s && s !== cur);
  const sel = h('select', {
    class: locked ? 'locked' : '', disabled: locked,
    onchange: ev => { setSocket(p, skillId, idx, ev.target.value ? socketEntry(ev.target.value, null) : null); sfx('ui'); refresh(); },
  },
  h('option', { value: '' }, locked ? t('Level {n}', { n: SOCKET_LEVELS[idx] }) : t('+ support')),
  p.knownSupports
    .filter(s => s === cur || (supportFits(s, skillId, others) && !others.includes(s))) // a form socketed here opens its supports
    .map(s => h('option', { value: s, selected: s === cur }, t(SUPPORTS[s].name))));
  const wrapped = cur && !locked ? withTip(sel, () => supportTip(cur)) : sel;
  return cur && !locked && needsLink(cur) ? h('span', { class: 'linked' }, wrapped, linkPicker(p, skillId, idx, entry, refresh)) : wrapped;
}

function castNote(p, id) {
  const cast = p.loadout && p.loadout.casts[id];
  if (!cast) return null;
  if (cast.form) return formNote(cast.form);
  if (cast.self) return t('Triggered — cannot be used by hand');
  if (cast.by.length) return t('Triggered by {skills}', { skills: cast.by.map(s => t(SKILLS[s].name)).join(', ') });
  return null;
}

function slotRow(p, slot, refresh) {
  const id = p.slots[slot], def = id && SKILLS[id];
  const setSkill = val => {
    const other = SLOT_KEYS.find(k => k !== slot && p.slots[k] === val);
    const next = { ...p.slots, [slot]: val || null };
    if (val && other) next[other] = p.slots[slot]; // swap rather than duplicate
    p.slots = next;
    sfx('ui');
    refresh();
  };
  const skillSel = h('select', { onchange: ev => setSkill(ev.target.value) },
    h('option', { value: '' }, t('— empty —')),
    p.known.map(s => h('option', { value: s, selected: s === id }, t(SKILLS[s].name))));
  const sockets = def ? Array.from({ length: MAX_SOCKETS }, (_, i) => socket(p, id, i, refresh)) : [];
  const note = def && castNote(p, id);
  return h('div', { class: 'skillrow' },
    h('div', { class: 'slotico' }, id && skillIcon(id), h('span', {}, t(SLOT_LABEL[slot]))),
    h('div', {}, skillSel, def && h('div', { class: 'tags cost' }, t('{tags} · {cost} mana', { tags: def.tags.map(tag => t(tag)).join(' · '), cost: costOf(p, id) }))),
    h('div', { class: 'socket-col' }, h('div', { class: 'sockets' }, sockets), note && h('div', { class: 'tags cast-note' }, note), def && h('div', { class: 'desc' }, t(def.desc))));
}

function skinButton(p, id, refresh) {
  const s = SKINS[id];
  return h('button', { class: `toggle ${p.skin === id ? 'on' : ''}`, style: `--c:${s.primary}`, onclick: () => { p.skin = id; sfx(s.sound); refresh(); } },
    h('b', {}, t(s.name)), h('span', {}, t(s.desc)),
    h('div', { class: 'swatches' }, [s.primary, s.secondary, s.accent, s.metal].map(c => h('i', { style: `background:${c}` }))));
}

function packButton(g, id, refresh) {
  const d = PACKS[id];
  return h('button', { class: `toggle ${selectedPack() === id ? 'on' : ''}`, onclick: () => { if (g.setPack) g.setPack(id); else selectPack(id); sfx('ui'); refresh(); } },
    h('b', {}, t(d.name)), h('span', {}, t(d.desc)),
    d.swatch && h('div', { class: 'swatches' }, d.swatch.map(c => h('i', { style: `background:${c}` }))));
}

export function renderSkillsPanel(root, g, close) {
  const p = g.player;
  const refresh = () => { recompute(p); g.dirty = true; hideTip(); renderSkillsPanel(root, g, close); };
  root.replaceChildren(
    h('button', { class: 'close', onclick: close }, '×'),
    h('h2', {}, t('SKILLS & SKINS'), h('small', {}, t('{n} of {max} support sockets unlocked', { n: socketCount(p.level), max: MAX_SOCKETS }))),
    h('div', { class: 'tags detonate-hint' }, t('Detonate mines: {key}', { key: DETONATE_LABEL })),
    ...SLOT_KEYS.map(slot => slotRow(p, slot, refresh)),
    h('h3', {}, t('Reservations')),
    ...reservationRow(p, g, refresh),
    h('h3', {}, t('Skills')),
    h('div', { class: 'row' }, skillBook(p, refresh)),
    h('h3', {}, t('Supports')),
    h('div', { class: 'row' }, supportBook(p, refresh)),
    h('h3', {}, t('Skill skin — applies to every skill and herald')),
    h('div', { class: 'row' }, Object.keys(SKINS).map(id => skinButton(p, id, refresh))),
    h('h3', {}, t('World textures')),
    h('div', { class: 'row' }, PACK_IDS.map(id => packButton(g, id, refresh))));
}
