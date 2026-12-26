//
// The hero slipping on a lake's sloping edge (the forest's, the cave's): having fallen into
// the water where its bed slopes down to the deep, his feet shoot out from under him toward
// the deep, he lands on his back (over SLIP_SEC) and slides down the bed on
// it, feet first, his head trailing, to the spot he drowns at. He goes at
// SPEED px/s on the average, gathering way and slowing down on the sand
// (LEAST_SEC at the least). A way shorter than LEAST_WAY px is no slide: he
// goes down standing.
//
// Lying, he keeps to the bed's own slope, read SLOPE_REACH px either side of
// his middle, and to its humps: BACK px (from his middle to his back) over
// the highest of them along his body (BODY_ALONG px off his middle).
//
const LEAST_WAY = 24
const SLIP_SEC = 0.32
const SPEED = 130
const LEAST_SEC = 0.75
const SLOPE_REACH = 24
const BACK = 13
const BODY_ALONG = [-24, -12, 0, 12, 24]
const LYING_DEG = 90
const DEG = 180 / Math.PI

/**
 * Creates the slide from where he fell in to where he drowns.
 * @param {Object} cfg
 * @param {number} cfg.fromX - World X he fell in at
 * @param {number} cfg.toX - World X he drowns at
 * @param {(x: number) => number} cfg.bedAt - World Y of the bed under a world X
 * @param {number} cfg.feet - How far his feet are under his middle as he stands (px)
 * @returns {{dir: number, sec: number, x: number, y: number, angle: number}|null} Which way he slides, for how long, his middle, how far he is turned (deg); null: too short a way
 */
export function create({ fromX, toX, bedAt, feet }) {
  const way = Math.abs(toX - fromX)
  if (way < LEAST_WAY) return null
  const inst = { fromX, toX, bedAt, feet, dir: Math.sign(toX - fromX), sec: Math.max(LEAST_SEC, way / SPEED), x: fromX, y: 0, angle: 0 }
  place(inst, 0)
  return inst
}

/**
 * Puts him where he is by now.
 * @param {Object} inst - Slide inst
 * @param {number} share - How much of its time is over (0 … 1)
 */
export function place(inst, share) {
  const { fromX, toX, bedAt, feet, dir, sec } = inst
  const lying = ease(share * sec / SLIP_SEC)
  const x = fromX + (toX - fromX) * ease(share)
  const slope = (bedAt(x + SLOPE_REACH) - bedAt(x - SLOPE_REACH)) / (SLOPE_REACH * 2)
  const lain = Math.min(...BODY_ALONG.map(along => bedAt(x + along) - slope * along)) - BACK * Math.hypot(1, slope)
  const stood = bedAt(x) - feet
  inst.x = x
  inst.y = stood + (lain - stood) * lying
  inst.angle = (Math.atan(slope) * DEG - dir * LYING_DEG) * lying
}
function ease(share) {
  const u = Math.max(0, Math.min(1, share))
  return u * u * (3 - 2 * u)
}
