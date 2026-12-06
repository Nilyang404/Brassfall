// Level generation, collision and pathing. No rendering here.
import { TAU, lerp, mulberry32 } from '../core/util.js';

export const TILE = 44;
export const MAP = 76;

/** Breadth-first distances (in tiles) from a tile; -1 = unreachable / beyond maxD. */
export function bfs(tiles, w, h, sx, sy, maxD = 9999) {
  const d = new Int16Array(w * h).fill(-1);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h || !tiles[sy * w + sx]) return d;
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;
  queue[tail++] = sy * w + sx;
  d[sy * w + sx] = 0;
  while (head < tail) {
    const i = queue[head++];
    const dd = d[i];
    if (dd >= maxD) continue;
    const x = i % w;
    if (x > 0 && tiles[i - 1] && d[i - 1] < 0) { d[i - 1] = dd + 1; queue[tail++] = i - 1; }
    if (x < w - 1 && tiles[i + 1] && d[i + 1] < 0) { d[i + 1] = dd + 1; queue[tail++] = i + 1; }
    if (i >= w && tiles[i - w] && d[i - w] < 0) { d[i - w] = dd + 1; queue[tail++] = i - w; }
    if (i < w * (h - 1) && tiles[i + w] && d[i + w] < 0) { d[i + w] = dd + 1; queue[tail++] = i + w; }
  }
  return d;
}

const DEFAULT_LAYOUT = { rooms: 14, dist: [10, 16], roomR: [3.5, 6.5], corridor: [1.5, 2.4], linear: 0.7 };
const span = (rng, [lo, hi]) => lo + rng() * (hi - lo);

/** A brush that opens floor tiles: ragged discs by default, clean squares for built halls. */
function makeBrush(tiles, w, h, rng, layout) {
  const ragged = layout.ragged || 0.9;
  return (cx, cy, r) => {
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        if (x < 2 || y < 2 || x > w - 3 || y > h - 3) continue;
        const open = layout.square
          ? Math.max(Math.abs(x - cx), Math.abs(y - cy)) <= r
          : (x - cx) ** 2 + (y - cy) ** 2 <= (r + rng() * ragged) ** 2;
        if (open) tiles[y * w + x] = 1;
      }
    }
  };
}

/**
 * Carve a level. `layout` (see data/zones.js LAYOUTS) sets the room count, spacing, room and
 * corridor size, how linear the chain is, and the boss arena radius.
 */
export function generateLevel(depth, seed, layout = DEFAULT_LAYOUT) {
  const rng = mulberry32(seed);
  const w = MAP, h = MAP;
  const tiles = new Uint8Array(w * h);
  const brush = makeBrush(tiles, w, h, rng, layout);
  const solo = layout.rooms <= 1;

  const first = solo
    ? { x: w >> 1, y: h >> 1, r: layout.roomR[0] }
    : { x: 10 + Math.floor(rng() * 8), y: 12 + Math.floor(rng() * (h - 24)), r: 4.5 };
  const rooms = [first];
  brush(first.x, first.y, first.r);
  for (let guard = 0; rooms.length < layout.rooms && guard < 900; guard++) {
    const from = rng() < layout.linear ? rooms[rooms.length - 1] : rooms[Math.floor(rng() * rooms.length)];
    const a = rng() * TAU, d = span(rng, layout.dist);
    const x = Math.round(from.x + Math.cos(a) * d), y = Math.round(from.y + Math.sin(a) * d);
    if (x < 10 || y < 10 || x > w - 11 || y > h - 11) continue;
    if (rooms.some(o => Math.hypot(o.x - x, o.y - y) < layout.dist[0] * 0.8)) continue;
    const steps = Math.ceil(d * 1.5), cw = span(rng, layout.corridor);
    for (let i = 0; i <= steps; i++) brush(lerp(from.x, x, i / steps), lerp(from.y, y, i / steps), cw);
    const room = { x, y, r: span(rng, layout.roomR) };
    brush(x, y, room.r);
    rooms.push(room);
  }

  const d = bfs(tiles, w, h, first.x, first.y);
  let bossRoom = rooms[rooms.length - 1];
  for (const r of rooms) if (d[r.y * w + r.x] > d[bossRoom.y * w + bossRoom.x]) bossRoom = r;
  if (!solo) {
    bossRoom.r = Math.min(layout.bossR || 7.5, bossRoom.x - 3, bossRoom.y - 3, w - 4 - bossRoom.x, h - 4 - bossRoom.y);
    brush(bossRoom.x, bossRoom.y, bossRoom.r);
  }

  // ragged brush edges can leave a floor tile joined only by its corner: fill those in
  const reach = bfs(tiles, w, h, first.x, first.y);
  for (let i = 0; i < tiles.length; i++) if (tiles[i] && reach[i] < 0) tiles[i] = 0;

  const center = r => ({ x: (r.x + 0.5) * TILE, y: (r.y + 0.5) * TILE });
  return { w, h, tiles, rooms, depth, seed, startRoom: first, bossRoom, start: center(first), bossPos: center(bossRoom) };
}

export function solid(L, px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) return true;
  return L.tiles[ty * L.w + tx] === 0;
}

const boxHits = (L, x, y, r) =>
  solid(L, x - r, y - r) || solid(L, x + r, y - r) || solid(L, x - r, y + r) || solid(L, x + r, y + r);

/** Move an entity with wall sliding. Returns true if a wall blocked it. */
export function moveCircle(L, e, dx, dy) {
  const r = Math.min(e.r * 0.7, TILE * 0.45);
  let hit = false;
  if (!boxHits(L, e.x + dx, e.y, r)) e.x += dx; else hit = true;
  if (!boxHits(L, e.x, e.y + dy, r)) e.y += dy; else hit = true;
  return hit;
}

export function hasLOS(L, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.ceil(d / 16);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (solid(L, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
  }
  return true;
}

/** Unit vector pointing downhill on a BFS distance field, or null if off the field. */
export function flowDir(L, flow, x, y) {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (tx < 1 || ty < 1 || tx >= L.w - 1 || ty >= L.h - 1) return null;
  const here = flow[ty * L.w + tx];
  if (here <= 0) return null;
  let best = here, bx = 0, by = 0;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      if (!ox && !oy) continue;
      const v = flow[(ty + oy) * L.w + tx + ox];
      if (v < 0 || v >= best) continue;
      // no cutting corners through walls
      if (ox && oy && (!L.tiles[ty * L.w + tx + ox] || !L.tiles[(ty + oy) * L.w + tx])) continue;
      best = v; bx = ox; by = oy;
    }
  }
  if (!bx && !by) return null;
  const gx = (tx + bx + 0.5) * TILE - x, gy = (ty + by + 0.5) * TILE - y;
  const len = Math.hypot(gx, gy) || 1;
  return { x: gx / len, y: gy / len };
}

/** Nearest open point to (x, y), searching outward a little. */
export function openPointNear(L, x, y, maxR = 200) {
  if (!solid(L, x, y)) return { x, y };
  for (let r = 20; r <= maxR; r += 20) {
    for (let a = 0; a < TAU; a += TAU / 12) {
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (!solid(L, px, py)) return { x: px, y: py };
    }
  }
  return null;
}
