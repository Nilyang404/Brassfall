// Ascendancy view, shown as a tab of the passive-tree panel: pick one of the class's two
// ascendancies, then allocate along its spine and choose a capstone.
import { CAMPAIGN } from '../data/zones.js';
import { ENEMIES } from '../data/enemies.js';
import { sfx } from '../core/audio.js';
import { ASCENDANCIES, ascendancyOf, classOf } from '../data/classes.js';
import { describeSources } from '../data/text.js';
import {
  MAX_ASC_POINTS, allocBlocker, allocateAsc, ascPointsLeft, canRefundAsc, chooseAscendancy, nextAscDepth, refundAsc, resetAscNodes,
} from '../systems/ascend.js';
import { h, withTip } from './dom.js';

const KIND_LABEL = { minor: 'Minor', notable: 'Notable', capstone: 'Capstone · 2 points' };
// For costs and damage taken, "more" is the drawback; for everything else "less" is.
const isDownside = line => (/Damage taken|Mana Cost|Mana Reserved/.test(line)
  ? /\b(more|increased)\b/.test(line)
  : /\b(less|reduced)\b/.test(line) || line.startsWith('-'));

const modLines = mods => describeSources(mods).map(m => h('div', { class: isDownside(m) ? 'warn' : 'mod' }, m));

function nodeTip(asc, node, status) {
  return [h('div', { class: 'tip' },
    h('div', { class: 'tag' }, `${asc.name} · ${KIND_LABEL[node.kind]}`),
    h('div', { class: 'name', style: `color:${asc.color}` }, node.name),
    modLines(node.mods),
    status && h('div', { class: 'base' }, status))];
}

/** Short status line for the tab header. */
export function ascSummary(p) {
  const left = ascPointsLeft(p);
  return `${left} ascendancy point${left === 1 ? '' : 's'} available`;
}

function progressLine(p) {
  const next = nextAscDepth(p);
  const earned = `${p.ascPoints} of ${MAX_ASC_POINTS} points earned`;
  const zone = CAMPAIGN.find(z => z.ascend && z.level === next);
  return next === null || !zone ? `${earned}. Every trial is behind you.` : `${earned}. Next trial: ${ENEMIES[zone.boss].name}, ${zone.name}.`;
}

/** A card describing one ascendancy, with its node names as hoverable chips. */
function ascCard(p, asc, act) {
  const locked = p.ascPoints < 1;
  const current = p.ascendancy === asc.id;
  const label = current ? 'Current path' : locked ? 'Locked' : p.ascendancy ? 'Switch (refunds nodes)' : 'Choose';
  return h('div', { class: `asc-card ${current ? 'on' : ''}`, style: `--c:${asc.color}` },
    h('b', {}, asc.name),
    h('p', {}, asc.desc),
    h('div', { class: 'asc-chips' }, asc.nodes.map(n =>
      withTip(h('span', { class: `asc-chip ${n.kind}` }, n.name), () => nodeTip(asc, n, null)))),
    h('button', { class: 'btn', disabled: locked || current, onclick: () => act(() => chooseAscendancy(p, asc.id), 'rare') }, label));
}

function nodeCard(p, asc, node, act) {
  const on = p.ascNodes.includes(node.id);
  const blocker = on ? null : allocBlocker(p, node.id);
  const refundable = on && canRefundAsc(p, node.id);
  const status = on ? (refundable ? 'Allocated — click to refund' : 'Allocated — refund later nodes first')
    : blocker || 'Click to allocate';
  const click = () => (on ? act(() => refundAsc(p, node.id), 'ui') : act(() => allocateAsc(p, node.id), 'rare'));
  const card = h('button', { class: `asc-node ${node.kind} ${on ? 'on' : ''} ${!on && !blocker ? 'avail' : ''}`, style: `--c:${asc.color}`, onclick: click },
    h('span', { class: 'kind' }, KIND_LABEL[node.kind]),
    h('b', {}, node.name),
    modLines(node.mods));
  return withTip(card, () => nodeTip(asc, node, status));
}

function chosenView(p, asc, act) {
  const spine = asc.nodes.filter(n => n.kind !== 'capstone');
  const caps = asc.nodes.filter(n => n.kind === 'capstone');
  const other = classOf(p).ascendancies.filter(id => id !== asc.id).map(id => ASCENDANCIES[id]);
  return [
    h('div', { class: 'asc-head', style: `--c:${asc.color}` }, h('b', {}, asc.name), h('span', {}, asc.desc)),
    h('div', { class: 'asc-spine' }, spine.flatMap((n, i) => [i > 0 && h('i', { class: 'asc-arrow' }, '›'), nodeCard(p, asc, n, act)])),
    h('h3', {}, 'Capstone', h('small', {}, 'choose one — costs 2 points')),
    h('div', { class: 'asc-caps' }, caps.map(n => nodeCard(p, asc, n, act))),
    h('h3', {}, 'Change path'),
    h('div', { class: 'asc-choice' }, other.map(o => ascCard(p, o, act))),
    h('div', { class: 'tree-foot' },
      h('span', {}, 'Click a node to allocate it; click an allocated node to refund it for free.'),
      h('button', { onclick: () => act(() => { resetAscNodes(p); return true; }, 'ui') }, 'Reset nodes')),
  ];
}

function choiceView(p, cls, act) {
  return [
    h('p', { class: 'asc-note' }, p.ascPoints < 1
      ? 'No path has claimed you yet. Slay the Hydra of Lerna to earn your first point and choose one.'
      : 'Choose a path. It costs nothing and can be changed later; changing refunds its nodes.'),
    h('div', { class: 'asc-choice' }, cls.ascendancies.map(id => ascCard(p, ASCENDANCIES[id], act))),
  ];
}

/**
 * Build the ascendancy view. `refresh` recomputes the sheet and re-renders the panel.
 * Returns an array of nodes for the caller to place.
 */
export function renderAscend(g, refresh) {
  const p = g.player;
  const cls = classOf(p);
  if (!cls) return [h('p', { class: 'asc-note' }, 'This character has no class.')];
  const act = (fn, sound) => {
    if (!fn()) { sfx('deny'); return; }
    sfx(sound);
    refresh();
  };
  const asc = ascendancyOf(p);
  return [h('div', { class: 'asc' },
    h('div', { class: 'asc-class', style: `--c:${cls.color}` },
      h('b', {}, cls.name),
      h('span', {}, progressLine(p))),
    asc ? chosenView(p, asc, act) : choiceView(p, cls, act))];
}
