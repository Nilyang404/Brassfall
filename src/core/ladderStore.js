// Where ladder entries live. Both stores share one interface (the repository pattern):
//   list()        → Promise<entry[]>
//   submit(entry) → Promise<entry[]>   the ladder after the entry was merged in
// so the game never knows whether it is talking to this browser's storage or to a server.
import { LADDER_KEY, LADDER_TIMEOUT_MS, LADDER_URL, PROFILE_KEY } from '../data/ladder.js';
import { cleanName, sanitizeEntries, sanitizeEntry, upsertEntry } from '../systems/ladder.js';

function readJson(storage, key) {
  try { return JSON.parse(storage.getItem(key)); } catch (err) { return null; }
}

/** Ladder kept in a Storage object (localStorage in the browser, a fake in tests). */
export function localLadder(storage) {
  const load = () => sanitizeEntries(readJson(storage, LADDER_KEY));
  return {
    kind: 'local',
    list: async () => load(),
    async submit(entry) {
      const next = upsertEntry(load(), entry);
      try {
        storage.setItem(LADDER_KEY, JSON.stringify(next));
      } catch (err) {
        throw new Error('The ladder could not be saved in this browser', { cause: err });
      }
      return next;
    },
  };
}

async function request(fetchFn, url, init) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), LADDER_TIMEOUT_MS);
  try {
    const res = await fetchFn(url, { ...init, signal: ctrl.signal });
    if (!res.ok) throw new Error(`The ladder server answered ${res.status}`);
    const body = await res.json();
    if (!body || body.success !== true) throw new Error((body && typeof body.error === 'string' && body.error) || 'The ladder server refused the request');
    return sanitizeEntries(body.data);
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('The ladder server did not answer in time', { cause: err });
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Ladder kept on a server speaking the { success, data, error } envelope. Nothing from it is trusted. */
export function remoteLadder(url, fetchFn = globalThis.fetch) {
  if (typeof url !== 'string' || !/^https:\/\//.test(url)) throw new Error('remoteLadder: an https URL is required');
  return {
    kind: 'remote',
    list: () => request(fetchFn, url, { method: 'GET' }),
    submit(entry) {
      const clean = sanitizeEntry(entry);
      if (!clean) return Promise.reject(new Error('That ladder entry is not valid'));
      return request(fetchFn, url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ entry: clean }) });
    },
  };
}

const memoryStorage = () => {
  const map = new Map();
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => { map.set(k, String(v)); } };
};

function browserStorage() {
  try { return typeof localStorage === 'undefined' ? memoryStorage() : localStorage; } catch (err) { return memoryStorage(); }
}

/** The ladder this build is configured for: the server at LADDER_URL, or this browser. */
export function createLadder(storage = browserStorage(), url = LADDER_URL) {
  return url ? remoteLadder(url) : localLadder(storage);
}

/** The player's ladder profile ({ name }), shared by every character in this browser. */
export function loadProfile(storage = browserStorage()) {
  const raw = readJson(storage, PROFILE_KEY);
  return { name: cleanName(raw && typeof raw === 'object' ? raw.name : '') };
}

export function saveProfile(profile, storage = browserStorage()) {
  const clean = { name: cleanName(profile && profile.name) };
  try { storage.setItem(PROFILE_KEY, JSON.stringify(clean)); } catch (err) { /* kept for this visit only */ }
  return clean;
}
