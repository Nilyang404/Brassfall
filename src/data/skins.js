// A skin re-themes every player effect: palette, debris shape, shockwave geometry, sound.
export const SKINS = {
  automaton: {
    name: 'Automaton', desc: 'Brass cogs, punching pistons and arc-light.',
    primary: '#ffb84a', secondary: '#ff6a1f', accent: '#7fe9ff', metal: '#c9963c',
    debris: 'gear', ring: 'cog', pistons: true, imprint: true, sound: 'clank',
  },
  voidforged: {
    name: 'Voidforged', desc: 'Jagged violet rifts and splintered glass.',
    primary: '#b77bff', secondary: '#5a22d6', accent: '#ff66d9', metal: '#6a4bb8',
    debris: 'shard', ring: 'jag', sound: 'void',
  },
  celestial: {
    name: 'Celestial', desc: 'Starfire rings and falling light.',
    primary: '#9fe8ff', secondary: '#3f83ff', accent: '#fff2b3', metal: '#dff4ff',
    debris: 'star', ring: 'star', debrisAdd: true, sound: 'chime',
  },
  verdigris: {
    name: 'Verdigris', desc: 'Corrosive green pressure waves.',
    primary: '#a6ff6e', secondary: '#1fb35c', accent: '#f1ff9a', metal: '#5f9a66',
    debris: 'shard', ring: 'smooth', sound: 'void',
  },
};

export const HOSTILE = {
  primary: '#ff4a55', secondary: '#b3122a', accent: '#ffc0a8', metal: '#6b3030',
  debris: 'shard', ring: 'smooth', sound: 'boom',
};

export const RARITY_COLOR = { normal: '#c8c8c8', magic: '#7f9dff', rare: '#ffe169', unique: '#ff8a3c' };
