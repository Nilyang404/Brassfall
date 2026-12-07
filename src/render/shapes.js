import { TAU } from '../core/util.js';

/** Trace a rosette: a ring of rounded petals `depth` deep. Caller fills or strokes. */
export function rosettePath(ctx, x, y, r, petals, depth, rot = 0) {
  const n = petals * 12;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, rr = r - depth + depth * Math.abs(Math.sin(a * petals * 0.5));
    const px = x + Math.cos(a + rot) * rr, py = y + Math.sin(a + rot) * rr;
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
