// The learnable side of the skills panel: every skill and support (known, unlockable, locked by
// level) and the reservation toggles. Rendering only; rules come from systems/loadout.js.
import { sfx } from '../core/audio.js';
import { t } from '../core/i18n.js';
import { RESERVATIONS, SKILLS, SKILL_IDS, SUPPORTS, SUPPORT_IDS, supportCostMult } from '../data/skills/index.js';
import { sourceLines } from '../data/text.js';
import { canLearnSkill, canLearnSupport, reservationCost, reservedFraction } from '../systems/loadout.js';
import { isReserved, toggleReservation } from '../game/skills/reservations.js';
import { MAX_TRIGGERS_PER_SEC } from '../game/skills/triggers.js';
import { heraldIcon, skillIcon, supportIconImg } from './icons.js';
import { h, withTip } from './dom.js';

const pct = v => Math.round(v * 100);

/** Internal cooldown of a trigger support, as shown (see game/skills/triggers.js icdOf). */
const triggerIcd = trig => [trig.icd, trig.interval, trig.cd].find(Number.isFinite) ?? 0.25;

/** What a support fits: its tags (any of), else its kinds, else any skill. */
function fitsLine(s) {
  const list = s.tags || s.kinds;
  return list ? t('Fits: {tags}', { tags: list.map(tag => t(tag)).join(' · ') }) : t('Fits any skill');
}

/** A support's painted icon (assets/icons/supports); a letter badge until it has been painted. */
export const supportIcon = id => supportIconImg(id);

/** Tooltip lines of a support: description, what it fits and costs, its modifiers, its trade-off. */
export function supportTip(id) {
  const s = SUPPORTS[id];
  return [h('div', { class: 'tip' },
    h('div', { class: 'name', style: 'color:#a9c4ff' }, t(s.name)),
    s.desc && h('div', { class: 'mod' }, t(s.desc)),
    h('div', { class: 'tags fits' }, `${fitsLine(s)} · ${t('Cost ×{n}', { n: supportCostMult(id).toFixed(2) })}`),
    sourceLines(s.mods).map(l => h('div', { class: l.bad ? 'warn' : 'mod' }, l.text)),
    s.trade && h('div', { class: 'warn trade' }, t('Trade-off: {text}', { text: t(s.trade) })),
    s.trigger && h('div', { class: 'tags trigger' }, t('Triggers at most once every {n} s; all triggers share {max} casts per second', { n: triggerIcd(s.trigger), max: MAX_TRIGGERS_PER_SEC })),
    h('div', { class: 'tags' }, t('Requires level {n}', { n: s.reqLevel || 1 })))];
}

function bookEntry(state, name, onLearn) {
  const { known, open, req } = state;
  const label = known ? t('Known') : open ? t('Learn') : t('Level {n}', { n: req });
  return h('button', {
    class: `toggle book has-ico${known ? ' on' : ''}${!open && !known ? ' locked' : ''}`, disabled: !open && !known,
    onclick: () => { if (open) onLearn(); },
  }, h('b', {}, name), h('span', {}, label));
}

/** Grid of every skill: known, learnable now, or waiting for a level. */
export function skillBook(p, refresh) {
  return SKILL_IDS.map(id => {
    const def = SKILLS[id], known = p.known.includes(id);
    const el = bookEntry({ known, open: canLearnSkill(p, id), req: def.reqLevel || 1 }, t(def.name), () => {
      p.known = SKILL_IDS.filter(k => k === id || p.known.includes(k));
      sfx('rare');
      refresh();
    });
    el.prepend(skillIcon(id));
    return withTip(el, () => [h('div', { class: 'tip' }, h('div', { class: 'name' }, t(def.name)), h('div', { class: 'mod' }, t(def.desc)),
      h('div', { class: 'tags' }, def.tags.map(tag => t(tag)).join(' · ')), h('div', { class: 'tags' }, t('Requires level {n}', { n: def.reqLevel || 1 })))]);
  });
}

/** Grid of every support. */
export function supportBook(p, refresh) {
  return SUPPORT_IDS.map(id => {
    const def = SUPPORTS[id], known = p.knownSupports.includes(id);
    const el = bookEntry({ known, open: canLearnSupport(p, id), req: def.reqLevel || 1 }, t(def.name), () => {
      p.knownSupports = SUPPORT_IDS.filter(k => k === id || p.knownSupports.includes(k));
      sfx('rare');
      refresh();
    });
    el.prepend(supportIcon(id));
    return withTip(el, () => supportTip(id));
  });
}

/** Reservation toggles (heralds and auras) with the mana each holds back. */
export function reservationRow(p, g, refresh) {
  const buttons = Object.keys(RESERVATIONS).map(id => {
    const d = RESERVATIONS[id], on = isReserved(p, id), locked = p.level < (d.reqLevel || 1);
    const cost = pct(reservationCost([id], p.sheet));
    return h('button', {
      class: `toggle has-ico ${on ? 'on' : ''}`, style: `--c:${d.color}${locked ? ';opacity:.45' : ''}`, disabled: locked,
      onclick: () => {
        const next = toggleReservation(p, id);
        if (!next) { sfx('deny'); g.toasts.push(t('Not enough unreserved mana')); return; }
        p.heralds = next.heralds; p.reserved = next.reserved;
        sfx('rare');
        refresh();
      },
    }, d.kind === 'herald' ? heraldIcon(id) : skillIcon(id),
    h('b', {}, `${on ? '◉' : '○'} ${t(d.name)}`),
    h('span', {}, locked ? t('Requires level {n}', { n: d.reqLevel }) : t('{desc} Reserves {n}% mana.', { desc: t(d.desc), n: cost })));
  });
  return [
    h('div', { class: 'tags' }, t('Mana reserved: {n}%', { n: pct(reservedFraction(p)) })),
    h('div', { class: 'row' }, buttons),
  ];
}
