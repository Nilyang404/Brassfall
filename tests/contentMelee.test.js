// Melee area content: the roster's melee actives as data, their executors in simulated fights,
// and the comic effects they leave for the renderer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SKILLS } from '../src/data/skills/index.js';
import { EXECUTE, CHANNEL_TYPES } from '../src/game/skills/index.js';
import { familyOf } from '../src/game/skills/pose.js';
import { hurtPlayer } from '../src/game/combat.js';
import { ensureCombat } from '../src/game/combat/shared.js';
import { solid } from '../src/game/world.js';
import { MELEE_VFX, rgb } from '../src/render3d/vfxSkills/melee.js';
import { SKILL_VFX } from '../src/render3d/vfxSkills/index.js';
import { inCone, inLine, withGain } from '../src/game/skills/executors/meleeKit.js';
import { spendUse } from '../src/game/skills/executors/meleeMove.js';
import { damageTaken, equipSkill, play, releaseInput, skillArena } from './helpers/sim.js';

const ROSTER = JSON.parse(readFileSync(new URL('../docs/roster.json', import.meta.url), 'utf8'));
const MINE = ['harpeCut', 'tremor', 'boltStrike', 'feint', 'kouretes', 'marathonCharge', 'lionSkin', 'stentorCry',
  'spearThrust', 'shieldBash', 'earthshaker', 'pankration', 'leap', 'warPaean', 'sacrificialBlade', 'discus', 'censer'];
const rosterOf = id => ROSTER.actives.find(a => a.id === id);

/** Put the arena's monsters at offsets (dx, dy) from the player, turned to face open floor. */
function place(g, spots) {
  const p = g.player, a = g.dir, c = Math.cos(a), s = Math.sin(a);
  g.enemies.forEach((e, i) => { const [dx, dy] = spots[i % spots.length]; e.x = p.x + dx * c - dy * s; e.y = p.y + dx * s + dy * c; e.kx = 0; e.ky = 0; });
  g.mouseW.x = p.x + c * 200; g.mouseW.y = p.y + s * 200;
}

function arena(id, { count = 1, spots = [[60, 0]], free = false, life = 1e7, slot = 'lmb' } = {}) {
  const g = skillArena({ count, dist: 120, life, free });
  equipSkill(g, id, [], slot);
  g.dir = openDirection(g, 440);
  place(g, spots);
  return g;
}

/** Wait out the current skill's recovery, then use the skill in `slot` once and run `after` seconds. */
function use(g, slot = 'lmb', after = 0.05) {
  for (let i = 0; i < 120 && (g.player.lockT > 0 || g.player.dash); i++) play(g, 1 / 60);
  play(g, after, { tap: [slot] });
}

/** Run frame by frame, collecting every effect kind seen. */
function watch(g, seconds, opts = {}) {
  const seen = new Set();
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    play(g, 1 / 60, i === 0 ? opts : (opts.hold ? { hold: opts.hold } : {}));
    for (const f of g.fx) seen.add(f.kind);
  }
  return seen;
}

/** A direction from the player with open floor for `len`. */
function openDirection(g, len) {
  const p = g.player;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    let clear = true;
    for (let d = 0; d <= len && clear; d += 15) clear = !solid(g.level, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
    if (clear) return a;
  }
  throw new Error('no open direction in the arena');
}

/** Run `fn` with Math.random fixed at 0.5: no crits, no variance. */
function steady(fn) {
  const rnd = Math.random;
  Math.random = () => 0.5;
  try { return fn(); } finally { Math.random = rnd; }
}

test('melee roster: every skill exists with the roster numbers, its weapon field and a real executor', () => {
  for (const id of MINE) {
    const s = SKILLS[id], r = rosterOf(id);
    assert.ok(s, `${id} exists`);
    assert.ok(r, `${id} is in the roster`);
    assert.equal(typeof EXECUTE[s.type], 'function', `${id}: executor ${s.type}`);
    assert.equal(s.kind, r.kind, `${id} kind`);
    assert.equal(s.reqLevel, r.reqLevel, `${id} reqLevel`);
    assert.equal(s.cost, r.cost, `${id} cost`);
    assert.equal(s.castTime, r.time, `${id} time`);
    assert.equal(s.cd || 0, r.cd || 0, `${id} cooldown`);
    assert.deepEqual([...s.tags].sort(), [...r.tags].sort(), `${id} tags`);
    if (r.weaponPct) assert.equal(s.eff, r.weaponPct / 100, `${id} eff = weaponPct`);
    assert.ok(s.weapon === null || (Array.isArray(s.weapon) && s.weapon.length > 0), `${id} weapon field`);
    if (s.channel) assert.ok(CHANNEL_TYPES.includes(s.type), `${id} channels`);
  }
});

test('melee roster: every skill picks a sensible hero animation family', () => {
  const want = { spearThrust: 'strike', shieldBash: 'strike', earthshaker: 'slam', tremor: 'slam', leap: 'movement', kouretes: 'spin', censer: 'spin',
    stentorCry: 'warcry', warPaean: 'warcry', lionSkin: 'guard', marathonCharge: 'guard', discus: 'throw', feint: 'strike' };
  for (const [id, fam] of Object.entries(want)) assert.equal(familyOf(SKILLS[id]), fam, id);
});

test('Dory Thrust pierces a line; every third thrust knocks back', () => {
  const g = arena('spearThrust', { count: 3, spots: [[50, 0], [110, 0], [170, 0]] });
  for (const e of g.enemies) e.frozen = false;
  play(g, 0.1, { tap: ['lmb'] });
  assert.ok(g.enemies.every(e => e.life < e.maxLife), 'all three in the line are hit');
  const off = arena('spearThrust', { spots: [[60, 90]] });
  play(off, 0.1, { tap: ['lmb'] });
  assert.equal(damageTaken(off), 0, 'nothing beside the line is hit');
  const k = arena('spearThrust', { spots: [[60, 0]], free: true });
  k.player.combo = { spearThrust: 2 };
  const e = k.enemies[0], x0 = e.x, y0 = e.y;
  play(k, 0.02, { tap: ['lmb'] });
  assert.ok(Math.hypot(e.kx, e.ky) > 200 || Math.hypot(e.x - x0, e.y - y0) > 3, 'the third thrust hurls back');
  releaseInput();
});

test('Aspis Bash stuns what it hits; a shield adds damage', () => {
  const g = arena('shieldBash', { count: 2, spots: [[60, 20], [60, -20]], free: true });
  play(g, 0.3, { tap: ['lmb'] });
  assert.ok(g.enemies.every(e => e.life < e.maxLife), 'the arc hits both');
  assert.ok(g.enemies.every(e => e.freeze > 0), 'both are stunned');
  assert.ok(g.fx.some(f => f.kind === 'meleeStun'), 'stun stars');
  releaseInput();
});

test('Earthshaker: the aftershock lands later, wider and harder', () => {
  const g = arena('earthshaker', { spots: [[100, 0]] });
  const [first, second] = steady(() => {
    play(g, 0.2, { tap: ['lmb'] });
    const one = damageTaken(g);
    play(g, 1.0);
    return [one, damageTaken(g) - one];
  });
  assert.ok(first > 0, 'the slam hits');
  assert.ok(second > first * 1.1, `aftershock ${second} vs ${first}`);
  const far = arena('earthshaker', { spots: [[190, 0]] });
  play(far, 0.2, { tap: ['lmb'] });
  assert.equal(damageTaken(far), 0, 'outside the first ring');
  play(far, 1.0);
  assert.ok(damageTaken(far) > 0, 'inside the aftershock');
  assert.equal(SKILLS.earthshaker.cd, undefined, 'no cooldown');
});

test('Pankration: up to three targets; every fifth blow is an uppercut that lifts (stuns)', () => {
  const g = arena('pankration', { count: 4, spots: [[50, 0], [80, 30], [80, -30], [60, 60]], free: true });
  play(g, 0.05, { tap: ['lmb'] });
  assert.equal(g.enemies.filter(e => e.life < e.maxLife).length, 3, 'the target and two beside it');
  g.player.combo = { pankration: 4 };
  play(g, 0.4, { tap: ['lmb'] });
  assert.ok(g.enemies.some(e => e.freeze > 0), 'the uppercut lifts');
  assert.ok(g.fx.some(f => f.kind === 'meleeUpper'), 'vertical streak');
  releaseInput();
});

test('Harpe Reap always bleeds and a reopened wound bleeds harder', () => {
  const g = arena('harpeCut', { spots: [[50, 0]] });
  const e = g.enemies[0];
  play(g, 0.05, { tap: ['lmb'] });
  assert.ok(e.bleed && e.bleed.dps > 0 && e.bleed.t > 0, 'bleeding');
  const base = e.harpe.base;
  use(g);
  assert.ok(e.harpe.n >= 1, 'a stack');
  assert.ok(e.bleed.dps >= base * 1.24, `deeper: ${e.bleed.dps} vs ${base}`);
  for (let i = 0; i < 5; i++) use(g);
  assert.equal(e.harpe.n, 3, 'stacks to three');
  assert.ok(e.bleed.dps <= e.harpe.base * 1.75 + 1e-6, 'no compounding past 75%');
});

test('Tremor: the fissure ripples out, hits far down the cone and stuns', () => {
  const g = arena('tremor', { count: 2, spots: [[300, 0], [0, 200]], free: true });
  play(g, 0.05, { tap: ['lmb'] });
  assert.equal(damageTaken(g), 0, 'the ripple has not arrived');
  play(g, 0.4);
  const [ahead, beside] = g.enemies;
  assert.ok(ahead.life < ahead.maxLife && ahead.freeze > 0, 'far down the cone, stunned');
  assert.equal(beside.life, beside.maxLife, 'outside the cone');
  assert.ok(g.fx.some(f => f.kind === 'meleeCrack') && g.fx.some(f => f.kind === 'meleeRocks'));
});

test('Strike of the Keraunos: half the blow is lightning; darts reach past the melee range', () => {
  // the four darts fan at ±0.2 and ±0.6 rad (fan 1.2): the far enemy stands on the +0.2 dart
  const g = arena('boltStrike', { count: 2, spots: [[40, -45], [Math.cos(0.2) * 330, Math.sin(0.2) * 330]] });
  let lightning = 0;
  g.listeners = { ...(g.listeners || {}), hit: [...((g.listeners && g.listeners.hit) || []), (gg, ev) => { lightning += ev.hit.lightning; }] };
  play(g, 0.05, { tap: ['lmb'] });
  assert.ok(g.enemies.every(e => e.life < e.maxLife), 'blow and darts both land');
  assert.ok(lightning > 0, 'lightning dealt');
  assert.ok(g.fx.some(f => f.kind === 'bolt'), 'zigzag darts');
});

test("Hermes' Feint steps behind the target; three uses, then a recharge", () => {
  const g = arena('feint');
  const e = g.enemies[0], p = g.player, a = g.dir, x0 = p.x, y0 = p.y;
  place(g, [[250, 0]]);
  g.mouseW.x = e.x; g.mouseW.y = e.y;
  play(g, 0.4, { tap: ['lmb'] });
  assert.ok((p.x - e.x) * Math.cos(a) + (p.y - e.y) * Math.sin(a) > 0 && Math.hypot(p.x - x0, p.y - y0) > 200, 'behind the target');
  assert.ok(e.life < e.maxLife, 'struck');
  assert.equal(p.uses.feint.n, 2);
  assert.ok(!(p.cds.feint > 0), 'uses left: no cooldown');
  const fake = { time: 0 }, q = { uses: {}, cds: {} };
  spendUse(fake, q, SKILLS.feint, { cdr: 1 }); spendUse(fake, q, SKILLS.feint, { cdr: 1 }); spendUse(fake, q, SKILLS.feint, { cdr: 1 });
  assert.equal(q.uses.feint.n, 0);
  assert.ok(q.cds.feint > 1.4, 'out of uses: the wait shows as a cooldown');
  fake.time = 4.1;
  spendUse(fake, q, SKILLS.feint, { cdr: 1 });
  assert.equal(q.uses.feint.n, 1, 'two recharged, one spent');
  releaseInput();
});

test('Dance of the Kouretes and the Censer whirl around the hero while held', () => {
  for (const id of ['kouretes', 'censer']) {
    const g = arena(id, { count: 2, spots: [[70, 0], [-70, 0]] });
    play(g, 1, { hold: ['lmb'] });
    assert.ok(g.enemies.every(e => e.life < e.maxLife), `${id} hits all around`);
    assert.ok(g.fx.some(f => f.kind === 'meleeSpin'), `${id} smear`);
  }
});

test('Marathon Charge runs at the cursor, shoves aside what it passes and crashes harder for a longer run', () => {
  const g = arena('marathonCharge', { count: 2 });
  const p = g.player, x0 = p.x, y0 = p.y, a = g.dir;
  place(g, [[150, 0], [380, 0]]);
  g.mouseW.x = p.x + Math.cos(a) * 420; g.mouseW.y = p.y + Math.sin(a) * 420;
  const seen = watch(g, 0.8, { tap: ['lmb'] });
  assert.ok(Math.hypot(p.x - x0, p.y - y0) > 300, `moved ${Math.hypot(p.x - x0, p.y - y0)}`);
  assert.ok(g.enemies.every(e => e.life < e.maxLife), 'path and impact both hit');
  assert.ok(seen.has('meleeWake') && seen.has('meleeFan'), 'wake and shock fan');
});

test('Long Jump lands a stunning slam', () => {
  const g = arena('leap', { spots: [[250, 0]], free: true });
  g.mouseW.x = g.enemies[0].x; g.mouseW.y = g.enemies[0].y;
  const seen = watch(g, 0.45, { tap: ['lmb'] });
  assert.ok(g.enemies[0].life < g.enemies[0].maxLife);
  assert.ok(g.enemies[0].freeze > 0, 'stunned');
  assert.ok(seen.has('meleeLeapArc') && seen.has('meleeCrack') && seen.has('meleeStun'));
  releaseInput();
});

test('Skin of the Nemean Lion prevents most hit damage until its pool runs dry, and stops Bleeding', () => {
  const g = arena('lionSkin', { spots: [[600, 0]] });
  const p = ensureCombat(g.player);
  p.ail.bleed = { dps: 10, t: 3 };
  play(g, 0.05, { tap: ['lmb'] });
  assert.ok(p.buffs.some(b => b.id === 'lionSkin'), 'the hide is on');
  assert.equal(p.ail.bleed.t, 0, 'bleeding stopped');
  for (const id of p.known.filter(k => k !== 'lionSkin' && SKILLS[k].kind === 'guard')) assert.ok(p.cds[id] > 0, `${id} shares the guard cooldown`);
  const life0 = p.life;
  p.iframes = 0;
  hurtPlayer(g, 20, 'phys', 'dot');
  assert.ok(life0 - p.life < 20 * 0.5, `took ${life0 - p.life} of 20`);
  for (let i = 0; i < 200 && p.hide; i++) { p.iframes = 0; hurtPlayer(g, 20, 'phys', 'dot'); }
  assert.equal(p.hide, null, 'the pool ran dry');
  assert.ok(!p.buffs.some(b => b.id === 'lionSkin'), 'and the hide fell away');
});

test("Stentor's Cry: enemies take more damage, are taunted, and the next three attacks are empowered", () => {
  const g = arena('stentorCry', { count: 3, spots: [[100, 0], [150, 40], [150, -40]] });
  equipSkill(g, 'pankration', [], 'rmb');
  play(g, 0.4, { tap: ['lmb'] });
  const e = g.enemies[0];
  assert.ok(e.takenUp > 1.12 && e.takenUp <= 1.2 + 1e-9, `taken ${e.takenUp}`);
  assert.ok(e.taunt && e.taunt.until > g.time, 'taunted');
  assert.equal(g.player.empower.left, 3);
  assert.ok(g.player.skillSheets.pankration.damageMore > g.player.skillSheets.stentorCry.damageMore, 'attacks deal more');
  for (let i = 0; i < 3; i++) use(g, 'rmb');
  assert.equal(g.player.empower, null, 'three attacks spent it');
  assert.ok(!g.player.buffs.some(b => b.id === 'stentorCry:empower'));
  releaseInput();
});

test('War Paean taunts and lasts longer for every enemy it taunts', () => {
  const g = arena('warPaean', { count: 4, spots: [[100, 0], [0, 100], [-100, 0], [0, -100]] });
  play(g, 0.05, { tap: ['lmb'] });
  const b = g.player.buffs.find(x => x.id === 'warPaean');
  assert.ok(b && b.t > 6.9, `buff ${b && b.t}`);
  assert.ok(g.enemies.every(e => e.taunt), 'all taunted');
});

test('Sacrificial Cut: kills become Offerings that feed the next skill once', () => {
  const g = arena('sacrificialBlade', { count: 2, spots: [[50, 10], [50, -10]], life: 1 });
  equipSkill(g, 'pankration', [], 'rmb');
  g.player.life = g.player.sheet.maxLife * 0.5;
  const life0 = g.player.life;
  play(g, 0.05, { tap: ['lmb'] });
  assert.ok(g.enemies.every(e => e.dead), 'both fall');
  assert.ok(g.player.life > life0, 'life restored');
  assert.ok(g.player.buffs.some(b => b.id === 'offering'), 'an offering waits');
  use(g, 'rmb');
  assert.ok(!g.player.buffs.some(b => b.id === 'offering'), 'the next skill used it');
  assert.ok(withGain({ sheet: { physAsFire: 5 } }, SKILLS.sacrificialBlade.gain).sheet.physAsFire === 35, 'gains fire');
  releaseInput();
});

test('Discus ricochets four times and refunds its cost when caught', () => {
  const g = arena('discus', { spots: [[2000, 0]] });
  const p = g.player;
  play(g, 0.05, { tap: ['lmb'] });
  const disc = g.proj.find(pr => pr.kind === 'disc');
  assert.ok(disc && disc.bounces >= 4, 'four ricochets');
  assert.ok(g.fx.some(f => f.kind === 'meleeDiscTrail'));
  p.mana = 0;
  play(g, 3, { keepMana: false });
  assert.ok(!g.proj.includes(disc), 'came back');
  assert.ok(p.mana >= SKILLS.discus.cost * 0.9, `refunded: ${p.mana}`);
});

test('melee geometry helpers', () => {
  const e = { x: 100, y: 0, r: 10 };
  assert.ok(inLine(0, 0, 0, 200, 20, e) && !inLine(0, 0, Math.PI / 2, 200, 20, e));
  assert.ok(inCone(0, 0, 0.2, 150, 0.5, e) && !inCone(0, 0, Math.PI, 150, 0.5, e));
});

test('melee effects: every record the skills leave has a renderer, and each draws with a stub kit', () => {
  const seen = new Set();
  for (const id of MINE) {
    const g = arena(id, { count: 2, spots: [[60, 0], [120, 20]], life: 300 });
    for (const k of watch(g, 1.2, SKILLS[id].channel ? { hold: ['lmb'] } : { tap: ['lmb'] })) if (k.startsWith('melee')) seen.add(k);
  }
  for (const k of seen) assert.equal(typeof SKILL_VFX[k], 'function', `${k} is registered`);
  assert.ok(seen.size >= 10, `kinds seen: ${[...seen]}`);
  let adds = 0;
  const sink = { add: () => { adds++; } };
  const kit = { beams: sink, ghostBeams: sink, dots: sink, halo: sink, puffs: sink, crowns: { blade: sink, cone: sink, spout: sink }, debris: { shard: sink }, disc: () => adds++, star: () => adds++ };
  const e = { x: 0, y: 0, r: 14, dead: false }, pr = { x: 0, y: 0, vx: 300, vy: 0 };
  const g = { player: { x: 0, y: 0, dash: { x: 1, y: 0 } }, proj: [pr] };
  const f = { x: 0, y: 0, x1: 100, y1: 0, ang: 0, r: 120, arc: 1.2, spread: 1, n: 5, seed: 3, width: 10, dur: 0.5, fly: 0.3, grow: 0.25,
    color: '#c8873a', edge: '#ffffff', dust: '#b8894a', e, pr, follow: true, hook: true, lines: true, style: 'kouretes' };
  for (const [kind, draw] of Object.entries(MELEE_VFX)) {
    for (const k of [0.02, 0.3, 0.7, 0.99]) assert.doesNotThrow(() => draw(kit, { ...f, kind }, k, g), kind);
  }
  MELEE_VFX.meleeSpin(kit, { ...f, style: 'censer' }, 0.3, g);
  assert.ok(adds > 100, 'shapes were drawn');
  assert.deepEqual(rgb('#ff0000'), { r: 1, g: 0, b: 0 });
});
