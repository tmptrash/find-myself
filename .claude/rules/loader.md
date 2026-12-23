---
paths:
  - "src/utils/{boot-loader,loader-worker,loader-stage,loader-root-eye,loader-ring,loader-watchdog,loader-sound,loader-gate}.js"
  - "scripts/loader-stills.js"
  - "index.html"
---
# The loader

### Loader off the page's thread

The loader's stalk-eye is drawn on a canvas by a worker (`src/utils/loader-worker.js`, started by `boot-loader.js`): a level bakes in long tasks with no frame of the page's own for seconds, and the eye goes on swaying, looking about and growing through them. Its stage (`loader-stage.js`: the eye, how far its stalk has grown) is the same code on both sides — till the worker's first frame is drawn, in a browser with no `transferControlToOffscreen` or no frames in a worker, and after a worker that failed, the page draws the eye itself with it.

- **Nothing the worker imports may touch the page** (`window`, `document`) as it loads: `helper.js` adds key listeners at its top, so the eye takes what it needs from modules that touch nothing of it (`cfg.js`, `seeded-random.js`). A new import into `loader-stage.js` or `loader-root-eye.js` is checked the same way.
- **Safari's engine keeps every frame the worker draws till the page has a frame of its own** (all browsers of an iPhone run on it): through the cave's bakes they piled up to 4.4 GB and the phone killed the tab. So there the page answers every frame (`frame`, `seen`) and the worker draws no more than `AHEAD_BYTES` of pictures past its last answer, half as often while the page is busy; the canvas is at most `EYE_DENSITY_MOST` px a CSS px. Any new canvas drawn from a worker needs the same bound. Chrome never shows this: measure in WebKit (Playwright's build, `footprint -p` of its WebContent and GPU processes).
- **A level is not built in one task.** Its long bakes run ahead of the build a step at a time (`prepare` in `cave-level.js`: `Terrain.prewarm`; the back wall's arithmetic in a worker of its own meanwhile, `Backdrop.prewarm`), pausing by `page-yield.js` (a frame alone is no pause in Safari's engine: its queue gets no turn). A canvas read back, or drawn from onto one that is, is made with `willReadFrequently`; a piece laid down strip by strip is scaled once first, not out of its sheet every strip — each of these cost seconds there.
- **The small eye is cut out of the big one's own picture** (`loader-root-eye.js`): the level's `loader_kit.png` (`assets/forest`, `assets/cave0`; 4 px a unit, both laid out alike: the root's strip, the whole eye small, its white with the lids, what grows on the root) holds the pieces, so the two are one painting — nothing of it but the pupil is drawn by code. A big eye repainted (`eye_line.png`) needs its kit cut anew, then `npm run compact -- forest/eye_line.png forest/loader_kit.png` (or `cave0/…`): it makes the stills of both eyes too, which stand in `index.html` for the first paint and till the pictures are in (`updateStills`). A change of the loader's DOM raises `LOADER_EYE_REVISION`.
- **The loader's canvases are not the game's.** Code that means the game's canvas asks for `BootLoader.GAME_CANVASES`, never for every `canvas` of the page.
- **The loader is heard only while its root grows** (`loader-sound.js`): whoever draws a frame — the worker or the page — tells how fast it grew (`Stage.heardGrowth`), straight to the audio thread (`loader-gate.js`), so the sound follows it while the page is busy; no word for `HOLD_SEC` is silence. Without an audio worklet (a page not on https or localhost) the page shuts a gain itself.
- **Check a change** by blocking the page's thread under a shown loader for a few seconds with the screen recorded (CDP screencast): the stalk must grow through the block. Also check it with `transferControlToOffscreen` deleted and with a `Worker` that fires `onerror`.
