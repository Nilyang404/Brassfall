// Boot, main loop and top-level UI wiring.
import './locales/index.js';
import { initLocale, onLocaleChange, t } from './core/i18n.js';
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
import { renderLadderPanel } from './ui/ladderPanel.js';
import { renderSettingsPanel } from './ui/settingsPanel.js';
import { applyStaticText, createLadderSession } from './ui/shell.js';

initLocale();
applyStaticText();
const canvas = $('game');
initInput(canvas);
const R = createRenderer(canvas, $('overlay'));
const hud = createHud();
const PANELS = { char: renderCharPanel, tree: renderTreePanel, skills: renderSkillsPanel, world: renderWorldPanel, ladder: renderLadderPanel, settings: renderSettingsPanel };
const SYSTEM_PANELS = ['ladder', 'settings']; // these need no game and also open from the title screen
const PANEL_KEYS = { c: 'char', i: 'char', p: 'tree', g: 'skills', l: 'world', k: 'ladder', o: 'settings' };
const LOOM_REACH = 110;

let g = null;
let openPanel = null;
const ladder = createLadderSession(msg => { if (g) g.toasts.push(msg); });
const systemCtx = { kind: ladder.kind, list: ladder.list, profile: ladder.profile, setProfile: ladder.setProfile, runId: () => (g ? g.player.run.id : null) };

function closePanels() {
  for (const name of Object.keys(PANELS)) $(`panel-${name}`).classList.add('hidden');
  hideTip();
  if (openPanel && g) { saveGame(g); ladder.flush(g.player); }
  openPanel = null;
  if (g) g.paused = false;
}

const drawPanel = name => PANELS[name]($(`panel-${name}`), SYSTEM_PANELS.includes(name) ? systemCtx : g, closePanels);

function togglePanel(name) {
  const system = SYSTEM_PANELS.includes(name);
  if (g ? g.state !== 'play' : !system) return;
  const same = openPanel === name;
  closePanels();
  if (same) return;
  openPanel = name;
  if (g) g.paused = true;
  input.mouse.lmb = false; input.mouse.rmb = false;
  drawPanel(name);
  $(`panel-${name}`).classList.remove('hidden');
  sfx('ui');
}

onLocaleChange(() => {
  applyStaticText();
  hud.refresh();
  if (openPanel) drawPanel(openPanel);
});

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
$('btn-ladder').addEventListener('click', () => togglePanel('ladder'));
$('btn-settings').addEventListener('click', () => togglePanel('settings'));
$('btn-respawn').addEventListener('click', () => { if (g) respawn(g); });
for (const b of document.querySelectorAll('#menu button')) b.addEventListener('click', () => togglePanel(b.dataset.panel));
window.addEventListener('beforeunload', () => { if (g) { saveGame(g); ladder.flush(g.player); } });

/** True when the player stands at the loom in the hub. */
function nearLoom() {
  const p = g.player;
  return g.props.some(pr => pr.loom && Math.hypot(pr.x - p.x, pr.y - p.y) < LOOM_REACH);
}

function handleKeys() {
  for (const k of input.pressed) {
    if (PANEL_KEYS[k]) togglePanel(PANEL_KEYS[k]);
    else if (k === 'escape') closePanels();
    else if (k === 'm' && g) g.toasts.push(toggleMute() ? t('Sound off') : t('Sound on'));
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
    if (!g.paused) { update(g, dt); ladder.tick(g.player, dt); }
    updateMusic(g, dt);
    R.render(g);
    hud.update(g);
    $('death').classList.toggle('hidden', g.state !== 'dead' || g.hitstop > 0);
  }
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
