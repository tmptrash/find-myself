---
name: level-art
description: Art direction of the levels - palette, light, depth, foliage, ground, outlines, water, composition, and a visual QA checklist. Use for ANY change of how something looks - a colour, a sprite, a background, soil, plants, a creature, a prop, light, a new section - and when judging a screenshot or picking a palette.
---
# Level art direction

These rules complement the colour configuration rules of `CLAUDE.md` (section 3) and `.claude/rules/` (performance, baking, native-level). They describe **how procedural levels should look** (palette, light, composition, readability) — not engine mechanics. Apply them to every section unless a section’s own `cfg.js` documents a deliberate exception.

### Thematic colour grammar

- Every hue should support the section’s theme; avoid random accent colours that do not mean anything.
- **Warm gold / amber** — discovery, attention, something becoming visible.
- **Orange** — unusual, important, potentially interactive; use rarely, never evenly scattered.
- **Red / pink accents** — danger, life, or something breaking the normal order; never wallpaper-level distribution.
- **Cream / warm off-white** — perception, eyes, readable highlights on dark bases.
- When a level has progression (e.g. monochrome prelude → full colour), **every object class** must follow the same mode rules — background, underground, props, particles, captions, and death VFX. No stray green or full colour in a grey phase.
- Caption text above the playfield stays **crisp vector/baked text**, never pixel-crunched like world decor. Pick caption greys/yellows that **contrast the backdrop** behind them, not the global palette name alone.

### Palette balance (~70 / 20 / 10)

- ~**70%** dominant hue family (often green/teal forest, or the section’s base).
- ~**20%** warm earth / structural neutrals tied to materials (brown ground, bark, wood).
- ~**10%** gold / orange / rare accents.
- Accents stay **clustered and rare** so rarity creates focus — especially in levels about seeing or noticing.

### Reduce neutral grey

- Avoid grey-green, grey-brown, grey-violet, and grey-beige as the default look.
- **Grey is for materials**: stone, some soil, metal, UI — not for “forest green” or “tree shadow.”
- Shadows read as **cool hue** (green-blue, blue-violet) from the palette, not flat neutral grey.
- Rocks and ruins: **tinted** stone (green/brown/warm grey), not pure neutral grey fills.
- Deepest darks: **very dark hue** (green-black, blue-black), not `#000000`, unless a section explicitly needs void black.

### Light

- Light is a **colour**, not only higher brightness — warm gold/amber on cool bases reads better than beige haze.
- Use strong light **sparingly**; it should feel like revelation or a path, not uniform fog.
- Typical read: dark/cool base → midground hue → warm accent light where the player should look.

### Depth (contrast + saturation + detail)

- Do not rely on a single atmospheric fade; separate layers with **all three**:
  - **Background**: lower contrast, lower saturation, fewer details, softer (optional blur), larger pixel clusters (~8–12 px).
  - **Midground**: medium contrast/saturation/detail, mild softness (~4–8 px clusters).
  - **Gameplay plane**: sharp, highest readability (~2–4 px details).
  - **Foreground accents**: sharpest contours, slightly higher saturation, 1–2 px details where needed.
- **Blur** is for depth only — gameplay plane and hero stay sharp.
- Parallax: at least three layers (the cave has two: its nearest was dropped for the tablet's sake); far layer **silhouette-level**, never competing with the player.

### Foliage & organic decor

- **2–3 tones per mass** (light / base / shadow) read as one shape — not many close shades plus noise and transparency.
- Structure: **large form → 2–3 colour patches → a few small details**.
- Foliage built from **large irregular pixel clusters** (“clouds”), not fields of tiny semi-transparent leaves; cut micro-leaf count ~30–50% vs. noisy fills.
- Leaf shapes: **asymmetric**, egg/leaf-like or lumpy clusters — not perfect circles, squares, or symmetric blobs.
- Individual trees and hero-scale props may carry **more saturation**; distant parallax stays **restrained** (muted green/teal, not grey-green soup).

### Ground & platforms

- Walkable ground reads as a **value band** separate from walls; top edge often has a lighter rim (grass, moss, lit stone); mass below stays darker.
- Ground/platform **bottoms**: broken or wavy silhouettes, not perfect rectangles.
- **New caves, walls, faces and burrows are never ruler-straight and never bend at a right angle**: uneven, a little chaotic, as in nature — a wall face by uneven steps and small shelves, a burrow's way wandering by legs of uneven length, a floor rising into a wall as a heap of scree, never a square inner corner.
- **Nothing “alive green” below the ground line** unless the design explicitly calls for it — roots and underfill match soil/rock tones.
- Large flat ground strips should not **steal attention** from the play path (value and saturation controlled in section cfg).

### Texture & noise

- Rule: **noise only where the eye expects texture** — soil, bark, rock, selected foliage patches.
- Do not apply uniform grain, speckle, or micro-detail across the whole frame.
- Large flat areas use **grain + dither clusters**, not smooth off-palette gradients or endless micro-noise.

### Outlines

- Important gameplay and environment objects get **readable dark contours** from the palette (green-black, brown-black) — not necessarily pure black everywhere.
- Player, hazards, platforms, and signature props: **stronger** contour than background decor.
- Do not use one global thick outline on everything; match weight to gameplay importance.
- Hero outline must stay **visible in idle and run** (including eye contours when eyes are open or closed-with-rim).

### Eyes & readability

- Eye props (stalk eyes, pickups, HUD-adjacent creatures) are among the **most readable** objects: light sclera on dark body, dark pupil, no extra inner dots besides the pupil when spec says so.
- They should pop against the environment but **not look like UI widgets**.

### Props consistency

- Wood platforms: **brown** wear and detail, not green moss unless intentional.
- Mushrooms, machines, and interactables share the **same pixel language** as terrain (palette, contour, cluster size) — not pasted stock assets.
- Interactive springs / rare props may be **slightly more saturated** than ambient decor; never neon unless the beat calls for it.

### Composition

- **One vertical anchor** on key shots (tree, tower, machine).
- **Play path** reads as a distinct value/hue band.
- **Edge framing**: darker corners or overhead vines/foliage — moderate; no permanent peephole vignette on the whole level.

### Cave, water, special looks

- **Water**: dark fill, simple striped or distorted reflection — not a sharp mirror.
- **Cave/pit void**: near-black interior, no grey seam at the lip; large rocks do not float above the ground line.
- Fill geometry must not **clip** foreground rocks or props — draw order and masks respect silhouettes.
- **Moon shafts / vertical light bands**: rare, semi-transparent palette swatches; do not cover player or HUD.

### Reference games (borrow, do not clone)

- **Animal Well**: full-neon outline — specific beats only, not the whole level.
- **Hyper Light Drifter**: cool base / hot accent and occasional beams — not layout or all-saturated foliage.
- **Owlboy-level saturation**: hero, signature prop, and key goal — not the entire parallax stack.

### Visual QA checklist (any level)

- Dominant palette is **cohesive**; greys only where materials require them.
- Background **darker/cooler/simpler**; gameplay plane **clearer and sharper**.
- Foliage and rocks use **clusters** and 2–3 tones; detail size scales with depth.
- Player, goals, hazards, and platforms **instantly readable**; decor does not mimic interactables.
- If HUD and captions were removed, the scene still reads: **where to go, what is dangerous, what is special**.

## The cave's palette

The tones the cave (cave0) is graded to, each row dark to light — but for the last two rows, whose colours are hues of their own. They live in `src/sections/cave/cfg.js`; steer painted sprites toward them once, at bake time, keeping the painting's texture and light (never a flat fill).

| Material | Tones |
|---|---|
| Background | `#042631` `#062D3B` `#0A3746` `#0E4151` |
| Soil | `#1D1817` `#2A211D` `#403329` `#493B30` |
| Roots | `#503326` `#795039` `#A1714C` `#B28A62` |
| Rim and vegetation | `#444E24` `#5F6B2E` `#5A6234` `#8A8840` |
| Interactive accents | `#B52F3E` `#D93976` `#52D9D7` `#D7B65C` |

- The background is drawn by code by the rules of `cave-rock-plan.js` (shapes) and `cave-rock-paint.js` (look), put in the game by `cave-backdrop.js`: two layers (a third, nearer one and the haze drifting between them were dropped at the owner's word, for the tablet's fps) of big leaning columns, arches and hills of ledged rock in a deep dark teal (cfg `rocks`), the farther the lighter, the softer and the slower. Two or three big shapes a screen, half of it calm; no contours, no bright blue, no texture that asks to be looked at. The owner turned down silhouettes of halls with openings and trees: keep the ledged rocks. The rock is stone: ledges aslant across it, scars with sharp ridges, no scalloped or fringed outline, and nothing of it hangs in the air (`dropLoose`). Each layer is solid: none is seen through another. No evenly spaced or hourglass columns, no silhouette that reads as a face. The layers panel's Background and Soil groups (`?layers=1`) try other numbers.
- Measured on the screen, the start's big mushroom, the stones hanging in the air and the burrows lie on the soil row: leave them as painted. A low-saturation tone laid over them turns them grey (the scene darkens the ground after it).
- The soil is an even, soft, dark warm brown (`cave-soil-tile.js`; cfg `earth.soil`) with wide calm spots of its own tones laid over it (`soil.tones`), after the owner's painted reference: small stones by its layers and, spread evenly among them, faceted domes with a pebble or two by each (`stones.boulders`: warm, lit from above, dark at the foot), all of `stones_all.png`, pulled to a warm brown; nothing in it pale, thin or stony, no painted roots lying loose in it: only the creatures', plants' and trees' own, drawn by code. Stones standing on it are let down till no gap shows under them (`stone-seat.js`).
- Plants by zone: hanging vines of small oval leaves on the ceilings, moss along the soil's edges (`cave-moss.js`): a ragged line with small bare islands, thinner the deeper, none on a lake's bed, low tufts of long narrow leaves on the land, thin sedge at the lake's edge, water weeds in irregular groups on its bed, low (the owner found tall ones too long) and of differing greens only, as the owner asked — deep, olive, grass, lime, emerald (`cave-lake.js`, `cave-lake-bed.js`, `cave-sedge.js`). Muted olive, moss and yellow-green, large, middle and small in turn with bare stretches between, always duller than what the hero can use.
- Accents are only for what is dangerous, important or interactive. Fireflies, drips and aphids keep their own colours.
- Patches painted on the soil are round and soft-edged: no corners, no hard rims.
- A new palette or a big colour change is tried on one screen first, shown to the user as before / after, and only then applied to the level.
