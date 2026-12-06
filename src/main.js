// Boot, main loop and top-level UI wiring.
import { endFrame, initInput, input } from './core/input.js';
import { initAudio, sfx, toggleMute, updateMusic } from './core/audio.js';
import { createGame, enterZone, respawn, update } from './game/game.js';
import { ZONE_BY_ID } from './data/zones.js';
import { clearSave, hasSave, loadGame, newPlayer, saveGame } from './game/state.js';
import { createRenderer } from './render3d/renderer.js';
import { createHud } from './ui/hud.js';
import { $, hideTip } from './ui/dom.js';
import { renderCharPanel } from './ui/charPanel.js';
import { renderTreePanel } from './ui/treePanel.js';
import { renderSkillsPanel } from './ui/skillsPanel.js';
import { showClassSelect } from './ui/classSelect.js';
import { renderWorldPanel } from './ui/worldPanel.js';

const canvas = $('game');
initInput(canvas);
const R = createRenderer(canvas, $('overlay'));
const hud = createHud();
const PANELS = { char: renderCharPanel, tree: renderTreePanel, skills: renderSkillsPanel, world: renderWorldPanel };
const PANEL_KEYS = { c: 'char', i: 'char', p: 'tree', g: 'skills', l: 'world' };
const LOOM_REACH = 110;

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

function begin(player, zoneId) {
  initAudio();
  g = createGame(player);
  g.state = 'play';
  g.onLevelBuilt = R.setLevel;
  g.setPack = R.setPack;
  enterZone(g, ZONE_BY_ID[zoneId] || ZONE_BY_ID[player.story.at]);
  $('title').classList.add('hidden');
  hud.show(true);
  window.__theomachia = g; // handy for debugging from the console
}

$('btn-new').addEventListener('click', () => showClassSelect(classId => { clearSave(); begin(newPlayer(classId)); }));
$('btn-continue').addEventListener('click', () => {
  const save = loadGame();
  if (save) begin(save.player, save.zone); else begin(newPlayer());
});
if (hasSave()) $('btn-continue').classList.remove('hidden');
$('btn-respawn').addEventListener('click', () => { if (g) respawn(g); });
for (const b of document.querySelectorAll('#menu button')) b.addEventListener('click', () => togglePanel(b.dataset.panel));
window.addEventListener('beforeunload', () => { if (g) saveGame(g); });

/** True when the player stands at the loom in the hub. */
function nearLoom() {
  const p = g.player;
  return g.props.some(pr => pr.loom && Math.hypot(pr.x - p.x, pr.y - p.y) < LOOM_REACH);
}

function handleKeys() {
  for (const k of input.pressed) {
    if (PANEL_KEYS[k]) togglePanel(PANEL_KEYS[k]);
    else if (k === 'escape') closePanels();
    else if (k === 'm' && g) g.toasts.push(toggleMute() ? 'Sound off' : 'Sound on');
    else if (k === 'f' && g && !openPanel && nearLoom()) togglePanel('world');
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
