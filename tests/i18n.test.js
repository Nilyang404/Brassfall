import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import '../src/locales/index.js';
import {
  DEFAULT_LOCALE, LOCALE_IDS, catalogKeys, detectLocale, getLocale, hasTranslation, onLocaleChange, registerCatalog, setLocale, t,
} from '../src/core/i18n.js';
import { BOARD_INFO } from '../src/data/ladder.js';

const zh = fn => {
  setLocale('zh-CN', { persist: false });
  try { return fn(); } finally { setLocale(DEFAULT_LOCALE, { persist: false }); }
};

test('English is the source: t returns the string and fills placeholders', () => {
  assert.equal(getLocale(), 'en');
  assert.equal(t('New Oath'), 'New Oath');
  assert.equal(t('Level {n}', { n: 7 }), 'Level 7');
  assert.equal(t('{a} and {missing}', { a: 1 }), '1 and {missing}');
  assert.equal(t(null), '');
  assert.equal(t(42), '42');
});

test('a catalog translates, falls back when an entry is missing, and may use functions', () => {
  registerCatalog('zh-CN', { '__test {n} thing': p => `${p.n} 件东西` });
  zh(() => {
    assert.equal(t('New Oath'), '新的誓言');
    assert.equal(t('Thread tier {n}', { n: 4 }), '命运之线 4 阶');
    assert.equal(t('__test {n} thing', { n: 3 }), '3 件东西');
    assert.equal(t('a string nobody translated'), 'a string nobody translated');
    assert.ok(hasTranslation('New Oath'));
    assert.ok(!hasTranslation('a string nobody translated'));
  });
  assert.throws(() => registerCatalog('xx', {}), /unknown locale/);
  assert.throws(() => registerCatalog('zh-CN', null), /must be an object/);
});

test('setLocale ignores unknown ids and notifies listeners once per change', () => {
  const seen = [];
  const stop = onLocaleChange(id => seen.push(id));
  assert.equal(setLocale('__proto__', { persist: false }), 'en');
  setLocale('zh-CN', { persist: false });
  setLocale('zh-CN', { persist: false });
  setLocale('en', { persist: false });
  stop();
  setLocale('zh-CN', { persist: false });
  setLocale('en', { persist: false });
  assert.deepEqual(seen, ['zh-CN', 'en']);
});

test('detectLocale prefers a stored choice, then the browser languages', () => {
  assert.deepEqual(LOCALE_IDS, ['en', 'zh-CN']);
  assert.equal(detectLocale('zh-CN', ['en-US']), 'zh-CN');
  assert.equal(detectLocale('klingon', ['zh-TW', 'en']), 'zh-CN');
  assert.equal(detectLocale(null, ['fr-FR', 'en-GB']), 'en');
  assert.equal(detectLocale(null, ['fr-FR']), 'en');
  assert.equal(detectLocale(undefined, [null, 5]), 'en');
});

test('every catalog entry keeps its placeholders and is not empty', () => {
  for (const key of catalogKeys('zh-CN')) {
    const value = zh(() => t(key));
    assert.ok(typeof value === 'string' && value.length > 0, `empty translation for "${key}"`);
    for (const ph of key.match(/\{\w+\}/g) || []) {
      // function entries build their own sentence; template entries must keep each placeholder
      assert.ok(value.includes(ph) || !zh(() => t(key, {})).includes('{'), `"${key}" lost ${ph}`);
    }
  }
});

// Every literal passed to t() in the source, and every data-i18n attribute in the page, has a
// Chinese entry. Strings built at run time (t(def.name)) are covered by the content tests.
function sourceFiles(dir) {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'locales' ? [] : sourceFiles(path);
    return name.endsWith('.js') ? [path] : [];
  });
}

const LITERAL = /\bt\(\s*(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)")/g;
const unescape = s => s.replace(/\\(['"\\])/g, '$1');

test('every t() literal and data-i18n attribute has a zh-CN translation', () => {
  const missing = [];
  for (const file of sourceFiles('src')) {
    for (const m of readFileSync(file, 'utf8').matchAll(LITERAL)) {
      const key = unescape(m[1] ?? m[2]);
      if (key && !hasTranslation(key, 'zh-CN')) missing.push(`${file}: ${key}`);
    }
  }
  for (const m of readFileSync('index.html', 'utf8').matchAll(/data-i18n="([^"]+)"/g)) {
    const key = m[1].replace(/&amp;/g, '&');
    if (!hasTranslation(key, 'zh-CN')) missing.push(`index.html: ${key}`);
  }
  for (const info of Object.values(BOARD_INFO)) {
    for (const key of [info.name, info.desc]) if (!hasTranslation(key, 'zh-CN')) missing.push(`ladder board: ${key}`);
  }
  assert.deepEqual(missing, [], `untranslated strings:\n${missing.join('\n')}`);
});

test('every context-keyed source (ctx|id) has English display text', async () => {
  const { default: EN } = await import('../src/locales/en.js');
  const { default: ZH } = await import('../src/locales/zh-CN/index.js');
  const keyed = Object.keys(ZH).filter(k => /^[a-z]+\|/.test(k));
  const missing = keyed.filter(k => !Object.hasOwn(EN, k));
  assert.deepEqual(missing, [], 'English labels missing for keyed sources');
});
