//
// A round trunk the ants (components/ants.js) walk all over: not a line on it but its whole skin. It is
// told by where its two edges are painted, from its foot on. A place on it: `at`, the part of its length (0 its foot … 1 its
// end), and `side`, how far round it (0 the middle of what is seen of it, -1 … 1: AROUND rad to its left and right edge and
// past it, out of sight). So whoever walks along it goes with every bend of it and with its edges as it grows thinner,
// comes slower across toward an edge, seen more and more from the side, and is gone behind it.
//
const AROUND = 1.95
//
// Gone behind the edge once its place is turned away so far (the angle's cosine).
//
const GONE = -0.2
//
// How many places across the seen half it is told at whether something painted before the trunk covers it.
//
const COVER_COLS = 19
const HALF = 0.5
const QUARTER_TURN = Math.PI / 2
const SHARE_DIGITS = 100
const PX_DIGITS = 10
const row = { x: 0, y: 0, hx: 0, hy: 0 }
const before = { x: 0, y: 0, hx: 0, hy: 0 }
const after = { x: 0, y: 0, hx: 0, hy: 0 }

/**
 * A place of the ants over a trunk's skin (as forest-ant-place.js's: `line` is its middle).
 * @param {Object} cfg
 * @param {Array<Array<number>>} cfg.rows - The trunk, evenly from its foot on (rowsOf)
 * @param {Array<Array<number>>} cfg.cover - What of it shows (coverOf)
 * @param {number} cfg.z - The draw z of its ants
 * @param {number} cfg.ants - How many are on it at first
 * @param {Array<number>} cfg.sides - Where round its foot they come onto it and leave it
 * @returns {Object} The place
 */
export function create({ rows, cover, z, ants, sides }) {
  const place = { bark: { rows, cover }, line: rows.map(([x, y]) => ({ x, y })), z, ants, top: 1, leads: [], doors: [] }
  place.doors = sides.map(side => ({ to: place, at: 0, side, ...footAt(place, side) }))
  return place
}

/**
 * A trunk evened out: from some cuts across it to rows about `step` px apart, its edges running smoothly through them.
 * @param {Array<Array<number>>} cuts - [x, y of its left edge, x, y of its right one], from its foot on
 * @param {number} step - Px from one row to the next, about
 * @returns {Array<Array<number>>} Rows [x, y of the middle, x, y from there to the right edge]
 */
export function rowsOf(cuts, step) {
  const fine = []
  for (let i = 0; i < cuts.length - 1; i++) {
    const [a, b, c, d] = [cuts[i - 1] ?? cuts[i], cuts[i], cuts[i + 1], cuts[i + 2] ?? cuts[i + 1]]
    const parts = Math.max(1, Math.round(gapOf(b, c)))
    for (let n = i ? 1 : 0; n <= parts; n++) fine.push(b.map((_, part) => curved(a[part], b[part], c[part], d[part], n / parts)))
  }
  const gone = [0]
  for (let i = 1; i < fine.length; i++) gone.push(gone[i - 1] + gapOf(fine[i - 1], fine[i]))
  const count = Math.max(1, Math.round(gone[gone.length - 1] / step))
  return Array.from({ length: count + 1 }, (_, n) => {
    const at = gone[gone.length - 1] * n / count
    const [x1, y1, x2, y2] = fine[Math.max(0, gone.findIndex(far => far >= at - 1 / PX_DIGITS))]
    return [(x1 + x2) * HALF, (y1 + y2) * HALF, (x2 - x1) * HALF, (y2 - y1) * HALF].map(px => Math.round(px * PX_DIGITS) / PX_DIGITS)
  })
}

/**
 * What of a trunk shows, read once.
 * @param {Array<Array<number>>} rows - The trunk (rowsOf)
 * @param {(x: number, y: number) => number} coveredAt - How much of a point what is painted before the trunk hides: 0 … 1
 * @returns {Array<Array<number>>} By row: 0 … 1 at COVER_COLS places from its left edge to its right one
 */
export function coverOf(rows, coveredAt) {
  return rows.map(([x, y, hx, hy]) => Array.from({ length: COVER_COLS }, (_, i) => {
    const out = Math.sin((i / (COVER_COLS - 1) * 2 - 1) * QUARTER_TURN)
    return Math.round((1 - coveredAt(x + hx * out, y + hy * out)) * SHARE_DIGITS) / SHARE_DIGITS
  }))
}

/**
 * Where a place on the skin is seen.
 * @param {Object} place - create()'s
 * @param {number} at - 0 its foot … 1 its end
 * @param {number} side - How far round it: -1 … 1
 * @param {Object} out - Written: `x`, `y`; the way along the trunk there, `tx`, `ty` (a unit vector) and `a` (rad); the way across it, `nx`, `ny`; `flat`, how much of a step round it is seen as one (1 in the middle … 0 at an edge, less past it); `long`, `round`: px of a whole `at` and of a whole `side` there
 * @returns {Object} `out`
 */
export function pointOn({ bark: { rows } }, at, side, out) {
  const last = rows.length - 1
  const turn = side * AROUND
  const sin = Math.sin(turn)
  const spot = Math.max(0, Math.min(last, at * last))
  rowAt(rows, spot, row)
  rowAt(rows, spot - HALF, before)
  rowAt(rows, spot + HALF, after)
  const gone = Math.min(last, spot + HALF) - Math.max(0, spot - HALF)
  const dx = (after.x + after.hx * sin - before.x - before.hx * sin) / gone
  const dy = (after.y + after.hy * sin - before.y - before.hy * sin) / gone
  const pace = Math.hypot(dx, dy) || 1
  const radius = Math.hypot(row.hx, row.hy) || 1
  out.x = row.x + row.hx * sin
  out.y = row.y + row.hy * sin
  out.tx = dx / pace
  out.ty = dy / pace
  out.a = Math.atan2(dy, dx)
  out.nx = row.hx / radius
  out.ny = row.hy / radius
  out.flat = Math.cos(turn)
  out.long = pace * last
  out.round = radius * AROUND
  return out
}

/**
 * How much of an ant shows at a place: nothing behind the trunk or under what covers it.
 * @param {Object} place - create()'s
 * @param {number} at - 0 its foot … 1 its end
 * @param {number} side - How far round it: -1 … 1
 * @returns {number} 0 … 1
 */
export function seenAt({ bark: { cover } }, at, side) {
  const turn = side * AROUND
  const facing = Math.max(0, Math.min(1, 1 - Math.cos(turn) / GONE))
  if (!facing) return 0
  const down = Math.max(0, Math.min(1, at)) * (cover.length - 1)
  const across = Math.max(0, Math.min(1, (turn / QUARTER_TURN + 1) * HALF)) * (COVER_COLS - 1)
  const i = Math.min(cover.length - 2, Math.floor(down))
  const n = Math.min(COVER_COLS - 2, Math.floor(across))
  const one = mix(cover[i][n], cover[i][n + 1], across - n)
  const other = mix(cover[i + 1][n], cover[i + 1][n + 1], across - n)
  return facing * mix(one, other, down - i)
}

/**
 * The places of a trunk that show whole, seen from before.
 * @param {Object} bark - {rows, cover}
 * @param {number} within - How far from its middle to an edge: 0 … 1
 * @returns {Array<{x: number, y: number}>}
 */
export function openSpots({ rows, cover }, within) {
  return rows.flatMap(([x, y, hx, hy], i) => cover[i]
    .map((seen, n) => ({ seen, out: Math.sin((n / (COVER_COLS - 1) * 2 - 1) * QUARTER_TURN) }))
    .filter(({ seen, out }) => seen === 1 && Math.abs(out) < within)
    .map(({ out }) => ({ x: x + hx * out, y: y + hy * out })))
}
function footAt(place, side) {
  const { x, y } = pointOn(place, 0, side, {})
  return { x, y }
}
//
// The trunk between two of its rows.
//
function rowAt(rows, spot, out) {
  const at = Math.max(0, Math.min(rows.length - 1, spot))
  const i = Math.min(rows.length - 2, Math.floor(at))
  const [a, b] = [rows[i], rows[i + 1]]
  out.x = mix(a[0], b[0], at - i)
  out.y = mix(a[1], b[1], at - i)
  out.hx = mix(a[2], b[2], at - i)
  out.hy = mix(a[3], b[3], at - i)
}
//
// How far the middles of two cuts are apart.
//
function gapOf(a, b) {
  return Math.hypot(b[0] + b[2] - a[0] - a[2], b[1] + b[3] - a[1] - a[3]) * HALF
}
//
// A smooth curve from b to c, on from a and toward d (Catmull and Rom's).
//
function curved(a, b, c, d, u) {
  return b + (c - a) * HALF * u + (a - 2.5 * b + 2 * c - d * HALF) * u * u + ((d - a) * HALF + 1.5 * (b - c)) * u * u * u
}
function mix(a, b, share) {
  return a + (b - a) * share
}
