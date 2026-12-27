import * as HeroPicture from './hero-picture.js'
//
// The hero in the air: his body and live legs (hero-legs.js poseAir), laid
// anew each frame, so a jump has no frames of its own to step through. By how fast he
// goes up or down he passes smoothly from one shape to the next (SHAPES): let down a
// little before he leaves the ground, drawn out as he shoots up, gathered up with his legs
// tucked at the top, and reaching for the ground with his feet well before he is
// on it. Everything goes there on springs of its own (PACE, rad/s, no overshoot), the
// front foot quicker than the hind one, so nothing of him moves all at once.
//
// A shape, px over the ground line of a hero standing where he is: his body's top and
// bottom, and his feet (the hind one, the front one: how far over it and how far ahead
// of its hip). TUCK: from which speed on (px/s, up and down) he is gathered up, from
// `least` wholly, over `most` not at all. Running (all of it at FULL_PACE px/s) he leaves
// his feet behind, TRAIL px, while he goes up, and leans LEAN deg the way he runs: his running
// body's RUN_LEAN eases into that, and he comes down upright.
//
const STAND = { top: 66.7, bottom: HeroPicture.FEET_Y - HeroPicture.BODY_BOTTOM_Y }
const BODY_LONG = HeroPicture.BODY_BOTTOM_Y - HeroPicture.AIR_TOP_ROW
const SHAPES = {
  crouch: { top: 56, bottom: 8, up: [0, 0], ahead: [-2, 2] },
  rise: { top: 77, bottom: 20, up: [3, 5], ahead: [-2, -0.5] },
  tuck: { top: 69, bottom: 34, up: [25, 28], ahead: [-3, 2.5] },
  fall: { top: 74, bottom: 16.5, up: [0, 0.5], ahead: [-1.5, 1.5] }
}
const TUCK = { up: { least: 40, most: 520 }, down: { least: 40, most: 380 } }
const DROP_TUCK = 0.2
const TRAIL = 3
const FULL_PACE = 220
const LEAN = 6
const RUN_LEAN = 9
const PACE = { top: 30, bottom: 27, feet: [22, 29], lean: 14 }
//
// A tucked hero caught by the ground stands up from it: so high he is (its top),
// all gathered up, his feet on the ground.
//
const CAUGHT = { top: 42, bottom: 7 }

/**
 * Creates a hero's shape in the air.
 * @returns {Object} Air inst: `bodyDy` how far down his body is moved (px), `stretch` how much longer it is than it
 *   is painted (px), `lean` deg the way he faces, `feet` where each foot is: `up` over the ground line, `ahead` of its hip (px)
 */
export function create() {
  return { top: newSpring(), bottom: newSpring(), tilt: newSpring(), lean: 0, feet: HeroPicture.AIR_HIP_POINTS.map(() => ({ up: 0, ahead: 0, springs: { up: newSpring(), ahead: newSpring() } })), bodyDy: 0, stretch: 0 }
}

/**
 * He leaves the shape he stood or ran in.
 * @param {Object} inst - Air inst
 * @param {number} bodyDy - How far down his body was
 * @param {Array<{up: number, x: number}>|null} feet - Where his feet were (HeroLegs.feetNow; null: under their hips)
 * @param {boolean} isRunning - He ran
 */
export function start(inst, bodyDy, feet, isRunning) {
  set(inst.tilt, isRunning ? RUN_LEAN : 0)
  set(inst.top, STAND.top - bodyDy)
  set(inst.bottom, STAND.bottom - bodyDy)
  inst.feet.forEach(({ springs }, i) => {
    set(springs.up, feet?.[i].up ?? 0)
    set(springs.ahead, feet ? feet[i].x - HeroPicture.AIR_HIP_POINTS[i].x + HeroPicture.FRAME_SIZE / 2 : 0)
  })
  tell(inst)
}

/**
 * Moves him on.
 * @param {Object} inst - Air inst
 * @param {Object} cfg
 * @param {number} cfg.speed - How fast he goes down (px/s, up: negative)
 * @param {number} cfg.pace - How fast he goes the way he faces (px/s)
 * @param {boolean} cfg.isCrouching - Still on the ground, about to jump
 * @param {boolean} cfg.isJump - He has gone up since he left the ground, and hit nothing over him
 * @param {number} cfg.dt - Frame delta (s)
 */
export function onUpdate(inst, { speed, pace, isCrouching, isJump, dt }) {
  const { least, most } = speed < 0 ? TUCK.up : TUCK.down
  const tuck = isCrouching ? 0 : smooth((most - Math.abs(speed)) / (most - least)) * (isJump ? 1 : DROP_TUCK)
  const from = isCrouching ? SHAPES.crouch : speed < 0 && isJump ? SHAPES.rise : SHAPES.fall
  const run = Math.max(-1, Math.min(1, pace / FULL_PACE)) * (speed > 0 ? tuck : 1)
  const trail = TRAIL * run * (1 - tuck)
  follow(inst.tilt, LEAN * run, PACE.lean, dt)
  follow(inst.top, mix(from.top, SHAPES.tuck.top, tuck), PACE.top, dt)
  follow(inst.bottom, mix(from.bottom, SHAPES.tuck.bottom, tuck), PACE.bottom, dt)
  inst.feet.forEach(({ springs }, i) => {
    follow(springs.up, mix(from.up[i], SHAPES.tuck.up[i], tuck), PACE.feet[i], dt)
    follow(springs.ahead, mix(from.ahead[i], SHAPES.tuck.ahead[i], tuck) - trail, PACE.feet[i], dt)
  })
  tell(inst)
}

/**
 * Caught by the ground with his legs tucked up: he stands up on it.
 * @param {Object} inst - Air inst
 * @param {number} share - How much of the tuck is left: 1 … 0
 */
export function standUp(inst, share) {
  const left = smooth(share)
  set(inst.tilt, inst.tilt.at * left)
  set(inst.top, mix(STAND.top, CAUGHT.top, left))
  set(inst.bottom, mix(STAND.bottom, CAUGHT.bottom, left))
  inst.feet.forEach(({ springs }, i) => {
    set(springs.up, 0)
    set(springs.ahead, SHAPES.tuck.ahead[i] * left)
  })
  tell(inst)
}
/**
 * How much lower than standing he is, caught by the ground with so much of the tuck left.
 * @param {number} share - 1 … 0
 * @returns {number} Px
 */
export function sunkBy(share) {
  return (STAND.top - CAUGHT.top) * smooth(share)
}
function newSpring() {
  return { at: 0, speed: 0 }
}
function set(spring, at) {
  spring.at = at
  spring.speed = 0
}
//
// A spring that comes to `to` without going past it, worked out whole for any
// frame's length.
//
function follow(spring, to, pace, dt) {
  const off = spring.at - to
  const push = spring.speed + pace * off
  const left = Math.exp(-pace * dt)
  spring.at = to + (off + push * dt) * left
  spring.speed = (spring.speed - pace * push * dt) * left
}
function tell(inst) {
  inst.bodyDy = STAND.bottom - inst.bottom.at
  inst.lean = inst.tilt.at
  inst.stretch = inst.top.at - inst.bottom.at - BODY_LONG
  inst.feet.forEach(foot => {
    foot.up = foot.springs.up.at
    foot.ahead = foot.springs.ahead.at
  })
}
function mix(a, b, share) {
  return a + (b - a) * share
}
function smooth(u) {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
