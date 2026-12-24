//
// Several strips of one atlas drawn by one mesh: tapering, bending lines (legs,
// toes, a root with its side roots), each a row of stations, a pair of points
// each, with a tile of the atlas laid along it. The caller sets the stations'
// points anew each frame (lay). A strip laid with no width shows nothing. A
// strip of a round body has several tiles, alike in size, one a view of it: each
// station says which shows from the station before to it, and whether it is
// turned over there — so every stretch has points of its own.
//
const EPS = 1e-6
const CORNERS = 4

/**
 * Creates a bundle; its strips are drawn in the order given.
 * @param {Object} k - Kaplay instance
 * @param {Array<{tiles: Object[], count: number, from?: number, to?: number, isBackward?: boolean}>} strips - Each one's tiles (all of one atlas: createCanvasAtlasBuilder), its stations, the share of the tile (0 … 1 along it) at its first and its last, and whether its last stretch is drawn first
 * @returns {Object} Bundle inst
 */
export function create(k, strips) {
  const inst = { k, name: strips[0].tiles[0].name, frame: null, strips: [], pts: [], uv: [], indices: [] }
  strips.forEach(({ tiles, count, from = 0, to = 1, isBackward = false }) => {
    const first = inst.pts.length
    const stretches = count - 1
    inst.strips.push({ tiles, count, from, to, first, views: new Array(stretches).fill(0), shown: new Array(stretches).fill(-1) })
    for (let i = 0; i < stretches; i++) {
      for (let c = 0; c < CORNERS; c++) {
        inst.pts.push(k.vec2(0, 0))
        inst.uv.push(k.vec2(0, 0))
      }
      const a = first + (isBackward ? stretches - 1 - i : i) * CORNERS
      inst.indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  })
  return inst
}

/**
 * Lays one strip along a line.
 * @param {Object} inst - Bundle inst
 * @param {number} s - Which strip
 * @param {Array<{x: number, y: number, w: number, view?: number, flip?: number}>} line - Its stations' points (world) and widths there, as many as it has; which tile shows on the way to it (0) and which way over (1, or -1 turned over)
 * @param {number} side - Which side of its way the tile's top edge lies on: 1 the left hand (up, for a line going right), -1 the right hand
 */
export function lay(inst, s, line, side) {
  const { count, first, views } = inst.strips[s]
  for (let i = 1; i < count; i++) {
    const at = first + (i - 1) * CORNERS
    const over = side * (line[i].flip ?? 1)
    views[i - 1] = line[i].view ?? 0
    layEdge(inst, at, line, i - 1, count, over)
    layEdge(inst, at + 2, line, i, count, over)
  }
}

/**
 * Leaves one stretch of a strip out, till it is laid again.
 * @param {Object} inst - Bundle inst
 * @param {number} s - Which strip
 * @param {number} stretch - Which of its stretches
 */
export function hide(inst, s, stretch) {
  const at = inst.strips[s].first + stretch * CORNERS
  for (let c = 1; c < CORNERS; c++) {
    inst.pts[at + c].x = inst.pts[at].x
    inst.pts[at + c].y = inst.pts[at].y
  }
}

/**
 * Draws the bundle.
 * @param {Object} inst - Bundle inst
 */
export function onDraw(inst) {
  const frame = inst.k.getSprite(inst.name)?.data?.frames?.[0]
  if (!frame) return
  if (frame !== inst.frame) {
    inst.frame = frame
    inst.strips.forEach(strip => strip.shown.fill(-1))
  }
  inst.strips.forEach(strip => layPictures(inst, strip))
  inst.k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: inst.indices, tex: frame.tex })
}
//
// The two points across a line at its station `i`.
//
function layEdge({ pts }, at, line, i, count, side) {
  const p = line[i]
  const a = line[Math.max(0, i - 1)]
  const b = line[Math.min(count - 1, i + 1)]
  const dx = b.x - a.x
  const dy = b.y - a.y
  const half = p.w / 2 / Math.max(EPS, Math.hypot(dx, dy)) * side
  pts[at].x = p.x + dy * half
  pts[at].y = p.y - dx * half
  pts[at + 1].x = p.x - dy * half
  pts[at + 1].y = p.y + dx * half
}
//
// Where on the texture the picture of each stretch lies that shows another view.
//
function layPictures({ frame: { q }, uv }, { tiles, count, from, to, first, views, shown }) {
  for (let i = 0; i < count - 1; i++) {
    if (views[i] === shown[i]) continue
    shown[i] = views[i]
    const { quad } = tiles[views[i]]
    for (let c = 0; c < CORNERS; c++) {
      const u = from + (to - from) * (i + (c >> 1)) / (count - 1)
      uv[first + i * CORNERS + c].set(q.x + (quad.x + u * quad.w) * q.w, q.y + (quad.y + (c & 1) * quad.h) * q.h)
    }
  }
}
