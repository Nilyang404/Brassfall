// Icon helpers: a missing (not yet painted) icon falls back to an inked letter badge, and
// two-handed weapon classes use their family's item icon.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { WEAPON_FAMILY } from '../src/data/items/weapons.js';
import { ICON_KEYS } from '../src/data/items/bases.js';

class El {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.listeners = {}; this.className = ''; this.children = []; this.style = {}; }
  get classList() {
    return { add: c => { this.className = `${this.className} ${c}`.trim(); }, contains: c => this.className.split(' ').includes(c) };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  appendChild(c) { this.children.push(c); return c; }
  fire(type) { const fns = this.listeners[type] || []; this.listeners[type] = []; for (const fn of fns) fn({}); }
}
globalThis.document = { createElement: tag => new El(tag), createTextNode: s => ({ text: s }) };

const { badgeLetter, badgeUrl, currencyIcon, itemIcon, skillIcon, slotIconKey, supportIconImg, whenIconMissing } = await import('../src/ui/icons.js');

test('a missing icon swaps once to a letter badge and keeps its CSS class', () => {
  for (const [el, letter] of [[skillIcon('notPaintedYet'), 'N'], [supportIconImg('stormcall'), 'S'], [currencyIcon('promethean'), 'P']]) {
    const before = el.attrs.src;
    assert.match(before, /^assets\/icons\//);
    el.fire('error');
    assert.match(el.attrs.src, /^data:image\/svg\+xml,/);
    assert.ok(decodeURIComponent(el.attrs.src).includes(`>${letter}</text>`), `badge shows ${letter}`);
    assert.ok(el.classList.contains('ico') && el.classList.contains('ico-missing'));
    el.fire('error'); // a second error (the badge never fails, but the handler is single-shot anyway)
    assert.match(el.attrs.src, /^data:image\/svg\+xml,/);
  }
});

test('badge letters skip prefixes and never inject markup', () => {
  assert.equal(badgeLetter('herald_bronze'), 'B');
  assert.equal(badgeLetter('flask_life'), 'L');
  assert.equal(badgeLetter('<script>'), 'S');
  assert.equal(badgeLetter(''), '?');
  assert.equal(badgeLetter(undefined), '?');
  assert.ok(!decodeURIComponent(badgeUrl('<b>', 'nope')).includes('<b>'), 'unknown kinds use the neutral palette and only one letter');
});

test('two-handed weapon classes use their family icon, which exists on disk', () => {
  for (const [cls, fam] of Object.entries(WEAPON_FAMILY)) {
    assert.equal(slotIconKey(cls), fam);
    assert.equal(itemIcon(cls).attrs.src, `assets/icons/items/${fam}.jpg`);
  }
  assert.equal(slotIconKey('helm'), 'helm');
  for (const key of ICON_KEYS) assert.ok(existsSync(new URL(`../assets/icons/items/${slotIconKey(key)}.jpg`, import.meta.url)), key);
});

test('whenIconMissing is a no-op without the DOM Image', () => {
  assert.doesNotThrow(() => whenIconMissing('assets/icons/skills/x.jpg', () => assert.fail('no probe in node')));
});
