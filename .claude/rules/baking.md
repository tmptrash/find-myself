---
paths:
  - "src/sections/**/*.js"
  - "src/components/**/*.js"
  - "src/scenes/**/*.js"
  - "src/utils/{bake-cache,asset-url,canvas-filter,fresh-build,hero-picture}.js"
  - "src/compact-assets.js"
  - "scripts/**/*.js"
  - "vite.config.js"
  - "index.html"
---
# Baking pictures: grain, the bake store, memory, compact assets

## Film grain (baked sprites)

Every canvas-baked sprite or texture in the game must carry the same film-grain look used in the forest section — never ship a flat, grain-free bake when the surrounding art is grained.

### Bake-time grain (preferred)

- Import `applyForestFilmGrainToCanvas` from `src/sections/forest/utils/forest-parallax-grain.js`.
- Run it **once per baked canvas** before `k.loadSprite()` — either call it directly after drawing, or pass it as `postBakeCanvas` so `commitHeroBakedSprite` applies it automatically.
- Use a **unique `seedOffset` per sprite** (name hash, index, world position) so grain tiles do not align across instances.
- Constants live in `FOREST_FILM_GRAIN` in the same module.

### Scene overlay grain

- For full-screen grain on top of live rendering (menu, ready, forest HUD), use `addForestFilmGrainOverlayLayer(k, zIndex)` from the same module.

### Rules

- Do not add a second, ad-hoc noise pass — reuse `applyForestFilmGrainToCanvas` or the overlay layer.
- Do not re-run grain or contrast on a canvas that is rebuilt every frame or every second (HUD counters). Grade a glyph atlas once per live `k`, then compose labels with `drawImage`.
- Procedural / Kaplay primitive draws that are not baked must still sit under the scene overlay when the scene uses one.
- Hero and decor: only **body color**, **outline color**, and forest-specific eye bake flags may differ between sections; silhouette bake (`outlineRimPx`, hip shelves, run lean) stays shared via `hero.js` — do not fork drawing logic per section.

### Bake cache between visits (OPFS)

A level's (or a scene's) bakes and the data worked out with them are kept in the browser's private file store and taken from there on the next visit (`src/utils/bake-cache.js`). Each has its own folder (scope): the cave `Layout.BAKE_SCOPE`, the ready screen `'ready'`, the menu `'menu'`. A scene's screen-sized bakes carry the screen's size in their names. The menu also takes the cave's world from the cave's folder and keeps there what it works out of it first. Measured: menu → cave 3.1 s on a first visit, about 1.0 s on the next; the menu by its link 4.9 → 2.5 s, ready 1.25 → 0.95 s.

- **The key** is `virtual:bake-key` (`scripts/bake-key.js`): a hash of every file under `src/` and every `compact` asset. Any change to them throws the kept bakes away. Nothing needs bumping by hand. The dev server must be restarted after a change to `vite.config.js`, or the module is not found.
- **A kept bake is the bake, whole.** Taken from the store, it leaves the module exactly as baking it would have: the same data, the same order (the cave keeps the platforms in the order their layers were built). Read and baked bakes may mix in one visit.
- **Pictures go as PNG** (lossless) and come back through `createImageBitmap` with no premultiplying and no colour conversion, drawn onto a canvas as the baked one was. Never keep a translucent layer that something reads back: keep what is read off it (masks as bits, lines, JSON), as the cave does for its soil layers.
- **A new bake:** take it with `BakeCache.image/bytes/json(scope, name)`, else bake it and `keepImage/keepBytes/keepJson`. For data that is read lazily, give the module a `keepBakes(scope)` and add it to `CaveBakes.keepWorld` (`cave-bakes.js`: the level and the menu both call it, before the bake inputs are released). What depends on the window's size is kept only with the size in its name (the menu's clipped roots: `bakeTag`).
- **A lazy step that depends on an earlier one** must not take it for granted when the earlier one came from the store. Example: the roots' cut-outs need the soil layers' front stones (`Scene.hideBehindFronts` builds them when missing).
- **Check a change** by a cold and a warm load with fingerprints of everything kept compared (no difference allowed), and by re-encoding every kept picture (it must give the same PNG bytes).

### Memory of a load (2D canvases)

A phone kills the tab for memory, and a load's 2D canvases are most of it: measured on an emulated iPhone, a new player's menu peaked at 577 MB of canvases (now 203), the cave at 611 (475 on a first visit, 262 on the next), the forest at 439 (343 / 183). A canvas nothing holds any more still stands in memory till the garbage collector comes, so what a bake is done with is given back by hand (`canvas.width = 0`; `BakeCache.freeCanvas`).

- **Every 2D canvas is kept in memory, never on the GPU** (`src/utils/software-canvas.js`, on every device). A canvas on the GPU has its own surface there, and each read, write or draw between it and one in memory goes through a buffer as big as the canvas, kept for as long as the page lives: the cave's GPU process held 1230 MB, now 630. Do not judge a blend or a smoothing by its price on the GPU: a big soft patch drawn out with `imageSmoothingQuality = 'low'` comes out within 1 of 255 at a third of the time.
- **A picture is decoded into a bitmap and given back by hand** (`loadPictureBitmap`, `letGoOfBitmap`, `letGoOfImage` in `forest-picture.js`): an `<img>` once drawn leaves two decoded copies in memory for good. The bitmap is made of the file's bytes (`createImageBitmap(blob)`, off the page's thread), not of the image (on it: 0.2 s of the cave's load).
- **A piece is cut straight out of its sheet's compact copy** (`cutPixels` in `cave-atlas.js`): only its rect is drawn out to the original's size, never the whole sheet. The atlas's whole pictures (soil block, burrows) are drawn back on demand (`pictureOf`), a tone laid on the small copy before that; all given back by `Atlas.release`. A forest sheet whose `prepare` only cuts copies is a `lazyPicture(url, prepare, true)`: given back as soon as it is cut.
- **A big canvas is read and written a strip at a time** (`src/utils/canvas-strips.js`: `rework`, `alphaOf`), never whole: a second copy of it, up to 63 MB, for each read. A mask over the whole of it is a path to fill or clip by (`traceBores` in `cave-burrow.js`), and what is kept of one is bits, not a byte a pixel (`cave-surface.js`).
- **What is cut out of a sheet is kept by itself**: `lazyPicture(url, prepare, true)` and `cutsOf(url, cut)` (`forest-picture.js`) keep the canvas or the list of canvases made in the bake store (`src/utils/picture-store.js`, a folder a sheet) and take it from there on the next visit. So `prepare` gives back canvases only (what goes with each is told by its place in the list) and depends on nothing but the sheet and the code. A warm load of the forest went from 2.0 to 1.3 s by it and by the kept earth (`forest-earth-band.js`), the menu's from 1.55 to 0.96 s. Not kept: the forest's far rows (their trees stand otherwise at every visit).
- **What is read off a picture is kept in the bake store** (`burrow-traces`: the painted burrows' outlines and graphs), not read off it again at every visit.
- **A baked canvas is given back once it is on the GPU**: `BakeCache.keepImage(scope, name, canvas, true)` (toBlob has its own copy by then), or `BakeCache.freeCanvas` after `loadSprite` for one taken from the store. Kaplay uploads a canvas inside `loadSprite` and keeps nothing of it (the patch clears a big texture's `src`).
- **Nothing bakes the cave's world for a small picture on every visit.** Hiding a root behind the soil's front stones (`Scene.hideBehindFronts`) or painting a rect of the terrain builds every soil layer (115 MB, seconds): a picture that needs it is kept in the bake store (the pit's roots in the cave's) or made beforehand: the forest's glimpse of the cave is a compact picture (`assets/cave0/compact/peek.webp`, `src/cave-peek-start.js`), painted by the game's own code in `npm run cave-peek` (`scripts/pack-cave-peek.js`, `cave-peek-picture.js`). Run it again after any change of the look or the shape of the cave's start: soil, moss, background, lake, lantern, layout. Painted on the player's device it was half of the forest's first load (5.4 → 2.9 s) and its canvas peak (354 → 143 MB).
- **The cave's back wall is painted by a worker** (`cave-rock-worker.js`, started by `cave-backdrop.js` for a bake and ended with it): one picture a layer, just as large as the camera's travel shows of it in this window (kept under the window's size), a sprite a layer each frame. What the worker imports (`cave-rock-paint.js`, `cave-rock-plan.js`, `cave-rock-blur.js`, `gradient-noise.js`, `seeded-random.js`) must not touch the page (`window`, `document`, `helper.js`): the colours go to it parsed. With no worker the page paints the same pixels in steps. Measured in WebKit on a phone's window: the bake 1.08 → 0.47 s and off the page's thread (its longest hold 188 → 18 ms), 14 textures of 10 MB → 3 of 4.3 MB. Check a change of it with `Worker` deleted, with one that throws and with one that never answers: the same picture each time.
- **A level gives back what it was baked from**: the forest lets go of its sheets drawn back to size (`releaseForestArt`, 80 MB) `CAVE_BAKE_INPUTS_HOLD` s after it is built (`settleForest` in `level0.js`; called off when the player leaves for the menu before that, which paints with them too). Entered again on the same engine it asks for none of them (`settledFor`): whatever bakes in it once more would find no sheet, so nothing in it may be placed anew at an entry.
- **What a level bakes round is drawn by lot once an engine** (`keptSpots`: the forest's bomb trees and stalk-eyes). Placed anew at every entry they were baked anew, and every death left some 4 MB on the GPU for good.
- **A level gives the biggest of the other one back to the GPU** as it starts (`releaseMenuAssets`): the cave the forest's backdrop (`releaseForestBackdrop`), the forest the cave's terrain (`Terrain.release`, taken from the store again). Forest → cave held 266 MB of textures on a phone, now 180.
- **The forest loads only the cave's pictures its soil is painted with** (`Atlas.loadSoil`), the rest while it is played: 6.3 → 3.5 MB of the first visit.
- **The menu bakes the cave's picture only once the cave is reached** (`isCaveShown` in `menu.js`): till then its backdrop is never drawn.
- **Check a change** with canvases counted through a load (a `document.createElement` hook summing `width × height × 4` of the live ones, sampled every 100 ms, and again after a forced GC), cold and warm, on an emulated phone.

### Assets: compact copies, unused files, cache keys

- **Unused assets**: the build copies all of `assets/` into `dist/`; `scripts/prune-dist-assets.js` (a Vite plugin, build only) then removes every copied file the bundle does not name (references, drafts, notes). A file the game loads must appear in the code by its file name.
- **New versions past every cache**: a build has a key (`virtual:build-key`, `scripts/build-key.js`: a hash of `src/`, all of `assets/`, `index.html`, the lockfile and Kaplay's patch), and every file the game loads goes with it in its query (`?v=KEY`), so a new version is a new address for all of them on every device. In code, a file is loaded through `versioned(url)` (`src/utils/asset-url.js`) — a new picture, sound or font load that skips it is taken from the old cache; the page's stylesheets and the fonts they name are keyed by the plugin. The manifest and its icons are left as they are (a home-screen app knows itself by its manifest's address). `src/utils/fresh-build.js` asks for the page again as the game starts and whenever it comes back into view, and reloads when a new build is out (a home-screen app on a phone is resumed, not started anew). The dev server has an empty key.
- **Compact pictures**: the game loads `assets/**/compact/*.webp`, not the original PNGs. `npm run compact` (`scripts/compact-assets.js`) makes them from the originals: unused parts wiped, cropped, scaled down to the largest size the game draws them at (measured on a 4K screen too), WebP; and writes `src/compact-assets.js` (each copy's original size and crop). `loadPictureImage` (`forest-picture.js`) draws a copy back on a canvas of its original's size, so cut rects stay in the original's pixels. The originals stay in `assets/` as the source and are pruned from `dist/`. After changing an original (or cutting a new part of it, or drawing it larger), re-run `npm run compact`; a new picture goes into the script's `PICTURES` with its scale, and the code names its compact copy. Read a loaded picture's size by `width`/`height` (a copy comes back as a canvas: no `naturalWidth`).
- **AVIF beside WebP**: every compact picture has an `.avif` of the same name (`scripts/avif.js`, `avif.py`: Python 3 with Pillow; written by `npm run compact` and `npm run ready-kit`), about half the weight. The code names the WebP, `pictureUrl` (`src/utils/picture-format.js`) asks for the AVIF where the browser reads one, the build keeps both. An AVIF leaves stray alpha up to 5 of 255 where there was none: a test for "nothing here" reads `alpha < 8`, never `=== 0`.
- **What the first screen waits for**: `scripts/first-pictures.js` writes the ready screen's files into `index.html` to be asked for before any code has run. The menu's and the levels' code is a chunk of its own (`src/scenes/play.js`): nothing the ready screen imports may import a level. Pictures a level works on late are asked for at its start (`downloadPicture`), its birds only once it is built. Measured on 9 Mbit/s, before → after: ready 5.7 → 2.5 s, cave 12.2 → 8.0 s, forest 16.1 → 9.7 s.
- **Compact sounds and fonts**: the same script makes `assets/sounds/compact/*.m4a` (AAC of the long recording — the birds — by macOS's `afconvert`: that part runs on a Mac only; the short ones stay MP3, an AAC of them is no smaller) and `assets/fonts/compact/*.woff2` with their stylesheet `jetbrains_mono_compact.css` (`scripts/font.js`: fontTools, `python3 -m pip install fonttools brotli`, or another Python in `PYTHON`; only the letters of the languages the game speaks, each glyph identical — a new alphabet goes into its `LETTERS`; what the font never had, Chinese, Japanese, Korean, Hindi and Arabic, the player's system draws). The code and `index.html` name the compact copies. A compact copy never takes its original's file name: the build keeps a file by its name, so a same-named copy would keep the original in `dist/` too.
- Two engines may wait for one `lazyPicture` at once (a phone goes fullscreen on the first tap while the menu loads): what its `prepare` made is shared by both, so a `load(k)` that empties its pieces after the bake must cut them itself from the picture, for each `k` (as `forest-anthill-picture.js`), else the second engine draws nothing.
