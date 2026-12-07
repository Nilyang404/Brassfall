// Level-appropriate characters for the balance harness (tools/balance.mjs).
// The kit is deliberately neutral so skills compare on their own numbers:
//   - weapon: a white (normal) base of the best tier that drops at the level, of the class the
//     skill is meant for (skill.weapon[0]; 'unarmed' = none; null = sword for attacks, wand for spells);
//   - offhand: a shield for shield skills and one-handed melee, a quiver for bows, a focus for casters;
//   - armour and jewellery: Armour bases of the level's tier with fixed DEFENSIVE affixes at the
//     middle of the best tier the level allows: whites below 8; from 8 every piece has Life and
//     every other piece a resistance (rotating fire / cold / lightning); from 18 every piece a
//     resistance and armour pieces increased Armour. Identical for every skill;
//   - no passives, no supports, no heralds or auras, class Agonist (mods: +12 life, 8% speed).
import { SKILLS, SKILL_IDS, SUPPORT_IDS } from '../../src/data/skills/index.js';
import { BASES } from '../../src/data/items/bases.js';
import { affixDef, tiersForIlvl } from '../../src/systems/affixes.js';
import { rollItem } from '../../src/systems/loot.js';
import { mulberry32 } from '../../src/core/util.js';
import { recompute } from '../../src/game/state.js';

export const KIT_CLASS = 'agonist';
const RES_KEYS = ['fireRes', 'coldRes', 'lightningRes'];
const ARMOUR_SLOTS = ['helm', 'body', 'gloves', 'boots', 'belt', 'ring1', 'ring2', 'amulet'];
const GEAR_CACHE = new Map();

/** The best base of a slot (and optional class / family) that drops at this level. */
function bestBase(slot, level, test = () => true) {
  const open = BASES[slot].filter(b => b.drop <= level && test(b));
  return open.reduce((a, b) => (!a || b.drop > a.drop ? b : a), null);
}

/** An affix at the middle of the best tier open at this level, or null if none is. */
function midAffix(key, level) {
  const def = affixDef(key), tiers = def ? tiersForIlvl(def, level) : [];
  const t = tiers[tiers.length - 1];
  return t ? { key, val: Math.round((t.lo + t.hi) / 2), type: def.type, tier: t.tier } : null;
}

/** The fixed defensive affixes of the i-th piece at a level. */
function standardAffixes(slot, level, i) {
  if (level < 8) return [];
  const keys = ['life'];
  if (level >= 18) keys.push(RES_KEYS[i % 3]);
  else if (i % 2 === 0) keys.push(RES_KEYS[(i / 2) % 3]);
  if (level >= 18 && ['helm', 'body', 'gloves', 'boots'].includes(slot)) keys.push('localIncArmour');
  return keys.map(k => midAffix(k, level)).filter(Boolean);
}

function defensiveItem(base, level, i) {
  const item = rollItem(level, { base: base.name, rarity: 'normal', rng: mulberry32(1000 * level + i) });
  const affixes = standardAffixes(base.slot, level, i);
  return { ...item, rarity: affixes.length > 2 ? 'rare' : affixes.length ? 'magic' : 'normal', affixes };
}

/** Armour, belt and jewellery for a level: identical for every skill. */
export function armourSet(level) {
  if (GEAR_CACHE.has(level)) return GEAR_CACHE.get(level);
  const out = {};
  ARMOUR_SLOTS.forEach((slot, i) => {
    const base = bestBase(slot.startsWith('ring') ? 'ring' : slot, level, b => !b.fam || b.fam === 'ar');
    if (base) out[slot] = defensiveItem(base, level, i);
  });
  GEAR_CACHE.set(level, out);
  return out;
}

/** The weapon class a skill is measured with, or null for unarmed. */
export function weaponClassFor(skill) {
  const w = skill.weapon && skill.weapon[0];
  if (w === 'unarmed') return null;
  if (w === 'shield' || w === 'melee') return w === 'shield' ? 'spear' : 'sword';
  if (w) return w;
  return skill.kind === 'attack' || skill.kind === 'movement' ? 'sword' : 'wand';
}

function offhandFor(skill, cls, level) {
  const weapon = cls && BASES.weapon.find(b => b.cls === cls);
  if (weapon && weapon.hands === 2 && cls !== 'bow') return null;
  const want = cls === 'bow' ? 'quiver' : (skill.kind === 'attack' || skill.kind === 'movement') ? 'shield' : 'focus';
  const base = bestBase('offhand', level, b => b.cls === want && (want !== 'shield' || b.fam === 'ar'));
  return base && rollItem(level, { base: base.name, rarity: 'normal', rng: mulberry32(level) });
}

/** Full equipment for a skill at a level. */
export function gearFor(skillId, level) {
  const skill = SKILLS[skillId], cls = weaponClassFor(skill);
  const wbase = cls && bestBase('weapon', level, b => b.cls === cls);
  const weapon = wbase ? rollItem(level, { base: wbase.name, rarity: 'normal', rng: mulberry32(7 + level) }) : null;
  return { ...armourSet(level), weapon, offhand: offhandFor(skill, cls, level) };
}

/** Dress the player for a skill at a level and reset its vitals. */
export function dress(p, skillId, level, { slots = null, supports = {} } = {}) {
  p.level = level;
  p.passives = [];
  p.heralds = Object.fromEntries(Object.keys(p.heralds || {}).map(h => [h, false]));
  p.reserved = [];
  p.equip = { ...p.equip, ...gearFor(skillId, level) };
  p.known = [...SKILL_IDS]; p.knownSupports = [...SUPPORT_IDS];
  p.slots = slots || { lmb: skillId, rmb: null, q: null, e: null, r: null };
  p.supports = { ...supports };
  p.buffs = []; p.cds = {};
  recompute(p);
  p.life = p.sheet.maxLife; p.mana = p.manaCap;
}

/** A one-line description of the defence a kit gives (for the survival table). */
export function defenceLine(p) {
  const s = p.sheet;
  const r = k => Math.round(s[k] ?? (s.res && s.res[k]) ?? 0);
  return { life: Math.round(s.maxLife), armour: Math.round(s.armour || 0), aegis: Math.round(s.maxAegis || s.aegis || 0), block: r('block'), dodge: r('dodge'), res: s.res ? { ...s.res } : null };
}
