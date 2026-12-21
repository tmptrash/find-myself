---
paths:
  - "src/utils/{boot-loader,loader-worker,loader-stage,loader-ink,loader-watchdog}.js"
  - "src/sections/**/*-loader-eye.js"
  - "src/sections/**/{forest-eye-light,cave-leaf-look}.js"
  - "scripts/loader-stills.js"
  - "index.html"
---
# The loader

### Loader off the page's thread

The loader's stalk-eye is drawn on a canvas by a worker (`src/utils/loader-worker.js`, started by `boot-loader.js`): a level bakes in long tasks with no frame of the page's own for seconds, and the eye goes on swaying, looking about and growing through them. Its stage (`loader-stage.js`: the eye, how far its stalk has grown) is the same code on both sides — till the worker's first frame is drawn, in a browser with no `transferControlToOffscreen` or no frames in a worker, and after a worker that failed, the page draws the eye itself with it.

- **Nothing the worker imports may touch the page** (`window`, `document`) as it loads: `helper.js` adds key listeners at its top, so the eyes take their shared data from modules with no imports (`forest-eye-light.js`, `cave-leaf-look.js`). A new import into `loader-stage.js`, the two loader eyes or `loader-ink.js` is checked the same way.
- **Safari's engine keeps every frame the worker draws till the page has a frame of its own** (all browsers of an iPhone run on it): through the cave's bakes they piled up to 4.4 GB and the phone killed the tab. So there the page answers every frame (`frame`, `seen`) and the worker draws no more than `AHEAD_BYTES` of pictures past its last answer, half as often while the page is busy; the canvas is at most `EYE_DENSITY_MOST` px a CSS px. Any new canvas drawn from a worker needs the same bound. Chrome never shows this: measure in WebKit (Playwright's build, `footprint -p` of its WebContent and GPU processes).
- **A level is not built in one task.** Its long bakes run ahead of the build a step at a time (`prepare` in `cave-level.js`: `Terrain.prewarm`; the back wall's arithmetic in a worker of its own meanwhile, `Backdrop.prewarm`), pausing by `page-yield.js` (a frame alone is no pause in Safari's engine: its queue gets no turn). A canvas read back, or drawn from onto one that is, is made with `willReadFrequently`; a piece laid down strip by strip is scaled once first, not out of its sheet every strip — each of these cost seconds there.
- **The loader's canvases are not the game's.** Code that means the game's canvas asks for `BootLoader.GAME_CANVASES`, never for every `canvas` of the page.
- **Check a change** by blocking the page's thread under a shown loader for a few seconds with the screen recorded (CDP screencast): the stalk must grow through the block. Also check it with `transferControlToOffscreen` deleted and with a `Worker` that fires `onerror`.
