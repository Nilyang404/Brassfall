// A skin re-themes every player effect: palette, debris, shockwave outline, the crown that
// erupts from a detonation, and a sound layer. Shapes are drawn in src/render3d/vfx.js.
//   ring    outline style of the shockwave band (gfx.outline)
//   crown   what bursts out of the ground: 'shard' | 'thorn' | 'ray' | 'spout'
//   debris  heavy or drifting pieces thrown out: 'shard' | 'bone' | 'leaf' | 'feather' | 'drop' | 'ash'
//   dust    optional second, lighter debris layer with its own colour
export const DEFAULT_SKIN = 'oathfire';

export const SKINS = {
  oathfire: {
    name: 'Oathfire', desc: 'Bronze shards, embers and drifting ash from the fire that took Kadmeia.',
    primary: '#ffb84a', secondary: '#e2571c', accent: '#ffe9c2', metal: '#b8762e',
    debris: 'shard', dust: 'ash', dustColor: '#4a4038', ring: 'ember', crown: 'shard', sound: 'thump',
  },
  nyx: {
    name: 'Nyx-touched', desc: 'A starless violet night: black feathers and thorns of dusk.',
    primary: '#b77bff', secondary: '#3a1a8a', accent: '#e8dcff', metal: '#3c2f66',
    debris: 'feather', ring: 'eclipse', crown: 'thorn', sound: 'void',
  },
  olympian: {
    name: 'Olympian', desc: 'White-gold lightning and a fall of laurel leaves.',
    primary: '#ffe9a0', secondary: '#f2b83a', accent: '#ffffff', metal: '#e8c45a',
    debris: 'leaf', ring: 'laurel', crown: 'ray', imprint: true, sound: 'chime',
  },
  stygian: {
    name: 'Stygian', desc: 'Black water and teal mist from the river of oaths.',
    primary: '#4fd6c4', secondary: '#0d3a44', accent: '#c8fff4', metal: '#16262c',
    debris: 'drop', dust: 'bone', dustColor: '#d8d2bc', ring: 'wave', crown: 'spout', sound: 'void',
  },
};

/** Skin ids written by saves from before the re-theme (old id → current id), for the save sanitiser. */
export const SKIN_RENAMES = Object.freeze({ automaton: 'oathfire', voidforged: 'nyx', celestial: 'olympian', verdigris: 'stygian' });

/** A current skin id for any stored id: legacy ids are mapped, unknown ones fall back to the default. */
export function resolveSkinId(id) {
  if (typeof id !== 'string') return DEFAULT_SKIN;
  if (Object.hasOwn(SKINS, id)) return id;
  return Object.hasOwn(SKIN_RENAMES, id) ? SKIN_RENAMES[id] : DEFAULT_SKIN;
}

export const HOSTILE = {
  primary: '#ff4a55', secondary: '#b3122a', accent: '#ffc0a8', metal: '#6b3030',
  debris: 'shard', ring: 'smooth', crown: 'thorn', sound: 'boom',
};

export const RARITY_COLOR = { normal: '#c8c8c8', magic: '#7f9dff', rare: '#ffe169', unique: '#ff8a3c' };
