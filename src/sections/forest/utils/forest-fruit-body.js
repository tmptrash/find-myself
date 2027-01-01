//
// An apple lying on the ground as a body: what the bites have left of it, where its weight
// is, and how it rolls.
//
// Bites are round, like real ones, taken off the side facing the eater — wherever the apple is
// turned to by then (its bites are kept in its own frame). Each moves the front of what is left there
// toward its far end by an even share of the bites still to come, so the apple always shrinks from the
// eater's side and is gone by the last bite, though it has turned between them or another eater goes on
// with it. A bite takes up to PER_TURN round pieces (radius PIECE.r of the apple's, a little random)
// out of the bands across it (BANDS: shares of its half-height) that still stick out past that line, the
// most protruding first; past the line plus LINE_SLACK of the radius nothing is left (no slivers). The
// apple is a grid of GRID x GRID points, squashed as it is drawn (SQUASH).
//
const PIECE = { r: 0.42, range: 0.12, alongVary: 0.08, acrossVary: 0.12 }
const BANDS = [-0.6, 0, 0.6]
const PER_TURN = 2
const LINE_SLACK = 0.18
const GRID = 24
const SQUASH = 0.92
//
// It rolls with no slip on the lowest of what is left of it, its weight (PULL px/s²) turning it over
// that: whole it rolls on as a ball does, bitten it rocks and falls over on to a flat side. Where it
// stands is read off the points within SOLE px of its lowest one; ROUND of its radius squared is how
// hard it is to turn; the grass slows it (GRASS) by `drag` a second and `grip` rad/s², and as it comes down from
// one edge on to another (its stand jumping by over KNOCK of its radius) it keeps KEPT of its spin. Slower
// than STILL rad/s and standing within SOLE of under its weight it lies still. It comes down on
// to the ground after a bite by SINK_RATE a second. No step is longer than STEP s, no spin over MOST rad/s.
//
const PULL = 1650
const SOLE = 1.3
const ROUND = 0.5
const GRASS = { drag: 1.6, grip: 7 }
//
// Sent off by the hero it rolls on far by its own weight (SENT: the grass's hold on it then), and down any slope: SLOPE px/s² by how
// steep it is. On BARE earth, trodden hard, next to nothing slows it: from
// the last eye before the anthill on it rolls by itself all the way down into the centipede's cave. With less than ROLLS of it left it is no ball any more: the grass holds it, and a slope
// moves it by BITTEN of that only. Come to the end of its room slower than ENDS px/s it stays there, whatever the slope.
//
const SENT = { drag: 0.6, grip: 2.6 }
const BARE = { drag: 0.05, grip: 0 }
const SLOPE = 520
const ROLLS = 0.7
const BITTEN = 0.1
const ENDS = 60
const SLOPE_PX = 4
const KNOCK = 0.35
const KEPT = 0.45
const STILL = 0.5
//
// In a dip between two slopes steeper than its grip it would rock on by less than can be seen: that slow for DIP_SEC s it lies still.
//
const DIP_SEC = 0.6
const SINK_RATE = 22
const STEP = 1 / 120
const MOST = 60
//
// It lies this many px in the ground: nested in the grass, not hovering over it.
//
export const SINK = 5
//
// Rolled by the hero it comes up out of the grass, this deep, level with his soles.
//
const ROLLED_SINK = 1
//
// Jaws take what is left of it at the height of its weight, in a band `band` of its radius to either side of that: `deep` of the radius into it,
// but no more than `most` of how thick it is there.
//
const GRIP = { band: 0.25, deep: 0.45, most: 0.35 }

/**
 * How far what is left of an apple reaches from its picture's middle toward a side (under 0 once the
 * bites have gone past the middle).
 * @param {Object} fruit - Tree fruit spot
 * @param {number} angle - The way (rad, 0 right, PI left)
 * @returns {number} Px
 */
export function reach(fruit, angle) {
  const { x, y } = wayIn(fruit, angle)
  return front(left(fruit).points, x, y, fruit.r)
}

/**
 * How far it will reach toward the eater after its next bite: where the jaws meet.
 * @param {Object} fruit - Tree fruit spot
 * @param {number} angle - From the apple toward the eater (rad)
 * @param {number} bitesLeft - Bites still to come in this meal, that one included
 * @returns {number} Px from its picture's middle
 */
export function biteLine(fruit, angle, bitesLeft) {
  const near = reach(fruit, angle)
  return near - (near + reach(fruit, angle + Math.PI)) / Math.max(1, bitesLeft)
}

/**
 * How jaws hold what is left of an apple, whole or bitten.
 * @param {Object} fruit - Tree fruit spot
 * @param {number} angle - From the apple toward the mouth (rad, 0 right, PI left)
 * @returns {{ahead: number, drop: number, tall: number}} Where its picture's middle is then: px from the mouth, away from it, and px under it; how
 *   high what is left of it is (share of a whole one)
 */
export function gripOf(fruit, angle) {
  const { r } = fruit
  const { points, weight } = left(fruit)
  const to = wayIn(fruit, angle)
  const down = wayIn(fruit, Math.PI / 2)
  const level = weight.x * down.x + weight.y * down.y
  const band = points.filter(p => Math.abs(p.x * down.x + p.y * down.y - level) <= r * GRIP.band)
  const held = band.length ? band : points
  const near = front(held, to.x, to.y, r)
  const thick = near + front(held, -to.x, -to.y, r)
  const tall = front(points, down.x, down.y, r) + front(points, -down.x, -down.y, r)
  return { ahead: near - Math.min(r * GRIP.deep, thick * GRIP.most), drop: -level, tall: Math.min(1, tall / (r * 2 * SQUASH)) }
}

/**
 * How far from a whole one's place a bitten one's picture goes for it to lie there: its weight over the same spot, its lowest on the same floor.
 * @param {Object} fruit - Tree fruit spot
 * @returns {{x: number, y: number}} Px
 */
export function lieOff(fruit) {
  if (!fruit.biteVersion) return { x: 0, y: 0 }
  return { x: -stand(fruit).beside, y: fruit.r * SQUASH - reach(fruit, Math.PI / 2) }
}

/**
 * Takes one bite out of it on the side facing the eater.
 * @param {Object} fruit - Tree fruit spot (written: biteMarks, biteLines, biteVersion)
 * @param {number} angle - From the apple toward the eater (rad)
 * @param {number} bitesLeft - Bites still to come in this meal, this one included
 * @param {() => number} rng - Random in [0, 1)
 */
export function bite(fruit, angle, bitesLeft, rng) {
  const { r } = fruit
  const { x, y } = wayIn(fruit, angle)
  const line = biteLine(fruit, angle, bitesLeft)
  const { points } = left(fruit)
  const half = r * SQUASH
  const band = half / BANDS.length
  const pieces = BANDS
    .map(share => ({ across: share * half, front: front(points.filter(p => Math.abs(p.y * x - p.x * y - share * half) <= band), x, y, r) }))
    .filter(one => one.front > line)
    .sort((a, b) => b.front - a.front)
    .slice(0, PER_TURN)
    .map(one => {
      const size = r * (PIECE.r + rng() * PIECE.range)
      const along = line + size + (rng() * 2 - 1) * r * PIECE.alongVary
      const across = one.across + (rng() * 2 - 1) * r * PIECE.acrossVary
      return { x: x * along - y * across, y: y * along + x * across, r: size }
    })
  fruit.biteMarks = [...(fruit.biteMarks ?? []), ...pieces]
  fruit.biteLines = [...(fruit.biteLines ?? []), { x, y, at: line + r * LINE_SLACK }]
  fruit.biteVersion = (fruit.biteVersion ?? 0) + 1
}

/**
 * Where it is bitten, all of its bites together.
 * @param {Object} fruit - Bitten tree fruit spot
 * @returns {{x: number, y: number}} Px from its picture's middle, turned as it lies
 */
export function biteMiddle({ biteMarks, angle = 0 }) {
  const count = Math.max(1, biteMarks.length)
  const x = biteMarks.reduce((sum, mark) => sum + mark.x, 0) / count
  const y = biteMarks.reduce((sum, mark) => sum + mark.y, 0) / count
  return { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) }
}

/**
 * Whether enough of it is left for it to roll as a ball (see ROLLS).
 * @param {Object} fruit - Tree fruit spot
 * @returns {boolean}
 */
export function rolls(fruit) {
  return !fruit.biteVersion || left(fruit).share >= ROLLS
}

/**
 * Moves it along the ground, turning as it goes, its pace left as it is.
 * @param {Object} fruit - Tree fruit spot, on the ground (written: x, y, angle)
 * @param {number} way - Px, right over 0
 * @param {(x: number) => number} [groundAt] - As roll()'s
 */
export function shift(fruit, way, groundAt) {
  if (!way) return
  fruit.x += way
  fruit.biteVersion || (fruit.angle = (fruit.angle ?? 0) + way / fruit.r)
  groundAt && carryOver(fruit, groundAt(fruit.x))
}

/**
 * Pushes it along the ground.
 * @param {Object} fruit - Tree fruit spot, on the ground
 * @param {number} pace - How fast it is to go then (px/s, right over 0)
 */
export function push(fruit, pace) {
  fruit.spin = held(pace / stand(fruit).high)
  fruit.slowFor = 0
  fruit.isLoose = true
}

/**
 * How fast it rolls along the ground.
 * @param {Object} fruit - Tree fruit spot, on the ground
 * @returns {number} Px/s, right over 0
 */
export function pace(fruit) {
  return fruit.isLoose ? fruit.spin * stand(fruit).high : 0
}

/**
 * Rolls it on over the ground, till it lies still.
 * @param {Object} fruit - Tree fruit spot, on the ground (written: x, y, angle, spin, slowFor)
 * @param {number} dt - Frame delta
 * @param {{x1: number, x2: number}} span - Where its middle may be: it rolls back off either end
 * @param {(x: number) => number} [groundAt] - The uneven ground under it (world Y), when it is not flat
 * @param {{x1: number, x2: number}|null} [bare=null] - Where the ground is bare, for one rolled by the hero
 * @param {(x: number) => number} [slopeAt=groundAt] - The line whose slope moves it, when small swellings of the ground are not to
 */
export function roll(fruit, dt, span, groundAt, bare = null, slopeAt = groundAt) {
  if (!fruit.isLoose) return
  const steps = Math.max(1, Math.ceil(dt / STEP))
  for (let i = 0; i < steps && fruit.isLoose; i++) {
    const isOnBare = bare && fruit.x > bare.x1 && fruit.x < bare.x2
    turnOn(fruit, dt / steps, isOnBare ? BARE : SENT, slopeAt ? slopeAt(fruit.x + SLOPE_PX) - slopeAt(fruit.x - SLOPE_PX) : 0)
    groundAt && carryOver(fruit, groundAt(fruit.x))
  }
  if (fruit.x < span.x1 || fruit.x > span.x2) {
    fruit.x = Math.max(span.x1, Math.min(span.x2, fruit.x))
    groundAt && carryOver(fruit, groundAt(fruit.x))
    if (groundAt && Math.abs(pace(fruit)) < ENDS) return halt(fruit)
    fruit.spin = Math.abs(fruit.spin) * (fruit.x > span.x1 ? -1 : 1) * KEPT
  }
  settle(fruit, Math.min(1, dt * SINK_RATE))
}

/**
 * Has it lie still at once (it is picked up).
 * @param {Object} fruit - Tree fruit spot
 */
export function halt(fruit) {
  fruit.spin = 0
  fruit.isLoose = false
}

/**
 * Whether a spot of it is still there, not bitten off.
 * @param {Object} fruit - Tree fruit spot
 * @param {number} x - Px from its picture's middle, in its own frame
 * @param {number} y
 * @returns {boolean}
 */
export function has({ biteMarks = [], biteLines = [] }, x, y) {
  return !biteLines.some(line => x * line.x + y * line.y > line.at) && !biteMarks.some(mark => (x - mark.x) ** 2 + (y - mark.y) ** 2 < mark.r * mark.r)
}

/**
 * Whether it rolls or rocks now.
 * @param {Object} fruit - Tree fruit spot
 * @returns {boolean}
 */
export function isRolling(fruit) {
  return Boolean(fruit.isLoose)
}

/**
 * Lays it on the ground as it is turned.
 * @param {Object} fruit - Tree fruit spot (written: y)
 * @param {number} [share=1] - How much of the way there
 */
export function settle(fruit, share = 1) {
  const { high, below } = stand(fruit)
  const y = fruit._restFloorY + (fruit.isRolledFar ? ROLLED_SINK : SINK) - fruit.r * (1 - SQUASH) - high - below
  fruit.y += (y - fruit.y) * share
}
//
// The ground under it is higher or lower where it has come to: it goes with it.
//
function carryOver(fruit, groundY) {
  fruit.y += groundY - fruit._restFloorY
  fruit._restFloorY = groundY
}
function turnOn(fruit, dt, sent, fall) {
  const was = stand(fruit)
  const heavy = fruit.r * fruit.r * ROUND + was.high * was.high
  const isBall = rolls(fruit)
  const { drag, grip } = fruit.isRolledFar && isBall ? sent : GRASS
  const down = SLOPE * (isBall ? 1 : BITTEN) * fall / (SLOPE_PX * 2) / was.high
  fruit.spin = held((fruit.spin ?? 0) - PULL * was.off / heavy * dt + down * dt)
  fruit.spin *= Math.exp(-drag * dt)
  fruit.spin -= Math.sign(fruit.spin) * Math.min(Math.abs(fruit.spin), grip * dt)
  fruit.slowFor = Math.abs(fruit.spin) < STILL ? (fruit.slowFor ?? 0) + dt : 0
  if (fruit.slowFor > DIP_SEC || (fruit.slowFor > 0 && Math.abs(was.off) < SOLE && Math.abs(down) <= grip)) {
    halt(fruit)
    return
  }
  const weightX = fruit.x + was.beside + fruit.spin * was.high * dt
  fruit.angle = (fruit.angle ?? 0) + fruit.spin * dt
  const now = stand(fruit)
  fruit.x = weightX - now.beside
  Math.abs(now.off - was.off) > fruit.r * KNOCK && (fruit.spin *= KEPT)
}
function held(spin) {
  return Math.max(-MOST, Math.min(MOST, spin))
}
//
// How it stands as it is turned: how high its weight is over the ground under it (`high`), how far to
// the right of its weight it is propped (`off`), and where its weight is off its picture's middle (`beside`
// to the right, `below`).
//
function stand(fruit) {
  const { points, weight } = left(fruit)
  const angle = fruit.angle ?? 0
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  let low = -Infinity
  for (let i = 0; i < points.length; i++) low = Math.max(low, points[i].x * sin + points[i].y * cos)
  let sum = 0
  let n = 0
  for (let i = 0; i < points.length; i++) {
    const { x, y } = points[i]
    if (x * sin + y * cos < low - SOLE) continue
    sum += x * cos - y * sin
    n++
  }
  const beside = weight.x * cos - weight.y * sin
  const below = weight.x * sin + weight.y * cos
  return { high: Math.max(1, low - below), off: sum / n - beside, beside, below }
}
//
// What the bites have left of it: its points in its own frame and the middle of them, worked out once a
// bite (one point at its middle once nothing is left), and how much of the whole one that is (`share`).
//
function left(fruit) {
  const version = fruit.biteVersion ?? 0
  if (fruit._left?.version === version) return fruit._left
  const { r } = fruit
  const points = []
  let whole = 0
  for (let i = 0; i <= GRID; i++) {
    for (let j = 0; j <= GRID; j++) {
      const u = i / GRID * 2 - 1
      const v = j / GRID * 2 - 1
      const x = u * r
      const y = v * r * SQUASH
      if (u * u + v * v > 1) continue
      whole++
      has(fruit, x, y) && points.push({ x, y })
    }
  }
  const share = points.length / whole
  points.length || points.push({ x: 0, y: 0 })
  const weight = { x: points.reduce((sum, p) => sum + p.x, 0) / points.length, y: points.reduce((sum, p) => sum + p.y, 0) / points.length }
  fruit._left = { version, points, weight, share }
  return fruit._left
}
//
// How far points reach along a way (-r: there are none).
//
function front(points, x, y, r) {
  let far = -r
  for (let i = 0; i < points.length; i++) far = Math.max(far, points[i].x * x + points[i].y * y)
  return far
}
//
// A way on the screen in the apple's own frame.
//
function wayIn({ angle: turned = 0 }, angle) {
  return { x: Math.cos(angle - turned), y: Math.sin(angle - turned) }
}
