import { drawFiltered } from '../../../utils/canvas-filter.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'

//
// Baked blur + film-grain passes for forest sprites (parallax forest, decor,
// hero, tree, water frames). Applied once at bake time so runtime draw
// stays a plain blit.
//
const GRAIN_ALPHA_MIN = 8
//
// Film grain must not brighten the outline rim — noise on dark ink pixels
// reads as a grey fringe between the light body and the outer contour.
// Perceptual luminance (not a flat per-channel cap) so hued dark outlines
// like forest's bluish-gray rim (#2d4141, luminance ~58) are still protected.
//
const GRAIN_OUTLINE_LUM_MAX = 90
//
// The grain's hash (grainNoise): a block's X and Y weights, its two mixes
// and fold, and half its 32-bit span (the noise in -1 … 1); a pixel's
// luminance weights (Rec. 601).
//
const HASH_X = 374761393
const HASH_Y = 668265263
const HASH_SHIFT = 13
const HASH_MUL = 1274126177
const HASH_FOLD = 16
const HASH_HALF = 2147483647.5
const LUM_R = 0.299
const LUM_G = 0.587
const LUM_B = 0.114
const GRADE_NEUTRAL_PIVOT = { r: 128, g: 128, b: 128 }
//
// A contrast or saturation closer to 1 than this changes nothing.
//
const GRADE_LEAST = 0.001
//
// Shared film-grain look for every forest bake (matches the near parallax row).
//
const FOREST_FILM_GRAIN = {
  strength: 6,
  blockSize: 1,
  seed: 43011
}

/**
 * Adds the standard forest film grain to a baked canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {number} [seedOffset=0] - Per-sprite seed tweak so repeats do not align
 */
export function applyForestFilmGrainToCanvas(canvas, seedOffset = 0, opts = {}) {
  if (!canvas?.width || !canvas?.height) return
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  applyFilmGrainToContext(ctx, canvas.width, canvas.height, grainCfg(
    seedOffset,
    opts.strengthScale ?? 1,
    opts.blockSize
  ))
}


/**
 * Blurs then adds the standard forest film grain to a parallax forest canvas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - Canvas width in px
 * @param {number} height - Canvas height in px
 * @param {Object} cfg
 * @param {number} [cfg.blurRadius] - Gaussian blur radius in px (0 = skip)
 * @param {number} [cfg.grainSeedOffset] - Extra seed offset for this layer
 */
//
// Depth = contrast + saturation + grain (detail). Far layers stay soft and muted;
// foreground stays sharp and vivid — separation without stacking haze overlays.
// Contrast pulls toward a hued haze swatch, not neutral mid-grey, so distance
// reads as sunlit green-gold air instead of grey fog.
//
export const FOREST_LAYER_GRADE = {
  far: { contrast: 0.34, saturation: 0.62, grain: 0, grainBlockSize: 10, haze: forestRgb(FOREST_PAL.forestHaze.far) },
  mid: { contrast: 0.6, saturation: 0.84, grain: 0.07, grainBlockSize: 6, haze: forestRgb(FOREST_PAL.forestHaze.mid) },
  near: { contrast: 0.96, saturation: 1.08, grain: 0.34, grainBlockSize: 5, haze: forestRgb(FOREST_PAL.forestHaze.near) },
  //
  // Smooth decor (hero, mushrooms, water mask) — grade only, almost no grain.
  //
  decor: { contrast: 0.94, saturation: 0.96, grain: 0.12 },
  //
  // Material surfaces — earth, bark, stone (meaningful texture).
  //
  material: { contrast: 0.94, saturation: 0.96, grain: 0.88 },
  foreground: { contrast: 0.94, saturation: 0.96, grain: 0.12 }
}
/**
 * Applies depth contrast/saturation plus optional film grain to a baked canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {{ contrast: number, saturation: number, grain?: number }} grade
 * @param {number} [seedOffset=0]
 */
export function applyForestLayerGradeToCanvas(canvas, grade, seedOffset = 0) {
  if (!canvas?.width || !canvas?.height || !grade) return
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  gradeAndGrain(ctx, canvas.width, canvas.height, grade, seedOffset)
}
export function applyParallaxPostFxToContext(ctx, width, height, cfg) {
  if (!cfg) return
  cfg.blurRadius > 0 && applyBlurToContext(ctx, width, height, cfg.blurRadius)
  gradeAndGrain(ctx, width, height, cfg.grade, cfg.grainSeedOffset ?? 0)
}
//
// The grade (if any) and the grain over it in one read of the canvas and one
// write back: a read waits for the graphics card, and there are hundreds of
// bakes in a load.
//
function gradeAndGrain(ctx, width, height, grade, seedOffset) {
  const graded = grade && !isPlainGrade(grade)
  const grain = grainCfg(seedOffset, grade?.grain ?? 1, grade?.grainBlockSize)
  if (!graded && !(grain.strength > 0)) return
  const imageData = ctx.getImageData(0, 0, width, height)
  graded && gradePixels(imageData.data, grade)
  grain.strength > 0 && grainPixels(imageData.data, width, height, grain)
  ctx.putImageData(imageData, 0, 0)
}
//
// A grade that changes nothing.
//
function isPlainGrade(grade) {
  return Math.abs(grade.contrast - 1) < GRADE_LEAST && Math.abs(grade.saturation - 1) < GRADE_LEAST
}
//
// Softens a baked layer by a blur (the canvas's own filter, or worked out
// where the browser has none: canvas-filter.js). Resets any active transform
// while copying back so content painted under ctx.translate() stays aligned.
//
function applyBlurToContext(ctx, width, height, radiusPx) {
  if (!radiusPx || radiusPx <= 0) return
  const src = ctx.canvas
  const scratch = document.createElement('canvas')
  scratch.width = width
  scratch.height = height
  const scratchCtx = scratch.getContext('2d')
  drawFiltered(scratchCtx, { blur: radiusPx }, src, 0, 0, width, height)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(scratch, 0, 0, width, height)
  ctx.restore()
  scratch.width = 0
  scratch.height = 0
}
//
// Shifts pixel contrast around the haze pivot (mid-grey by default) and
// lerps colour toward luminance.
//
function gradePixels(px, { contrast, saturation, haze = GRADE_NEUTRAL_PIVOT }) {
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < GRAIN_ALPHA_MIN) continue
    const r = px[i]
    const g = px[i + 1]
    const b = px[i + 2]
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
    let nr = lum + (r - lum) * saturation
    let ng = lum + (g - lum) * saturation
    let nb = lum + (b - lum) * saturation
    nr = (nr - haze.r) * contrast + haze.r
    ng = (ng - haze.g) * contrast + haze.g
    nb = (nb - haze.b) * contrast + haze.b
    px[i] = clamp255(nr)
    px[i + 1] = clamp255(ng)
    px[i + 2] = clamp255(nb)
  }
}
//
// Adds luminance film grain to every opaque pixel on a baked canvas — the
// noise as grainNoise has it, its row's part summed once a row (whole
// numbers well under 2^53: the same sums, the same grain), inline.
//
function applyFilmGrainToContext(ctx, width, height, cfg) {
  if (!(cfg.strength > 0)) return
  const imageData = ctx.getImageData(0, 0, width, height)
  grainPixels(imageData.data, width, height, cfg)
  ctx.putImageData(imageData, 0, 0)
}
function grainPixels(px, width, height, cfg) {
  const { strength, blockSize, seed } = cfg
  const block = Math.max(1, blockSize | 0)
  for (let y = 0, i = 0; y < height; y++) {
    const row = seed + ((y / block) | 0) * HASH_Y
    for (let x = 0; x < width; x++, i += 4) {
      if (px[i + 3] < GRAIN_ALPHA_MIN) continue
      const r = px[i]
      const g = px[i + 1]
      const b = px[i + 2]
      if (LUM_R * r + LUM_G * g + LUM_B * b < GRAIN_OUTLINE_LUM_MAX) continue
      let h = (row + (block === 1 ? x : (x / block) | 0) * HASH_X) | 0
      h = Math.imul(h ^ (h >>> HASH_SHIFT), HASH_MUL)
      h ^= h >>> HASH_FOLD
      const n = ((h >>> 0) / HASH_HALF - 1) * strength
      px[i] = clamp255(r + n)
      px[i + 1] = clamp255(g + n)
      px[i + 2] = clamp255(b + n)
    }
  }
}
//
// Builds a grain cfg from the shared forest preset plus an optional seed offset.
//
function grainCfg(seedOffset = 0, strengthScale = 1, blockSize) {
  return {
    strength: FOREST_FILM_GRAIN.strength * strengthScale,
    blockSize: blockSize ?? FOREST_FILM_GRAIN.blockSize,
    seed: FOREST_FILM_GRAIN.seed + (seedOffset | 0)
  }
}
//
// Deterministic hash noise in [-1, 1] for one pixel block.
//
function grainNoise(seed, bx, by) {
  let h = (seed + bx * HASH_X + by * HASH_Y) | 0
  h = Math.imul(h ^ (h >>> HASH_SHIFT), HASH_MUL)
  h ^= h >>> HASH_FOLD
  return (h >>> 0) / HASH_HALF - 1
}
//
// Clamps a channel after grain offset.
//
function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0
}
//
// Full-screen film-grain overlay for non-baked scenes (menu, ready) — tiles
// the same luminance noise as the forest bake pass across the whole viewport.
//
const GRAIN_OVERLAY_TILE = 256
const GRAIN_OVERLAY_SPRITE = 'forest-film-grain-tile'
const GRAIN_OVERLAY_OPACITY = 0.14
let grainOverlayTileCanvas = null
//
// Bakes one repeatable grain tile for the runtime overlay.
//
function buildGrainOverlayTile() {
  if (grainOverlayTileCanvas) return grainOverlayTileCanvas
  const size = GRAIN_OVERLAY_TILE
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const imageData = ctx.createImageData(size, size)
  const px = imageData.data
  const { strength, seed, blockSize } = FOREST_FILM_GRAIN
  const block = Math.max(1, blockSize | 0)
  for (let y = 0; y < size; y++) {
    const by = (y / block) | 0
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const bx = (x / block) | 0
      const n = grainNoise(seed, bx, by) * strength
      const v = clamp255(128 + n * 2.2)
      px[i] = v
      px[i + 1] = v
      px[i + 2] = v
      px[i + 3] = 255
    }
  }
  ctx.putImageData(imageData, 0, 0)
  grainOverlayTileCanvas = canvas
  return canvas
}
//
// Loads the grain tile sprite once per Kaplay instance.
//
function ensureForestFilmGrainOverlaySprite(k) {
  if (k.getSprite(GRAIN_OVERLAY_SPRITE)) return
  k.loadSprite(GRAIN_OVERLAY_SPRITE, buildGrainOverlayTile())
}
/**
 * Draws the shared grain tile across one WORLD-space rect (scrolls with the
 * camera, unlike addForestFilmGrainOverlayLayer's fixed full-screen version) —
 * for small live-drawn (not baked) shapes that need the same grain look as
 * the game's baked sprites without baking their own canvas.
 * @param {Object} k - Kaplay instance
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {number} [opacity] - Defaults to the standard overlay opacity
 */
export function drawForestFilmGrainWorldPatch(k, x1, y1, x2, y2, opacity = GRAIN_OVERLAY_OPACITY) {
  ensureForestFilmGrainOverlaySprite(k)
  const tile = GRAIN_OVERLAY_TILE
  for (let y = y1; y < y2; y += tile) {
    for (let x = x1; x < x2; x += tile) {
      k.drawSprite({
        sprite: GRAIN_OVERLAY_SPRITE,
        pos: k.vec2(x, y),
        width: tile,
        height: tile,
        opacity
      })
    }
  }
}
//
// Draws the grain tile across the full viewport (call from a fixed draw layer).
//
function drawForestFilmGrainOverlay(k, share) {
  if (share <= 0) return
  ensureForestFilmGrainOverlaySprite(k)
  const w = k.width()
  const h = k.height()
  const tile = GRAIN_OVERLAY_TILE
  for (let y = 0; y < h; y += tile) {
    for (let x = 0; x < w; x += tile) {
      k.drawSprite({
        sprite: GRAIN_OVERLAY_SPRITE,
        pos: k.vec2(x, y),
        width: tile,
        height: tile,
        opacity: GRAIN_OVERLAY_OPACITY * share,
        fixed: true
      })
    }
  }
}
/**
 * Adds a fixed full-screen film-grain layer on top of the scene.
 * @param {Object} k - Kaplay instance
 * @param {number} zIndex - Draw order (above gameplay/UI, below leave covers)
 * @param {() => number} getShare - How much of it shows now: 0 … 1
 */
export function addForestFilmGrainOverlayLayer(k, zIndex, getShare) {
  ensureForestFilmGrainOverlaySprite(k)
  k.add([
    k.fixed(),
    k.z(zIndex),
    { draw() { drawForestFilmGrainOverlay(k, getShare()) } }
  ])
}
/**
 * One puffy foliage clump — shadow base, mid fill, highlight rim (nearest
 * parallax bush row and tree crowns share this bake-time look).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx - Centre X
 * @param {number} cy - Centre Y
 * @param {number} radius - Clump radius
 * @param {{ r: number, g: number, b: number }} baseRgb - Fallback mid tone
 * @param {number} [seed=0] - Per-clump seed
 */
export function drawForestHiResFoliageCluster(ctx, cx, cy, radius, baseRgb, seed = 0) {
  const shades = FOREST_PAL.treeColor.leafShades.map(h => forestRgb(h))
  const shadow = shades[0] || baseRgb
  const mid = shades[2] || baseRgb
  const highlight = shades[Math.min(3, shades.length - 1)] || baseRgb
  let state = (seed * 1103515245 + 12345) >>> 0
  const rnd = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
  const r = radius * (0.85 + rnd() * 0.2)
  ctx.fillStyle = `rgb(${shadow.r}, ${shadow.g}, ${shadow.b})`
  ctx.beginPath()
  ctx.ellipse(cx + 1.5, cy + 2, r * 1.05, r * 0.72, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = `rgb(${mid.r}, ${mid.g}, ${mid.b})`
  ctx.beginPath()
  ctx.ellipse(cx, cy, r, r * 0.68, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = `rgb(${highlight.r}, ${highlight.g}, ${highlight.b})`
  ctx.beginPath()
  ctx.ellipse(cx - r * 0.22, cy - r * 0.28, r * 0.42, r * 0.28, 0, 0, Math.PI * 2)
  ctx.fill()
}
