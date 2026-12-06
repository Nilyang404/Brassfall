// Localisation core. English is the source language and lives in the code and data as written;
// other locales are catalogs keyed by the English source string (gettext style):
//
//   t('New Oath')                          → '新的誓言'
//   t('Level {n}', { n: 12 })              → '等级 12'
//   t(zone.name)                           → data strings are looked up the same way
//
// A catalog value is a template string, or a function of the params for sentences whose shape
// differs between languages. A missing entry falls back to the English source, so the game is
// always readable. Nothing here touches the DOM, so game logic may call t() freely.
export const DEFAULT_LOCALE = 'en';
export const LOCALES = { en: 'English', 'zh-CN': '简体中文' };
export const LOCALE_IDS = Object.keys(LOCALES);
const STORE_KEY = 'theomachia-locale';

const catalogs = Object.fromEntries(LOCALE_IDS.map(id => [id, new Map()]));
const listeners = new Set();
let current = DEFAULT_LOCALE;

export const isLocale = id => typeof id === 'string' && Object.hasOwn(LOCALES, id);

/** Add entries ({ 'English source': 'translation' | params => string }) to a locale's catalog. */
export function registerCatalog(locale, entries) {
  if (!isLocale(locale)) throw new Error(`registerCatalog: unknown locale "${locale}"`);
  if (!entries || typeof entries !== 'object') throw new Error('registerCatalog: entries must be an object');
  const map = catalogs[locale];
  for (const key of Object.keys(entries)) map.set(key, entries[key]);
}

const fill = (template, params) =>
  template.replace(/\{(\w+)\}/g, (whole, name) => (Object.hasOwn(params, name) ? String(params[name]) : whole));

/** Translate an English source string into the current locale, filling `{name}` placeholders. */
export function t(source, params) {
  if (typeof source !== 'string') return source == null ? '' : String(source);
  const entry = catalogs[current].get(source);
  if (typeof entry === 'function') return String(entry(params || {}));
  const template = typeof entry === 'string' ? entry : source;
  return params ? fill(template, params) : template;
}

/** True when the current locale has its own entry for a source string. */
export const hasTranslation = (source, locale = current) => isLocale(locale) && catalogs[locale].has(source);
export const catalogKeys = locale => (isLocale(locale) ? [...catalogs[locale].keys()] : []);

export const getLocale = () => current;

/** Pick a supported locale from a stored choice and the browser's language list. */
export function detectLocale(stored, languages = []) {
  if (isLocale(stored)) return stored;
  for (const lang of languages) {
    if (typeof lang !== 'string') continue;
    if (isLocale(lang)) return lang;
    if (lang.toLowerCase().startsWith('zh')) return 'zh-CN';
    if (lang.toLowerCase().startsWith('en')) return 'en';
  }
  return DEFAULT_LOCALE;
}

function readStored() {
  try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(STORE_KEY); } catch (err) { return null; }
}

function writeStored(id) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(STORE_KEY, id); } catch (err) { /* storage is unavailable; the choice lasts for this visit */ }
}

/** Switch locale, remember the choice and tell every listener. Unknown ids are ignored. */
export function setLocale(id, { persist = true } = {}) {
  if (!isLocale(id) || id === current) return current;
  current = id;
  if (persist) writeStored(id);
  for (const fn of listeners) fn(id);
  return current;
}

/** Listen for locale changes; returns an unsubscribe function. */
export function onLocaleChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Choose the starting locale from storage and the browser. Call once at boot. */
export function initLocale() {
  const languages = typeof navigator !== 'undefined' && Array.isArray(navigator.languages) ? navigator.languages : [];
  current = detectLocale(readStored(), languages);
  return current;
}

/** Number formatting for the current locale. */
export const formatNumber = n => Number(n).toLocaleString(current);
