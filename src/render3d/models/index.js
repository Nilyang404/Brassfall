// Model registry: every monster and boss by enemy id, every hero by class id.
import { MODELS as HEROES } from './heroes.js';
import { MODELS as CH1 } from './ch1.js';
import { MODELS as CH2 } from './ch2.js';
import { MODELS as CH3 } from './ch3.js';
import { MODELS as END } from './endgame.js';

export const MONSTER_MODELS = { ...CH1, ...CH2, ...CH3, ...END };
export { HEROES };
export const SETS = { heroes: Object.keys(HEROES), ch1: Object.keys(CH1), ch2: Object.keys(CH2), ch3: Object.keys(CH3), end: Object.keys(END) };
// Placed casters (totems, mines, traps), minions and aura / curse markers: CASTER_MODELS[id](opts).
export { CASTER_MODELS, CASTER_SETS, CASTER_STATES, MINE_ELEMENTS, casterModel } from './casters/index.js';
