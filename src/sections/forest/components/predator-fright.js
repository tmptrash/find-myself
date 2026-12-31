//
// The centipede's fright at a bomb bursting by it. It is off at once, the very
// frame of the burst (predator-move.js runs it), turning round as it runs;
// the first SCARED_SEC s of the run its eye is wide open and it hisses with
// its mouth open. The eye goes wide and back at WIDE_EASE per second. For as long as it runs away or is afraid its antennae lie
// pressed to its back (inst.fear: 0 up … 1 laid, eased at FEAR_EASE per second).
//
const SCARED_SEC = 0.6
const WIDE_EASE = 24
const FEAR_EASE = 9

/**
 * Sets up the calm state (once, as the centipede is made).
 * @param {Object} inst - Predator inst
 */
export function init(inst) {
  inst.eyeWide = 0
  inst.scaredLeft = 0
  inst.fear = 0
  inst.isAfraid = false
}

/**
 * Frightens it: how it looks and sounds, its run is the caller's to start.
 * @param {Object} inst - Predator inst
 */
export function start(inst) {
  inst.scaredLeft = SCARED_SEC
}

/**
 * Lets the fright run out and the eye back to its size, whatever it does;
 * called every frame.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 */
export function settle(inst, dt) {
  inst.scaredLeft = Math.max(0, inst.scaredLeft - dt)
  inst.eyeWide += ((isHissing(inst) ? 1 : 0) - inst.eyeWide) * Math.min(1, dt * WIDE_EASE)
  inst.fear += ((isAfraid(inst) ? 1 : 0) - inst.fear) * Math.min(1, dt * FEAR_EASE)
}

/**
 * Whether it hisses at the burst now, its mouth open.
 * @param {Object} inst - Predator inst
 * @returns {boolean}
 */
export function isHissing(inst) {
  return inst.scaredLeft > 0
}

/**
 * Whether it runs away from something or is afraid yet (led, its owner tells it: inst.isAfraid).
 * @param {Object} inst - Predator inst
 * @returns {boolean}
 */
export function isAfraid(inst) {
  return inst.isLed ? inst.isAfraid : isHissing(inst) || inst.state === 'flee' || inst.islandRetreatX != null
}
