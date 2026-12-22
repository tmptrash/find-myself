import { fbm2, perlin2 } from '../utils/gradient-noise.js'
import { parseHex } from '../utils/helper.js'
import { createSeededRandom } from '../utils/seeded-random.js'
//
// The sand of a lake's floor, worked out pixel by pixel as it lies: a plane
// going away from its near edge to its far rim (DEEP px of it, crowded
// towards the rim: LENS), in ripples the water has drawn on it. A ripple is
// RIPPLE px of that plane long, its crests wandering (WANDER) so that they
// join and fork, steep on one side and gentle on the other (STEEP); they
// are strong in some patches and all but gone in others (PATCH px across,
// never under CALM), and none where the sand is thinner than THIN px. The
// light falls from the upper left: a crest is lit on its near face and
// shaded behind (LIGHT). Over them the sand's own tones — broad pale and
// silty stretches (TONE, TONE_SIZE) — and its grains: every pixel a little
// lighter or darker (GRAIN), a few of them pale quartz or dark bits
// (QUARTZ, BITS; their strength SPARK), all of it finer and fainter towards
// the far rim (FAR_GRAIN). The rim is not cut: the last RIM px of it thin
// out grain by grain. Colours: the lake's `bed`, `sandLight`, `sandDark`.
//
const DEEP = 150
const LENS = 0.55
const RIPPLE = 38
const WANDER = 1.15
const WANDER_X = 58
const WANDER_Z = 90
const FORK = 0.5
const FORK_X = 17
const FORK_Z = 60
const STEEP = 0.42
const PATCH = 120
const CALM = 0.35
const THIN = 14
const LIGHT = 0.8
const TONE = 0.6
const TONE_SIZE = 46
const TONE_OCTAVES = 3
const TONE_FLAT = 2.4
const GRAIN = 0.34
const FAR_GRAIN = 0.45
const QUARTZ = 0.018
const BITS = 0.03
const SPARK = 0.85
const RIM = 3
const RGBA = 4
const OPAQUE = 255
const TAU = Math.PI * 2
const HALF = 0.5
const SEEDS = { wander: 11, fork: 23, patch: 37, tone: 53 }

/**
 * Paints the sand over a floor face (at bake time only).
 * @param {CanvasRenderingContext2D} ctx - Where to
 * @param {Object} cfg
 * @param {number} cfg.width - Columns to paint, from 0
 * @param {number} cfg.height - The canvas' height
 * @param {(x: number) => number} cfg.topAt - The face's far rim in a column
 * @param {(x: number) => number} cfg.bottomAt - Its near edge in a column
 * @param {{bed: string, sandLight: string, sandDark: string}} cfg.colors - The sand's colours
 * @param {number} cfg.seed - The grains' seed
 */
export function paint(ctx, cfg) {
  const { width, height } = cfg
  const rng = createSeededRandom(cfg.seed)
  const look = { rng, bed: parseHex(cfg.colors.bed), light: parseHex(cfg.colors.sandLight), dark: parseHex(cfg.colors.sandDark) }
  const picture = ctx.createImageData(width, height)
  for (let x = 0; x < width; x++) paintColumn(picture, look, x, cfg.topAt(x), Math.min(height, cfg.bottomAt(x)))
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height
  sheet.getContext('2d').putImageData(picture, 0, 0)
  ctx.drawImage(sheet, 0, 0)
  sheet.width = 0
  sheet.height = 0
}
//
// One column of the face from its far rim down to its near edge.
//
function paintColumn(picture, look, x, top, bottom) {
  const thick = bottom - top
  if (thick < 1) return
  const strength = Math.min(1, thick / THIN)
  for (let y = Math.floor(top); y < bottom; y++) {
    const near = Math.max(0, (y - top) / thick)
    if (y - top < RIM && look.rng() > (y - top + 1) / (RIM + 1)) continue
    const away = DEEP * (1 - near) / (LENS + near)
    putPixel(picture, look, x, y, toneAt(look, x, away, near, strength))
  }
}
//
// How light the sand is at a point of its plane: about -1 (sandDark) … 1
// (sandLight), 0 the bed's own colour.
//
function toneAt(look, x, away, near, strength) {
  const patch = Math.max(CALM, perlin2(x / PATCH, away / PATCH, SEEDS.patch) + 1 - CALM * 2) * strength
  const bend = WANDER * perlin2(x / WANDER_X, away / WANDER_Z, SEEDS.wander) + FORK * perlin2(x / FORK_X, away / FORK_Z, SEEDS.fork)
  const ripple = rippleLight(away / RIPPLE + bend) * LIGHT * Math.min(1, patch)
  const tone = TONE * fbm2(x / TONE_SIZE, away * TONE_FLAT / TONE_SIZE, SEEDS.tone, TONE_OCTAVES)
  const share = FAR_GRAIN + (1 - FAR_GRAIN) * near
  const luck = look.rng()
  const grain = (look.rng() + look.rng() - 1) * GRAIN
  if (luck < QUARTZ) return ripple + tone + SPARK * share
  if (luck > 1 - BITS) return ripple + tone - SPARK * share
  return ripple + tone + grain * share
}
//
// The light on a ripple at `turns` of its length: a gentle face lit, the
// steep one behind the crest in shade.
//
function rippleLight(turns) {
  const at = turns - Math.floor(turns)
  const bent = at < STEEP ? at / STEEP * HALF : HALF + (at - STEEP) / (1 - STEEP) * HALF
  return Math.sin(bent * TAU) * (bent < HALF ? 1 : STEEP / (1 - STEEP))
}
function putPixel(picture, look, x, y, tone) {
  const to = tone > 0 ? look.light : look.dark
  const share = Math.min(1, Math.abs(tone))
  const at = (y * picture.width + x) * RGBA
  for (let c = 0; c < RGBA - 1; c++) picture.data[at + c] = look.bed[c] + (to[c] - look.bed[c]) * share
  picture.data[at + RGBA - 1] = OPAQUE
}
