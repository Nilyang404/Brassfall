// Defensive half of the stat sheet. `g(key)` reads a summed flat/increased stat (0 when absent)
// and `mo(key)` a multiplied "more" stat (1 when absent); see systems/stats.js.
import { AEGIS, CAPS, CHARGES, RES_TYPES } from '../combatConst.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const RES_KEY = { fire: 'fireRes', cold: 'coldRes', lightning: 'lightningRes', styx: 'styxRes' };
const MAX_KEY = { fire: 'maxFireRes', cold: 'maxColdRes', lightning: 'maxLightningRes', styx: 'maxStyxRes' };

/** Uncapped resistances and their caps. `allRes` feeds the three elements, never Styx. */
function resistances(g) {
  const res = {}, maxRes = {};
  for (const t of RES_TYPES) {
    res[t] = g(RES_KEY[t]) + (t === 'styx' ? 0 : g('allRes'));
    maxRes[t] = clamp(CAPS.res + g(MAX_KEY[t]) + g('maxAllRes'), 0, CAPS.resHard);
  }
  return { res, maxRes };
}

function chargeSheet(g) {
  const max = {};
  for (const k of CHARGES.kinds) max[k] = Math.max(0, CHARGES.max + Math.round(g(`max${k[0].toUpperCase()}${k.slice(1)}`)));
  return {
    max,
    duration: CHARGES.duration * Math.max(0.1, 1 + g('incChargeDuration') / 100),
    furyOnKill: clamp(g('furyOnKill'), 0, 100),
    insightOnCrit: clamp(g('insightOnCrit'), 0, 100),
    resolveOnHurt: clamp(g('resolveOnHurt'), 0, 100),
    resolveOnBlock: clamp(g('resolveOnBlock'), 0, 100),
  };
}

export function defenceSheet(g, mo) {
  const maxAegis = Math.max(0, Math.round(g('aegis') * (1 + g('incAegis') / 100) * mo('moreAegis')));
  const blockCap = clamp(CAPS.block + g('maxBlock'), 0, CAPS.blockHard);
  return {
    ...resistances(g),
    evasion: Math.max(0, g('evasion') * (1 + g('incEvasion') / 100)),
    block: clamp(g('block'), 0, blockCap),
    blockCap,
    // the percentages themselves, for tooltips and for gear that adds its own flat base later
    defInc: { evasion: g('incEvasion'), aegis: g('incAegis'), aegisMore: mo('moreAegis') },
    physReduction: clamp(g('physReduction'), 0, CAPS.armourDr * 100),
    maxAegis,
    aegisRate: AEGIS.rate * Math.max(0, 1 + g('aegisRecharge') / 100),
    aegisDelay: AEGIS.delay / Math.max(0.1, 1 + g('aegisStart') / 100),
    aegisStopsStyx: g('aegisStopsStyx') > 0,
    ailmentAvoid: clamp(g('ailmentAvoid'), 0, 100),
    recoup: clamp(g('recoup'), 0, 100),
    lifeOnBlock: g('lifeOnBlock'),
    charges: chargeSheet(g),
    flask: {
      effect: Math.max(0, 1 + g('flaskEffect') / 100),
      charges: Math.max(0, 1 + g('flaskCharges') / 100),
      max: Math.max(1, 3 + Math.round(g('maxFlasks'))),
    },
  };
}
