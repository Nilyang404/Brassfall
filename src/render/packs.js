// `gain` brightens [floor, wall] so dark paintings still read under the game's lighting.
// World texture packs: hand-painted floor and wall textures generated offline (see
// tools/texture-prompts.md). 'procedural' draws everything in code; 'auto' rotates the
// painted packs by depth.
const STORE_KEY = 'brassfall-texture-pack';
const ROTATION = ['foundry', 'ember', 'verdigris', 'arcane'];

export const PACKS = {
  auto: { name: 'By depth', desc: 'A different painted pack on each depth.' },
  foundry: { name: 'Brass Foundry', desc: 'Riveted brass over dark slate with teal patina.', glow: '#ffa23a', inlay: '#ffd58a', gain: [1.5, 2.0], swatch: ['#c9963c', '#4a3a36', '#1f6f6a'] },
  ember: { name: 'Emberforge', desc: 'Basalt slabs split by molten seams.', glow: '#ff6a1f', inlay: '#ffb060', gain: [1.7, 2.0], swatch: ['#4a3a5c', '#ff7a1f', '#2a1f3a'] },
  verdigris: { name: 'Verdigris Sanctum', desc: 'Jade stone, oxidised copper and gold.', glow: '#5fffd0', inlay: '#f0d070', gain: [1.15, 1.25], swatch: ['#6fbf8a', '#3fd0c0', '#d0a850'] },
  arcane: { name: 'Arcane Vault', desc: 'Violet stone inlaid with glowing runes.', glow: '#5fd8ff', inlay: '#c0d8ff', gain: [1.45, 1.6], swatch: ['#6a4ab8', '#4fd0f0', '#b8b8d8'] },
  procedural: { name: 'Procedural', desc: 'The original code-drawn plates, tinted per depth.' },
};
export const PACK_IDS = Object.keys(PACKS);

const images = new Map(); // packId → { floor, wall }
let loading = null;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load ${url}`));
    img.src = url;
  });
}

/** Load every painted pack once. Resolves even if some fail; those packs fall back to procedural. */
export function loadPacks() {
  if (!loading) {
    loading = Promise.all(ROTATION.map(async id => {
      try {
        const [floor, wall] = await Promise.all([loadImage(`assets/packs/${id}/floor.jpg`), loadImage(`assets/packs/${id}/wall.jpg`)]);
        images.set(id, { floor, wall });
      } catch (err) {
        images.delete(id); // missing assets are not fatal: that pack simply stays procedural
      }
    }));
  }
  return loading;
}

export function selectedPack() {
  try {
    const id = localStorage.getItem(STORE_KEY);
    return Object.prototype.hasOwnProperty.call(PACKS, id) ? id : 'auto';
  } catch (err) {
    return 'auto';
  }
}

export function selectPack(id) {
  if (!Object.prototype.hasOwnProperty.call(PACKS, id)) return;
  try { localStorage.setItem(STORE_KEY, id); } catch (err) { /* selection just won't persist */ }
}

/** The painted pack to draw a depth with, or null for procedural. */
export function resolvePack(id, depth) {
  const packId = id === 'auto' ? ROTATION[(Math.max(1, depth) - 1) % ROTATION.length] : id;
  const img = images.get(packId);
  return img ? { id: packId, ...PACKS[packId], ...img } : null;
}
