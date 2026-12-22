import * as RootNet from './root-net.js'
import * as Growth from './root-growth.js'
import * as Path from './root-path.js'
//
// A stalk-eye's own root into a line of its root system (the cave's, the
// forest's): from TOP px over its foot DIP px straight down, then in one
// curve into the line `reach` of the line's depth under the foot on along it
// (REACH_LEAST … REACH_MOST px), wandering SWAY px; JOIN of the line's width
// as it comes into it, running on inside it RUN px, thinning to nothing
// there. Its soil's edge does not count in its first FREE px down.
//
export const TOP = 4
export const DIP = 14
export const FREE = 40
const REACH = 0.9
const REACH_LEAST = 130
const REACH_MOST = 480
const SWAY = [22, 10]
const JOIN = 0.8
const RUN = 36
//
// It narrows from its stalk's foot to SLIM of that width and only over its
// last FLARE px swells out into the line it runs into; it swells and thins
// by THICK of its width.
//
const SLIM = 0.74
const FLARE = 130
const THICK = 0.26
//
// Its side roots (root-growth.js: sprout), past its neck.
//
export const LIMBS = { from: 70, gap: 62, odds: [0.2, 0.45], reach: 0.75 }

/**
 * Lays an eye's root.
 * @param {() => number} rng - Seeded random
 * @param {Object} spec
 * @param {number} spec.x - The stalk's foot X (world)
 * @param {number} spec.y - The ground line's Y there
 * @param {number} spec.width - The stalk's width at its foot (px)
 * @param {Array<Object>} spec.line - The line it runs into, the way along it (root-path.js points)
 * @param {(x: number, y: number) => boolean} spec.soil - Whether a root may lie at a point
 * @param {number} [spec.reach=REACH] - How far along the line it joins it (of the line's depth)
 * @param {number[]} [spec.sway=SWAY] - How far aside it wanders (px)
 * @returns {{main: Array<Object>, last: number}} Its points, and the index of the line's point it has run on to
 */
export function lay(rng, { x, y, width, line, soil: inSoil, reach = REACH, sway = SWAY }) {
  const soil = (px, py) => py < y + FREE || inSoil(px, py)
  const under = line.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(line[best].x - x) ? i : best), 0)
  const along = Math.min(REACH_MOST, Math.max(REACH_LEAST, (line[under].y - y) * reach))
  const join = Path.indexAt(line, line[under].s + along)
  const foot = { x, y: y + DIP }
  const main = Path.even(Path.settled([{ x, y: y - TOP }, ...Path.sweep(foot, { x: 0, y: 1 }, line[join], Path.wayAt(line, join))], soil))
  Growth.meander(rng, main, soil, sway)
  Path.cutEnd(main, line)
  const met = Path.nearest(line, main[main.length - 1])
  RootNet.widen(main, width, line[met].w * JOIN)
  const last = Path.indexAt(line, line[met].s + RUN)
  slim(main, width)
  Growth.thicken(rng, main, THICK, RootNet.NECK)
  fadeInto(main, line.slice(met + 1, last + 1))
  return { main, last }
}
//
// No wider than its narrowing from the stalk's foot till it swells into its
// line.
//
function slim(pts, width) {
  const long = pts[pts.length - 1].s
  pts.forEach(p => {
    const thin = width * (1 - (1 - SLIM) * p.s / long)
    const join = Math.max(0, 1 - (long - p.s) / FLARE)
    p.w = Math.min(p.w, thin + (p.w - thin) * join * join)
  })
}
//
// Its run on inside its line, thinning to nothing.
//
function fadeInto(main, run) {
  const end = main[main.length - 1]
  run.forEach((p, i) => main.push({ x: p.x, y: p.y, s: 0, w: end.w * (1 - (i + 1) / run.length) }))
  Path.measure(main)
}
