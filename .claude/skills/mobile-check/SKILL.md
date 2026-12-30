---
name: mobile-check
description: Rules and checks for phones and tablets in both orientations - world scale, camera, touch buttons, HUD, fullscreen, WebGL and Safari limits, device emulation. Use when changing a scene, layout, camera, input, HUD, menu, loader, texture size or canvas filter, when a bug is reported on iPhone, iPad or Android, and before calling any visible change done.
---
# Phones & tablets (touch devices, both orientations)

The game must work on phones and tablets in **landscape and portrait**, not only on desktop. Every change — a new scene, level, HUD element, input, bake or layout — is checked on touch devices too, before it is called done.

### Detecting the device
- Use `isTouchDevice()` from `src/utils/touch-input.js` (cached, refreshed on the media query's `change`). Never call `matchMedia` or read `navigator` per frame.
- Orientation = `k.height() > k.width()` (upright). Decide per scene start / engine boot, not per frame, unless the code is a per-frame layout already.

### World scale and layout
- `nativeWorldScale()` in `src/utils/game-engine.js` scales the world on touch devices by the screen's **short side** (`SMALL_VIEW_WORLD_H` world px across it), so the hero has one on-screen size in both orientations; upright it never shows more than the forest playfield's height (`UPRIGHT_MAX_WORLD_H`). Do not add per-scene zooms that fight it.
- A window resize, rotation or fullscreen change reboots the engine (`src/utils/window-resize.js`, loader shown at once). Layout constants are recomputed in the scene's `recomputeLayout(k)`; never cache screen sizes in module state across engines. The canvas is watched too (`isCanvasResized`): a phone turned over may keep the page's old height for a moment and change it with no word from `innerWidth` / `innerHeight`. A screen-sized bake kept per live `k` carries the size as well (`menuForestPiecesByK`): the canvas may change under the same `k`.
- Scenes that are laid out for a desktop-sized view (ready) scale their whole tree to fit a short or narrow screen (`READY_VIEW_H`, `READY_VIEW_MIN_W`); menus scale their layout by both height and width (`MENU_REF_HEIGHT`, `MENU_REF_WIDTH`) so panels and hint lines stay on screen.
- Text and hairline art baked for a scaled-down view are baked at the screen's real resolution and drawn with `filter: 'linear'` (see `newBakeCanvas` / `bakeSpriteOpts` in `ready.js`); never let nearest-neighbour minification shred text.
- Textures stay **≤ 2048 px** on a side (many mobile GPUs refuse 4096+, the texture then draws black). Split wide bakes into tiles (see `PAR_TILE_W` in forest `level0.js`).

### Camera
- Upright (portrait), and on a touch device held on its side, a level's camera leads the hero: it sits toward the trailing edge so more of the level shows ahead of him (`LEAD_SHARE`, `LEAD_SHARE_WIDE` in `src/utils/camera-lead.js`). The lead moves only while he runs (his pace read smoothed, `PACE_EASE`, so it eases out within a moment of a stop), takes a new way only after `LEAD_TURN_HOLD` of running that way, and eases over by distance run (`LEAD_CATCH`, `LEAD_RAMP`, `LEAD_SOFT`) — never snap it. At a world edge it takes what the edge already shows ahead of him (`settle()`), and a camera that eases after the hero holds him tight across while it leads (`leads()`): otherwise he turns back on the screen. Every new level's camera follows the same rules.
- Upright, the playfield stands on the screen's bottom edge (`playfieldScreenRect`); the band above it shows the level's own sky, never a void bar.

### Touch input and HUD
- Run/jump buttons: `src/utils/touch-controls.js`. They are created hidden and shown by the level once its picture is built (`setVisible(true)`), sit under the level's entry fade, and the two run arrows stand together at the left. The layout is in CSS px for the screen's short side (shrunk on narrow screens), so a device turned on its side shows the buttons at the same spots and size as upright. Their face is see-through and the icon well see-through too (`ARROW_ALPHA`).
- Fullscreen / back buttons: `src/utils/fullscreen.js` (DOM, left edge `BTN_MARGIN`). iPhone has no page fullscreen: the button explains Add to Home Screen; in standalone mode it is hidden.
- Every action reachable by keyboard must also be reachable by touch (a tap target, or a tap anywhere where that is the only action — ready, menu outside the level panel; in the menu a tap on a cell chooses its level and a second tap on it asks Restart or continue; the level the menu opened with starts on one tap, a double tap on it asks too: `MENU_DOUBLE_TAP_WAIT`).
- Keyboard-only hints get a touch wording on touch devices.

### WebGL on devices
- Release a torn-down engine's WebGL context explicitly (`WEBGL_lose_context`, see `teardownEngine`); never leave contexts for the garbage collector.
- Never auto-reload in a loop on context loss (the browser then blocks WebGL for the site); keep the capped reload in `game-engine.js`.

### Canvas filters (Safari has none)
- Safari — every browser of an iPhone or an iPad — has no `ctx.filter` on a 2D canvas: what is assigned becomes a plain field nothing reads, and the picture comes out sharp and as bright as it was (the loader's backdrop, the forest's far rows, the cave's deep steps). Never set `ctx.filter`: draw through `drawFiltered` (`src/utils/canvas-filter.js`). Where the browser has the filter it draws, the same pixels as a plain `ctx.filter`; where it has none the look is worked out on the pixels (three running averages a blur, as Chrome's own filter does on a canvas kept in memory: within 3 of 255 of it) — at bake time only, never in a frame.
- Check a change with the property taken away before the page's scripts run (`delete CanvasRenderingContext2D.prototype.filter` in `evaluateOnNewDocument`), against the same page with it.
- A loader that comes in over the scene's last frame (`showLoader({ fromBackdrop: true })`) must not find a dialog in that frame: the menu leaves for a level only once its restart dialog is all gone (`ConfirmDialog.whenGone`: board up or broken, veil lifted).

### How to check
- Emulate in Puppeteer with `isMobile: true, hasTouch: true` and real CSS sizes and DPRs — e.g. iPhone 17 Pro 402×874 @3 (and 874×402), Samsung S26 Ultra 384×832 @3.75, Lenovo Tab P11 Pro 800×1280 @2 (and 1280×800). Send touches with CDP `Input.dispatchTouchEvent`.
- Check portrait and landscape, a rotation between them, the scene entry (no half-built frames), and that nothing is cut off at the screen edges.

The scripts of the `game-test` skill do most of this: `smoke.mjs` opens every scene in portrait and landscape, `memory.mjs` measures a load on an emulated phone.
