// Item icons, tooltips and the "what changes if I equip this" comparison.
import { itemIcon } from './icons.js';
import { LEAGUES } from '../data/leagues.js';
import { describeMods, describeSources, sourceLines } from '../data/text.js';
import { AFFIX_LIMITS, affixDef, affixSource, countType, tierDef } from '../systems/affixes.js';
import { equipTarget } from '../systems/inventory.js';
import { uniqueDef } from '../systems/loot.js';
import { computeSheet } from '../systems/stats.js';
import { sheetSources } from '../game/state.js';
import { t } from '../core/i18n.js';
import { itemDisplayName } from '../systems/names.js';
import { h, svg } from './dom.js';

const ICON_PATHS = {
  weapon: 'M2 10h13l5-2v8l-5-2H2z M5 14v5h3v-5z',
  helm: 'M5 15a7 7 0 0114 0v4H5z M8 14h8v2H8z',
  body: 'M6 4l3 2h6l3-2 3 4-3 2v10H6V10L3 8z',
  gloves: 'M7 21V11L5 8l2-2 2 3V4h2v6h1V3h2v7h1V5h2v9l-1 7z',
  boots: 'M8 3h5v11l6 3v4H8z',
  ring: 'M12 7a6 6 0 100 12 6 6 0 000-12zm0 3a3 3 0 110 6 3 3 0 010-6z M10 3h4l-1 4h-2z',
  amulet: 'M6 3c0 6 3 9 6 10 3-1 6-4 6-10h-2c0 4-2 7-4 8-2-1-4-4-4-8z M12 13l4 4-4 5-4-5z',
};

export const icon = slot => itemIcon(slot);

const title = s => s.charAt(0).toUpperCase() + s.slice(1);

function affixLine(a) {
  const def = affixDef(a.key);
  const tier = def && tierDef(def, a.tier);
  const tag = def ? `${t(a.type)} T${a.tier}${tier && tier.lo !== tier.hi ? ` · ${tier.lo}–${tier.hi}` : ''}` : '';
  return h('div', { class: `mod ${a.type}${a.locked ? ' frozen' : ''}` },
    h('span', { class: 'txt' }, describeSources(affixSource(a))[0]),
    h('span', { class: 'tier' }, a.locked ? t('{tag} · frozen', { tag }) : tag));
}

function slotsLine(item) {
  const lim = AFFIX_LIMITS[item.rarity];
  if (!lim || !lim.prefix) return null;
  return h('div', { class: 'slots' },
    t('Prefixes {prefixes}/{maxPrefixes} · Suffixes {suffixes}/{maxSuffixes}', {
      prefixes: countType(item.affixes, 'prefix'), maxPrefixes: lim.prefix, suffixes: countType(item.affixes, 'suffix'), maxSuffixes: lim.suffix,
    }));
}

function baseLine(item) {
  const params = { base: t(item.base), slot: t(item.slot), n: item.ilvl };
  return item.rarity === 'normal' ? t('{slot} · item level {n}', params) : t('{base} · {slot} · item level {n}', params);
}

const relicLine = league => t('Relic of {league}', { league: t((LEAGUES[league] || {}).name || title(league)) });

/**
 * Tooltip card for an item.
 * opts: { warn: red line under the heading, extra: nodes appended at the bottom }
 */
export function itemTip(item, heading, opts = {}) {
  const u = uniqueDef(item);
  return h('div', { class: `tip ${item.rarity}` },
    heading && h('div', { class: 'tag' }, heading),
    opts.warn && h('div', { class: 'warn' }, opts.warn),
    h('div', { class: 'name' }, itemDisplayName(item)),
    h('div', { class: 'base' }, baseLine(item)),
    u && u.league && h('div', { class: 'league' }, relicLine(u.league)),
    h('div', { class: 'imp' }, describeMods(item.implicit).join(' · ')),
    u ? sourceLines(u.mods).map(l => h('div', { class: l.bad ? 'umod warn' : 'umod' }, l.text)) : item.affixes.map(affixLine),
    !u && slotsLine(item),
    u && h('div', { class: 'flavor' }, t(u.flavor)),
    opts.extra || null);
}

const num = (v, dec = 0) => { const k = 10 ** dec; return Math.round(v * k) / k; };

// [label, getter, decimals]
const COMPARE_ROWS = [
  ['Life', s => s.maxLife], ['Mana', s => s.maxMana], ['Armour', s => s.armour],
  ['% Elemental resist', s => s.allRes], ['Movement speed', s => s.moveSpeed],
  ['% Skill speed', s => s.speed * 100], ['% Crit chance', s => s.critChance, 1], ['% Crit multiplier', s => s.critMulti * 100],
  ['% more Skill damage', s => s.damageMore * 100],
  ['% Physical damage', s => s.inc.phys], ['% Fire damage', s => s.inc.fire], ['% Lightning damage', s => s.inc.lightning],
  ['added Physical', s => s.add.phys], ['added Fire', s => s.add.fire], ['added Lightning', s => s.add.lightning],
  ['% Physical as Fire', s => s.physAsFire], ['% Physical as Lightning', s => s.physAsLightning],
  ['Projectiles', s => s.projectiles], ['Chains', s => s.chain], ['Pierce', s => s.pierce], ['Repeats', s => s.repeat],
  ['% Area of effect', s => s.area * 100], ['% Projectile speed', s => s.projSpeed * 100],
  ['Life regen /s', s => s.lifeRegen, 1], ['Mana regen /s', s => s.manaRegen, 1], ['% Leech', s => s.leech, 1],
  ['Life on kill', s => s.lifeOnKill], ['Mana on kill', s => s.manaOnKill],
  ['% Cooldown recovery', s => s.cdr * 100], ['% Ignite chance', s => s.igniteChance], ['% Shock chance', s => s.shockChance],
  ['% Ignite damage', s => s.igniteMult * 100],
  ['% Herald damage', s => s.heraldInc], ['% more Herald damage', s => s.heraldMore * 100], ['% Herald area', s => s.heraldArea * 100],
  ['% Item rarity', s => s.rarity],
];

/** Sheet differences from equipping `item` in the slot it would take: [{ label, delta }]. */
export function compareEquip(p, item) {
  const slot = equipTarget(p, item);
  const next = computeSheet(sheetSources(p, { ...p.equip, [slot]: item }), p.level, { conds: p.conds || {}, counts: p.counts || {} });
  return COMPARE_ROWS.map(([label, get, dec = 0]) => ({ label, delta: num(get(next) - get(p.sheet), dec) }))
    .filter(r => r.delta !== 0);
}

/** A tooltip card listing what equipping the item would change. */
export function compareTip(p, item) {
  const rows = compareEquip(p, item);
  return h('div', { class: 'tip cmp' },
    h('div', { class: 'tag' }, t('If equipped')),
    rows.length ? rows.map(r => h('div', { class: r.delta > 0 ? 'gain' : 'loss' }, t('{delta} {label}', { delta: `${r.delta > 0 ? '+' : ''}${r.delta}`, label: t(r.label) })))
      : h('div', { class: 'base' }, t('No change')));
}
