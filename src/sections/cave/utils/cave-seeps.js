import * as BakeCache from '../../../utils/bake-cache.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Channels from './cave-channels.js'
import * as Groove from './cave-groove.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
//
// The seeps in the ceiling's soil (Layout.SOIL_SEEPS): the same grooves the
// upper lake's water has washed into the soil under it (cave-groove.js), but
// with no lake over them — their threads come out of the soil itself, thin,
// and gather down to a hole in the ceiling's underside, where the drops fall
// from (cave-drip.js). Each is a picture of its own, BAKE px a world px, baked
// once per live k and kept between visits; none of it shows out of the soil
// (looked for from EDGE px over its mouth down).
//
const SPRITE = 'cave0-seep'
const PAD = 12
const BAKE = 2
const EDGE = 34
const GRAIN_SEED = 7760
const loadedFor = new WeakSet()
//
// Where a seep's drops fall from: the end of the soil over its hole, looked
// for up from LOOK px under the ceiling's line; what they fall on is looked
// for FALL px down.
//
const LOOK = 30
const FALL = 900

/**
 * A seep lets a drop go every DROP_GAP s (the least, how much more at random).
 */
export const DROP_GAP = [4, 9]

/**
 * The seeps on this k: their pictures, loaded.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Seeps inst
 */
export function create(k) {
  const seeps = Channels.seeps()
  const inst = {
    k,
    boxes: seeps.map(laid => Channels.boxOf(laid, PAD)),
    pos: k.vec2(0, 0)
  }
  loadedFor.has(k) || seeps.forEach((laid, i) => load(k, laid, inst.boxes[i], i))
  loadedFor.add(k)
  return inst
}

/**
 * The seeps' holes for their drops (cave-drip.js): where they gather and what
 * they fall on — the lake, or the soil under them.
 * @returns {Array<{x: number, top: number, floor: number}>}
 */
export function holes() {
  return Layout.SOIL_SEEPS.map(holeOf)
}

/**
 * Draws the seeps in view, over the soil.
 * @param {Object} inst - Seeps inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const { k, boxes, pos } = inst
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i]
    if (box.x2 < view.left || box.x1 > view.right || box.y2 < view.top || box.y1 > view.bottom) continue
    pos.x = box.x1
    pos.y = box.y1
    k.drawSprite({ sprite: `${SPRITE}-${i}`, pos, width: box.x2 - box.x1, height: box.y2 - box.y1 })
  }
}
function load(k, laid, box, i) {
  const name = `${SPRITE}-${i}`
  const kept = BakeCache.image(Layout.BAKE_SCOPE, name)
  const canvas = kept ?? bake(laid, box, i)
  k.loadSprite(name, canvas, { singular: true, filter: 'linear' })
  kept ? BakeCache.freeCanvas(canvas) : BakeCache.keepImage(Layout.BAKE_SCOPE, name, canvas, true)
}
function bake(laid, box, i) {
  const canvas = document.createElement('canvas')
  canvas.width = (box.x2 - box.x1) * BAKE
  canvas.height = (box.y2 - box.y1) * BAKE
  const ctx = canvas.getContext('2d')
  ctx.scale(BAKE, BAKE)
  ctx.translate(-box.x1, -box.y1)
  Groove.paint(ctx, laid)
  Groove.keepInSoil(ctx, box, BAKE, Layout.ceilingBottomAt(Layout.SOIL_SEEPS[i].x) - EDGE)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + i)
  return canvas
}
function holeOf({ x }) {
  const under = Layout.ceilingBottomAt(x)
  const top = Surface.raycast(x, under + LOOK, 0, -1, LOOK * 2)?.y ?? under
  const isOverLake = x > Layout.BANK_TIP_X && x < Layout.BANK_TIP_X2
  const floor = isOverLake ? Layout.LAKE_SURFACE_Y : Surface.raycast(x, under + LOOK, 0, 1, FALL).y
  return { x, top, floor }
}
