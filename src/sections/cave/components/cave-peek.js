import * as BakeCache from '../../../utils/bake-cache.js'
import { getRGB } from '../../../utils/helper.js'
import { pause } from '../../../utils/page-yield.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import { CAVE_PEEK_START } from '../../../cave-peek-start.js'
import { letGoOfImage, loadPictureBitmap } from '../../forest/utils/forest-picture.js'
import { CAVE_CFG } from '../cfg.js'
import * as Glow from '../utils/cave-glow.js'
import * as Layout from '../utils/cave-layout.js'
import { PEEK_RECT } from '../utils/cave-peek-rect.js'

//
// A glimpse of the cave from the forest: when the eye-flower's roots have
// torn the ground open, the cave's start lies under their tunnel — the
// roots' hole in the ceiling, the room below it, the earth ledge with its
// moss, the dim lantern mushroom — already there while he is dragged down
// toward it; the tunnel's floor then gives way and he drops onto the
// ledge right where the cave level starts him. It is the level's own
// picture (the same painters, its lake filled with still water), cut out
// of the forest's earth along the cave's own shape — its hall running on
// to the right and down to its lake, as the level itself has it. It is
// painted beforehand (utils/cave-peek-picture.js, npm run cave-peek: anew
// whenever the look of the cave's start changes) and loaded once the level
// runs. Nothing of it is drawn before show(). He plays as it comes in, so it goes to
// the GPU STRIP_W px of it a frame: all at once it held a tablet's frame up.
//
const PICTURE_URL = 'cave0/compact/peek.webp'
const SPRITE = 'cave0-peek'
const STRIP_W = 512
//
// The camera may go down for it as far as CAMERA_BOTTOM px under the hole
// (bottomY: a little under the ledge he lands on).
//
const CAMERA_BOTTOM = 328
//
// Glows inside the hollow: daylight from the roots' hole (cave x, y,
// radius, opacity, colour key).
//
const GLOWS = [
  { x: Layout.ENTRY_X, y: Layout.ENTRY_Y + 30, r: 110, opacity: 0.35, color: 'rootLight' }
]
const askedFor = new WeakSet()
const stripsFor = new WeakMap()

/**
 * Creates the glimpse with the cave's hole at a forest point (the root
 * tunnel's end); its picture is asked for if load() has not yet.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - Forest X of the cave's hole
 * @param {number} cfg.y - Forest Y of the cave's hole (its lower lip)
 * @returns {Object} Peek instance
 */
export function create(cfg) {
  const { k, x, y } = cfg
  const ox = x - Layout.ENTRY_X
  const oy = y - Layout.ENTRY_Y
  load(k)
  Glow.create(k)
  return {
    k,
    ox,
    oy,
    shown: false,
    at: k.vec2(PEEK_RECT.x1 + ox, PEEK_RECT.y1 + oy),
    strip: k.vec2(0, 0),
    glows: GLOWS.map(g => ({ ...g, rgb: getRGB(k, CAVE_CFG.colors[g.color]) }))
  }
}

/**
 * Loads the glimpse's picture ahead of the grab, once per live k: long before
 * it is seen, and not in the level's loading.
 * @param {Object} k - Kaplay instance
 * @returns {Promise<void>}
 */
export async function load(k) {
  if (askedFor.has(k)) return
  askedFor.add(k)
  const copy = await loadPictureBitmap(PICTURE_URL)
  if (!copy) {
    askedFor.delete(k)
    return
  }
  const count = Math.ceil(copy.img.width / STRIP_W)
  for (let i = 0; i < count; i++) {
    await pause()
    loadStrip(k, copy.img, i)
  }
  letGoOfImage(copy.img)
  stripsFor.set(k, count)
}

/**
 * Gives its picture back to the GPU: called as a level other than the forest
 * starts.
 * @param {Object} k - Kaplay instance
 */
export function release(k) {
  const count = stripsFor.get(k)
  if (!count) return
  for (let i = 0; i < count; i++) unloadSprite(k, stripName(i))
  stripsFor.delete(k)
  askedFor.delete(k)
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
  return CAVE_PEEK_START.x + inst.ox
}

/**
 * Forest Y of the ledge's walking line at the landing spot (his feet).
 * @param {Object} inst - Peek instance
 * @returns {number}
 */
export function landingY(inst) {
  return CAVE_PEEK_START.y + Layout.HERO_FEET_DY + inst.oy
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
  const { k, at, strip } = inst
  const count = stripsFor.get(k)
  if (!inst.shown || !count) return
  for (let i = 0; i < count; i++) k.drawSprite({ sprite: stripName(i), pos: strip.set(at.x + i * STRIP_W, at.y) })
  inst.glows.forEach(g => Glow.drawGlow(k, g.x + inst.ox, g.y + inst.oy, g.r, g.rgb, g.opacity))
}
//
// One strip of the picture onto the GPU.
//
function loadStrip(k, img, i) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(STRIP_W, img.width - i * STRIP_W)
  canvas.height = img.height
  canvas.getContext('2d').drawImage(img, -i * STRIP_W, 0)
  k.loadSprite(stripName(i), canvas, { singular: true })
  BakeCache.freeCanvas(canvas)
}
function stripName(i) {
  return `${SPRITE}-${i}`
}
