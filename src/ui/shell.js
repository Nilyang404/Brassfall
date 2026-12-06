// Page-level glue that is not a panel: static text in index.html and keeping the ladder current.
import { getLocale, t } from '../core/i18n.js';
import { createLadder, loadProfile, saveProfile } from '../core/ladderStore.js';
import { SUBMIT_INTERVAL } from '../data/ladder.js';
import { entryFromPlayer, runSignature } from '../systems/ladder.js';

/** Translate every element marked data-i18n="English source" and set the page language. */
export function applyStaticText(doc = document) {
  doc.documentElement.lang = getLocale();
  for (const el of doc.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
}

/**
 * The ladder session: the store, the player's profile, and a throttled sync that submits the
 * current character whenever something the ladder shows has changed.
 */
export function createLadderSession(notify) {
  const store = createLadder();
  let profile = loadProfile();
  let sent = '', wait = 0, warned = false;

  function submit(p) {
    if (p.level < 2 && !p.story.cleared) return; // a character earns a place by doing something
    const sig = `${runSignature(p)}|${profile.name}`;
    if (sig === sent) return;
    sent = sig;
    store.submit(entryFromPlayer(p, profile.name)).catch(err => {
      sent = ''; // try again on the next tick
      if (warned) return;
      warned = true; // one notice is enough; the game goes on without the ladder
      notify(t('The ladder could not be updated: {why}', { why: t(err && err.message ? err.message : 'unknown error') }));
    });
  }

  return {
    kind: store.kind,
    list: () => store.list(),
    profile: () => profile,
    setProfile(next) { profile = saveProfile(next); sent = ''; },
    /** Call every frame with the player in play; submits at most once per SUBMIT_INTERVAL. */
    tick(p, dt) {
      wait -= dt;
      if (wait > 0) return;
      wait = SUBMIT_INTERVAL;
      submit(p);
    },
    /** Submit now (leaving the page, closing a panel). */
    flush(p) { submit(p); },
  };
}
