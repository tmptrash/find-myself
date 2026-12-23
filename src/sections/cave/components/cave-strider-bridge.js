import * as Strider from './cave-strider.js'
//
// The striders' bridge: now and then the lake's striders gather in a row
// from the pad plant's leaves over toward the right bank, each rowing to
// and fro about its own spot, a jump apart — as if the hero might cross
// the lake on their backs (each one sinking under him and rowing him on a
// little: he has to jump on to the next one before it goes under). They
// hold the row HOLD_TIME s (for as long as he stands on one of them), then
// scatter and live on their own again, and gather again GATHER_EVERY..
// +RANGE s later (the first time FIRST_GATHER s after the level starts).
// The hero falling into the lake breaks the row up. The striders never take
// him all the way over: none of them, in a row or on its own, comes nearer
// the bank's tip than the row's last spot, and while he stands on one, in a
// row or not, none — not even the one rowing him on — goes on past STOP_GAP
// px short of the trumpeter (its funnel's middle, `stop`: too far to jump to
// the bank from). A row closes up between the leaves and there under him, and
// spreads out again once he is off it.
//
// The spots: the first FIRST_GAP px out from the leaves' edge (a jump
// from them), the last LAST_GAP px short of the bank's tip (seen from the
// leaves, not much more than a jump from it), the others evenly between.
//
const FIRST_GATHER = 6
const GATHER_EVERY = 14
const GATHER_EVERY_RANGE = 10
const HOLD_TIME = 16
const FIRST_GAP = 140
const LAST_GAP = 230
const STOP_GAP = 60

/**
 * Creates the striders' bridge over the lake.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Array<Object>} cfg.striders - The lake's striders (cave-strider.js)
 * @param {number} cfg.from - World X of the pad plant leaves' right edge
 * @param {number} cfg.to - World X of the right bank's tip
 * @param {number} cfg.stop - World X of the trumpeter (the row never takes the hero past it)
 * @returns {Object} Bridge instance
 */
export function create(cfg) {
  const { k, striders, from, to, stop } = cfg
  const first = from + FIRST_GAP
  const last = to - LAST_GAP
  const fence = stop - STOP_GAP
  striders.forEach(strider => Strider.setReach(strider, last))
  return {
    k,
    striders,
    fence,
    slots: spread(striders.length, first, last),
    closeSlots: spread(striders.length, first, fence),
    holdLeft: 0,
    gatherIn: FIRST_GATHER,
    order: [],
    retreated: false,
    fenced: false
  }
}

/**
 * Runs it on: gathering the striders in their row, holding it (while the
 * hero stands on one of them too), scattering them.
 * @param {Object} inst - Bridge instance
 * @param {Object|null} ridden - The strider the hero stands on, or null
 * @param {number} [dt] - Seconds to run it on by (the frame's own when left out)
 */
export function onUpdate(inst, ridden, dt = inst.k.dt()) {
  fenceOff(inst, Boolean(ridden))
  if (inst.holdLeft > 0) {
    retreat(inst, Boolean(ridden))
    ridden || (inst.holdLeft -= dt)
    inst.holdLeft <= 0 && scatter(inst)
    return
  }
  inst.gatherIn -= dt
  inst.gatherIn <= 0 && gather(inst)
}

/**
 * Breaks the row up (the hero fell into the lake): the striders scatter.
 * @param {Object} inst - Bridge instance
 */
export function breakUp(inst) {
  inst.holdLeft > 0 && scatter(inst)
}
//
// Each strider to its spot, left to right as they are now (none rows
// past another); the first, by the leaves, keeps all but still there (the
// hero's first jump from them).
//
function gather(inst) {
  inst.holdLeft = HOLD_TIME
  inst.retreated = false
  inst.order = inst.striders.slice().sort((a, b) => a.x - b.x)
  inst.order.forEach((strider, i) => Strider.setSlot(strider, inst.slots[i], i === 0))
}
//
// None of them goes on past the fence while the hero is on one of them.
//
function fenceOff(inst, ridden) {
  if (ridden === inst.fenced) return
  inst.fenced = ridden
  inst.striders.forEach(strider => Strider.setFence(strider, ridden ? inst.fence : null))
}
//
// The row closed up short of the trumpeter while the hero is on it, spread
// out again once he is off it.
//
function retreat(inst, ridden) {
  if (ridden === inst.retreated || !inst.order.length) return
  inst.retreated = ridden
  const slots = ridden ? inst.closeSlots : inst.slots
  inst.order.forEach((strider, i) => Strider.setSlot(strider, slots[i], i === 0))
}
//
// `count` spots evenly from `first` to `last`.
//
function spread(count, first, last) {
  const steps = Math.max(1, count - 1)
  return Array.from({ length: count }, (_, i) => first + (last - first) * i / steps)
}
function scatter(inst) {
  inst.holdLeft = 0
  inst.retreated = false
  inst.gatherIn = GATHER_EVERY + Math.random() * GATHER_EVERY_RANGE
  inst.striders.forEach(strider => Strider.setSlot(strider, null))
}
