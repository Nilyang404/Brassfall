// Class picker shown from the title screen when starting a new descent.
import { ASCENDANCIES, CLASSES, CLASS_IDS } from '../data/classes.js';
import { HERALDS, SKILLS, SLOT_KEYS, SLOT_LABEL } from '../data/skills.js';
import { describeSources } from '../data/text.js';
import { t } from '../core/i18n.js';
import { $, h } from './dom.js';
import { portrait } from './icons.js';

function classCard(cls, pick) {
  const skills = SLOT_KEYS.filter(k => cls.slots[k] && SKILLS[cls.slots[k]]);
  return h('button', { class: 'class-card', style: `--c:${cls.color}`, onclick: () => pick(cls.id) },
    portrait(cls.id),
    h('b', {}, t(cls.name)),
    h('span', { class: 'fiction' }, t(cls.desc)),
    h('span', { class: 'label' }, t('Innate')),
    describeSources(cls.mods).map(line => h('span', { class: 'mod' }, line)),
    h('span', { class: 'label' }, t('Starting skills')),
    skills.map(k => h('span', { class: 'skill' }, h('i', {}, SLOT_LABEL[k]), t(SKILLS[cls.slots[k]].name))),
    cls.heralds.filter(id => HERALDS[id]).map(id => h('span', { class: 'skill herald' }, h('i', {}, '◆'), t(HERALDS[id].name))),
    h('span', { class: 'label' }, t('Ascends into')),
    h('span', { class: 'paths' }, cls.ascendancies.map(id => t(ASCENDANCIES[id].name)).join('  ·  ')));
}

/** Show the picker; `onPick(classId)` fires once when a class is chosen. */
export function showClassSelect(onPick) {
  const root = $('class-select');
  const hide = () => root.classList.add('hidden');
  const pick = id => { hide(); onPick(id); };
  $('class-cards').replaceChildren(...CLASS_IDS.map(id => classCard(CLASSES[id], pick)));
  $('btn-class-back').onclick = hide;
  root.classList.remove('hidden');
}
