// Class starts and the travel nodes that join clusters together. Travel nodes are the "path cost"
// of the tree: modest, generic bonuses that make a long walk worth something but never a build.

/** One start per class, in clock order around the centre (0 = north). */
export const STARTS = [
  { classId: 'hoplite', name: 'Kadmeian Muster', at: 0 },
  { classId: 'hunter', name: 'Arcadian Trail', at: 1 },
  { classId: 'mystes', name: 'Crossroads Shrine', at: 2 },
  { classId: 'agonist', name: 'Stadion of Olympia', at: 3 },
  { classId: 'rhapsode', name: "Lyre's First String", at: 4 },
  { classId: 'hierophant', name: 'Altar of Ten Thousand', at: 5 },
];

/** The ring road between neighbouring starts. */
export const ROAD = ['Oathbound Road', { life: 8, incDamage: 4 }];

/** Bridges between clusters cycle through these, keyed by the ring they lead into. */
export const TRAVEL = {
  A: [['Steady Vigour', { life: 10 }], ['Honed Purpose', { incDamage: 8 }]],
  B: [['Warding Thread', { allRes: 4 }], ['Quickened Pulse', { incSpeed: 3 }], ['Steady Vigour', { life: 10 }]],
  C: [['Honed Purpose', { incDamage: 8 }], ['Warding Thread', { allRes: 4 }], ['Deep Breath', { mana: 10, incManaRegen: 6 }]],
};
