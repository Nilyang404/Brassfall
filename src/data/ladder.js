// Ladder tuning and configuration.
export const BOARDS = ['progress', 'deathless', 'speed'];
export const BOARD_INFO = {
  progress: { name: 'Ascent', desc: 'Furthest climbed: Khaos, the First Things, thread tier, zones, then level. Ties go to the faster run.' },
  deathless: { name: 'Unbroken', desc: 'The same climb, counting only those who have never fallen.' },
  speed: { name: 'Swiftest Oath', desc: 'Fastest time from the first step in Kadmeia to the fall of Zeus.' },
};
export const MAX_ENTRIES = 200;            // entries kept in the local ladder
export const MAX_NAME = 16;                // characters in a ladder name
export const MAX_LEVEL = 100;
export const MAX_RUN_SECONDS = 60 * 60 * 24 * 365;
export const LADDER_KEY = 'theomachia-ladder-v1';
export const PROFILE_KEY = 'theomachia-profile-v1';
export const SUBMIT_INTERVAL = 4;          // seconds between checks for ladder-worthy progress

// Online ladder endpoint. Empty means the ladder is kept in this browser only. A server must
// answer GET with { success, data: [entry…], error } and accept POST { entry } the same way.
export const LADDER_URL = '';
export const LADDER_TIMEOUT_MS = 6000;
