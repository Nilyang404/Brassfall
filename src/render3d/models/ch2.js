// Act II (underworld) monsters and bosses, keyed by enemy id.
import { SPIRITS } from './ch2/spirits.js';
import { BEASTS } from './ch2/beasts.js';
import { charon } from './ch2/charon.js';
import { cerberus } from './ch2/cerberus.js';
import { erinyes } from './ch2/erinyes.js';
import { hades } from './ch2/hades.js';

export const MODELS = { ...SPIRITS, ...BEASTS, charon, cerberus, erinyes, hades };
