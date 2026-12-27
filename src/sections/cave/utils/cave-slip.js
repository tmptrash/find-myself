//
// The hero's slipping on the muddy rocks (Layout.PLATFORMS `muddy`): there he
// gets to the pace he runs at, and loses it, only over MUD_EASE s or so (he
// goes on, thinning, for his pace times that: some 32 px from a full run), so
// he slides on as he stops, as he turns and as he lands. In the air and on
// any other ground his pace is his run's own, but forgotten only over
// AIR_EASE s: the keys let go just before he lands, he still slides on.
// He is moved by whole pixels, as he runs, what is left of one carried on.
//
const MUD_EASE = 0.14
const AIR_EASE = 0.22
const STILL = 6

/**
 * Creates the hero's slip: none yet.
 * @returns {Object} Slip inst
 */
export function create() {
  return { v: 0, carry: 0 }
}

/**
 * How far his slipping moves him this frame, over what he runs himself.
 * @param {Object} inst - Slip inst
 * @param {boolean} isOnMud - He stands on a muddy rock
 * @param {number} run - The pace he runs at (px/s, left below 0)
 * @param {number} dt - Seconds since the last frame
 * @returns {number} Whole px to move him by
 */
export function onUpdate(inst, isOnMud, run, dt) {
  if (!isOnMud) {
    inst.v = run === 0 ? inst.v * Math.exp(-dt / AIR_EASE) : run
    inst.carry = 0
    return 0
  }
  inst.v = run + (inst.v - run) * Math.exp(-dt / MUD_EASE)
  if (run === 0 && Math.abs(inst.v) < STILL) inst.v = 0
  const dx = (inst.v - run) * dt + inst.carry
  const step = Math.round(dx)
  inst.carry = inst.v === run ? 0 : dx - step
  return step
}

/**
 * He is set down somewhere anew: no pace of his is left.
 * @param {Object} inst - Slip inst
 */
export function clear(inst) {
  inst.v = 0
  inst.carry = 0
}
