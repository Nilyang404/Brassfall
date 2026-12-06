// World texture packs: every zone has its own painted floor and wall (assets/packs/<id>/,
// generated offline — see tools/texture-prompts.md). Packs load on demand the first time a
// zone needs them; 'procedural' draws everything in code instead.
const STORE_KEY = 'theomachia-texture-mode';
const TARGET_LUMA = [0.36, 0.42]; // [floor, wall] brightness the lighting is tuned for
const MAX_GAIN = 2.6, MIN_GAIN = 0.6; // dark paintings are lifted, washed-out ones pulled down

export const PACKS = {
  auto: { name: 'Painted', desc: 'Each zone uses its own hand-painted floor and walls.' },
  procedural: { name: 'Procedural', desc: 'Plain code-drawn plates, tinted per zone.' },
};
export const PACK_IDS = Object.keys(PACKS);

const images = new Map(); // packId → { floor, wall, gain } | null when the files are missing
const pending = new Map();

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load ${url}`));
    img.src = url;
  });
}

/** Mean perceptual brightness (0–1) of an image, sampled at 16×16. */
function luma(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, 16, 16);
  const d = ctx.getImageData(0, 0, 16, 16).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722;
  return sum / (255 * 256);
}

const gainFor = (img, target) => Math.min(MAX_GAIN, Math.max(MIN_GAIN, target / Math.max(0.05, luma(img))));

/** Load one pack's images (once). Resolves to true when the pack is usable. */
export function loadPack(id) {
  if (images.has(id)) return Promise.resolve(!!images.get(id));
  if (!pending.has(id)) {
    pending.set(id, Promise.all([loadImage(`assets/packs/${id}/floor.jpg`), loadImage(`assets/packs/${id}/wall.jpg`)])
      .then(([floor, wall]) => {
        images.set(id, { floor, wall, gain: [gainFor(floor, TARGET_LUMA[0]), gainFor(wall, TARGET_LUMA[1])] });
        return true;
      })
      .catch(() => { images.set(id, null); return false; })); // missing art is not fatal: the zone stays procedural
  }
  return pending.get(id);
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

/** The painted pack for a zone ({ pack, glow, inlay }), or null to draw it procedurally. */
export function resolvePack(mode, zone) {
  if (mode === 'procedural' || !zone) return null;
  const img = images.get(zone.pack);
  return img ? { id: zone.pack, glow: zone.glow, inlay: zone.inlay, ...img } : null;
}
