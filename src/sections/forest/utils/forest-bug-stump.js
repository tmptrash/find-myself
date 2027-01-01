import * as Way from './forest-bug-way.js'
//
// The apple bug's way over the stump (forest-bug-way.js): along the ground, up the stump's side, over its cut and down
// its other side. BEFORE px of the ground either side of it, measured every GROUND_STEP px; the stump's foot stands
// FLARE px farther out than its cut. The way is rounded the widest at the foot, where the body's back is on the inside of the
// bend, and the least at the cut's edges (EASE, px).
//
const BEFORE = 130
const GROUND_STEP = 13
const FLARE = 5
const EASE = { ground: 24, foot: 30, top: 17 }
//
// It gets onto the way, and off it, with its middle BESIDE px off the stump's side; up there it lies with its snout
// SNOUT_IN px short of the cut's far edge, its tail hanging down over the other one.
//
const BESIDE = 46
const SNOUT_IN = 3

/**
 * Lays the way over a stump.
 * @param {Object} cfg
 * @param {{x1: number, x2: number, y: number}} cfg.stump - Its cut
 * @param {function(number): number} cfg.standAt - World Y of the ground at a world X
 * @param {number} cfg.zoom - The bug's size over the level's
 * @param {number} cfg.high - How high over its feet the body's middle runs (px)
 * @param {number} cfg.front - How far its snout is before its middle, its neck low (px)
 * @returns {Object} `way`; `beside` the world x it starts from and comes down to, and `top` how far along the way it lies up there, each by the side (-1 left, 1 right): the side it is on, the way it faces
 */
export function create({ stump, standAt, zoom, high, front }) {
  const { x1, x2, y } = stump
  const left = x1 - FLARE * zoom
  const right = x2 + FLARE * zoom
  const before = groundLine(standAt, left - BEFORE * zoom, left)
  const after = groundLine(standAt, right, right + BEFORE * zoom)
  const corners = [...before, { x: x1, y }, { x: x2, y }, ...after]
  const at = lengths(corners)
  const foot = before.length - 1
  const marks = [
    { at: 0, ease: EASE.ground },
    { at: at[foot], ease: EASE.foot },
    { at: at[foot + 1], ease: EASE.top },
    { at: at[foot + 2], ease: EASE.top },
    { at: at[foot + 3], ease: EASE.foot },
    { at: at[at.length - 1], ease: EASE.ground }
  ]
  const way = Way.createOver({ corners, high, easeAt: s => easeBy(marks, s) * zoom })
  const snout = front + SNOUT_IN * zoom
  return {
    way,
    beside: { [-1]: x1 - BESIDE * zoom, 1: x2 + BESIDE * zoom },
    top: { [-1]: Way.onFloor(way, x1 + snout), 1: Way.onFloor(way, x2 - snout) }
  }
}
function groundLine(standAt, x1, x2) {
  const count = Math.round((x2 - x1) / GROUND_STEP)
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = x1 + (x2 - x1) * i / count
    return { x, y: standAt(x) }
  })
}
function lengths(corners) {
  const at = [0]
  for (let i = 1; i < corners.length; i++) at.push(at[i - 1] + Math.hypot(corners[i].x - corners[i - 1].x, corners[i].y - corners[i - 1].y))
  return at
}
function easeBy(marks, s) {
  const n = Math.max(1, marks.findIndex(mark => mark.at >= s))
  const a = marks[n - 1]
  const b = marks[n]
  return a.ease + (b.ease - a.ease) * Math.max(0, Math.min(1, (s - a.at) / (b.at - a.at)))
}
