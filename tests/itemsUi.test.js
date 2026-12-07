// Smoke test for the character panel against a minimal fake DOM: it proves the panel renders
// on every tab and that its click handlers drive the bag, stash and bench. It cannot see layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/core/util.js';

class El {
  constructor(tag) {
    this.tag = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = '';
    this.style = { cssText: '' }; this.text = null;
    const cls = () => this.className.split(/\s+/).filter(Boolean);
    this.classList = {
      add: c => { if (!cls().includes(c)) this.className = [...cls(), c].join(' '); },
      remove: c => { this.className = cls().filter(x => x !== c).join(' '); },
      contains: c => cls().includes(c),
    };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  appendChild(c) { this.children.push(c); return c; }
  replaceChildren(...c) { this.children = c; }
  getBoundingClientRect() { return { width: 100, height: 100 }; }
  get textContent() { return this.text !== null ? this.text : this.children.map(c => c.textContent).join(''); }
  fire(type, ev = {}) {
    for (const fn of this.listeners[type] || []) fn({ preventDefault() {}, shiftKey: false, clientX: 5, clientY: 5, ...ev });
  }
  all(pred, out = []) { if (pred(this)) out.push(this); for (const c of this.children) c.all(pred, out); return out; }
  byClass(name) { return this.all(e => e.className.split(/\s+/).includes(name)); }
}

const tooltip = new El('div');
globalThis.document = {
  createElement: tag => new El(tag),
  createElementNS: (_, tag) => new El(tag),
  createTextNode: s => { const e = new El('#text'); e.text = String(s); return e; },
  getElementById: () => tooltip,
};
globalThis.window = { innerWidth: 1280, innerHeight: 800 };

const { renderCharPanel } = await import('../src/ui/charPanel.js');
const { newPlayer } = await import('../src/game/state.js');
const { rollItem, rollLeagueUnique } = await import('../src/systems/loot.js');
const { BASIC_IDS, CURRENCY, ESSENCE_IDS, LEAGUE_IDS, RESPEC_CURRENCY } = await import('../src/data/currency.js');

function setup() {
  const p = newPlayer();
  const rng = mulberry32(5);
  const items = [
    rollItem(8, { slot: 'ring', rarity: 'normal', rng }), rollItem(8, { slot: 'helm', rarity: 'magic', rng }),
    rollItem(8, { slot: 'body', rarity: 'rare', rng }), rollItem(8, { slot: 'ring', rarity: 'normal', rng }),
    rollLeagueUnique('rift', 8, rng), rollItem(8, { slot: 'weapon', rarity: 'rare', rng }),
  ];
  p.inv = p.inv.map((_, i) => items[i] || null);
  p.currency = { castalia: 2, lethe: 1, stasis: 1, tearZeus: 1, styxPhial: 1, asphodel: 3 };
  const g = { player: p, dirty: false, toasts: [] };
  const root = new El('div');
  const state = { closed: false };
  renderCharPanel(root, g, () => { state.closed = true; });
  const bag = () => root.byClass('inv')[0].children;
  const button = label => root.all(e => e.tag === 'button' && e.textContent.startsWith(label))[0];
  const status = () => root.byClass('status')[0].textContent;
  const hoverAll = () => {
    for (const cell of root.byClass('cell')) { cell.fire('mouseenter'); cell.fire('mousemove'); cell.fire('mouseleave'); }
    for (const chip of root.byClass('chip')) chip.fire('mouseenter');
  };
  return { p, g, root, state, bag, button, status, hoverAll };
}

test('character panel: equip, stash, craft and scrap through the real handlers', () => {
  const { p, g, root, state, bag, button, status, hoverAll } = setup();

  // attributes tab
  assert.equal(root.byClass('inv')[0].children.length, 30);
  assert.equal(root.byClass('equip')[0].children.length, 12, 'every equipment slot, offhand and belt included, in a 3 × 4 grid');
  assert.equal(root.byClass('stats').length, 3, 'defence, offence and charges groups');
  assert.ok(root.byClass('ledger')[0].textContent.includes('Currency'));
  hoverAll();
  assert.ok(tooltip.children.length >= 1);
  bag()[2].fire('mouseenter');
  assert.match(tooltip.children[0].textContent, /[PS] · T\d/, 'tooltip shows affix kind and tier');
  assert.ok(tooltip.children[1].textContent.includes('If equipped'), 'tooltip shows the equip comparison');
  assert.ok(bag()[2].byClass('up').length === 1, 'empty body slot marks the armour as an upgrade');

  const helm = p.inv[1];
  bag()[1].fire('click');
  assert.equal(p.equip.helm, helm);
  assert.equal(p.inv[1], null);
  assert.equal(g.dirty, true);
  root.byClass('equip')[0].children[1].fire('click'); // helm cell → back to the bag
  assert.equal(p.equip.helm, null);
  assert.equal(p.inv[1], helm);

  // shift-click stashes from any tab
  const ringA = p.inv[0];
  bag()[0].fire('click', { shiftKey: true });
  assert.equal(p.stash[0][0], ringA);
  assert.equal(p.inv[0], null);

  // stash tab: click moves both ways, sub-tabs switch, sort works
  button('Stash').fire('click');
  assert.equal(root.byClass('stash')[0].children.length, 48);
  hoverAll();
  root.byClass('stash')[0].children[0].fire('click');
  assert.equal(p.inv[0], ringA);
  assert.equal(p.stash[0][0], null);
  button('III').fire('click');
  bag()[2].fire('click');
  assert.equal(p.stash[2][0].slot, 'body');
  assert.equal(p.inv[2], null);
  bag()[5].fire('click', { shiftKey: true }); // shift on the stash tab equips instead
  assert.equal(p.equip.weapon.rarity, 'rare');
  root.all(e => e.tag === 'button' && e.textContent === 'Sort').forEach(b => b.fire('click'));
  assert.equal(p.inv.filter(Boolean).length, 5);

  // bench: disabled when empty, hold then apply, failure reason is shown and nothing is spent
  button('Crafting').fire('click');
  const cur = name => root.all(e => e.tag === 'button' && e.className.includes('cur') && e.textContent.startsWith(name))[0];
  const { castalia: flux, laurel: gilding, stasis, lethe: solvent } = CURRENCY; // display names were re-themed; ids are the contract
  // basic and league currency always show; essences and seals only once owned; the respec currency never
  const shown = [...BASIC_IDS, ...LEAGUE_IDS, 'tearZeus', 'styxPhial'];
  assert.equal(root.byClass('cur').length, shown.length);
  for (const id of shown) assert.ok(cur(CURRENCY[id].name), `${id} has a bench button`);
  for (const id of [...ESSENCE_IDS.filter(id => id !== 'tearZeus'), RESPEC_CURRENCY]) assert.equal(cur(CURRENCY[id].name), undefined, `${id} is hidden`);
  assert.equal(cur(gilding.name).attrs.disabled, '');
  assert.equal(cur(flux.name).attrs.disabled, undefined);
  cur(flux.name).fire('click');
  assert.ok(cur(flux.name).className.includes('held'));
  assert.ok(root.byClass('can').length >= 1 && root.byClass('cant').length >= 1);
  hoverAll();
  const normalIdx = p.inv.findIndex(it => it && it.rarity === 'normal');
  const uniqueIdx = p.inv.findIndex(it => it && it.rarity === 'unique');
  bag()[uniqueIdx].fire('mouseenter');
  assert.ok(tooltip.children[0].textContent.includes('Unique items resist'));
  bag()[uniqueIdx].fire('click');
  assert.equal(p.currency.castalia, 2);
  assert.match(status(), /Unique items resist/);
  assert.ok(root.byClass('status')[0].className.includes('bad'));
  bag()[normalIdx].fire('click');
  assert.equal(p.inv[normalIdx].rarity, 'magic');
  assert.equal(p.currency.castalia, 1);
  assert.match(status(), /Tempered/);
  root.byClass('equip')[0].children[3].fire('click'); // equipped rare weapon: flux must fail
  assert.equal(p.currency.castalia, 1);
  cur(stasis.name).fire('click');
  root.byClass('equip')[0].children[3].fire('click');
  assert.equal(p.equip.weapon.affixes.filter(a => a.locked).length, 1);
  assert.equal(p.currency.stasis, 0);
  assert.equal(cur(stasis.name).attrs.disabled, '', 'spent currency disables its button and is put down');
  assert.equal(root.byClass('held').length, 0);
  cur(solvent.name).fire('click');
  bag()[normalIdx].fire('contextmenu'); // right-click puts the currency down instead of scrapping
  assert.equal(root.byClass('held').length, 0);
  assert.ok(p.inv[normalIdx]);

  // scrapping: right-click one, bulk needs a confirming second click
  button('Attributes').fire('click');
  const before = p.inv.filter(Boolean).length;
  bag()[normalIdx].fire('contextmenu');
  assert.equal(p.inv.filter(Boolean).length, before - 1);
  assert.match(status(), /Scrapped 1 item/);
  const normals = p.inv.filter(it => it && it.rarity === 'normal').length;
  assert.ok(normals >= 1);
  button('normal').fire('click');
  assert.equal(p.inv.filter(it => it && it.rarity === 'normal').length, normals, 'first click only arms');
  assert.match(status(), /Click again/);
  button('Confirm').fire('click');
  assert.equal(p.inv.filter(it => it && it.rarity === 'normal').length, 0);
  assert.equal(button('rare').attrs.disabled, '');
  assert.ok(p.inv.some(it => it && it.rarity === 'unique'), 'bulk scrap never touches other rarities');

  root.byClass('close')[0].fire('click');
  assert.equal(state.closed, true);
  assert.ok(Number.isFinite(p.sheet.maxLife));
});
