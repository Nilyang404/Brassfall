// Combat entry point. The rules live in game/combat/*.js; this module re-exports them so callers
// keep one import path. See docs/COMBAT.md for the contracts.
//   hit.js        hits landing on monsters (hitEnemy) and the 'hit' / 'crit' events
//   kill.js       monster deaths, heralds, loot and the 'kill' event
//   defence.js    the player being hit (hurtPlayer) and the 'hurt' / 'block' / 'evade' events
//   vitals.js     per-frame Aegis, player ailments, recoup and charges (updateVitals)
//   ailments.js   monster ailments and debuffs        charges.js  Fury / Insight / Resolve
//   monsterMods.js  magic and rare monster modifiers  xp.js       experience
export { schedule } from './combat/shared.js';
export { SOURCES, hitEnemy, mainType, vsMult } from './combat/hit.js';
export { killEnemy } from './combat/kill.js';
export { gainXp } from './combat/xp.js';
export { HIT_KINDS, hurtPlayer, killPlayer } from './combat/defence.js';
export { afflictPlayer, updateVitals } from './combat/vitals.js';
export {
  applyBleed, applyBurn, applyChill, applyDebuff, applyFreeze, applyPoison, applyShock, applyWither,
  chillFactor, clearAilments, dotTaken, hasDebuff, hitTaken, inflictAilments, tickAilments,
} from './combat/ailments.js';
export { chargeCount, gainCharge, spendCharges } from './combat/charges.js';
export { updateMonsterMods } from './combat/monsterMods.js';
