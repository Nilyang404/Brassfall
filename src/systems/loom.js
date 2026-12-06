// Loom rules: rolling, weaving and spending threads; shards and tokens for the pinnacle
// bosses. Every function is pure — it returns a new loom state and never mutates its input.
import { CAMPAIGN, PINNACLES, ZONE_BY_ID } from '../data/zones.js';
import { t } from '../core/i18n.js';
import {
  BASE_LEVEL, FINAL_BOSS, MAX_THREADS, MAX_TIER, PINNACLE, PINNACLE_IDS, SHARDS_NEEDED, THREAD_MODS, THREAD_MOD_IDS, WEAVE_COST,
} from '../data/loom.js';

const THREAD_ZONES = CAMPAIGN.filter(z => z.layout !== 'arena').map(z => z.id);
const has = (table, id) => Object.hasOwn(table, id);
const clampTier = t => Math.min(MAX_TIER, Math.max(1, Math.floor(t) || 1));
let seq = 0;

export const emptyLoom = () => ({
  threads: [], shards: Object.fromEntries(PINNACLE_IDS.map(id => [id, 0])), tokens: [], slain: [], opened: false,
});

/** Roll a thread of a tier: a random zone and 0–3 modifiers (more at higher tiers). */
export function rollThread(tier, rng = Math.random) {
  const t = clampTier(tier);
  const count = Math.min(3, Math.floor(rng() * (1.6 + t * 0.28)));
  const pool = [...THREAD_MOD_IDS];
  const mods = [];
  while (mods.length < count && pool.length) mods.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return { id: `t${Date.now().toString(36)}${(seq++).toString(36)}`, tier: t, zone: THREAD_ZONES[Math.floor(rng() * THREAD_ZONES.length)], mods };
}

/** Combined monster multipliers and reward bonus of a thread's modifiers. */
export function threadEffect(thread) {
  const scale = { life: 1, dmg: 1, speed: 1, density: 1 };
  let reward = thread.tier * 6;
  for (const id of thread.mods) {
    if (!has(THREAD_MODS, id)) continue;
    const m = THREAD_MODS[id];
    for (const k of Object.keys(m.scale)) scale[k] *= m.scale[k];
    reward += m.reward;
  }
  return { scale, reward };
}

export const threadLevel = thread => BASE_LEVEL + clampTier(thread.tier);

/** The zone a thread opens: its campaign zone, re-levelled and carrying the thread's modifiers. */
export function threadZone(thread) {
  const base = ZONE_BY_ID[thread.zone] || CAMPAIGN[0];
  return {
    ...base, id: `thread:${base.id}`, act: 4, level: threadLevel(thread), name: t('{zone} · Thread {tier}', { zone: t(base.name), tier: thread.tier }),
    ascend: false, finale: false, intro: null, thread: { tier: thread.tier, mods: thread.mods, ...threadEffect(thread) },
  };
}

export function addThread(loom, thread) {
  if (loom.threads.length >= MAX_THREADS) return loom;
  return { ...loom, threads: [...loom.threads, thread] };
}

export const removeThread = (loom, id) => ({ ...loom, threads: loom.threads.filter(t => t.id !== id) });

/** How many threads of each tier are held: { tier: count }. */
export function tierCounts(loom) {
  const out = {};
  for (const t of loom.threads) out[t.tier] = (out[t.tier] || 0) + 1;
  return out;
}

export const canWeave = (loom, tier) => tier < MAX_TIER && (tierCounts(loom)[tier] || 0) >= WEAVE_COST;

/** Weave the three plainest threads of a tier into one of the next. Returns the new loom, or the same one if impossible. */
export function weave(loom, tier, rng = Math.random) {
  if (!canWeave(loom, tier)) return loom;
  const spend = loom.threads.filter(t => t.tier === tier).sort((a, b) => a.mods.length - b.mods.length).slice(0, WEAVE_COST).map(t => t.id);
  return { ...loom, threads: [...loom.threads.filter(t => !spend.includes(t.id)), rollThread(tier + 1, rng)] };
}

/** Pinnacle bosses whose shards a thread of this tier can drop. */
export const shardSources = tier => PINNACLE_IDS.filter(id => tier >= PINNACLE[id].tiers[0] && tier <= PINNACLE[id].tiers[1]);

export function addShard(loom, bossId) {
  if (!has(PINNACLE, bossId)) return loom;
  return { ...loom, shards: { ...loom.shards, [bossId]: Math.min(99, (loom.shards[bossId] || 0) + 1) } };
}

export const canChallenge = (loom, bossId) => has(PINNACLE, bossId) && (loom.shards[bossId] || 0) >= SHARDS_NEEDED;
export const canFaceKhaos = loom => PINNACLE_IDS.every(id => loom.tokens.includes(id));

/** Spend what a pinnacle fight costs. Returns the new loom, or null if it cannot be paid. */
export function payChallenge(loom, bossId) {
  if (bossId === FINAL_BOSS) return canFaceKhaos(loom) ? { ...loom, tokens: [] } : null;
  if (!canChallenge(loom, bossId)) return null;
  return { ...loom, shards: { ...loom.shards, [bossId]: loom.shards[bossId] - SHARDS_NEEDED } };
}

/** Record a pinnacle kill: earns its token (once held) and marks the boss as slain. */
export function recordPinnacleKill(loom, bossId) {
  const slain = loom.slain.includes(bossId) ? loom.slain : [...loom.slain, bossId];
  const tokens = has(PINNACLE, bossId) && !loom.tokens.includes(bossId) ? [...loom.tokens, bossId] : loom.tokens;
  return { ...loom, slain, tokens };
}

export const pinnacleZone = bossId => (has(PINNACLES, bossId) ? PINNACLES[bossId] : null);

/** Rebuild loom state from untrusted save data. */
export function sanitizeLoom(raw) {
  const out = emptyLoom();
  if (!raw || typeof raw !== 'object') return out;
  const known = [...PINNACLE_IDS, FINAL_BOSS];
  const list = Array.isArray(raw.threads) ? raw.threads.slice(0, MAX_THREADS) : [];
  out.threads = list.filter(t => t && typeof t === 'object' && THREAD_ZONES.includes(t.zone)).map((t, i) => ({
    id: `s${i}`, tier: clampTier(t.tier), zone: t.zone,
    mods: Array.isArray(t.mods) ? [...new Set(t.mods.filter(m => THREAD_MOD_IDS.includes(m)))].slice(0, 3) : [],
  }));
  if (raw.shards && typeof raw.shards === 'object') {
    for (const id of PINNACLE_IDS) {
      const n = Object.hasOwn(raw.shards, id) ? Math.floor(raw.shards[id]) : 0;
      out.shards[id] = Number.isFinite(n) ? Math.min(99, Math.max(0, n)) : 0;
    }
  }
  if (Array.isArray(raw.tokens)) out.tokens = PINNACLE_IDS.filter(id => raw.tokens.includes(id));
  if (Array.isArray(raw.slain)) out.slain = known.filter(id => raw.slain.includes(id));
  out.opened = !!raw.opened;
  return out;
}
