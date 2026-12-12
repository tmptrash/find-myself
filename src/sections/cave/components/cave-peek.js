import { getRGB } from '../../../utils/helper.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Backdrop from '../utils/cave-backdrop.js'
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
const SPRITE = 'cave0-peek-v3'
const GRAIN_SEED = 9500
const HALF = 0.5
//
// The cave rect painted (cave coordinates: from left of the hall's left
// wall to far along its lake, from over the hole down under the lake's
// bed), baked as tiles TILE_W px wide (no texture wider than a phone
// takes). The hollow cut from it is the cave's own open space there — its
// air and its lake's water, read every CELL px (Surface.isOpenAir,
// Ground.waterColumns) — with RIM px of the cave's own earth left round
// it (its floor, its walls: grown RIM_DIRS ways), under a roof of the
// forest's earth: the hall's real ceiling lies far over the forest's own
// lake, so the hollow's top is a line ROOF.up px over the hole by it
// (the real ceiling with the hole under that), falling ROOF.fall px a px
// to the right from ROOF.from px past the hole on, ROOF.most px at the
// most — the cave runs down and right, clear under the burrow of the
// forest's shore tree — and ragged by ROOF.jags (px high, px long,
// phase). A dark contour CONTOUR_W px wide lies round the hollow.
//
const RECT = { x1: Layout.ENTRY_X - 250, y1: Layout.ENTRY_Y - 70, x2: Layout.ENTRY_X + 1798, y2: Layout.ENTRY_Y + 698 }
const TILE_W = 1024
const CELL = 4
const RIM = 24
const RIM_DIRS = 12
const ROOF = { up: 62, fall: 0.19, most: 230, from: 80, jags: [{ amp: 7, len: 93, phase: 0.7 }, { amp: 4, len: 37, phase: 2.1 }] }
const CONTOUR_W = 3
const CONTOUR_DIRS = 8
const SOLID = '#000000'
//
// The lake's still water in the picture: its columns filled from the
// depth's light tone at the surface to its dark one WATER_DEEP px down,
// WATER_ALPHA of it over the bed.
//
const WATER_DEEP = 220
const WATER_ALPHA = 0.82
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
const bakedFor = new WeakSet()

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
    start: Ground.standPoseOn(Layout.PLATFORMS.find(p => p.id === Layout.START_PLATFORM), Layout.ENTRY_X),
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
// cut to the hollow with a dark contour round it; grain once; loaded as
// tiles.
//
function bake(k) {
  if (bakedFor.has(k) || !Atlas.isLoaded()) return
  const w = RECT.x2 - RECT.x1
  const h = RECT.y2 - RECT.y1
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.translate(-RECT.x1, -RECT.y1)
  Backdrop.paintBackdrop(ctx, RECT)
  Scene.paintTerrain(ctx, RECT)
  paintWater(ctx)
  Atlas.drawPiece(ctx, LANTERN_PIECE, Layout.LANTERN.x, footYOn(Layout.PLATFORMS.find(p => p.id === Layout.LANTERN.on), Layout.LANTERN.x), LANTERN_H, {
    shade: CAVE_CFG.colors.frame,
    shadeAmount: LANTERN_SHADE
  })
  const mask = hollowMask()
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(mask, RECT.x1, RECT.y1, w, h)
  ctx.globalCompositeOperation = 'source-over'
  ctx.drawImage(contourOf(mask), RECT.x1, RECT.y1, w, h)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  for (let i = 0; i * TILE_W < w; i++) {
    const tile = document.createElement('canvas')
    tile.width = Math.min(TILE_W, w - i * TILE_W)
    tile.height = h
    tile.getContext('2d').drawImage(canvas, -i * TILE_W, 0)
    k.loadSprite(tileName(i), tile)
  }
  canvas.width = 0
  canvas.height = 0
  bakedFor.add(k)
}
function tileName(i) {
  return `${SPRITE}-${i}`
}
//
// The lake's water, still (see WATER_DEEP): each of its columns from where
// it starts down to its bed.
//
function paintWater(ctx) {
  const water = Ground.waterColumns()
  const paint = CAVE_CFG.water.paint
  const fill = ctx.createLinearGradient(0, Layout.LAKE_SURFACE_Y, 0, Layout.LAKE_SURFACE_Y + WATER_DEEP)
  fill.addColorStop(0, paint.depthLight)
  fill.addColorStop(1, paint.depthDark)
  ctx.globalAlpha = WATER_ALPHA
  ctx.fillStyle = fill
  for (let i = 0; i < water.tops.length; i++) {
    Number.isNaN(water.tops[i]) || ctx.fillRect(water.x0 + i, water.tops[i], 1, water.beds[i] - water.tops[i])
  }
  ctx.globalAlpha = 1
}
//
// The hollow as a mask, a px of it CELL px of the picture (see RECT): the
// cave's open space, grown by the rim, less what lies over the roof.
//
function hollowMask() {
  const cw = Math.ceil((RECT.x2 - RECT.x1) / CELL)
  const ch = Math.ceil((RECT.y2 - RECT.y1) / CELL)
  const air = document.createElement('canvas')
  air.width = cw
  air.height = ch
  const actx = air.getContext('2d')
  const water = Ground.waterColumns()
  actx.fillStyle = SOLID
  for (let cy = 0; cy < ch; cy++) {
    const y = RECT.y1 + (cy + HALF) * CELL
    for (let cx = 0; cx < cw; cx++) {
      const x = RECT.x1 + (cx + HALF) * CELL
      const open = Surface.isOpenAir(x, y, 0) || isWater(water, x, y)
      open && actx.fillRect(cx, cy, 1, 1)
    }
  }
  const mask = document.createElement('canvas')
  mask.width = cw
  mask.height = ch
  const mctx = mask.getContext('2d')
  spread(mctx, air, RIM / CELL, RIM_DIRS)
  spread(mctx, air, RIM / CELL * HALF, RIM_DIRS)
  mctx.globalCompositeOperation = 'destination-out'
  mctx.fillStyle = SOLID
  for (let cx = 0; cx < cw; cx++) mctx.fillRect(cx, 0, 1, (roofAt(RECT.x1 + (cx + HALF) * CELL) - RECT.y1) / CELL)
  return mask
}
//
// A picture drawn onto a context with itself `r` px off it `dirs` ways
// round: grown by r.
//
function spread(ctx, picture, r, dirs) {
  ctx.drawImage(picture, 0, 0)
  for (let i = 0; i < dirs; i++) {
    const a = Math.PI * 2 * i / dirs
    ctx.drawImage(picture, Math.cos(a) * r, Math.sin(a) * r)
  }
}
//
// The hollow's dark contour (see CONTOUR_W): the mask grown by it, less
// the mask itself, in the contour's ink.
//
function contourOf(mask) {
  const ring = document.createElement('canvas')
  ring.width = mask.width
  ring.height = mask.height
  const ctx = ring.getContext('2d')
  spread(ctx, mask, CONTOUR_W / CELL, CONTOUR_DIRS)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.drawImage(mask, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = CAVE_CFG.colors.contour
  ctx.fillRect(0, 0, ring.width, ring.height)
  return ring
}
//
// Whether a cave point lies in the lake's water.
//
function isWater(water, x, y) {
  const i = Math.round(x) - water.x0
  return y >= water.tops[i] && y <= water.beds[i]
}
//
// The roof's line at a cave X (see ROOF).
//
function roofAt(x) {
  const past = Math.max(0, x - Layout.ENTRY_X - ROOF.from)
  return Layout.ENTRY_Y - ROOF.up + Math.min(ROOF.most, past * ROOF.fall) + ROOF.jags.reduce((sum, j) => sum + Math.sin(x / j.len * Math.PI * 2 + j.phase) * j.amp, 0)
}
