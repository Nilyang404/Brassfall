// Comic effects of the Melee area: smears, impact streaks, ink ground cracks, jutting rocks,
// shock fans, sound arcs, the whirl, the charge wake, the lion hide, stun stars and taunt marks.
// Each entry draws one fx record (game side: game/skills/executors/meleeFx.js) with the shared
// kit from render3d/vfx.js: (kit, f, k, g), k = the record's progress 0..1.
// Shape language: ink first (a wider dark stroke under), flat colour on top, a thin bright edge.
// Timing: smears land at once and thin out; cracks snap open and linger; light is only an accent.
// Pure maths on the kit (no three.js import), so tests can draw with a stub kit.
const TAU = Math.PI * 2;
const INK = { r: 0.07, g: 0.055, b: 0.05 };
const SMEAR_H = 22, GROUND_H = 1.6;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = t => 1 - (1 - t) ** 3;
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const rgbCache = new Map();
/** '#rrggbb' → { r, g, b } in 0..1 (cached; do not mutate). */
export function rgb(hex) {
  let c = rgbCache.get(hex);
  if (!c) {
    const n = /^#[0-9a-f]{6}$/i.test(hex || '') ? parseInt(hex.slice(1), 16) : 0xffffff;
    c = Object.freeze({ r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 });
    rgbCache.set(hex, c);
  }
  return c;
}

/** An inked stroke from (x0, y0) to (x1, y1) at height h: dark and wide under, colour on top. */
function stroke(kit, x0, y0, x1, y1, h, w, c, h1 = h) {
  if (!(w > 0.15)) return;
  kit.beams.add(x0, h - 0.5, y0, x1, h1 - 0.5, y1, w * 1.7, 1, INK.r, INK.g, INK.b);
  kit.beams.add(x0, h, y0, x1, h1, y1, w, 1.4, c.r, c.g, c.b);
}

/** Where a follow-the-player record is centred this frame. */
const centre = (f, g) => (f.follow && g && g.player ? g.player : f);

/** Smear: a straight thrust (arc 0) or a crescent sweep; `hook` curls the end inward. */
function meleeSmear(kit, f, k) {
  const c = rgb(f.color), e = rgb(f.edge || '#ffffff'), fade = 1 - k * 0.85, w = f.width * fade;
  if (!f.arc) {
    const len = f.r * easeOut(clamp01(k / 0.3)), dx = Math.cos(f.ang), dy = Math.sin(f.ang);
    stroke(kit, f.x + dx * 18, f.y + dy * 18, f.x + dx * len, f.y + dy * len, SMEAR_H, w, c);
    stroke(kit, f.x + dx * 30, f.y + dy * 30, f.x + dx * len * 0.96, f.y + dy * len * 0.96, SMEAR_H + 1, w * 0.3, e);
    return;
  }
  const n = 14, sweep = easeOut(clamp01(k / 0.35)), a0 = f.ang - f.arc / 2, R = f.r * 0.85;
  const at = (t, r) => ({ x: f.x + Math.cos(a0 + t * f.arc) * r, y: f.y + Math.sin(a0 + t * f.arc) * r });
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    if (t1 > sweep) break;
    const fat = Math.sin(((t0 + t1) / 2) * Math.PI) ** 0.7, p0 = at(t0, R), p1 = at(t1, R);
    stroke(kit, p0.x, p0.y, p1.x, p1.y, SMEAR_H, w * (0.3 + fat), c);
    const q0 = at(t0, R + w * 0.45), q1 = at(t1, R + w * 0.45);
    stroke(kit, q0.x, q0.y, q1.x, q1.y, SMEAR_H + 1, w * 0.25 * fat, e);
    if (f.lines && i % 4 === 1) { const m0 = at(t0, R * 0.7), m1 = at(t1, R * 0.7); stroke(kit, m0.x, m0.y, m1.x, m1.y, SMEAR_H, 1.2, INK); }
  }
  if (f.hook && sweep >= 1) {
    let p = at(1, R);
    for (let i = 1; i <= 3; i++) { const q = at(1 + i * 0.05, R * (1 - i * 0.12)); stroke(kit, p.x, p.y, q.x, q.y, SMEAR_H, w * (0.6 - i * 0.12), c); p = q; }
  }
}

/** Ink cracks on the ground: radial (spread TAU) or a wedge; `grow` is how long they take to run out. */
function meleeCrack(kit, f, k) {
  const t = k * f.dur, grow = easeOut(clamp01(t / (f.grow || 0.12))), thin = 1 - clamp01((k - 0.6) / 0.4);
  const full = f.spread >= TAU - 0.01, c = rgb(f.color);
  for (let i = 0; i < f.n; i++) {
    const h1 = hash(f.seed + i), h2 = hash(f.seed + i * 3.7 + 1);
    const a = full ? (i / f.n) * TAU + h1 * 0.5 : f.ang + (f.n > 1 ? i / (f.n - 1) - 0.5 : 0) * f.spread * 0.9;
    const len = f.r * (0.55 + 0.45 * h2) * grow;
    let px = f.x + Math.cos(a) * 10, py = f.y + Math.sin(a) * 10;
    for (let s = 1; s <= 4; s++) {
      const d = (len * s) / 4, j = (hash(f.seed + i * 11 + s) - 0.5) * 22 * (s < 4 ? 1 : 0.4);
      const nx = f.x + Math.cos(a) * d - Math.sin(a) * j, ny = f.y + Math.sin(a) * d + Math.cos(a) * j;
      kit.beams.add(px, GROUND_H, py, nx, GROUND_H, ny, (5 - s) * 1.3 * thin, 0.8, c.r, c.g, c.b);
      if (s === 2 && h1 > 0.45) {
        const b = a + (h2 > 0.5 ? 0.7 : -0.7);
        kit.beams.add(nx, GROUND_H, ny, nx + Math.cos(b) * len * 0.22, GROUND_H, ny + Math.sin(b) * len * 0.22, 1.6 * thin, 0.8, c.r, c.g, c.b);
      }
      px = nx; py = ny;
    }
  }
}

/** Chunky rocks that jut up and sink back; a wedge (spread < TAU) ripples out over `grow`. */
function meleeRocks(kit, f, k) {
  const t = k * f.dur, full = !(f.spread < TAU), pieces = kit.crowns.blade || kit.crowns.cone;
  for (let i = 0; i < f.n; i++) {
    const h1 = hash(f.seed + i), h2 = hash(f.seed + i * 5.3 + 2), h3 = hash(f.seed + i * 1.9 + 4);
    const a = full ? (i / f.n) * TAU + h1 : f.ang + (h1 - 0.5) * f.spread;
    const d = f.r * (full ? 0.35 + 0.6 * h2 : 0.15 + 0.85 * (i + 0.5) / f.n);
    const start = full ? 0 : (d / f.r) * (f.grow || 0.25), u = (t - start) / 0.32;
    if (u <= 0 || u >= 1) continue;
    const up = u < 0.3 ? easeOut(u / 0.3) : 1 - (u - 0.3) / 0.7, len = (14 + 22 * h3) * up, th = (7 + 6 * h2) * up;
    const x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d, lean = (h3 - 0.5) * 0.6;
    const c = i % 3 === 0 ? INK : rgb(f.color), shade = i % 2 ? 0.8 : 1;
    pieces.add(x, 0, y, x + Math.cos(a) * len * lean, len, y + Math.sin(a) * len * lean, th, th, c.r * shade, c.g * shade, c.b * shade);
  }
}

/** The uppercut: a vertical streak thrown up from the target. */
function meleeUpper(kit, f, k) {
  const c = rgb(f.color), top = 20 + 90 * easeOut(clamp01(k / 0.25)), w = 7 * (1 - k);
  if (w < 0.3) return;
  kit.beams.add(f.x, 6, f.y, f.x, top, f.y, w * 1.8, w * 1.8, INK.r, INK.g, INK.b);
  kit.beams.add(f.x, 8, f.y, f.x, top + 2, f.y, w, w * 2.2, c.r, c.g, c.b);
}

/** Sound arcs: `n` inked partial rings fanning out one after another. */
function meleeArcs(kit, f, k) {
  const c = rgb(f.color);
  for (let j = 0; j < f.n; j++) {
    const u = clamp01((k - j * 0.14) / 0.6);
    if (u <= 0 || u >= 1) continue;
    const r = 40 + f.r * easeOut(u), w = 6 * (1 - u) + 1, seg = 9;
    for (let i = 0; i < seg; i++) {
      const a0 = f.ang - f.arc + (i / seg) * f.arc * 2, a1 = f.ang - f.arc + ((i + 1) / seg) * f.arc * 2;
      stroke(kit, f.x + Math.cos(a0) * r, f.y + Math.sin(a0) * r, f.x + Math.cos(a1) * r, f.y + Math.sin(a1) * r, 18, w, c);
    }
  }
}

/** One turn of a whirl: a full circular smear (bronze with motion lines, or smoke and embers). */
function meleeSpin(kit, f, k, g) {
  const o = centre(f, g), t = k * f.dur, head = t * 22 + hash(f.x) * TAU, n = 16, R = f.r * 0.82;
  const c = rgb(f.color), e = rgb(f.edge), fade = 1 - k * 0.7;
  for (let i = 0; i < n; i++) {
    const a0 = head - (i / n) * TAU * 0.85, a1 = head - ((i + 1) / n) * TAU * 0.85, tail = 1 - i / n;
    const x0 = o.x + Math.cos(a0) * R, y0 = o.y + Math.sin(a0) * R, x1 = o.x + Math.cos(a1) * R, y1 = o.y + Math.sin(a1) * R;
    if (f.style === 'censer') {
      if (i % 2 === 0) kit.puffs.add(x0, SMEAR_H, y0, a0, i, 9 * tail * fade + 2, 0.36, 0.34, 0.32);
      if (i % 3 === 0) kit.dots.add(x0, SMEAR_H + 6, y0, 6 * tail, e.r, e.g, e.b, tail * fade);
    } else {
      stroke(kit, x0, y0, x1, y1, SMEAR_H, 12 * tail * fade, c);
      if (i < 4) stroke(kit, x0, y0, x1, y1, SMEAR_H + 1, 3 * fade, e);
      if (i % 5 === 2) {
        const r2 = R + 16;
        stroke(kit, o.x + Math.cos(a0) * r2, o.y + Math.sin(a0) * r2, o.x + Math.cos(a1) * r2, o.y + Math.sin(a1) * r2, SMEAR_H - 4, 1.2, INK);
      }
    }
  }
}

/** Charge wake: speed lines behind the hero and dust at the heels. */
function meleeWake(kit, f, k, g) {
  const p = g && g.player, dash = p && p.dash;
  if (!p || !dash) return;
  const c = rgb(f.color), bx = -dash.x, by = -dash.y, sx = -by, sy = bx;
  for (let i = 0; i < 5; i++) {
    const off = (i - 2) * 9, back = 22 + hash(i + Math.floor(k * 30)) * 18, len = 50 + hash(i * 7 + k) * 40;
    const x0 = p.x + sx * off + bx * back, y0 = p.y + sy * off + by * back;
    stroke(kit, x0, y0, x0 + bx * len, y0 + by * len, 16 + i * 4, 2.2, c);
  }
  const d = rgb(f.dust);
  kit.puffs.add(p.x + bx * 26, 8, p.y + by * 26, k * 20, k * 13, 8 + 4 * hash(k * 50), d.r, d.g, d.b);
}

/** Flat shock fan on the ground: rays and a broken outer band. */
function meleeFan(kit, f, k) {
  const c = rgb(f.color), grow = easeOut(clamp01(k / 0.3)), w = 7 * (1 - k), R = f.r * grow, rays = 7;
  for (let i = 0; i < rays; i++) {
    const a = f.ang + (i / (rays - 1) - 0.5) * f.arc * 1.8, r0 = R * 0.3;
    stroke(kit, f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0, f.x + Math.cos(a) * R, f.y + Math.sin(a) * R, 3, w * (i % 2 ? 0.6 : 1), c);
  }
  for (let i = 0; i < 8; i += 2) {
    const a0 = f.ang - f.arc + (i / 8) * f.arc * 2, a1 = f.ang - f.arc + ((i + 1) / 8) * f.arc * 2;
    stroke(kit, f.x + Math.cos(a0) * R, f.y + Math.sin(a0) * R, f.x + Math.cos(a1) * R, f.y + Math.sin(a1) * R, 3.5, w * 0.8, c);
  }
}

/** The lion hide: a tawny wrap for a few frames, then a faint gold rim while it lasts. */
function meleeHide(kit, f, k, g) {
  const o = centre(f, g), t = k * f.dur, c = rgb(f.color), e = rgb(f.edge), r = 17;
  if (t < 0.12) {
    const wrap = easeOut(t / 0.12);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.3, x = o.x + Math.cos(a) * r * (1.6 - 0.6 * wrap), y = o.y + Math.sin(a) * r * (1.6 - 0.6 * wrap);
      kit.beams.add(x, 6, y, x, 46 - (i % 2) * 6, y, 9, 9, c.r, c.g, c.b);
    }
    kit.star(o.x, 48, o.y, 14 * wrap, f.color, 1, 0.4);
    return;
  }
  const a = 1 - clamp01((k - 0.85) / 0.15), w = 1.4 * a, n = 20;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU;
    kit.beams.add(o.x + Math.cos(a0) * r, 30, o.y + Math.sin(a0) * r, o.x + Math.cos(a1) * r, 30, o.y + Math.sin(a1) * r, w, w, e.r, e.g, e.b);
  }
}

/** A grey winged sandal left where the feint began. */
function meleeSandal(kit, f, k) {
  const c = rgb(f.color), fade = 1 - k, lift = k * 14, dx = Math.cos(f.ang), dy = Math.sin(f.ang), sx = -dy, sy = dx;
  const heel = { x: f.x - dx * 12, y: f.y - dy * 12 }, toe = { x: f.x + dx * 14, y: f.y + dy * 14 };
  stroke(kit, heel.x, heel.y, toe.x, toe.y, 6 + lift, 8 * fade, c);
  for (let i = 0; i < 3; i++) {
    const back = 10 + i * 6, up = 16 + i * 5, out = (i + 1) * 4;
    stroke(kit, heel.x + sx * 4, heel.y + sy * 4, heel.x - dx * back + sx * out, heel.y - dy * back + sy * out, 9 + lift, 3 * fade, c, up + lift);
  }
}

/** Two speed lines behind a flying discus. */
function meleeDiscTrail(kit, f, k, g) {
  const pr = f.pr;
  if (!pr || !g || !g.proj || !g.proj.includes(pr)) return;
  const sp = Math.hypot(pr.vx, pr.vy) || 1, bx = -pr.vx / sp, by = -pr.vy / sp, c = rgb(f.color);
  for (const s of [-1, 1]) {
    const ox = -by * s * 9, oy = bx * s * 9, x0 = pr.x + ox + bx * 18, y0 = pr.y + oy + by * 18;
    stroke(kit, x0, y0, x0 + bx * 46, y0 + by * 46, 22, 2, c);
  }
}

/** Little bronze stars circling a stunned monster's head. */
function meleeStun(kit, f, k) {
  const e = f.e;
  if (!e || e.dead) return;
  const t = k * f.dur, h = 20 + e.r * 2.3, R = Math.max(10, e.r * 0.7);
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + (i / 3) * TAU;
    kit.star(e.x + Math.cos(a) * R, h + Math.sin(a * 2) * 2, e.y + Math.sin(a) * R, 5, f.color, 1, a);
  }
}

/** A red "!" shape over a taunted monster. */
function meleeTaunt(kit, f, k) {
  const e = f.e;
  if (!e || e.dead) return;
  const c = rgb(f.color), pop = easeOut(clamp01(k / 0.12)), h = 30 + e.r * 2.4, w = 4 * pop * (k > 0.8 ? (1 - k) / 0.2 : 1);
  if (w < 0.3) return;
  kit.beams.add(e.x, h + 6, e.y, e.x, h + 6 + 15 * pop, e.y, w * 1.8, w * 1.8, INK.r, INK.g, INK.b);
  kit.beams.add(e.x, h + 6.5, e.y, e.x, h + 6 + 15 * pop, e.y, w, w, c.r, c.g, c.b);
  kit.beams.add(e.x, h, e.y, e.x, h + 3.5 * pop, e.y, w, w, c.r, c.g, c.b);
}

/** A dotted dust arc from take-off to landing; each puff appears as the hero passes it. */
function meleeLeapArc(kit, f, k) {
  const t = k * f.dur, n = 9, c = rgb(f.color);
  for (let i = 1; i < n; i++) {
    const u = i / n, born = u * f.fly, age = (t - born) / 0.35;
    if (age <= 0 || age >= 1) continue;
    const x = f.x + (f.x1 - f.x) * u, y = f.y + (f.y1 - f.y) * u, h = 12 + Math.sin(u * Math.PI) * 80;
    kit.puffs.add(x, h, y, i, i * 2, 7 * (1 - age), c.r, c.g, c.b);
  }
}

export const MELEE_VFX = Object.freeze({
  meleeSmear, meleeCrack, meleeRocks, meleeUpper, meleeArcs, meleeSpin, meleeWake, meleeFan,
  meleeHide, meleeSandal, meleeDiscTrail, meleeStun, meleeTaunt, meleeLeapArc,
});
