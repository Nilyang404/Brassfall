// Display lines for one stored affix: local affixes read like their stat lines, seals read as
// a rule, everything else goes through the shared modifier text.
import { describeMods, describeSources } from '../data/text.js';
import { affixDef, affixSource } from '../systems/affixes.js';
import { t } from '../core/i18n.js';

/** The rule a seal enforces. */
export const sealLine = def => t(def.meta === 'prefix' ? 'Prefixes cannot be changed' : 'Suffixes cannot be changed');

/** Lines for an affix `{ key, val }` (a hybrid family has one line per stat). */
export function affixLines(a) {
  const def = affixDef(a.key);
  if (!def) return describeMods({ [a.key]: a.val });
  if (def.meta) return [sealLine(def)];
  if (def.local) return describeMods(Object.fromEntries(def.grants.map(s => [s, a.val])));
  return describeSources(affixSource(a));
}
