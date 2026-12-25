import * as MeasuredWay from '../../../utils/measured-way.js'
//
// The anthill laid out, px from the middle of its mound on the ground's line (y down).
// As a real nest is: more or less upright shafts bearing flat-floored chambers on their
// sides, the largest and the closest together near the top, fewer and farther apart the deeper.
// Seeds are kept high up, where it is dry, the cocoons in the warmth under the mound, the grubs
// and the eggs below them, the queen in the deepest chamber, the rubbish off to a side.
//
// A passage runs smoothly through its points; the ones after the first two start on one
// of those, the last point of each lies in the chamber it leads to. A chamber's `y` is its floor's.
//
export const HOLDS = { SEEDS: 'seeds', COCOONS: 'cocoons', GRUBS: 'grubs', EGGS: 'eggs', QUEEN: 'queen', RUBBISH: 'rubbish', REST: 'rest' }
export const MOUND = { half: 46, high: 33 }
export const HOLES = [{ x: 7, y: -21, rx: 4.4, ry: 3 }, { x: -25, y: -9, rx: 3.1, ry: 2.2 }, { x: 31, y: -6, rx: 2.4, ry: 1.7 }]
export const CHAMBERS = [
  { holds: HOLDS.SEEDS, x: -45, y: 35, w: 66, h: 19 },
  { holds: HOLDS.REST, x: 28, y: 29, w: 40, h: 14 },
  { holds: HOLDS.COCOONS, x: -66, y: 71, w: 58, h: 17 },
  { holds: HOLDS.SEEDS, x: 24, y: 63, w: 46, h: 16 },
  { holds: HOLDS.GRUBS, x: -48, y: 109, w: 56, h: 17 },
  { holds: HOLDS.RUBBISH, x: 24, y: 103, w: 32, h: 13 },
  { holds: HOLDS.EGGS, x: 12, y: 140, w: 42, h: 15 },
  { holds: HOLDS.QUEEN, x: -40, y: 161, w: 68, h: 24 }
]
const PASSAGES = [
  { half: 4.4, through: [[7, -21], [5, -6], [3, 10], [-3, 28], [-1, 48], [-9, 68], [-8, 90], [-15, 112], [-12, 130], [-22, 152]], to: 7 },
  { half: 3.7, through: [[-25, -9], [-27, 2], [-32, 14], [-35, 29]], to: 0 },
  { half: 3.5, through: [[1, 16], [9, 22], [20, 25]], to: 1 },
  { half: 3.6, through: [[-2, 34], [-11, 33], [-22, 31]], to: 0 },
  { half: 3.4, through: [[-3, 53], [6, 58], [16, 59]], to: 3 },
  { half: 3.5, through: [[-8, 66], [-24, 65], [-46, 66]], to: 2 },
  { half: 3.4, through: [[-66, 67], [-74, 82], [-66, 95], [-56, 104]], to: 4 },
  { half: 3.5, through: [[-11, 101], [-20, 106], [-32, 105]], to: 4 },
  { half: 3.1, through: [[-8, 92], [2, 99], [15, 99]], to: 5 },
  { half: 3.4, through: [[-13, 122], [-4, 133], [4, 136]], to: 6 }
]
const STEP = 5
//
// A chamber's roof is an arch over a floor nearly flat: so much of its height is over
// its widest place. Openings run into one another by JOIN px.
//
const ARCH = 0.72
const JOIN = 4

/**
 * The passages as rows of points, evenly spaced.
 */
export const LINES = PASSAGES.map(({ half, through, to }) => ({ half, to, line: evenLine(through.map(([x, y]) => ({ x, y }))) }))

/**
 * The box everything under the ground lies in, its walls' crumbs too.
 */
export const BOX = { x1: -112, y1: 0, x2: 66, y2: 178 }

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
