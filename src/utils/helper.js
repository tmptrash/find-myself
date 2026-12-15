import { CFG } from '../cfg.js'
import * as TouchControls from './touch-controls.js'
//
// A dried stalk's droop (droopStalk): its tip turned DROOP rad off its
// line about its foot, every point the more the higher up it is (its
// share of the way up to the power DROOP_CURVE).
//
const DROOP = 0.55
const DROOP_CURVE = 2
//
// A dried stalk's kinks (wrinklesOf, wrinkleStalk): every point its own
// sideways shove, one of [-1, 1] drawn once a stalk, eased with its
// neighbours (WRINKLE_EASE of theirs) so it bends in a few crooked turns,
// not a zigzag; none at the foot, more and more up it.
//
const WRINKLE_EASE = 0.35

// Get color as Kaplay object
export function getColor(k, colorHex) {
  const [r, g, b] = parseHex(colorHex)
  return k.color(r, g, b)
}

// Get RGB color as Kaplay object
export function getRGB(k, colorHex) {
  const [r, g, b] = parseHex(colorHex)
  return k.rgb(r, g, b)
}

/**
 * A stalk's kinks as it dries (see WRINKLE_EASE): one shove a point, drawn
 * once (keep them: the same crooked stalk every frame).
 * @param {number} count - Its points
 * @returns {Float32Array} Shoves (-1 … 1)
 */
export function wrinklesOf(count) {
  const raw = Array.from({ length: count }, () => Math.random() * 2 - 1)
  return Float32Array.from(raw, (v, i) => v * (1 - WRINKLE_EASE * 2) + (raw[i - 1] ?? v) * WRINKLE_EASE + (raw[i + 1] ?? v) * WRINKLE_EASE)
}

/**
 * Crooks a drying stalk (see WRINKLE_EASE): each point shoved sideways by
 * its wrinkle, `amp` px at the tip, `share` of it.
 * @param {Array<{x: number, y: number}>} points - The stalk's points, the foot first (written)
 * @param {Float32Array} wrinkles - From wrinklesOf
 * @param {number} share - How dry (0 … 1)
 * @param {number} amp - Its kinks' reach at the tip (px)
 */
export function wrinkleStalk(points, wrinkles, share, amp) {
  if (share <= 0) return
  const n = points.length - 1
  for (let i = 1; i <= n; i++) points[i].x += wrinkles[i] * amp * share * i / n
}

/**
 * Bends a stalk over as a drying one droops (see DROOP): its points (the
 * foot first, the tip last) turned about the foot, by `share` of it.
 * @param {Array<{x: number, y: number}>} points - The stalk's points (written)
 * @param {number} share - How dry (0 … 1)
 */
export function droopStalk(points, share) {
  if (share <= 0) return
  const foot = points[0]
  const n = points.length - 1
  for (let i = 1; i <= n; i++) {
    const a = share * DROOP * Math.pow(i / n, DROOP_CURVE)
    const dx = points[i].x - foot.x
    const dy = points[i].y - foot.y
    points[i].x = foot.x + dx * Math.cos(a) - dy * Math.sin(a)
    points[i].y = foot.y + dx * Math.sin(a) + dy * Math.cos(a)
  }
}

// Get hex string for Canvas API
export function getHex(colorHex) {
  // Type check
  if (typeof colorHex !== 'string') {
    console.error('getHex: expected string, got', typeof colorHex, colorHex)
    // If it's an RGB array, convert to hex
    if (Array.isArray(colorHex) && colorHex.length === 3) {
      const r = colorHex[0].toString(16).padStart(2, '0')
      const g = colorHex[1].toString(16).padStart(2, '0')
      const b = colorHex[2].toString(16).padStart(2, '0')
      return `#${r}${g}${b}`
    }
    throw new Error(`getHex: colorHex must be a string, got ${typeof colorHex}`)
  }
  
  return `#${colorHex.replace('#', '')}`
}

//
// Parse hex string into RGB components
//
export function parseHex(colorHex) {
  //
  // Type check and conversion
  //
  if (typeof colorHex !== 'string') {
    //
    // If it's an array, return it as is
    //
    if (Array.isArray(colorHex) && colorHex.length === 3) {
      return colorHex
    }
    throw new Error(`parseHex: colorHex must be a string, got ${typeof colorHex}`)
  }
  
  const hex = colorHex.replace('#', '')
  const r = parseInt(hex.substring(0, 2), 16)
  const g = parseInt(hex.substring(2, 4), 16)
  const b = parseInt(hex.substring(4, 6), 16)
  return [r, g, b]
}

/**
 * The items of a list in a random order (Fisher-Yates), the list untouched.
 * @param {Array} list - Items
 * @returns {Array} A shuffled copy
 */
export function shuffledCopy(list) {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const t = out[i]
    out[i] = out[j]
    out[j] = t
  }
  return out
}
//
// Physical key state tracking (uses KeyboardEvent.code for layout-independent input)
//
const physicalKeysDown = new Set()
const physicalKeyPressCallbacks = []
window.addEventListener('keydown', (e) => {
  if (!physicalKeysDown.has(e.code)) {
    physicalKeysDown.add(e.code)
    physicalKeyPressCallbacks.forEach(cb => {
      if (cb.code !== e.code) return
      try {
        cb.fn()
      } catch (_) {
        //
        // A handler from a destroyed scene (menu hero after k.go) can throw;
        // one bad entry must not block every other listener on the same key.
        //
      }
    })
  }
})
window.addEventListener('keyup', (e) => {
  physicalKeysDown.delete(e.code)
})
//
// KeyboardEvent.code values for every in-game action key. Used to clear a
// stuck "held" flag after menu / transition / engine swap — if Space stays in
// physicalKeysDown, onPhysicalKeyPress never fires again and jump appears dead.
//
const GAME_PHYSICAL_KEY_CODES = [
  'Space',
  'Enter',
  'Escape',
  'ArrowUp',
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
  'KeyW',
  'KeyA',
  'KeyD'
]
//
// Drops specific keys from the physical held set (does not remove listeners).
//
function releasePhysicalKeys(codes) {
  codes.forEach(code => physicalKeysDown.delete(code))
}
//
// Clears every game action key from the physical held set.
//
export function releaseGamePhysicalKeys() {
  releasePhysicalKeys(GAME_PHYSICAL_KEY_CODES)
}
//
// Wipes physical held state and every onPhysicalKeyPress callback. Called when
// a Kaplay engine is torn down — otherwise menu-hero listeners survive on the
// window and stack on top of the level hero's handlers after a resolution swap.
//
export function resetPhysicalInputLayer() {
  physicalKeysDown.clear()
  physicalKeyPressCallbacks.length = 0
}
//
// Kaplay key names mapped to the physical KeyboardEvent.code tracked above.
// Every key name ever passed to isAnyKeyDown() must have an entry here.
//
const KAPLAY_KEY_TO_PHYSICAL_CODE = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  space: 'Space',
  w: 'KeyW',
  a: 'KeyA',
  s: 'KeyS',
  d: 'KeyD'
}
//
// Check if any of the keys is pressed (down), supports both Kaplay key names and
// physical KeyboardEvent.code values (e.g. 'KeyW'). Reads exclusively from our
// own window-level physicalKeysDown tracking rather than Kaplay's internal key
// state — the latter can end up stuck after a scene switch or engine reboot
// (its own listeners survive on a torn-down instance), which silently broke
// jump/skip input in the past. Our tracking is reset explicitly on every
// engine boot/teardown (see resetPhysicalInputLayer) so it stays reliable
// across transitions.
//
export function isAnyKeyDown(k, keys) {
  return keys.some(key => {
    if (TouchControls.isVirtualKeyDown(key)) return true
    //
    // On touch devices Kaplay maps touches to arrow keys — ignore synthetic
    // emulated keys but still allow physical keyboard input below.
    //
    if (TouchControls.needsTouchControls() && isKaplayTouchEmulatedKey(key)) return false
    const code = key.length > 1 && key.startsWith('Key') ? key : KAPLAY_KEY_TO_PHYSICAL_CODE[key]
    return code ? physicalKeysDown.has(code) : k.isKeyDown(key)
  })
}

//
// Keys Kaplay synthesizes from touch positions; virtual buttons own these on phones
//
function isKaplayTouchEmulatedKey(key) {
  return CFG.controls.moveLeft.includes(key)
    || CFG.controls.moveRight.includes(key)
    || CFG.controls.jump.includes(key)
}
//
// Register a callback for physical key press (fires once on keydown, not repeat)
//
export function onPhysicalKeyPress(code, fn) {
  const entry = { code, fn }
  physicalKeyPressCallbacks.push(entry)
  return { cancel: () => {
    const idx = physicalKeyPressCallbacks.indexOf(entry)
    idx >= 0 && physicalKeyPressCallbacks.splice(idx, 1)
  }}
}
//
// KeyboardEvent.code for each CFG.controls.backToMenu Kaplay key name.
//
const BACK_TO_MENU_PHYSICAL_CODE = {
  escape: 'Escape'
}
//
// Registers Esc/backToMenu on window (physical keydown) and on the live
// Kaplay instance (backup when the canvas has focus). The window listener
// keeps Esc working before the player clicks the canvas — Kaplay onKeyPress
// alone only receives keys after the canvas is focused.
//
export function bindBackToMenuKeys(k, fn) {
  const cancels = []
  CFG.controls.backToMenu.forEach(key => {
    const code = BACK_TO_MENU_PHYSICAL_CODE[key]
    code && cancels.push(onPhysicalKeyPress(code, fn))
    const kaplayCancel = k.onKeyPress(key, fn)
    kaplayCancel && cancels.push(kaplayCancel)
  })
  return {
    cancel: () => cancels.forEach(c => c.cancel?.())
  }
}
//
// KeyboardEvent.code for each CFG.controls.startGame Kaplay key name.
//
const START_GAME_PHYSICAL_CODE = {
  space: 'Space',
  enter: 'Enter'
}
//
// Registers Space/Enter on window (physical keydown) and on the live Kaplay
// instance so menu start works before the canvas is focused.
//
export function bindStartGameKeys(k, fn) {
  const cancels = []
  CFG.controls.startGame.forEach(key => {
    const code = START_GAME_PHYSICAL_CODE[key]
    code && cancels.push(onPhysicalKeyPress(code, () => fn(key)))
    const kaplayCancel = k.onKeyPress(key, () => fn(key))
    kaplayCancel && cancels.push(kaplayCancel)
  })
  return {
    cancel: () => cancels.forEach(c => c.cancel?.())
  }
}

/**
 * Render a procedural image into a canvas and return the canvas itself.
 * Designed to be passed directly to k.loadSprite(name, canvas) — Kaplay
 * accepts HTMLCanvasElement as a sprite source via its ImageSource type,
 * so no data-URL / image-decode round-trip happens. Avoiding data URLs
 * also keeps DevTools Network tab clean (each toDataURL call would
 * otherwise show up as a separate "request" entry).
 *
 * When softwareRendering is true the context is created with
 * { willReadFrequently: true }, which forces Chrome to use Skia's CPU
 * rasteriser instead of a GPU-backed surface. This prevents Chrome from
 * allocating a full-resolution GPU FBO (framebuffer object) for every
 * ctx.filter = 'blur(Xpx)' draw call. On a 1920×1080 canvas each GPU FBO
 * is ~8 MB; multiple overlapping blur passes can push VRAM past the
 * browser's WebGL context budget and trigger a context loss that prevents
 * Kaplay from recreating its GL state. Use softwareRendering for any canvas
 * that applies ctx.filter blur; leave it false for small or non-blurred
 * canvases where GPU acceleration is beneficial.
 *
 * @param {{width:number, height:number, pixelRatio?:number, softwareRendering?:boolean}} opts - Canvas size in CSS px
 * @param {(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void} drawFn - Drawing routine
 * @returns {HTMLCanvasElement} Canvas with the rendered image, ready for loadSprite
 */
export function toCanvas({ width, height, pixelRatio = 1, softwareRendering = false }, drawFn) {
  const canvas = document.createElement('canvas')
  canvas.width = width * pixelRatio
  canvas.height = height * pixelRatio
  canvas.style.width = width + 'px'
  canvas.style.height = height + 'px'
  //
  // GPU-backed canvas (default) is fast for normal drawing but creates a large
  // temporary GPU framebuffer for every blur filter call, risking context loss.
  // Software-backed canvas routes all drawing through Skia on the CPU — no
  // GPU FBOs, safe for large canvases that use ctx.filter.
  //
  const ctxOptions = softwareRendering ? { willReadFrequently: true } : undefined
  const ctx = canvas.getContext("2d", ctxOptions)
  ctx.scale(pixelRatio, pixelRatio)

  drawFn(ctx, canvas)
  return canvas
}
//
// Counter for unique canvas-atlas sprite names (one per createCanvasAtlasBuilder
// build() call — e.g. the initial decor bake and any later rebake each get
// their own texture).
//
let canvasAtlasBakeId = 0
//
// Named atlases already loaded into a live k: name → layout signature and
// the cells' quads. A scene restart that bakes the same canvases again then
// reuses the loaded texture: Kaplay never frees a sprite's space in its
// texture atlases, so loading it anew on every restart (a death respawns the
// level) piled up GPU memory until the phone lost its WebGL context.
//
const namedAtlasesByK = new WeakMap()
/**
 * Collects several small pre-baked canvases (e.g. one per decor instance —
 * a rock, a mushroom, in both its gray and outline colour variants) and
 * packs them side by side into one shared sprite. register() returns a
 * mutable placeholder ({ name, tileW, tileH, quad }) that stays empty until
 * build() runs (once every instance has registered), so it can be drawn
 * later via k.drawSprite({ sprite: placeholder.name, quad: placeholder.quad,
 * ... }) — every instance then shares one GPU texture instead of needing
 * its own bindTexture/useProgram state change every time it draws, which is
 * what actually costs FPS once dozens of individually-baked decor sprites
 * are on screen at once.
 * @param {string|null} [name=null] - Stable atlas name: a later build with the same canvas sizes on the same k reuses the loaded atlas (its canvases must then be the same pictures, e.g. seeded bakes)
 * @returns {{ register: (canvas: HTMLCanvasElement) => { name: string|null, tileW: number, tileH: number, quad: Object|null }, build: (k: Object) => void }}
 */
export function createCanvasAtlasBuilder(name = null) {
  const entries = []
  const register = (canvas) => {
    const placeholder = { name: null, tileW: canvas.width, tileH: canvas.height, quad: null }
    entries.push({ canvas, placeholder })
    return placeholder
  }
  const build = (k) => {
    if (!entries.length || (name && reuseNamedAtlas(k, name, entries))) return
    const pad = 2
    const maxRowW = 2048
    let cursorX = pad
    let cursorY = pad
    let rowH = 0
    let atlasW = 0
    entries.forEach(e => {
      const w = e.canvas.width
      const h = e.canvas.height
      if (cursorX > pad && cursorX + w + pad > maxRowW) {
        cursorX = pad
        cursorY += rowH + pad
        rowH = 0
      }
      e.cellX = cursorX
      e.cellY = cursorY
      cursorX += w + pad
      rowH = Math.max(rowH, h)
      atlasW = Math.max(atlasW, cursorX)
    })
    const atlasH = cursorY + rowH + pad
    const atlasCanvas = document.createElement('canvas')
    atlasCanvas.width = atlasW
    atlasCanvas.height = atlasH
    const ctx = atlasCanvas.getContext('2d')
    const atlasName = name ?? `canvas-atlas-${canvasAtlasBakeId++}`
    entries.forEach(e => {
      const w = e.canvas.width
      const h = e.canvas.height
      ctx.drawImage(e.canvas, e.cellX, e.cellY)
      Object.assign(e.placeholder, {
        name: atlasName,
        tileW: w,
        tileH: h,
        quad: { x: e.cellX / atlasW, y: e.cellY / atlasH, w: w / atlasW, h: h / atlasH }
      })
    })
    k.loadSprite(atlasName, atlasCanvas)
    name && rememberNamedAtlas(k, name, entries)
    entries.forEach(e => { e.canvas.width = 0; e.canvas.height = 0 })
    atlasCanvas.width = 0
    atlasCanvas.height = 0
  }
  return { register, build }
}

//
// Fills the placeholders from an atlas of this name already loaded into k
// with the same canvas sizes; false when there is none (it must be built).
//
function reuseNamedAtlas(k, name, entries) {
  const known = namedAtlasesByK.get(k)?.get(name)
  if (!known || known.signature !== atlasSignature(entries)) return false
  entries.forEach((e, i) => {
    Object.assign(e.placeholder, { ...known.cells[i] })
    e.canvas.width = 0
    e.canvas.height = 0
  })
  return true
}
function rememberNamedAtlas(k, name, entries) {
  let atlases = namedAtlasesByK.get(k)
  if (!atlases) {
    atlases = new Map()
    namedAtlasesByK.set(k, atlases)
  }
  atlases.set(name, {
    signature: atlasSignature(entries),
    cells: entries.map(e => ({ ...e.placeholder }))
  })
}
function atlasSignature(entries) {
  return entries.map(e => `${e.canvas.width}x${e.canvas.height}`).join(',')
}

export const prop = (path, root = {}) => path.split(".").reduce(
  (o, key) => (o == null ? undefined : o[key]),
  root
)

export function setProp(path, val, obj = {}) {
  const keys = path.split(".")
  keys.slice(0, -1).forEach(k => obj = obj[k] ??= {})
  obj[keys.pop()] = val
}


/**
 * Length of a 2D vector. Hot paths use it instead of Math.hypot: V8's
 * Math.hypot builtin allocates (it boxes its arguments) on every call.
 * @param {number} x - X component
 * @param {number} y - Y component
 * @returns {number}
 */
export function vecLen(x, y) {
  return Math.sqrt(x * x + y * y)
}


