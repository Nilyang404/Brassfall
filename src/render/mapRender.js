// Pre-renders a level's floor and walls into one canvas (decals are stamped onto it later).
import { TAU, mulberry32 } from '../core/util.js';
import { TILE } from '../game/world.js';
import { cogPath, hexA } from './shapes.js';

const THEMES = [
  { floor: [118, 122, 156], wall: '#9a7a4e', hi: '#d8b070', face: '#1c1915', glow: '#ff8a2a', inlay: '#c9963c' },
  { floor: [86, 142, 148], wall: '#4f8a90', hi: '#8ad0d0', face: '#111a1b', glow: '#3ff0d0', inlay: '#5fb8a8' },
  { floor: [136, 110, 176], wall: '#8064b0', hi: '#b494e4', face: '#17121f', glow: '#c06bff', inlay: '#9a7ad0' },
  { floor: [166, 112, 100], wall: '#a8604e', hi: '#e09478', face: '#1f1212', glow: '#ff4a4a', inlay: '#c96a50' },
];

/**
 * pack: a painted texture pack (see packs.js) or null. With a pack the canvas becomes a
 * transparent overlay — shadows, vents and inlays — laid over the pack's floor texture.
 */
export function buildLevelCanvas(L, pack = null) {
  const { w, h, tiles } = L;
  const T = TILE;
  const bare = !!pack;
  const base = THEMES[(L.depth - 1) % THEMES.length];
  const tint = bare ? pack : L.zone;
  const theme = tint && tint.glow ? { ...base, glow: tint.glow, inlay: tint.inlay || base.inlay } : base;
  const rng = mulberry32(L.seed ^ 0x9e3779b9);
  const canvas = document.createElement('canvas');
  canvas.width = w * T; canvas.height = h * T;
  const c = canvas.getContext('2d');
  const floorAt = (x, y) => x >= 0 && y >= 0 && x < w && y < h && tiles[y * w + x] === 1;
  const vents = [];

  if (!bare) { c.fillStyle = '#06070a'; c.fillRect(0, 0, canvas.width, canvas.height); }

  // floor plates
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!floorAt(x, y)) continue;
      const px = x * T, py = y * T;
      const v = Math.floor(rng() * 22) - 11;
      if (!bare) {
      c.fillStyle = `rgb(${theme.floor[0] + v},${theme.floor[1] + v},${theme.floor[2] + v})`;
      c.fillRect(px, py, T, T);
      // painted bevel: a lighter wedge toward the light, a darker one away from it
      c.fillStyle = 'rgba(255,255,255,0.07)';
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + T, py); c.lineTo(px, py + T); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.fillRect(px + 2, py + 2, T - 4, 2); c.fillRect(px + 2, py + 2, 2, T - 4);
      c.fillStyle = 'rgba(12,8,22,0.8)';
      c.fillRect(px, py + T - 2, T, 2); c.fillRect(px + T - 2, py, 2, T);
      c.fillStyle = 'rgba(0,0,0,0.45)';
      for (const [ox, oy] of [[5, 5], [T - 7, 5], [5, T - 7], [T - 7, T - 7]]) c.fillRect(px + ox, py + oy, 2, 2);
      }
      const roll = rng();
      if (roll < 0.05 && !bare) {
        c.fillStyle = 'rgba(0,0,0,0.5)';
        for (let i = 0; i < 5; i++) c.fillRect(px + 8, py + 9 + i * 6, T - 16, 3);
      } else if (roll < 0.072 && !bare) {
        c.fillStyle = 'rgba(0,0,0,0.6)';
        c.fillRect(px + 7, py + 7, T - 14, T - 14);
        c.fillStyle = hexA(theme.glow, 0.75);
        for (let i = 0; i < 4; i++) c.fillRect(px + 10, py + 11 + i * 6, T - 20, 2);
        vents.push((x + 0.5) * T, (y + 0.5) * T);
      } else if (roll < 0.09 && !bare) {
        c.strokeStyle = hexA(theme.inlay, 0.22);
        c.lineWidth = 2;
        cogPath(c, px + T / 2, py + T / 2, 15, 8, 4, rng() * TAU);
        c.stroke();
      } else if (roll < 0.16 && !bare) {
        c.fillStyle = 'rgba(0,0,0,0.16)';
        c.beginPath();
        c.ellipse(px + rng() * T, py + rng() * T, 8 + rng() * 14, 5 + rng() * 9, rng() * TAU, 0, TAU);
        c.fill();
      }
    }
  }

  // great cog inlays in each chamber
  for (const room of L.rooms) {
    const cx = (room.x + 0.5) * T, cy = (room.y + 0.5) * T, r = room.r * T * 0.62;
    c.strokeStyle = hexA(theme.inlay, bare ? 0.34 : 0.2);
    c.lineWidth = bare ? 4 : 3;
    cogPath(c, cx, cy, r, Math.round(r / 11), 9, rng() * TAU); c.stroke();
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(cx, cy, r * 0.72, 0, TAU); c.stroke();
    c.beginPath(); c.arc(cx, cy, r * 0.25, 0, TAU); c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * r * 0.25, cy + Math.sin(a) * r * 0.25);
      c.lineTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
      c.stroke();
    }
  }

  // walls (drawn over any inlay overflow)
  for (let y = 0; !bare && y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (floorAt(x, y)) continue;
      const px = x * T, py = y * T;
      let near = false;
      for (let oy = -1; oy <= 1 && !near; oy++) for (let ox = -1; ox <= 1; ox++) if (floorAt(x + ox, y + oy)) { near = true; break; }
      if (!near) { c.fillStyle = '#06070a'; c.fillRect(px, py, T, T); continue; }
      c.fillStyle = theme.wall;
      c.fillRect(px, py, T, T);
      c.fillStyle = hexA(theme.hi, 0.55);
      c.fillRect(px, py, T, 3);
      c.fillStyle = 'rgba(0,0,0,0.3)';
      c.fillRect(px + T - 2, py, 2, T); c.fillRect(px, py, 1, T);
      if (floorAt(x, y + 1)) {
        c.fillStyle = theme.face;
        c.fillRect(px, py + T * 0.5, T, T * 0.5);
        c.fillStyle = hexA(theme.hi, 0.8);
        c.fillRect(px, py + T * 0.5 - 2, T, 2);
        c.fillStyle = hexA(theme.inlay, 0.35);
        c.fillRect(px + 6, py + T * 0.5 + 7, 3, 3); c.fillRect(px + T - 9, py + T * 0.5 + 7, 3, 3);
      }
    }
  }

  // contact shadows under walls
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!floorAt(x, y)) continue;
      const px = x * T, py = y * T;
      if (!floorAt(x, y - 1)) {
        const g = c.createLinearGradient(0, py, 0, py + 20);
        g.addColorStop(0, 'rgba(8,4,16,0.6)'); g.addColorStop(1, 'rgba(8,4,16,0)');
        c.fillStyle = g; c.fillRect(px, py, T, 20);
      }
      if (!floorAt(x - 1, y)) {
        const g = c.createLinearGradient(px, 0, px + 12, 0);
        g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(px, py, 12, T);
      }
    }
  }

  // minimap
  const mini = document.createElement('canvas');
  mini.width = w * 2; mini.height = h * 2;
  const m = mini.getContext('2d');
  m.fillStyle = hexA(theme.inlay, 0.55);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (floorAt(x, y)) m.fillRect(x * 2, y * 2, 2, 2);

  L.canvas = canvas; L.ctx = c; L.vents = vents; L.mini = mini; L.theme = theme; L.pack = pack;
}
