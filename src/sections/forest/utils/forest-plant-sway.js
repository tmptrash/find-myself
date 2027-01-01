import { isWorldSpanInView } from './forest-static-bake.js'
//
// The baked plants of the forest floor swaying when something brushes past
// them: a row of plants (one baked sprite: a patch of ferns, the greens round
// a trunk's foot, the lake island) is drawn as a mesh, everything at the ground
// staying put. Every plant of it (a stem) stands on a spring of its own: the
// mesh goes, at each of its points, with the plants that are there, the most
// with the one it is on (NEAR_POW, OVER_POW: how fast that goes over from one
// to the next). A point up its height goes aside by its bend times its size,
// the more the higher (LEAN_POW). A row at rest is drawn as its plain sprite.
//
const COLUMN_W = 8
const BANDS = 6
const NEAR_POW = 4
const OVER_POW = 8
const LEAN_POW = 1.5
const LEAN_MOST = 1.2
const SHARE_LEAST = 0.02
//
// A plant's spring, for one SIZE px tall: the lower, the quicker and lighter,
// the taller, the slower and heavier (within LIGHT), and no two alike: each is
// denser or looser than the next (DENSE: a dense one swings slower, gives way
// less and stops later), as well as stiffer, sooner still and more easily pushed
// or less (STIFF, DAMP, PUSH: the least, and how much more). A mushroom is
// FIRM times as stiff, and moves so much less.
//
const SIZE = 40
const LIGHT = { least: 0.7, most: 1.7 }
const DENSE = { min: 0.75, range: 0.65 }
const STIFF = { min: 34, range: 34 }
const DAMP = { min: 1.9, range: 2.3 }
const PUSH = { min: 5.5, range: 9 }
const FIRM = 3
const MAX_BEND = 0.42
const REACH_MORE = 14
const MIN_SHARE = 0.08
const REST_EPS = 0.002
const MAX_DT = 0.033
const SCATTER_X = 12.9898
const SCATTER_SALT = 78.233
const SCATTER_MULT = 43758.5453

/**
 * Creates the level's swaying plants, none yet.
 * @param {Object} k - Kaplay instance
 * @param {number|null} [frontZ=null] - The draw z drawFront is called at
 * @returns {Object} Sway inst (`hidden`: none of its plants drawn; `front`: the rows of small plants round the trunks' feet, drawn by drawFront; `rooted`: those plants' feet, world X, their heights and how much lower than the ground's line they stand)
 */
export function create(k, frontZ = null) {
  return { k, frontZ, rows: [], front: [], rooted: [], hidden: false }
}

/**
 * Adds one row of baked plants.
 * @param {Object} inst - Sway inst
 * @param {Object} cfg
 * @param {string} cfg.sprite - The row's baked sprite
 * @param {number} cfg.x - Its left edge (world)
 * @param {number} cfg.y - Its top edge (world)
 * @param {function(number): number} cfg.baseAt - World Y at a world X that everything at or under stays still
 * @param {boolean} [cfg.staysShown=false] - Drawn even while the plants are hidden (ground is on the sprite too, or its owner hides it)
 * @param {Array<{x: number, size: number, half: number, isFirm?: boolean}>} cfg.plants - Its plants: foot (world X), height, half width, whether it is a mushroom
 * @param {number|null} [cfg.z=null] - The draw z drawRow is called at, for what crawls over its plants (forest-ant-place.js; null: nothing does)
 * @returns {Object} Row for drawRow
 */
export function addRow(inst, { sprite, x, y, baseAt, plants, staysShown = false, z = null }) {
  const row = { k: inst.k, sway: inst, staysShown, sprite, x, y, baseAt, plants, z, w: 0, h: 0, frame: null, stems: plants.map(createStem), mesh: null, moving: false, pos: inst.k.vec2(x, y) }
  inst.rows.push(row)
  return row
}

/**
 * Adds the greens round one trunk's foot (bakeForestFootPlants), its stones
 * standing still; the small ones apart, in front of the hero (drawFront).
 * @param {Object} inst - Sway inst
 * @param {Object} plants - The greens (bakeForestFootPlants')
 * @param {number} x - World X of the trunk's foot
 * @param {number} groundY - The ground line
 * @param {number|null} [z=null] - The draw z the tall ones are drawn at (addRow's)
 * @returns {Object} Row of the tall ones, for drawRow
 */
export function addFootPlants(inst, plants, x, groundY, z = null) {
  const stones = plants.stones.map(s => ({ x1: x + s.x1 - COLUMN_W, x2: x + s.x2 + COLUMN_W, y: groundY - s.up }))
  const at = { x: Math.round(x + plants.dx), y: groundY + plants.dy }
  inst.front.push(addRow(inst, { ...at, sprite: plants.small, baseAt: px => groundY - plants.riseAt(px - x), plants: plantsAt(plants.low, x), z: inst.frontZ }))
  inst.rooted.push(...plants.rooted.map(plant => ({ ...plant, x: x + plant.x })))
  return addRow(inst, {
    ...at,
    sprite: plants.sprite,
    plants: plantsAt(plants.tall, x),
    z,
    baseAt: px => stones.find(s => px > s.x1 && px < s.x2)?.y ?? groundY - plants.riseAt(px - x)
  })
}

/**
 * Lets the movers push the plants they pass and every plant in view swing.
 * @param {Object} inst - Sway inst
 * @param {Array<{x: number, reach: number, vx: number, share: number, force?: number}>} movers - What runs through them (vx px/s, share of its full speed, how hard it pushes then: 1 when not given)
 * @param {number} count - How many of the movers count
 * @param {number} dt - Frame delta
 * @param {{x1: number, x2: number}|null} view - Visible world X range
 */
export function onUpdate(inst, movers, count, dt, view) {
  const step = Math.min(dt, MAX_DT)
  if (step <= 0) return
  for (const row of inst.rows) {
    if (!isReady(row) || !isWorldSpanInView(row.x, row.x + row.w, view)) continue
    for (let i = 0; i < count; i++) pushRow(row, movers[i], step)
    row.moving && swingRow(row, step)
  }
}

/**
 * Draws a row, bent as it is now.
 * @param {Object} row - addRow's
 * @param {number} [opacity=1]
 */
export function drawRow(row, opacity = 1) {
  if (row.sway.hidden && !row.staysShown) return
  if (!row.moving || !isReady(row)) {
    row.k.drawSprite({ sprite: row.sprite, pos: row.pos, opacity })
    return
  }
  const { mesh, frame, stems } = row
  for (let i = 0; i < mesh.pts.length; i++) {
    const { x, pulls } = mesh.points[i]
    let aside = 0
    for (let n = 0; n < pulls.length; n++) aside += stems[pulls[n].stem].bend * pulls[n].by
    mesh.pts[i].x = x + aside
  }
  row.k.drawPolygon({ pts: mesh.pts, uv: mesh.uv, indices: mesh.indices, tex: frame.tex, opacity })
}

/**
 * Draws the small plants round the trunks' feet in view.
 * @param {Object} inst - Sway inst
 * @param {{x1: number, x2: number}|null} view - Visible world X range
 */
export function drawFront(inst, view) {
  inst.front.forEach(row => isReady(row) && isWorldSpanInView(row.x, row.x + row.w, view) && drawRow(row))
}

/**
 * How far aside a point of a row's plants is bent now.
 * @param {Object} row - addRow's
 * @param {number} x - World X at rest
 * @param {number} y - World Y
 * @returns {number} Px to the right
 */
export function asideAt(row, x, y) {
  if (!row.moving) return 0
  return pullsAt(row.stems, x, row.baseAt(x) - y).reduce((sum, { stem, by }) => sum + row.stems[stem].bend * by, 0)
}
//
// Plants given from a trunk's foot, in the world.
//
function plantsAt(plants, x) {
  return plants.map(plant => ({ ...plant, x: x + plant.x }))
}
function createStem({ x, size, half, isFirm = false }) {
  const light = Math.max(LIGHT.least, Math.min(LIGHT.most, Math.sqrt(SIZE / size)))
  const dense = pick(DENSE, x, 1)
  const firm = isFirm ? FIRM : 1
  return {
    x,
    size,
    half,
    bend: 0,
    vel: 0,
    stiff: pick(STIFF, x, 2) * light * light * firm / dense,
    damp: pick(DAMP, x, 3) * light * Math.sqrt(firm) / dense,
    push: pick(PUSH, x, 4) * light * light / dense,
    most: MAX_BEND * light
  }
}
//
// Whether the row's sprite is there (its mesh is laid out then).
//
function isReady(row) {
  if (row.mesh) return true
  const data = row.k.getSprite(row.sprite)?.data
  if (!data) return false
  row.w = data.width
  row.h = data.height
  row.frame = data.frames[0]
  row.mesh = layMesh(row)
  return true
}
//
// The mesh: columns of points COLUMN_W px apart, the lowest band the still
// part (from the ground down to the picture's bottom), BANDS - 1 over it.
//
function layMesh(row) {
  const { k, frame } = row
  const per = BANDS + 1
  const columns = Math.max(1, Math.ceil(row.w / COLUMN_W))
  const mesh = { pts: [], uv: [], points: [], indices: [] }
  for (let i = 0; i <= columns; i++) {
    const x = row.x + row.w * i / columns
    const base = Math.max(row.y, Math.min(row.y + row.h, row.baseAt(x)))
    for (let b = 0; b <= BANDS; b++) {
      const y = b === BANDS ? row.y + row.h : row.y + (base - row.y) * b / (BANDS - 1)
      mesh.pts.push(k.vec2(x, y))
      mesh.uv.push(k.vec2(frame.q.x + frame.q.w * i / columns, frame.q.y + frame.q.h * (y - row.y) / row.h))
      mesh.points.push({ x, pulls: pullsAt(row.stems, x, base - y) })
      if (i === 0 || b === 0) continue
      const at = i * per + b
      mesh.indices.push(at - per - 1, at - 1, at - per, at - 1, at, at - per)
    }
  }
  return mesh
}
//
// What a point `up` px over the ground goes with: each plant there (`stem`) and
// how many px aside it goes for that one's bend of 1 (`by`).
//
function pullsAt(stems, x, up) {
  if (up <= 0) return []
  const shares = stems.map(({ x: at, size, half }) => 1 / (1 + (Math.abs(x - at) / half) ** NEAR_POW) / (1 + (up / size) ** OVER_POW))
  const all = shares.reduce((sum, share) => sum + share, 0)
  return stems
    .map(({ size }, stem) => ({ stem, share: shares[stem] / all, by: shares[stem] / all * size * Math.min(LEAN_MOST, up / size) ** LEAN_POW }))
    .filter(({ share }) => share >= SHARE_LEAST)
}
function pushRow(row, mover, dt) {
  if (mover.reach <= 0 || mover.share < MIN_SHARE) return
  const reach = mover.reach + REACH_MORE
  if (mover.x < row.x - reach || mover.x > row.x + row.w + reach) return
  const kick = Math.sign(mover.vx) * mover.share * (mover.force ?? 1) * dt
  for (const stem of row.stems) {
    const near = 1 - Math.abs(stem.x - mover.x) / reach
    if (near <= 0) continue
    stem.vel += kick * near * stem.push
    row.moving = true
  }
}
function swingRow(row, dt) {
  let moving = false
  for (const stem of row.stems) {
    stem.vel -= (stem.stiff * stem.bend + stem.damp * stem.vel) * dt
    stem.bend = Math.max(-stem.most, Math.min(stem.most, stem.bend + stem.vel * dt))
    Math.abs(stem.bend) === stem.most && (stem.vel = 0)
    Math.abs(stem.bend) + Math.abs(stem.vel) > REST_EPS && (moving = true)
  }
  row.moving = moving
  moving || row.stems.forEach(settle)
}
function settle(stem) {
  stem.bend = 0
  stem.vel = 0
}
function pick({ min, range }, x, salt) {
  return min + scatter(x, salt) * range
}
//
// A plant's own even random (0 … 1), the same for its place every time.
//
function scatter(x, salt) {
  const v = Math.sin(x * SCATTER_X + salt * SCATTER_SALT) * SCATTER_MULT
  return v - Math.floor(v)
}
