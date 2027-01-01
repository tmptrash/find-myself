import * as PlantSway from './forest-plant-sway.js'
import * as PlantVein from './forest-plant-vein.js'
//
// Where the forest's ants (components/ants.js) go. Every place is a line lying on what is
// painted: a blade of grass, a leaf's vein, a groove of the bark, a stone's edge, a stem, a
// passage of the anthill. They walk on these and on the ground's line, nowhere else.
//
// A line is so wide either side of its points (`half`); the points may live, and the ants go
// along with them; what stands on it may be bent aside (`shift`) or rock round its foot
// (`turn`, radians). Each has the z its ants are drawn at, its doors — the ends of it that
// stand on the ground: the ants come onto it and leave it there —, and the places it leads on
// to (`leads`: a trunk to its branch).
//
// Trunks are measured on their pictures (px) by the module that owns the picture. A stone's
// edge is read off its picture once, as it is baked: over its top from the ground to the
// ground, STONE.inset px inside, STONE.smooth px of it evened out, a point every STONE.step px; only
// a stone at least STONE.w px wide and STONE.h px high over the ground has one. A leaf or a sprout on
// it less than two times STONE.sprout px thick is no part of it.
//
const STONE = { w: 26, h: 10, inset: 1.6, smooth: 3, sprout: 6, step: 5, ants: 2 }
const SOLID_ALPHA = 128
const RGBA = 4
const RGB = [0, 1, 2]
//
// A point of a stone is painted over when one of its colours has changed by more than this (of 255): a shadow laid there changes them less.
//
const PAINTED_OVER = 45
const NEAR_STEPS = 6
//
// A bark groove: a point every LANE.step px, swaying LANE.sway px off a straight one over
// LANE.wave px, so wide either side (LANE.half).
//
const LANE = { step: 9, sway: 1.8, wave: 46, half: 1.2 }
//
// A plant's vein, or a blade: so wide, at least so long (px); one in ANT_EVERY has an ant at first, and an
// ant that has been up there goes down again by PLANT_LEAVE.
//
const PLANT = { half: 0.5, least: 17 }
const ANT_EVERY = 3
const PLANT_LEAVE = 0.6
const scratch = {}

/**
 * A place along a line.
 * @param {Object} cfg
 * @param {Array<{x: number, y: number}>} cfg.line - Its points from its foot on, about evenly spaced; they may move
 * @param {Array<number>} cfg.half - How far off it the ants go at some points of it, evenly spaced (px)
 * @param {number} cfg.z - The draw z of what is painted there
 * @param {number} cfg.ants - How many ants are on it at first
 * @param {{x: number, y: number}} [cfg.from] - Where the points are counted from
 * @param {boolean} [cfg.isAloft=false] - Its foot does not stand on the ground: no door
 * @param {boolean} [cfg.isAcross=false] - Its end stands on the ground as well as its foot
 * @param {{at: {x: number, y: number}, angle: () => number}|{bend: (point: Object) => number}|null} [cfg.turn=null] - What it rocks round, and how far it is turned now; or what moves a point of it to where it is now and tells how far it is turned there
 * @param {((x: number, y: number) => number)|null} [cfg.shift=null] - How far aside a point of it is bent now (px)
 * @param {() => boolean} [cfg.isShown] - Whether what is painted there shows now
 * @param {number} [cfg.top=1] - The part of it the ants go no farther than
 * @param {Array<number>} [cfg.seen] - How much of an ant shows at each of its points: 0 under leaves or a stone … 1 (underLeaves, edgeOf)
 * @returns {Object} The place
 */
export function onLine({ line, half, z, ants, from = { x: 0, y: 0 }, isAloft = false, isAcross = false, turn = null, shift = null, top = 1, ...own }) {
  const ends = isAloft ? [] : isAcross ? [0, 1] : [0]
  const place = { line, half, z, ants, from, turn, shift, top, doors: [], leads: [], ...own }
  place.doors = ends.map(at => ({ to: place, x: from.x + line[at * (line.length - 1)].x, y: from.y + line[at * (line.length - 1)].y, at }))
  return place
}

/**
 * A place along a blade or a leaf: thin, its ants going down again before long.
 * @param {Object} cfg - As onLine's, but `half` and `ants`
 * @returns {Object} The place
 */
export function onPlant(cfg) {
  return onLine({ ...cfg, half: [PLANT.half], ants: Math.random() * ANT_EVERY < 1 ? 1 : 0, leave: PLANT_LEAVE })
}

/**
 * The places of the plants that sway: along their stems out to the tips of their leaves,
 * bent as they are. Of the rows whose draw z is known only. The ways up a plant come with it
 * (`veins`) or are read off its `picture`.
 * @param {Object} sway - The swaying plants (forest-plant-sway.js)
 * @param {number} over - How far over a row its ants are drawn (z)
 * @returns {Array<Object>}
 */
export function onPlants(sway, over) {
  const isShown = () => !sway.hidden
  const plants = sway.rows
    .filter(({ z }) => z !== null)
    .flatMap(row => row.plants.filter(({ picture, veins }) => picture || veins).map(plant => ({ row, plant })))
  PlantVein.read(plants.filter(({ plant }) => plant.picture).map(({ plant }) => plant.picture))
  return plants
    .flatMap(({ row, plant }) => (plant.veins ?? PlantVein.veinsOf(plant.picture)).map(vein => ({ row, line: veinLine(row, plant, vein) })))
    .filter(({ line }) => longOf(line) > PLANT.least)
    .map(({ row, line }) => onPlant({ line, z: row.z + over, shift: PlantSway.asideAt.bind(null, row), isShown }))
}

/**
 * Where a line lies at a part of it.
 * @param {Object} place - A place
 * @param {number} at - 0 its foot … 1 its end
 * @param {number} side - How far off it: -1 … 1 of its half width
 * @param {{x: number, y: number, a: number, long: number}} out - Written: the point, the line's way there (rad) and its length by the pace there
 * @returns {Object} `out`
 */
export function pointOn({ line, half, from, shift }, at, side, out) {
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
  if (shift) out.x += shift(out.x, out.y)
  return out
}

/**
 * The part of a line that is the nearest to a point.
 * @param {Object} place - A place
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {{at: number, far: number}} Which part of it (0 … 1), how far it is from there
 */
export function nearestOn(place, x, y) {
  const steps = (place.line.length - 1) * NEAR_STEPS
  let at = 0
  let far = Infinity
  for (let i = 0; i <= steps; i++) {
    const spot = pointOn(place, i / steps, 0, scratch)
    const off = Math.hypot(spot.x - x, spot.y - y)
    off < far && (far = off, at = i / steps)
  }
  return { at, far }
}

/**
 * The grooves of a trunk's bark, from the ground up, as measured on its picture.
 * @param {Object} cfg - As onLine's, but the line: each groove has `ants` of its own
 * @param {Array<Array<number>>} cfg.rows - [y, x1, x2] on the picture, top to bottom: how far the trunk reaches there
 * @param {Array<number>} cfg.shares - Where across the trunk each groove runs (0 its left edge … 1 its right)
 * @param {{x: number, y: number}} cfg.at - The trunk's foot on the picture
 * @param {{x: number, y: number}} cfg.foot - Its foot in the world
 * @param {number} cfg.scale - World px per picture px
 * @returns {Array<Object>} Places, a groove each
 */
export function onBark({ rows, shares, at, foot, scale, ...cfg }) {
  return shares.map(share => {
    const middle = rows.map(([y, x1, x2]) => ({ x: foot.x + (x1 + (x2 - x1) * share - at.x) * scale, y: foot.y + (y - at.y) * scale })).reverse()
    const line = evenly(middle, LANE.step).map(({ x, y }) => ({ x: x + Math.sin(y / LANE.wave * Math.PI * 2 + share * Math.PI * 4) * LANE.sway, y }))
    return onLine({ ...cfg, line, half: [LANE.half] })
  })
}

/**
 * The edge of a stone lying on the ground, read once as it is baked.
 * @param {HTMLCanvasElement} canvas - Its picture
 * @param {number} left - World X of the picture's left edge
 * @param {number} top - World Y of the picture's top edge
 * @param {number} groundY - The ground line's Y
 * @param {number} [scale=1] - World px per picture px
 * @returns {Array<{x: number, y: number}>|null} From the ground at its left over its top to the ground at its right; null for a stone too small
 */
export function stoneLine(canvas, left, top, groundY, scale = 1) {
  const high = Math.min(canvas.height, Math.floor((groundY - top) / scale))
  if (canvas.width < STONE.w || high < STONE.h) return null
  const { data } = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, high)
  const tops = bodyTops(data, canvas.width, high)
  const x1 = tops.findIndex(y => y < high)
  const x2 = tops.findLastIndex(y => y < high)
  if (x1 < 0 || x2 - x1 < STONE.w) return null
  const edge = [{ x: x1, y: high }, ...tops.slice(x1, x2 + 1).map((y, i) => ({ x: x1 + i, y })), { x: x2, y: high }]
  const middle = (x1 + x2) / 2
  const line = evenly(evenly(edge, 1).map(rounded), STONE.step)
  return line.map(({ x, y }) => ({ x: left + (x + Math.sign(middle - x) * Math.min(STONE.inset, Math.abs(middle - x))) * scale, y: top + Math.min(high, y + STONE.inset) * scale }))
}

/**
 * A stone's edge with how much of an ant shows at each of its points: all of it, till something is laid over it (layOver).
 * @param {Array<Object>|null} line - stoneLine's
 * @returns {{line: Array<Object>, seen: Array<number>}|null} The edge; null for a stone too small
 */
export function edgeOf(line) {
  return line && { line, seen: line.map(() => 1) }
}

/**
 * Lays a picture over the edges of the stones painted before it, on the same layer: where it covers them no ant shows. Reads the picture, so as it is baked only.
 * @param {Array<Object|null>} edges - Theirs (edgeOf)
 * @param {HTMLCanvasElement} canvas - The picture
 * @param {number} left - World X of its left edge
 * @param {number} top - World Y of its top edge
 * @param {number} [scale=1] - World px per picture px
 */
export function layOver(edges, canvas, left, top, scale = 1) {
  const columnOf = x => Math.floor((x - left) / scale)
  const under = edges.filter(edge => edge?.line.some(({ x }) => columnOf(x) >= 0 && columnOf(x) < canvas.width))
  if (!under.length) return
  const { width, height } = canvas
  const { data } = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, width, height)
  under.forEach(({ line, seen }) => line.forEach(({ x, y }, i) => {
    const column = columnOf(x)
    const row = Math.floor((y - top) / scale)
    const isOn = column >= 0 && column < width && row >= 0 && row < height
    isOn && data[(row * width + column) * RGBA + 3] >= SOLID_ALPHA && (seen[i] = 0)
  }))
}

/**
 * What is painted now where the stones' edges run, for hidePaintedOver. Reads the canvas, so as it is baked only.
 * @param {CanvasRenderingContext2D} ctx - The scene the stones are painted into
 * @param {Array<Object|null>} edges - Theirs (edgeOf)
 * @returns {Array<Array<Array<number>|null>>} The colour under every point of every edge there is; null for a point off the canvas
 */
export function paintAt(ctx, edges) {
  const lines = edges.filter(Boolean).map(({ line }) => line)
  if (!lines.length) return []
  const { width, height } = ctx.canvas
  const ys = lines.flat().map(({ y }) => Math.floor(y))
  const top = Math.max(0, Math.min(...ys))
  const high = Math.min(height, Math.max(...ys) + 1) - top
  if (high <= 0) return lines.map(line => line.map(() => null))
  const { data } = ctx.getImageData(0, top, width, high)
  return lines.map(line => line.map(({ x, y }) => {
    const column = Math.floor(x)
    const row = Math.floor(y) - top
    if (column < 0 || column >= width || row < 0 || row >= high) return null
    return RGB.map(part => data[(row * width + column) * RGBA + part])
  }))
}

/**
 * Hides the ants on the stones' edges wherever something has been painted over them since.
 * @param {CanvasRenderingContext2D} ctx - The scene the stones are painted into
 * @param {Array<Object|null>} edges - Theirs (edgeOf)
 * @param {Array<Array<Array<number>|null>>} before - What paintAt told then
 */
export function hidePaintedOver(ctx, edges, before) {
  const now = paintAt(ctx, edges)
  edges.filter(Boolean).forEach(({ seen }, n) => now[n].forEach((colour, i) => {
    colour?.some((part, c) => Math.abs(part - before[n][i][c]) > PAINTED_OVER) && (seen[i] = 0)
  }))
}

/**
 * The places of the stones that are big enough.
 * @param {Array<Object|null>} stones - Their edges (edgeOf)
 * @param {number} z - Their draw z
 * @param {() => boolean} [isShown] - Whether they show now
 * @returns {Array<Object>}
 */
export function onStones(stones, z, isShown) {
  return stones.filter(Boolean).map(({ line, seen }) => onLine({ line, seen, half: [PLANT.half], z, ants: STONE.ants, isAcross: true, isShown }))
}

/**
 * Points along a way so many px apart, its own ends the first and the last.
 * @param {Array<{x: number, y: number}>} way - Its points
 * @param {number} step - Px from one to the next, about
 * @returns {Array<{x: number, y: number}>}
 */
export function evenly(way, step) {
  const long = longOf(way)
  const count = Math.max(1, Math.round(long / step))
  const points = []
  let i = 0
  let gone = 0
  for (let n = 0; n <= count; n++) {
    const at = long * n / count
    let leg = legOf(way, i)
    while (i < way.length - 2 && gone + leg < at) {
      gone += leg
      leg = legOf(way, ++i)
    }
    const u = leg ? Math.min(1, (at - gone) / leg) : 0
    points.push({ x: way[i].x + (way[i + 1].x - way[i].x) * u, y: way[i].y + (way[i + 1].y - way[i].y) * u })
  }
  return points
}

/**
 * The line of a branch that goes under leaves here and there.
 * @param {Array<{x: number, y: number, isUnder: boolean}>} way - Its points: from one that lies under leaves to the next such it is hidden
 * @param {number} step - Px from one point of the line to the next, about
 * @returns {{line: Array<{x: number, y: number}>, seen: Array<number>}} For onLine
 */
export function underLeaves(way, step) {
  const line = []
  const seen = []
  for (let i = 0; i < way.length - 1; i++) {
    const [a, b] = [way[i], way[i + 1]]
    const leg = evenly([a, b], step).slice(i ? 1 : 0)
    line.push(...leg)
    seen.push(...leg.map(() => (a.isUnder && b.isUnder ? 0 : 1)))
  }
  return { line, seen }
}

/**
 * How much of an ant shows at a part of a line.
 * @param {Object} place - A place
 * @param {number} at - 0 its foot … 1 its end
 * @returns {number} 0 (leaves or a stone lie over it) … 1
 */
export function seenAt({ seen }, at) {
  return seen ? halfAt(seen, at) : 1
}

/**
 * Has a line lead on to another and back, where the first comes nearest to a point of the second.
 * @param {Object} a - A place
 * @param {Object} b - Another one
 * @param {number} [atB=0] - Where on that one: 0 its foot … 1 its end
 */
export function link(a, b, atB = 0) {
  const { x, y } = pointOn(b, atB, 0, {})
  const { at } = nearestOn(a, x, y)
  a.leads.push({ to: b, at, toAt: atB })
  b.leads.push({ to: a, at: atB, toAt: at })
}
//
// A plant's vein in the world, as big as the plant and mirrored as it is.
//
function veinLine(row, { x, size, mirror }, vein) {
  const footY = row.baseAt(x)
  return vein.map(point => ({ x: x + point.x * size * mirror, y: footY + point.y * size }))
}
function longOf(way) {
  let long = 0
  for (let i = 0; i < way.length - 1; i++) long += legOf(way, i)
  return long
}
function legOf(way, i) {
  return Math.hypot(way[i + 1].x - way[i].x, way[i + 1].y - way[i].y)
}
//
// Where the top of a stone's body is in every column of its picture (`high`: none): what is
// left of it when a ball of STONE.sprout px is rolled inside, so nothing thin.
//
function bodyTops(data, w, high) {
  const deep = depths(data, w, high)
  const cores = Array.from({ length: w }, (_, x) => {
    let y = 0
    while (y < high && deep[y * w + x] < STONE.sprout) y++
    return y
  })
  return cores.map((_, x) => {
    let top = high
    for (let off = -STONE.sprout; off <= STONE.sprout; off++) {
      const y = cores[x + off]
      if (y < high) top = Math.min(top, y - Math.sqrt(STONE.sprout * STONE.sprout - off * off))
    }
    return Math.max(0, top)
  })
}
//
// How far every px of a picture is from the nearest empty one over it or beside it (what is
// under its bottom row is taken for solid).
//
function depths(data, w, high) {
  const deep = Array.from({ length: w * high }, (_, i) => (data[i * RGBA + 3] < SOLID_ALPHA ? 0 : Infinity))
  for (let i = 0; i < deep.length; i++) {
    const x = i % w
    const y = (i - x) / w
    deep[i] = Math.min(deep[i], depthAt(deep, w, high, x - 1, y) + 1, ...[-1, 0, 1].map(dx => depthAt(deep, w, high, x + dx, y - 1) + Math.hypot(dx, 1)))
  }
  for (let i = deep.length - 1; i >= 0; i--) {
    const x = i % w
    const y = (i - x) / w
    deep[i] = Math.min(deep[i], depthAt(deep, w, high, x + 1, y) + 1, ...[-1, 0, 1].map(dx => depthAt(deep, w, high, x + dx, y + 1) + Math.hypot(dx, 1)))
  }
  return deep
}
function depthAt(deep, w, high, x, y) {
  if (y >= high) return Infinity
  return x < 0 || x >= w || y < 0 ? 0 : deep[y * w + x]
}
//
// A point of an edge evened out with those STONE.smooth px either side of it (map's callback).
//
function rounded(point, i, edge) {
  const reach = Math.min(STONE.smooth, i, edge.length - 1 - i)
  let x = 0
  let y = 0
  for (let n = i - reach; n <= i + reach; n++) {
    x += edge[n].x
    y += edge[n].y
  }
  return { x: x / (reach * 2 + 1), y: y / (reach * 2 + 1) }
}
function halfAt(half, at) {
  const last = half.length - 1
  const i = Math.max(0, Math.min(last - 1, Math.floor(at * last)))
  return last ? half[i] + (half[i + 1] - half[i]) * (at * last - i) : half[0]
}
