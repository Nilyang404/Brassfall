// Settings: language, ladder name and sound. Reachable from the title screen and in play.
import { audioStatus, sfx, toggleMute } from '../core/audio.js';
import { LOCALES, LOCALE_IDS, getLocale, setLocale, t } from '../core/i18n.js';
import { MAX_NAME } from '../data/ladder.js';
import { cleanName } from '../systems/ladder.js';
import { h } from './dom.js';

function languageRow() {
  // setLocale tells the shell, which redraws every open panel — this one included
  return h('div', { class: 'opt-row' }, LOCALE_IDS.map(id => h('button', {
    class: `toggle ${id === getLocale() ? 'on' : ''}`, lang: id, onclick: () => { sfx('ui'); setLocale(id); },
  }, h('b', {}, LOCALES[id]))));
}

function nameRow(ctx) {
  const field = h('input', {
    class: 'text-input', type: 'text', maxlength: String(MAX_NAME), value: ctx.profile().name,
    placeholder: t('Nameless'), spellcheck: 'false', autocomplete: 'off',
  });
  const saved = h('span', { class: 'saved hidden' }, t('Saved'));
  const commit = () => {
    const name = cleanName(field.value);
    field.value = name;
    ctx.setProfile({ name });
    saved.classList.remove('hidden');
  };
  field.addEventListener('change', commit);
  field.addEventListener('input', () => saved.classList.add('hidden'));
  // typing a name must not trigger the game's hotkeys
  for (const ev of ['keydown', 'keyup']) field.addEventListener(ev, e => e.stopPropagation());
  return h('div', { class: 'opt-row' }, field, saved);
}

function soundRow(refresh) {
  const muted = audioStatus().muted;
  return h('div', { class: 'opt-row' }, h('button', { class: `toggle ${muted ? '' : 'on'}`, onclick: () => { toggleMute(); refresh(); } },
    h('b', {}, muted ? t('Sound off') : t('Sound on')), h('span', {}, t('Press M at any time to mute or unmute'))));
}

/** ctx: { profile(): { name }, setProfile({ name }) }. */
export function renderSettingsPanel(root, ctx, close) {
  const refresh = () => renderSettingsPanel(root, ctx, close);
  root.replaceChildren(
    h('button', { class: 'close', onclick: close }, '×'),
    h('h2', {}, t('Settings')),
    h('h3', {}, t('Language')),
    languageRow(),
    h('h3', {}, t('Ladder name')),
    nameRow(ctx),
    h('p', { class: 'hint' }, t('Shown beside your characters on the ladder. Up to {n} characters.', { n: MAX_NAME })),
    h('h3', {}, t('Sound')),
    soundRow(refresh));
}
