---
name: new-level
description: Step-by-step checklist for adding a new section or level to the game - files, scene registration, engine mode, loader, layout, camera, touch, bake store, menu and transitions. Use when creating a new level, a new section, a new scene, or when a new scene does not open, shows an empty screen or is left out of the menu.
---
# Adding a section or a level

Copy the way the cave does it (`src/sections/cave/`): it is the newest. Read `.claude/rules/native-level.md`, `performance.md` and `baking.md` first: they do not load by themselves before a file they cover is opened.

## 1. Files

- [ ] `src/sections/{section}/cfg.js`: the section's data and colours only
- [ ] `src/sections/{section}/scenes/level0.js`: serving code only, `sceneXLevel0(k)` with the scene named `lesson-{section}.0`
- [ ] `src/sections/{section}/components/` and `utils/`: everything else, one `create()` a module

## 2. Registration

- [ ] The scene's import and its entry in the scene list of `src/utils/game-engine.js`
- [ ] Its prefix in `NATIVE_RESOLUTION_SCENE_PREFIXES` (`src/utils/engine-switch.js`)
- [ ] The way into it and on from it in `LEVEL_TRANSITIONS` (`src/utils/transition.js`)
- [ ] A promise that its picture is built, listed in `levelReady()` (`src/utils/lesson-assets.js`): never an empty screen after the loader
- [ ] Its cell in the menu (`src/scenes/menu.js`), closed (the hero wondering at a "?") till the level is reached

## 3. The scene

- [ ] `recomputeLayout(k)` is the first line of the scene; every constant taken from the screen's size is a `let`
- [ ] The camera never scales; upright and on a touch device it leads the hero (`src/utils/camera-lead.js`)
- [ ] Looping sounds are stopped by a registered teardown (`registerNativeTeardown`), not only by `onSceneLeave`
- [ ] No listener on `window` or `document` outlives the scene

## 4. Pictures

- [ ] Originals in `assets/{section}/`, an entry each in `PICTURES` of `scripts/compact-assets.js`, then `npm run compact`; the code names the compact copies, through `versioned(url)`
- [ ] Baked once a live `k`, grained once with a `seedOffset` of its own, textures at most 2048 px a side
- [ ] Slow bakes kept between visits (`BakeCache`, a scope of its own), canvases given back
- [ ] The look by the `level-art` skill: a palette of its own, tried on one screen and approved by the user before the whole level is painted

## 5. Play

- [ ] Saved values under `{section}.` keys, never written in a frame
- [ ] Touch buttons shown once the picture is built; every key has a touch equal

## 6. Before it is done

- [ ] The scene added to `SCENES` of the `game-test` skill's `smoke.mjs`, and that script passes
- [ ] `memory.mjs lesson-{section}.0`: no worse than the cave
- [ ] The `mobile-check` skill's list gone through
- [ ] The section added to the file structure in `CLAUDE.md`
