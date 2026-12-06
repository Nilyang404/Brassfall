import { TAU } from '../core/util.js';

/** Trace a cog outline. Caller fills or strokes. */
export function cogPath(ctx, x, y, r, teeth, depth, rot = 0) {
  const n = teeth * 4;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    const rr = i % 4 < 2 ? r : r - depth;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Trace a spiky polygon alternating between two radii. */
export function spikePath(ctx, x, y, r, r2, points, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i / (points * 2)) * TAU;
    const rr = i % 2 ? r2 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const cache = new Map();
function sprite(key, size, draw) {
  let c = cache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    cache.set(key, c);
  }
  return c;
}

export const glowSprite = color => sprite('glow' + color, 64, (c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.18, hexA(color, 0.85));
  g.addColorStop(0.5, hexA(color, 0.25));
  g.addColorStop(1, hexA(color, 0));
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
});

export const lightSprite = () => sprite('light', 128, (c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
});

export const smokeSprite = () => sprite('smoke', 64, (c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(28,26,26,0.55)');
  g.addColorStop(1, 'rgba(28,26,26,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
});

export const debrisSprite = (shape, color) => sprite(shape + color, 40, (c, s) => {
  const m = s / 2;
  c.fillStyle = color;
  c.strokeStyle = 'rgba(0,0,0,0.65)';
  c.lineWidth = 2;
  if (shape === 'gear') {
    cogPath(c, m, m, 17, 8, 5);
    c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.beginPath(); c.arc(m - 3, m - 3, 9, 0, TAU); c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.arc(m, m, 5, 0, TAU); c.fill();
  } else if (shape === 'star') {
    spikePath(c, m, m, 18, 5, 4);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(m, m, 4, 0, TAU); c.fill();
  } else {
    c.beginPath(); c.moveTo(m - 15, m + 8); c.lineTo(m + 16, m); c.lineTo(m - 6, m - 11); c.closePath();
    c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.3)';
    c.beginPath(); c.moveTo(m - 6, m - 11); c.lineTo(m + 16, m); c.lineTo(m, m - 2); c.closePath(); c.fill();
  }
});
