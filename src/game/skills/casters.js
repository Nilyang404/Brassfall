// Casters: whoever is using a skill right now. Every executor takes (g, caster, skill, aim) and
// reads position, facing, stats and level from the caster only — never from g.player — so the
// same skill works from the player, a totem, a mine, a trap, a minion or a trigger.
//
//   caster = { kind, x, y, ang, sheet, ownerSkill, level, weapon?, grants, mult, repeat, entity? }
//     kind        'player' | 'totem' | 'mine' | 'trap' | 'minion' | 'trigger'
//     sheet       the skill's stat sheet (the owner's supports included)
//     level       skill level used to scale base damage
//     weapon      { class, min, max, attackSpeed, baseCrit } when an attack uses a weapon
//     grants      behaviour numbers from supports (splash, fork, escalate…)
//     mult        extra damage multiplier (repeats, seals, triggers)
//     entity      the placed caster or minion object, when there is one
import { SKILLS } from '../../data/skills/index.js';
import { baseByName } from '../../data/items/bases.js';
import { UNARMED, equippedWeaponStats } from '../../systems/itemStats.js';
import { inAura } from './reservations.js';

const OFFHANDS = ['shield', 'quiver', 'focus'];

/**
 * Weapon damage bundle attacks use: the equipped weapon's (systems/itemStats.js
 * equippedWeaponStats), the unarmed bundle without one. `class` is the weapon family, null unarmed.
 */
export function weaponOf(p) {
  const w = equippedWeaponStats(p.equip);
  const d = w && w.weaponDamage;
  if (!d || !Number.isFinite(d.min) || !Number.isFinite(d.max) || d.max <= 0) return null;
  return {
    class: w === UNARMED ? null : w.weaponFamily || w.weaponClass || null,
    min: Math.max(0, d.min), max: Math.max(d.min, d.max), added: w.weaponAdded || {},
    attackSpeed: Number.isFinite(w.attackSpeed) && w.attackSpeed > 0 ? w.attackSpeed : null,
    baseCrit: Number.isFinite(w.baseCrit) ? w.baseCrit : undefined,
  };
}

/** The off-hand's class for the hero rig: 'shield' | 'quiver' | 'focus', else null. */
export function offhandOf(p) {
  const b = p.equip && p.equip.offhand ? baseByName(p.equip.offhand.base) : null;
  return b && b.slot === 'offhand' && OFFHANDS.includes(b.cls) ? b.cls : null;
}

/** Level a skill is used at by its owner. */
export const skillLevel = (p, id) => p.level + ((p.skillSheets[id] && p.skillSheets[id].skillLevel) || 0);

const castOf = (p, id) => (p.loadout && p.loadout.casts[id]) || null;

/**
 * Sheet a caster uses: the owner's skill sheet. Totems and minions outside every aura's reach
 * use the sheet built without aura modifiers (p.allySheets).
 */
export function sheetFor(p, id, kind, x, y) {
  const ally = kind === 'totem' || kind === 'minion';
  if (ally && p.allySheets && p.allySheets[id] && !inAura(p, x, y)) return p.allySheets[id];
  return p.skillSheets[id];
}

/** Build a caster for a skill of the player's. */
export function makeCaster(g, kind, id, at = {}) {
  const p = g.player, cast = castOf(p, id);
  const x = at.x ?? p.x, y = at.y ?? p.y;
  return {
    kind, x, y, ang: at.ang ?? p.ang ?? 0,
    sheet: sheetFor(p, id, kind, x, y),
    ownerSkill: id,
    level: at.level ?? skillLevel(p, id),
    weapon: SKILLS[id].kind === 'attack' && kind !== 'minion' ? weaponOf(p) : null,
    grants: cast ? cast.grants : {},
    mult: at.mult ?? 1,
    repeat: at.repeat ?? 0,
    entity: at.entity || null,
  };
}

/** The player's own caster, aimed at the cursor. */
export function playerCaster(g, id, extra = {}) {
  const p = g.player;
  return makeCaster(g, 'player', id, { ...extra, x: p.x, y: p.y, ang: Math.atan2(g.mouseW.y - p.y, g.mouseW.x - p.x) });
}

/** The cursor as an aim. */
export const cursorAim = g => {
  const p = g.player;
  return { x: g.mouseW.x, y: g.mouseW.y, ang: Math.atan2(g.mouseW.y - p.y, g.mouseW.x - p.x) };
};

/** An aim from a caster at a point (or at an enemy). */
export const aimAt = (caster, x, y) => ({ x, y, ang: Math.atan2(y - caster.y, x - caster.x) });
