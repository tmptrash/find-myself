import * as MeasuredWay from '../../../utils/measured-way.js'
//
// The anthill laid out, px from the middle of its mound on the ground's line (y down).
// As a real nest is: a winding shaft, passages sloping down off it on both sides and running
// out into rounded chambers of all sizes, spread wide as a tree's crown, a way in at the mound's top
// and one down each of its sides.
// Seeds are kept high up, where it is dry, the cocoons in the warmth under the mound, the grubs
// and the eggs below them, the queen in the deepest chamber, the rubbish off to a side.
//
// A passage runs smoothly through its points; the ones after the first two start on one
// of those, the last point of each lies in the chamber it leads to. A chamber's `y` is its floor's.
//
export const HOLDS = { SEEDS: 'seeds', COCOONS: 'cocoons', GRUBS: 'grubs', EGGS: 'eggs', QUEEN: 'queen', RUBBISH: 'rubbish', REST: 'rest' }
export const MOUND = { half: 76, high: 55 }
export const HOLES = [{ x: -4, y: -52, rx: 6.6, ry: 2.5 }, { x: -41, y: -5, rx: 4.6, ry: 3.4 }, { x: 25, y: -22, rx: 3.2, ry: 2.3 }]
export const CHAMBERS = [
  { holds: HOLDS.SEEDS, x: -62, y: 45, w: 64, h: 27 },
  { holds: HOLDS.REST, x: 52, y: 37, w: 46, h: 20 },
  { holds: HOLDS.COCOONS, x: -88, y: 97, w: 62, h: 28 },
  { holds: HOLDS.SEEDS, x: 72, y: 86, w: 62, h: 27 },
  { holds: HOLDS.GRUBS, x: -56, y: 148, w: 64, h: 27 },
  { holds: HOLDS.RUBBISH, x: 104, y: 130, w: 38, h: 18 },
  { holds: HOLDS.EGGS, x: 50, y: 151, w: 58, h: 25 },
  { holds: HOLDS.QUEEN, x: -2, y: 205, w: 88, h: 36 }
]
const PASSAGES = [
  { half: 5, through: [[-4, -50], [-3, -20], [2, 4], [-4, 24], [4, 46], [12, 66], [5, 90], [-7, 112], [-5, 136], [6, 158], [2, 184]], to: 7 },
  { half: 4, through: [[-41, -5], [-43, 6], [-50, 17], [-56, 32]], to: 0 },
  { half: 4, through: [[25, -22], [31, -4], [43, 10], [50, 26]], to: 1 },
  { half: 4, through: [[-4, 24], [-18, 28], [-34, 36], [-46, 39]], to: 0 },
  { half: 3.8, through: [[-1, 14], [12, 19], [26, 28], [40, 31]], to: 1 },
  { half: 4, through: [[8, 56], [24, 61], [42, 74], [56, 79]], to: 3 },
  { half: 4, through: [[11, 70], [-14, 73], [-42, 80], [-70, 89]], to: 2 },
  { half: 3.8, through: [[-92, 91], [-99, 112], [-88, 128], [-70, 140]], to: 4 },
  { half: 4, through: [[-5, 108], [-20, 114], [-30, 128], [-42, 140]], to: 4 },
  { half: 3.5, through: [[82, 80], [98, 92], [106, 106], [104, 122]], to: 5 },
  { half: 4, through: [[1, 98], [18, 108], [28, 126], [38, 143]], to: 6 },
  { half: 3.6, through: [[46, 146], [44, 166], [34, 180], [22, 192]], to: 7 }
]
const STEP = 5
//
// A chamber's roof is an arch over a floor nearly flat: so much of its height is over
// its widest place. Openings run into one another by JOIN px.
//
const ARCH = 0.74
const JOIN = 9

/**
 * The passages as rows of points, evenly spaced.
 */
export const LINES = PASSAGES.map(({ half, through, to }) => ({ half, to, line: evenLine(through.map(([x, y]) => ({ x, y }))) }))

/**
 * The box everything under the ground lies in, its walls' crumbs too.
 */
export const BOX = { x1: -132, y1: 0, x2: 136, y2: 224 }

/**
 * How far a point is from the open: under 0 in a passage or a chamber.
 * @param {number} x - Px from the mound's middle
 * @param {number} y - Px under the ground's line
 * @returns {number} Px, about
 */
export function depthAt(x, y) {
  let near = Infinity
  CHAMBERS.forEach(chamber => (near = joined(near, chamberDepth(chamber, x, y))))
  LINES.forEach(({ half, line }) => (near = joined(near, lineDistance(line, x, y) - half)))
  return near
}
function evenLine(points) {
  const fine = Array.from({ length: (points.length - 1) * STEP * 2 + 1 }, (_, i) => MeasuredWay.flowing(points, i / STEP / 2))
  const way = MeasuredWay.measured(fine)
  const long = way.at(-1).s
  const count = Math.max(2, Math.round(long / STEP))
  return Array.from({ length: count + 1 }, (_, i) => {
    const { x, y } = MeasuredWay.pointAt(way, long * i / count)
    return { x, y }
  })
}
function chamberDepth({ x: cx, y: floor, w, h }, x, y) {
  const dx = x - cx
  const dy = y - (floor - h * (1 - ARCH))
  const rx = w / 2
  const ry = h * (dy < 0 ? ARCH : 1 - ARCH)
  const far = Math.hypot(dx / rx, dy / ry)
  const steep = Math.hypot(dx / rx / rx, dy / ry / ry)
  return steep < 1e-6 ? -ry : far * (far - 1) / steep
}
function lineDistance(line, x, y) {
  let least = Infinity
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const dx = line[i].x - a.x
    const dy = line[i].y - a.y
    const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
    least = Math.min(least, Math.hypot(x - a.x - dx * u, y - a.y - dy * u))
  }
  return least
}
function joined(a, b) {
  if (a === Infinity) return b
  const u = Math.max(0, JOIN - Math.abs(a - b)) / JOIN
  return Math.min(a, b) - u * u * JOIN / 4
}
