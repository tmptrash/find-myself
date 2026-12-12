import { getRGB } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from '../utils/cave-layout.js'
//
// The cave's light across it (onDraw: laid over the world under the dark,
// multiplying it): on the left a soft warm light from nowhere in
// particular (`warm`), held so far as WARM_TO of the world's width, then
// going over to the right end into a cold dark blue (`cool`) — the warm
// browns there cool and darken. One quad a column (COLUMNS of them, its
// colours eased between), as tall as the world and PAD px more each way.
//
const C = CAVE_CFG.lightGrade
const WARM_TO = 0.3
const COLUMNS = 6
const PAD = 200

/**
 * Creates the cave's light grade on this k.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Light grade inst
 */
export function create(k) {
  const warm = getRGB(k, C.warm)
  const cool = getRGB(k, C.cool)
  const pts = []
  const colors = []
  const indices = []
  for (let i = 0; i <= COLUMNS; i++) {
    const u = i / COLUMNS
    const t = Math.max(0, Math.min(1, (u - WARM_TO) / (1 - WARM_TO)))
    const ease = t * t * (3 - 2 * t)
    const color = k.rgb(warm.r + (cool.r - warm.r) * ease, warm.g + (cool.g - warm.g) * ease, warm.b + (cool.b - warm.b) * ease)
    pts.push(k.vec2(Layout.WORLD_W * u, -PAD), k.vec2(Layout.WORLD_W * u, Layout.WORLD_H + PAD))
    colors.push(color, color)
    i && indices.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1)
  }
  return { k, shape: { pts, colors, indices, blend: k.BlendMode.Multiply } }
}

/**
 * Lays the light over the world (multiplying what is drawn under it).
 * @param {Object} inst - Light grade inst
 */
export function onDraw(inst) {
  inst.k.drawPolygon(inst.shape)
}
