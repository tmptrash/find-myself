import { CFG } from '../../../cfg.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { bakeForestGroundStone, forestStone } from '../utils/forest-stones.js'
//
// The big stone lying in the foreground at the forest's right end, on the bank past the centipede's cave: it shows that there is no way
// on to the right. The level's picture ends EDGE px short of the world's end, so the stone is cut off there, as one that goes on past it.
// STONE: its number on the sheet (forest-stones.js: one with a steep left side), its size there times `scale`, its left edge `left` px from the
// picture's end, its foot `sink` px under the ground's line in front of him.
//
const EDGE = CFG.visual.forest.sideMargin
const STONE = { id: 2, scale: 1.68, left: 96, sink: 9, seed: 47 }
//
// Nobody gets past it nor over it: an unseen wall stands `in` px past its left edge, so that the hero comes to stand a little behind it.
//
const WALL = { in: 2, w: 120 }
const SPRITE = 'forest-end-stone'
const UNJITTERED = 0.5
const bakedByK = new WeakMap()

/**
 * Lays the stone and puts up its wall (the stones' sheet must be loaded: loadForestStones).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.worldW - The level's width
 * @param {number} cfg.z - Its draw layer: before the hero
 * @param {(x: number) => number} cfg.groundAt - The ground's line at a world X
 * @param {(inst: Object) => {left: number, right: number}} cfg.viewOf - The world X span on the screen
 * @returns {Object} End stone inst
 */
export function create({ k, worldW, z, groundAt, viewOf }) {
  const size = picture(k)
  const x = worldW - EDGE - STONE.left
  const inst = { k, x, y: groundAt(x + STONE.left / 2) + STONE.sink - size.h, w: size.w, viewOf }
  k.add([k.rect(WALL.w, inst.y + size.h), k.pos(wallX(worldW), 0), k.anchor('topleft'), k.area(), k.body({ isStatic: true }), k.opacity(0), CFG.game.platformName])
  size.w && k.add([k.z(z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * Draws the stone while it is on the screen.
 * @param {Object} inst - End stone inst
 */
export function onDraw(inst) {
  const { k, x, y, w } = inst
  const { left, right } = inst.viewOf()
  if (x > right || x + w < left) return
  k.drawSprite({ sprite: SPRITE, pos: k.vec2(x, y) })
}

/**
 * How far right the ground can be walked.
 * @param {number} worldW - The level's width
 * @returns {number} World X of the wall by the stone
 */
export function wallX(worldW) {
  return worldW - EDGE - STONE.left + WALL.in
}
//
// Its picture, baked once per live k.
//
function picture(k) {
  const made = bakedByK.get(k)
  if (made) return made
  const stone = forestStone(STONE.id)
  if (!stone) return { w: 0, h: 0 }
  const canvas = bakeForestGroundStone({ canvas: stone }, () => UNJITTERED, STONE.seed, STONE.scale)
  const size = { w: canvas.width, h: canvas.height }
  k.loadSprite(SPRITE, canvas)
  BakeCache.freeCanvas(canvas)
  bakedByK.set(k, size)
  return size
}
