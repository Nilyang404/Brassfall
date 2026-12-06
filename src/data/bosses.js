// Boss fights as data. Each boss has `phases`: phase i begins when life falls to `at[i]` of
// maximum, and plays its `moves` in order, looping. A move is { k, ...params } where k picks
// a pattern in game/bosses.js:
//   chase   walk at the player, firing fans      { dur, n, spread, every, speed }
//   volley  stand and fire aimed fans            { dur, n, spread, every, speed, mul }
//   spiral  rotating streams                     { dur, arms, every, turn, speed, mul }
//   nova    rings of shots in every direction    { rings, n, gap, speed, mul }
//   slam    telegraphed blasts on the player     { count, r, every, tele, mul, echo }
//   rain    telegraphed blasts around the player { n, r, spread, over, tele, mul }
//   beam    telegraphed lines from the boss      { count, fan, len, width, tele, every, mul }
//   charge  straight rush                        { range, speed, mul }
//   summon  call monsters                        { types, n }
//   blink   vanish and reappear by the player    { }
// `mul` multiplies the boss's base damage; `el` is the damage type of its attacks and
// `bolt` their colour. `divine` bosses shrug off a quarter of everything except Styx damage.
const AT = [1, 0.6, 0.3];

export const BOSSES = {
  hydra: {
    el: 'styx', bolt: '#9adf4a', at: AT, phases: [
      [{ k: 'volley', dur: 2.6, n: 3, spread: 0.3, every: 0.8, speed: 300 }, { k: 'slam', count: 3, r: 105, every: 0.6, mul: 1.6 }, { k: 'beam', count: 2, len: 620, width: 46, mul: 2 }],
      [{ k: 'volley', dur: 3, n: 5, spread: 0.26, every: 0.7, speed: 320 }, { k: 'rain', n: 9, r: 80, spread: 330, over: 2.2, mul: 1.2 }, { k: 'summon', types: ['marshserpent'], n: 4 }, { k: 'beam', count: 2, fan: 3, len: 620, width: 44, mul: 2 }],
      [{ k: 'nova', rings: 3, n: 18, gap: 0.5, speed: 250, mul: 0.9 }, { k: 'beam', count: 3, fan: 5, len: 660, width: 40, mul: 2.4 }, { k: 'slam', count: 5, r: 110, every: 0.45, mul: 1.7 }],
    ],
  },
  minotaur: {
    el: 'phys', bolt: '#c9a070', at: AT, phases: [
      [{ k: 'chase', dur: 2.4, n: 0 }, { k: 'slam', count: 1, r: 150, tele: 0.8, mul: 1.8 }, { k: 'charge', range: 640, speed: 760, mul: 2.2 }],
      [{ k: 'charge', range: 640, speed: 780, mul: 2.2 }, { k: 'rain', n: 10, r: 85, spread: 360, over: 1.8, mul: 1.2 }, { k: 'slam', count: 3, r: 130, every: 0.5, mul: 1.6 }, { k: 'chase', dur: 1.6, n: 0 }],
      [{ k: 'charge', range: 700, speed: 880, mul: 2.2 }, { k: 'charge', range: 700, speed: 880, mul: 2.2 }, { k: 'nova', rings: 2, n: 16, gap: 0.4, speed: 280, mul: 0.8 }, { k: 'slam', count: 4, r: 130, every: 0.4, mul: 1.7 }],
    ],
  },
  medusa: {
    el: 'styx', bolt: '#7fe08a', at: [1, 0.65, 0.3], phases: [
      [{ k: 'volley', dur: 2.6, n: 5, spread: 0.16, every: 0.9, speed: 380, mul: 0.9 }, { k: 'beam', count: 1, fan: 5, len: 600, width: 34, tele: 1.3, mul: 1.6 }, { k: 'chase', dur: 1.5, n: 0 }],
      [{ k: 'summon', types: ['petrified'], n: 3 }, { k: 'volley', dur: 2.6, n: 5, spread: 0.18, every: 0.75, speed: 400, mul: 0.9 }, { k: 'beam', count: 2, fan: 5, len: 600, width: 34, tele: 1.1, mul: 1.6 }, { k: 'slam', count: 2, r: 140, every: 0.7, mul: 2.2 }],
      [{ k: 'beam', count: 3, fan: 7, len: 640, width: 32, tele: 0.9, mul: 1.7 }, { k: 'spiral', dur: 2.6, arms: 3, every: 0.11, turn: 1.9, speed: 260, mul: 0.8 }, { k: 'summon', types: ['petrified'], n: 3 }, { k: 'slam', count: 3, r: 140, every: 0.5, mul: 2.2 }],
    ],
  },
  eagle: {
    el: 'lightning', bolt: '#bfe9ff', at: AT, phases: [
      [{ k: 'charge', range: 760, speed: 780, mul: 1.92 }, { k: 'nova', rings: 1, n: 7, speed: 300, mul: 0.8 }, { k: 'chase', dur: 2, n: 3, spread: 0.2, every: 0.9, speed: 340 }],
      [{ k: 'charge', range: 760, speed: 800, mul: 1.92 }, { k: 'rain', n: 12, r: 78, spread: 380, over: 2.4, mul: 1.2 }, { k: 'nova', rings: 2, n: 9, gap: 0.5, speed: 300, mul: 0.8 }, { k: 'beam', count: 2, len: 700, width: 40, mul: 1.2 }],
      [{ k: 'chase', dur: 2.4, n: 5, spread: 0.17, every: 0.6, speed: 360 }, { k: 'slam', count: 4, r: 120, every: 0.45, mul: 1.28 }, { k: 'rain', n: 14, r: 80, spread: 380, over: 2, mul: 1.28 }, { k: 'charge', range: 760, speed: 840, mul: 1.92 }],
    ],
  },
  charon: {
    el: 'cold', bolt: '#7dff9a', at: AT, phases: [
      [{ k: 'chase', dur: 2.6, n: 0 }, { k: 'slam', count: 1, r: 160, tele: 0.9, mul: 1.9 }, { k: 'volley', dur: 2, n: 6, spread: 0.2, every: 1, speed: 300, mul: 0.8 }],
      [{ k: 'summon', types: ['shade', 'shade', 'drowned'], n: 6 }, { k: 'beam', count: 2, len: 700, width: 54, mul: 2 }, { k: 'slam', count: 2, r: 160, every: 0.8, mul: 1.9 }, { k: 'volley', dur: 2.4, n: 7, spread: 0.2, every: 0.8, speed: 320, mul: 0.8 }],
      [{ k: 'nova', rings: 3, n: 14, gap: 0.5, speed: 240, mul: 0.9 }, { k: 'beam', count: 3, fan: 3, len: 700, width: 50, mul: 2 }, { k: 'summon', types: ['shade'], n: 6 }, { k: 'slam', count: 3, r: 160, every: 0.6, mul: 2 }],
    ],
  },
  cerberus: {
    el: 'fire', bolt: '#ff8a2a', at: AT, phases: [
      [{ k: 'chase', dur: 2, n: 3, spread: 0.32, every: 0.9, speed: 330 }, { k: 'charge', range: 600, speed: 800, mul: 2 }, { k: 'slam', count: 3, r: 110, every: 0.5, mul: 1.5 }],
      [{ k: 'beam', count: 1, fan: 3, len: 600, width: 60, tele: 1.1, mul: 2.4 }, { k: 'summon', types: ['hellhound'], n: 4 }, { k: 'charge', range: 640, speed: 840, mul: 2 }, { k: 'nova', rings: 2, n: 16, gap: 0.5, speed: 270, mul: 0.9 }],
      [{ k: 'charge', range: 640, speed: 900, mul: 2.1 }, { k: 'rain', n: 14, r: 90, spread: 380, over: 2.2, mul: 1.4 }, { k: 'beam', count: 2, fan: 3, len: 620, width: 60, tele: 0.9, mul: 2.4 }, { k: 'spiral', dur: 2.4, arms: 3, every: 0.1, turn: 2.2, speed: 270, mul: 0.8 }],
    ],
  },
  erinyes: {
    el: 'styx', bolt: '#c22f2f', at: AT, phases: [
      [{ k: 'blink' }, { k: 'slam', count: 2, r: 115, every: 0.5, mul: 1.36 }, { k: 'volley', dur: 2, n: 3, spread: 0.35, every: 0.7, speed: 360 }],
      [{ k: 'blink' }, { k: 'beam', count: 3, len: 520, width: 36, tele: 0.85, every: 0.35, mul: 1.27 }, { k: 'spiral', dur: 2.4, arms: 3, every: 0.1, turn: 2.4, speed: 270, mul: 0.68 }, { k: 'blink' }, { k: 'slam', count: 3, r: 115, every: 0.4, mul: 1.36 }],
      [{ k: 'blink' }, { k: 'nova', rings: 2, n: 18, gap: 0.4, speed: 280, mul: 0.77 }, { k: 'blink' }, { k: 'beam', count: 3, fan: 3, len: 560, width: 36, tele: 0.8, every: 0.4, mul: 1.36 }, { k: 'rain', n: 12, r: 85, spread: 340, over: 1.8, mul: 1.19 }],
    ],
  },
  hades: {
    el: 'styx', bolt: '#3fd0c0', at: AT, phases: [
      [{ k: 'chase', dur: 2, n: 0 }, { k: 'beam', count: 2, fan: 2, len: 680, width: 40, mul: 1.9 }, { k: 'slam', count: 2, r: 150, every: 0.7, mul: 1.9 }, { k: 'summon', types: ['shade'], n: 5 }],
      [{ k: 'blink' }, { k: 'slam', count: 1, r: 190, tele: 0.9, mul: 2.4 }, { k: 'rain', n: 12, r: 90, spread: 380, over: 2.2, mul: 1.4 }, { k: 'summon', types: ['keres', 'shade', 'shade'], n: 6 }, { k: 'beam', count: 3, fan: 2, len: 700, width: 40, mul: 1.9 }],
      [{ k: 'blink' }, { k: 'nova', rings: 3, n: 20, gap: 0.45, speed: 270, mul: 0.9 }, { k: 'blink' }, { k: 'beam', count: 3, fan: 4, len: 700, width: 38, tele: 0.8, mul: 2 }, { k: 'rain', n: 16, r: 95, spread: 400, over: 2, mul: 1.5 }, { k: 'slam', count: 3, r: 170, every: 0.5, mul: 2.2 }],
    ],
  },
  hermes: {
    divine: true, el: 'lightning', bolt: '#ffd24a', at: AT, phases: [
      [{ k: 'blink' }, { k: 'volley', dur: 1.4, n: 3, spread: 0.2, every: 0.35, speed: 400, mul: 0.6 }, { k: 'charge', range: 620, speed: 900, mul: 1.2 }],
      [{ k: 'blink' }, { k: 'spiral', dur: 2, arms: 2, every: 0.07, turn: 3, speed: 320, mul: 0.52 }, { k: 'charge', range: 620, speed: 940, mul: 1.2 }, { k: 'blink' }, { k: 'slam', count: 3, r: 100, every: 0.3, mul: 1.12 }],
      [{ k: 'blink' }, { k: 'volley', dur: 1.6, n: 5, spread: 0.18, every: 0.28, speed: 420, mul: 0.6 }, { k: 'blink' }, { k: 'charge', range: 640, speed: 980, mul: 1.27 }, { k: 'charge', range: 640, speed: 980, mul: 1.27 }, { k: 'nova', rings: 2, n: 20, gap: 0.3, speed: 330, mul: 0.6 }],
    ],
  },
  ares: {
    divine: true, el: 'fire', bolt: '#ff5a3a', at: AT, phases: [
      [{ k: 'chase', dur: 2, n: 0 }, { k: 'slam', count: 2, r: 150, every: 0.6, mul: 1.61 }, { k: 'charge', range: 640, speed: 820, mul: 1.87 }, { k: 'volley', dur: 1.6, n: 5, spread: 0.2, every: 0.8, speed: 400 }],
      [{ k: 'summon', types: ['kourete', 'chrysos'], n: 5 }, { k: 'charge', range: 660, speed: 860, mul: 1.87 }, { k: 'nova', rings: 2, n: 18, gap: 0.4, speed: 290, mul: 0.77 }, { k: 'slam', count: 4, r: 140, every: 0.45, mul: 1.61 }],
      [{ k: 'charge', range: 680, speed: 920, mul: 1.95 }, { k: 'rain', n: 18, r: 90, spread: 400, over: 2.2, mul: 1.27 }, { k: 'charge', range: 680, speed: 920, mul: 1.95 }, { k: 'spiral', dur: 2.6, arms: 4, every: 0.1, turn: 2, speed: 280, mul: 0.68 }, { k: 'slam', count: 5, r: 140, every: 0.4, mul: 1.7 }],
    ],
  },
  twins: {
    divine: true, el: 'fire', bolt: '#fff0a8', at: AT, phases: [
      [{ k: 'volley', dur: 2.2, n: 5, spread: 0.17, every: 0.6, speed: 420 }, { k: 'beam', count: 2, len: 720, width: 36, mul: 1.8 }, { k: 'chase', dur: 1.6, n: 0 }],
      [{ k: 'spiral', dur: 2.6, arms: 2, every: 0.08, turn: 2.6, speed: 300, mul: 0.8 }, { k: 'rain', n: 14, r: 85, spread: 380, over: 2, mul: 1.4 }, { k: 'beam', count: 3, fan: 2, len: 720, width: 36, tele: 0.8, mul: 1.8 }, { k: 'blink' }],
      [{ k: 'beam', count: 4, fan: 3, len: 740, width: 34, tele: 0.7, every: 0.45, mul: 1.9 }, { k: 'nova', rings: 3, n: 22, gap: 0.4, speed: 300, mul: 0.9 }, { k: 'blink' }, { k: 'spiral', dur: 3, arms: 4, every: 0.09, turn: 2.2, speed: 290, mul: 0.8 }, { k: 'rain', n: 18, r: 90, spread: 400, over: 2, mul: 1.5 }],
    ],
  },
  zeus: {
    divine: true, el: 'lightning', bolt: '#cfc4ff', at: AT, phases: [
      [{ k: 'beam', count: 3, len: 760, width: 40, tele: 0.9, mul: 1.9 }, { k: 'rain', n: 12, r: 90, spread: 400, over: 2.2, mul: 1.5 }, { k: 'chase', dur: 2, n: 3, spread: 0.25, every: 0.8, speed: 380 }, { k: 'slam', count: 1, r: 200, tele: 1, mul: 2.6 }],
      [{ k: 'summon', types: ['nephele', 'chrysos'], n: 5 }, { k: 'beam', count: 3, fan: 3, len: 760, width: 40, tele: 0.85, mul: 2 }, { k: 'nova', rings: 3, n: 22, gap: 0.45, speed: 290, mul: 0.9 }, { k: 'rain', n: 18, r: 95, spread: 420, over: 2.2, mul: 1.6 }, { k: 'slam', count: 2, r: 200, every: 0.8, mul: 2.6 }],
      [{ k: 'blink' }, { k: 'slam', count: 1, r: 240, tele: 0.9, mul: 2.8 }, { k: 'spiral', dur: 3, arms: 5, every: 0.09, turn: 1.8, speed: 290, mul: 0.8 }, { k: 'beam', count: 4, fan: 5, len: 780, width: 38, tele: 0.75, every: 0.5, mul: 2.1 }, { k: 'rain', n: 24, r: 95, spread: 440, over: 2.2, mul: 1.7 }, { k: 'blink' }, { k: 'nova', rings: 4, n: 24, gap: 0.35, speed: 310, mul: 0.9 }],
    ],
  },
  typhon: {
    el: 'fire', bolt: '#ff7a2a', at: [1, 0.7, 0.4, 0.15], phases: [
      [{ k: 'volley', dur: 3, n: 7, spread: 0.2, every: 0.6, speed: 340 }, { k: 'slam', count: 4, r: 130, every: 0.5, mul: 1.8 }, { k: 'beam', count: 2, fan: 4, len: 760, width: 46, mul: 2.2 }],
      [{ k: 'spiral', dur: 4, arms: 4, every: 0.1, turn: 1.4, speed: 280, mul: 0.7 }, { k: 'rain', n: 20, r: 95, spread: 480, over: 2.6, mul: 1.5 }, { k: 'slam', count: 5, r: 140, every: 0.45, mul: 2 }],
      [{ k: 'summon', types: ['hellhound', 'marshserpent', 'harpy'], n: 8 }, { k: 'beam', count: 3, fan: 6, len: 780, width: 44, tele: 0.9, mul: 2.4 }, { k: 'nova', rings: 4, n: 26, gap: 0.4, speed: 290, mul: 0.9 }, { k: 'rain', n: 22, r: 100, spread: 480, over: 2.4, mul: 1.6 }],
      [{ k: 'spiral', dur: 4, arms: 6, every: 0.09, turn: 1.6, speed: 300, mul: 0.8 }, { k: 'beam', count: 4, fan: 8, len: 800, width: 42, tele: 0.8, every: 0.5, mul: 2.6 }, { k: 'slam', count: 6, r: 150, every: 0.35, mul: 2.2 }, { k: 'nova', rings: 5, n: 28, gap: 0.32, speed: 310, mul: 1 }],
    ],
  },
  kronos: {
    divine: true, el: 'phys', bolt: '#ffe27a', at: [1, 0.66, 0.33], phases: [
      [{ k: 'chase', dur: 2, n: 0 }, { k: 'slam', count: 2, r: 190, every: 0.9, tele: 1.1, mul: 2.4, echo: 3 }, { k: 'beam', count: 2, len: 760, width: 56, tele: 1.1, mul: 2.2, echo: 3 }],
      [{ k: 'rain', n: 14, r: 110, spread: 440, over: 3, mul: 1.6, echo: 3 }, { k: 'slam', count: 3, r: 190, every: 0.8, tele: 1, mul: 2.4, echo: 3 }, { k: 'volley', dur: 2.4, n: 9, spread: 0.2, every: 1.1, speed: 220, mul: 1 }, { k: 'beam', count: 3, fan: 3, len: 780, width: 52, tele: 1, mul: 2.2, echo: 3 }],
      [{ k: 'nova', rings: 5, n: 24, gap: 0.6, speed: 200, mul: 1 }, { k: 'slam', count: 4, r: 200, every: 0.7, tele: 0.9, mul: 2.6, echo: 2.5 }, { k: 'rain', n: 20, r: 110, spread: 460, over: 3, mul: 1.7, echo: 2.5 }, { k: 'beam', count: 4, fan: 5, len: 800, width: 50, tele: 0.9, mul: 2.4, echo: 2.5 }],
    ],
  },
  moirai: {
    divine: true, el: 'lightning', bolt: '#ffd257', at: [1, 0.66, 0.33], phases: [
      [{ k: 'summon', types: ['threadless'], n: 5 }, { k: 'rain', n: 16, r: 90, spread: 460, over: 2.4, tele: 1.6, mul: 1.6 }, { k: 'beam', count: 4, fan: 1, len: 900, width: 30, tele: 1.2, every: 0.35, mul: 1.8 }],
      [{ k: 'beam', count: 3, fan: 7, len: 900, width: 28, tele: 1.1, mul: 1.9 }, { k: 'summon', types: ['threadless', 'threadless', 'oneiros'], n: 6 }, { k: 'spiral', dur: 3.6, arms: 3, every: 0.09, turn: 1.5, speed: 260, mul: 0.8 }, { k: 'rain', n: 22, r: 90, spread: 480, over: 2.4, tele: 1.4, mul: 1.7 }],
      [{ k: 'beam', count: 5, fan: 9, len: 900, width: 26, tele: 1, every: 0.6, mul: 2 }, { k: 'nova', rings: 4, n: 28, gap: 0.5, speed: 250, mul: 0.9 }, { k: 'summon', types: ['threadless'], n: 8 }, { k: 'slam', count: 6, r: 140, every: 0.4, tele: 1, mul: 2.2 }, { k: 'spiral', dur: 4, arms: 6, every: 0.09, turn: 1.3, speed: 270, mul: 0.8 }],
    ],
  },
  nyx: {
    divine: true, el: 'cold', bolt: '#c9d6ff', at: [1, 0.7, 0.35], phases: [
      [{ k: 'slam', count: 3, r: 150, every: 0.6, tele: 0.9, mul: 2.2 }, { k: 'rain', n: 16, r: 85, spread: 460, over: 2.4, mul: 1.5 }, { k: 'chase', dur: 2, n: 5, spread: 0.2, every: 0.8, speed: 360 }],
      [{ k: 'blink' }, { k: 'summon', types: ['oneiros', 'keres', 'shade'], n: 6 }, { k: 'nova', rings: 3, n: 24, gap: 0.45, speed: 280, mul: 0.9 }, { k: 'beam', count: 3, fan: 4, len: 760, width: 40, tele: 0.8, mul: 2.1 }, { k: 'blink' }, { k: 'slam', count: 4, r: 150, every: 0.5, mul: 2.2 }],
      [{ k: 'blink' }, { k: 'spiral', dur: 3.4, arms: 5, every: 0.08, turn: 2.1, speed: 300, mul: 0.8 }, { k: 'rain', n: 26, r: 90, spread: 480, over: 2.2, mul: 1.6 }, { k: 'blink' }, { k: 'nova', rings: 5, n: 26, gap: 0.35, speed: 300, mul: 1 }, { k: 'beam', count: 4, fan: 6, len: 780, width: 38, tele: 0.7, every: 0.5, mul: 2.3 }],
    ],
  },
  khaos: {
    divine: true, el: 'styx', bolt: '#f2efe6', rotate: ['styx', 'fire', 'cold', 'lightning'], at: [1, 0.75, 0.45, 0.2], phases: [
      [{ k: 'spiral', dur: 4, arms: 3, every: 0.1, turn: 1.2, speed: 260, mul: 0.8 }, { k: 'rain', n: 18, r: 100, spread: 520, over: 2.6, mul: 1.6 }, { k: 'beam', count: 3, fan: 4, len: 900, width: 44, mul: 2.2 }],
      [{ k: 'summon', types: ['satyr', 'shade', 'chrysos', 'threadless'], n: 8 }, { k: 'nova', rings: 4, n: 28, gap: 0.5, speed: 260, mul: 0.9 }, { k: 'slam', count: 5, r: 160, every: 0.5, mul: 2.2 }, { k: 'spiral', dur: 4, arms: 5, every: 0.1, turn: -1.4, speed: 270, mul: 0.8 }],
      [{ k: 'beam', count: 4, fan: 8, len: 900, width: 42, tele: 0.9, every: 0.5, mul: 2.4 }, { k: 'summon', types: ['empusa', 'kourete', 'gigas'], n: 5 }, { k: 'rain', n: 28, r: 100, spread: 540, over: 2.6, mul: 1.7 }, { k: 'nova', rings: 5, n: 30, gap: 0.4, speed: 280, mul: 1 }],
      [{ k: 'spiral', dur: 5, arms: 8, every: 0.09, turn: 1.1, speed: 290, mul: 0.8 }, { k: 'beam', count: 5, fan: 10, len: 900, width: 40, tele: 0.8, every: 0.45, mul: 2.6 }, { k: 'slam', count: 8, r: 170, every: 0.32, mul: 2.4 }, { k: 'rain', n: 34, r: 105, spread: 560, over: 2.4, mul: 1.8 }, { k: 'nova', rings: 6, n: 32, gap: 0.3, speed: 300, mul: 1 }],
    ],
  },
};

/** The fallback for any boss id without its own script. */
export const DEFAULT_BOSS = BOSSES.minotaur;
