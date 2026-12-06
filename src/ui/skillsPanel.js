// Skill slots, support sockets, heralds and skin selection.
import { sfx } from '../core/audio.js';
import { HERALDS, SKILLS, SKILL_IDS, SLOT_KEYS, SLOT_LABEL, SUPPORTS, socketCount, supportFits } from '../data/skills.js';
import { SKINS } from '../data/skins.js';
import { heraldIcon, skillIcon } from './icons.js';
import { PACKS, PACK_IDS, selectPack, selectedPack } from '../render/packs.js';
import { sourceLines } from '../data/text.js';
import { recompute } from '../game/state.js';
import { t } from '../core/i18n.js';
import { h, hideTip, withTip } from './dom.js';

const MAX_SOCKETS = 4;

export function renderSkillsPanel(root, g, close) {
  const p = g.player;
  const refresh = () => { recompute(p); g.dirty = true; hideTip(); renderSkillsPanel(root, g, close); };
  const sockets = socketCount(p.level);
  const usedSupports = skillId => new Set(SKILL_IDS.filter(id => id !== skillId).flatMap(id => p.supports[id] || []).filter(Boolean));

  const setSkill = (slot, id) => {
    const other = SLOT_KEYS.find(k => k !== slot && p.slots[k] === id);
    const next = { ...p.slots, [slot]: id || null };
    if (id && other) next[other] = p.slots[slot]; // swap rather than duplicate
    p.slots = next;
    sfx('ui');
    refresh();
  };
  const setSupport = (skillId, idx, sup) => {
    const list = Array.from({ length: MAX_SOCKETS }, (_, i) => (p.supports[skillId] || [])[i] || null);
    list[idx] = sup || null;
    p.supports = { ...p.supports, [skillId]: list };
    sfx('ui');
    refresh();
  };

  const row = slot => {
    const id = p.slots[slot];
    const def = id && SKILLS[id];
    const skillSel = h('select', { onchange: ev => setSkill(slot, ev.target.value) },
      h('option', { value: '' }, t('— empty —')),
      SKILL_IDS.map(s => h('option', { value: s, selected: s === id }, t(SKILLS[s].name))));
    const socketEls = [];
    if (def) {
      const taken = usedSupports(id);
      for (let i = 0; i < MAX_SOCKETS; i++) {
        const cur = (p.supports[id] || [])[i] || '';
        const locked = i >= sockets;
        const sel = h('select', { class: locked ? 'locked' : '', disabled: locked, onchange: ev => setSupport(id, i, ev.target.value) },
          h('option', { value: '' }, locked ? t('Level {n}', { n: i === 2 ? 8 : 16 }) : t('+ support')),
          Object.keys(SUPPORTS)
            .filter(s => s === cur || (supportFits(s, id) && !taken.has(s) && !(p.supports[id] || []).includes(s)))
            .map(s => h('option', { value: s, selected: s === cur }, t(SUPPORTS[s].name))));
        socketEls.push(cur && !locked
          ? withTip(sel, () => [h('div', { class: 'tip' }, h('div', { class: 'name', style: 'color:#a9c4ff' }, t(SUPPORTS[cur].name)),
            sourceLines(SUPPORTS[cur].mods).map(l => h('div', { class: l.bad ? 'warn' : 'mod' }, l.text)))])
          : sel);
      }
    }
    const cost = def ? Math.round(def.cost * p.skillSheets[id].costMult) : 0;
    return h('div', { class: 'skillrow' },
      h('div', { class: 'slotico' }, id && skillIcon(id), h('span', {}, SLOT_LABEL[slot])),
      h('div', {}, skillSel, def && h('div', { class: 'tags' }, t('{tags} · {cost} mana', { tags: def.tags.map(tag => t(tag)).join(' · '), cost }))),
      h('div', {}, h('div', { class: 'sockets' }, socketEls), def && h('div', { class: 'desc' }, t(def.desc))));
  };

  const herald = id => {
    const d = HERALDS[id];
    return h('button', {
      class: `toggle has-ico ${p.heralds[id] ? 'on' : ''}`, style: `--c:${d.color}`,
      onclick: () => { p.heralds = { ...p.heralds, [id]: !p.heralds[id] }; sfx('rare'); refresh(); },
    }, heraldIcon(id), h('b', {}, `${p.heralds[id] ? '◉' : '○'} ${t(d.name)}`), h('span', {}, t('{desc} Reserves 25% mana.', { desc: t(d.desc) })));
  };

  const skin = id => {
    const s = SKINS[id];
    return h('button', {
      class: `toggle ${p.skin === id ? 'on' : ''}`, style: `--c:${s.primary}`,
      onclick: () => { p.skin = id; sfx(s.sound); refresh(); },
    }, h('b', {}, t(s.name)), h('span', {}, t(s.desc)),
    h('div', { class: 'swatches' }, [s.primary, s.secondary, s.accent, s.metal].map(c => h('i', { style: `background:${c}` }))));
  };

  const pack = id => {
    const d = PACKS[id];
    return h('button', {
      class: `toggle ${selectedPack() === id ? 'on' : ''}`,
      onclick: () => { if (g.setPack) g.setPack(id); else selectPack(id); sfx('ui'); refresh(); },
    }, h('b', {}, t(d.name)), h('span', {}, t(d.desc)),
    d.swatch && h('div', { class: 'swatches' }, d.swatch.map(c => h('i', { style: `background:${c}` }))));
  };

  root.replaceChildren(
    h('button', { class: 'close', onclick: close }, '×'),
    h('h2', {}, t('SKILLS & SKINS'), h('small', {}, t('{n} of {max} support sockets unlocked', { n: sockets, max: MAX_SOCKETS }))),
    ...SLOT_KEYS.map(row),
    h('h3', {}, t('Heralds')),
    h('div', { class: 'row' }, Object.keys(HERALDS).map(herald)),
    h('h3', {}, t('Skill skin — applies to every skill and herald')),
    h('div', { class: 'row' }, Object.keys(SKINS).map(skin)),
    h('h3', {}, t('World textures')),
    h('div', { class: 'row' }, PACK_IDS.map(pack)));
}
