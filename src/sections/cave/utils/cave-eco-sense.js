import * as Surface from './cave-surface.js'
//
// What the burrows' animals can know of one another (cave-eco.js): no one
// is ever told where another is — each finds out by its own senses, and
// only what those can reach.
// - Tremors. Whatever shakes the ground (a landing, a footfall, a rolling
//   woodlouse, a worm working near the top, a newt's dash, the climber's
//   hand taking hold) leaves a tremor: where, on which floor, how strong
//   (0 … 1) and what made it (SRC). It runs through the soil of that one
//   floor only — REACH px for a tremor of strength 1, in proportion for a
//   weaker one — fading evenly to nothing at its reach. The last TREMORS
//   of them are kept; one older than KEEP s is forgotten. A tremor made on
//   no floor (floor -1: on a stone hanging in the air) is not kept at all.
//   What feels it learns the spot it came from, never who made it.
// - Sight: a straight line from the eye, no farther than `range`, no
//   wider than `half` rad either side of the way the eye looks, and never
//   through soil.
//
export const SRC = { HERO: 1, WORM: 2, LOUSE: 3, NEWT: 4, BEAST: 5 }
const TREMORS = 32
const REACH = 520
const KEEP = 3

/**
 * Creates the tremors' store (a ring, reused for good).
 * @returns {Object} Tremors
 */
export function create() {
  const inst = {
    x: new Float32Array(TREMORS),
    y: new Float32Array(TREMORS),
    power: new Float32Array(TREMORS),
    floor: new Int8Array(TREMORS).fill(-1),
    src: new Uint8Array(TREMORS),
    t: new Float64Array(TREMORS).fill(-Infinity),
    head: 0,
    count: 0
  }
  return inst
}

/**
 * Leaves a tremor in the ground.
 * @param {Object} inst - Tremors
 * @param {number} now - The world's time (s)
 * @param {number} x - World X it starts at
 * @param {number} y - World Y
 * @param {number} floor - The floor it runs through (-1: none — it is lost)
 * @param {number} power - Its strength, 0 … 1
 * @param {number} src - What made it (SRC)
 */
export function shake(inst, now, x, y, floor, power, src) {
  if (floor < 0 || power <= 0) return
  const i = inst.head
  inst.x[i] = x
  inst.y[i] = y
  inst.power[i] = power
  inst.floor[i] = floor
  inst.src[i] = src
  inst.t[i] = now
  inst.head = (i + 1) % TREMORS
  inst.count++
}

/**
 * The strongest tremor felt at a spot of a floor: of those made after
 * `since` and not yet forgotten, not by `notSrc`, the one that reaches the
 * spot strongest — if at least `least` strong there.
 * @param {Object} inst - Tremors
 * @param {number} now - The world's time (s)
 * @param {number} floor - The floor the feeler stands on
 * @param {number} x - Its world X
 * @param {number} since - Only tremors made after this time
 * @param {number} least - The weakest it can feel
 * @param {number} notSrc - A source it does not heed (its own kind; 0: none)
 * @param {{x: number, y: number, power: number, src: number}} out - Written: where it came from, how strong it is felt, what made it
 * @returns {boolean} Whether one was felt
 */
export function felt(inst, now, floor, x, since, least, notSrc, out) {
  let best = least
  let found = false
  for (let i = 0; i < TREMORS; i++) {
    if (inst.floor[i] !== floor || inst.t[i] <= since || now - inst.t[i] > KEEP || inst.src[i] === notSrc) continue
    const here = inst.power[i] * (1 - Math.abs(inst.x[i] - x) / (REACH * inst.power[i]))
    if (here < best) continue
    best = here
    found = true
    out.x = inst.x[i]
    out.y = inst.y[i]
    out.power = here
    out.src = inst.src[i]
  }
  return found
}

/**
 * Whether an eye sees a spot: within its range, within its cone, no soil
 * between.
 * @param {number} ex - The eye's world X
 * @param {number} ey - The eye's world Y
 * @param {number} dir - The way it looks along the floor: 1 right, -1 left
 * @param {number} x - The spot's world X
 * @param {number} y - The spot's world Y
 * @param {number} range - How far it sees (px)
 * @param {number} half - Half its cone (rad), 0 for all round
 * @returns {boolean}
 */
export function sees(ex, ey, dir, x, y, range, half) {
  const dx = x - ex
  const dy = y - ey
  const d = Math.hypot(dx, dy)
  if (d > range) return false
  if (half > 0 && Math.abs(Math.atan2(dy, dx * dir)) > half) return false
  return d < 1 || !Surface.raycast(ex, ey, dx / d, dy / d, d)
}
