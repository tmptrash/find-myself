import * as BakeCache from '../../../utils/bake-cache.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Channels from './cave-channels.js'
import * as Groove from './cave-groove.js'
import * as Layout from './cave-layout.js'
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
