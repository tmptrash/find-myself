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
// mushroom (the way from mushroom to eye to eye to branch) all at one height. SHORE: how far from the lake
// they begin; past the cave's mouth they begin anew LEDGE px from its far edge. AFTER_TRUNK: how far right of the left tree's middle its level ground reaches.
//
// From the last eye before the anthill to the cave's mouth the ground goes down (`fall`), as a hillside does: shelves, steps, low humps and shallow
// dips on the way (ROUGH: how high, how long, px), each slighter than what has been gone down before it, so that an apple sent off there
// rolls on past the anthill (`bare`). Right of that it is all but even, an easy slope with GENTLE of the roughness, no steeper anywhere than the grass holds an apple on: into the cave it
// comes only if it is rolled there. FALL: how high it is at the left and the right end of the anthill (px). ROUGH_EASE: how far from the places on the way the roughness is in full.
//
const FOREST_SEED = 110
const SHORE = 14
const LEDGE = 12
const HALF = { trunk: 30, stump: 40, rightTree: 34, eye: 16, tramp: 20 }
const AFTER_TRUNK = 24
export const ROOM = 80
export const UP = { leftTree: 14, burrow: 22, stump: 46, chain: 54, bank: 34 }
const ROUGH = [{ up: 22, len: 210 }, { up: 8, len: 74 }]
const ROUGH_SEED = 60
const ROUGH_EASE = 90
const GENTLE = 0.07
const FALL = { anthill: [49, 43.5] }

/**
 * Lays the hills of a stretch of ground.
 * @param {Object} cfg
 * @param {number} cfg.x1 - Its left end (world X)
 * @param {number} cfg.x2 - Its right end
 * @param {Array<{x1: number, x2: number, up: number}>} cfg.marks - Where it is level and how high (px), left to right, none over another
 * @param {number} cfg.most - It never rises higher (px)
 * @param {number} cfg.seed - Which hills
 * @param {number} [cfg.past=0] - How far right of its own place in the level all of it stands (px)
 * @param {Array<{x: number, up: number, rough: number}>|null} [cfg.fall=null] - Places of a stretch where it goes down, left to right, each lower than the one before; `rough`: how
 *   uneven the way to it is (1: in full)
 * @returns {Object} Hills inst
 */
export function create({ x1, x2, marks, most, seed, past = 0, fall = null }) {
  const from = Math.floor(x1)
  const line = [{ x1: -Infinity, x2: x1, up: 0 }, ...marks, { x1: x2, x2: Infinity, up: 0 }]
  const falling = fall && { x1: fall[0].x, x2: fall.at(-1).x }
  const steeps = fall && steepsOf(fall)
  let next = 1
  const heights = Float32Array.from({ length: Math.ceil(x2) - from + 1 }, (_, i) => {
    const x = Math.min(x2, from + i)
    if (falling && x >= falling.x1 && x <= falling.x2) return heightOnFall(fall, steeps, x, seed, past)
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
 * @returns {Object} Hills inst; `bare`: {x1, x2} of where an apple rolls down by itself
 */
export function ofForest(at, most) {
  const x1 = at.lakeX2 + SHORE
  const chain = [
    around(at.rightTreeX, HALF.rightTree, UP.chain),
    around(at.trampX, HALF.tramp, UP.chain),
    ...at.eyeXs.map(x => around(x, HALF.eye, UP.chain))
  ].sort((a, b) => a.x1 - b.x1)
  const lastEye = chain.at(-1)
  const top = (lastEye.x1 + lastEye.x2) / 2
  const { x1: moundX1, x2: moundX2 } = at.anthill
  const easy = [at.backEyeX, at.rightStumpX, at.mouthX].map(x => ({ x, up: FALL.anthill[1] * (at.mouthX - x) / (at.mouthX - moundX2), rough: GENTLE }))
  const hills = create({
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
      { x1: at.mouthX, x2: at.bank.x1 + LEDGE, up: 0 },
      { x1: at.bank.x2 - 1, x2: at.bank.x2, up: UP.bank }
    ],
    fall: [
      { x: top, up: UP.chain, rough: 1 },
      { x: moundX1, up: FALL.anthill[0], rough: 1 },
      { x: moundX2, up: FALL.anthill[1], rough: 1 },
      ...easy
    ]
  })
  return { ...hills, bare: { x1: top, x2: moundX2 } }
}
function around(x, half, up) {
  return { x1: x - half, x2: x + half, up }
}
//
// How steep the fall is at each of its places (px up a px, under 0): between the steepness of the stretches on either side, their
// harmonic mean, so that the line through them goes down all the way.
//
function steepsOf(fall) {
  const legs = fall.slice(1).map(({ x, up }, i) => (up - fall[i].up) / (x - fall[i].x))
  return fall.map((_, i) => {
    const before = legs[Math.max(0, i - 1)]
    const after = legs[Math.min(legs.length - 1, i)]
    return 2 * before * after / (before + after)
  })
}
function heightOnFall(fall, steeps, x, seed, past) {
  const n = Math.max(1, fall.findIndex(place => place.x >= x))
  const from = fall[n - 1]
  const to = fall[n]
  const wide = to.x - from.x
  const t = (x - from.x) / wide
  const u = 1 - t
  const even = from.up * u * u * (1 + 2 * t) + to.up * t * t * (3 - 2 * t) + steeps[n - 1] * wide * t * u * u - steeps[n] * wide * t * t * u
  const full = eased(Math.min(x - from.x, to.x - x) / ROUGH_EASE) * Math.min(1, wide / WIDE) * to.rough
  return Math.max(0, even + full * ROUGH.reduce((sum, { up, len }, i) => sum + perlin2((x - past) / len, ROW, seed + ROUGH_SEED + i) * up, 0))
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
