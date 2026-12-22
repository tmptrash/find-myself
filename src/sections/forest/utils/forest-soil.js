import * as Atlas from '../../cave/utils/cave-atlas.js'
import * as Earth from '../../cave/utils/cave-earth.js'
import * as SoilRoots from '../../cave/utils/cave-soil-roots.js'
import { CAVE_CFG } from '../../cave/cfg.js'
import { forestRgb } from './forest-palette.js'
//
// The forest's soil: the cave's own (cave-earth.js) — the same even dark
// earth, stones, buried elements and quiet changes —, one ground from the
// grass down to the cave under it, with a few of its big painted roots
// laid by hand (ROOTS: as the cave's, cave-soil-roots.js; clear of the
// trees' own roots, the lake, the burrow and the open cave). Everything is
// in the level's world coordinates: a picture painted beside another goes on
// from it without a join, and the menu's backdrop shows the level's ground.
//
const SEED = 41827
const { NEAR, MIDDLE } = SoilRoots.DEPTH
const ROOTS = [
  { name: 'soilRoot5', x: 470, y: 1010, scale: 0.62, angle: -0.3, flip: false, depth: NEAR },
  { name: 'soilRoot0', x: 985, y: 1075, scale: 0.6, angle: 0.15, flip: true, depth: NEAR },
  { name: 'soilRoot1', x: 1420, y: 1090, scale: 0.6, angle: 0.2, flip: false, depth: NEAR },
  { name: 'soilRoot2', x: 2300, y: 930, scale: 0.5, angle: 0.4, flip: true, depth: MIDDLE },
  { name: 'soilRoot4', x: 2850, y: 1070, scale: 0.6, angle: 0.5, flip: false, depth: NEAR }
]

/**
 * Loads what the soil is painted with (once per page).
 * @returns {Promise<void>}
 */
export function load() {
  return Atlas.load()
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
  SoilRoots.paint(ctx, box, ROOTS)
  Earth.brightenPlot(ctx, box)
  return stones
}

/**
 * Paints the bare soil (no stones, no roots) over a world rect: quick
 * enough for a picture made while the level is played.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World rect
 */
export function paintBare(ctx, box) {
  Earth.paintPlot(ctx, box, SEED, true)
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
