// Boot, main loop and top-level UI wiring.
import { endFrame, initInput, input } from './core/input.js';
import { initAudio, sfx, toggleMute, updateMusic } from './core/audio.js';
import { createGame, respawn, startDepth, update } from './game/game.js';
import { clearSave, hasSave, loadGame, newPlayer, saveGame } from './game/state.js';
import { createRenderer } from './render3d/renderer.js';
import { createHud } from './ui/hud.js';
import { $, hideTip } from './ui/dom.js';
import { renderCharPanel } from './ui/charPanel.js';
import { renderTreePanel } from './ui/treePanel.js';
import { renderSkillsPanel } from './ui/skillsPanel.js';
import { showClassSelect } from './ui/classSelect.js';

const canvas = $('game');
initInput(canvas);
const R = createRenderer(canvas, $('overlay'));
const hud = createHud();
const PANELS = { char: renderCharPanel, tree: renderTreePanel, skills: renderSkillsPanel };
const PANEL_KEYS = { c: 'char', i: 'char', p: 'tree', g: 'skills' };

let g = null;
let openPanel = null;

function closePanels() {
  for (const name of Object.keys(PANELS)) $(`panel-${name}`).classList.add('hidden');
  hideTip();
  if (openPanel && g) saveGame(g);
  openPanel = null;
  if (g) g.paused = false;
}

function togglePanel(name) {
  if (!g || g.state !== 'play') return;
  const same = openPanel === name;
  closePanels();
  if (same) return;
  openPanel = name;
  g.paused = true;
  input.mouse.lmb = false; input.mouse.rmb = false;
  const root = $(`panel-${name}`);
  PANELS[name](root, g, closePanels);
  root.classList.remove('hidden');
  sfx('ui');
}

function begin(player, depth) {
  initAudio();
  g = createGame(player);
  g.state = 'play';
  g.onLevelBuilt = R.setLevel;
  g.setPack = R.setPack;
  startDepth(g, depth);
  $('title').classList.add('hidden');
  hud.show(true);
  window.__brassfall = g; // handy for debugging from the console
}

$('btn-new').addEventListener('click', () => showClassSelect(classId => { clearSave(); begin(newPlayer(classId), 1); }));
$('btn-continue').addEventListener('click', () => {
  const save = loadGame();
  if (save) begin(save.player, save.depth); else begin(newPlayer(), 1);
});
if (hasSave()) $('btn-continue').classList.remove('hidden');
$('btn-respawn').addEventListener('click', () => { if (g) respawn(g); });
for (const b of document.querySelectorAll('#menu button')) b.addEventListener('click', () => togglePanel(b.dataset.panel));
window.addEventListener('beforeunload', () => { if (g) saveGame(g); });

function handleKeys() {
  for (const k of input.pressed) {
    if (PANEL_KEYS[k]) togglePanel(PANEL_KEYS[k]);
    else if (k === 'escape') closePanels();
    else if (k === 'm' && g) g.toasts.push(toggleMute() ? 'Sound off' : 'Sound on');
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (g) {
    handleKeys();
    R.updateMouse(g);
    if (!g.paused) update(g, dt);
    updateMusic(g, dt);
    R.render(g);
    hud.update(g);
    $('death').classList.toggle('hidden', g.state !== 'dead' || g.hitstop > 0);
  }
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
