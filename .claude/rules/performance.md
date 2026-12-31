---
paths:
  - "src/**/components/**/*.js"
  - "src/**/utils/**/*.js"
  - "src/**/scenes/**/*.js"
  - "scripts/apply-kaplay-performance-patch.js"
---
# Kaplay performance

Follow the [Kaplay performance guide](https://github.com/kaplayjs/kaplay/wiki/Performance-guide) in every change. From slowest to fastest when drawing many sprites:

1. **Game objects** (`k.add([k.sprite(...), k.pos(...)])`) — use only when an entity needs components, collision, tags, or per-instance behavior (hero, platforms, UI widgets).
2. **`k.drawSprite()` / `k.drawUVQuad()` inside `onDraw` or a single draw callback** — preferred for particles, grass tufts, atmospheric midges, one-off VFX, and any effect that only needs position/opacity/scale each frame.
3. **Meshes** (static batched geometry) — prefer for large static tilemaps or decor when available.
4. **Shader-based rendering** — last resort for massive identical samples.

### Prefer drawSprite over game objects

```javascript
// Bad: one Kaplay object per particle — heavy update/collision overhead
for (const particle of particles) {
  k.add([
    k.sprite('particle'),
    k.pos(particle.pos)
  ])
}

// Good: batch in one draw pass — no object bookkeeping
for (const particle of particles) {
  k.drawSprite({
    sprite: 'particle',
    pos: particle.pos
  })
}
```

### Batching rules

- Mixing **sprites and primitives** (rect, circle, polygon) in alternating order breaks batching — Kaplay flushes to the GPU on texture/blend/shader changes.
- **`fixed: true` is a batch break** too (different camera uniform). Draw world-space passes together, then screen-space HUD passes. Do not alternate them.
- **Group draw calls**: all `drawSprite` passes together, then polygons, then other primitives.
- Static canvas-baked sprites (backgrounds, HUD glyphs, hero frames) should be **generated once per live `k` instance** and reused — never rebake every frame, and never re-grade a canvas once a second because a label string changed.

### Fill, pixel reads, and per-frame queries

- **Do not call `getImageData` on a canvas the GPU has drawn, every frame or every second.** The read waits until the GPU queue drains (measured ~25 ms once a second on the old FPS counter). Film grain and contrast run once per live `k`, on a static bake or a glyph atlas. Compose a changing label from that atlas with `drawImage`. If a pixel read cannot be avoided, create the 2D context with `{ willReadFrequently: true }` before any drawing.
- **Do not cover the screen with texels that are transparent or already hidden.** A world-sized sprite still fills every pixel of its quad, including empty rows. Clip the quad to the visible band, or skip the live draw once an opaque baked layer already contains those pixels. An offscreen backdrop blit stops at the first nearer layer that is opaque across the view.
- **Kaplay `text` components format their string every frame, including hidden ones.** Counters and other changing labels are baked sprites or a glyph atlas, not a live `k.text()` left in the scene.
- **`matchMedia` and `isTouchDevice()` stay cached** (`touch-input.js`, refreshed on the query's `change` event). Do not call them from `onUpdate`.

### When game objects are still correct

- Hero, enemies, moving platforms, anything with `k.body()`, `k.area()`, tags, or `onCollide`.
- Persistent UI anchored with `k.fixed()` when it needs Kaplay lifecycle (destroy/hide) rather than a single draw callback.

### Frame time

A 120 Hz display has an 8.3 ms budget. Settled Forest frames spend about 1–2 ms in JS and still missed the budget, because the main thread was waiting on the GPU. When a level drops below the refresh rate, measure `requestAnimationFrame` deltas (p50 / p95), not an FPS average. If skipping draws restores full refresh rate and adding a few milliseconds of JS does not, the cliff is a GPU sync — do not chase draw-call micro-optimisations until that sync is gone.

An FPS average (the mean of `1 / dt` over a second) reads one missed refresh in ten as 114. The `FPS:` label over the cave's layers panel (`src/utils/fps-readout.js`, a DOM element, no GPU cost; shown only with that panel open) is that kind of count: a first look, not a measurement. A headless browser cannot show a 120 Hz miss (it is capped at 60, or runs uncapped): the place to look is the player's own browser, with `?perf=1` (`src/utils/perf-readout.js`). It shows frames a second and how many missed a refresh, the page's own time per frame (`js`), how late its frame callbacks began (`late`), the heap's growth and collections, and the window / canvas / GPU. Few `js` and `late` ms with frames still missed means the wait is on the GPU's or the browser's side, not in the game's code.

Kaplay's `flush()` is patched in `scripts/apply-kaplay-performance-patch.js` (postinstall). The upload uses `bufferData` (the previous buffer is orphaned) instead of `bufferSubData` at offset 0, and `getUniformLocation` is cached. `bufferSubData` into a buffer that earlier draws of the same frame still reference stalls the macOS WebGL→Metal path by about 0.17 ms **per batch**, no matter how few vertices that batch holds. Do not revert this patch. On Forest it was the difference between ~104 FPS and a steady 120 at 1600×1000 and at 2400×1350.

The patch also empties `game.sceneEvents` when a scene is left: Kaplay cancelled a scene's own handlers (`k.onUpdate`, `k.onKeyPress`, `k.onSceneLeave` … made at scene level) but kept them in that list for good, and through their closures every scene ever entered stayed in memory (about 5 MB a visit: a level's sound buffers, masks, typed arrays). For the same reason a listener on `window` or `document` that holds `k` or a level's `inst` is removed when its engine or scene goes (see `dropAudioUnlock` in `game-engine.js`).

The same patch gives every whole image bigger than 1/16 of a 2048² texture page its own exact-size texture (Kaplay's packer otherwise leaves most of a page empty around big bakes: on a phone cave0 took 152 MB of GPU memory, now 89 MB; forest 256 → 171 MB). Many thin frames of one animation go on a sheet (`sliceY`, `singular: true`), as the cave lake's wave frames do, not one sprite per frame.

Kaplay keeps one packer per texture filter, each with its own 2048² pages (16 MB a page). The patch makes a packer's first page only when a picture is packed onto it, so a level whose smooth (`filter: 'linear'`) sprites are all `singular: true` carries no page for them. Give a level's small smooth sprites and its narrow leftover tiles `singular: true`: packed, five small cave sprites kept a whole page alive, and the terrain's bottom row another. A picture that is mostly empty (the stalk-eyes' roots across the whole cave) is baked as an atlas of its inked cells, not as one world-sized texture.

`drawPolygon` with a texture and a colour or an opacity at every vertex goes the same quick way as one without them (patch marker `cs:t.colors`): before, it filled four throwaway arrays a call, 17 MB of garbage a second for Valera's tail alone. A mesh put together anew each frame keeps its points (`src/utils/mesh-sink.js`) and holds only what shows. In the cave the hero is drawn once more through a mask for the stones and greens before him only where one of them reaches into his room (`heroRoom` in `cave-level.js`).

A picture that is mostly empty goes through `src/utils/ink-atlas.js`: only its 32 px cells with ink are kept on the GPU, laid out so that the picture comes out the same to the pixel (whole and by cells compared: 0 different at a scale of 1 and 0.5). `create` for one picture, `createSheet` for many on one canvas, `rework` for one bitten later. The cave's lake beds, channels, den hole, pit and dry flowers' roots and ready's front stones: 42 → 16 MB.

The patch also draws the frame straight to the screen whenever nothing needs it in a texture, whatever the pixel density; makes the engine's frame buffer only when something asks for it; and packs small pictures on pages of 2048 × 1024, going back to a page begun before when the last one has no room (with middling pictures on textures of their own the forest needs one page, not two or three of 16 MB). The stencil buffers must stay: `drawMasked` / `drawSubtracted` need them. To compare an engine patch with the last commit, the working tree needs a `node_modules/kaplay` of its own (a real copy, patched there): the worktree's is otherwise the main folder's, and both servers run the same engine.

Turned down with numbers: hunting small garbage in the hero's skin, fish and flowers (collections take 0.1 % of the play time); faster pixel loops in the cave's soil bake (the time there is the browser's painting, put off till the first read).
- **Birds out of focus are drawn into their layer only as they stir** (`forest-bird-blur.js`, STIRS): each has a square of its own, cleared with a scissor and drawn anew once its pose is off by what can be seen; with nobody stirring the layer is not touched. All of them anew every frame took a quarter of the forest's frame.
- **The cave's back wall is drawn only where it shows** (`cave-cover.js`): its layers, then three with a cloud of haze on each, filled the window six times a frame, more than half of it behind solid soil or nearer rock. Which cells of the terrain's tiles and of each layer are solid is read as they are baked (`cave-solid.js`) and kept in the bake store; a frame draws the rest as a few dozen rects a layer. The window is filled 3.7 times a frame at the level's start (7.7 before), at most 1 of 255 off. A headless page on a computer hardly shows such a gain: count the screens painted (`frame.mjs`). The nearest layer and all of the haze are gone since: the owner's tablet drew up to 7-9 fps more with such a thing switched off, so what it waits for in the cave is its graphics chip. Something wide and see-through over the whole window costs as much as a layer, however faint it is.
- **Clear pixels cost as much as painted ones**: the soil's tiles and the near rock layer were laid over the cave's open hall too, where nothing of them is (at the lake 2.14 screens a frame of soil and rock). Cells with nothing in them (`Solid.isBareCell`) are read along with the solid ones and left out: 1.28 screens, not a pixel otherwise. Tried and taken back: the standing hero's legs in GPU buffers of their own (an engine patch) — the engine binds the vertex pointers only when the format changes, so another buffer needs them set by hand and put back, for a tenth of what a frame sends.
- **Timing the GPU on the computer** (`EXT_disjoint_timer_query`): it changes its clock as it goes, so two readings one after the other differ twofold by nothing. Take the variants turn about, frame by frame, a few hundred of each, and compare the lower quartile. Before believing "no pixel differs", see that a change made on purpose does show, and look at the picture.
- **Never switch to a layer in the middle of a frame** for something that can be drawn before it: a tablet's GPU writes the whole screen out and reads it back each time. The winking things' pictures are taken first (`takePictures` in `halo.js`, `FadeLayer.keep` with a slot each).
- **What depends on a mesh's shape alone is worked out once**: the curves along a limb (`joined-limb.js`: a third off), a round part's rings and uvs (`cave-round-turn.js`: 11.4 → 4.8 µs a part).
- **Sounds: distance first.** Whether soil muffles a sound is asked only of one near enough to be heard (`CaveSound.nearOf`).
- **GL state is set only as it changes** (patch markers `function _t(t,k)`, `this._sent={}`): programs, textures, buffers and uniforms were set and unset round every batch, 14 calls each, now 3 or 4. So nothing may bind a program, a 2D texture or a buffer past the engine's own push / pop: the engine would not know of it.
- **What has not moved is not worked out again**: `drawPolygon({ kept })` (the patch) keeps a mesh's vertices as they went to the GPU, while the caller leaves `kept.isNew` false and the transform, colour and opacity are the same. The standing hero's legs (20 000 indices, twice a frame) and the small animals' standing legs (`JoinedLimb.createKept`) go so. On ground that rocks (the lily pads) the hero's mesh is shaded for where the legs lie against his body, moved along with it, and shaded anew only once a joint is 0.1 px off (`LEG_UNSEEN`): the shading of his legs there came down by almost half. `pushTranslate` takes a vector: given two numbers it draws nothing and tells of no error, so look at a screenshot. A field of algae is one mesh of the blades' own points, put together only as other blades come into sight, not copied into a batch each frame.
- **The same in the forest (a tablet at the edge of 60)**: a bird sharp on its tree has a mesh of its own, laid anew only once its pose is off by what can be seen (`forest-bird-still.js`), else moved with its feet; one blurred in the backdrop is looked at every other frame while it sits, and its steps are as coarse as its blur hides. Valera's wound tail is laid anew once its tip is 0.2 px off. The hero's standing legs, while they move (a turn, a scratch), are shaded in the running pair's bigger cells, and in their own once at rest (`shadeAnew`).
- **Nothing is made at its first use in a frame**: a sound worked out by code (`rope-sound.js`, `stab-sound.js`, `berry-sound.js`) at its first play held one frame up by 6 ms on a computer, 50 on a tablet; the hero's panic bodies the same. They are made as the level loads (`Sound.prepareForest`, `Hero.create`). A big picture that comes in while he plays goes to the GPU in strips, one a frame (`cave-peek.js`).
- **Two still bodies are never tried for a collision** (the patch): a level's platforms and pads lie over each other for good. So no `onCollide` between two static ones.
- **The scene's objects are not sorted again** while they are the same at the same depths (patch marker `_inOrder`): an object whose `z` changes every frame brings the sorting back for all of them. A list of objects by tag wanted every frame is taken once with `{ liveUpdate: true }`.
- **What lives over FAR_PAD px off the view runs every third frame** (`stepOf` in `cave-level.js`; the burrows' world past ECO_PAD, the climber past HAGGY_PAD), by the time gone since: an animal's `onUpdate` takes its `dt` as a parameter, never `k.dt()`. At the lake it took the level's `onUpdate` from 0.98 to 0.75 ms.
- **The lake on a tablet (Mali-G76) waits for the page, not for the graphics chip**: `js` 17.7 ms a frame there against 2.4 on the computer. The same picture drawn over and over in a tight loop takes 0.48 ms, once a frame 1.2 (the processor cools down between frames): so finer meshes and typed indices show next to nothing there, fewer things worked out do. The algae's slow sway takes a step every LAKE_ALGAE_SWAY_STEP s, their roots are a kept mesh; small rings have fewer sides (`ring-draw.js`).
- To compare two versions' frame time, open both in tabs of one browser and measure by turns, a couple of seconds each: apart, the computer's own pace differs by more than the gain.
- **The cave by places** (№350, a tour of 35 spots): the lake is not its slowest place, the long passage under the hall and the hall are (a dozen animals in view, each with many-jointed legs). No single function is over 5 % there. What was won: a leg whose joints did not move (`STILL`, `joined-limb.js`) keeps its mesh, held by its world points (`hold` in the engine's patch); the hero's legs are shaded fine only where a world px is 1.25 of the screen's or more (`FINE_FROM`), he is drawn up to four times a frame; pools, drips and the den lake's bed are not drawn above or below the view; draw-only objects are not entered in the engine's update.
- **A still body is left alone** (patch marker `a=this.pos.clone(),this.pos=this.pos`): the engine eased every body between two steps, the static ones too, by writing its own place to it, so each platform's matrix, area and box were worked out anew at every step (the forest's 25: 74 → 41 µs a frame). One moved by hand (`pos.x = …`) is still seen in the same frame. An object whose `_transformVersion` grows while it stands is such a waste.
- **The forest by places** (№351, a tour of 26 spots): half as heavy as the cave, the lake and the big tree at its left end the most; its biggest single thing was the birds blurred in the backdrop (13 %). One blurred by `COARSE_FROM` or more is laid by a thinned grid (`forest-bird-body.js`: 31 → 14 µs), the centipede asleep in its den far off the view runs every third frame (`DEN_FAR`). Tried and taken back: the ants as one mesh (90 of them on 14 depths, 2 or 3 a mesh: nothing won). 
- **Two versions are compared in pairs**: both pages open at once, one held while the other is measured, turn about at every spot. Two runs one after the other differ by 10 – 20 % of themselves (the computer's own speed), more than most gains. And no test may be cut off by a bare alarm: its Chrome lives on and takes a core each (ask it to end with TERM).
- **A big picture with holes is kept and drawn as strips** (`src/utils/strip-page.js`: its inked strips side by side on pages, each page one mesh, laid anew only as the view moves): the cave's soil (`cave-soil-strip.js`: 66 → 53 MB, two dozen textures → 7), the forest's rows of trees and the menu's layers (`forest-row-strip.js`: 1.60 → 1.23 screens a frame; all three rows take 0.07 ms). Not a pixel otherwise. The plain sky is painted only where the solid far row leaves it in sight (`drawSkyUnderlay`: a whole screen a frame less): the forest went from 3.8 to 2.4 screens.
- **Pages of small pictures are 2048 × 512** (4 MB, the patch's `PAGE_LOW_NEW`; half as tall as they were): 2.5 – 7.6 MB less a scene, one to three draw calls more. Pictures of one sheet go through `layClose` (`src/utils/lay-close.js`: the tallest first, each where it lies the highest), as `createCanvasAtlasBuilder` does; laid in rows the forest's atlases were half empty. The stalk-eyes' sheet (`forest-stalk-bark.js`) is painted by its cells' whole boxes and kept by their ink: 2.9 → 1.7 MB.
- **Layers that never move against each other lose what nearer ones hide** (the menu's: `under` of `RowStrip.create`, the nearest taken first). Only 7 % of their fill: they are more see-through than they look. The levels' rows move, so none of it there.
- **A sheet's cells are cropped to their ink, the thing's own box is not**: the cave's front plants (`ink` in `cave-front.js`, `pic.ink` in `bent-plant.js`: 11.4 → 4.7 MB) sway by the same root and reach as before. Left, for little: the moss over the hero in cells of 15 px (4 → 2 MB, four times the look-ups), the stalk-eyes' roots in cells of 16 (10 → 7, twice the pieces), the trumpet's body (2.8 → 1).
