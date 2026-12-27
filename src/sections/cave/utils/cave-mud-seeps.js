import * as BakeCache from '../../../utils/bake-cache.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Burrow from './cave-burrow.js'
import * as Channels from './cave-channels.js'
import * as Groove from './cave-groove.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as Surface from './cave-surface.js'
//
// The channels the muddy pool's water has washed down through all of the
// soil under it (Layout.MUD_SEEPS, laid by cave-channels.js): grooves like
// the upper lake's (cave-groove.js) in the pool's own brown, one to a hole
// over each rock in the stakes' hall, its drops falling onto that rock
// (cave-drip.js). Where they cross a burrow they stop at its roof and go on
// from its floor: the water drips through it. All in one picture, BAKE px a
// world px, baked once per live k and kept between visits.
//
const SPRITE = 'cave0-mud-seeps'
const PAD = 12
const BAKE = 1.5
const GRAIN_SEED = 7821
const loadedFor = new WeakSet()

/**
 * A hole lets a drop go every DROP_GAP s (the least, how much more at random).
 */
export const DROP_GAP = [1.4, 2.4]

/**
 * The channels on this k: their picture, loaded.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Mud seeps inst
 */
export function create(k) {
  const laid = Channels.muds()
  const inst = { k, box: Channels.boxOf(laid, PAD), pos: k.vec2(0, 0) }
  loadedFor.has(k) || load(k, laid, inst.box)
  loadedFor.add(k)
  return inst
}

/**
 * Their holes for the drops (cave-drip.js): each over its rock's middle.
 * @returns {Array<{x: number, top: number, floor: number}>}
 */
export function holes() {
  const slab = Layout.PLATFORMS.find(p => p.id === Layout.POCKET_POOL.on)
  return Layout.MUD_SEEPS.map(({ x, rock }) => ({ x, top: Surface.slabEndAt(slab, x), floor: Platform.surfaceAt(Layout.PLATFORMS.find(p => p.id === rock), x) }))
}

/**
 * Draws the channels while in view, over the soil.
 * @param {Object} inst - Mud seeps inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const { k, box, pos } = inst
  if (box.x2 < view.left || box.x1 > view.right || box.y2 < view.top || box.y1 > view.bottom) return
  pos.x = box.x1
  pos.y = box.y1
  k.drawSprite({ sprite: SPRITE, pos, width: box.x2 - box.x1, height: box.y2 - box.y1 })
}
function load(k, laid, box) {
  const kept = BakeCache.image(Layout.BAKE_SCOPE, SPRITE)
  const canvas = kept ?? bake(laid, box)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
  kept ? BakeCache.freeCanvas(canvas) : BakeCache.keepImage(Layout.BAKE_SCOPE, SPRITE, canvas, true)
}
function bake(laid, box) {
  const canvas = document.createElement('canvas')
  canvas.width = (box.x2 - box.x1) * BAKE
  canvas.height = (box.y2 - box.y1) * BAKE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(BAKE, BAKE)
  ctx.translate(-box.x1, -box.y1)
  Groove.paint(ctx, laid, CAVE_CFG.pool.groove)
  Groove.keepInSoil(ctx, box, BAKE, box.y1)
  Burrow.cutBores(ctx, box)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
}
