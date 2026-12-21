//
// An outline's sides are kept by the bands of Y (BAND px high) they cross:
// whether a point lies inside is asked tens of thousands of times a soil
// mass (every stone tried in it, five points each), and only the few sides
// at the point's own height can tell.
//
const BAND = 16

/**
 * An outline ready to be asked what lies inside it.
 * @param {Array<{x: number, y: number}>} pts - Its corners, in order (closed)
 * @returns {{pts: Array<{x: number, y: number}>, first: number, bands: Array<Array<number>>}} The outline: its sides (each by its end's index) band by band
 */
export function create(pts) {
  const first = Math.floor(Math.min(...pts.map(p => p.y)) / BAND)
  const last = Math.floor(Math.max(...pts.map(p => p.y)) / BAND)
  const bands = Array.from({ length: last - first + 1 }, () => [])
  pts.forEach((b, i) => {
    const a = pts[before(pts, i)]
    const to = Math.floor(Math.max(a.y, b.y) / BAND) - first
    for (let n = Math.floor(Math.min(a.y, b.y) / BAND) - first; n <= to; n++) bands[n].push(i)
  })
  return { pts, first, bands }
}

/**
 * Whether a disc lies inside an outline (its centre and four points round
 * it).
 * @param {Object} outline - create()'s outline
 * @param {number} x - Its centre's X
 * @param {number} y - Its centre's Y
 * @param {number} r - Its radius
 * @returns {boolean}
 */
export function holdsDisc(outline, x, y, r) {
  return holds(outline, x, y) && holds(outline, x - r, y) && holds(outline, x + r, y) && holds(outline, x, y - r) && holds(outline, x, y + r)
}
//
// Even-odd point test against the sides of the point's band.
//
function holds(outline, x, y) {
  const { pts, bands, first } = outline
  const band = bands[Math.floor(y / BAND) - first]
  if (!band) return false
  let inside = false
  for (let n = 0; n < band.length; n++) {
    const a = pts[band[n]]
    const b = pts[before(pts, band[n])]
    a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x && (inside = !inside)
  }
  return inside
}
function before(pts, i) {
  return i ? i - 1 : pts.length - 1
}
