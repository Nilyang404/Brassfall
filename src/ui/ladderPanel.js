// The ladder: three boards, a class filter, and the current character's standing.
import { sfx } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { ASCENDANCIES, CLASSES, CLASS_IDS } from '../data/classes.js';
import { BOARDS, BOARD_INFO } from '../data/ladder.js';
import { CAMPAIGN } from '../data/zones.js';
import { PINNACLE_IDS } from '../data/loom.js';
import { formatDuration, rankEntries } from '../systems/ladder.js';
import { h } from './dom.js';

const TOP = 50;
const view = { board: BOARDS[0], classId: null };

/** The furthest thing a run has done, in words. */
function feat(e) {
  if (e.khaos) return t('Closed Khaos');
  if (e.pinnacles) return t('{n} of {total} First Things slain', { n: e.pinnacles, total: PINNACLE_IDS.length });
  if (e.bestTier) return t('Thread tier {n}', { n: e.bestTier });
  if (e.cleared >= CAMPAIGN.length) return t('Zeus has fallen');
  return t('{n} of {total} zones', { n: e.cleared, total: CAMPAIGN.length });
}

function row({ rank, entry: e }, mineId) {
  const cls = CLASSES[e.classId], asc = e.ascendancy && ASCENDANCIES[e.ascendancy];
  return h('tr', { class: e.id === mineId ? 'mine' : '' },
    h('td', { class: 'rank' }, String(rank)),
    h('td', { class: 'who' }, h('b', {}, e.name || t('Nameless')), h('small', { style: `color:${cls.color}` }, t(asc ? asc.name : cls.name))),
    h('td', {}, String(e.level)),
    h('td', {}, feat(e)),
    h('td', {}, String(e.deaths)),
    h('td', {}, formatDuration(view.board === 'speed' ? e.zeusTime : e.time)));
}

function table(ranked, mineId) {
  if (!ranked.length) return h('p', { class: 'hint' }, t('No one stands on this board yet.'));
  const mine = ranked.find(r => r.entry.id === mineId);
  const shown = ranked.slice(0, TOP);
  if (mine && mine.rank > TOP) shown.push(mine);
  const heads = ['#', 'Oathsworn', 'Level', 'Furthest', 'Deaths', view.board === 'speed' ? 'Time to Zeus' : 'Time played'];
  return h('table', { class: 'ladder' },
    h('thead', {}, h('tr', {}, heads.map(k => h('th', {}, k === '#' ? k : t(k))))),
    h('tbody', {}, shown.map(r => row(r, mineId))));
}

function tabs(redraw) {
  const pick = patch => () => { Object.assign(view, patch); sfx('ui'); redraw(); };
  return [
    h('div', { class: 'opt-row' }, BOARDS.map(id => h('button', { class: `toggle ${view.board === id ? 'on' : ''}`, onclick: pick({ board: id }) },
      h('b', {}, t(BOARD_INFO[id].name))))),
    h('p', { class: 'hint' }, t(BOARD_INFO[view.board].desc)),
    h('div', { class: 'opt-row small' },
      h('button', { class: `toggle ${view.classId ? '' : 'on'}`, onclick: pick({ classId: null }) }, t('All classes')),
      CLASS_IDS.map(id => h('button', { class: `toggle ${view.classId === id ? 'on' : ''}`, style: `--c:${CLASSES[id].color}`, onclick: pick({ classId: id }) }, t(CLASSES[id].name)))),
  ];
}

function draw(root, ctx, close, entries, error) {
  const redraw = () => draw(root, ctx, close, entries, error);
  const mineId = ctx.runId();
  const ranked = rankEntries(entries, view.board, view.classId);
  const mine = ranked.find(r => r.entry.id === mineId);
  const standing = mine ? t('Your rank: {rank} of {total}', { rank: mine.rank, total: ranked.length }) : t('{n} oathsworn', { n: ranked.length });
  root.replaceChildren(...[
    h('button', { class: 'close', onclick: close }, '×'),
    h('h2', {}, t('The Ladder'), h('small', {}, standing)),
    ...tabs(redraw),
    error ? h('p', { class: 'hint warn' }, t(error)) : null,
    table(ranked, mineId),
    h('p', { class: 'hint' }, ctx.kind === 'remote'
      ? t('Standings are shared with everyone who has sworn the oath.')
      : t('This ladder is kept in this browser: it ranks every character you have played here.')),
  ].filter(Boolean));
}

/** ctx: { kind, list(): Promise<entry[]>, runId(): string | null }. */
export function renderLadderPanel(root, ctx, close) {
  draw(root, ctx, close, [], null);
  ctx.list()
    .then(entries => draw(root, ctx, close, entries, null))
    .catch(err => draw(root, ctx, close, [], err && err.message ? err.message : 'The ladder could not be read'));
}
