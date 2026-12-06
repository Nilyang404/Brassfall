// Act I (the mortal world): monsters and bosses, keyed by enemy id.
import { KADMEIA } from './ch1/kadmeia.js';
import { ARCADIA } from './ch1/arcadia.js';
import { LERNA } from './ch1/lerna.js';
import { HYDRA } from './ch1/hydra.js';
import { MINOTAUR } from './ch1/minotaur.js';
import { MEDUSA } from './ch1/medusa.js';
import { EAGLE } from './ch1/eagle.js';

export const MODELS = { ...KADMEIA, ...ARCADIA, ...LERNA, ...HYDRA, ...MINOTAUR, ...MEDUSA, ...EAGLE };
