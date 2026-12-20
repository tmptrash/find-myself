# rootward - Coding Rules

## Project Overview
This is a Kaplay.js-based 2D platformer game with procedural graphics and audio, built with Vite and packaged as a standalone app via Electron. Follow these architectural patterns and conventions when contributing to the codebase.

---

## 0. Tooling & Commands

- **Package manager**: npm. Install with `npm install` (runs `scripts/apply-kaplay-performance-patch.js` via `postinstall` — see below, never skip it).
- **Dev server**: `npm run dev` (Vite, hot reload) — use this to manually verify gameplay changes in a browser.
- **Production build**: `npm run build` → outputs to `dist/`. `npm run preview` serves that build locally.
- **Electron desktop build**: `npm run electron` runs the app in Electron against the current build; `npm run bin` builds and packages via `electron-builder` (dmg/nsis/AppImage per `package.json`'s `build` config).
- **Zip release**: `npm run zip` builds and zips `dist/` into `dist/game.zip`.
- **Unused assets**: the build copies all of `assets/` into `dist/`; `scripts/prune-dist-assets.js` (a Vite plugin, build only) then removes every copied file the bundle does not name (references, drafts, notes). A file the game loads must appear in the code by its file name.
- **New versions past every cache**: a build has a key (`virtual:build-key`, `scripts/build-key.js`: a hash of `src/`, all of `assets/`, `index.html`, the lockfile and Kaplay's patch), and every file the game loads goes with it in its query (`?v=KEY`), so a new version is a new address for all of them on every device. In code, a file is loaded through `versioned(url)` (`src/utils/asset-url.js`) — a new picture, sound or font load that skips it is taken from the old cache; the page's stylesheets and the fonts they name are keyed by the plugin. The manifest and its icons are left as they are (a home-screen app knows itself by its manifest's address). `src/utils/fresh-build.js` asks for the page again as the game starts and whenever it comes back into view, and reloads when a new build is out (a home-screen app on a phone is resumed, not started anew). The dev server has an empty key.
- **Compact pictures**: the game loads `assets/**/compact/*.webp`, not the original PNGs. `npm run compact` (`scripts/compact-assets.js`) makes them from the originals: unused parts wiped, cropped, scaled down to the largest size the game draws them at (measured on a 4K screen too), WebP; and writes `src/compact-assets.js` (each copy's original size and crop). `loadPictureImage` (`forest-picture.js`) draws a copy back on a canvas of its original's size, so cut rects stay in the original's pixels. The originals stay in `assets/` as the source and are pruned from `dist/`. After changing an original (or cutting a new part of it, or drawing it larger), re-run `npm run compact`; a new picture goes into the script's `PICTURES` with its scale, and the code names its compact copy. Read a loaded picture's size by `width`/`height` (a copy comes back as a canvas: no `naturalWidth`).
- **Compact sounds and fonts**: the same script makes `assets/sounds/compact/*.m4a` (AAC of the long recordings — birds, whisper — by macOS's `afconvert`: that part runs on a Mac only; the short ones stay MP3, an AAC of them is no smaller) and `assets/fonts/compact/*.woff2` with their stylesheet `jetbrains_mono_compact.css` (the same tables as the TTFs, Brotli-packed: every glyph identical). The code and `index.html` name the compact copies. A compact copy never takes its original's file name: the build keeps a file by its name, so a same-named copy would keep the original in `dist/` too.
- **No linter, no formatter, no test suite** are configured in this project (no `.eslintrc`/`.prettierrc`, no `test` script). The rules in this document are the only enforced style — there is no automated check to lean on, so apply them manually and verify behavior by running `npm run dev`.
- **Language**: plain JavaScript (ES modules), no TypeScript. `@types/node` is a devDependency only for editor tooling — do not add `.ts` files or type annotations.
- **Kaplay.js version is pinned to an alpha** (`kaplay@4000.0.0-alpha.27.1` in `package.json`). Its API can differ from released-version docs/examples found online or in training data — always check actual usage in this codebase before trusting outside Kaplay examples.
- **Kaplay postinstall patch**: `scripts/apply-kaplay-performance-patch.js` patches Kaplay after install. Never `npm install` in a way that skips `postinstall`, and never hand-edit `node_modules` directly — change that script instead so the fix survives a clean install.
- **A running dev server and the patch**: Vite does not watch `node_modules`, so a dev server left running kept serving the Kaplay it read at its start (for days the game ran new code on an engine without the newer patches, and measured slower than a fresh server). `vite.config.js` now watches `node_modules/kaplay` (`server.watch.ignored`), so a re-patched Kaplay reloads the page. After changing the patch script, re-run it (`node scripts/apply-kaplay-performance-patch.js`) and check that the dev server serves the new file.

---

## 1. Module Organization

The app is split into modules — files using `import`/`export`, where anything without `export` is private to that file. See section 11 for the concrete folder layout.

### Structure
- All constants at the top of the file (before any functions)
- Every module should export create() function & it should be on the top of the file
- All exported functions at the top of the file
- All private functions at the bottom of the file
- Use `export function name()` syntax (not `export default`)

---

## 2. Factory Function Pattern

### Core Principle
All modules export a `create()` function that returns an instance object (`inst`), which holds all related state and is passed as the first parameter to every other public/private function in the module. Functions that don't take `inst` are static utilities.

### Example from hero.js
```javascript
export function create(cfg) {
  const { k, x, y, type } = cfg

  const character = k.add([...])

  const inst = {
    character,    // Kaplay game object
    k,           // Kaplay inst
    type,        // Instance-specific data
    speed: cfg.gameplay.moveSpeed,
    canJump: true,
    // ... all state goes here
  }

  // Setup using private functions
  character.onUpdate(() => onUpdate(inst))
  setupControls(inst)

  return inst
}

// Private function receives inst
function onUpdate(inst) {
  // Use inst.character, inst.k, etc.
}

function setupControls(inst) {
  inst.k.onKeyDown('left', () => {
    inst.character.move(-inst.speed, 0)
  })
}
```

### Usage
```javascript
// Good: create inst, pass it to every subsequent call
const heroInst = Hero.create({ k, x: 100, y: 200 })
Hero.spawn(heroInst)

// Bad: manipulating Kaplay objects directly, no inst wrapper
const hero = k.add([...])
hero.x = 100
```

Components with no config (e.g. `Sound.create()`) and components that return sub-elements (e.g. a button's `inst.button` / `inst.text`) follow the exact same shape — only the fields inside `inst` differ.

---

## 3. Configuration Management

### Rules
- Centralized in `src/cfg.js`
- **Only data, no business logic**
- Export single `cfg` object

### Structure
```javascript
export const cfg = {
  audio: {
    ambient: { masterVolume: 0.52 },
    sfx: { landVolume: 0.343 }
  },
  gameplay: {
    moveSpeed: 450,      // Hero movement speed (px/s)
    jumpForce: 800,      // Jump force (px/s)
    gravity: 2200        // Gravity (px/s²)
  },
  colors: {
    hero: {
      body: "FF8C00",    // Hex string format
      outline: "000000"
    }
  },
  visual: {
    zIndex: {
      background: 0,
      platform: 1,
      player: 10,
      ui: 100
    }
  }
}
```

### Color Format
- Always use hex strings: `"FF8C00"` (not arrays or objects)
- Include descriptive comments

### Color Configuration Rules
- **Global colors** (hero, platform, UI elements) → `src/cfg.js`
- **Section-specific colors** (cave ledges, forest props, section backgrounds) → `src/sections/{section}/cfg.js`
- **Never hardcode colors** in component files
- Use `getColor(k, CFG.visual.colors.colorName)` helper to apply colors

#### Example: Global Config
```javascript
// src/cfg.js
export const CFG = {
  visual: {
    colors: {
      hero: {
        body: "#FF8C00",      // Orange (global across all sections)
        outline: "#000000"
      },
      platform: "#1A1A1A",    // Nearly black (global)
      ui: "#FFFFFF"           // White (global)
    }
  }
}
```

#### Example: Section Config
```javascript
// src/sections/cave/cfg.js
export const CAVE_CFG = {
  visual: {
    colors: {
      background: "#3E3E3E",     // Section-specific background
      ledge: "#6B8E9F"           // Section-specific ledge color
    }
  }
}
```

#### Example: Using Colors in Components
```javascript
// Good: Use color from config
const ledgeColor = getColor(k, CAVE_CFG.visual.colors.ledge)

// Bad: Hardcoded color
const ledgeColor = k.rgb(107, 142, 159)  // ❌ Never do this
```

---

## 4. Kaplay.js Conventions

### Parameter Naming
- **Kaplay inst**: Always use `k`
- **Config object**: Always use `cfg`
- **Instance object**: Always use `inst`

### Scene Functions
```javascript
export function sceneMenu(k) {
  k.scene("menu", () => {
    // Scene implementation
  })
}

export function sceneForestLevel0(k) {
  k.scene("lesson-forest.0", () => {
    // Scene implementation
  })
}
```

### Collision Detection
- Use string tags: `"platform"`, `"player"`
- Add tags with `character.use("tagName")`
- Listen with `character.onCollide("tagName", callback)`

### Export Constants When Needed
```javascript
export const HEROES = {
  HERO: 'hero',
  ANTIHERO: 'antiHero'
}

// Usage
Hero.create({ type: Hero.HEROES.HERO })
```

---

## 5. Naming Conventions

### Functions
- **Scene functions**: `sceneMenu()`, `sceneReady()`, `sceneForestLevel0()`
- **Private functions**: `camelCase` (e.g., `updateHeroMovement()`, `drawBackground()`)
- **Exported functions**: `camelCase` (e.g., `create()`, `loadSprites()`)

### Variables
- **Instance objects**: `inst`
- **Kaplay inst**: `k`
- **Configuration**: `cfg`
- **Sound inst**: `sound` or `sfx`
- **Constants**: `UPPER_CASE` (e.g., `HERO_SCALE`, `COLLISION_WIDTH`)

### Files
- **Scenes**: `menu.js`, `ready.js`, `level0.js`
- **Components**: `hero.js`, `lake.js`
- **Utilities**: `helper.js`, `sound.js`, `transition.js`
- File names should be in singular form

---

## 6. Code Organization

### Do not use magic (hard-coded) numbers and strings. Use constants instead
```javascript
// Bad
k.wait(3, () => Hero.spawn(hero))

// Good
const HERO_SPAWN_DELAY = 3
...
k.wait(HERO_SPAWN_DELAY, () => Hero.spawn(hero))
```

### Use import instead of require
```javascript
// Bad
const Hero = require('./hero.js')

// Good
import * as Hero  from './hero.js'
```

### Extract Complex Logic
```javascript
// Good: Extracted to private function
k.onDraw(() => drawScene(inst))
k.onUpdate(() => updateBackgroundEffects(inst))

// Bad: Inline complex logic
k.onDraw(() => {
  // 50 lines of drawing code...
})
```

### State Objects for Scenes
```javascript
export function sceneMenu(k) {
  k.scene("menu", () => {
    const centerX = k.width() / 2
    const centerY = k.height() / 2

    // Centralize all scene state
    const inst = {
      centerX,
      centerY,
      k,
      bgOffset: 0,
      glitchTimer: 0,
      glitches: [],
      targetBgShift: 0,
      currentBgShift: 0
    }

    k.onDraw(() => drawScene(inst))
    k.onUpdate(() => updateEffects(inst))
  })
}
```

### Group Related Functionality
- Use section comments to separate concerns
- If you add similar code into two or more modules put them into separate module and reuse
- If we have an import from the same file, group them into one import like this:
```javascript
// Bad
import * as Hero from '../components/hero.js'
import { HEROES } from '../components/hero.js'
...
const h = HEROES

// Good
import * as Hero from '../components/hero.js'
...
const h = Hero.HEROES
```

---

## 7. Sound Management

### Web Audio API
- All sounds procedurally generated (no audio files)
- Use `OscillatorNode`, `GainNode`, `BiquadFilterNode`
- Never create more than one `AudioContext` — one instance is created in `Sound.create()` and reused

### Instance Pattern
```javascript
// sound.js
export function create() {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)()

  const inst = {
    audioContext,
    landGain: audioContext.createGain(),
    stepGain: audioContext.createGain(),
    // ... other nodes
  }

  return inst
}

export function playLandSound(inst) {
  const { audioContext, landGain } = inst
  const now = audioContext.currentTime

  const oscillator = audioContext.createOscillator()
  const envelope = audioContext.createGain()

  oscillator.frequency.setValueAtTime(cfg.audio.sfx.landFreqStart, now)
  // ... configure sound

  oscillator.connect(envelope)
  envelope.connect(landGain)

  oscillator.start(now)
  oscillator.stop(now + cfg.audio.sfx.landDuration)
}
```

---

## 8. Comments

### Comments and empty lines
- **NO empty line** should be placed directly before a comment block that describes code below it, or between the comment and the code it describes
- Every multi-line `//` comment block should start and end with an empty comment line (`//`)
- For JSDoc comments (`/** ... */`), no empty line is needed between the comment and the code
- Inline comments (on the same line as code) are allowed for brief clarifications
- Every code block should be described by a comment
- **English only** for all comments
- Explain *why*, not *what* — state the obvious and you've written a bad comment

```javascript
// Bad: empty line before comment, and missing // wrapper lines
const x = 10

// This is a comment
let a = 123

// Good: no empty line before comment, and has // wrapper lines
const x = 10
//
// This is a comment
//
let a = 123
```

### JSDoc for Exported Functions
```javascript
/**
 * Creates hero or anti-hero with full logic setup
 * @param {Object} cfg - Hero configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x - X position
 * @param {number} cfg.y - Y position
 * @param {string} [cfg.type='hero'] - Character type
 * @returns {Object} Hero inst with character and state
 */
export function create(cfg) {
  //
  // Implementation
  //
}
```

---

## 9. Conditional Logic

### Short-Circuit Evaluation
```javascript
// Good: Concise and clear
sfx && Sound.playSound(sfx)
doSomething?.(inst)

// Bad: Unnecessary if statement
if (sfx) {
  Sound.playSound(sfx)
}
if (doSomething) doSomething(inst)
```

### Ternary Operators
```javascript
// Good: Simple conditionals
const particleColor = type === HEROES.HERO ? colors.hero.body : colors.antiHero.body

// Bad: Complex nested ternaries (use if/else instead)
const value = a ? b ? c : d : e ? f : g
```

### Early Returns
```javascript
// Good: Guard clauses
function onDeath(inst) {
  if (inst.isDying) return

  inst.isDying = true
  // ... rest of logic
}

// Bad: Deep nesting
function onDeath(inst) {
  if (!inst.isDying) {
    inst.isDying = true
    // ... deep nested logic
  }
}
```

---

## 10. File Structure

Sections currently in the game: `forest`, `cave`. Each follows the same internal layout (`components/`, `scenes/`, `utils/`) shown below.

```
src/
├── index.js                          # Entry point, boots the Kaplay engine
├── cfg.js                            # Global configuration data
├── components/                       # Reusable game components
│   ├── hero.js                       # Hero/anti-hero component
│   ├── confirm-dialog.js             # Yes/no dialog
│   ├── menu-frame.js                 # The menu's painted frame: its cells, hero spot and ring picture
│   ├── lake.js                       # See-through lake (forest lake, cave's underground lake)
│   └── lesson-indicator.js           # Life eye HUD
├── scenes/                           # Top-level scenes
│   ├── menu.js                       # sceneMenu() - Main menu
│   └── ready.js                      # sceneReady() - Story/intro screen
├── sections/                         # Game sections organized by name
│   ├── forest/
│   │   ├── cfg.js                    # Forest section config
│   │   ├── components/               # Forest-specific components
│   │   ├── scenes/
│   │   │   ├── level0.js             # lesson-forest.0
│   │   │   └── forest-complete.js    # Section completion scene
│   │   └── utils/                    # Forest-specific utilities
│   └── cave/
│       ├── cfg.js                    # Cave section config
│       ├── components/               # Cave-specific components
│       ├── scenes/
│       │   └── level0.js             # lesson-cave.0
│       └── utils/                    # Cave-specific utilities (cave-dry-cracks.js: fractal cracks on a withering eye, cave-root-growth.js: the soil roots' living shape — wandering, swelling lines, three orders of side roots, faint ones, ...)
└── utils/                            # Global utility functions
    ├── game-engine.js                # Kaplay boot (FIXED / NATIVE modes)
    ├── engine-switch.js              # Live engine + resolution mode per scene
    ├── helper.js                     # Color helpers, key checks
    ├── canvas-filter.js              # drawFiltered: blur/dim a picture where Safari has no ctx.filter
    ├── soft-layer.js                 # A screen rect shown blurred and dimmed (the menu's cells)
    ├── ready-roots.js                # Roots under the ready screen's trees, bushes and plants
    ├── sound.js                      # Audio (Web Audio API + background music)
    ├── progress.js                   # Game progress tracking (localStorage)
    └── transition.js                 # Level transitions

assets/
├── fonts/                            # Custom fonts (compact/: the WOFF2s and stylesheet the game loads)
│   ├── JetBrainsMono_Regular.ttf
│   ├── JetBrainsMono_Thin.ttf
│   └── jetbrains_mono.css
├── forest/, cave0/                   # Section art (pictures, refs); compact/ in each: the copies the game loads
├── sounds/                           # birds, water_steps, whisper .mp3 (compact/: the long ones as .m4a)
└── cursor.css                        # Custom cursor styles
```

---

## 11. localStorage Keys

### Naming Convention
All localStorage keys must be prefixed by section name, separated by dots:
- `forest.` — Forest section data (e.g. `forest.lifeShown`, `forest.completed`)
- `cave.` — Cave section data (e.g. `cave.safeSpot`)
- Top-level keys without prefix — Global game state (e.g. `heroScore`, `lifeScore`, `lastLesson`)

### Example
```javascript
// Good: section-prefixed keys
set('forest.lifeShown', true)
get('cave.safeSpot', null)

// Good: global keys (no prefix needed)
set('heroScore', 5)
set('lastLesson', 'lesson-cave.0')

// Bad: unprefixed section-specific key
set('lifeShown', true)  // ❌ Missing section prefix
```

### Write frequency
`set()` serializes the whole progress object and calls `localStorage.setItem` on every call. Do not call it from `onUpdate` or `onDraw`. Read a persisted value once into inst state and write again only when that value actually changes.

---

## 12. Anti-Patterns to Avoid

### Don't
- ❌ Put a ; symbol at the end of the line
- ❌ Put a coma at the end of a last array or object item
- ❌ Leave unused function, variable or a comment
- ❌ Put an empty line before a comment
- ❌ Mix business logic in `cfg.js`
- ❌ Use global variables
- ❌ Manipulate Kaplay objects without inst wrapper
- ❌ Put update or draw logic into embedded or arrow functions
- ❌ Use default exports (`export default`)
- ❌ Create multiple `AudioContext` instances
- ❌ Use RGB arrays for colors
- ❌ Write comments in languages other than English
- ❌ Put exported functions at the bottom of files
- ❌ Put comments separated by many = symbol
- ❌ Nest a function definition inside another function — make it a private module-level function instead
- ❌ Use console.log() function
- ❌ Put magic (hard-coded) numbers and strings
- ❌ Use inline arrow functions in onUpdate/onDraw/onCollide callbacks (extract them to separate private functions)

### Do
- ✅ Remove unused variable, function or comment
- ✅ Put magic numbers and strings into the constants at the top or into the cfg.js if it's a global one
- ✅ Scene files should only contain serving code. All logic and behavior should live inside components, utils and so on files
- ✅ Use factory functions with `create()` pattern
- ✅ Function `create()` should be at the top of the module
- ✅ Function to update calculations should be called `onUpdate()` and be standalone
- ✅ Function to draw something should be called `onDraw()` and be standalone
- ✅ Pass instances to functions
- ✅ Extract complex logic to private functions
- ✅ Use centralized configuration
- ✅ Use hex color strings like `"#xxxxxx"`
- ✅ Write descriptive JSDoc comments with detailed explanation on exported functions
- ✅ Use short-circuit evaluation
- ✅ Keep callbacks minimal
- ✅ Put exported functions at the top, private functions at the bottom
- ✅ For a one-line arrow function, use the short form without `{}`
- ✅ Comment all code you write
- ✅ In scene files, all helper functions must come after the main scene function sceneLevelX()

---

## 13. Kaplay Performance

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

### Frame time

A 120 Hz display has an 8.3 ms budget. Settled Forest frames spend about 1–2 ms in JS and still missed the budget, because the main thread was waiting on the GPU. When a level drops below the refresh rate, measure `requestAnimationFrame` deltas (p50 / p95), not an FPS average. If skipping draws restores full refresh rate and adding a few milliseconds of JS does not, the cliff is a GPU sync — do not chase draw-call micro-optimisations until that sync is gone.

An FPS average (the mean of `1 / dt` over a second) reads one missed refresh in ten as 114. The `FPS:` label over the cave's layers panel (`src/utils/fps-readout.js`, a DOM element, no GPU cost; shown only with that panel open) is that kind of count: a first look, not a measurement. A headless browser cannot show a 120 Hz miss (it is capped at 60, or runs uncapped): the place to look is the player's own browser, with `?perf=1` (`src/utils/perf-readout.js`). It shows frames a second and how many missed a refresh, the page's own time per frame (`js`), how late its frame callbacks began (`late`), the heap's growth and collections, and the window / canvas / GPU. Few `js` and `late` ms with frames still missed means the wait is on the GPU's or the browser's side, not in the game's code.

Kaplay's `flush()` is patched in `scripts/apply-kaplay-performance-patch.js` (postinstall). The upload uses `bufferData` (the previous buffer is orphaned) instead of `bufferSubData` at offset 0, and `getUniformLocation` is cached. `bufferSubData` into a buffer that earlier draws of the same frame still reference stalls the macOS WebGL→Metal path by about 0.17 ms **per batch**, no matter how few vertices that batch holds. Do not revert this patch. On Forest it was the difference between ~104 FPS and a steady 120 at 1600×1000 and at 2400×1350.

The patch also empties `game.sceneEvents` when a scene is left: Kaplay cancelled a scene's own handlers (`k.onUpdate`, `k.onKeyPress`, `k.onSceneLeave` … made at scene level) but kept them in that list for good, and through their closures every scene ever entered stayed in memory (about 5 MB a visit: a level's sound buffers, masks, typed arrays). For the same reason a listener on `window` or `document` that holds `k` or a level's `inst` is removed when its engine or scene goes (see `dropAudioUnlock` in `game-engine.js`).

The same patch gives every whole image bigger than 1/16 of a 2048² texture page its own exact-size texture (Kaplay's packer otherwise leaves most of a page empty around big bakes: on a phone cave0 took 152 MB of GPU memory, now 89 MB; forest 256 → 171 MB). Many thin frames of one animation go on a sheet (`sliceY`, `singular: true`), as the cave lake's wave frames do, not one sprite per frame.

Kaplay keeps one packer per texture filter, each with its own 2048² pages (16 MB a page). The patch makes a packer's first page only when a picture is packed onto it, so a level whose smooth (`filter: 'linear'`) sprites are all `singular: true` carries no page for them. Give a level's small smooth sprites and its narrow leftover tiles `singular: true`: packed, five small cave sprites kept a whole page alive, and the terrain's bottom row another. A picture that is mostly empty (the stalk-eyes' roots across the whole cave) is baked as an atlas of its inked cells, not as one world-sized texture.

### Loader off the page's thread

The loader's stalk-eye is drawn on a canvas by a worker (`src/utils/loader-worker.js`, started by `boot-loader.js`): a level bakes in long tasks with no frame of the page's own for seconds, and the eye goes on swaying, looking about and growing through them. Its stage (`loader-stage.js`: the eye, how far its stalk has grown) is the same code on both sides — till the worker's first frame is drawn, in a browser with no `transferControlToOffscreen` or no frames in a worker, and after a worker that failed, the page draws the eye itself with it.

- **Nothing the worker imports may touch the page** (`window`, `document`) as it loads: `helper.js` adds key listeners at its top, so the eyes take their shared data from modules with no imports (`forest-eye-light.js`, `cave-leaf-look.js`). A new import into `loader-stage.js`, the two loader eyes or `loader-ink.js` is checked the same way.
- **The loader's canvases are not the game's.** Code that means the game's canvas asks for `BootLoader.GAME_CANVASES`, never for every `canvas` of the page.
- **Check a change** by blocking the page's thread under a shown loader for a few seconds with the screen recorded (CDP screencast): the stalk must grow through the block. Also check it with `transferControlToOffscreen` deleted and with a `Worker` that fires `onerror`.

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

- **A sheet is drawn back to its original's size only while pieces are cut from it.** The cave's atlas keeps the small compact copies and draws back at most `EXPANDED_MOST` sheets at a time (`sheetOf` in `cave-atlas.js`), its whole pictures (soil block, burrows) on demand (`pictureOf`), all given back by `Atlas.release`. A forest sheet whose `prepare` only cuts copies is a `lazyPicture(url, prepare, true)`: given back as soon as it is cut.
- **A baked canvas is given back once it is on the GPU**: `BakeCache.keepImage(scope, name, canvas, true)` (toBlob has its own copy by then), or `BakeCache.freeCanvas` after `loadSprite` for one taken from the store. Kaplay uploads a canvas inside `loadSprite` and keeps nothing of it (the patch clears a big texture's `src`).
- **Nothing bakes the cave's world for a small picture on every visit.** Hiding a root behind the soil's front stones (`Scene.hideBehindFronts`) or painting a rect of the terrain builds every soil layer (115 MB, seconds): a picture that needs it is kept in the bake store (the pit's roots in the cave's; the forest's glimpse of the cave in a store of its own, `cave0-peek`, opened by `CavePeek.load`).
- **The menu bakes the cave's picture only once the cave is reached** (`isCaveShown` in `menu.js`): till then its cell is a mystery and its backdrop is never drawn.
- **Check a change** with canvases counted through a load (a `document.createElement` hook summing `width × height × 4` of the live ones, sampled every 100 ms, and again after a forced GC), cold and warm, on an emulated phone.

### Fill, pixel reads, and per-frame queries

- **Do not call `getImageData` on a canvas the GPU has drawn, every frame or every second.** The read waits until the GPU queue drains (measured ~25 ms once a second on the old FPS counter). Film grain and contrast run once per live `k`, on a static bake or a glyph atlas. Compose a changing label from that atlas with `drawImage`. If a pixel read cannot be avoided, create the 2D context with `{ willReadFrequently: true }` before any drawing.
- **Do not cover the screen with texels that are transparent or already hidden.** A world-sized sprite still fills every pixel of its quad, including empty rows. Clip the quad to the visible band, or skip the live draw once an opaque baked layer already contains those pixels. An offscreen backdrop blit stops at the first nearer layer that is opaque across the view.
- **Kaplay `text` components format their string every frame, including hidden ones.** Counters and other changing labels are baked sprites or a glyph atlas, not a live `k.text()` left in the scene.
- **`matchMedia` and `isTouchDevice()` stay cached** (`touch-input.js`, refreshed on the query's `change` event). Do not call them from `onUpdate`.

### When game objects are still correct

- Hero, enemies, moving platforms, anything with `k.body()`, `k.area()`, tags, or `onCollide`.
- Persistent UI anchored with `k.fixed()` when it needs Kaplay lifecycle (destroy/hide) rather than a single draw callback.

---

## 14. Pixel-Perfect Native-Resolution Levels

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
  screen pixel. Layout is resolved **per axis** (`forest-camera.js`):
  - Window smaller than the playfield on an axis → the player sees only part of
    it; the camera follows the hero on that axis, clamped to the playfield edges.
  - Window larger than the playfield on an axis → the playfield is centred on
    that axis, the camera is fixed there and the leftover band is plain void
    colour (`PLAYFIELD_SCREEN` in `level0.js`).
- Only when the window is larger than the **whole** playfield on both axes is
  the game drawn as a centred window with rounded corners (`PLAYFIELD_ROUNDED`).
- Screen-space UI (eye HUD) anchors to `PLAYFIELD_SCREEN`, so it stays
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

---

## 15. Film Grain (baked sprites)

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

---

## 16. Level art direction (reference rules)

These rules complement sections 3, 13, 14, and 15. They describe **how procedural levels should look** (palette, light, composition, readability) — not engine mechanics. Apply them to every section unless a section’s own `cfg.js` documents a deliberate exception.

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
- Parallax: at least three layers; far layer **silhouette-level**, never competing with the player.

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

---

## 17. Phones & Tablets (touch devices, both orientations)

The game must work on phones and tablets in **landscape and portrait**, not only on desktop. Every change — a new scene, level, HUD element, input, bake or layout — is checked on touch devices too, before it is called done.

### Detecting the device
- Use `isTouchDevice()` from `src/utils/touch-input.js` (cached, refreshed on the media query's `change`). Never call `matchMedia` or read `navigator` per frame.
- Orientation = `k.height() > k.width()` (upright). Decide per scene start / engine boot, not per frame, unless the code is a per-frame layout already.

### World scale and layout
- `nativeWorldScale()` in `src/utils/game-engine.js` scales the world on touch devices by the screen's **short side** (`SMALL_VIEW_WORLD_H` world px across it), so the hero has one on-screen size in both orientations; upright it never shows more than the forest playfield's height (`UPRIGHT_MAX_WORLD_H`). Do not add per-scene zooms that fight it.
- A window resize, rotation or fullscreen change reboots the engine (`src/utils/window-resize.js`, loader shown at once). Layout constants are recomputed in the scene's `recomputeLayout(k)`; never cache screen sizes in module state across engines.
- Scenes that are laid out for a desktop-sized view (ready) scale their whole tree to fit a short or narrow screen (`READY_VIEW_H`, `READY_VIEW_MIN_W`); menus scale their layout by both height and width (`MENU_REF_HEIGHT`, `MENU_REF_WIDTH`) so panels and hint lines stay on screen.
- Text and hairline art baked for a scaled-down view are baked at the screen's real resolution and drawn with `filter: 'linear'` (see `newBakeCanvas` / `bakeSpriteOpts` in `ready.js`); never let nearest-neighbour minification shred text.
- Textures stay **≤ 2048 px** on a side (many mobile GPUs refuse 4096+, the texture then draws black). Split wide bakes into tiles (see `PAR_TILE_W` in forest `level0.js`).

### Camera
- Upright (portrait), and on a touch device held on its side, a level's camera leads the hero: it sits toward the trailing edge so more of the level shows ahead of him (`LEAD_SHARE`, `LEAD_SHARE_WIDE` in `src/utils/camera-lead.js`). The lead moves only while he runs (his pace read smoothed, `PACE_EASE`, so it eases out within a moment of a stop), takes a new way only after `LEAD_TURN_HOLD` of running that way, and eases over by distance run (`LEAD_CATCH`, `LEAD_RAMP`, `LEAD_SOFT`) — never snap it. At a world edge it takes what the edge already shows ahead of him (`settle()`), and a camera that eases after the hero holds him tight across while it leads (`leads()`): otherwise he turns back on the screen. Every new level's camera follows the same rules.
- Upright, the playfield stands on the screen's bottom edge (`playfieldScreenRect`); the band above it shows the level's own sky, never a void bar.

### Touch input and HUD
- Run/jump buttons: `src/utils/touch-controls.js`. They are created hidden and shown by the level once its picture is built (`setVisible(true)`), sit under the level's entry fade, and the two run arrows stand together at the left. The layout is in CSS px for the screen's short side (shrunk on narrow screens), so a device turned on its side shows the buttons at the same spots and size as upright. Their face is see-through and the icon well see-through too (`ARROW_ALPHA`).
- Fullscreen / back buttons: `src/utils/fullscreen.js` (DOM, left edge `BTN_MARGIN`). iPhone has no page fullscreen: the button explains Add to Home Screen; in standalone mode it is hidden.
- Every action reachable by keyboard must also be reachable by touch (a tap target, or a tap anywhere where that is the only action — ready, menu outside the level panel; in the menu a tap on a cell chooses its level and a second tap on it asks Restart or continue; the level the menu opened with starts on one tap).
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

## Notes

- Follow these patterns consistently across the codebase
- When in doubt, reference existing components (`hero.js`, `lake.js`, `sound.js`)
- Prioritize readability and maintainability

---

## Communication Language

- **All responses and reports to the user must be written in Russian**
- **All intermediate model reasoning (thinking, planning steps, internal analysis) must also be written in Russian**
- **Everything the AI shows while it works must be in Russian too**: the short description line of every tool call (the text next to `Bash`, `Read`, `Edit` and the like), progress notes between tool calls, plans, todo items, questions to the user and subagent task titles. Only the literal content stays as it is: commands, file paths, code, identifiers and quoted program output
- Code comments and JSDoc remain in English (as required by section 8)
- Keep it simple: don't over-engineer solutions
