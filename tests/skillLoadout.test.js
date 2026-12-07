// Loadout rules: knowing skills, sockets, links, reservations and saving them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AURAS, HERALDS, MAX_SOCKETS, RESERVATIONS, SKILLS, SKILL_IDS, SUPPORTS, SUPPORT_IDS, SOCKET_LEVELS, socketCount } from '../src/data/skills/index.js';
import {
  activeEntries, buildLoadout, canLearnSkill, canLearnSupport, canReserve, linkError, linkTargets, reservationCost, reservedFraction,
  sanitizeSupports,
} from '../src/systems/loadout.js';
import { toggleReservation } from '../src/game/skills/reservations.js';
import { createGame } from '../src/game/game.js';
import { newPlayer, parseSave, recompute, serializeGame } from '../src/game/state.js';
import { CLASSES } from '../src/data/classes.js';

const player = (level = 30, extra = {}) => {
  const p = newPlayer('mystes');
  p.level = level;
  p.known = [...SKILL_IDS];
  p.knownSupports = [...SUPPORT_IDS];
  Object.assign(p, extra);
  recompute(p);
  return p;
};

test('sockets: two at level 1, one more at 8, 18, 30 and 45; sockets past the level are ignored', () => {
  assert.deepEqual([1, 7, 8, 17, 18, 29, 30, 44, 45, 100].map(socketCount), [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  assert.equal(MAX_SOCKETS, 6);
  assert.deepEqual(SOCKET_LEVELS, [1, 1, 8, 18, 30, 45]);
  const p = player(8, { supports: { ...newPlayer().supports, splitShot: ['multishot', 'pierce', 'chain', 'swift'] } });
  assert.deepEqual(activeEntries(p, 'splitShot').map(e => e.id), ['multishot', 'pierce', 'chain']);
});

test('any class may learn any skill once its level is reached; supports likewise', () => {
  const p = newPlayer('hoplite');
  assert.ok(p.known.includes('spearThrust') && !p.known.includes('stolenSpark'));
  assert.ok(canLearnSkill(p, 'stolenSpark'), 'a level-1 skill of another class');
  assert.equal(canLearnSkill(p, 'prophecy'), false, `needs level ${SKILLS.prophecy.reqLevel}`);
  assert.equal(canLearnSkill(p, 'spearThrust'), false, 'already known');
  assert.ok(canLearnSupport(p, 'pierce'));
  assert.equal(canLearnSupport(p, 'kairos'), false);
  p.level = 40;
  for (const id of SKILL_IDS) assert.equal(canLearnSkill(p, id), !p.known.includes(id), id);
  for (const id of SKILL_IDS) assert.ok(SKILLS[id].reqLevel >= 1 && SKILLS[id].reqLevel <= 28, id);
  for (const cls of Object.values(CLASSES)) for (const id of Object.values(cls.slots).filter(Boolean)) assert.ok(newPlayer(cls.id).known.includes(id));
});

test('links: a trigger support fires a known, castable, unreserved skill; no self, chains or cycles', () => {
  const p = player();
  assert.equal(linkError(p, 'splitShot', 'kairos', 'stolenSpark'), null);
  assert.equal(linkError(p, 'splitShot', 'kairos', 'splitShot'), 'self');
  assert.equal(linkError(p, 'splitShot', 'kairos', 'discus'), 'kind', 'Kairos fires spells only');
  assert.equal(linkError(p, 'splitShot', 'kairos', 'dissonance'), 'channel');
  assert.equal(linkError(p, 'splitShot', 'kairos', 'nope'), 'unknown');
  assert.equal(linkError(p, 'splitShot', 'pierce', 'stolenSpark'), 'unknown', 'only trigger supports carry a link');
  const locked = { ...p, known: p.known.filter(id => id !== 'stolenSpark') };
  assert.equal(linkError(locked, 'splitShot', 'kairos', 'stolenSpark'), 'locked');
  const mined = { ...p, supports: { ...p.supports, stolenSpark: ['dragonsTeeth'] } };
  assert.equal(linkError(mined, 'splitShot', 'kairos', 'stolenSpark'), 'form', 'a mined spell is not triggered too');
  const host = { ...p, supports: { ...p.supports, moonBlade: [{ id: 'keres', link: 'prophecy' }] } };
  assert.equal(linkError(host, 'splitShot', 'keres', 'moonBlade'), 'chain', 'depth 1: a host is never a target');
  assert.ok(linkTargets(p, 'splitShot', 'kairos').every(id => SKILLS[id].kind === 'spell'));
});

test('the save sanitiser cuts unsound links and keeps sound ones', () => {
  const p = player();
  const raw = {
    splitShot: [{ id: 'kairos', link: 'stolenSpark' }, 'multishot', 'multishot', 'bogus'],
    moonBlade: [{ id: 'keres', link: 'moonBlade' }],                       // self
    stolenSpark: [{ id: 'keres', link: 'splitShot' }],                     // Keres fires spells, not attacks
    crossroads: [{ id: 'keres', link: 'prophecy' }],                       // a cycle: at most one of these two
    burntOffering: [{ id: 'keres', link: 'crossroads' }],
    prophecy: [{ id: 'kairos', link: 'stolenSpark' }],                      // Kairos needs an attack host
    discus: [{ id: 'pierce', link: 'prophecy' }, { id: 7 }, 'lastLibation'], // a link on a plain support is dropped
  };
  const out = sanitizeSupports(raw, p);
  assert.deepEqual(out.splitShot.slice(0, 3), [{ id: 'kairos', link: 'stolenSpark' }, 'multishot', null]);
  assert.equal(out.moonBlade[0], 'keres', 'the support stays, its link goes');
  assert.equal(out.stolenSpark[0], 'keres');
  const links = SKILL_IDS.flatMap(id => out[id].filter(e => e && typeof e === 'object').map(e => [id, e.link]));
  for (const [, target] of links) assert.ok(!links.some(([host]) => host === target), `${target} is both a target and a host`);
  assert.ok(links.length >= 2, 'sound links survive');
  assert.equal(out.prophecy[0], null, 'Kairos does not fit a spell');
  assert.deepEqual(out.discus.slice(0, 2), ['pierce', null]);
  const loadout = buildLoadout({ ...p, supports: out });
  assert.equal(loadout.triggers.crit.length, 1);
  assert.equal(loadout.casts.stolenSpark.manual, false, 'a linked spell is not cast by hand');
  assert.equal(loadout.triggers.kill.length, 1, 'crossroads → prophecy');
});

test('reservations: heralds 25% each, auras by their bundle; efficiency and the 95% cap', () => {
  const p = player(30, { heralds: { bronze: true, storm: false, cinder: false }, reserved: [] });
  assert.equal(p.manaCap, Math.round(p.sheet.maxMana * 0.75));
  const next = toggleReservation(p, 'aresBanner');
  Object.assign(p, next);
  recompute(p);
  const want = (RESERVATIONS.bronze.reserve + AURAS.aresBanner.reserve) / 100;
  assert.ok(Math.abs(reservedFraction(p) - want) < 1e-9);
  assert.equal(p.manaCap, Math.round(p.sheet.maxMana * (1 - want)));
  assert.ok(p.sheet.inc.phys >= AURAS.aresBanner.mods.incDamage, 'the aura reaches your sheet');
  assert.ok(canReserve(p, 'aegisHymn'));
  Object.assign(p, toggleReservation(p, 'aegisHymn'));
  recompute(p);
  assert.equal(canReserve(p, 'storm'), false, 'no more than all of it');
  assert.equal(toggleReservation(p, 'storm'), null);
  const eff = { ...p.sheet, reserveMult: 1 / 1.5 };
  assert.ok(Math.abs(reservationCost(['aresBanner'], eff) - 0.35 / 1.5) < 1e-9, 'reservation efficiency');
  assert.ok(reservedFraction({ ...p, heralds: { bronze: true, storm: true, cinder: true } }) <= 0.95);
  const low = player(5);
  assert.equal(toggleReservation(low, 'aresBanner'), null, `auras need level ${AURAS.aresBanner.reqLevel}`);
  assert.ok(Object.keys(HERALDS).length === 5 && Object.keys(AURAS).length >= 2);
});

test('an aura covers totems and minions only within its radius', async () => {
  const { inAura } = await import('../src/game/skills/reservations.js');
  const p = player(30, { reserved: ['aresBanner'] });
  p.x = 0; p.y = 0;
  assert.ok(inAura(p, 100, 0));
  assert.equal(inAura(p, AURAS.aresBanner.radius + 50, 0), false);
  p.supports = { ...p.supports, stolenSpark: ['waysideHerm'] };
  recompute(p);
  assert.ok(p.skillSheets.stolenSpark.inc.lightning > p.allySheets.stolenSpark.inc.lightning, 'outside the aura a totem lacks it');
});

test('known skills, supports, links and reservations survive a save; hostile data is dropped', () => {
  const p = player(30, { heralds: { bronze: false, storm: true, cinder: false }, reserved: ['aresBanner'] });
  p.supports = { ...p.supports, splitShot: [{ id: 'kairos', link: 'stolenSpark' }, 'multishot'] };
  p.slots = { lmb: 'splitShot', rmb: 'prophecy', q: null, e: null, r: null };
  recompute(p);
  const save = JSON.parse(JSON.stringify(serializeGame(createGame(p))));
  const q = parseSave(save).player;
  assert.deepEqual(q.known, p.known);
  assert.deepEqual(q.knownSupports, p.knownSupports);
  assert.deepEqual(q.supports.splitShot.slice(0, 2), p.supports.splitShot);
  assert.deepEqual(q.reserved, ['aresBanner']);
  assert.deepEqual(q.slots, p.slots);
  assert.equal(q.manaCap, p.manaCap);
  const bad = parseSave({
    ...save, known: ['splitShot', 'nope', 7, 'earthshaker'], knownSupports: 'all', reserved: ['aresBanner', 'aresBanner', 'nope', 'aegisHymn', 'storm'],
    level: 3, slots: { lmb: 'earthshaker', rmb: 'splitShot', q: 'nope', e: null, r: null }, supports: { splitShot: [{ id: 'kairos', link: { evil: 1 } }] },
  }).player;
  assert.ok(!bad.known.includes('earthshaker'), 'a skill above the level is not known');
  assert.ok(bad.known.includes('stolenSpark'), 'class starters are always known');
  assert.deepEqual(bad.knownSupports, []);
  assert.deepEqual(bad.reserved, [], 'auras above the level are dropped');
  assert.equal(bad.slots.lmb, null, 'an unknown skill cannot be slotted');
  assert.equal(bad.supports.splitShot[0], null, 'unknown supports are dropped');
  const legacy = parseSave({ ...save, known: undefined, knownSupports: undefined, reserved: undefined }).player;
  assert.ok(legacy.known.includes('splitShot') && legacy.knownSupports.includes('multishot'), 'missing fields default from what is in use');
  assert.deepEqual(legacy.reserved, []);
});

test('every support has a cost multiplier and a trade-off', () => {
  for (const id of SUPPORT_IDS) {
    const flat = [SUPPORTS[id].mods].flat(3);
    const keys = flat.flatMap(m => Object.entries(m.mods || m));
    if (SUPPORTS[id].trigger && SUPPORTS[id].trigger.free) continue; // cast free on death: never paid for
    if (id === 'museBreath') { assert.ok(SUPPORTS[id].trade, 'the one cheaper support names its trade-off'); continue; } // roster: cost ×0.75, rewards constant use
    assert.ok(keys.some(([k, v]) => k === 'moreCost' && v > 0), `${id} costs more`);
  }
});
