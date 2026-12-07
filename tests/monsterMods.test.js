// Monster profiles and the magic/rare modifier pool: every modifier in a short real fight, then
// what each one does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES, MONSTER_MODS, PROFILES } from '../src/data/enemies.js';
import { HUB } from '../src/data/zones.js';
import { createGame, enterZone, update } from '../src/game/game.js';
import { hitEnemy, hurtPlayer, updateMonsterMods } from '../src/game/combat.js';
import { spawnEnemy } from '../src/game/spawn.js';
import { newPlayer, recompute } from '../src/game/state.js';
import { DAMAGE_TYPES } from '../src/systems/combatConst.js';
import { releaseInput } from './helpers/sim.js';

const hit = (type, dmg) => ({ phys: 0, fire: 0, lightning: 0, cold: 0, styx: 0, [type]: dmg, total: dmg, crit: false });

function arena(level = 3) {
  releaseInput();
  const g = createGame(newPlayer());
  g.state = 'play';
  g.player.heralds = { bronze: false, storm: false, cinder: false };
  recompute(g.player);
  enterZone(g, HUB, { quiet: true });
  g.depth = level;
  return g;
}

function place(g, type, dx, dy = 0, rarity = 'normal', mods = null) {
  const p = g.player, e = spawnEnemy(g, type, p.x + dx, p.y + dy, rarity, mods);
  e.awake = true;
  return e;
}

/** Run the loop with an untouchable player. */
function tick(g, seconds) {
  const p = g.player;
  for (let i = 0; i < seconds * 60; i++) { p.iframes = 1; p.life = p.sheet.maxLife; update(g, 1 / 60); }
}

test('every monster and boss has a resistance, armour and damage profile', () => {
  for (const id of Object.keys(ENEMIES)) {
    const prof = PROFILES[id];
    assert.ok(prof, `${id} has a profile`);
    for (const t of ['fire', 'cold', 'lightning', 'styx']) assert.ok(Number.isFinite(prof.res[t]) && prof.res[t] <= 75, `${id} ${t}`);
    assert.ok(prof.armour >= 0);
    const shares = Object.entries(prof.mix);
    assert.ok(shares.length > 0 && shares.every(([t, v]) => DAMAGE_TYPES.includes(t) && v > 0), `${id} mix`);
  }
  assert.ok(Object.keys(PROFILES).every(id => ENEMIES[id]), 'no profile for a missing monster');
});

test('the modifier pool: about twenty, each named, described and well-formed', () => {
  const ids = Object.keys(MONSTER_MODS);
  assert.ok(ids.length >= 20, `${ids.length} modifiers`);
  for (const id of ['fast', 'tough', 'deadly', 'volatile']) assert.ok(MONSTER_MODS[id], `kept ${id}`);
  for (const id of ids) {
    const m = MONSTER_MODS[id];
    assert.ok(typeof m.name === 'string' && typeof m.desc === 'string', id);
    assert.ok(!/brass|gear|cog|piston|rivet|steam|clockwork|foundry|scrap|automaton/i.test(`${m.name} ${m.desc}`), `${id} is not steampunk`);
  }
  assert.throws(() => spawnEnemy(arena(), 'satyr', 0, 0, 'rare', ['nope']));
});

test('every modifier survives a short fight beside the player', () => {
  for (const id of Object.keys(MONSTER_MODS)) {
    const g = arena(4);
    const boss = place(g, 'satyr', 120, 0, 'rare', [id]);
    const allies = [place(g, 'satyr', 160, 50), place(g, 'maenad', -200, 0), place(g, 'cyclops', 0, 220)];
    tick(g, 4);
    for (const e of [boss, ...allies]) {
      if (e.dead) continue;
      for (const k of ['x', 'y', 'life', 'maxLife', 'dmg', 'speed', 'atkMul', 'armour']) assert.ok(Number.isFinite(e[k]), `${id}: ${k} = ${e[k]}`);
    }
    boss.life = 1;
    hitEnemy(g, boss, hit('phys', 1e6), { quiet: true });
    assert.ok(boss.dead, id);
    tick(g, 1.5);
    const p = g.player;
    assert.ok(Number.isFinite(p.life) && !p.dead, `${id}: player`);
  }
});

test('stat modifiers: infused elements, armour, life, speed', () => {
  const g = arena(10);
  const plain = place(g, 'satyr', 300), pyre = place(g, 'satyr', 300, 40, 'magic', ['pyre']);
  assert.ok(pyre.mix.fire > 0 && pyre.res.fire >= 40 && !(plain.mix.fire > 0));
  const plated = place(g, 'satyr', 300, 80, 'magic', ['armoured']);
  assert.ok(plated.armour > plain.armour);
  const fast = place(g, 'satyr', 300, 120, 'magic', ['fast']);
  assert.ok(fast.atkMul < 1);
  const tough = place(g, 'satyr', 300, 160, 'magic', ['tough']), magic = place(g, 'satyr', 300, 200, 'magic', ['deadly']);
  assert.ok(tough.maxLife > magic.maxLife && magic.dmg > tough.dmg);
});

test('auras strengthen nearby allies only while the bearer lives and is near', () => {
  const g = arena(5);
  const bearer = place(g, 'satyr', 400, 0, 'rare', ['mightAura', 'hasteAura', 'wardAura']);
  const near = place(g, 'satyr', 450, 0), far = place(g, 'satyr', -900, 0);
  const dmg = near.dmg, speed = near.speed, farDmg = far.dmg;
  updateMonsterMods(g, 1);
  assert.ok(near.dmg > dmg * 1.2 && near.speed > speed * 1.15 && near.resUp === 25);
  assert.equal(far.dmg, farDmg);
  assert.equal(bearer.resUp, 0, 'an aura does not buff its bearer');
  bearer.dead = true;
  for (let i = 0; i < 6; i++) updateMonsterMods(g, 0.25);
  assert.ok(Math.abs(near.dmg - dmg) < 1e-9 && Math.abs(near.speed - speed) < 1e-9, 'the bonus fades');
});

test('regeneration, soul-drinking and splitting', () => {
  const g = arena(5);
  const hydra = place(g, 'satyr', 400, 0, 'magic', ['regenerating']);
  hydra.life = hydra.maxLife / 2;
  updateMonsterMods(g, 1);
  assert.ok(hydra.life > hydra.maxLife / 2);
  const drinker = place(g, 'satyr', 400, 60, 'rare', ['soulDrinker']);
  drinker.life = drinker.maxLife / 2;
  const dmg = drinker.dmg;
  const victim = place(g, 'satyr', 420, 60);
  hitEnemy(g, victim, hit('phys', 1e6), { quiet: true });
  assert.equal(drinker.soul, 1);
  assert.ok(drinker.life > drinker.maxLife / 2 && drinker.dmg > dmg);
  const sown = place(g, 'satyr', -300, 0, 'magic', ['splitting']);
  const before = g.enemies.length;
  hitEnemy(g, sown, hit('phys', 1e6), { quiet: true });
  const spawn = g.enemies.slice(before);
  assert.equal(spawn.length, 2);
  assert.ok(spawn.every(c => c.type === 'satyr' && c.noLoot && c.xp === 0 && c.mods.length === 0), 'lesser copies that do not split again');
});

test('Hoplon-bearers shrug off hits from afar; Skittish ones dart away', () => {
  const g = arena(5);
  const wall = place(g, 'satyr', 600, 0, 'magic', ['shieldBearer']);
  wall.life = wall.maxLife = 1e6; wall.armour = 0; wall.res = { fire: 0, cold: 0, lightning: 0, styx: 0 };
  assert.ok(Math.abs(hitEnemy(g, wall, hit('fire', 100), { quiet: true }) - 30) < 1e-6);
  wall.x = g.player.x + 40;
  assert.ok(Math.abs(hitEnemy(g, wall, hit('fire', 100), { quiet: true }) - 100) < 1e-6, 'close in it is open');
  const skittish = place(g, 'satyr', 60, 0, 'magic', ['elusive']);
  skittish.life = skittish.maxLife = 1e6;
  let moved = false;
  for (let i = 0; i < 40 && !moved; i++) { const x = skittish.x; skittish.dartT = 0; hitEnemy(g, skittish, hit('phys', 1), { quiet: true }); moved = skittish.x !== x; }
  assert.ok(moved);
});

test('on-hit modifiers: bleeding, poison, life leech and mana burn reach the player', () => {
  const g = arena(5);
  const p = g.player;
  const cut = place(g, 'satyr', 40, 0, 'rare', ['lacerating', 'venomous']);
  p.iframes = 0; p.buffs = [{ mods: { dodge: -100, block: -100 } }]; recompute(p);
  hurtPlayer(g, 5, 'phys', 'attack', cut);
  assert.ok(p.ail.bleed.t > 0 && p.ail.poison.t > 0);
  const leech = place(g, 'satyr', 40, 30, 'rare', ['bloodthirsty', 'manaBurn']);
  leech.life = 1;
  p.iframes = 0; p.mana = p.manaCap;
  const dealt = hurtPlayer(g, 20, 'phys', 'attack', leech);
  assert.ok(dealt > 0 && leech.life > 1 && p.mana < p.manaCap);
});

test('a fresh character survives a typical first-zone pack and beats it', () => {
  let wins = 0;
  for (let run = 0; run < 5; run++) {
    const g = arena(1);
    const p = g.player;
    p.iframes = 0;
    const pack = [place(g, 'satyr', 90), place(g, 'satyr', -90), place(g, 'satyr', 0, 90), place(g, 'satyr', 0, -90), place(g, 'spartoi', 120, 60), place(g, 'spartoi', -120, -60)];
    let swing = 0;
    for (let f = 0; f < 40 * 60 && !p.dead && pack.some(e => !e.dead); f++) {
      update(g, 1 / 60);
      swing -= 1 / 60;
      if (swing > 0) continue;
      swing = 0.45; // a starter strike: about 13 physical, 2.2 per second, at the nearest enemy
      const target = pack.filter(e => !e.dead).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (target) hitEnemy(g, target, { phys: 13, fire: 0, cold: 0, lightning: 0, styx: 0, total: 13, crit: false }, { quiet: true, sheet: p.sheet });
      if (p.life < p.sheet.maxLife * 0.4 && p.flasks.life > 0) { p.flasks.life--; p.healT = 1.2; }
    }
    if (!p.dead && pack.every(e => e.dead)) wins++;
  }
  assert.ok(wins >= 4, `won ${wins} of 5`);
});

test('volatile corpses burst near the player as a spell', () => {
  const g = arena(5);
  const p = g.player;
  p.buffs = [{ mods: { dodge: -100, block: -100, life: 1e5 } }]; recompute(p); p.life = p.sheet.maxLife;
  const bomb = place(g, 'satyr', 30, 0, 'magic', ['volatile']);
  hitEnemy(g, bomb, hit('phys', 1e6), { quiet: true });
  const life = p.life;
  for (let i = 0; i < 70; i++) { p.iframes = 0; update(g, 1 / 60); }
  assert.ok(p.life < life, 'the blast hurts');
});
