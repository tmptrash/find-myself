import { perlin2 } from '../../../utils/gradient-noise.js'
//
// The long ups and downs of the forest's ground: all that stands, lies, walks and grows on it goes by them. They only
// rise over the old flat line, never under it, so the lake, the burrows and the soil's deep stay where they are.
//
// Where something stands (`marks`) the ground is level, as high over the flat line as the mark says; between two marks it goes
// over from the one height to the other with hills and hollows of its own on the way: WAVES (how high, how long, px) in full
// where the marks are WIDE px apart or more, lower the nearer they are, coming up within EASE px of a mark; a hollow takes up to
// DIP of the height the ground would have there.
//
const WAVES = [{ up: 46, len: 340 }, { up: 7, len: 150 }]
const WIDE = 320
const EASE = 160
const DIP = 0.6
const SWING = 0.55
const ROW = 0.5
//
// The forest's own hills (ofForest), alike in the level and in the menu's backdrop: they rise up to ROOM px with all that swells on
// them; what stands on them stands on level ground UP px high, `half` px to either side (HALF), the right tree, the eyes and the right
// mushroom (the way from mushroom to eye to eye to branch) all at one height. SHORE and MOUTH: how far from the lake and from the cave's
// mouth they begin and end; past the mouth they begin anew LEDGE px from its far edge. AFTER_TRUNK: how far right of the left tree's middle its level ground reaches.
//
const FOREST_SEED = 110
const SHORE = 14
const MOUTH = 46
const LEDGE = 12
const HALF = { trunk: 30, stump: 40, rightStump: 44, rightTree: 34, eye: 16, tramp: 20 }
const AFTER_TRUNK = 24
export const ROOM = 80
export const UP = { leftTree: 14, burrow: 22, stump: 46, chain: 40, anthill: 46, backEye: 34, rightStump: 38, bank: 34 }

/**
 * Lays the hills of a stretch of ground.
 * @param {Object} cfg
 * @param {number} cfg.x1 - Its left end (world X)
 * @param {number} cfg.x2 - Its right end
 * @param {Array<{x1: number, x2: number, up: number}>} cfg.marks - Where it is level and how high (px), left to right, none over another
 * @param {number} cfg.most - It never rises higher (px)
 * @param {number} cfg.seed - Which hills
 * @param {number} [cfg.past=0] - How far right of its own place in the level all of it stands (px)
 * @returns {Object} Hills inst
 */
export function create({ x1, x2, marks, most, seed, past = 0 }) {
  const from = Math.floor(x1)
  const line = [{ x1: -Infinity, x2: x1, up: 0 }, ...marks, { x1: x2, x2: Infinity, up: 0 }]
  let next = 1
  const heights = Float32Array.from({ length: Math.ceil(x2) - from + 1 }, (_, i) => {
    const x = Math.min(x2, from + i)
    while (next < line.length - 1 && line[next].x2 < x) next++
    return Math.min(most, heightBetween(line[next - 1], line[next], x, seed, past))
  })
  return { from, heights }
}

/**
 * How high the ground stands over the flat line.
 * @param {Object} inst - Hills inst
 * @param {number} x - World X
 * @returns {number} Px up: 0 before its left end, past the right one as high as there
 */
export function heightAt({ from, heights }, x) {
  const at = x - from
  const i = Math.floor(at)
  if (i < 0) return 0
  if (i >= heights.length - 1) return heights[heights.length - 1]
  return heights[i] + (heights[i + 1] - heights[i]) * (at - i)
}

/**
 * The forest's hills between all that stands in the same place at every entry.
 * @param {Object} at - Where that is (X)
 * @param {number} at.lakeX2 - The lake's right end
 * @param {number} at.flowerX - The water flower's foot
 * @param {number} at.leftTreeX - The left big tree's trunk
 * @param {{x1: number, x2: number}} at.burrow - The apple bug's burrow
 * @param {number} at.leftTrampX - The mushroom by it
 * @param {number} at.stumpX - The left stump
 * @param {number} at.rightTreeX - The right big tree's trunk
 * @param {Array<number>} at.eyeXs - The stalk-eyes between that tree and the anthill
 * @param {number} at.trampX - The right mushroom
 * @param {{x1: number, x2: number}} at.anthill - The anthill
 * @param {number} at.backEyeX - The stalk-eye past it
 * @param {number} at.rightStumpX - The right stump, past that
 * @param {number} at.mouthX - The left edge of the cave's mouth
 * @param {{x1: number, x2: number}} at.bank - The ground past it: from the mouth's far edge to the level's end
 * @param {number} [at.past=0] - As create()'s
 * @param {number} most - They never rise higher (px)
 * @returns {Object} Hills inst
 */
export function ofForest(at, most) {
  const x1 = at.lakeX2 + SHORE
  const chain = [
    around(at.rightTreeX, HALF.rightTree, UP.chain),
    around(at.trampX, HALF.tramp, UP.chain),
    ...at.eyeXs.map(x => around(x, HALF.eye, UP.chain))
  ].sort((a, b) => a.x1 - b.x1)
  return create({
    x1,
    x2: at.bank.x2,
    most,
    seed: FOREST_SEED,
    past: at.past,
    marks: [
      { x1: Math.max(x1, at.flowerX - HALF.trunk), x2: at.leftTreeX + AFTER_TRUNK, up: UP.leftTree },
      { x1: at.burrow.x1, x2: at.leftTrampX + HALF.tramp, up: UP.burrow },
      around(at.stumpX, HALF.stump, UP.stump),
      ...chain,
      { ...at.anthill, up: UP.anthill },
      around(at.backEyeX, HALF.eye, UP.backEye),
      around(at.rightStumpX, HALF.rightStump, UP.rightStump),
      { x1: at.mouthX - MOUTH, x2: at.bank.x1 + LEDGE, up: 0 },
      { x1: at.bank.x2 - 1, x2: at.bank.x2, up: UP.bank }
    ]
  })
}
function around(x, half, up) {
  return { x1: x - half, x2: x + half, up }
}
//
// On its way from one mark to the next.
//
function heightBetween(left, right, x, seed, past) {
  if (x <= left.x2) return left.up
  if (x >= right.x1) return right.up
  const wide = right.x1 - left.x2
  const base = left.up + (right.up - left.up) * eased((x - left.x2) / wide)
  const full = eased(Math.min(x - left.x2, right.x1 - x) / Math.min(EASE, wide / 2)) * Math.min(1, wide / WIDE)
  const swell = WAVES.reduce((sum, { up, len }, i) => sum + shareAt((x - past) / len, seed + i) * up, 0)
  return base + full * (swell - base * DIP)
}
//
// 0 in the deepest hollow … 1 on the highest top.
//
function shareAt(at, seed) {
  return Math.max(0, Math.min(1, (perlin2(at, ROW, seed) + SWING) / SWING / 2))
}
function eased(t) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}
