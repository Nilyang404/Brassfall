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

## THEOMACHIA zone packs and materials

Generated for the ancient-Greek re-theme with the same model, settings, prefixes and style lines as
above. Swatches were generated at 1024×1024 and saved at 512×512; pack textures are 1024×1024; all
JPEG quality 88. Seeds 715x and 725x are regenerations with a reworded subject after the first
attempt came out wrong (a map-like layout, perspective, or the wrong colour).

| File | Seed | Subject |
|---|---|---|
| `assets/materials/bronze.jpg` | 7153 | weathered ancient bronze plate covered in even small hammer dimples, warm golden-brown with soft green verdigris in a few dents and pale gold highlights, no holes. |
| `assets/materials/gold.jpg` | 7102 | polished beaten gold leaf with faint hammer marks, rich warm yellow gold with pale highlights. |
| `assets/materials/marble.jpg` | 7103 | white Parian marble with very faint grey-gold veins, very light, almost white with soft warm shadows. |
| `assets/materials/linen.jpg` | 7152 | flat coarse woven undyed linen cloth with a visible even weave and only a few faint shallow painted folds, very light warm cream. |
| `assets/materials/skin.jpg` | 7105 | smooth painted skin surface with very subtle soft shading and faint brush variation, very light neutral warm beige, no features, no pores. |
| `assets/materials/fur.jpg` | 7106 | short shaggy animal fur painted as bold brush-stroke tufts, very light neutral warm grey. |
| `assets/materials/scales.jpg` | 7107 | overlapping reptile scales painted as chunky rounded plates, very light neutral grey with slightly darker edges. |
| `assets/materials/bone.jpg` | 7108 | old ivory bone with fine cracks, pale ivory yellow. |
| `assets/materials/obsidian.jpg` | 7109 | polished black obsidian with faint violet-blue reflections, deep glossy black. |
| `assets/materials/feather.jpg` | 7110 | layered bird feathers in neat overlapping rows, very light neutral grey-white. |
| `assets/materials/wood.jpg` | 7151 | dark polished wood planks cut from an olive tree, flowing wood grain with a few small knots, warm mid chestnut brown with tan highlights, no green. |
| `assets/materials/rock.jpg` | 7112 | rough chiselled stone, neutral mid-light grey. |
| `assets/packs/kadmeia/floor.jpg` | 7251 | made of a uniform even paving of cracked warm terracotta and limestone flagstones, dusted with grey ash and a few black scorch marks, the same paving everywhere with no walls and no ruins. Ochre, terracotta red and warm cream against cool violet shadows. |
| `assets/packs/kadmeia/wall.jpg` | 7202 | made of scorched ancient Greek limestone ashlar blocks streaked with black soot. Warm cream limestone, ochre and charcoal soot with cool violet shadows. |
| `assets/packs/arcadia/floor.jpg` | 7203 | made of dry golden grass tufts and packed ochre earth with small scattered stones. Golden straw yellow, ochre and deep olive green. |
| `assets/packs/arcadia/wall.jpg` | 7204 | made of a mossy ancient Greek dry-stone field wall with ivy leaves and faded red ochre spiral paint on the stones. Warm grey stone, olive green moss and red ochre. |
| `assets/packs/lerna/floor.jpg` | 7252 | made of a uniform even paving of large flat mossy ancient Greek stone slabs half sunk in dark waterlogged mud, with thin green algae water in the joints, the same paving everywhere with no walls and no ruins. Black-brown mud, murky green and sickly yellow-green. |
| `assets/packs/lerna/wall.jpg` | 7206 | made of slimy mossy ancient Greek stone blocks dripping with green-yellow growth. Dark wet grey-green stone, moss green and sickly yellow-green. |
| `assets/packs/labyrinth/floor.jpg` | 7207 | made of Minoan stone floor tiles with a red and cream meander Greek key border pattern around each tile. Deep Minoan red, warm cream and ochre. |
| `assets/packs/labyrinth/wall.jpg` | 7208 | made of Minoan painted plaster, a deep red lower band, a cream upper band and a faded blue wave fresco stripe between them. Deep Minoan red, warm cream and faded blue. |
| `assets/packs/caucasus/floor.jpg` | 7209 | made of black frost-covered rock slabs with white snow packed in the cracks. Cold blue-grey, black and icy white. |
| `assets/packs/caucasus/wall.jpg` | 7210 | made of jagged dark grey cliff rock with pale blue ice veins. Cold dark grey, slate blue and icy white. |
| `assets/packs/acheron/floor.jpg` | 7253 | made of uniform fine black volcanic sand with soft ripples, evenly scattered tiny silver flecks and a few small flat grey wet pebbles, the same sand everywhere with no boulders. Black, lead grey and dull silver with a faint teal tint. |
| `assets/packs/acheron/wall.jpg` | 7212 | made of wet black cavern rock with pale grey mineral streaks running down it. Black, lead grey and faint teal. |
| `assets/packs/asphodel/floor.jpg` | 7213 | made of grey ashen soil carpeted with many small pale white asphodel flowers. Ash grey, bone white and soft ghostly green. |
| `assets/packs/asphodel/wall.jpg` | 7214 | made of crumbling grey ancient Greek grave-stele stone with patches of pale lichen. Ash grey, bone white and soft ghostly green. |
| `assets/packs/phlegethon/floor.jpg` | 7215 | made of cracked black basalt with glowing orange lava seams. Black, deep violet shadows and hot molten orange. |
| `assets/packs/phlegethon/wall.jpg` | 7216 | made of black obsidian and basalt with thin glowing lava veins and a repeating pattern of flat iron chains. Black, deep violet and hot molten orange. |
| `assets/packs/erebos/floor.jpg` | 7217 | made of polished black obsidian tiles with thin silver inlay lines and small teal gems at the corners. Glossy black, silver and cold teal. |
| `assets/packs/erebos/wall.jpg` | 7218 | made of black obsidian with silver-white poplar-trunk pilasters at regular intervals. Glossy black, silver white and cold teal reflections. |
| `assets/packs/tartarus/floor.jpg` | 7219 | made of corroded green bronze plates riveted over dark stone, with a dull red glow in the gaps between the plates. Verdigris green, dark bronze and deep dull red. |
| `assets/packs/tartarus/wall.jpg` | 7220 | made of colossal green-corroded bronze wall plates embossed with simple relief shapes and big rivets. Verdigris green, dark bronze and deep dull red in the seams. |
| `assets/packs/cloudgate/floor.jpg` | 7254 | made of a perfectly flat uniform paving of square white marble tiles with thin gold inlay lines and faint soft white mist in the joints, seen from directly above, no blocks, no steps. White marble, gold leaf and pale azure shadows. |
| `assets/packs/cloudgate/wall.jpg` | 7222 | made of white marble ashlar blocks with gold leaf trim bands. White marble, gold leaf and pale azure shadows. |
| `assets/packs/forge/floor.jpg` | 7223 | made of soot-black stone slabs with straight channels of glowing molten gold between them. Soot black, dark bronze and bright molten gold. |
| `assets/packs/forge/wall.jpg` | 7224 | made of dark bronze and black iron forge panels with glowing molten gold seams. Soot black, dark bronze and bright molten gold. |
| `assets/packs/trophies/floor.jpg` | 7256 | made of flat trampled short golden wheat stubble and scattered straw pressed into dark red earth, seen from directly above, the same ground everywhere. Golden wheat yellow and dark blood-red earth. |
| `assets/packs/trophies/wall.jpg` | 7226 | made of stacked battered round bronze hoplite shields overlapping in rows, a flat repeating pattern. Warm bronze, dull gold and dark red shadows. |
| `assets/packs/suncourt/floor.jpg` | 7227 | made of white marble mosaic with gold sun rays and silver-blue crescent moons. White marble, warm gold and silver-blue. |
| `assets/packs/suncourt/wall.jpg` | 7228 | made of white marble with alternating horizontal gold and silver-blue inlay bands. White marble, warm gold and silver-blue. |
| `assets/packs/throne/floor.jpg` | 7229 | made of cracked white marble inlaid with gold lightning-bolt lines, with storm-violet shadow in the cracks. White marble, gold and storm violet. |
| `assets/packs/throne/wall.jpg` | 7230 | made of storm-grey marble with gold thunderbolt reliefs. Storm grey, storm violet and gold. |
| `assets/packs/loom/floor.jpg` | 7231 | made of a woven tapestry of cream and gold threads in a geometric ancient Greek weave pattern. Cream, warm gold and soft brown. |
| `assets/packs/loom/wall.jpg` | 7232 | made of dark wood loom frame beams with rows of taut glowing gold threads stretched between them, a flat repeating pattern. Dark brown wood and luminous gold. |
| `assets/packs/etna/floor.jpg` | 7233 | made of black volcanic rock with wide glowing orange magma cracks and grey ash. Black, ash grey and blazing orange. |
| `assets/packs/etna/wall.jpg` | 7234 | made of craggy black lava rock with glowing orange fissures. Black, ash grey and blazing orange. |
| `assets/packs/nyx/floor.jpg` | 7235 | made of deep indigo-black glass with tiny scattered star specks and faint thin constellation lines. Deep indigo, black and silver white. |
| `assets/packs/nyx/wall.jpg` | 7255 | made of a single flat uniform slab of deep indigo-black glassy stone filled with tiny star specks and thin silver constellation lines, the same starry surface everywhere, no bricks, no skyline. Deep indigo, black and silver white. |
| `assets/packs/void/floor.jpg` | 7237 | made of fragments of ancient Greek black-figure pottery, terracotta orange with black silhouettes, mixed with white marble shards on a pearly iridescent base. Terracotta orange, black, white and pearl. |
| `assets/packs/void/wall.jpg` | 7238 | made of broken black and white geometric shards with pearly iridescent gaps between them. Black, white and pearl iridescence. |

`assets/packs/manifest.json` records the mean luminance (Rec. 709, 0..1) and average colour of every
pack's floor and wall, computed from the saved files.

The class and ascendancy portraits (`assets/portraits/`), the 24 THEOMACHIA skill icons
(`assets/icons/skills/`), the bestiary thumbnails (`assets/bestiary/`) and `assets/ui/title.jpg` are
crops or resizes of the concept paintings in `DesignDoc/artbook/img/`, not new generations.
