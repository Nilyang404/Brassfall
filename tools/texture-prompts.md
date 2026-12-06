# Texture pack prompts

The painted packs in `assets/packs/` were generated locally with ComfyUI (MOSS-Image, int8 base
model + KOOK LoRA at strength 1.0, 25 steps, cfg 3, 1024×1024) through
`E:\ComfyUI\agent-docs\scripts\run_moss.py`, then saved as JPEG quality 88.

Every prompt is `<subject> <palette>. <style>`:

**Style (shared):** Hand-painted texture art in the style of Torchlight and World of Warcraft:
chunky simplified shapes, bold clean brush strokes, soft painted bevel highlights on every edge,
a few scratches and chips painted as simple strokes, rich harmonious saturated colour. Flat even
lighting, no perspective, no horizon, no objects, no characters, no text. The texture fills the
entire frame edge to edge.

**Floor subject prefix:** Seamless tileable game texture, top-down orthographic view of a
stylized hand-painted dungeon floor

**Wall subject prefix:** Seamless tileable game texture, straight-on orthographic view of a
stylized hand-painted dungeon wall surface

| Pack | File | Seed | Subject and palette |
|---|---|---|---|
| foundry | floor | 4101 | made of large riveted brass and dark iron plates with teal oxidized seams. Saturated warm brass and copper against cool deep teal shadows. |
| foundry | wall | 4102 | made of heavy dark iron panels framed by riveted brass bands, with a thin teal oxidized patina in the seams. Warm brass and copper against cool deep teal shadows. |
| ember | floor | 4201 | made of large charcoal basalt slabs split by glowing orange molten cracks, with scorched bronze corner studs. Deep violet shadows, hot orange and gold glow in the cracks. |
| ember | wall | 4202 | made of big rough dark basalt bricks with thin glowing orange molten seams and blackened bronze brackets. Deep violet shadows, hot orange accents. |
| verdigris | floor | 4301 | made of worn jade-green stone tiles with oxidized turquoise copper inlay strips and small gold studs, patches of soft moss in the seams. Jade green, turquoise and warm gold. |
| verdigris | wall | 4302 | made of turquoise oxidized copper plates over mossy green stone blocks with gold rivets. Jade green, turquoise and warm gold. |
| arcane | floor | 4401 | made of polished indigo and violet stone tiles with thin glowing cyan rune inlays and silver trim between the tiles. Deep indigo, violet, luminous cyan and cool silver. |
| arcane | wall | 4402 | made of large violet stone bricks with veins of glowing cyan crystal and silver bands. Deep indigo, violet, luminous cyan and cool silver. |

To add a pack: generate `floor.jpg` and `wall.jpg`, put them in `assets/packs/<id>/`, and add
an entry (plus the id in `ROTATION`) in `src/render/packs.js`. `gain` brightens dark paintings.

## Character material swatches

`assets/materials/*.jpg` (512×512) are painted surface swatches used on character and monster
models (`paint()` in `src/render3d/modelkit.js`), tinted per part. Same model and settings as
above; prompt is `Seamless tileable material texture of <subject> <style>`.

**Style:** Hand-painted game texture in the style of Torchlight and World of Warcraft: bold
clean brush strokes, soft painted highlights and shadows, simplified shapes, gentle colour
variation. Flat even lighting, no perspective, no objects, no characters, no text, no seams, no
borders. A flat material swatch that fills the entire frame edge to edge.

| Swatch | Seed | Subject |
|---|---|---|
| brass | 5101 | polished hammered brass sheet metal with subtle dents and a few fine scratches, warm golden brass with orange shadows and pale yellow highlights. |
| steel | 5102 | pale grey painted steel plate, smooth with a few paint chips and soft brushed streaks, very light neutral grey with cool blue-grey shadows and white highlights. |
| iron | 5103 | dark wrought iron, hammered and slightly pitted, deep charcoal blue-black with soft steel-blue highlights. |
| cloth | 5104 | heavy woven cloth with soft folds painted as broad strokes, very light neutral cream grey with gentle warm shadows. |
| leather | 5105 | worn brown leather with painted creases and stitching-free surface, warm chestnut brown with tan highlights. |

## Icons, portraits and title art

Same model and settings. Icons were generated at 1024×1024 and downscaled (skills, items and
flasks to 160px, currency to 128px); portraits at 832×1024 → 416×512; the title backdrop at
1536×864.

- **Icons** (`assets/icons/{skills,items,currency,misc}/`), seeds 6101–6118, 6201–6207,
  6301–6302, 6401–6413. Prompt: `Game icon. <subject>, <background colour> background.` plus:
  *Hand-painted game icon in the style of Torchlight and World of Warcraft ability icons: bold
  simple shapes, thick confident brush strokes, strong rim light, rich saturated colour, a single
  centred subject that fills the square frame, on a dark painted vignette background. No text,
  no letters, no numbers, no border, no frame, no UI.* Skills use teal (physical), indigo
  (lightning) or purple (fire) backgrounds; items and currency use dark slate.
- **Class portraits** (`assets/portraits/`), seeds 6501–6504: a one-sentence character
  description and palette, plus a shared bust-portrait style line.
- **Title backdrop** (`assets/ui/title.jpg`), seed 6601: a vast descending clockwork foundry
  cavern with a tiny hooded figure on a ledge.

A new skill, item slot or currency needs a matching file named after its id; the UI helpers are
in `src/ui/icons.js`.
