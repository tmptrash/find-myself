# rootward - Coding Rules

---

## Project Overview
This is a Kaplay.js-based 2D platformer game with procedural graphics and audio, built with Vite and packaged as a standalone app via Electron. Follow these architectural patterns and conventions when contributing to the codebase.

---

## 0. Tooling & Commands

- **Package manager**: npm. Install with `npm install` (runs `scripts/apply-kaplay-performance-patch.js` via `postinstall` — see below, never skip it).
- **Dev server**: `npm run dev` (Vite, hot reload) — use this to manually verify gameplay changes in a browser.
- **Production build**: `npm run build` → outputs to `dist/`. `npm run preview` serves that build locally.
- **Electron desktop build**: `npm run electron` runs the app in Electron against the current build; `npm run bin` builds and packages via `electron-builder` (dmg/nsis/AppImage per `package.json`'s `build` config).
- **Ready screen's art**: `npm run ready-kit` packs `assets/ready/kit/*.png` onto the sheet the game loads and writes `src/ready-kit.js`; run it after changing a piece there.
- **The forest's glimpse of the cave**: `npm run cave-peek` paints it with the game's own code into `assets/cave0/compact/peek.webp` (and `.avif`) and writes `src/cave-peek-start.js`; run it after changing how the cave's start looks or is shaped.
- **Zip release**: `npm run zip` builds and zips `dist/` into `dist/game.zip`.
- **No linter, no formatter, no test suite** are configured in this project (no `.eslintrc`/`.prettierrc`, no `test` script). The rules in this document are the only enforced style — there is no automated check to lean on, so apply them manually and verify behavior by running `npm run dev`.
- **Language**: plain JavaScript (ES modules), no TypeScript. `@types/node` is a devDependency only for editor tooling — do not add `.ts` files or type annotations.
- **Kaplay.js version is pinned to an alpha** (`kaplay@4000.0.0-alpha.27.1` in `package.json`). Its API can differ from released-version docs/examples found online or in training data — always check actual usage in this codebase before trusting outside Kaplay examples.
- **Kaplay postinstall patch**: `scripts/apply-kaplay-performance-patch.js` patches Kaplay after install. Never `npm install` in a way that skips `postinstall`, and never hand-edit `node_modules` directly — change that script instead so the fix survives a clean install.
- **A running dev server and the patch**: Vite does not watch `node_modules`, so a dev server left running kept serving the Kaplay it read at its start (for days the game ran new code on an engine without the newer patches, and measured slower than a fresh server). `vite.config.js` now watches `node_modules/kaplay` (`server.watch.ignored`), so a re-patched Kaplay reloads the page. After changing the patch script, re-run it (`node scripts/apply-kaplay-performance-patch.js`) and check that the dev server serves the new file.

---

## 1. Module Organization

The app is split into modules — files using `import`/`export`, where anything without `export` is private to that file. See section 10 for the concrete folder layout.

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
export const LOOKS = {
  FOREST: 'forest',
  CAVE: 'cave'
}

// Usage
ConfirmDialog.create({ look: ConfirmDialog.LOOKS.CAVE })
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
import * as ConfirmDialog from '../components/confirm-dialog.js'
import { LOOKS } from '../components/confirm-dialog.js'
...
const looks = LOOKS

// Good
import * as ConfirmDialog from '../components/confirm-dialog.js'
...
const looks = ConfirmDialog.LOOKS
```

---

## 7. Sound Management

### Web Audio API
- Sound effects are generated procedurally; the only recordings are the ones in `assets/sounds/` (birds, water steps, swamp, wood, winks) — add no other audio files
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
 * Creates the hero with his full logic setup
 * @param {Object} cfg - Hero configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.x - X position
 * @param {number} cfg.y - Y position
 * @param {boolean} [cfg.controllable=true] - The player steers him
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
const plateColor = look === LOOKS.CAVE ? colors.cave.plate : colors.forest.plate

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
│   ├── hero.js                       # Hero component
│   ├── confirm-dialog.js             # Yes/no dialog
│   ├── language-switch.js            # The ready screen's language switch: the language's name between two arrows of leaves
│   ├── menu-frame.js                 # The menu's painted frame: its cells, hero spot and ring picture
│   ├── wondering-hero.js             # Menu backdrop of a level closed yet: the hero under a swaying "?"
│   ├── lake.js                       # See-through lake (forest lake, cave's underground lake)
│   └── lake-sand.js                  # Its bed of sand: ripples, grains, shell bits
├── locales/                          # What the game says, a file a language (en.js: all the keys); only the player's is downloaded
├── scenes/                           # Top-level scenes
│   ├── menu.js                       # sceneMenu() - Main menu
│   ├── ready.js                      # sceneReady() - Story/intro screen
│   └── play.js                       # The menu's and the levels' code in one lazy chunk (utils/play-code.js brings it in)
├── sections/                         # Game sections organized by name
│   ├── forest/
│   │   ├── cfg.js                    # Forest section config
│   │   ├── components/               # Forest-specific components
│   │   ├── scenes/
│   │   │   ├── level0.js             # lesson-forest.0
│   │   │   └── forest-complete.js    # Section completion scene
│   │   └── utils/                    # Forest-specific utilities (forest-layers.js: what stands in the forest's layers panel; forest-plant-sway.js: the painted plants bending as someone brushes past, the small ones in front of the hero; forest-plant-roots.js: the small roots of grass, ferns and bushes; forest-soil.js: the cave's soil in the forest; forest-tree-roots.js: the trees' and the stump's roots; forest-apple-bug-pose.js: the line its body lies along; forest-bug-way.js: the way it bends along into its burrow; forest-walk-line.js: the uneven ground rounded for a long low body; forest-turned-view.js: the apple bug's head seen as it turns round, with its width; forest-ground-relief.js: the uneven line of the ground; forest-cave-picture.js: the look of the cave at the level's right end (components/forest-cave.js); forest-look-spots.js: where the hero stops to look up or down; forest-island-stones.js: the lake island as a heap of the painted stones; forest-lake-slide.js: the hero slipping on the lake's edge and sliding down it on his back; forest-valera-body.js: Valera the winged lizard laid out each frame — torso bending in a wave, tail, also gone into the soil, legs, wings, head; forest-valera-coil.js: its tail wound round a branch, a screw round the wood; forest-valera-unwind.js: that tail coming off the wood, its coils loosened, drawn after the body by its own way; forest-valera-picture.js: its parts cut from its sheet; forest-valera-flight.js: its way through the air, one smooth flowing line; forest-valera-rope.js: its body in the air as a rope with weight, pulled by the neck; forest-valera-turn.js: what of its round body shows as it turns — rolled views of the body, turned heads; forest-valera-root.js: the root its tail puts down, the tail's picture going on; forest-valera-sap.js: the faint grains going up it into the body; forest-valera-cine.js: the camera going after it; forest-start-cloud.js: the thought bubble with the controls painted by code, its key letters by the player's language, only its three heroes from a picture; forest-loader-branch.js: the plan of the living branch the forest's loader grows; forest-vine-shape.js: the eye flower's grabbing vines, arcs with a curling loose end and no tight bend; forest-soil-edge.js: the cave grounds' edge round an open space in the forest's soil; forest-water-flower-picture.js: the water flower's parts cut from its picture and its root; forest-water-flower-stem.js: its stem as a chain of joints, stiffer or softer along it; forest-eye-flower-picture.js: the look of the flower of many eyes painted by code, its stalk, vines, leaves and balls; forest-soil-crumbs.js: the earth thrown out as the eye flower pulls the hero under, rolling off the island, down the hole and into the lake; forest-ant-place.js: what the tiny ants of ../components/ants.js crawl over — the ground line, never under it, trunks, branches, the stump, stones, the flower, the stalk-eyes; forest-anthill-plan.js, forest-anthill-picture.js, forest-anthill-mound.js: their anthill (../components/anthill.js) — chambers with stores, brood and the queen, how it is painted, its mound; ../components/ant-tickle.js: an ant up the hero's leg, shaken off; forest-firefly-picture.js: the look of its fireflies; forest-dialog-art.js: the forest look of the Yes / No dialog, planks in a frame of the loader's painted branches, hung on the stalk-eyes' roots; forest-water-flower-shape.js: its stem and each of its leaves bent, ...)
│   └── cave/
│       ├── cfg.js                    # Cave section config
│       ├── cfg-before.js             # The soil's and background's numbers before the new look (the layers panel's "old look")
│       ├── components/               # Cave-specific components
│       ├── scenes/
│       │   └── level0.js             # lesson-cave.0
│       └── utils/                    # Cave-specific utilities (cave-dry-cracks.js: fractal cracks on a withering eye, cave-rock-plan.js, cave-rock-paint.js, cave-rock-worker.js, cave-backdrop.js: the background's rocks drawn by code — their shapes, their look, the worker that paints them, the parallax layers; cave-rock-blur.js: their softness, cave-haze.js: the haze drifting between them; cave-layers.js: what stands in the cave's layers panel, cave-look.js, cave-rock-panel.js, cave-soil-panel.js: its sliders of soil and background; cave-peek-picture.js, cave-peek-rect.js: the forest's glimpse of the cave painted beforehand by `npm run cave-peek`; cave-root-system.js: the roots under the level and in the menu's backdrop; cave-soil-tile.js: the soil's even seamless tile; cave-moss.js: moss along the ground's edges, tiny leafy plants with spore stalks; cave-moss-front.js: that moss once more over the hero; cave-lake-sand.js: the big lake's sandy floor its plants stand all over; cave-swallow.js: the lurker plant swallowing the hero, from his swing in its jaws to the lump going down its neck; cave-loader-branch.js: the plan of the thorny root the cave's loader grows; cave-gulp-sound.js: the slimy gulps of its throat; cave-sedge.js: sedge and a little low weed; cave-channels.js, cave-groove.js, cave-seeps.js: the channels of water in the soil — their ways, their look, the ones with no lake over them; cave-edge-shade.js: the soft shade round every edge of the soil; cave-thorn-look.js: the shapes of a stalk's thorns, for the level and the loader; cave-turn-shape.js: the newt's body bending round as it turns; cave-touch.js: who has come onto a stalk-eye or a dry flower, heard as a light touch; cave-look-spots.js: where the hero stops to look up or down; cave-halo-things.js: what winks at him in the cave, in which order, and how far he has come (`cave.way`); cave-brushers.js: who brushes past the plants, for the level and the menu; ../components/cave-pool-fumes.js: the muddy pool brewing, its thick bubbles and vapour; cave-hopper-seats.js: all that a grasshopper sits on besides the soil, the standing hero too, ...)
└── utils/                            # Global utility functions
    ├── game-engine.js                # Kaplay boot (FIXED / NATIVE modes)
    ├── locale.js                     # The player's language: the one he chose (Locale.choose, live), else his browser's (`?lang=de` to look at one); Locale.text('key')
    ├── text-line.js                  # A line of words baked by the browser's text drawing, set smaller where it would not fit; its words change live (setText)
    ├── play-code.js                  # The menu's and the levels' code brought in while the ready screen shows
    ├── picture-format.js             # A compact picture's address: AVIF where the browser reads it, else WebP
    ├── level-fade-in.js              # A level's entry out of black
    ├── engine-switch.js              # Live engine + resolution mode per scene
    ├── helper.js                     # Color helpers, key checks
    ├── canvas-filter.js              # drawFiltered: blur/dim a picture where Safari has no ctx.filter
    ├── layers-panel.js               # The layers panel (`?layers=1`, a three-finger tap): its boxes, counts, watch list; each section says what stands in it
    ├── panel-row.js                  # The panel's rows: a box, a slider, a number
    ├── root-path.js                 # Roots' ways with no corners, how one leaves or joins another
    ├── root-growth.js               # Roots' living shape: wandering, swelling lines, three orders of side roots, faint ones
    ├── stalk-root.js                # A stalk-eye's own root into its root system (cave, forest)
    ├── hanging-root.js              # Those roots hanging in the air: what the levels' Yes / No dialogs hang on, their thinning tails
    ├── root-bark.js                 # A tree's own bark laid on its roots
    ├── strip-mesh.js                # A picture's strip bent along a line (the apple bug's skin)
    ├── measured-way.js              # Bending ways as rows of points: how far along each lies, the point so far along, a smooth line through points
    ├── strip-bundle.js               # Several tapering strips of one atlas in one mesh, each in one or several views (Valera's body, its root)
    ├── mesh-sink.js                 # A mesh of only what shows, filled anew each frame without garbage (Valera's tail round a branch)
    ├── tube-mesh.js                 # The same picture on a round body coming round to the viewer (the apple bug's turn)
    ├── bent-plant.js                 # A plant's picture bent by whoever brushes past: its spring, its strip
    ├── distance-field.js             # How far each pixel is from a shape
    ├── moss-cushion.js               # Moss as cushions with a lit top
    ├── soft-layer.js                 # A screen rect shown blurred and dimmed (the menu's cells)
    ├── ready-forest-plan.js          # The ready screen's forest laid out: which painted piece stands where
    ├── ready-scenery.js              # The ready screen's scenery put together by that plan for any screen
    ├── ready-soil.js                 # The ready screen's soil: strata of crumbly earth with torn seams
    ├── hero-air.js                  # The hero in the air: his body drawn out and gathered up by his speed, his legs tucked and let down, on springs
    ├── hero-skin.js                 # The hero from his hips down, body's bottom and legs, as one shape with one contour
    ├── hero-eye.js                  # His painted eye: its pupil, its lid (the game's bakes, the loader's hero)
    ├── hero-gesture.js              # What the hero does standing still: looks up or down side on, squats down now and then, peering about, or dizzy after a fall
    ├── halo.js                      # What the hero needs now winks once as he comes up to it (an apple as it appears): a warm round glow, a pale outline, a gleam over it, the rest a little darker, the thing itself stirring; the sound of a leaf or a soft spring in step with it; he looks right at it, whatever he does (Hero.setGaze)
    ├── look-spots.js                # The places where he looks (each level lists its own)
    ├── loader-stalk-eye.js          # The loader's stalk-eye growing round the hero, in its level's own look (forest-loader-eye.js, cave-loader-eye.js in the sections)
    ├── loader-hero.js               # The hero in the middle of the loader, his eyes on that stalk-eye
    ├── loader-ink.js                # Discs, lines and tapering bands the loader's stalk-eyes are drawn with
    ├── loader-branch.js              # Those stalks put together of the pieces of the owner's paintings, by each level's plan
    ├── loader-bark.js                # The plain bark and moss they wear till the paintings are in
    ├── loader-sound.js              # What is heard under the loader: bark rubbed (forest), a stone dragged (cave)
    ├── sound-samples.js             # Pieces of sounds written sample by sample: bands of noise, crunches, bubbles
    ├── munch-sound.js               # The newts' wet munching, made of them
    ├── berry-sound.js               # The apple bug eating, like ripe berries squashed, made of them
    ├── rope-sound.js                # Its tongue shot out, like a rope thrown and pulled taut, made of them
    ├── wink-sound.js                # What is heard as a thing winks at the hero (halo.js): the same rustle of leaves for all
    ├── stab-sound.js                # A sharp tail run into the ground (Valera landing)
    ├── loader-gate.js               # That sound let through only while the loader's root grows (audio thread)
    ├── stone-seat.js                 # How far a stone is let down so no gap shows under it
    ├── sound.js                      # Audio (Web Audio API + background music)
    ├── resume-scene.js               # The scene a page reloaded by the game itself (a lost GPU) opens again
    ├── sound-side.js                 # Which side of the hero a sound is heard from (kept stereo panners)
    ├── gradient-noise.js             # Perlin noise and fBm (value-noise.js: the blockier value noise)
    ├── page-yield.js                 # Pauses between a load's long steps (a frame and a turn of the queue)
    ├── progress.js                   # Game progress tracking (localStorage)
    └── transition.js                 # Level transitions

assets/
├── fonts/                            # Custom fonts (compact/: the WOFF2s and stylesheet the game loads)
│   ├── JetBrainsMono_Regular.ttf
│   ├── JetBrainsMono_Bold.ttf
│   ├── JetBrainsMono_Thin.ttf
│   └── jetbrains_mono.css
├── forest/, cave0/, ready/           # Section art (pictures, refs), the ready screen's pieces (ready/kit, packed on one sheet by `npm run ready-kit`); compact/ in each: the copies the game loads
├── sounds/                           # birds, water_steps .mp3 (compact/: the long one as .m4a)
└── cursor.css                        # Custom cursor styles
```

---

## 11. localStorage Keys

### Naming Convention
All localStorage keys must be prefixed by section name, separated by dots:
- `forest.` — Forest section data (e.g. `forest.flowerSeen`, `forest.completed`)
- `cave.` — Cave section data (e.g. `cave.safeSpot`)
- Top-level keys without prefix — Global game state (e.g. `sounds`, `lastLesson`, `language`)

### Example
```javascript
// Good: section-prefixed keys
set('forest.flowerSeen', true)
get('cave.safeSpot', null)

// Good: global keys (no prefix needed)
set('lastLesson', 'lesson-cave.0')

// Bad: unprefixed section-specific key
set('flowerSeen', true)  // ❌ Missing section prefix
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

## 13. Rules loaded on demand

The rest lives next to the work it is for. `.claude/rules/*.md` load by themselves when a file they cover is read or edited (a shell edit such as `sed -i` does not load them: read the file first). Skills are called by task.

| Where | What | When |
|---|---|---|
| `.claude/rules/performance.md` | Kaplay performance, batching, frame time, pixel reads | components, utils, scenes |
| `.claude/rules/baking.md` | film grain, the bake store, canvas memory, compact assets, cache keys | anything baked, scripts, assets |
| `.claude/rules/loader.md` | the loader's worker | the loader's files |
| `.claude/rules/native-level.md` | native resolution, layout, engine swaps | scenes, cameras, the engine |
| skill `level-art` | palette and art direction | any change of a look |
| skill `mobile-check` | phones and tablets | any visible change, before it is done |
| skill `new-level` | the steps of a new section or level | adding one |
| skill `game-test` | running, measuring and comparing the game headless | checking any change |
| skill `commit` | the message with flatline's tasks in English, checks, push | any commit ("залей") |

What must hold whether or not they are loaded:

- Never set `ctx.filter` (Safari has none): draw through `drawFiltered` (`src/utils/canvas-filter.js`).
- Load every file through `versioned(url)` (a compact picture through `pictureUrl`), and name its `compact/` copy, never the original.
- No words for the player in the code: a key in every file of `src/locales`, read by `Locale.text(key)` as it is painted (never into a constant at a module's top: the language comes in later), fitted by `TextLine.fitSize` (German and Russian run longer), `ctx.direction = Locale.direction()`; any bake with words in it, kept or loaded once per `k`, has `Locale.language()` in its name (the player changes the language as the game runs).
- Never read pixels back (`getImageData`), bake, grade or grain in a frame. Film grain only by `applyForestFilmGrainToCanvas`, once a bake.
- Game objects only for what needs components or collision; everything else in one draw pass.
- A baked canvas is given back once it is on the GPU (`BakeCache.freeCanvas`): phones kill the tab for memory.
- Textures are at most 2048 px a side.
- No hardcoded screen size in a native-resolution scene: `let` constants set by its `recomputeLayout(k)`.
- "Bake once" is keyed by the live `k`, never by a boolean.
- Every visible change works on touch devices in portrait and landscape; every key has a touch equal.
- A change is done once it has been seen working in the game, not once the code reads well.

---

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
