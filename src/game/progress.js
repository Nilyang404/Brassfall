// What a victory earns: campaign progress, ascendancy points, threads, shards and tokens.
import { CAMPAIGN, HUB } from '../data/zones.js';
import { ENEMIES } from '../data/enemies.js';
import { FINAL_BOSS, PINNACLE, STARTING_THREADS, THREAD_DROP, TIER_UP_CHANCE } from '../data/loom.js';
import { awardAscendancy } from '../systems/ascend.js';
import { addShard, addThread, recordPinnacleKill, rollThread, shardSources } from '../systems/loom.js';
import { floatText } from '../fx/effects.js';
import { sfx } from '../core/audio.js';

const pick = list => list[Math.floor(Math.random() * list.length)];

function giveThread(g, tier, x, y) {
  const p = g.player, before = p.loom.threads.length;
  p.loom = addThread(p.loom, rollThread(tier));
  if (p.loom.threads.length === before) return; // the loom is full
  floatText(g, x, y - 30, `Thread of Fate · ${Math.min(10, tier)}`, '#ffd257', 17);
  sfx('rare');
  g.dirty = true;
}

/** Monsters in level 30+ zones sometimes drop a thread. End fights are paid in onZoneCleared. */
export function rollThreadDrop(g, e) {
  const p = g.player, zone = g.zone;
  if (!p.loom.opened || !zone || g.depth < 30 || e.guardian || e.rarity === 'boss') return;
  if (Math.random() >= (THREAD_DROP[e.rarity] || 0)) return;
  giveThread(g, zone.thread ? zone.thread.tier : 1, e.x, e.y);
}

function clearCampaign(g, zone, e) {
  const p = g.player, i = CAMPAIGN.indexOf(zone);
  p.story = { ...p.story, cleared: Math.max(p.story.cleared, i + 1) };
  g.toasts.push(`${e.name} falls. The way onward opens.`);
  if (zone.ascend) awardAscendancy(g, zone.level);
  if (!zone.finale) return;
  if (!p.loom.opened) {
    p.loom = { ...p.loom, opened: true };
    for (let k = 0; k < STARTING_THREADS; k++) p.loom = addThread(p.loom, rollThread(1));
    g.toasts.push('The throne stands empty. Athena leaves you the Loom of the Moirai — and three threads.');
  }
  g.portal.to = HUB;
}

function clearThread(g, zone, e) {
  const p = g.player, tier = zone.thread.tier;
  giveThread(g, tier + (Math.random() < TIER_UP_CHANCE ? 1 : 0), e.x, e.y);
  const sources = shardSources(tier);
  if (sources.length) {
    const id = pick(sources);
    p.loom = addShard(p.loom, id);
    g.toasts.push(`${PINNACLE[id].shard} found (${p.loom.shards[id]}/4) — ${PINNACLE[id].name} stirs.`);
  }
  g.toasts.push('Thread walked to its end. The way back to the Loom opens.');
  g.portal.to = HUB;
}

function clearPinnacle(g, zone, e) {
  const p = g.player, first = !p.loom.slain.includes(zone.boss);
  p.loom = recordPinnacleKill(p.loom, zone.boss);
  if (zone.boss === FINAL_BOSS) g.toasts.push('Khaos closes. For one breath the world is whole — and the Loom is already weaving again.');
  else g.toasts.push(`${ENEMIES[zone.boss].name} is undone${first ? ' — a Token of the First Things is yours' : ''}. (${p.loom.tokens.length}/4 tokens)`);
  giveThread(g, 8, e.x, e.y);
  g.portal.to = HUB;
}

/** Called when a zone's boss or guardian dies (the exit portal already exists). */
export function onZoneCleared(g, e) {
  const zone = g.zone;
  if (!zone) return;
  if (zone.thread) clearThread(g, zone, e);
  else if (CAMPAIGN.includes(zone)) clearCampaign(g, zone, e);
  else if (zone.boss) clearPinnacle(g, zone, e);
  g.dirty = true;
}
