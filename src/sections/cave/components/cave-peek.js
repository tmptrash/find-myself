import { getRGB } from '../../../utils/helper.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import { CAVE_PEEK_START } from '../../../cave-peek-start.js'
import { loadPictureCopy } from '../../forest/utils/forest-picture.js'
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
// runs. Nothing of it is drawn before show().
//
const PICTURE_URL = 'cave0/compact/peek.webp'
const SPRITE = 'cave0-peek'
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
const readyFor = new WeakSet()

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
  const copy = await loadPictureCopy(PICTURE_URL)
  if (!copy) {
    askedFor.delete(k)
    return
  }
  k.loadSprite(SPRITE, copy.img)
  readyFor.add(k)
}

/**
 * Gives its picture back to the GPU: called as a level other than the forest
 * starts.
 * @param {Object} k - Kaplay instance
 */
export function release(k) {
  readyFor.delete(k) && unloadSprite(k, SPRITE) && askedFor.delete(k)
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
  if (!inst.shown || !readyFor.has(inst.k)) return
  const k = inst.k
  k.drawSprite({ sprite: SPRITE, pos: inst.at })
  inst.glows.forEach(g => Glow.drawGlow(k, g.x + inst.ox, g.y + inst.oy, g.r, g.rgb, g.opacity))
}
