// Skill engine — public API. The authoring guide is docs/SKILLS.md.
//   updateCasting(g, dt)      player input → casts (called by game/player.js)
//   updateProjectiles(g, dt)  the player's side's projectiles
//   updateSentries(g, dt)     placed casters, minions and triggers (called once per frame by game.js)
import { minionsOf, updateMinions } from './minions.js';
import { placedOf, updatePlaced } from './placed.js';
import { ensureTriggers, tickTriggers } from './triggers.js';
import { spellWorld } from './executors/spellWorld.js';

export { updateCasting, costOf, useTime } from './cast.js';
export { updateProjectiles } from './projectiles.js';
export { CYCLONE_R, EXECUTE, EXECUTOR_TYPES, CHANNEL_TYPES } from './executors/index.js';
export { detonateMines, placedOf, placedLimit, FORM_CAP } from './placed.js';
export { minionsOf } from './minions.js';
export { fireTrigger, hurtThreshold, MAX_TRIGGERS_PER_FRAME, MAX_TRIGGERS_PER_SEC, ensureTriggers, icdOf } from './triggers.js';
export { makeCaster, playerCaster, weaponOf } from './casters.js';
export { useSkill, execute } from './use.js';
export { familyOf, CAST_FAMILIES } from './pose.js';
export { reservationSources, toggleReservation, isReserved, inAura, manaCapOf } from './reservations.js';
export { applyCurse, curseDebuff, cursesOn } from './curses.js';
export { flagOn, playerFlag, TAUNT_R } from './flags.js';

/** Everything of the player's side that acts on its own: once per frame. */
export function updateSkillWorld(g, dt) {
  ensureTriggers(g);
  if (Array.isArray(g.timers)) spellWorld(g); // corpse and kill listeners from the first frame
  tickTriggers(g);
  updatePlaced(g, dt);
  updateMinions(g, dt);
  publishCounts(g);
}

/**
 * g.minions and g.totems: the arrays combat's `per: minions / totems` counters read
 * (docs/COMBAT.md). g.minions is the live minion list itself; g.totems is rebuilt each frame.
 */
export function publishCounts(g) {
  g.minions = minionsOf(g);
  const placed = placedOf(g), totems = g.totems && g.totems !== placed ? g.totems : [];
  totems.length = 0;
  for (const s of placed) if (s.kind === 'totem') totems.push(s);
  g.totems = totems;
}

/** Legacy name used by game.js. */
export const updateSentries = updateSkillWorld;
