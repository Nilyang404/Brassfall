// The six playable classes. Each builder returns { root, metal, accent, anim(p, time) }.
import { hoplite } from './heroes/hoplite.js';
import { hunter } from './heroes/hunter.js';
import { mystes } from './heroes/mystes.js';
import { agonist } from './heroes/agonist.js';
import { rhapsode } from './heroes/rhapsode.js';
import { hierophant } from './heroes/hierophant.js';

export const MODELS = { hoplite, hunter, mystes, agonist, rhapsode, hierophant };
