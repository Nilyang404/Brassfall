// Travel between zones from the world map and the Loom. Each action returns null on success
// or a short reason it was refused.
import { CAMPAIGN, HUB } from '../data/zones.js';
import { FINAL_BOSS } from '../data/loom.js';
import { payChallenge, pinnacleZone, removeThread, threadZone, weave } from '../systems/loom.js';
import { enterZone } from './game.js';

/** Campaign zones the player may walk into: everything up to the first uncleared one. */
export const unlockedCount = p => Math.min(CAMPAIGN.length, Math.max(p.story.reached, p.story.cleared) + 1);
export const isUnlocked = (p, zone) => CAMPAIGN.indexOf(zone) >= 0 && CAMPAIGN.indexOf(zone) < unlockedCount(p);

export function travelTo(g, zoneId) {
  const p = g.player;
  if (zoneId === HUB.id) {
    if (!p.loom.opened) return 'The Loom is not yours yet';
    enterZone(g, HUB);
    return null;
  }
  const zone = CAMPAIGN.find(z => z.id === zoneId);
  if (!zone || !isUnlocked(p, zone)) return 'You have not reached that place';
  enterZone(g, zone);
  return null;
}

/** Spend a thread and walk it. */
export function runThread(g, threadId) {
  const p = g.player, thread = p.loom.threads.find(t => t.id === threadId);
  if (!p.loom.opened || !thread) return 'No such thread';
  p.loom = removeThread(p.loom, threadId);
  enterZone(g, threadZone(thread));
  return null;
}

export function weaveThreads(g, tier) {
  const p = g.player, next = weave(p.loom, tier);
  if (next === p.loom) return 'Three threads of that tier are needed';
  p.loom = next;
  g.dirty = true;
  return null;
}

/** Pay a pinnacle boss's price (four shards, or all four tokens for Khaos) and enter its arena. */
export function challenge(g, bossId) {
  const p = g.player, zone = pinnacleZone(bossId), paid = zone && payChallenge(p.loom, bossId);
  if (!paid) return bossId === FINAL_BOSS ? 'All four tokens are needed' : 'Four shards are needed';
  p.loom = paid;
  enterZone(g, zone);
  return null;
}
