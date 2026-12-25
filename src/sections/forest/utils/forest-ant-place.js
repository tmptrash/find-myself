//
// Where the forest's ants (components/ants.js) crawl about. A place is one of two kinds.
// An upright strip of what it is painted on: how far it reaches left and right at some
// heights (`rows`, world px, top to bottom; between two rows it is taken straight).
// Or a line (`line`): a stem, a branch, a passage of the anthill, so wide either side
// of its points (`half`); the points may live, and the ants go along with them.
//
// Each has the z its ants are drawn at, its door — the stretch of it the ants come onto
// it by from the ground and leave it by —, and the places it leads on to (`leads`: a trunk to its
// branch). One that rocks tells by how much it is turned round its foot now (`turn`, radians).
// Trunks are measured on their pictures (px) by the module that owns the picture.
//
// A stone is crawled over when it is at least STONE.w px wide and STONE.h px high over
// the ground: its rows are read off its picture at some shares of that height, under
// the plants on its top, STONE.inset px inside its edge.
//
const STONE = { w: 36, h: 14, shares: [0.42, 0.6, 0.8, 1], inset: 2, ants: 2 }
const SOLID_ALPHA = 128
const RGBA = 4
const GRAFT_STEPS = 6
const scratch = {}

/**
 * A place out of its rows.
 * @param {Object} cfg
 * @param {Array<{y: number, x1: number, x2: number}>} cfg.rows - Its reach at some heights (world px, top to bottom)
 * @param {number} cfg.z - The draw z of what is painted there
 * @param {number} cfg.ants - How many ants are on it at first
 * @param {boolean} [cfg.isAloft=false] - It is up in the air (a branch) or under the ground: no door, only what leads on to it
 * @param {{at: {x: number, y: number}, angle: () => number}|null} [cfg.turn=null] - What it rocks round, and how far it is turned now
 * @returns {Object} The place
 */
export function create({ rows, z, ants, isAloft = false, turn = null, ...own }) {
  return { rows, z, ants, turn, door: isAloft ? null : rows[rows.length - 1], leads: [], ...own }
}

/**
 * A place along a line.
 * @param {Object} cfg
 * @param {Array<{x: number, y: number}>} cfg.line - Its points from its foot on, about evenly spaced; they may move
 * @param {Array<number>} cfg.half - How far off it the ants go at some points of it, evenly spaced (px)
 * @param {number} cfg.z - The draw z of what is painted there
 * @param {number} cfg.ants - How many ants are on it at first
 * @param {{x: number, y: number}} [cfg.from] - Where the points are counted from
 * @param {boolean} [cfg.isAloft=false] - Its foot does not stand on the ground: no door
 * @param {{at: {x: number, y: number}, angle: () => number}|null} [cfg.turn=null] - What it rocks round, and how far it is turned now
 * @param {() => boolean} [cfg.isShown] - Whether what is painted there shows now
 * @returns {Object} The place
 */
export function onLine({ line, half, z, ants, from = { x: 0, y: 0 }, isAloft = false, turn = null, ...own }) {
  const foot = { x: from.x + line[0].x, y: from.y + line[0].y }
  const door = isAloft ? null : { y: foot.y, x1: foot.x - half[0], x2: foot.x + half[0] }
  return { line, half, z, ants, from, turn, door, leads: [], ...own }
}

/**
 * Where a line lies at a part of it.
 * @param {Object} place - A line's place
 * @param {number} at - 0 its foot … 1 its end
 * @param {number} side - How far off it: -1 … 1 of its half width
 * @param {{x: number, y: number, a: number, long: number}} out - Written: the point, the line's way there (rad) and its length by the pace there
 * @returns {Object} `out`
 */
export function pointOn({ line, half, from }, at, side, out) {
  const last = line.length - 1
  const i = Math.max(0, Math.min(last - 1, Math.floor(at * last)))
  const u = at * last - i
  const a = line[i]
  const b = line[i + 1]
  const dx = b.x - a.x
  const dy = b.y - a.y
  const long = Math.hypot(dx, dy) || 1
  const off = side * halfAt(half, at)
  out.x = from.x + a.x + dx * u - dy / long * off
  out.y = from.y + a.y + dy * u + dx / long * off
  out.a = Math.atan2(dy, dx)
  out.long = long * last
  return out
}

/**
 * The rows of a trunk measured on its picture, stood on its foot in the world.
 * @param {Array<Array<number>>} measured - [y, x1, x2] on the picture, top to bottom
 * @param {{x: number, y: number}} from - The trunk's foot on the picture
 * @param {{x: number, y: number}} foot - Its foot in the world
 * @param {number} scale - World px per picture px
 * @returns {Array<{y: number, x1: number, x2: number}>}
 */
export function rowsOf(measured, from, foot, scale) {
  return measured.map(([y, x1, x2]) => ({ y: foot.y + (y - from.y) * scale, x1: foot.x + (x1 - from.x) * scale, x2: foot.x + (x2 - from.x) * scale }))
}

/**
 * The rows of a stone lying on the ground, read once as it is baked.
 * @param {HTMLCanvasElement} canvas - Its picture
 * @param {number} left - World X of the picture's left edge
 * @param {number} top - World Y of the picture's top edge
 * @param {number} groundY - The ground line's Y
 * @param {number} [scale=1] - World px per picture px
 * @returns {Array<{y: number, x1: number, x2: number}>|null} Null for a stone too small
 */
export function stoneRows(canvas, left, top, groundY, scale = 1) {
  const high = Math.min(canvas.height, Math.floor((groundY - top) / scale))
  if (canvas.width < STONE.w || high < STONE.h) return null
  const { data } = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, high)
  const rows = STONE.shares.map(share => solidRow(data, canvas.width, Math.min(high - 1, Math.floor(high * share)), left, top, scale))
  return rows.every(({ x1, x2 }) => x2 - x1 > STONE.h * scale) ? rows : null
}

/**
 * The places of the stones that are big enough.
 * @param {Array<Array<Object>|null>} stones - Their rows (stoneRows)
 * @param {number} z - Their draw z
 * @returns {Array<Object>}
 */
export function onStones(stones, z) {
  return stones.filter(Boolean).map(rows => create({ rows, z, ants: STONE.ants }))
}

/**
 * Has a place lead on to a branch and back, where the two meet.
 * @param {Object} place - A trunk's place
 * @param {Object} branch - Its branch's place
 */
export function join(place, branch) {
  const y = (branch.rows[0].y + branch.rows[branch.rows.length - 1].y) / 2
  const { x1, x2 } = reachAt(place, y)
  const near = branch.rows[0]
  const x = Math.max(near.x1, Math.min(near.x2, (x1 + x2) / 2))
  place.leads.push({ to: branch, x, y })
  branch.leads.push({ to: place, x, y })
}

/**
 * Has two places lead on to each other at a part of each: 0 a line's foot … 1 its end
 * (not read of a place of rows).
 * @param {Object} a - A line's place
 * @param {number} atA - Where on it
 * @param {Object} b - Another place
 * @param {number} atB - Where on that one
 */
export function link(a, atA, b, atB) {
  const { x, y } = pointOn(a, atA, 0, {})
  a.leads.push({ to: b, x, y, at: atA, toAt: atB })
  b.leads.push({ to: a, x, y, at: atB, toAt: atA })
}

/**
 * Has a line lead on to one that grows out of it, where the second one's foot is the nearest.
 * @param {Object} stem - A line's place
 * @param {Object} branch - The other one's
 */
export function graft(stem, branch) {
  const foot = pointOn(branch, 0, 0, {})
  const steps = (stem.line.length - 1) * GRAFT_STEPS
  let best = 0
  let least = Infinity
  for (let i = 0; i <= steps; i++) {
    const { x, y } = pointOn(stem, i / steps, 0, scratch)
    const far = Math.hypot(x - foot.x, y - foot.y)
    far < least && (least = far, best = i / steps)
  }
  link(stem, best, branch, 0)
}

/**
 * How far a place reaches left and right at a height.
 * @param {Object} place - The place
 * @param {number} y - World Y
 * @returns {{x1: number, x2: number}}
 */
export function reachAt({ rows }, y) {
  let i = 1
  while (i < rows.length - 1 && rows[i].y < y) i++
  const a = rows[i - 1]
  const b = rows[i]
  const u = Math.max(0, Math.min(1, (y - a.y) / Math.max(1, b.y - a.y)))
  return { x1: a.x1 + (b.x1 - a.x1) * u, x2: a.x2 + (b.x2 - a.x2) * u }
}
//
// How far a picture's row is solid, in the world.
//
function solidRow(data, w, row, left, top, scale) {
  let a = 0
  let b = w - 1
  while (a < b && data[(row * w + a) * RGBA + 3] < SOLID_ALPHA) a++
  while (b > a && data[(row * w + b) * RGBA + 3] < SOLID_ALPHA) b--
  return { y: top + row * scale, x1: left + (a + STONE.inset) * scale, x2: left + (b - STONE.inset) * scale }
}
function halfAt(half, at) {
  const last = half.length - 1
  const i = Math.max(0, Math.min(last - 1, Math.floor(at * last)))
  return last ? half[i] + (half[i + 1] - half[i]) * (at * last - i) : half[0]
}
