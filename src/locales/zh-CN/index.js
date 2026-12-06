// 简体中文 catalog, merged from one file per area. Keys are the English source strings.
import shell from './shell.js';
import ui from './ui.js';
import game from './game.js';
import stats from './stats.js';
import classes from './classes.js';
import skills from './skills.js';
import passives from './passives.js';
import items from './items.js';
import world from './world.js';

export default { ...shell, ...ui, ...game, ...stats, ...classes, ...skills, ...passives, ...items, ...world };
