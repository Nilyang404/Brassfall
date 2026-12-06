// Ladder rules: what a run records, how entries are validated, merged and ranked.
// Everything here is pure — functions return new values and never mutate their input.
import { CLASSES } from '../data/classes.js';
import { CAMPAIGN } from '../data/zones.js';
import { MAX_TIER, PINNACLE_IDS, FINAL_BOSS } from '../data/loom.js';
import { BOARDS, MAX_ENTRIES, MAX_LEVEL, MAX_NAME, MAX_RUN_SECONDS } from '../data/ladder.js';

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, lo, hi, dflt) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : dflt);
const ID_RE = /^[a-z0-9]{6,24}$/;

/** A fresh run record, kept on the player and saved with them. */
export function newRun(now = Date.now(), rng = Math.random) {
  const tail = Math.floor(rng() * 36 ** 6).toString(36).padStart(6, '0');
  return { id: `r${now.toString(36)}${tail}`, time: 0, deaths: 0, bestTier: 0, zeusTime: null };
}

/** Rebuild a run record from untrusted save data; anything unreadable starts a new run. */
export function sanitizeRun(raw, now = Date.now(), rng = Math.random) {
  if (!isObj(raw) || typeof raw.id !== 'string' || !ID_RE.test(raw.id)) return newRun(now, rng);
  const time = int(raw.time, 0, MAX_RUN_SECONDS, 0);
  const zeus = Number.isFinite(raw.zeusTime) ? int(raw.zeusTime, 1, MAX_RUN_SECONDS, null) : null;
  return {
    id: raw.id, time, deaths: int(raw.deaths, 0, 99999, 0), bestTier: int(raw.bestTier, 0, MAX_TIER, 0),
    zeusTime: zeus !== null && zeus <= Math.max(time, 1) ? zeus : null,
  };
}

/** Trim a player-chosen ladder name: printable, collapsed whitespace, at most MAX_NAME characters. */
export function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  const text = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  return [...text].slice(0, MAX_NAME).join('');
}

const tick = (run, patch) => ({ ...run, ...patch });
export const addRunTime = (run, dt) => (dt > 0 ? tick(run, { time: Math.min(MAX_RUN_SECONDS, run.time + dt) }) : run);
export const addRunDeath = run => tick(run, { deaths: run.deaths + 1 });
export const noteThreadTier = (run, tier) => (tier > run.bestTier ? tick(run, { bestTier: Math.min(MAX_TIER, tier) }) : run);
export const noteZeusKill = run => (run.zeusTime === null ? tick(run, { zeusTime: Math.max(1, Math.floor(run.time)) }) : run);

/** The ladder entry a character currently deserves. `name` is the profile's ladder name. */
export function entryFromPlayer(p, name, now = Date.now()) {
  const slain = p.loom.slain;
  return sanitizeEntry({
    id: p.run.id, name, classId: p.classId, ascendancy: p.ascendancy, level: p.level,
    cleared: p.story.cleared, bestTier: p.run.bestTier, pinnacles: PINNACLE_IDS.filter(id => slain.includes(id)).length,
    khaos: slain.includes(FINAL_BOSS), deaths: p.run.deaths, time: Math.floor(p.run.time), zeusTime: p.run.zeusTime, updatedAt: now,
  });
}

/** Validate one entry from untrusted data (storage or a server). Returns a clean entry or null. */
export function sanitizeEntry(raw) {
  if (!isObj(raw) || typeof raw.id !== 'string' || !ID_RE.test(raw.id)) return null;
  if (typeof raw.classId !== 'string' || !Object.hasOwn(CLASSES, raw.classId)) return null;
  const cls = CLASSES[raw.classId];
  const cleared = int(raw.cleared, 0, CAMPAIGN.length, 0), done = cleared >= CAMPAIGN.length;
  const time = int(raw.time, 0, MAX_RUN_SECONDS, 0);
  const zeus = done && Number.isFinite(raw.zeusTime) ? int(raw.zeusTime, 1, MAX_RUN_SECONDS, null) : null;
  const pinnacles = done ? int(raw.pinnacles, 0, PINNACLE_IDS.length, 0) : 0;
  return {
    id: raw.id, name: cleanName(raw.name), classId: raw.classId,
    ascendancy: typeof raw.ascendancy === 'string' && cls.ascendancies.includes(raw.ascendancy) ? raw.ascendancy : null,
    level: int(raw.level, 1, MAX_LEVEL, 1), cleared, bestTier: done ? int(raw.bestTier, 0, MAX_TIER, 0) : 0, pinnacles,
    khaos: done && pinnacles === PINNACLE_IDS.length && raw.khaos === true,
    deaths: int(raw.deaths, 0, 99999, 0), time, zeusTime: zeus, updatedAt: int(raw.updatedAt, 0, Number.MAX_SAFE_INTEGER, 0),
  };
}

export const sanitizeEntries = raw => (Array.isArray(raw) ? raw.map(sanitizeEntry).filter(Boolean) : []);

// Progress order: Khaos, then pinnacle kills, thread tier, zones, level; ties go to the faster run.
const PROGRESS = [['khaos', -1], ['pinnacles', -1], ['bestTier', -1], ['cleared', -1], ['level', -1], ['time', 1]];
const byKeys = keys => (a, b) => {
  for (const [k, dir] of keys) {
    const d = (Number(a[k]) - Number(b[k])) * dir;
    if (d) return d;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
};
const ORDER = {
  progress: { keep: () => true, sort: byKeys(PROGRESS) },
  deathless: { keep: e => e.deaths === 0, sort: byKeys(PROGRESS) },
  speed: { keep: e => e.zeusTime !== null, sort: byKeys([['zeusTime', 1], ['deaths', 1]]) },
};

/** Rank entries on a board, optionally for one class: [{ rank, entry }], best first. */
export function rankEntries(entries, board = BOARDS[0], classId = null) {
  const rule = Object.hasOwn(ORDER, board) ? ORDER[board] : ORDER.progress;
  return entries
    .filter(e => rule.keep(e) && (!classId || e.classId === classId))
    .sort(rule.sort)
    .map((entry, i) => ({ rank: i + 1, entry }));
}

/** Add or replace a run's entry. When over the cap, the weakest progress entries are dropped. */
export function upsertEntry(entries, entry) {
  const clean = sanitizeEntry(entry);
  if (!clean) return entries;
  const next = [...entries.filter(e => e.id !== clean.id), clean];
  if (next.length <= MAX_ENTRIES) return next;
  const keep = new Set([...next].sort(ORDER.progress.sort).slice(0, MAX_ENTRIES).map(e => e.id));
  return next.filter(e => keep.has(e.id));
}

/** A cheap signature of everything an entry shows; a change means the ladder needs an update. */
export const runSignature = p =>
  [p.run.id, p.level, p.story.cleared, p.run.bestTier, p.run.deaths, p.run.zeusTime, p.loom.slain.length, p.ascendancy].join('|');

/** Seconds as h:mm:ss (or m:ss under an hour). */
export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  const pad = n => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
