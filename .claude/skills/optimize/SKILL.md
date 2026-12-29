---
name: optimize
description: Optimises the whole game - measures it, finds what is slow, heavy, leaking, drawn for nothing or not used, and fixes it one thing at a time with proof that nothing looks or behaves otherwise. Covers frame time and algorithms, web load, RAM and GPU memory, textures, what is drawn off screen or hidden, baking and atlases, animals' decisions, animation, leaks, bugs, the file-system cache, unused code and assets. Use for "оптимизируй", "глобальная оптимизация", "ускорь", "тормозит", "утечка памяти", "удали неиспользуемое", or when asked for more FPS, a faster load or less memory. To only measure or test one change, use game-test.
---
# Optimising the game

The game after it must look, sound and play **the same**, only faster and lighter. Every step is measured before and after; a guess without a number is not worked on, a "speed-up" without a gain is taken back.

If the user named one area ("only the load", "only the forest"), do that part of the list; with no area named, do all of it.

## 1. Read first

`.claude/rules/performance.md` and `.claude/rules/baking.md` whole (`loader.md`, `native-level.md` when the work goes there): most big wins are made already and written there with their numbers. Do not undo them, do not try again what they say was turned down. `git log --oneline -20`: what has changed since the last optimisation is where new waste is.

## 2. Measure

Start the servers as the `game-test` skill says: the working tree and the last commit. Scripts of this skill are in `${CLAUDE_SKILL_DIR}/scripts`, those marked * in the `game-test` skill's. Each takes about a minute or less; run two or three independent ones at a time, but `load-time.mjs` and any timing alone.

| Script | What it tells |
|---|---|
| `frame.mjs [scene] [portrait\|landscape]` | the page's time a frame, draw calls, garbage a second; who draws off the screen or with no opacity, who paints most of the screen, who sends most triangles; the pictures on the GPU: the biggest, the mostly empty, those not drawn |
| `leaks.mjs [rounds]` | menu → forest → menu → cave → menu, round after round in one page: heap, listeners, nodes, canvases, pictures on the GPU, a GC before each reading |
| `code.mjs` | names declared nowhere, imports of what is not there, unused names, exports and modules, files of `assets/` no code names |
| `stats.mjs start\|fix\|back\|measure\|table` | keeps the numbers and the changes, and prints the report's before / after tables (below) |
| `play.mjs` | the game played by its keys: ready → menu → level, a run, a jump, a death and the return, back to the menu, for both levels |
| `profile.mjs cold\|warm\|play [scene]` * | the functions the time goes to |
| `load-time.mjs [scene]` * | cold and warm load against the last commit's |
| `memory.mjs [scene]` * | the canvases' peak through a load on an emulated phone |

Scenes: `ready`, `menu`, `lesson-forest.0`, `lesson-cave.0`. Measure both levels, the menu and ready; the levels on a phone too.

Begin with `node stats.mjs start` (it notes the commit everything is compared with, and says how to serve it): the "before" of the report is measured against that very commit at the end, side by side with the "after", so commits made on the way do not spoil it. The numbers seen now are for finding what to work on.

## 3. Make the list

Go through all of the areas below, and write down each finding with its **number** (ms, MB, pieces a frame) and where it is. Sort by gain, the biggest first; leave out what is under 1 % of its total. Show the user the list with ☐, and tick it as the work goes on. Do not wait for an answer unless something needs one (see "Ask first").

### Speed of the code
- **Algorithms**: a search through everything for everything (n²) in `onUpdate` → a grid or cells by x; a sort, `filter`, `map` or a new object or array each frame → arrays kept and refilled; the same value worked out by several modules a frame → once, handed on.
- **Crowds** (ants, fish, flies, fireflies, grass, crumbs): plain records in one array, a grid for "who is near", one draw pass with one texture (`poly-batch.js`, `mesh-sink.js`, `strip-bundle.js`), never a game object each.
- **Animals decide not every frame**: whom to fear, where to go, whether to eat — a few times a second, each animal in its own frame (its first timer random, so that they never all think at once). Movement, animation, the hero's collisions and bites stay every frame. A decision the player would notice being late (a flight from the hero) stays within 0.1 s.
- **Off the screen animals live on in a slow mode**: position, state and timers go on, at a few steps a second with the sum of the time gone; no legs, feet on the ground, body points, blinking or sounds nobody can hear. A long step must not carry one through a wall, past its goal or over a timer: split it. Coming near the screen (a margin of its own size and its speed) it is in full again *before* it is seen, its pose worked out anew, with no jump. Whoever is after the hero, or carries the stick or an apple the player waits for, is never slowed down.
- **Animation**: what hangs on time alone is worked out once a frame, not once a part; a curve that is always the same is a table; a pose that did not change is not built again.
- **Kaplay**: no object with an empty `onUpdate`; a changing label is baked glyphs; the patch script holds the engine's own fixes.

### Drawing
- **Off the screen nothing is drawn**: `frame.mjs` lists who does. The test is one comparison with the view kept for the frame, with a margin for glow, sway and shadow. Pieces of one batch that is flushed anyway cost little: look at the number first.
- **Fully covered is not drawn**: a layer behind an opaque one, a thing wholly behind the soil or a dialog. Only where the cover is opaque everywhere over it, for as long as it is so.
- **Standing still = one picture**: sky, soil, far rows, stones, trunks and everything else that never moves is baked in one go, in tiles of at most 2048 px, not drawn from its parts. What sways, is lit, stands before the hero or changes stays apart. Before baking weigh the memory: a world-wide picture that is mostly empty is worse than its pieces (atlas of its inked cells instead).
- **Many pictures on one texture**: things drawn one after another share a page, so they go in one draw call. Order the draws by texture where the order cannot be seen.
- **Overdraw**: a big quad with empty rows is cut to its ink; a fade at 0 is not drawn.

### Web load
- What is asked for, when and how heavy (`load-time.mjs`, `profile.mjs cold`, the built game under a throttled network): nothing the first screen does not need before it is up; pictures in `compact/` at the size they are drawn; code split so that ready imports no level.
- Long bakes: in a worker or in steps (`page-yield.js`), kept in the browser's file store (OPFS, `bake-cache.js`): **every** bake slower than about 10 ms and every asset worked out of a picture is taken from there on the next visit.
- Work done in a load whose result is never used is dropped, not made faster.

### Memory
- **RAM**: canvases given back (`BakeCache.freeCanvas`), sheets let go of once cut, sound buffers and masks as small as their use, typed arrays for lots of numbers.
- **GPU**: pictures of `frame.mjs`'s list — mostly empty → cropped or an atlas of its cells; bigger than ever drawn → scaled down at the bake; not drawn in this scene → loaded later or given back (`sprite-unload.js`); alike → one, turned or tinted.
- **Leaks**: `leaks.mjs` — from the second round on nothing may grow by about the same each round. The usual ones: a listener on `window` or `document` holding `k` or `inst`, a timer or tween that outlives its scene, an audio node never disconnected, a module-level array or a `Map` keyed by `k` (use `WeakMap`), a sprite baked at every entry.
- What is gone in the game (eaten, burst, flown away for good) leaves its list, its object is destroyed.

### Errors and what is not used
- **Bugs**: `code.mjs`'s first two lists must be empty; the console of every run too. Found while reading: a wrong or doubled condition, a division by 0, a state nobody leaves, a promise nobody catches. Reproduce it, mend it, check it, and tell of it on its own line of the report.
- **Code**: unused names, exports and modules go. `code.mjs` gives leads: look for each name in the whole project (scripts, skills, `index.html`, names put together from strings) before it is deleted.
- **Assets**: a file nobody names; a part of a sheet nobody cuts (compare the rects cut with the sheet); sound past the bit that is played; letters no language needs. `dist/` is pruned already, and only the compact copies are loaded: this makes the repository smaller, the load only where a compact copy shrinks (`npm run compact`, `npm run ready-kit`).

## 4. Fix, one at a time

For each finding, the biggest first:
1. One change, as small as the gain allows, in the style of `CLAUDE.md`.
2. Measured again by the same script. No gain beyond the noise → taken back.
3. Proof that nothing else changed: a bake → `fingerprint.mjs`, no difference (or, where the pixels must differ, before / after side by side at the size it is played at); a drawing → a screenshot of the same place and moment; behaviour → the animal watched on and off the screen, and both ways over its edge.
4. Noted at once, in Russian, with its numbers: `node stats.mjs fix '<area>' '<what>' '<was>' '<now>' '<how it was checked>'`; one tried and taken back: `stats.mjs back … '<why>'`. A run may be cut off: what is not noted is lost to the report.
5. `smoke.mjs` after every few; the piece goes on only when it is clean.

A bigger rebuild (another way of storing a level, an engine change) with a gain under about 10 % is only proposed, not done.

## 5. At the end

1. `node stats.mjs measure`, in the background, with nothing beside it (both versions, turn about, three rounds, about half an hour; a part at a time: `measure frame`, `leaks`, `load`, `memory`, `files`). A number that came out worse is looked into before the report, not left out of it.
2. `play.mjs`, `smoke.mjs` and `npx vite build` (`--outDir` in the scratchpad) all clean; the phone checks of `mobile-check` for whatever could be seen.
3. What was learned that the next one must know (a new helper, a thing turned down and why, its numbers) goes into `.claude/rules/`, short.
4. The report, in Russian. It always ends with the detailed statistics, `node stats.mjs table`, printed **whole in the answer itself** (the user does not see a tool's output):
   - **Замеры**: for every scene and view what was measured before and after and the difference in per cent — frame time, draw calls, garbage, pieces drawn and drawn for nothing, overdraw, GPU memory, RAM, growth over the trips, first and repeated load, code and assets. A difference marked «шум» is no gain and no loss: the runs of the two versions overlap (the animals live by chance: one run of the very same code differed from another by up to 15 %). With this many rows a few pass for a difference by chance all the same: one nothing done can explain is measured again with `ROUNDS=6` before it is believed. What was really won in a frame is shown by a change's own number, taken at one place with the rest held still.
   - **Что сделано**: every change with its area, its own number before and after, and how it was checked. **Проверено и отменено**: the same for those taken back.
   - the count of files and lines changed.
   Before the tables, in a few lines: the main gains, the bugs mended, what got worse and why, what was left, what only a real device can show. Files are named, no code shown.

Commit and push only when asked (`commit` skill).

## Ask first

- Deleting originals in `assets/` (the source of compact copies, references, drafts) or any file the user made: list them with their weight, and ask. Unused code needs no question.
- Anything that changes the look, the sound, the difficulty or how an animal behaves on the screen, however small the change.
- Dropping a browser, a device or a language.

## Pitfalls

- An animal slowed down off the screen is still heard, feared, hunted and looked at by others: check who reads its fields.
- `frame.mjs` counts pieces as the code gives them to Kaplay: "off the screen" there means the whole quad is, not that it is dear. Its times are a computer's; a phone is 4 – 8 times slower, and the GPU's own time is not in them.
- A picture "not drawn meanwhile" may be the death's, a dialog's or the other end of the level's: look who made it.
- A headless page shows no 120 Hz misses, and its GPU is a program: for smoothness ask the user to open the game with `?perf=1`.
- Memory is read after a GC, and after the same number of rounds; the first round fills caches.
- Load times only against the last commit in the same run; run them with nothing beside. `load-time.mjs` keeps macOS's sound service out of them (it held a load for 0.1 to 2.6 s); any other timing of a load still has it in.
- Do not edit the project while a page of a test is loading.
- Fewer draw calls are no aim by themselves: a frame that waits for the GPU's memory gets no faster by them.
