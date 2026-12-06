// Skin ids are stable save keys from an earlier setting; only the names changed.
// A skin re-themes every player effect: palette, debris shape, shockwave geometry, sound.
export const SKINS = {
  automaton: {
    name: 'Oathfire', desc: 'Bronze, ember and the pale light of a stolen thunderbolt.',
    primary: '#ffb84a', secondary: '#ff6a1f', accent: '#cfe4ff', metal: '#c9963c',
    debris: 'shard', ring: 'jag', sound: 'thump',
  },
  voidforged: {
    name: 'Nyx-touched', desc: 'Jagged violet rifts torn out of the night.',
    primary: '#b77bff', secondary: '#5a22d6', accent: '#ff66d9', metal: '#6a4bb8',
    debris: 'shard', ring: 'jag', sound: 'void',
  },
  celestial: {
    name: 'Olympian', desc: 'Starfire rings and falling light.',
    primary: '#9fe8ff', secondary: '#3f83ff', accent: '#fff2b3', metal: '#dff4ff',
    debris: 'star', ring: 'star', debrisAdd: true, sound: 'chime',
  },
  verdigris: {
    name: 'Stygian', desc: 'Cold green waves from the river of oaths.',
    primary: '#a6ff6e', secondary: '#1fb35c', accent: '#f1ff9a', metal: '#5f9a66',
    debris: 'shard', ring: 'smooth', sound: 'void',
  },
};

export const HOSTILE = {
  primary: '#ff4a55', secondary: '#b3122a', accent: '#ffc0a8', metal: '#6b3030',
  debris: 'shard', ring: 'smooth', sound: 'boom',
};

export const RARITY_COLOR = { normal: '#c8c8c8', magic: '#7f9dff', rare: '#ffe169', unique: '#ff8a3c' };
