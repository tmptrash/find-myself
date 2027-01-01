//
// The centipede thrown up by a bomb bursting by it. Every segment of its body has a height of its own over where
// it runs (`up`, px) and flies there by itself (GRAVITY, px/s²): the nearer the burst, the harder it is kicked — MOST px/s right by it, LEAST at
// REACH px, nothing past that —, and the segments pull at each other (PULL of how much higher the neighbour is, DRAG of how much faster),
// so the body goes up in an arch over the burst and comes down one part after the other. With a stick on its back it is thrown LOADED as hard.
// A segment that comes down harder than BOUNCE_FROM px/s leaps up again with BOUNCE of it.
//
const REACH = 300
const MOST = 520
const LEAST = 150
const LOADED = 0.5
//
// Starting at a bang it is safe from every segment leaps by a speed of its own, TWITCH.least..+range px/s: a few px.
//
const TWITCH = { least: 170, range: 170 }
const GRAVITY = 1900
const PULL = 700
const DRAG = 9
const BOUNCE_FROM = 130
const BOUNCE = 0.24
const STEP = 1 / 240
const MAX_DT = 0.05
//
// Every FALL_EVERY-th segment is heard and kicks up soil as it comes down harder than FALL_FROM px/s.
//
const FALL_EVERY = 5
const FALL_FROM = 180
//
// Its feet keep to the ground till their segment is HANG px up; then they hang from it and paddle, so many px fore and aft and up (PADDLE), at
// PACE rad/s, each LAG rad after the one before.
//
export const HANG = 4
const PADDLE = { along: 5, up: 2.5, pace: 30, lag: 1.9 }

/**
 * Nobody has thrown it yet (once, as it is made).
 * @param {Object} inst - Predator inst
 */
export function init(inst) {
  inst.tossT = 0
  inst.isTossed = false
  inst.onFall = null
}

/**
 * A burst throws up what of it stands on the ground.
 * @param {Object} inst - Predator inst
 * @param {number} burstX - World X of the burst
 * @param {{x1: number, x2: number}} ground - Where the burst gets at it: not in the water, not in its cave
 * @param {boolean} isLoaded - A stick lies on its back
 */
export function start(inst, burstX, ground, isLoaded) {
  const share = isLoaded ? LOADED : 1
  inst.segments.forEach(seg => {
    const near = 1 - Math.abs(seg.x - burstX) / REACH
    if (near <= 0 || seg.x < ground.x1 || seg.x > ground.x2) return
    seg.upSpeed = Math.max(seg.upSpeed, (LEAST + (MOST - LEAST) * near * near) * share)
    inst.isTossed = true
  })
}

/**
 * It starts at a bang: a little leap of every part of it.
 * @param {Object} inst - Predator inst
 * @param {number} hard - How hard: 0 … 1
 */
export function twitch(inst, hard) {
  inst.segments.forEach(seg => (seg.upSpeed = Math.max(seg.upSpeed, (TWITCH.least + Math.random() * TWITCH.range) * hard)))
  inst.isTossed = true
}

/**
 * Takes its height off the body again, before the body is laid anew.
 * @param {Object} inst - Predator inst
 */
export function drop({ isTossed, segments }) {
  isTossed && segments.forEach(seg => (seg.y += seg.up))
}

/**
 * Flies it on and lifts the body, laid on the ground, to where it is.
 * @param {Object} inst - Predator inst
 * @param {number} dt - Seconds
 */
export function onUpdate(inst, dt) {
  if (!inst.isTossed) return
  const { segments } = inst
  const gone = Math.min(dt, MAX_DT)
  const steps = Math.ceil(gone / STEP)
  inst.tossT += gone
  for (let i = 0; i < steps; i++) fly(inst, gone / steps)
  segments.forEach(seg => (seg.y -= seg.up))
  inst.isTossed = segments.some(seg => seg.up > 0 || seg.upSpeed > 0)
}

/**
 * Whether a leg's segment is so high that the leg hangs from it.
 * @param {Object} inst - Predator inst
 * @param {Object} leg
 * @returns {boolean}
 */
export function isAloft({ isTossed, segments }, leg) {
  return isTossed && segments[leg.seg].up > HANG
}

/**
 * How far a hanging leg's foot has paddled from where it hangs.
 * @param {Object} inst - Predator inst
 * @param {Object} leg
 * @returns {{x: number, y: number}} Px
 */
export function paddle(inst, leg) {
  const turn = inst.tossT * PADDLE.pace + leg.seg * PADDLE.lag + leg.side
  return { x: Math.cos(turn) * PADDLE.along * leg.size, y: Math.sin(turn) * PADDLE.up * leg.size }
}
//
// One step of the flight: the pull of the neighbours first, as all of them stand, then each on its own.
//
function fly(inst, dt) {
  const { segments } = inst
  segments.forEach((seg, i) => {
    const front = segments[i - 1] ?? seg
    const back = segments[i + 1] ?? seg
    seg.upPull = PULL * (front.up + back.up - 2 * seg.up) + DRAG * (front.upSpeed + back.upSpeed - 2 * seg.upSpeed)
  })
  segments.forEach((seg, i) => {
    seg.upSpeed += (seg.upPull - GRAVITY) * dt
    seg.up += seg.upSpeed * dt
    seg.up <= 0 && land(inst, seg, i)
  })
}
function land(inst, seg, index) {
  const speed = -seg.upSpeed
  seg.up = 0
  seg.upSpeed = speed > BOUNCE_FROM ? speed * BOUNCE : 0
  index % FALL_EVERY === 0 && speed > FALL_FROM && inst.onFall?.(seg.x, seg.y + seg.radius, Math.min(1, speed / MOST))
}
