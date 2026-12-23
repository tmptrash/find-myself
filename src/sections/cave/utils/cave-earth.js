import { CAVE_CFG } from '../cfg.js'
import * as GroundDarkening from '../../../utils/ground-darkening.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { fbm2, noise1 } from '../../../utils/value-noise.js'
import { standsInFront } from '../../../utils/root-front.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as StoneSeat from '../../../utils/stone-seat.js'
import * as Atlas from './cave-atlas.js'
import * as Islands from './cave-islands.js'
import * as LayerScan from './cave-layer-scan.js'
import * as Outline from './cave-outline.js'
import * as SoilDetail from './cave-soil-detail.js'
import * as SoilTile from './cave-soil-tile.js'
import * as Strata from './cave-strata.js'
//
// Canvas2D assembly of the cave's soil (the platforms, the walls, the
// ceiling and the lake bed) out of the painted soil kit (cave-atlas.js),
// in the order of the cave0 assembly rules (art_style_cave0.md):
//
// 1. the soil's even tile (cave-soil-tile.js, out of ground_block.png),
//    repeated in world space, fills the body's core outline;
// 2. the stones of stones_all.png are buried in it where the cave's
//    geology lays them (cave-strata.js: clustered, by the layers, few big
//    and many small) — the soil itself over each one's lower part, its
//    line wavering, a soft shade up the stone from it, packed soil and a
//    narrow shade round the bigger ones; the forest's buried
//    elements lie loose in it; then the soil's own quiet
//    changes over all of it (damp, loose ground, the layers' tones, thin
//    cracks: paintSoilVariation);
// 3. ragged edge pieces (corners.png) run in chains along the body's
//    free sides and underside, fading inward into the core;
// 4. corner pieces close its corners;
// 5. the top strips (ground_top.png) run along its top — copied column by
//    column so they follow its line, cut and cross-faded where one strip
//    meets the next, their own rounded ends kept at a free end;
// 6. a rising (or, mirrored, falling) top piece lies on each slope.
//
// A body's layer is built once per page; a shaded mass (the lake bed) is
// also shaded deeper toward its bottom so it stays behind the
// platforms. Everything is drawn at SOIL_SCALE world px per sheet px.
//
const COLORS = CAVE_CFG.earth
const SOIL_SCALE = 0.375
//
// How far the core sits inside a ragged face (world px), and under the
// top line (both stay under the edge pieces' solid part).
//
export const CORE_INSET = 16
export const TOP_INSET = 22
//
// A stone buried in the soil sits this far in from the core outline
// (share of its radius); see CAVE_CFG.earth.stones for the rest. The
// soil over it is drawn on a scratch canvas BURY_PAD px round the stone,
// its line read every WAVE_STEP px; packed soil lies PACKED_FLAT as tall
// as wide, the narrow shade along the line CONTACT_H px tall, both only
// round the middling stones and the bigger (stones.middling).
//
const STONE_INSET = 1.1
const BURY_PAD = 6
const SCRATCH = 1024
const WAVE_STEP = 2
const SOFT_ALPHA = 0.5
const PACKED_FLAT = 0.6
const CONTACT_H = 3
const CONTACT_W = 0.5
const STONES = CAVE_CFG.earth.stones
//
// The soil's quiet changes (CAVE_CFG.earth.soil): sampled every `step` px
// on a small canvas a tone, eased up over the core; cracks
// CRACK_LEN..+RANGE px long in CRACK_SEGS..+RANGE crooked pieces (each
// turned up to CRACK_BEND rad off the last), headed within CRACK_TILT rad
// of level, CRACK_W px wide, with a branch now and then (CRACK_BRANCH,
// BRANCH_SHARE as long) — only where the rock is under CRACK_ROCK.
//
const SOIL = CAVE_CFG.earth.soil
const CRACK_LEN = 18
const CRACK_LEN_RANGE = 34
const CRACK_SEGS = 5
const CRACK_SEGS_RANGE = 4
const CRACK_BEND = 0.55
const CRACK_TILT = 0.7
const CRACK_W = 1
const CRACK_BRANCH = 0.4
const BRANCH_SHARE = 0.45
const CRACK_ROCK = 0.5
const SEED_RANGE = 1e9
const HEX_PAIR = 2
//
// A stone resting on a walkable top lies sunk in it, no heap round it:
// what of it sinks under the soil's top is cut away
// (GROUND_CUT_DY px under it), so it comes up out of the ground instead of
// hanging in front of the soil under it; the cut line is read every
// CUT_STEP px across REST_CUT_REACH of its width. What it takes of the top
// (restSpread: what else keeps clear of it) is REST_SPREAD times its width.
//
const STONE_SHADE = 0.3
const REST_SPREAD = 2.03
const GROUND_CUT_DY = 2
const CUT_STEP = 2
const REST_CUT_REACH = 1.5
//
// A stone the hero walks behind is seated in the ground (seatStone): turned
// to the slope under it, read over SEAT_SPAN of its half width (SEAT_TURN of
// its own turn left on it), then let down until no light shows under it
// (utils/stone-seat.js).
//
const SEAT_SPAN = 0.8
const SEAT_TURN = 0.3
//
// The forest's buried elements lying in the soil (tries per 100×100 px,
// longest side in world px, turn, how close).
//
const ELEMENT_DENSITY = 0.15
const ELEMENT_MIN = 20
const ELEMENT_RANGE = 24
const ELEMENT_TURN = 1.1
const ELEMENT_CLOSEST = 1.3
//
// Its picture takes the soil's colour: multiplied by it (ELEMENT_MULTIPLY of
// the way from white), then tinted with it (ELEMENT_BLEND), so a pale bone
// sits in dark soil as a dim one.
//
const ELEMENT_MULTIPLY = 0.55
const ELEMENT_BLEND = 0.22
const AREA_UNIT = 10000
const HALF = 0.5
const PERCENT = 100
//
// Some of the big stones in the world's soil stand in front of the
// stalk-eyes' roots running through it (they go behind them: hideBehind) —
// of the stones buried in a world mass's core (soilLayer's `key`) and at
// least FRONT_STONE px tall, FRONT_STONES of them (utils/root-front.js picks
// them); only what of one shows over the soil's line (FRONT_LINE_IN px over
// it). A root goes in behind such a stone and comes out past it; behind a
// pebble, or a stone all but lost in the soil, it would only look cut: a
// stone's middle (FRONT_CORE of its box), the left half of it and the right
// alike (another stone or the soil may lie over one), must stand out from
// what lies round it by FRONT_CONTRAST (in colour, 0 … 255; read off every
// FRONT_STEP px of the picture), and none of it
// lie under a mass painted over its own (isCovered; the room's walls and
// ceiling are painted first, then the platforms, in the order they were
// built).
//
const FRONT_LINE_IN = 1
const FRONT_STONE = 25
const FRONT_STONES = 0.7
const FRONT_CORE = 0.5
const FRONT_CONTRAST = 34
const FRONT_STEP = 4
//
// A body fading out along a line of its edge (body.fades): FADE_STROKES
// strokes along it, from twice its `width` across down to FADE_LEAST of
// that, each wiping FADE_WIPE of what is left — the line itself all
// gone, less and less the farther in.
//
const FADE_STROKES = 8
const FADE_LEAST = 0.15
const FADE_WIPE = 0.35
//
// Edge pieces: step between two in a chain (share of a piece's length
// along it), how far in from the box the ragged face runs (sheet px),
// jitter across the chain (world px).
//
const EDGE_STEP = 0.42
const FACE_IN = 14
const EDGE_JITTER = 2
const EDGE_AXIS = { edgeT: 'x', edgeB: 'x', edgeL: 'y', edgeR: 'y' }
//
// Top strips: a strip's cut-off ends (world px, never used), the length a
// strip is cut to, the cross-fade where two meet, the fade-out at a free
// end (over the corner piece there), the column width copied at a time,
// how many cuts are tried for the best meeting, the share of a strip whose
// top sets its base line. Where a strip ends higher than the next one
// begins it would leave a step down at its end: the next strip is lifted
// to its height there and eases back to its own over TOP_REJOIN px.
//
const TOP_END_W = 30
const TOP_END_FADE = 16
const TOP_SEG = 420
const TOP_BLEND = 60
const TOP_BLEND_SHARE = 0.25
const TOP_COL = 2
const TOP_TRIES = 16
const TOP_BASE_FROM = 0.1
const TOP_BASE_TO = 0.9
const TOP_REJOIN = 80
//
// A top strip's lower part fades on its sheet into a pale haze (what is
// left of the sheet's white): kept whole down to TOP_KEEP of its height,
// gone by TOP_GONE — copied column by column along a steep line, its haze
// ran through the soil under the top as a long light line.
//
const TOP_KEEP = 0.45
const TOP_GONE = 0.57
//
// The slope pieces (slopeUp rising to the right, slopeDown falling): the
// points of its top this far in from either end (sheet px) are laid on the
// run's line, and the share of it at its low end that fades out into the
// top strips. Its lower part fades on the sheet into a pale haze (what is
// left of the sheet's white): kept whole down to SLOPE_KEEP of its height,
// gone by SLOPE_GONE — its haze laid along a long slope showed through the
// soil as a light line.
//
const SLOPE_END_IN = 40
const SLOPE_FADE = 0.12
const SLOPE_KEEP = 0.58
const SLOPE_GONE = 0.8
//
// A scattered stone's footprint radius (share of its smaller side), its
// turn either way; the deeper stones are laid denser (Strata.depthDensity),
// each extra try of a spot at a depth within COPY_SPREAD px of its Y; a
// layer reaches LAYER_PAD past the body.
//
const RADIUS_SHARE = 0.46
const TURN = 0.28
const COPY_SPREAD = 80
const GRID_CELL = 48
const GRID_REACH = 3
const LAYER_PAD = 60
//
// Shade over a mass, so it stays behind the platforms: an even pull toward
// the shade colour, then deeper from the top down.
//
const TINT_ALPHA = 0.5
const SHADE_FROM = 0.1
const SHADE_ALPHA = 0.45
const BYTE_MAX = 255
const HEX_RADIX = 16
//
// The pieces' soft fades (the ends of an edge chain's pieces, a corner's
// inner side, a slope's low end) would leave see-through wisps and ears
// standing off a body: once it is assembled, alpha under HAZE_LO is
// dropped, over HAZE_HI made solid (between, stretched), and any loose
// island smaller than ISLAND_MIN px (alpha from ISLAND_ALPHA) is cleared.
//
const HAZE_LO = 110
const HAZE_HI = 190
//
// The haze remap of every alpha at once (HAZE_LO … HAZE_HI stretched to
// the whole byte, clamped): one look-up a pixel.
//
const HAZE_REMAP = Uint8ClampedArray.from({ length: BYTE_MAX + 1 }, (_, alpha) => Math.max(0, Math.min(BYTE_MAX, (alpha - HAZE_LO) * BYTE_MAX / (HAZE_HI - HAZE_LO))))
const ISLAND_ALPHA = 128
const ISLAND_MIN = 400
const RGBA = 4
const RGB = 3
const ALPHA_OFFSET = 3
const layers = new Map()
const fronts = new Map()
const baselines = new Map()
let blockTile = null
let scratch = null
const slopeFits = new Map()
const slopesFaded = new Map()
const topsFaded = new Map()

/**
 * A soil body's layer (built fresh): core, laid stones, edges, corners,
 * top and slopes; its 2D context reads back fast (for a scan of its top).
 * @param {Object} body
 * @param {Array<{x: number, y: number}>} body.core - Outline the soil block fills (inside the ragged edges)
 * @param {Array<{name: string, pts: Array<{x: number, y: number}>}>} [body.edges] - Edge chains along a ragged face (edgeT / edgeB left to right, edgeL / edgeR top to bottom)
 * @param {Array<{name: string, x: number, y: number, angle?: number, keep?: Array<{x: number, y: number}>}>} [body.corners] - Corner pieces at their outer corner point (turned by angle, rad; drawn inside the keep outline only)
 * @param {{x1: number, x2: number, at: function(number): number, fadeL: boolean, fadeR: boolean}} [body.top] - Top strips along a line, fading out at a free end
 * @param {Array<{x1: number, x2: number}>} [body.slopes] - Runs where the top rises or falls
 * @param {Array<{x1: number, x2: number, y1: number, y2: number}>} [body.feathers] - Rects where the body fades out, gone at x1, whole at x2
 * @param {Array<{pts: Array<{x: number, y: number}>, width: number}>} [body.fades] - Lines along its edge where it fades out into what lies under it: gone on the line, whole `width` px in from it
 * @param {boolean} [body.bare=false] - Nothing laid in the core (no stones, patches or elements)
 * @param {Array<{x: number, y: number}>} [body.envelope] - Outline nothing of the body may reach past
 * @param {Array<{first: Array<{x: number, y: number}>, last: Array<{x: number, y: number}>}>} [body.holes] - Hollows cut out of it: `first` out of its core before its edges are laid, `last` out of everything once its top is on
 * @param {number} seed - Body seed
 * @param {string|null} [key=null] - A world mass's own name: what stands in front of the roots in it is kept under it (hideBehind); none for a body that is not laid in the world
 * @returns {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}}
 */
export function soilLayer(body, seed, key = null) {
  const rng = createSeededRandom(seed)
  const box = bodyBounds(body)
  const x = Math.floor(box.x1 - LAYER_PAD)
  const y = Math.floor(box.y1 - LAYER_PAD)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(box.w + LAYER_PAD * 2)
  canvas.height = Math.ceil(box.h + LAYER_PAD * 2)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.translate(-x, -y)
  const stones = paintCore(ctx, rng, body.core, body.bare)
  body.holes?.forEach(hole => cutOut(ctx, hole.first))
  body.edges?.forEach(edge => paintEdgeChain(ctx, rng, edge))
  body.corners?.forEach(corner => paintCorner(ctx, corner))
  body.top && paintTopBand(ctx, rng, body.top)
  body.top && body.slopes?.forEach(run => paintSlope(ctx, body.top, run))
  body.holes?.forEach(hole => cutOut(ctx, hole.last))
  body.envelope && clipTo(ctx, body.envelope)
  const picture = hardenEdges(ctx, canvas.width, canvas.height)
  key === null || fronts.set(key, { stones: stones.filter(isPicked).map(frontStone).filter(item => standsOut(picture, item, x, y)), outline: Outline.create(body.core), first: false })
  body.feathers?.forEach(f => featherOut(ctx, f))
  body.fades?.forEach(f => fadeAlong(ctx, f))
  return { canvas, ctx, x, y }
}

/**
 * Paints a soil mass (its layer is built once per page under `opts.key`
 * and reused), shaded behind the platforms unless it is plain.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {Object} body - soilLayer() body
 * @param {Object} opts
 * @param {string} opts.key - Cache key of the mass
 * @param {number} opts.seed - Mass seed
 * @param {boolean} [opts.plain=false] - Left unshaded, the platforms' own colour (the ceiling, the walls)
 * @param {boolean} [opts.under=false] - Its underside gets the loose earth of the grounds' tops (the ceiling)
 */
export function paintMass(ctx, body, opts) {
  const layer = massLayerOf(body, opts)
  ctx.drawImage(layer.canvas, layer.x, layer.y)
}

/**
 * Cuts out of a picture of the stalk-eyes' roots (`ctx`, its top-left at
 * world ox / oy) what of them lies behind the stones standing in front
 * of them (utils/root-front.js) within its world box: the soil's own
 * stone shows there, the root goes behind it.
 * @param {CanvasRenderingContext2D} ctx - The roots' picture
 * @param {number} ox - World X of its top-left
 * @param {number} oy - World Y of its top-left
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World box it covers
 */
export function hideBehind(ctx, ox, oy, box) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.translate(-ox, -oy)
  const masses = [...fronts.values()].sort((a, b) => b.first - a.first)
  masses.forEach((mass, i) => mass.stones.forEach(item => {
    reaches(item, box) && !isCovered(item, masses.slice(i + 1)) && cutFront(ctx, item)
  }))
  ctx.restore()
}

/**
 * Paints a plain rect of this soil — tile, stones, elements, quiet changes —
 * with the ground's light taken off it, for a ground that is not one of the
 * cave's masses (the forest's earth band).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World rect
 * @param {number} seed - What its stones and elements are laid by
 * @param {boolean} [bare=false] - Nothing laid in it, only the soil and its quiet changes
 * @param {function(): void} [onLaid] - Called with the soil laid and its light still on it: what more is painted on it takes the ground's shade too
 * @returns {Array<Object>} The stones laid (pickFronts)
 */
export function paintPlot(ctx, box, seed, bare = false, onLaid = null) {
  const core = [{ x: box.x1, y: box.y1 }, { x: box.x2, y: box.y1 }, { x: box.x2, y: box.y2 }, { x: box.x1, y: box.y2 }]
  const rng = createSeededRandom(seed)
  const stones = paintCore(ctx, rng, core, bare)
  bare && paintSoilVariation(ctx, rng, bounds(core))
  onLaid?.()
  GroundDarkening.darken(ctx, box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1)
  return stones
}

/**
 * Brings a finished plot to the ground's brightness (cfg earth.soil): its
 * colours divided by one grey (a colour dodge), so nothing is read back.
 * @param {CanvasRenderingContext2D} ctx - World-translated context, opaque over the box
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World rect
 */
export function brightenPlot(ctx, box) {
  const share = Math.round((1 - 1 / CAVE_CFG.earth.soil.brightness) * PERCENT)
  ctx.save()
  ctx.globalCompositeOperation = 'color-dodge'
  ctx.fillStyle = `rgb(${share}% ${share}% ${share}%)`
  ctx.fillRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1)
  ctx.restore()
}

/**
 * The stones of a plot that stand in front of roots running through it (see
 * FRONT_STONE), read off its picture.
 * @param {CanvasRenderingContext2D} ctx - The plot's picture
 * @param {number} ox - World X of its top-left
 * @param {number} oy - World Y of its top-left
 * @param {Array<Object>} stones - From paintPlot()
 * @returns {Array<Object>} For hideBehindFronts()
 */
export function pickFronts(ctx, ox, oy, stones) {
  const picture = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
  return stones.filter(isPicked).map(frontStone).filter(item => standsOut(picture, item, ox, oy))
}

/**
 * Cuts out of a picture of roots (`ctx` in world coordinates) what of them
 * lies behind a plot's front stones within a world box.
 * @param {CanvasRenderingContext2D} ctx - The roots' picture, world-translated
 * @param {Array<Object>} items - From pickFronts()
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World box it covers
 */
export function hideBehindFronts(ctx, items, box) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  items.forEach(item => reaches(item, box) && cutFront(ctx, item))
  ctx.restore()
}

/**
 * Lets go of every soil mass's layer, of the soil's tile and of the scratch
 * canvas the stones were made ready on (bake inputs: once the scene's pictures are baked
 * nothing reads them); a later bake builds them again.
 * @param {boolean} [withTile=true] - False: the tile (under a MB) stays, for a bare plot painted later in play
 */
export function releaseLayers(withTile = true) {
  layers.forEach(layer => BakeCache.freeCanvas(layer.canvas))
  layers.clear()
  scratch && BakeCache.freeCanvas(scratch.canvas)
  scratch = null
  if (!withTile) return
  blockTile && BakeCache.freeCanvas(blockTile)
  blockTile = null
}

/**
 * A soil mass's layer (built once per page under opts.key): its canvas
 * (its 2D context reads back fast) and the world point of its top-left.
 * @param {Object} body - As for paintMass
 * @param {Object} opts - As for paintMass
 * @returns {{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}}
 */
export function massLayerOf(body, opts) {
  const layer = layers.get(opts.key) ?? massLayer(body, opts)
  layers.set(opts.key, layer)
  return layer
}

/**
 * How wide a stretch of a top a resting stone takes.
 * @param {number} w - The stone's drawn width
 * @returns {number}
 */
export function restSpread(w) {
  return w * REST_SPREAD
}

/**
 * Rests a stone on a walkable top: the stone with its foot at `foot`, cut
 * off under the soil's top — sunk in it.
 * @param {CanvasRenderingContext2D} ctx - Target context
 * @param {{name: string, x: number, foot: number, h: number, flip: boolean, angle: number}} stone - Its foot's point
 * @param {function(number): number} groundAt - The soil's top at a world X
 */
export function restStone(ctx, stone, groundAt) {
  const w = Atlas.widthAt(stone.name, stone.h)
  ctx.save()
  clipAboveGround(ctx, stone.x - w * REST_CUT_REACH, stone.x + w * REST_CUT_REACH, stone.foot - stone.h * REST_CUT_REACH, groundAt)
  Atlas.drawPiece(ctx, stone.name, stone.x, stone.foot, stone.h, { flip: stone.flip, angle: stone.angle, shade: STONES.shade, shadeAmount: STONE_SHADE })
  ctx.restore()
}

/**
 * A stone as it is to lie on a top for nothing to be seen under it (see
 * SEAT_SPAN): resting on one point of a slope, it hung over the ground on its
 * lower side, and the hero's feet showed in the gap as he went behind it.
 * @param {{name: string, x: number, foot: number, h: number, flip: boolean, angle: number}} stone - Its foot's point
 * @param {function(number): number} groundAt - The soil's top at a world X
 * @returns {Object} The stone with its new `foot` and `angle`
 */
export function seatStone(stone, groundAt) {
  const half = Atlas.widthAt(stone.name, stone.h) * HALF
  const reach = half * SEAT_SPAN
  const slope = Math.atan2(groundAt(stone.x + reach) - groundAt(stone.x - reach), reach * 2)
  const turned = { ...stone, angle: slope + stone.angle * SEAT_TURN }
  const size = Math.ceil(Math.hypot(half * 2, stone.h)) + BURY_PAD * 2
  const x = Math.round(stone.x - size * HALF)
  const y = Math.round(stone.foot - (stone.h + size) * HALF)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.translate(-x, -y)
  Atlas.drawPiece(ctx, stone.name, stone.x, stone.foot, stone.h, { flip: stone.flip, angle: turned.angle })
  const sink = StoneSeat.sinkFor(canvas, stone.h, i => groundAt(x + i) - y)
  canvas.width = 0
  return { ...turned, foot: stone.foot + sink }
}

/**
 * Stones of mixed sizes scattered at random over a box (big ones first,
 * then smaller ones into the gaps), each at a height in its class but
 * never bigger than on its sheet, turned and maybe mirrored; sorted top
 * to bottom.
 * @param {function(): number} rng - Seeded random
 * @param {{x1: number, y1: number, w: number, h: number}} box - Area
 * @param {Array<string>} names - Stone pieces to pick from
 * @param {Array<{hMin: number, hRange: number, density: number}>} sizes - Size classes (height in px, tries per 100×100 px), big to small
 * @param {number} closest - How close two may come (share of their summed radii)
 * @param {function(number, number, number): boolean} inside - Whether a stone at (x, y) with radius r may stay
 * @returns {Array<{name: string, x: number, y: number, h: number, flip: boolean, angle: number}>}
 */
export function scatter(rng, box, names, sizes, closest, inside) {
  const grid = new Map()
  const stones = []
  sizes.forEach(size => {
    const tries = Math.round(box.w * box.h / AREA_UNIT * size.density)
    for (let i = 0; i < tries; i++) {
      const y = box.y1 + rng() * box.h
      for (let copy = Strata.depthCopies(rng, y); copy > 0; copy--) {
        const name = names[Math.floor(rng() * names.length)]
        const h = Math.min(Atlas.naturalHeight(name), size.hMin + rng() * size.hRange)
        const stone = { name, h, x: box.x1 + rng() * box.w, y: copy > 1 ? y + (rng() - HALF) * COPY_SPREAD : y, flip: rng() < 0.5, angle: (rng() * 2 - 1) * TURN }
        stone.r = Math.min(h, Atlas.widthAt(name, h)) * RADIUS_SHARE
        if (!inside(stone.x, stone.y, stone.r) || crowds(grid, stone, closest)) continue
        addToGrid(grid, stone)
        stones.push(stone)
      }
    }
  })
  return stones.sort((p, q) => p.y - q.y)
}

/**
 * The stones the soil is laid with and that rest on its tops: all of
 * stones_all.png.
 * @returns {ReadonlyArray<string>}
 */
export function soilRocks() {
  return Atlas.SOIL_STONES
}

/**
 * Bounding box of a point list.
 * @param {Array<{x: number, y: number}>} poly
 * @returns {{x1: number, y1: number, x2: number, y2: number, w: number, h: number}}
 */
export function bounds(poly) {
  let x1 = Infinity
  let y1 = Infinity
  let x2 = -Infinity
  let y2 = -Infinity
  poly.forEach(p => {
    x1 = Math.min(x1, p.x)
    y1 = Math.min(y1, p.y)
    x2 = Math.max(x2, p.x)
    y2 = Math.max(y2, p.y)
  })
  return { x1, y1, x2, y2, w: x2 - x1, h: y2 - y1 }
}
//
// Everything a body reaches: its core, its edge lines, its top line.
//
function bodyBounds(body) {
  const pts = [...body.core, ...(body.edges ?? []).flatMap(e => e.pts), ...(body.corners ?? [])]
  if (body.top) {
    for (let x = body.top.x1; x <= body.top.x2; x += TOP_SEG / 4) pts.push({ x, y: body.top.at(x) })
    pts.push({ x: body.top.x2, y: body.top.at(body.top.x2) })
  }
  return bounds(pts)
}
//
// A mass: its body's layer, shaded unless plain.
//
function massLayer(body, opts) {
  const layer = soilLayer(body, opts.seed, opts.key)
  opts.under && SoilDetail.paintUnder(layer, LayerScan.columns(layer).lasts, opts.seed)
  fronts.get(opts.key).first = true
  opts.plain || paintShade(layer.ctx, layer.x, layer.y, layer.canvas.width, layer.canvas.height)
  return layer
}
//
// The core: the soil's tile, then (unless bare) the forest's elements, the stones buried in it (kept inside it, over the
// elements) and the soil's quiet changes over all of it. Returns those
// stones.
//
function paintCore(ctx, rng, core, bare) {
  const box = bounds(core)
  ctx.save()
  tracePoly(ctx, core)
  ctx.fillStyle = ctx.createPattern(soilTile(), 'repeat')
  ctx.fill()
  ctx.clip()
  if (bare) {
    ctx.restore()
    return []
  }
  const outline = Outline.create(core)
  const inside = (sx, sy, r) => Outline.holdsDisc(outline, sx, sy, r * STONE_INSET)
  const stones = Strata.placeStones(box, inside, soilRocks(), Math.floor(rng() * SEED_RANGE))
  paintElements(ctx, rng, box, outline)
  buryStones(ctx, stones)
  paintSoilVariation(ctx, rng, box)
  ctx.restore()
  return stones
}
//
// The stones buried in the soil, in their order: packed soil and a narrow
// shade round a big one, then the stone as made ready on the scratch
// canvas (readyStone). They are made ready a scratch full at a time and
// laid into the core together: a scratch changed between two stones makes
// the browser copy it for each of thousands of them.
//
function buryStones(ctx, stones) {
  const s = scratchOf()
  let from = 0
  while (from < stones.length) {
    const cells = shelve(stones, from)
    s.ctx.clearRect(0, 0, SCRATCH, SCRATCH)
    cells.forEach(cell => readyStone(s, cell))
    cells.forEach(cell => {
      cell.stone.size <= STONES.middling && paintPacked(ctx, cell.stone, cell.w, cell.line)
      ctx.drawImage(s.canvas, cell.ax, cell.ay, cell.size, cell.size, cell.sx, cell.sy, cell.size, cell.size)
    })
    from += cells.length
  }
}
//
// The stones from `from` on that fit the scratch canvas together, each
// given a square cell of it (its top-left ax / ay; sx / sy: in the world):
// laid along shelves, the big ones first (as the stones come).
//
function shelve(stones, from) {
  const cells = []
  let x = 0
  let y = 0
  let high = 0
  for (let i = from; i < stones.length; i++) {
    const stone = stones[i]
    const w = Atlas.widthAt(stone.name, stone.h)
    const size = Math.ceil(Math.hypot(w, stone.h)) + BURY_PAD * 2
    if (x + size > SCRATCH) {
      x = 0
      y += high
      high = 0
    }
    if (y + size > SCRATCH) break
    cells.push({ stone, w, size, ax: x, ay: y, sx: Math.floor(stone.x - size * HALF), sy: Math.floor(stone.y - size * HALF), line: stone.y + stone.h * HALF - stone.h * stone.burial })
    x += size
    high = Math.max(high, size)
  }
  return cells
}
//
// A stone made ready in its cell of the scratch canvas: coloured toward
// the soil's stones' brown, with the soil itself over its lower part —
// its line wavering, soft for a few px over it — and a soft shade up the
// stone from the line.
//
function readyStone(s, cell) {
  const { stone, size, sx, sy, line } = cell
  const sc = s.ctx
  sc.save()
  sc.beginPath()
  sc.rect(cell.ax, cell.ay, size, size)
  sc.clip()
  sc.translate(cell.ax - sx, cell.ay - sy)
  Atlas.drawPiece(sc, stone.name, stone.x, stone.y + stone.h * HALF, stone.h, { flip: stone.flip, angle: stone.angle })
  sc.globalCompositeOperation = 'source-atop'
  sc.globalAlpha = stone.tintAmount
  sc.fillStyle = stoneTint()
  sc.fillRect(sx, sy, size, size)
  sc.globalAlpha = 1
  const g = sc.createLinearGradient(0, line - STONES.aoH, 0, line)
  g.addColorStop(0, hexAlpha(COLORS.shade, 0))
  g.addColorStop(1, hexAlpha(COLORS.shade, STONES.ao))
  sc.fillStyle = g
  sc.fillRect(sx, line - STONES.aoH - stone.h * STONES.waveShare, size, STONES.aoH + stone.h * STONES.waveShare * 2)
  sc.fillStyle = s.soil
  sc.globalAlpha = SOFT_ALPHA
  fillUnder(sc, stone, sx, size, line - STONES.soft)
  sc.globalAlpha = 1
  fillUnder(sc, stone, sx, size, line)
  sc.restore()
}
//
// Packed soil round a big stone (a soft darker patch) and a narrow shade
// along its soil line (see STONES.packed, STONES.contact).
//
function paintPacked(ctx, stone, w, line) {
  softEllipse(ctx, stone.x, stone.y, w * STONES.packedReach, w * STONES.packedReach * PACKED_FLAT, COLORS.shade, STONES.packed)
  softEllipse(ctx, stone.x, line, w * CONTACT_W, CONTACT_H, COLORS.shade, STONES.contact)
}
function softEllipse(ctx, x, y, rx, ry, color, alpha) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, hexAlpha(color, alpha))
  g.addColorStop(1, hexAlpha(color, 0))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(rx, ry)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
//
// Fills what lies under a stone's soil line (`line`, wavering by the
// stone's own seed) across the scratch canvas.
//
function fillUnder(sc, stone, sx, size, line) {
  const amp = Math.max(STONES.wave, stone.h * STONES.waveShare)
  const len = Math.max(STONES.waveLen, stone.h * STONES.waveLenShare)
  sc.beginPath()
  sc.moveTo(sx, line + size)
  for (let x = sx; x <= sx + size; x += WAVE_STEP) sc.lineTo(x, line + (noise1(x / len, stone.seed) * 2 - 1) * amp)
  sc.lineTo(sx + size, line + size)
  sc.closePath()
  sc.fill()
}
//
// The scratch canvas the stones are made ready on (once per page), with
// the soil block as a fill in world space. Kept out of the GPU, as the soil's
// layers they are drawn on are: from the one to the other every stone was
// read back, seconds of a load in Safari's engine.
//
function scratchOf() {
  if (scratch) return scratch
  const canvas = document.createElement('canvas')
  canvas.width = SCRATCH
  canvas.height = SCRATCH
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  scratch = { canvas, ctx, soil: ctx.createPattern(soilTile(), 'repeat') }
  return scratch
}
//
// The warm brown the soil's stones are pulled to (STONES.tint as it is to
// look), as it is painted before the ground's light is taken off.
//
function stoneTint() {
  return '#' + GroundDarkening.undarkened(STONES.tint).map(v => Math.round(v).toString(HEX_RADIX).padStart(HEX_PAIR, '0')).join('')
}
//
// The soil's quiet changes over everything painted in the core (see
// SOIL.tones): each tone's colour where its own noise says, sampled every
// SOIL.step px and eased up over the box — by the world's place alone, so
// it runs on from one body into the next —, and thin cracks.
//
function paintSoilVariation(ctx, rng, box) {
  const step = SOIL.step
  const cols = Math.ceil(box.w / step) + 2
  const rows = Math.ceil(box.h / step) + 2
  const at = step * (1 + HALF)
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  SOIL.tones.forEach(tone => {
    const canvas = toneCanvas(tone, box, cols, rows)
    ctx.drawImage(canvas, box.x1 - at, box.y1 - at, cols * step, rows * step)
    canvas.width = 0
  })
  ctx.restore()
  paintCracks(ctx, rng, box)
}
function toneCanvas({ band, color, alpha, scale, from, seed }, box, cols, rows) {
  const data = new ImageData(cols, rows)
  const [r, g, b] = GroundDarkening.undarkened(color)
  const c = { r, g, b }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = box.x1 + (i - 1) * SOIL.step
      const y = box.y1 + (j - 1) * SOIL.step
      setPixel(data, (j * cols + i) * RGBA, c, ramp(fbm2(x / scale, y / scale, seed), from) * alpha * SOIL[band])
    }
  }
  return canvasOf(data)
}
function setPixel(data, at, c, alpha) {
  data.data[at] = c.r
  data.data[at + 1] = c.g
  data.data[at + 2] = c.b
  data.data[at + 3] = Math.round(Math.min(1, alpha) * BYTE_MAX)
}
function canvasOf(data) {
  const canvas = document.createElement('canvas')
  canvas.width = data.width
  canvas.height = data.height
  canvas.getContext('2d', { willReadFrequently: true }).putImageData(data, 0, 0)
  return canvas
}
function ramp(n, from) {
  const t = Math.max(0, Math.min(1, (n - from) / (1 - from)))
  return t * t * (3 - 2 * t)
}
//
// Thin crooked cracks (see CRACK_LEN), where the soil is not stony.
//
function paintCracks(ctx, rng, box) {
  const n = Math.round(box.w * box.h / AREA_UNIT * SOIL.cracks)
  ctx.save()
  ctx.strokeStyle = hexAlpha(SOIL.crack, SOIL.crackAlpha)
  ctx.lineWidth = CRACK_W
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const x = box.x1 + rng() * box.w
    const y = box.y1 + rng() * box.h
    const way = (rng() * 2 - 1) * CRACK_TILT + (rng() < HALF ? 0 : Math.PI)
    Strata.layerAt(x, y).rock < CRACK_ROCK && crack(ctx, rng, x, y, way, CRACK_LEN + rng() * CRACK_LEN_RANGE, true)
  }
  ctx.restore()
}
function crack(ctx, rng, x, y, way, len, branch) {
  const n = CRACK_SEGS + Math.floor(rng() * CRACK_SEGS_RANGE)
  let a = way
  let px = x
  let py = y
  ctx.beginPath()
  ctx.moveTo(px, py)
  for (let i = 0; i < n; i++) {
    a += (rng() * 2 - 1) * CRACK_BEND
    px += Math.cos(a) * len / n
    py += Math.sin(a) * len / n
    ctx.lineTo(px, py)
    branch && i === n >> 1 && rng() < CRACK_BRANCH && crackBranch(ctx, rng, px, py, a, len)
  }
  ctx.stroke()
}
function crackBranch(ctx, rng, x, y, a, len) {
  ctx.stroke()
  crack(ctx, rng, x, y, a + (rng() < HALF ? 1 : -1) * CRACK_TILT, len * BRANCH_SHARE, false)
  ctx.beginPath()
  ctx.moveTo(x, y)
}
//
// The soil's tile (cave-soil-tile.js) at SOIL_SCALE, once per page.
//
function soilTile() {
  const block = Atlas.soilBlock()
  blockTile ??= SoilTile.create(block, Math.round(block.width * SOIL_SCALE))
  return blockTile
}
//
// The forest's buried elements lying in the soil (a few), kept apart,
// each tinted with the soil.
//
function paintElements(ctx, rng, box, outline) {
  const pictures = Atlas.elements()
  if (!pictures.length) return
  const soil = Atlas.soilColor()
  const placed = []
  const tries = Math.round(box.w * box.h / AREA_UNIT * ELEMENT_DENSITY)
  for (let i = 0; i < tries; i++) {
    const picture = pictures[Math.floor(rng() * pictures.length)]
    const k = Math.min(1, (ELEMENT_MIN + rng() * ELEMENT_RANGE) / Math.max(picture.width, picture.height))
    const e = { w: picture.width * k, h: picture.height * k, x: box.x1 + rng() * box.w, y: box.y1 + rng() * box.h }
    const r = Math.max(e.w, e.h) / 2
    if (!Outline.holdsDisc(outline, e.x, e.y, r) || placed.some(o => Math.hypot(o.x - e.x, o.y - e.y) < (o.r + r) * ELEMENT_CLOSEST)) continue
    placed.push({ x: e.x, y: e.y, r })
    const angle = (rng() * 2 - 1) * ELEMENT_TURN
    const flip = rng() < HALF
    drawElement(ctx, e, angle, flip, soilTintedPicture(picture, e.w, e.h, soil))
  }
}
//
// An element's picture at its drawn size in the soil's colour (see
// ELEMENT_MULTIPLY).
//
function soilTintedPicture(picture, w, h, soil) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = 'multiply'
  fillWith(ctx, [soil.r, soil.g, soil.b].map(v => BYTE_MAX + (v - BYTE_MAX) * ELEMENT_MULTIPLY))
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = ELEMENT_BLEND
  fillWith(ctx, [soil.r, soil.g, soil.b])
  return canvas
}
function fillWith(ctx, color) {
  ctx.fillStyle = `rgb(${color.map(Math.round).join(', ')})`
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
}
//
// A buried element's picture, tinted with the soil, drawn at its place
// (`e`), turned and mirrored.
//
function drawElement(ctx, e, angle, flip, img) {
  ctx.save()
  ctx.translate(e.x, e.y)
  ctx.rotate(angle)
  flip && ctx.scale(-1, 1)
  ctx.drawImage(img, -e.w / 2, -e.h / 2)
  ctx.restore()
}
//
// A buried stone as it stands in front of the roots: the box it may
// reach, and its soil's line.
//
function frontStone(stone) {
  const reach = Math.hypot(Atlas.widthAt(stone.name, stone.h), stone.h) * HALF
  return { stone, line: stone.y + stone.h * HALF - stone.h * stone.burial, x1: stone.x - reach, y1: stone.y - reach, x2: stone.x + reach, y2: stone.y + reach }
}
//
// Whether a stone is one of those that may stand in front of the roots, and
// whether it is seen well enough in the soil's picture (its top left at
// world ox, oy; see FRONT_STONE).
//
function isPicked(stone) {
  return stone.h >= FRONT_STONE && standsInFront(stone.x, stone.y, FRONT_STONES)
}
function standsOut({ data: px, width }, item, ox, oy) {
  const x1 = Math.round(item.x1 - ox)
  const y1 = Math.round(item.y1 - oy)
  const w = Math.ceil(item.x2 - item.x1)
  const h = Math.ceil(item.line - item.y1)
  const halves = [[], []]
  const round = []
  for (let y = 0; y < h; y += FRONT_STEP) {
    for (let x = 0; x < w; x += FRONT_STEP) {
      const i = ((y1 + y) * width + x1 + x) * RGBA
      if (!px[i + RGB]) continue
      Math.abs(x / w - HALF) < FRONT_CORE * HALF && Math.abs(y / h - HALF) < FRONT_CORE * HALF && halves[Math.round(x / w)].push(i)
      const isRim = x === 0 || x >= w - FRONT_STEP || y === 0
      isRim && round.push(i)
    }
  }
  const soil = middleOf(px, round)
  return halves.every(half => Math.hypot(...middleOf(px, half).map((v, c) => v - soil[c])) >= FRONT_CONTRAST)
}
//
// The middle value of each colour over some pixels (by their index in the
// data): a few of another colour among them do not shift it.
//
function middleOf(px, at) {
  return Array.from({ length: RGB }, (_, c) => at.map(i => px[i + c]).sort((a, b) => a - b)[at.length >> 1])
}
//
// Whether a mass painted over a stone's own covers any of it: its middle or
// its sides.
//
function isCovered({ stone, x1, x2 }, over) {
  return over.some(({ outline }) => [stone.x, (x1 + stone.x) * HALF, (x2 + stone.x) * HALF].some(x => Outline.holdsDisc(outline, x, stone.y, 0)))
}
function reaches(item, box) {
  return item.x2 > box.x1 && item.x1 < box.x2 && item.y2 > box.y1 && item.y1 < box.y2
}
//
// A stone standing in front of the roots cut out of their picture, over its
// soil's line.
//
function cutFront(ctx, item) {
  const { stone } = item
  ctx.save()
  ctx.beginPath()
  ctx.rect(item.x1, item.y1, item.x2 - item.x1, item.line - FRONT_LINE_IN - item.y1)
  ctx.clip()
  Atlas.drawPiece(ctx, stone.name, stone.x, stone.y + stone.h * HALF, stone.h, { flip: stone.flip, angle: stone.angle })
  ctx.restore()
}
//
// Clips drawing to what lies over the soil's top (GROUND_CUT_DY px under
// it) between x1 and x2, up to `top`.
//
function clipAboveGround(ctx, x1, x2, top, groundAt) {
  ctx.beginPath()
  ctx.moveTo(x1, top)
  ctx.lineTo(x2, top)
  for (let x = x2; x >= x1; x -= CUT_STEP) ctx.lineTo(x, groundAt(x) + GROUND_CUT_DY)
  ctx.closePath()
  ctx.clip()
}
//
// Edge pieces along a chain line, evenly spaced from end to end (none
// reaching past an end: on a chain shorter than a piece laid along it,
// only the piece's middle, as long as the chain), each turned to the line
// and maybe mirrored along it.
//
function paintEdgeChain(ctx, rng, edge) {
  const src = Atlas.piece(edge.name)
  if (!src || edge.pts.length < 2) return
  const alongX = EDGE_AXIS[edge.name] === 'x'
  const piece = (alongX ? src.width : src.height) * SOIL_SCALE
  const path = pathOf(edge.pts)
  const run = Math.max(0, path.length - piece)
  const n = Math.ceil(run / (piece * EDGE_STEP))
  const short = alongX && path.length < piece
  const w = short ? path.length / SOIL_SCALE : src.width
  for (let i = 0; i <= n; i++) {
    const at = pointAt(path, n ? piece / 2 + run * i / n : path.length / 2)
    const flip = rng() < 0.5
    const jitter = (rng() * 2 - 1) * EDGE_JITTER
    Atlas.drawSlice(ctx, edge.name, {
      u: (src.width - w) / 2,
      w,
      flip: alongX && flip,
      flipY: !alongX && flip,
      scale: SOIL_SCALE,
      angle: alongX ? at.angle : at.angle - Math.PI / 2,
      px: short ? w / 2 : edgePivotX(edge.name, src),
      py: edgePivotY(edge.name, src),
      x: at.x - Math.sin(at.angle) * jitter,
      y: at.y + Math.cos(at.angle) * jitter
    })
  }
}
function edgePivotX(name, src) {
  if (name === 'edgeL') return FACE_IN
  return name === 'edgeR' ? src.width - FACE_IN : src.width / 2
}
function edgePivotY(name, src) {
  if (name === 'edgeT') return FACE_IN
  return name === 'edgeB' ? src.height - FACE_IN : src.height / 2
}
//
// A corner piece with its outer corner on the point (turned by its angle,
// if it has one), only what of it lies inside its `keep` outline (if it
// has one): a turned piece's upright side leans out past the face it
// closes, a spike standing in the open.
//
function paintCorner(ctx, corner) {
  const src = Atlas.piece(corner.name)
  if (!src) return
  const right = corner.name === 'cornerTR' || corner.name === 'cornerBR'
  const bottom = corner.name === 'cornerBL' || corner.name === 'cornerBR'
  ctx.save()
  if (corner.keep) {
    ctx.beginPath()
    corner.keep.forEach(pt => ctx.lineTo(pt.x, pt.y))
    ctx.closePath()
    ctx.clip()
  }
  Atlas.drawSlice(ctx, corner.name, {
    u: 0,
    w: src.width,
    scale: SOIL_SCALE,
    angle: corner.angle ?? 0,
    px: right ? src.width - FACE_IN : FACE_IN,
    py: bottom ? src.height - FACE_IN : FACE_IN,
    x: corner.x,
    y: corner.y
  })
  ctx.restore()
}
//
// A polyline with its running length, for points along it.
//
function pathOf(pts) {
  const acc = [0]
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y))
  return { pts, acc, length: acc[acc.length - 1] }
}
function pointAt(path, d) {
  const i = Math.max(1, Math.min(path.pts.length - 1, path.acc.findIndex(a => a >= d)))
  const a = path.pts[i - 1]
  const b = path.pts[i]
  const seg = path.acc[i] - path.acc[i - 1]
  const u = seg ? Math.max(0, Math.min(1, (d - path.acc[i - 1]) / seg)) : 0
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, angle: Math.atan2(b.y - a.y, b.x - a.x) }
}
//
// The top: strips cut to about TOP_SEG each (their cut-off ends never
// used) and cross-faded where they meet, fading out at a free end over the
// corner piece there. Of TOP_TRIES cuts
// the one whose top best meets the strip before it over the cross-fade is
// taken (so the meeting leaves no step).
//
function paintTopBand(ctx, rng, top) {
  const len = Math.round(top.x2 - top.x1)
  const blend = Math.round(Math.min(TOP_BLEND, len * TOP_BLEND_SHARE))
  const n = Math.max(1, Math.ceil((len - blend) / (TOP_SEG - blend)))
  const segLen = Math.ceil((len + (n - 1) * blend) / n)
  let prev = null
  for (let i = 0; i < n; i++) {
    const tries = Array.from({ length: prev ? TOP_TRIES : 1 }, () => topCut(rng, segLen))
    const cut = prev ? tries.reduce((best, c) => (seamGap(prev, c, blend) < seamGap(prev, best, blend) ? c : best)) : tries[0]
    const strip = fadedTop(cut.name, cut.flip)
    drawTopSegment(ctx, strip, stripBase(cut.name), top, {
      x: Math.round(top.x1) + i * (segLen - blend),
      u: cut.u,
      len: segLen,
      blend: i ? blend : 0,
      lift: prev ? Math.min(0, cutTop(prev, prev.u + prev.segLen - TOP_COL) - cutTop(cut, cut.u + blend)) : 0,
      fadeIn: i === 0 && top.fadeL,
      fadeOut: i === n - 1 && top.fadeR
    })
    prev = cut
  }
}
//
// A top strip (scaled, mirrored or not) with its lower part faded out
// (see TOP_KEEP), once per page.
//
function fadedTop(name, flip) {
  const key = `${name}|${flip}`
  if (topsFaded.has(key)) return topsFaded.get(key)
  const src = Atlas.scaledPiece(name, SOIL_SCALE, flip)
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(src, 0, 0)
  const low = ctx.createLinearGradient(0, src.height * TOP_KEEP, 0, src.height * TOP_GONE)
  low.addColorStop(0, COLORS.shade)
  low.addColorStop(1, hexAlpha(COLORS.shade, 0))
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = low
  ctx.fillRect(0, src.height * TOP_KEEP, src.width, src.height * (1 - TOP_KEEP))
  topsFaded.set(key, canvas)
  return canvas
}
//
// A random cut of a strip for one segment: which strip, mirrored or not,
// its first column (clear of the strip's cut-off ends).
//
function topCut(rng, segLen) {
  const name = Atlas.TOPS[Math.floor(rng() * Atlas.TOPS.length)]
  const flip = rng() < 0.5
  const width = Atlas.scaledPiece(name, SOIL_SCALE, flip).width
  const free = width - TOP_END_W * 2 - segLen
  return { name, flip, width, u: TOP_END_W + Math.floor(rng() * Math.max(0, free)), segLen }
}
//
// How far apart two cuts' tops run over the cross-fade (mean px, each
// over its own base line).
//
function seamGap(a, b, blend) {
  let sum = 0
  for (let c = 0; c < blend; c += TOP_COL) sum += Math.abs(cutTop(a, a.u + a.segLen - blend + c) - cutTop(b, b.u + c))
  return sum / Math.max(1, blend / TOP_COL)
}
//
// A cut's top at a column of its scaled strip, over the strip's base line.
//
function cutTop(cut, col) {
  const top = Atlas.profile(cut.name).top
  const sheetCol = Math.round((cut.flip ? cut.width - 1 - col : col) / SOIL_SCALE)
  const y = top[Math.max(0, Math.min(top.length - 1, sheetCol))]
  return (Number.isNaN(y) ? 0 : y) * SOIL_SCALE - stripBase(cut.name)
}
//
// One cut of a strip, a column at a time, each column on the line; its
// first `blend` px fade in over the strip before it (lifted by `lift` px
// at the blend's end, easing back after it), and it fades in / out over
// TOP_END_FADE px at a free end.
//
function drawTopSegment(ctx, strip, base, top, seg) {
  ctx.save()
  for (let c = 0; c < seg.len; c += TOP_COL) {
    const x = seg.x + c
    const w = Math.min(TOP_COL, seg.len - c, strip.width - seg.u - c)
    if (w <= 0) break
    const blend = seg.blend ? Math.min(1, c / seg.blend) : 1
    const fadeIn = seg.fadeIn ? Math.min(1, c / TOP_END_FADE) : 1
    const fadeOut = seg.fadeOut ? Math.min(1, (seg.len - c) / TOP_END_FADE) : 1
    ctx.globalAlpha = blend * fadeIn * fadeOut
    ctx.drawImage(strip, seg.u + c, 0, w, strip.height, x, Math.round(top.at(x + w / 2) - base + rejoinLift(seg, c)), w, strip.height)
  }
  ctx.restore()
}
//
// How far a column of a segment is lifted to meet the strip before it:
// rising to `lift` over the blend, easing back to none over TOP_REJOIN px.
//
function rejoinLift(seg, c) {
  if (!seg.lift) return 0
  if (c <= seg.blend) return seg.lift * (seg.blend ? c / seg.blend : 1)
  const u = Math.min(1, (c - seg.blend) / TOP_REJOIN)
  return seg.lift * (1 - u * u * (3 - 2 * u))
}
//
// A strip's base line (its top's median over its middle, scaled): the
// row that runs on the body's top line.
//
function stripBase(name) {
  if (baselines.has(name)) return baselines.get(name)
  const top = Atlas.profile(name).top
  const ys = []
  for (let i = Math.floor(top.length * TOP_BASE_FROM); i < top.length * TOP_BASE_TO; i++) Number.isNaN(top[i]) || ys.push(top[i])
  ys.sort((a, b) => a - b)
  const base = (ys[Math.floor(ys.length / 2)] ?? 0) * SOIL_SCALE
  baselines.set(name, base)
  return base
}
//
// A slope piece on a run of the top: its high rounded end at the run's
// high end, turned so its top follows the run.
//
function paintSlope(ctx, top, run) {
  const y1 = top.at(run.x1)
  const y2 = top.at(run.x2)
  const rising = y2 < y1
  const name = rising ? 'slopeUp' : 'slopeDown'
  const src = Atlas.piece(name)
  if (!src) return
  const fit = slopeOf(name, src, rising)
  Atlas.drawSlice(ctx, name, {
    src: fadedSlope(name, src, rising),
    u: 0,
    w: src.width,
    scale: SOIL_SCALE,
    angle: Math.atan2(y2 - y1, run.x2 - run.x1) - fit.angle,
    px: fit.endX,
    py: fit.endY,
    x: rising ? run.x2 : run.x1,
    y: rising ? y2 : y1
  })
}
//
// A slope piece faded out toward its low end and its lower part (see
// SLOPE_KEEP), once per page.
//
function fadedSlope(name, src, rising) {
  if (slopesFaded.has(name)) return slopesFaded.get(name)
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(src, 0, 0)
  const fade = src.width * SLOPE_FADE
  const from = rising ? 0 : src.width
  const g = ctx.createLinearGradient(from, 0, rising ? fade : src.width - fade, 0)
  g.addColorStop(0, hexAlpha(COLORS.shade, 0))
  g.addColorStop(1, COLORS.shade)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = g
  ctx.fillRect(rising ? 0 : src.width - fade, 0, fade, src.height)
  const low = ctx.createLinearGradient(0, src.height * SLOPE_KEEP, 0, src.height * SLOPE_GONE)
  low.addColorStop(0, COLORS.shade)
  low.addColorStop(1, hexAlpha(COLORS.shade, 0))
  ctx.fillStyle = low
  ctx.fillRect(0, src.height * SLOPE_KEEP, src.width, src.height * (1 - SLOPE_KEEP))
  slopesFaded.set(name, canvas)
  return canvas
}
//
// A slope piece's top: the angle of the chord between its points
// SLOPE_END_IN in from either end, and its high point (the pivot).
//
function slopeOf(name, src, rising) {
  if (slopeFits.has(name)) return slopeFits.get(name)
  const top = Atlas.profile(name).top
  const left = SLOPE_END_IN
  const right = src.width - SLOPE_END_IN
  const yl = topNear(top, left)
  const yr = topNear(top, right)
  const fit = { angle: Math.atan2(yr - yl, right - left), endX: rising ? right : left, endY: rising ? yr : yl }
  slopeFits.set(name, fit)
  return fit
}
//
// A profile's top at a column, or the nearest column that has one.
//
function topNear(top, col) {
  for (let d = 0; d < top.length; d++) {
    if (!Number.isNaN(top[col + d])) return top[col + d]
    if (!Number.isNaN(top[col - d])) return top[col - d]
  }
  return 0
}
//
// Everything painted cut to an outline.
//
function clipTo(ctx, poly) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-in'
  tracePoly(ctx, poly)
  ctx.fillStyle = COLORS.shade
  ctx.fill()
  ctx.restore()
}
//
// Everything painted inside an outline cleared.
//
function cutOut(ctx, poly) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  tracePoly(ctx, poly)
  ctx.fillStyle = COLORS.shade
  ctx.fill()
  ctx.restore()
}
//
// A body's hazy fades cut away and its loose specks cleared (see HAZE_LO);
// its pixels come back.
//
function hardenEdges(ctx, w, h) {
  const image = ctx.getImageData(0, 0, w, h)
  const data = image.data
  for (let i = 3; i < data.length; i += RGBA) data[i] = HAZE_REMAP[data[i]]
  Islands.clear(data, w, h, { solid: ISLAND_ALPHA, most: ISLAND_MIN - 1, stride: RGBA, offset: ALPHA_OFFSET })
  ctx.putImageData(image, 0, 0)
  return image
}
//
// The body faded out across a rect: gone at its x1, whole at its x2.
//
function fadeAlong(ctx, fade) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = FADE_WIPE
  ctx.strokeStyle = COLORS.shade
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (let i = 0; i < FADE_STROKES; i++) {
    ctx.lineWidth = fade.width * 2 * (1 - (1 - FADE_LEAST) * i / (FADE_STROKES - 1))
    ctx.beginPath()
    fade.pts.forEach((pt, j) => (j ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)))
    ctx.stroke()
  }
  ctx.restore()
}
function featherOut(ctx, f) {
  const g = ctx.createLinearGradient(f.x1, 0, f.x2, 0)
  g.addColorStop(0, hexAlpha(COLORS.shade, 1))
  g.addColorStop(1, hexAlpha(COLORS.shade, 0))
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = g
  ctx.fillRect(f.x1, f.y1, f.x2 - f.x1, f.y2 - f.y1)
  ctx.restore()
}
function tracePoly(ctx, poly) {
  ctx.beginPath()
  ctx.moveTo(poly[0].x, poly[0].y)
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y)
  ctx.closePath()
}
function hexAlpha(hex, alpha) {
  return hex + Math.round(alpha * BYTE_MAX).toString(HEX_RADIX).padStart(2, '0')
}
function crowds(grid, stone, closest) {
  const cx = Math.floor(stone.x / GRID_CELL)
  const cy = Math.floor(stone.y / GRID_CELL)
  for (let gx = cx - GRID_REACH; gx <= cx + GRID_REACH; gx++) {
    for (let gy = cy - GRID_REACH; gy <= cy + GRID_REACH; gy++) {
      const cell = grid.get(`${gx},${gy}`)
      if (cell && cell.some(o => Math.hypot(o.x - stone.x, o.y - stone.y) < (o.r + stone.r) * closest)) return true
    }
  }
  return false
}
function addToGrid(grid, stone) {
  const key = `${Math.floor(stone.x / GRID_CELL)},${Math.floor(stone.y / GRID_CELL)}`
  grid.has(key) || grid.set(key, [])
  grid.get(key).push(stone)
}
//
// Shade over everything painted in the layer, deepening toward its
// bottom.
//
function paintShade(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(SHADE_FROM, hexAlpha(COLORS.shade, 0))
  g.addColorStop(1, COLORS.shade)
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = TINT_ALPHA
  ctx.fillStyle = COLORS.shade
  ctx.fillRect(x, y, w, h)
  ctx.globalAlpha = SHADE_ALPHA
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)
  ctx.restore()
}
