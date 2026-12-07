// The passive tree. Data and layout live in ./tree/ (see docs/TREE.md); the rules live in
// ../systems/passives.js. This module re-exports both so older importers keep working.
export {
  CLASS_CLUSTERS, CLUSTERS, MASTERIES, PASSIVES, START_IDS, START_OF, TREE_EXTENT, TREE_LABELS,
} from './tree/index.js';
export { KEYSTONES } from './tree/keystones.js';
export { canAllocate, canRefund } from '../systems/passives.js';
