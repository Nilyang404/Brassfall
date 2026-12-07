// Item icons, tooltips and the "what changes if I equip this" comparison.
import { itemIcon } from './icons.js';
import { LEAGUES } from '../data/leagues.js';
import { describeSources, sourceLines } from '../data/text.js';
import { itemIconKey } from '../data/items/bases.js';
import { affixDef, limitsFor, countType, tierDef } from '../systems/affixes.js';
import { equipTarget } from '../systems/inventory.js';
import { itemDefences, weaponStats } from '../systems/itemStats.js';
import { uniqueDef } from '../systems/loot.js';
import { itemClass } from '../systems/lootFilter.js';
import { computeSheet } from '../systems/stats.js';
import { sheetSources } from '../game/state.js';
import { t } from '../core/i18n.js';
import { itemDisplayName } from '../systems/names.js';
import { affixLines, sealLine } from './affixText.js';
import { h } from './dom.js';

/** Icon for an item (its class, offhand kind or slot) or for a bare slot name. */
export const icon = itemOrSlot => itemIcon(typeof itemOrSlot === 'string' ? itemOrSlot : itemIconKey(itemOrSlot));

const title = s => s.charAt(0).toUpperCase() + s.slice(1);

function affixLine(a) {
  const def = affixDef(a.key);
  if (def && def.meta) return h('div', { class: 'mod meta' }, h('span', { class: 'txt' }, sealLine(def)));
  const tier = def && tierDef(def, a.tier);
  const mark = a.type === 'prefix' ? t('P') : t('S');
  const tag = def ? `${mark} · T${a.tier}${tier && tier.lo !== tier.hi ? ` · ${tier.lo}–${tier.hi}` : ''}` : '';
  return h('div', { class: `mod ${a.type}${a.locked ? ' frozen' : ''}` },
    h('span', { class: 'txt' }, affixLines(a).join(' · ')),
    h('span', { class: 'tier', title: t(a.type) }, a.locked ? t('{tag} · frozen', { tag }) : tag));
}

function slotsLine(item) {
  const lim = limitsFor(item);
  if (!lim.prefix) return null;
  return h('div', { class: 'slots' },
    t('Prefixes {prefixes}/{maxPrefixes} · Suffixes {suffixes}/{maxSuffixes}', {
      prefixes: countType(item.affixes, 'prefix'), maxPrefixes: lim.prefix, suffixes: countType(item.affixes, 'suffix'), maxSuffixes: lim.suffix,
    }));
}

function baseLine(item) {
  const cls = itemClass(item);
  const params = { base: t(item.base), slot: cls ? t(`class|${cls}`) : t(item.slot), n: item.ilvl };
  return item.rarity === 'normal' ? t('{slot} · item level {n}', params) : t('{base} · {slot} · item level {n}', params);
}

const relicLine = league => t('Relic of {league}', { league: t((LEAGUES[league] || {}).name || title(league)) });

const ELEMENT_LABEL = { fire: 'Fire Damage: {min}–{max}', cold: 'Cold Damage: {min}–{max}', lightning: 'Lightning Damage: {min}–{max}', styx: 'Styx Damage: {min}–{max}' };

/** Weapon block: damage ranges, attacks per second and critical chance. */
function weaponBlock(item) {
  const w = weaponStats(item);
  if (!w) return null;
  return h('div', { class: 'props' },
    h('div', {}, t('Physical Damage: {min}–{max}', w.weaponDamage)),
    Object.keys(w.weaponAdded).map(type => h('div', { class: `ele ${type}` }, t(ELEMENT_LABEL[type], w.weaponAdded[type]))),
    h('div', {}, t('Attacks per Second: {v}', { v: w.attackSpeed })),
    h('div', {}, t('Critical Strike Chance: {v}%', { v: w.baseCrit })));
}

const DEFENCE_LABEL = { armour: 'Armour: {v}', evasion: 'Evasion Rating: {v}', aegis: 'Aegis: {v}', block: 'Chance to Block: {v}%' };

/** Defence block of armour pieces and offhands. */
function defenceBlock(item) {
  const d = itemDefences(item);
  const keys = Object.keys(DEFENCE_LABEL).filter(k => d[k]);
  return keys.length ? h('div', { class: 'props' }, keys.map(k => h('div', {}, t(DEFENCE_LABEL[k], { v: d[k] })))) : null;
}

const implicitBlock = item => {
  const lines = describeSources(item.implicit || {});
  return lines.length ? h('div', { class: 'imp' }, lines.join(' · ')) : null;
};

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
    weaponBlock(item), defenceBlock(item), implicitBlock(item),
    u ? sourceLines(u.mods).map(l => h('div', { class: l.bad ? 'umod warn' : 'umod' }, l.text)) : item.affixes.map(affixLine),
    !u && slotsLine(item),
    item.corrupted && h('div', { class: 'corrupted' }, t('Dipped in the Styx — cannot be changed')),
    u && h('div', { class: 'flavor' }, t(u.flavor)),
    opts.extra || null);
}

const num = (v, dec = 0) => { const k = 10 ** dec; return Math.round(v * k) / k; };
const res = type => s => (s.res ? s.res[type] || 0 : s.allRes);

// [label, getter, decimals]
const COMPARE_ROWS = [
  ['Life', s => s.maxLife], ['Mana', s => s.maxMana], ['Armour', s => s.armour],
  ['Evasion', s => s.evasion || 0], ['Aegis', s => s.maxAegis || 0], ['% Block', s => s.block || 0],
  ['% Fire resist', res('fire')], ['% Cold resist', res('cold')], ['% Lightning resist', res('lightning')], ['% Styx resist', res('styx')],
  ['Movement speed', s => s.moveSpeed],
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

/** Weapon rows: average physical hit, attacks per second and critical chance of the weapon itself. */
const WEAPON_ROWS = [
  ['Weapon damage', w => (w.weaponDamage.min + w.weaponDamage.max) / 2, 1],
  ['Attacks per second', w => w.attackSpeed, 2], ['% Weapon crit', w => w.baseCrit, 1],
];

function weaponDeltas(p, item, slot) {
  const next = slot === 'weapon' ? weaponStats(item) : null;
  const worn = weaponStats(p.equip.weapon);
  if (!next || !worn) return [];
  return WEAPON_ROWS.map(([label, get, dec]) => ({ label, delta: num(get(next) - get(worn), dec) }));
}

/** Sheet differences from equipping `item` in the slot it would take: [{ label, delta }]. */
export function compareEquip(p, item) {
  const slot = equipTarget(p, item);
  const next = computeSheet(sheetSources(p, { ...p.equip, [slot]: item }), p.level, { conds: p.conds || {}, counts: p.counts || {} });
  return [...weaponDeltas(p, item, slot), ...COMPARE_ROWS.map(([label, get, dec = 0]) => ({ label, delta: num(get(next) - get(p.sheet), dec) }))]
    .filter(r => r.delta !== 0 && Number.isFinite(r.delta));
}

/** A tooltip card listing what equipping the item would change. */
export function compareTip(p, item) {
  const rows = compareEquip(p, item);
  return h('div', { class: 'tip cmp' },
    h('div', { class: 'tag' }, t('If equipped')),
    rows.length ? rows.map(r => h('div', { class: r.delta > 0 ? 'gain' : 'loss' }, t('{delta} {label}', { delta: `${r.delta > 0 ? '+' : ''}${r.delta}`, label: t(r.label) })))
      : h('div', { class: 'base' }, t('No change')));
}
