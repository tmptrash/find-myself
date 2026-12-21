import { getRGB } from '../../../utils/helper.js'
import * as Water from '../../../components/water.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { noise1 } from '../../../utils/value-noise.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Backdrop from '../utils/cave-backdrop.js'
import * as CaveLake from '../utils/cave-lake.js'
import * as Glow from '../utils/cave-glow.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
import * as Scene from '../utils/cave-scene.js'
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
const SPRITE = 'cave0-peek-v6'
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
// down to the hole's lip). Round all
// of the hollow — its roof, its walls,
// its floor, the way in at its top left too — lies a crumbly rim of
// earth as round that burrow (CRUST; CAVE_CFG.peek): at every px cell of
// its edge a round of the rim's body CRUST.r..+range px round CRUST.out
// px out into the earth (one band, its inner side ragged), and lumps over
// it (CRUST.lumps a cell on the average) up to CRUST.deep px out,
// CRUST.lump..+range px round, each shaded round from its lit top left
// (CRUST.lit of its radius off its middle) to its dark rim — those
// farthest out stand out of the band: its outer side lumpy. No drawn
// line round any of it.
//
const RECT = { x1: Layout.ENTRY_X - 250, y1: Layout.ENTRY_Y - 70, x2: Layout.ENTRY_X + 1798, y2: Layout.ENTRY_Y + 698 }
const TILE_W = 1024
const CELL = 4
const RIM = 24
const RIM_LEAST = 6
const RIM_VARY = [{ amp: 11, len: 74, seed: 23, slant: 0.6 }, { amp: 6, len: 23, seed: 61, slant: -0.8 }, { amp: 3, len: 9, seed: 44, slant: 1.3 }]
const DIAGONAL = Math.SQRT2
const ROOF = { up: 62, fall: 0.19, most: 230, from: 80, dip: { from: 400, to: 1080, more: 120, ease: 140 }, rough: [{ amp: 24, len: 170, seed: 17 }, { amp: 15, len: 61, seed: 31 }, { amp: 9, len: 23, seed: 87 }, { amp: 4, len: 9, seed: 53 }] }
const CRUST = { r: 5.5, range: 3, out: 5, lumps: 2.4, deep: 11, lump: 1.3, range2: 2.2, lit: 0.4, seed: 9511 }
const EDGE_ALPHA = 128
const RGBA = 4
const SOLID = '#000000'
const NEIGHBOURS = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]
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
const BAKE_SCOPE = 'cave0-peek'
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
  Atlas.drawPiece(ctx, LANTERN_PIECE, Layout.LANTERN.x, footYOn(Layout.PLATFORMS.find(p => p.id === Layout.LANTERN.on), Layout.LANTERN.x), LANTERN_H, {
    shade: CAVE_CFG.colors.frame,
    shadeAmount: LANTERN_SHADE
  })
  const mask = hollowMask()
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(mask, RECT.x1, RECT.y1, w, h)
  ctx.globalCompositeOperation = 'source-over'
  paintRim(ctx, mask)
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
// The hollow as a mask, a px of it CELL px of the picture (see RECT): the
// cave's open space and every cell within its rim of it (rimAt: its own
// width there, how far a cell lies from the open space by a chamfer
// distance over the cells), less what lies over the roof.
//
function hollowMask() {
  const cw = Math.ceil((RECT.x2 - RECT.x1) / CELL)
  const ch = Math.ceil((RECT.y2 - RECT.y1) / CELL)
  const water = Ground.waterColumns()
  const far = new Float32Array(cw * ch)
  for (let cy = 0; cy < ch; cy++) {
    const y = RECT.y1 + (cy + HALF) * CELL
    for (let cx = 0; cx < cw; cx++) {
      const x = RECT.x1 + (cx + HALF) * CELL
      far[cy * cw + cx] = Surface.isOpenAir(x, y, 0) || isWater(water, x, y) ? 0 : Infinity
    }
  }
  chamfer(far, cw, ch)
  const mask = document.createElement('canvas')
  mask.width = cw
  mask.height = ch
  const mctx = mask.getContext('2d')
  mctx.fillStyle = SOLID
  for (let cx = 0; cx < cw; cx++) {
    const x = RECT.x1 + (cx + HALF) * CELL
    const roof = roofAt(x)
    for (let cy = 0; cy < ch; cy++) {
      const y = RECT.y1 + (cy + HALF) * CELL
      y > roof && far[cy * cw + cx] * CELL <= rimAt(x, y) && mctx.fillRect(cx, cy, 1, 1)
    }
  }
  return mask
}
//
// Every cell's distance (in cells) to the nearest open one, two passes of
// a chamfer (1 straight, DIAGONAL across) over the grid.
//
function chamfer(far, cw, ch) {
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      const i = cy * cw + cx
      cx > 0 && (far[i] = Math.min(far[i], far[i - 1] + 1))
      cy > 0 && (far[i] = Math.min(far[i], far[i - cw] + 1))
      cx > 0 && cy > 0 && (far[i] = Math.min(far[i], far[i - cw - 1] + DIAGONAL))
      cx < cw - 1 && cy > 0 && (far[i] = Math.min(far[i], far[i - cw + 1] + DIAGONAL))
    }
  }
  for (let cy = ch - 1; cy >= 0; cy--) {
    for (let cx = cw - 1; cx >= 0; cx--) {
      const i = cy * cw + cx
      cx < cw - 1 && (far[i] = Math.min(far[i], far[i + 1] + 1))
      cy < ch - 1 && (far[i] = Math.min(far[i], far[i + cw] + 1))
      cx < cw - 1 && cy < ch - 1 && (far[i] = Math.min(far[i], far[i + cw + 1] + DIAGONAL))
      cx > 0 && cy < ch - 1 && (far[i] = Math.min(far[i], far[i + cw - 1] + DIAGONAL))
    }
  }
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
// The crumbly rim round the hollow (see CRUST): at every cell of the
// mask's edge (none along the picture's own sides: the cave runs on
// there) its body, then its lumps over all of it.
//
function paintRim(ctx, mask) {
  const rng = createSeededRandom(CRUST.seed)
  const edges = []
  const { width: cw, height: ch } = mask
  const px = mask.getContext('2d').getImageData(0, 0, cw, ch).data
  for (let cy = 1; cy < ch - 1; cy++) {
    for (let cx = 1; cx < cw - 1; cx++) {
      const out = outwardAt(px, cw, cx, cy)
      out && edges.push({ x: RECT.x1 + (cx + HALF) * CELL, y: RECT.y1 + (cy + HALF) * CELL, nx: out.x, ny: out.y })
    }
  }
  ctx.fillStyle = CAVE_CFG.peek.rimDark
  edges.forEach(e => fillDisc(ctx, e.x + e.nx * CRUST.out, e.y + e.ny * CRUST.out, CRUST.r + rng() * CRUST.range))
  edges.forEach(e => paintLumps(ctx, rng, e))
}
//
// The lumps over the rim at an edge cell (see CRUST.lumps): each out into
// the earth, shaded round from its lit top left.
//
function paintLumps(ctx, rng, e) {
  for (let n = rng() * CRUST.lumps * 2; n >= 1; n--) {
    const deep = rng() * CRUST.deep
    const side = (rng() * 2 - 1) * CELL
    const x = e.x + e.nx * deep - e.ny * side
    const y = e.y + e.ny * deep + e.nx * side
    const r = CRUST.lump + rng() * CRUST.range2
    const shade = ctx.createRadialGradient(x - r * CRUST.lit, y - r * CRUST.lit, 0, x, y, r)
    shade.addColorStop(0, CAVE_CFG.peek.rimLight)
    shade.addColorStop(HALF, CAVE_CFG.peek.rim)
    shade.addColorStop(1, CAVE_CFG.peek.rimDark)
    ctx.fillStyle = shade
    fillDisc(ctx, x, y, r)
  }
}
//
// The way out of the hollow at a mask cell on its edge (in the hollow, a
// neighbour out of it): toward its neighbours out of it, as one unit
// vector — null for a cell off the edge.
//
function outwardAt(px, cw, cx, cy) {
  const at = (cy * cw + cx) * RGBA + RGBA - 1
  if (px[at] < EDGE_ALPHA) return null
  let x = 0
  let y = 0
  for (const [dx, dy] of NEIGHBOURS) {
    if (px[at + (dy * cw + dx) * RGBA] >= EDGE_ALPHA) continue
    x += dx
    y += dy
  }
  const len = Math.hypot(x, y)
  return len > 0 ? { x: x / len, y: y / len } : null
}
function fillDisc(ctx, x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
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
