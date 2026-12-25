import * as Atlas from '../../cave/utils/cave-atlas.js'
import * as Earth from '../../cave/utils/cave-earth.js'
import { CAVE_CFG } from '../../cave/cfg.js'
import { forestRgb } from './forest-palette.js'
//
// The forest's soil: the cave's own (cave-earth.js) — the same even dark
// earth, stones, buried elements and quiet changes —, one ground from the
// grass down to the cave under it. Everything is in the level's world
// coordinates: a picture painted beside another goes on from it without a
// join, and the menu's backdrop shows the level's ground.
//
const SEED = 41827

/**
 * Loads what the soil is painted with (once per page).
 * @returns {Promise<void>}
 */
export function load() {
  return Atlas.loadSoil()
}

/**
 * Paints the soil over a world rect. The pictures it is made of are let go
 * by release(), once all of a scene's soil is painted.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World rect
 * @returns {Array<Object>} The stones laid (Earth.pickFronts)
 */
export function paint(ctx, box) {
  const stones = Earth.paintPlot(ctx, box, SEED)
  Earth.brightenPlot(ctx, box)
  return stones
}

/**
 * Paints the bare soil (no stones) over a world rect: quick
 * enough for a picture made while the level is played.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World rect
 * @param {function(): void} [onLaid] - Called before the soil takes its shade and brightness (Earth.paintPlot)
 */
export function paintBare(ctx, box, onLaid = null) {
  Earth.paintPlot(ctx, box, SEED, true, onLaid)
  Earth.brightenPlot(ctx, box)
}

/**
 * Lets go of what the soil was painted with, all but the small tile
 * paintBare() needs.
 */
export function release() {
  Earth.releaseLayers(false)
  Atlas.release()
}

/**
 * The soil's middle colour, for a plain fill beside it.
 * @returns {{r: number, g: number, b: number}}
 */
export function color() {
  const { color: own, brightness } = CAVE_CFG.earth.soil
  const { r, g, b } = forestRgb(own)
  return { r: r * brightness, g: g * brightness, b: b * brightness }
}
