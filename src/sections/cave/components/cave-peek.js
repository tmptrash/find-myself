import { getRGB } from '../../../utils/helper.js'
import * as Water from '../../../components/water.js'
import { noise1 } from '../../../utils/value-noise.js'
import * as DistanceField from '../../../utils/distance-field.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as SoilEdge from '../../forest/utils/forest-soil-edge.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Backdrop from '../utils/cave-backdrop.js'
import * as CaveLake from '../utils/cave-lake.js'
import * as Glow from '../utils/cave-glow.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
import * as Scene from '../utils/cave-scene.js'
import * as SoilDetail from '../utils/cave-soil-detail.js'
import * as Surface from '../utils/cave-surface.js'
import { LANTERN_H, LANTERN_PIECE, footYOn } from './cave-lantern.js'
//
// A glimpse of the cave from the forest: when the eye-flower's roots have
// torn the ground open, the cave's start lies under their tunnel — the
// roots' hole in the ceiling, the room below it, the earth ledge with its
// moss, the dim lantern mushroom — already there while he is dragged down
// toward it; the tunnel's floor then gives way and he drops onto the
// ledge right where the cave level starts him. It is the level's own
// picture (the same painters, its lake filled with still water), cut out
// of the forest's earth along the cave's own shape — its hall running on
// to the right and down to its lake, as the level itself has it — and
// baked once per live k. Nothing of it is drawn before show().
//
const SPRITE = 'cave0-peek-v8'
const GRAIN_SEED = 9500
const HALF = 0.5
//
// The cave rect painted (cave coordinates: from left of the hall's left
// wall to far along its lake, from over the hole down under the lake's
// bed), baked as tiles TILE_W px wide (no texture wider than a phone
// takes). The hollow cut from it is the cave's own open space there — its
// air and its lake's water, read every CELL px (Surface.isOpenAir,
// Ground.waterColumns) — with RIM px of the cave's own earth left round
// it (its floor, its walls) — RIM px, more or less by RIM_VARY (value
// noise of three sizes, px high and px long each, running each its own
// slant across the picture: no two stretches of the edge alike), never
// under RIM_LEAST px — under a roof of the
// forest's earth: the hall's real ceiling lies far over the forest's own
// lake, so the hollow's top is a line ROOF.up px over the hole by it
// (the real ceiling with the hole under that), falling ROOF.fall px a px
// to the right from ROOF.from px past the hole on, ROOF.most px at the
// most — the cave runs down and right —, ROOF.dip.more px lower still
// under the burrow of the forest's shore tree (from dip.from to dip.to px
// past the hole, eased over dip.ease px at either end: the burrow's floor
// hangs under the hole's own height there), and ragged by ROOF.rough (px
// high, px long each: value noise of four sizes laid over one another,
// from long swells to small notches — no stretch of it a straight line,
// its level run past ROOF.most too), only ever down from that line (the
// picture's top lies just over it: no straight cut of the picture's own
// top in it) and all of them together less than ROOF.up (it never comes
// down to the hole's lip). Its edge is an underside of the cave's grounds
// like any other there (forest-soil-edge.js: crumbly soil, moss), the soil
// over it ROOF_SOIL px deep. All that earth round the hollow — the roof's,
// the walls', the floor's — runs out softly into the forest's own, over
// RIM_SOFT px: it is one soil.
//
const RECT = { x1: Layout.ENTRY_X - 250, y1: Layout.ENTRY_Y - 130, x2: Layout.ENTRY_X + 1798, y2: Layout.ENTRY_Y + 698 }
const TILE_W = 1024
const CELL = 4
const RIM = 34
const RIM_LEAST = 6
const RIM_VARY = [{ amp: 11, len: 74, seed: 23, slant: 0.6 }, { amp: 6, len: 23, seed: 61, slant: -0.8 }, { amp: 3, len: 9, seed: 44, slant: 1.3 }]
const ROOF = { up: 62, fall: 0.19, most: 230, from: 80, dip: { from: 400, to: 1080, more: 120, ease: 140 }, rough: [{ amp: 24, len: 170, seed: 17 }, { amp: 15, len: 61, seed: 31 }, { amp: 9, len: 23, seed: 87 }, { amp: 4, len: 9, seed: 53 }] }
const ROOF_SEED = 9511
const ROOF_SOIL = 60
const ROOF_UNDER = 10
const RIM_SOFT = 26
const OPAQUE = 255
const RGBA = 4
//
// The lake's still water in the picture: the lake's own (its columns,
// colours and look: Water.paintStill), at rest.
//
//
// The camera may go down for it as far as CAMERA_BOTTOM px under the hole
// (bottomY: a little under the ledge he lands on).
//
const CAMERA_BOTTOM = 328
//
// The dry mushroom stands dim in it.
//
const LANTERN_SHADE = 0.4
//
// Glows inside the hollow: daylight from the roots' hole (cave x, y,
// radius, opacity, colour key).
//
const GLOWS = [
  { x: Layout.ENTRY_X, y: Layout.ENTRY_Y + 30, r: 110, opacity: 0.35, color: 'rootLight' }
]
//
// The picture is kept between visits in a store of its own (bake-cache.js:
// BAKE_SCOPE; its tiles TILE_BAKE-i, and where the hero lands START_BAKE):
// painted anew on every visit of the forest it built every soil layer of
// the cave — a hundred MB of canvases and seconds of the forest's loading
// for this one glimpse.
//
const BAKE_SCOPE = 'cave0-peek-2'
const TILE_BAKE = 'tile-'
const START_BAKE = 'start'
const bakedFor = new WeakSet()
let start = null

/**
 * Creates the glimpse with the cave's hole at a forest point (the root
 * tunnel's end), baking it if this k has not yet.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - Forest X of the cave's hole
 * @param {number} cfg.y - Forest Y of the cave's hole (its lower lip)
 * @returns {Object} Peek instance
 */
export function create(cfg) {
  const { k, x, y } = cfg
  bake(k)
  Glow.create(k)
  return {
    k,
    ready: bakedFor.has(k),
    ox: x - Layout.ENTRY_X,
    oy: y - Layout.ENTRY_Y,
    start: start ?? startPose(),
    shown: false,
    at: k.vec2(0, 0),
    glows: GLOWS.map(g => ({ ...g, rgb: getRGB(k, CAVE_CFG.colors[g.color]) }))
  }
}

/**
 * Bakes the glimpse ahead of time (level setup), so the grab never stalls
 * on it.
 * @param {Object} k - Kaplay instance
 */
export function prewarm(k) {
  bake(k)
}

/**
 * Opens the picture's store (see BAKE_SCOPE): what was kept there is read
 * in. Await it before the picture is baked (prewarm, create).
 * @returns {Promise<void>}
 */
export function load() {
  return BakeCache.open(BAKE_SCOPE)
}

/**
 * Shows the glimpse at once (from the moment the roots tear the ground
 * open, so the cave is there under the tunnel all the way down).
 * @param {Object} inst - Peek instance
 */
export function show(inst) {
  inst.shown = true
}

/**
 * Forest X where the hero lands on the cave ledge: the spot the cave level
 * starts him at.
 * @param {Object} inst - Peek instance
 * @returns {number}
 */
export function landingX(inst) {
  return inst.start.x + inst.ox
}

/**
 * Forest Y of the ledge's walking line at the landing spot (his feet).
 * @param {Object} inst - Peek instance
 * @returns {number}
 */
export function landingY(inst) {
  return inst.start.y + Layout.HERO_FEET_DY + inst.oy
}

/**
 * Forest Y of the hollow's bottom edge (for the camera).
 * @param {Object} inst - Peek instance
 * @returns {number}
 */
export function bottomY(inst) {
  return Layout.ENTRY_Y + CAMERA_BOTTOM + inst.oy
}

/**
 * Draws the hollow, then its glows (additive).
 * @param {Object} inst - Peek instance
 */
export function onDraw(inst) {
  if (!inst.shown || !inst.ready) return
  const k = inst.k
  for (let i = 0; i * TILE_W < RECT.x2 - RECT.x1; i++) {
    inst.at.x = RECT.x1 + i * TILE_W + inst.ox
    inst.at.y = RECT.y1 + inst.oy
    k.drawSprite({ sprite: tileName(i), pos: inst.at })
  }
  inst.glows.forEach(g => Glow.drawGlow(k, g.x + inst.ox, g.y + inst.oy, g.r, g.rgb, g.opacity))
}
//
// The cave picture over the rect — its lake's water, the dim lantern —
// cut to the hollow, the crust of lumps round it; grain once; loaded as
// tiles.
//
function bake(k) {
  if (bakedFor.has(k)) return
  if (!loadKept(k) && !paintAnew(k)) return
  bakedFor.add(k)
  BakeCache.release(BAKE_SCOPE)
  BakeCache.save(BAKE_SCOPE)
}
//
// The picture as kept on an earlier visit, loaded (false: not kept whole).
//
function loadKept(k) {
  const count = Math.ceil((RECT.x2 - RECT.x1) / TILE_W)
  const pose = BakeCache.json(BAKE_SCOPE, START_BAKE)
  const tiles = pose ? Array.from({ length: count }, (_, i) => BakeCache.image(BAKE_SCOPE, TILE_BAKE + i)) : []
  if (!pose || tiles.some(tile => !tile)) return false
  tiles.forEach((tile, i) => {
    k.loadSprite(tileName(i), tile)
    BakeCache.freeCanvas(tile)
  })
  start = pose
  return true
}
//
// Where the hero lands in the picture: standing on the cave's start.
//
function startPose() {
  return Ground.standPoseOn(Layout.PLATFORMS.find(p => p.id === Layout.START_PLATFORM), Layout.ENTRY_X)
}
//
// The picture painted, loaded and kept (false: the cave's art is not in).
//
function paintAnew(k) {
  if (!Atlas.isLoaded()) return false
  const w = RECT.x2 - RECT.x1
  const h = RECT.y2 - RECT.y1
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.translate(-RECT.x1, -RECT.y1)
  Backdrop.paintBackdrop(ctx, RECT)
  Backdrop.release()
  paintTerrainOver(ctx)
  paintWater(ctx)
  paintRoof(ctx)
  Atlas.drawPiece(ctx, LANTERN_PIECE, Layout.LANTERN.x, footYOn(Layout.PLATFORMS.find(p => p.id === Layout.LANTERN.on), Layout.LANTERN.x), LANTERN_H, {
    shade: CAVE_CFG.colors.frame,
    shadeAmount: LANTERN_SHADE
  })
  const mask = hollowMask()
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(mask, RECT.x1, RECT.y1, w, h)
  ctx.globalCompositeOperation = 'source-over'
  mask.width = 0
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  for (let i = 0; i * TILE_W < w; i++) {
    const tile = document.createElement('canvas')
    tile.width = Math.min(TILE_W, w - i * TILE_W)
    tile.height = h
    tile.getContext('2d').drawImage(canvas, -i * TILE_W, 0)
    k.loadSprite(tileName(i), tile)
    BakeCache.keepImage(BAKE_SCOPE, TILE_BAKE + i, tile, true)
  }
  canvas.width = 0
  canvas.height = 0
  start = startPose()
  BakeCache.keepJson(BAKE_SCOPE, START_BAKE, { x: start.x, y: start.y })
  Scene.releaseBakeInputs()
  return true
}
function tileName(i) {
  return `${SPRITE}-${i}`
}
//
// The terrain laid over the backdrop from a canvas of its own: its ground
// loses its light as it is painted (CFG.visual.groundDarkening), and
// the backdrop under it, which keeps its own, must not lose it too.
//
function paintTerrainOver(ctx) {
  const terrain = document.createElement('canvas')
  terrain.width = RECT.x2 - RECT.x1
  terrain.height = RECT.y2 - RECT.y1
  const terrainCtx = terrain.getContext('2d')
  terrainCtx.translate(-RECT.x1, -RECT.y1)
  Scene.paintTerrain(terrainCtx, RECT)
  ctx.drawImage(terrain, RECT.x1, RECT.y1)
  terrain.width = 0
  terrain.height = 0
}
//
// The lake's water at rest, as the level's own lake looks.
//
function paintWater(ctx) {
  const W = CAVE_CFG.water
  Water.paintStill(ctx, { columns: CaveLake.bowl(), surfaceY: Layout.LAKE_SURFACE_Y, palette: { water: W.water, paint: W.paint }, tune: W.tune })
}
//
// The roof (see ROOF): the soil over its line, down to the lowest of it. Where
// the cave's own ground goes on under the line there is no edge.
//
function paintRoof(ctx) {
  const lows = Float32Array.from({ length: RECT.x2 - RECT.x1 }, (_, i) => roofAt(RECT.x1 + i))
  const box = { x1: RECT.x1, y1: RECT.y1, x2: RECT.x2, y2: Math.ceil(Math.max(...lows)) + ROOF_SOIL }
  const open = lows.map((y, i) => (Surface.isOpenAir(RECT.x1 + i, y + ROOF_UNDER, 0) ? 1 : 0))
  const canvas = SoilEdge.paint({
    box,
    openAt: (x, y) => SoilEdge.openBy(lows[x - box.x1] - y + SoilEdge.tornBy(x, y)),
    paintEdges: layer => SoilDetail.paintEdge(layer, { line: lows, open, way: -1 }, ROOF_SEED)
  })
  const roof = canvas.getContext('2d')
  roof.setTransform(1, 0, 0, 1, 0, 0)
  lows.forEach((y, i) => open[i] || roof.clearRect(i, y - box.y1 - ROOF_UNDER, 1, canvas.height))
  ctx.drawImage(canvas, box.x1, box.y1)
  canvas.width = 0
}
//
// The hollow as a mask, a px of it CELL px of the picture (see RECT): the
// cave's open space under the roof and the earth round it (rimAt: its own
// width there, how far a cell lies from the open space by a chamfer
// distance over the cells), running out over RIM_SOFT px.
//
function hollowMask() {
  const cw = Math.ceil((RECT.x2 - RECT.x1) / CELL)
  const ch = Math.ceil((RECT.y2 - RECT.y1) / CELL)
  const water = Ground.waterColumns()
  const far = new Float32Array(cw * ch)
  for (let cx = 0; cx < cw; cx++) {
    const x = RECT.x1 + (cx + HALF) * CELL
    const roof = roofAt(x)
    for (let cy = 0; cy < ch; cy++) {
      const y = RECT.y1 + (cy + HALF) * CELL
      far[cy * cw + cx] = y > roof && (Surface.isOpenAir(x, y, 0) || isWater(water, x, y)) ? 0 : Infinity
    }
  }
  DistanceField.spread(far, cw, ch)
  const mask = document.createElement('canvas')
  mask.width = cw
  mask.height = ch
  const mctx = mask.getContext('2d')
  const image = mctx.createImageData(cw, ch)
  for (let i = 0; i < far.length; i++) {
    const x = RECT.x1 + (i % cw + HALF) * CELL
    const y = RECT.y1 + (Math.floor(i / cw) + HALF) * CELL
    image.data[i * RGBA + RGBA - 1] = Math.max(0, Math.min(1, (rimAt(x, y) + RIM_SOFT - far[i] * CELL) / RIM_SOFT)) * OPAQUE
  }
  mctx.putImageData(image, 0, 0)
  return mask
}
//
// The rim's width at a cave point (see RIM_VARY).
//
function rimAt(x, y) {
  const vary = RIM_VARY.reduce((sum, wave) => sum + ragged(x + y * wave.slant, wave), 0)
  return Math.max(RIM_LEAST, RIM + vary)
}
//
// One wave of value noise along a line at a px point: -amp … amp, a
// lattice step every len px.
//
function ragged(v, wave) {
  return (noise1(v / wave.len, wave.seed) * 2 - 1) * wave.amp
}
//
// Whether a cave point lies in the lake's water.
//
function isWater(water, x, y) {
  const i = Math.round(x) - water.x0
  return y >= water.tops[i] && y <= water.beds[i]
}
//
// The roof's line at a cave X (see ROOF): its fall to the right, its dip
// under the burrow, its roughness.
//
function roofAt(x) {
  const past = x - Layout.ENTRY_X
  const dip = ROOF.dip
  const under = Math.max(0, Math.min(1, (past - dip.from) / dip.ease, (dip.to - past) / dip.ease))
  const rough = Math.abs(ROOF.rough.reduce((sum, wave) => sum + ragged(x, wave), 0))
  return Layout.ENTRY_Y - ROOF.up + Math.min(ROOF.most, Math.max(0, past - ROOF.from) * ROOF.fall) + dip.more * under * under * (3 - 2 * under) + rough
}
