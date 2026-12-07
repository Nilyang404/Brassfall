// Stat lines for item-only keys, merged into STAT_TEXT by data/text.js: the local affixes (which
// read exactly like their global counterparts but apply to the item itself) and the rule flags
// of uniques. zh-CN wording: labels reuse locales/zh-CN/stats.js; flag sentences are in
// locales/zh-CN/itemStats.js.
import { t } from '../../core/i18n.js';
import { UNIQUE_FLAGS } from './flags.js';

const signed = v => `${v >= 0 ? '+' : ''}${v}`;
const inc = label => v => t(v >= 0 ? '{v}% increased {label}' : '{v}% reduced {label}', { v: Math.abs(v), label: t(label), key: label });
const flat = label => v => t('{v} {label}', { v: signed(v), label: t(label) });
const line = source => v => t(source, { v });

const LOCAL_TEXT = {
  localArmour: flat('to Armour'),
  localIncArmour: inc('Armour'),
  localEvasion: flat('to Evasion Rating'),
  localIncEvasion: inc('Evasion Rating'),
  localAegis: flat('to maximum Aegis'),
  localIncAegis: inc('maximum Aegis'),
  localIncPhys: inc('Physical Damage'),
  localAddPhys: line('Adds {v} Physical Damage'),
  localAddPhys2h: line('Adds {v} Physical Damage'),
  localAddFire: line('Adds {v} Fire Damage'),
  localAddFire2h: line('Adds {v} Fire Damage'),
  localAddCold: line('Adds {v} Cold Damage'),
  localAddCold2h: line('Adds {v} Cold Damage'),
  localAddLightning: line('Adds {v} Lightning Damage'),
  localAddLightning2h: line('Adds {v} Lightning Damage'),
  localAttackSpeed: inc('Attack Speed'),
  localCrit: inc('Critical Strike Chance'),
};

const FLAG_TEXT = Object.fromEntries(Object.keys(UNIQUE_FLAGS).map(k => [k, () => t(UNIQUE_FLAGS[k])]));

export const ITEM_TEXT = { ...LOCAL_TEXT, ...FLAG_TEXT };

/** The local stat keys: they belong to the item and never reach the stat sheet directly. */
export const LOCAL_KEYS = Object.keys(LOCAL_TEXT);
