import { CFG } from '../../../cfg.js'
import * as GroundDarkening from '../../../utils/ground-darkening.js'
import { parseHex } from '../../../utils/helper.js'
import { seamValueNoise } from '../../forest/utils/forest-soil-seam.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Burrow from './cave-burrow.js'
import * as Moss from './cave-moss.js'
import * as Sedge from './cave-sedge.js'
import * as SoilRoots from './cave-soil-roots.js'
import * as Earth from './cave-earth.js'
import * as Platform from './cave-platform.js'
import * as Plants from './cave-plants.js'
import * as LakeBed from './cave-lake-bed.js'
import * as Layout from './cave-layout.js'
import * as Ground from './cave-ground.js'
//
// Earth runs this far past the world edges (and above / below it).
//
const ART_PAD = 40
//
// How far past a tile its ground is painted (what reaches in from outside).
//
const GROUND_PAD = 40
const OUTLINE_STEP = 8
const CORNER_SPAN = 50
//
// A ceiling mass's corner piece by the roots' hole shows no further out
// than the hole's wandering side — CORNER_OUT px past it at the corner,
// less and less up over CORNER_FADE px (its rounded foot whole, its
// upright arm's tip no sliver standing out of the side) — CORNER_REACH px
// up and down from its corner (turned along a rising underside, its
// upright side leant out there as a spike; cut off upright, it stood as a
// plumb face with its tip sticking up out of the side).
//
const CORNER_OUT = 5
const CORNER_FADE = 30
const CORNER_REACH = 140
//
// The core of a ceiling mass reaches this near the roots' hole's side (the
// plants on it sit on that line: a wider gap between it and the ragged
// soil's edge showed as a black pocket behind each).
//
const LIP_CORE_INSET = 2
//
// Under the lake: everything painted under its water down to
// SUBMERSION_INTO_BED px into the bowl's soil sinks into the water tint
// (the bed, its stones), more so the deeper — only in the columns where
// there is water (Ground.waterColumns), from its top (the surface, or the
// soil ceiling of the hollow under the bank) down (never the banks' soil
// beside it or over the hollow). The tint reaches down to the deepest
// point of that (measured off the bed), so it never stops short of the
// bed anywhere; it darkens toward the water's own depth colour
// (depthDark), so the bed lies in the dark the deep water does, not in a
// lighter band under it. Its lower edge follows the bed evened out over
// SUBMERSION_EVEN px either way (windowOf; the bed's own clods and stones
// carried down under it stood as square steps) and is torn by smooth waves of
// three sizes (SUBMERSION_TEARS: their length and how far each lifts or
// drops it, each its own seed SUBMERSION_SEED_STEP on) — rounded tongues
// and notches, never a plumb cut.
//
const WATER = CAVE_CFG.water
const RGBA = 4
const RGB = 3
const SUBMERSION_INTO_BED = 30
const SUBMERSION_EVEN = 24
const SUBMERSION_TEARS = [{ len: 37, amp: 7 }, { len: 15, amp: 3.5 }, { len: 6, amp: 1.5 }]
const SUBMERSION_SEED = 31
const SUBMERSION_SEED_STEP = 13.9
const SUBMERSION_TOP_ALPHA = 0.25
const SUBMERSION_DEEP_ALPHA = 0.75
const BYTE_MAX = 255
const HEX_RADIX = 16
//
// Seeds of the masses that have no platform entry.
//
const CEILING_SEED = 101
const LEFT_WALL_SEED = 103
const RIGHT_WALL_SEED = 107
const WALL_TOP_Y = 0
//
// Nothing of the ceiling (its lowest part with what hangs from it) reaches
// below this.
//
const CEILING_REACH_Y = 720
//
// The ceiling's ragged underside starts this far into a wall's face.
//
const FACE_TUCK = 8
let submersionBottom = null
let submersionEdge = null
//
// Whether every soil layer (the platforms', the room's) has been built in
// this page — what stands in front of the roots in them is known only so
// (Earth.hideBehind); taken from the bake store, none of them is built.
//
let soilLaid = false

/**
 * Paints every solid part of the cave that reaches into a world rect,
 * with what its animals have dug into the soil (cave-burrow.js) and its plants (and, over the lake's tinted bed, its own stones and
 * plants). The context must already be translated so world coordinates land
 * on the canvas (its clip does the rest).
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect to cover
 * @param {boolean} [withLake=false] - Tint what lies under the lake's surface
 * @param {boolean} [withPlants=true] - Paint its plants too (the layers panel may leave them out)
 */
export function paintTerrain(ctx, rect, withLake = false, withPlants = true) {
  const water = Ground.waterColumns()
  const inLake = withLake && overlaps(rect, water.x0, Layout.LAKE_SURFACE_Y, water.x0 + water.tops.length, deepestSubmersion())
  paintGround(ctx, rect)
  withPlants && Plants.paint(ctx, rect)
  inLake && paintSubmersion(ctx)
  inLake && LakeBed.paint(ctx, rect)
  withPlants && Sedge.paint(ctx, rect)
}

/**
 * Lets go of the soil's layers and the burrows' pictures alone (over
 * 100 MB), as soon as the terrain and the front plants are baked: of what
 * a level builds after them only the platforms' lines were still scanned
 * off them, and those are scanned here first. Held to the end, they stood
 * beside the stalk eyes' roots, the biggest bakes after them.
 */
export function releaseSoil() {
  Ground.scanLines()
  Earth.releaseLayers()
  Platform.releaseLayers()
  Burrow.releaseArt()
}

/**
 * Lets go of what the cave's pictures are baked from — the soil masses'
 * and platforms' layers, the atlas' prepared pieces: tens of MB of 2D
 * canvases nothing reads once a scene's bakes are on the GPU. A later
 * bake (the menu's picture, a fresh engine's terrain) builds what it needs
 * again.
 */
export function releaseBakeInputs() {
  Earth.releaseLayers()
  Platform.releaseLayers()
  Burrow.releaseArt()
  Atlas.release()
}

/**
 * Lets go of all that and of the soil's being laid: its layers are built
 * anew, a step at a time, for the next bake (another look of the soil).
 */
export function forgetSoil() {
  releaseBakeInputs()
  soilLaid = false
}

/**
 * Cuts what stands in front of the roots out of a picture of them (see
 * Earth.hideBehind) — every soil layer built first, once per page, when
 * that has not happened yet (the level's bakes taken from the store).
 * @param {CanvasRenderingContext2D} ctx - The roots' picture
 * @param {number} ox - World X of its top-left
 * @param {number} oy - World Y of its top-left
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World box it covers
 */
export function hideBehindFronts(ctx, ox, oy, box) {
  buildLayers()
  Earth.hideBehind(ctx, ox, oy, box)
}

/**
 * Builds every soil layer (the platforms', the room's) when that has not
 * happened yet — the one long step of the first bake, told as it goes so a
 * loader's bar can move with it.
 * @param {(share: number) => void} [onProgress] - Told how much is built (0 … 1) after each platform
 */
export function buildLayers(onProgress = null) {
  for (const share of layerSteps()) onProgress?.(share)
}

/**
 * The same a layer at a time, for who pauses between them (a load that must
 * let the page breathe: Backdrop.prewarm).
 * @yields {number} How much is built (0 … 1)
 */
export function* layerSteps() {
  if (soilLaid) return
  const platforms = Layout.PLATFORMS
  const steps = platforms.length + 1
  for (let i = 0; i < platforms.length; i++) {
    Platform.layerOf(platforms[i])
    yield (i + 1) / steps
  }
  roomLayers()
  soilLaid = true
  yield 1
}

/**
 * The room's own soil — both side walls and the ceiling's two masses — as
 * layers (built once per page), for what clings to them (cave-surface.js).
 * @returns {Array<{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}>}
 */
export function roomLayers() {
  return [wallMass(-1), wallMass(1), ...ceilingMasses()].map(mass => Earth.massLayerOf(mass.body, mass.opts))
}

//
// Everything already painted under the lake's surface between its banks
// sinks into the water: tinted toward the deep, more so the deeper.
//
function paintSubmersion(ctx) {
  const top = Layout.LAKE_SURFACE_Y
  const bottom = deepestSubmersion()
  const { x0, tops, beds } = Ground.waterColumns()
  const g = ctx.createLinearGradient(0, top, 0, bottom)
  g.addColorStop(0, hexAlpha(WATER.water, SUBMERSION_TOP_ALPHA))
  g.addColorStop(1, hexAlpha(WATER.paint.depthDark, SUBMERSION_DEEP_ALPHA))
  ctx.save()
  ctx.beginPath()
  const edge = submersionEdgeOf(x0, beds)
  tops.forEach((y, i) => Number.isNaN(y) || ctx.rect(x0 + i, y, 1, edge[i] - y))
  ctx.clip()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = g
  ctx.fillRect(x0, top, tops.length, bottom - top)
  ctx.restore()
}
//
// The lowest Y the tint reaches: SUBMERSION_INTO_BED under the bed's
// deepest point, and its torn edge's deepest tongue (measured once per
// page).
//
function deepestSubmersion() {
  if (submersionBottom !== null) return submersionBottom
  let bed = Layout.LAKE_SURFACE_Y
  Ground.waterColumns().beds.forEach(y => Number.isNaN(y) || (bed = Math.max(bed, y)))
  submersionBottom = bed + SUBMERSION_INTO_BED + SUBMERSION_TEARS.reduce((sum, tear) => sum + tear.amp, 0)
  return submersionBottom
}
//
// The tint's lower edge in every water column (see SUBMERSION_EVEN,
// SUBMERSION_TEARS; worked out once per page).
//
function submersionEdgeOf(x0, beds) {
  if (submersionEdge) return submersionEdge
  const deepest = beds.map((_, i) => windowOf(beds, i, Math.max, -Infinity))
  submersionEdge = beds.map((_, i) => windowOf(deepest, i, (a, b) => a + b, 0) / windowOf(deepest, i, countFinite, 0) + SUBMERSION_INTO_BED + tearAt(x0 + i))
  return submersionEdge
}
//
// The bed evened out: the deepest bed within SUBMERSION_EVEN px either way,
// then that averaged as far — a smooth line nowhere over the bed itself
// (every column's own bed is in each window averaged).
//
function windowOf(line, i, fold, start) {
  let acc = start
  for (let j = Math.max(0, i - SUBMERSION_EVEN); j <= Math.min(line.length - 1, i + SUBMERSION_EVEN); j++) Number.isFinite(line[j]) && (acc = fold(acc, line[j]))
  return acc
}
function countFinite(n) {
  return n + 1
}
function tearAt(x) {
  let sum = 0
  SUBMERSION_TEARS.forEach((tear, k) => (sum += seamValueNoise(x / tear.len, SUBMERSION_SEED + k * SUBMERSION_SEED_STEP) * tear.amp))
  return sum
}
//
// A side wall from the ceiling down: the world edge to its ragged face,
// edged with the underside's ragged pieces turned on their side (the
// chain runs up the left wall and down the right one, so their ragged
// side faces the room), left unshaded like the platforms.
//
function paintWall(ctx, dir) {
  const mass = wallMass(dir)
  Earth.paintMass(ctx, mass.body, mass.opts)
}
//
// A side wall's soil mass (dir -1: the left one) and how it is laid.
//
function wallMass(dir) {
  const left = dir < 0
  const edge = left ? -ART_PAD : Layout.WORLD_W + ART_PAD
  const face = []
  for (let y = WALL_TOP_Y; y <= Layout.WORLD_H + ART_PAD; y += OUTLINE_STEP) face.push({ x: left ? Layout.leftWallX(y) : Layout.rightWallX(y), y })
  const inner = face.map(pt => ({ x: pt.x + dir * Earth.CORE_INSET, y: pt.y }))
  const body = {
    core: [{ x: edge, y: WALL_TOP_Y }, ...inner, { x: edge, y: Layout.WORLD_H + ART_PAD }],
    edges: [{ name: 'edgeB', pts: left ? face.slice().reverse() : face }]
  }
  return { body, opts: { key: left ? 'wallL' : 'wallR', seed: left ? LEFT_WALL_SEED : RIGHT_WALL_SEED, plain: true } }
}
//
// Ceiling in two soil masses either side of the roots' hole, left
// unshaded (the platforms' colour): a ragged underside (edgeB) along its
// line — from where it comes down into the wall (FACE_TUCK px into it),
// not on along the line under the wall's soil, whose last pieces stuck
// out of the wall's face as a shelf —, a ragged lip down each wandering
// side of the hole (the underside's pieces turned on their side, as on a
// ledge's free end, the chain run so their ragged side faces the hole)
// and a corner piece where the lip meets the underside.
//
function paintCeiling(ctx, rect) {
  if (rect.y1 > CEILING_REACH_Y) return
  ceilingMasses().forEach(mass => Earth.paintMass(ctx, mass.body, mass.opts))
}
//
// The ceiling's two soil masses and how each is laid.
//
function ceilingMasses() {
  return [
    { body: ceilingBody(-ART_PAD, 1), opts: { key: 'ceilingL', seed: CEILING_SEED, plain: true, under: true } },
    { body: withUpperLake(ceilingBody(Layout.WORLD_W + ART_PAD, -1)), opts: { key: 'ceilingR', seed: CEILING_SEED + 1, plain: true, under: true } }
  ]
}
//
// One ceiling mass from its outer end `outerX` to the hole; `lip` is the
// side the hole is on (1: its right end, -1: its left end). The lip runs
// down the hole's side (Layout.entrySideX) to where the underside meets
// it; the corner piece there is turned as the underside runs off it
// (over CORNER_SPAN px): its bottom lies along it, never a flat shelf
// hanging under a rising underside and broken off in a spike — and cut
// off along the hole's side (cornerKeep).
//
function ceilingBody(outerX, lip) {
  const top = -ART_PAD
  const side = -lip
  const lipY = Layout.ceilingBottomAt(Layout.ENTRY_X + side * Layout.ENTRY_HALF_W)
  const lipPts = []
  for (let y = top; y < lipY; y += OUTLINE_STEP) lipPts.push({ x: Layout.entrySideX(y, side), y })
  lipPts.push({ x: Layout.entrySideX(lipY, side), y: lipY })
  const lipX = lipPts[lipPts.length - 1].x
  const [x1, x2] = lip > 0 ? [outerX, lipX] : [lipX, outerX]
  const under = []
  for (let x = x1; x < x2; x += OUTLINE_STEP) under.push({ x, y: Layout.ceilingBottomAt(x) })
  under.push({ x: x2, y: Layout.ceilingBottomAt(x2) })
  const inner = under.map(pt => ({ x: pt.x, y: pt.y - Earth.CORE_INSET }))
  const lipIn = lipPts.map(pt => ({ x: pt.x - lip * LIP_CORE_INSET, y: pt.y }))
  const lipInX = lipX - lip * LIP_CORE_INSET
  const core = lip > 0
    ? [{ x: x1, y: top }, ...lipIn, ...inner.filter(pt => pt.x <= lipInX).reverse()]
    : [{ x: x2, y: top }, ...inner.filter(pt => pt.x >= lipInX).reverse(), ...lipIn.reverse()]
  return {
    core,
    edges: [
      { name: 'edgeB', pts: under.filter(pt => Layout.leftWallX(pt.y) - FACE_TUCK <= pt.x && pt.x <= Layout.rightWallX(pt.y) + FACE_TUCK) },
      { name: 'edgeB', pts: lip > 0 ? lipPts.slice().reverse() : lipPts }
    ],
    corners: [{ name: lip > 0 ? 'cornerBR' : 'cornerBL', x: lipX, y: lipY, angle: Math.atan2((Layout.ceilingBottomAt(lipX - lip * CORNER_SPAN) - lipY) * -lip, CORNER_SPAN), keep: cornerKeep(lipY, side, lip > 0 ? x1 : x2) }]
  }
}
//
// What of a ceiling mass's corner piece by the hole is drawn: what lies
// on the mass's side of the hole's own wandering side (Layout.entrySideX)
// — moved out into the hole by up to CORNER_OUT px at the corner's Y and
// under it (see CORNER_FADE) —, CORNER_REACH px up and down from it, out
// to the mass's far end `farX`.
//
function cornerKeep(lipY, side, farX) {
  const pts = []
  for (let y = lipY - CORNER_REACH; y < lipY + CORNER_REACH; y += OUTLINE_STEP) {
    const out = CORNER_OUT * Math.max(0, Math.min(1, (y - lipY + CORNER_FADE) / CORNER_FADE))
    pts.push({ x: Layout.entrySideX(y, side) - side * out, y })
  }
  pts.push({ x: farX, y: lipY + CORNER_REACH }, { x: farX, y: lipY - CORNER_REACH })
  return pts
}
//
// The upper lake cut out of the right ceiling mass (Layout.UPPER_LAKE):
// its water's room from over the world's top down to its bed, the bed
// laid as a ragged soil top (an edge chain, the soil under it).
//
function withUpperLake(body) {
  const lake = Layout.UPPER_LAKE
  const bed = []
  for (let x = lake.x1; x < lake.x2; x += OUTLINE_STEP) bed.push({ x, y: Layout.upperBedAt(x) })
  bed.push({ x: lake.x2, y: Layout.upperBedAt(lake.x2) })
  const room = [{ x: lake.x1, y: -ART_PAD }, ...bed, { x: lake.x2, y: -ART_PAD }]
  return { ...body, holes: [{ first: room, last: room }], edges: [...body.edges, { name: 'edgeT', pts: bed }] }
}
function hexAlpha(hex, alpha) {
  return hex + Math.round(alpha * BYTE_MAX).toString(HEX_RADIX).padStart(2, '0')
}
function overlaps(rect, x1, y1, x2, y2) {
  return x2 >= rect.x1 && x1 <= rect.x2 && y2 >= rect.y1 && y1 <= rect.y2
}
//
// The ground, on a canvas of its own (with GROUND_PAD px round the rect for
// what reaches in from outside it): the soil with its stones, the
// burrows dug in it; then its light taken off — but for what lies under
// the lake's water — and the big roots laid over it (cave-soil-roots.js) and the
// moss along its edges (cave-moss.js); last its brightness and contrast
// (cfg earth.soil), when the layers panel asks for others.
//
function paintGround(ctx, rect) {
  const wide = { x1: rect.x1 - GROUND_PAD, y1: rect.y1 - GROUND_PAD, x2: rect.x2 + GROUND_PAD, y2: rect.y2 + GROUND_PAD }
  const ground = newCanvas(wide.x2 - wide.x1, wide.y2 - wide.y1)
  const gctx = ground.getContext('2d')
  gctx.translate(-wide.x1, -wide.y1)
  overlaps(wide, -ART_PAD, WALL_TOP_Y, Layout.WALL_COLLIDE_W * 3, Layout.WORLD_H + ART_PAD) && paintWall(gctx, -1)
  overlaps(wide, Layout.WORLD_W - Layout.WALL_COLLIDE_W * 3, WALL_TOP_Y, Layout.WORLD_W + ART_PAD, Layout.WORLD_H + ART_PAD) && paintWall(gctx, 1)
  paintCeiling(gctx, wide)
  Layout.PLATFORMS.forEach(p => Platform.paint(gctx, wide, p))
  Burrow.paint(gctx, wide)
  GroundDarkening.darken(gctx, wide.x1, wide.y1, ground.width, ground.height, mask => spareWater(mask, wide))
  SoilRoots.paint(gctx, wide)
  Moss.paint(ground, wide.x1, wide.y1)
  gradeGround(gctx, CAVE_CFG.earth.soil)
  ctx.drawImage(ground, GROUND_PAD, GROUND_PAD, rect.x2 - rect.x1, rect.y2 - rect.y1, rect.x1, rect.y1, rect.x2 - rect.x1, rect.y2 - rect.y1)
  ground.width = 0
}
function gradeGround(ctx, { brightness, contrast, color }) {
  if (brightness === 1 && contrast === 1) return
  const pivot = parseHex(color)
  const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
  const { data } = image
  for (let i = 0; i < data.length; i++) {
    const c = i % RGBA
    c < RGB && (data[i] = (pivot[c] + (data[i] - pivot[c]) * contrast) * brightness)
  }
  ctx.putImageData(image, 0, 0)
}
//
// What of the ground keeps its light (see CFG.visual.groundDarkening): all
// that lies under the lake's water.
//
function spareWater(ctx, rect) {
  const water = Ground.waterColumns()
  const from = Math.max(0, rect.x1 - water.x0)
  const to = Math.min(water.tops.length, rect.x2 - water.x0)
  for (let i = from; i < to; i++) water.beds[i] > water.tops[i] && ctx.fillRect(water.x0 + i, water.tops[i], 1, water.beds[i] - water.tops[i])
}
function newCanvas(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
