---
name: game-test
description: Runs, checks and measures the game in a headless browser - smoke test of every scene, screenshots of any place, the hero's jumps, load time, canvas memory, CPU profile, and a pixel-and-data comparison with the last commit. Use to verify ANY change of the game before calling it done, to reproduce a bug, to take before / after screenshots, or when asked about speed, memory, FPS or a crash.
---
# Testing the game headless

The project has no test suite: a change is checked in the game itself, with the scripts beside this file (`${CLAUDE_SKILL_DIR}/scripts`). They need nothing but the project's own packages.

## Start

1. Start the servers in the background and note the pids they print:
   - `node .claude/skills/game-test/scripts/serve.mjs` — the working tree, on port 3015
   - `node .claude/skills/game-test/scripts/serve.mjs HEAD` — the last commit (or any other), on port 3016, for a before / after
2. Run what the change calls for (below).
3. Stop only those two pids. **Never stop, restart or reuse the user's own dev server (port 3001).**

Pictures go to `rootward-test` in the temp folder (`OUT` changes it): open them with Read and look at them. `PORT`, `BASE_PORT`, `WAIT` (ms) change the defaults.

## Scripts

| Script | What it tells |
|---|---|
| `smoke.mjs` | every scene on a desktop, the levels and the menu on a phone both ways up: errors, load time, screenshots |
| `look.mjs name,x,y …` | the cave round given world points, by a free camera; `BOTH=1`: the last commit's beside it |
| `jump.mjs x y [ArrowLeft]` | the hero put at a point, a key held, a jump: where he stops, how high, how far he is shoved |
| `fingerprint.mjs` | every picture sent to the GPU and every kept bake against the last commit's, by hashes |
| `load-time.mjs [scene]` | a scene's (the cave's) cold and warm load against the last commit's, turn about |
| `memory.mjs [scene]` | the canvases' peak through a load on an emulated phone, what is left after a GC |
| `profile.mjs cold\|warm\|play [scene]` | the functions the time goes to |

The `optimize` skill has more: what a frame draws for nothing, leaks over many trips, unused code and files, the game played by its keys (`play.mjs`).

## Which to run

- **Any change**: `smoke.mjs`, and a screenshot of the changed place looked at.
- **A speed-up or a refactor of a bake**: `fingerprint.mjs` (nothing may differ), then `load-time.mjs`.
- **A new picture, canvas or bake**: `memory.mjs`.
- **Ground, walls, the hero's physics**: `jump.mjs` at the place, and `look.mjs`.
- Independent scripts run at the same time in one call; `load-time.mjs` runs alone.

## Pitfalls

- Do not edit the project while a page is loading: Vite reloads its modules and the run is spoiled. Wait about 4 s after an edit.
- Every edit under `src/` reloads the game in the user's own browser: for many small tries work on a copy of the project in the temp folder.
- Under the CPU profiler or in a headless page now and then the page hangs: that is the tool, `kit.mjs` tries again. No timings are read under the profiler or the hooks.
- Load times drift by a quarter between hours: compare only with the last commit in the same run, never with a number from before.
- How a 2D canvas is backed changes its pixels: `willReadFrequently`, or one read more or less of a canvas on the GPU, scales a picture by another filter. Check with `fingerprint.mjs`.
- A headless browser runs at 60 Hz at most and cannot show a missed refresh of a 120 Hz screen: for FPS ask the user to open the game with `?perf=1`. An emulated phone does not crash for memory as a real one does.
- `serve.mjs` puts its handles (`window.__cave`, `__forest`, `__menu`, `__bar`) into the code by finding a line of it; when such a line has changed it says so: mend `HANDLES` there.
- A module is imported in the page by its own address (`await import('/src/sections/cave/utils/cave-surface.js')`) and is the very one the game uses.
