// Endgame chapter: monsters and bosses of the empty-throne age, by enemy id.
import { MONSTERS } from './endgame/monsters.js';
import { typhon } from './endgame/typhon.js';
import { kronos } from './endgame/kronos.js';
import { moirai } from './endgame/moirai.js';
import { nyx } from './endgame/nyx.js';
import { khaos } from './endgame/khaos.js';

export const MODELS = { ...MONSTERS, typhon, kronos, moirai, nyx, khaos };
