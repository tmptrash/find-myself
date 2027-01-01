import * as BakeCache from '../../../utils/bake-cache.js'
import * as Earth from '../../cave/utils/cave-earth.js'
import * as Soil from './forest-soil.js'
import { applyForestFilmGrainToCanvas } from './forest-parallax-grain.js'
//
// The level's strips of earth (forest-soil.js), each one picture. They come out the
// same at every visit (laid by a seed, in a world of one size), so they are kept in the bake
// store, and with a strip the stones in it that stand in front of roots, read off it.
//
export const SCOPE = 'forest0'
const FRONTS = '-fronts'

/**
 * Reads in what an earlier visit kept: before create().
 * @returns {Promise<void>}
 */
export function open() {
  return BakeCache.open(SCOPE)
}

/**
 * Makes a strip's sprite: of the kept picture, else painted anew and kept.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {string} cfg.sprite - The sprite's name (and the kept picture's)
 * @param {{x1: number, y1: number, x2: number, y2: number}} cfg.box - World rect the soil fills
 * @param {{x: number, y: number, w: number, h: number}} cfg.room - World rect of the picture
 * @param {number} cfg.seed - Film grain seed
 * @param {(ctx: CanvasRenderingContext2D) => void} [cfg.trim] - Cuts away what is not earth there (world coordinates)
 * @param {boolean} [cfg.singular=false] - A texture of its own
 * @returns {Array<Object>} The stones that stand in front of roots (Earth.hideBehindFronts)
 */
export function create(cfg) {
  const { k, sprite, singular = false } = cfg
  const { canvas, fronts } = picture(cfg)
  k.loadSprite(sprite, canvas, { singular })
  BakeCache.freeCanvas(canvas)
  return fronts
}

/**
 * The same strip as a picture in memory, for one that is only painted on or too wide for a texture.
 * @param {Object} cfg - As create's (`k` and `singular` are not asked for)
 * @returns {{canvas: HTMLCanvasElement, fronts: Array<Object>}} The picture (its owner gives it back) and the stones in front of roots
 */
export function picture(cfg) {
  const { sprite } = cfg
  const fronts = BakeCache.json(SCOPE, sprite + FRONTS)
  const kept = fronts && BakeCache.image(SCOPE, sprite)
  if (kept) return { canvas: kept, fronts }
  const strip = paint(cfg)
  BakeCache.keepImage(SCOPE, sprite, strip.canvas)
  BakeCache.keepJson(SCOPE, sprite + FRONTS, strip.fronts)
  return strip
}

/**
 * Makes another sprite of this level's own earth the same way: of the kept picture, else painted and kept; on an
 * engine that has it already nothing is done.
 * @param {Object} k - Kaplay inst
 * @param {string} sprite - The sprite's name (and the kept picture's)
 * @param {() => HTMLCanvasElement} make - Paints it
 */
export function keepPicture(k, sprite, make) {
  if (k.getSprite(sprite)) return
  const kept = BakeCache.image(SCOPE, sprite)
  const canvas = kept ?? make()
  k.loadSprite(sprite, canvas)
  kept || BakeCache.keepImage(SCOPE, sprite, canvas)
  BakeCache.freeCanvas(canvas)
}

/**
 * Writes what was painted anew for the next visit and lets go of the rest:
 * once the level shows.
 */
export function settle() {
  BakeCache.release(SCOPE)
  BakeCache.save(SCOPE)
}
function paint({ box, room, seed, trim }) {
  const canvas = document.createElement('canvas')
  canvas.width = room.w
  canvas.height = room.h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.translate(-room.x, -room.y)
  const stones = Soil.paint(ctx, box)
  const fronts = Earth.pickFronts(ctx, room.x, room.y, stones)
  trim?.(ctx)
  applyForestFilmGrainToCanvas(canvas, seed)
  return { canvas, fronts }
}
