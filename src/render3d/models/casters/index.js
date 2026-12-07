// Placed casters (totems, mines, traps), minions and ground markers by model id.
// Every builder is `(opts?) => { root, mats, anim(entity, rig), aura }` (see tools/MODELLING.md).
import { herm } from './herm.js';
import { ballista } from './ballista.js';
import { idol } from './idol.js';
import { mine } from './mine.js';
import { jawTrap, sealTrap } from './traps.js';
import { spartoi } from './spartoi.js';
import { shade } from './shade.js';
import { hound } from './hound.js';
import { golem } from './golem.js';
import { aspis } from './aspis.js';
import { brokenChain, evilEye, laurel, meanderRing } from './markers.js';
import { ELEMENTS } from './common.js';

export const CASTER_MODELS = Object.freeze({
  totem_herm: herm, totem_ballista: ballista, totem_idol: idol,
  mine_tooth: mine, trap_jaw: jawTrap, trap_seal: sealTrap,
  minion_spartoi: spartoi, minion_shade: shade, minion_hound: hound, minion_golem: golem, minion_aspis: aspis,
  mark_laurel: laurel, mark_meander: meanderRing, mark_chain: brokenChain, mark_eye: evilEye,
});

/** Ids grouped for the viewer and the smoke test. */
export const CASTER_SETS = Object.freeze({
  totems: ['totem_herm', 'totem_ballista', 'totem_idol'],
  mines: ['mine_tooth'],
  traps: ['trap_jaw', 'trap_seal'],
  minions: ['minion_spartoi', 'minion_shade', 'minion_hound', 'minion_golem', 'minion_aspis'],
  markers: ['mark_laurel', 'mark_meander', 'mark_chain', 'mark_eye'],
});

/** States each family animates (anything else reads as idle). */
export const CASTER_STATES = Object.freeze({
  totems: ['idle', 'cast', 'die'],
  mines: ['arming', 'armed', 'trigger', 'die'],
  traps: ['arming', 'armed', 'trigger', 'die'],
  minions: ['idle', 'attack', 'die'],
  markers: ['idle', 'die'],
});

/** Mine variants by damage element (opts.element). */
export const MINE_ELEMENTS = Object.freeze(Object.keys(ELEMENTS));

/** Build a caster model; an unknown id falls back to the herm. */
export const casterModel = (id, opts) => (CASTER_MODELS[id] || CASTER_MODELS.totem_herm)(opts || {});
