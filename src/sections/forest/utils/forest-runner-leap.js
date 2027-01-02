//
// A runner bird's leap (components/runner-birds.js): a heavy body thrown by strong legs. First it goes down on its legs (`crouch`
// s), then they throw it off, and from there on nothing but its weight works on it: it goes up ever slower and comes down
// ever faster (GRAVITY px/s², a little more than the hero's), as fast ahead all the way. Its legs do not run in the air: stretched
// out behind it by the push, they are drawn up under it and held still, and go out ahead for the ground before
// it lands. They give as it comes down, the harder the faster that was, and take up a part of its pace.
//
// `vy`: px/s, down positive.
//
export const GRAVITY = 2600
//
// The fastest it is thrown up (px/s: some 170 px high), and the fastest it goes in the air to get over something long: no faster than GAIN of the pace it ran up at; close by something it puts that much of its way upwards that only BRAKE of its pace is left.
//
const THROW_MOST = 940
const PACE_MOST = 900
const GAIN = 1.35
const BRAKE = 0.5
const PACE_STEP = 40
const SOONEST = 0.05
//
// The legs in the air, picture px from where they stand (`up`: drawn up), `turn` the toes down and back (rad): as the push leaves them,
// drawn up, and out for the ground. `push` s after the start the first is over, `reach` s before the ground the last begins, each
// going over into the next in `ease` s; the farther leg is LAG s and APART px off the nearer one.
//
const LEGS = {
  push: { x: -150, up: -42, turn: 1 },
  tuck: { x: -35, up: 112, turn: 0.75 },
  reach: { x: 105, up: -30, turn: -0.35 }
}
const WHEN = { push: 0.05, reach: 0.03, ease: 0.13 }
const LAG = 0.035
const APART = 34
//
// Its body points along its way by LEAN of it, no farther than these (rad, beak down positive); its head stays level by LEVEL of that.
//
const LEAN = { share: 0.5, up: -0.5, down: 0.3 }
const LEVEL = 0.7
//
// The give of its legs: a spring (STIFF, DAMP a second) that lets the body down by up to `most` px; crouching it is let down by
// `crouch` px, the push throws it up, and the ground gives back `land` of the pace it came down with (px/s).
//
const GIVE = { stiff: 900, damp: 32, crouch: 6, most: 8.5, least: -3, land: 0.42, landMost: 330, push: -240 }

/**
 * How fast it has to be thrown up to come down at a place a time later.
 * @param {number} rise - How much higher that is (px)
 * @param {number} sec - In how long
 * @returns {number} Px/s, up
 */
export function throwFor(rise, sec) {
  return rise / sec + GRAVITY * sec / 2
}

/**
 * How long it is in the air, thrown so high over the higher one of its two grounds.
 * @param {number} rise - How much higher it lands (px)
 * @param {number} high - How high over that it goes (px)
 * @returns {{vy: number, sec: number}} Its start, down positive, and the time
 */
export function throwUpTo(rise, high) {
  const top = Math.max(0, rise) + high
  return { vy: -Math.sqrt(2 * GRAVITY * top), sec: Math.sqrt(2 * top / GRAVITY) + Math.sqrt(2 * (top - rise) / GRAVITY) }
}

/**
 * Whether it is the moment to be thrown off for something on its way: sooner it would come down on its far end, later not be over its near one.
 * @param {number} near - How far off it begins (px)
 * @param {number} far - And ends
 * @param {number} high - How high it is
 * @param {number} closing - How fast the bird comes at it (px/s)
 * @param {number} crouch - How long it goes down on its legs first (s)
 * @returns {boolean}
 */
export function isTimeFor(near, far, high, closing, crouch) {
  const begins = near / closing - crouch
  return begins <= 0 || begins * (far / closing - crouch) <= 2 * high / GRAVITY
}

/**
 * The throw over something on its way: over its near end and its far one alike, the faster ahead the longer it is.
 * @param {number} near - How far off it begins (px)
 * @param {number} far - And ends
 * @param {number} high - How high it is
 * @param {number} closing - How fast the bird comes at it (px/s)
 * @param {number} pace - How fast it goes
 * @returns {{vx: number, vy: number, isEnough: boolean}} Px/s: ahead, and down; whether its legs have that much in them
 */
export function throwOver(near, far, high, closing, pace) {
  const most = Math.max(1, Math.ceil(pace * GAIN / PACE_STEP))
  let best = null
  for (let i = 0; i <= most; i++) {
    for (const vx of [pace + i * PACE_STEP, pace - i * PACE_STEP]) {
      if (vx > Math.min(PACE_MOST, pace * GAIN) || vx < pace * BRAKE) continue
      const up = Math.max(...[near, far].map(off => throwFor(high, Math.max(SOONEST, off / Math.max(PACE_STEP, closing + vx - pace)))))
      if (up <= THROW_MOST) return { vx, vy: -up, isEnough: true }
      if (!best || up < best.up) best = { vx, up }
    }
  }
  return { vx: best.vx, vy: -THROW_MOST, isEnough: false }
}

/**
 * How long till it is down on a ground.
 * @param {number} drop - How far under it that is (px)
 * @param {number} vy - Its pace, down positive (px/s)
 * @returns {number} Seconds
 */
export function secTo(drop, vy) {
  return Math.max(0, (Math.sqrt(Math.max(0, vy * vy + 2 * GRAVITY * drop)) - vy) / GRAVITY)
}

/**
 * Sets its legs for a moment of the flight.
 * @param {Array<{x: number, up: number, turn: number}>} out - The farther and the nearer leg, set
 * @param {number} gone - How long it is in the air (s)
 * @param {number} left - How long till it is down (s)
 */
export function setLegs(out, gone, left) {
  out.forEach((leg, i) => {
    const lag = i ? 0 : LAG
    const push = 1 - softly((gone - lag - WHEN.push) / WHEN.ease)
    const reach = (1 - push) * (1 - softly((left - lag - WHEN.reach) / WHEN.ease))
    const tuck = 1 - push - reach
    leg.x = LEGS.push.x * push + LEGS.tuck.x * tuck + LEGS.reach.x * reach + (i ? -APART : APART) / 2
    leg.up = LEGS.push.up * push + LEGS.tuck.up * tuck + LEGS.reach.up * reach
    leg.turn = LEGS.push.turn * push + LEGS.tuck.turn * tuck + LEGS.reach.turn * reach
  })
}

/**
 * How its body lies in the air.
 * @param {number} vx - Px/s
 * @param {number} vy - Px/s, down positive
 * @returns {{pitch: number, nod: number, down: number}} A pose, as those of runner-birds.js
 */
export function poseOf(vx, vy) {
  const pitch = Math.max(LEAN.up, Math.min(LEAN.down, Math.atan2(vy, Math.abs(vx)) * LEAN.share))
  return { pitch, nod: -pitch * LEVEL, down: 0 }
}

/**
 * The give of its legs at rest.
 * @returns {{at: number, v: number}} How far its body is let down (px), and how fast that goes
 */
export function createGive() {
  return { at: 0, v: 0 }
}

/**
 * Lives the give of its legs on.
 * @param {{at: number, v: number}} give
 * @param {boolean} isCrouching - It goes down on its legs for a leap
 * @param {number} dt - Seconds
 */
export function updateGive(give, isCrouching, dt) {
  give.v += (((isCrouching ? GIVE.crouch : 0) - give.at) * GIVE.stiff - give.v * GIVE.damp) * dt
  give.at = Math.max(GIVE.least, Math.min(GIVE.most, give.at + give.v * dt))
}

/**
 * Its legs push it off.
 * @param {{at: number, v: number}} give
 */
export function pushOff(give) {
  give.v = GIVE.push
}

/**
 * They take up its fall.
 * @param {{at: number, v: number}} give
 * @param {number} vy - How fast it came down (px/s)
 */
export function takeUp(give, vy) {
  give.v += Math.min(GIVE.landMost, vy * GIVE.land)
}
function softly(t) {
  const share = Math.max(0, Math.min(1, t))
  return share * share * (3 - 2 * share)
}
