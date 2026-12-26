//
// The way the apple bug's body lies along as it goes in and out of its
// burrow, in one piece: the ground up to the shaft's lip, round the lip, down
// the wall, round the shaft's foot and on along the cave's floor. Its corners
// are rounded, and it runs in the middle of the body (`high` over what the feet
// stand on), so a body laid along it bends round a corner bit by bit and keeps
// its length.
//
// A place on it is `u`: the world x on the ground before the lip, and on from
// there px along the way.
//
// Every place is the mean of the raw way within a reach of it (px either
// side): EASE at the lip and on the floor; round the shaft's foot, where the
// body's back is on the inside of the bend, FOOT_EASE, going down to EASE over
// FOOT_SPAN px of the floor after it (all at once it would pinch the bend). The
// way starts BEFORE px short of the wall.
//
const EASE = 17
const FOOT_EASE = 72
const FOOT_SPAN = 120
const BEFORE = 220
const STEP = 1

/**
 * Lays the way.
 * @param {Object} cfg
 * @param {number} cfg.surfaceY - The ground's world Y
 * @param {number} cfg.wallX - The shaft's wall (its left one), world X
 * @param {Array<{x: number, y: number}>} cfg.floor - The cave's floor, left to right
 * @param {number} cfg.high - How high over its feet the body's middle runs
 * @returns {Object} Way inst
 */
export function create({ surfaceY, wallX, floor, high }) {
  const foot = { x: wallX, y: floor[0].y }
  const from = wallX - BEFORE
  const raw = walkedLine([{ x: from, y: surfaceY }, { x: wallX, y: surfaceY }, foot, ...floor.filter(p => p.x > wallX)])
  const footAt = BEFORE + foot.y - surfaceY
  const lip = sumsOf(raw)
  const below = sumsOf(raw.map((p, i) => i * STEP < BEFORE ? { x: wallX, y: surfaceY + i * STEP - BEFORE } : p))
  const eased = raw.map((_, i) => i * STEP < BEFORE + EASE ? meanRound(lip, i, EASE) : meanRound(below, i, footReach(i * STEP - footAt)))
  return { from, high, spots: evenSpots(eased.map((_, i) => middleSpot(eased, i, high))) }
}

/**
 * Lays a way round corners of its own: the ground and up the side of something standing on it.
 * @param {Object} cfg
 * @param {Array<{x: number, y: number}>} cfg.corners - What the feet stand on, left to right; its ground at one end
 * @param {boolean} cfg.isGroundLast - Whether the ground is its right end
 * @param {number} cfg.ease - How far either side of a place its mean is taken (px)
 * @param {number} cfg.high - How high over its feet the body's middle runs
 * @returns {Object} Way inst: `u` is the world x on its ground
 */
export function createRound({ corners, isGroundLast, ease, high }) {
  const raw = walkedLine(corners)
  const sums = sumsOf(raw)
  const eased = raw.map((_, i) => meanRound(sums, i, ease))
  const spots = evenSpots(eased.map((_, i) => middleSpot(eased, i, high)))
  return { from: isGroundLast ? corners[corners.length - 1].x - (spots.length - 1) * STEP : corners[0].x, high, spots }
}

/**
 * A place beside the way.
 * @param {Object} inst - Way inst
 * @param {number} u - Along it
 * @param {number} up - Over what the feet stand on there
 * @param {{x: number, y: number, a: number}} out - Set to the place; a: how far the way is turned there from level (rad, down to the right positive)
 */
export function placeAt(inst, u, up, out) {
  const { spots } = inst
  const at = Math.max(0, Math.min(spots.length - 1.001, (u - inst.from) / STEP))
  const n = Math.floor(at)
  const t = at - n
  const p = spots[n]
  const q = spots[n + 1]
  out.a = p.a + (q.a - p.a) * t
  out.x = p.x + (q.x - p.x) * t + Math.sin(out.a) * (up - inst.high)
  out.y = p.y + (q.y - p.y) * t - Math.cos(out.a) * (up - inst.high)
}

/**
 * Where on the way the cave's floor has a world X.
 * @param {Object} inst - Way inst
 * @param {number} x - World X on the floor, right of the wall
 * @returns {number} u
 */
export function onFloor(inst, x) {
  const { spots } = inst
  let n = spots.length - 1
  while (n > 0 && spots[n - 1].footX > x) n--
  const p = spots[Math.max(0, n - 1)]
  const q = spots[n]
  const t = q.footX > p.footX ? Math.max(0, (x - p.footX) / (q.footX - p.footX)) : 1
  return inst.from + (Math.max(0, n - 1) + t) * STEP
}

/**
 * Where on the way the body's middle first sinks to a world Y.
 * @param {Object} inst - Way inst
 * @param {number} y - World Y
 * @returns {number} u
 */
export function sunkTo(inst, y) {
  return inst.from + Math.max(0, inst.spots.findIndex(p => p.y >= y)) * STEP
}
//
// The corners' line in even steps.
//
function walkedLine(corners) {
  const line = []
  let left = 0
  for (let i = 1; i < corners.length; i++) {
    const a = corners[i - 1]
    const b = corners[i]
    const long = Math.hypot(b.x - a.x, b.y - a.y)
    for (; left < long; left += STEP) line.push({ x: a.x + (b.x - a.x) * left / long, y: a.y + (b.y - a.y) * left / long })
    left -= long
  }
  return line
}
function sumsOf(line) {
  const sums = [{ x: 0, y: 0 }]
  line.forEach((p, i) => sums.push({ x: sums[i].x + p.x, y: sums[i].y + p.y }))
  return sums
}
//
// How far round a place its mean is taken, by how far past the shaft's foot
// it is.
//
function footReach(past) {
  const share = Math.max(0, Math.min(1, (past - FOOT_EASE) / FOOT_SPAN))
  return FOOT_EASE + (EASE - FOOT_EASE) * share * share * (3 - 2 * share)
}
//
// The mean of a line round one of its places, by its running sums (less of
// it at the line's ends).
//
function meanRound(sums, i, ease) {
  const last = sums.length - 1
  const reach = Math.max(0, Math.min(Math.round(ease / STEP), i, last - 1 - i))
  const n = reach * 2 + 1
  return { x: (sums[i + reach + 1].x - sums[i - reach].x) / n, y: (sums[i + reach + 1].y - sums[i - reach].y) / n }
}
//
// The body's middle over a place, how far the way is turned there, and the
// x its feet have there.
//
function middleSpot(line, i, high) {
  const p = line[Math.max(0, i - 1)]
  const q = line[Math.min(line.length - 1, i + 1)]
  const a = Math.atan2(q.y - p.y, q.x - p.x)
  return { x: line[i].x + Math.sin(a) * high, y: line[i].y - Math.cos(a) * high, a, footX: line[i].x }
}
//
// The spots again, STEP px of the body's middle from one to the next.
//
function evenSpots(line) {
  const spots = [line[0]]
  let left = STEP
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1]
    const q = line[i]
    const long = Math.hypot(q.x - p.x, q.y - p.y)
    for (; left <= long; left += STEP) spots.push(between(p, q, left / long))
    left -= long
  }
  return spots
}
function between(p, q, t) {
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, a: p.a + (q.a - p.a) * t, footX: p.footX + (q.footX - p.footX) * t }
}
