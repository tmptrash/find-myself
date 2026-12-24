---
paths:
  - "src/**/scenes/**/*.js"
  - "src/utils/{game-engine,engine-switch,engine-teardown,window-resize,lesson-assets,transition,camera-lead}.js"
  - "src/sections/**/*-{camera,view,level}.js"
---
# Pixel-perfect native-resolution levels

### Why this exists
The old levels ran on a **fixed 1920x1080 virtual canvas** that Kaplay
letterboxes (stretches via CSS) to fit the real window. That stretch is smooth/
anti-aliased, so on any window size where the stretch factor isn't a clean
integer (almost every real monitor), hairline art — most noticeably the hero's
1px black outline — blends into its background and flickers depending on which
side of a source pixel the scaled edge lands on.

`ready`, `menu`, Forest (`src/sections/forest/scenes/level0.js`) and Cave
(`src/sections/cave/scenes/level0.js`) instead share one Kaplay instance in
**native resolution**: the canvas (and every
`k.width()`/`k.height()` read afterwards) matches the real window size 1:1,
with no internal offscreen buffer and no stretch. This is the pattern to reuse
for every future level. Only `forest-complete` still uses the fixed canvas.

### How it works
- `src/utils/game-engine.js` exports `RESOLUTION_MODE = { FIXED, NATIVE }` and
  `bootEngine(resolutionMode)`, which boots a whole fresh Kaplay instance
  (canvas, fonts, scenes, sounds) in one of the two modes. `buildKaplayOpts()`
  is where the two modes actually differ:
  - `FIXED`: passes `width`/`height` = `CFG.visual.screen` and `letterbox: true`.
  - `NATIVE`: omits `width`/`height` entirely and sets `letterbox: false`
    (`letterbox` is only valid together with an explicit width/height — Kaplay
    throws otherwise).
- `src/utils/engine-switch.js` tracks which engine is currently live and which
  scenes need which mode (`resolutionModeForScene()`, matched by scene-name
  prefix). `ensureEngineForScene(sceneName)` tears down the current engine and
  boots a fresh one of the right mode whenever the target scene needs a
  different mode than what's currently running — call this before `k.go()`
  whenever navigation could cross between a FIXED scene and a NATIVE one.
- Only one Kaplay instance is ever alive; swapping resolution modes means a
  **full teardown + reboot** (`teardownEngine()` + `bootEngine()`), not a
  resize of the existing instance — Kaplay's coordinate space is baked in at
  `kaplay()` call time.

### Fullscreen, no frames, 1 world px = 1 screen px
- A native-resolution level fills the **whole window** — no rounded play area,
  no decorative frame, no letterbox padding around the playfield.
- The **playfield has a fixed world size** (Forest: `GAME_W` × `GAME_H`, i.e. the
  world minus its wall margins). All gameplay logic works in that fixed world
  space and never depends on the window size.
- The camera never scales (`camScale` stays 1): one world pixel is always one
  buffer pixel, and one screen pixel in a window no bigger than the forest's
  playfield. A bigger window (a big monitor) shows the world larger, so that
  the playfield fills it (`nativeWorldScale()`, `FILL_WORLD` in
  `game-engine.js`): the buffer stays one px a world px, the browser stretches
  it smoothly, for every native scene alike. Layout is resolved **per axis** (`forest-camera.js`):
  - Window smaller than the playfield on an axis → the player sees only part of
    it; the camera follows the hero on that axis, clamped to the playfield edges.
  - Window larger than the playfield on an axis → the playfield is centred on
    that axis, the camera is fixed there and the leftover band is plain void
    colour (`PLAYFIELD_SCREEN` in `level0.js`).
- Only when the window is larger than the **whole** playfield on both axes is
  the game drawn as a centred window with rounded corners (`PLAYFIELD_ROUNDED`).
- Screen-space UI anchors to `PLAYFIELD_SCREEN`, so it stays
  inside the visible playfield in every case.

### Rules for writing a native-resolution level
- Register the scene's name prefix in `resolutionModeForScene()`
  (`engine-switch.js`) so the engine swap happens automatically on entry
  (Forest: `lesson-forest`, Cave: `lesson-cave`).
- Never hardcode `CFG.visual.screen.width/height` for layout in a
  native-resolution scene — the real window size is unknown until the scene
  actually starts. Instead:
  - Declare every screen-size-derived layout constant with `let`, not `const`
    (e.g. `let SCREEN_W = CFG.visual.screen.width` as a placeholder default).
  - Add one `recomputeLayout(k)` function that reassigns all of them from
    `k.width()`/`k.height()`, and call it as the **first line** inside the
    scene's `k.scene(name, () => { ... })` callback, before anything else
    reads those constants. See `recomputeForestScreenLayout()` in `level0.js`.
- A level that builds its picture after its scene starts (pictures still
  loading, bakes run asynchronously) exposes a promise that it is ready
  (Cave: `whenBuilt()`, Forest: `waitForForestLevel0Bootstrap()`) and is
  listed in `levelReady()` (`lesson-assets.js`): `enterPreparedScene` keeps
  the loader up until the scene has really started (Kaplay switches scenes
  at the frame's end), that promise has resolved and the first frames are
  drawn. Never an empty screen after the loader. Such a build runs inside
  an engine frame (Cave: `inFrame` in `cave-level.js`), so an error in it
  (or a picture that failed to load) shows Kaplay's error screen with the
  message — never swallow it into a silent dark screen.
- Stop any level-specific looping audio (ambient music, rain, etc.) via a
  registered teardown callback (see `registerForestNativeTeardown()`), not only
  via `k.onSceneLeave()` — leaving the native engine for a resolution swap
  destroys the Kaplay instance directly and `onSceneLeave` never fires.
- Re-bake any module-level "generate once" sprite (canvas-baked backgrounds,
  hero sprites, static decor) keyed by the specific live `k` instance (e.g. a
  `WeakMap<k, ...>` or `let bakedFor = null; if (bakedFor === k) return`), never
  by a plain boolean flag — a boolean survives across the teardown/reboot and
  would wrongly skip baking on the fresh engine's empty sprite registry,
  crashing with "Sprite not found" the next time that scene runs.
