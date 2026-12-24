import { isWorldSpanInView } from './forest-static-bake.js'
//
// The baked plants of the forest floor swaying when something brushes past
// them: a row of plants (one baked sprite: a patch of ferns, the greens round
// a trunk's foot, the lake island) is drawn as a mesh whose top bends while
// everything at the ground stays put. Every NODE_W px along the row stands a
// spring with a stiffness, damping and push of its own, tied loosely to its
// neighbours (so the picture bends, never tears); a mover (the grass's own,
// forest-grass.js) pushes those within its reach along its way. A point h px
// over the ground goes aside by the bend times h * h / BEND_H (past BEND_H px
// straight on), so low things hardly move and tips move most; a row of small
// plants alone (`isLow`) bends over LOW_BEND_H px instead: their tips go aside
// as far as they are tall. A row at rest is drawn as its plain sprite.
//
const NODE_W = 12
const BANDS = 5
const BEND_H = 60
const LOW_BEND_H = 9
const STIFF_MIN = 38
const STIFF_RANGE = 34
const DAMP_MIN = 2.4
const DAMP_RANGE = 1.8
const TIE = 45
const PUSH = 9
const PUSH_MIN = 0.45
const PUSH_RANGE = 0.9
const REACH_MORE = 14
const MIN_SHARE = 0.08
const MAX_BEND = 0.42
const REST_EPS = 0.002
const MAX_DT = 0.033
const SCATTER_X = 12.9898
const SCATTER_SALT = 78.233
const SCATTER_MULT = 43758.5453

/**
 * Creates the level's swaying plants, none yet.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Sway inst (`hidden`: none of its plants drawn; `front`: the rows of small plants round the trunks' feet, drawn by drawFront; `rooted`: those plants' feet, world X, and heights)
 */
export function create(k) {
  return { k, rows: [], front: [], rooted: [], hidden: false }
}

/**
 * Adds one row of baked plants.
 * @param {Object} inst - Sway inst
 * @param {Object} cfg
 * @param {string} cfg.sprite - The row's baked sprite
 * @param {number} cfg.x - Its left edge (world)
 * @param {number} cfg.y - Its top edge (world)
 * @param {function(number): number} cfg.baseAt - World Y at a world X that everything at or under stays still
 * @param {boolean} [cfg.holdsGround=false] - The sprite holds ground too: drawn even while the plants are hidden
 * @param {boolean} [cfg.isLow=false] - All its plants are small (see LOW_BEND_H)
 * @returns {Object} Row for drawRow
 */
export function addRow(inst, { sprite, x, y, baseAt, holdsGround = false, isLow = false }) {
  const row = { k: inst.k, sway: inst, holdsGround, bendH: isLow ? LOW_BEND_H : BEND_H, sprite, x, y, baseAt, w: 0, h: 0, frame: null, nodes: null, mesh: null, moving: false, pos: inst.k.vec2(x, y) }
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
 * @returns {Object} Row of the tall ones, for drawRow
 */
export function addFootPlants(inst, plants, x, groundY) {
  const stones = plants.stones.map(s => ({ x1: x + s.x1 - NODE_W, x2: x + s.x2 + NODE_W, y: groundY - s.up }))
  const at = { x: Math.round(x + plants.dx), y: groundY + plants.dy }
  inst.front.push(addRow(inst, { ...at, sprite: plants.small, baseAt: () => groundY, isLow: true }))
  inst.rooted.push(...plants.rooted.map(plant => ({ x: x + plant.x, size: plant.size })))
  return addRow(inst, {
    ...at,
    sprite: plants.sprite,
    baseAt: px => stones.find(s => px > s.x1 && px < s.x2)?.y ?? groundY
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
  if (row.sway.hidden && !row.holdsGround) return
  if (!row.moving || !isReady(row)) {
    row.k.drawSprite({ sprite: row.sprite, pos: row.pos, opacity })
    return
  }
  const { nodes, mesh, frame } = row
  for (let i = 0; i < nodes.length; i++) {
    for (let b = 0; b <= BANDS; b++) mesh.pts[i * (BANDS + 1) + b].x = nodes[i].x + nodes[i].bend * mesh.lean[i * (BANDS + 1) + b]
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
//
// Whether the row's sprite is there (its nodes and mesh are laid out then).
//
function isReady(row) {
  if (row.nodes) return true
  const data = row.k.getSprite(row.sprite)?.data
  if (!data) return false
  row.w = data.width
  row.h = data.height
  row.frame = data.frames[0]
  row.nodes = layNodes(row)
  row.mesh = layMesh(row)
  return true
}
function layNodes(row) {
  const count = Math.max(2, Math.ceil(row.w / NODE_W) + 1)
  return Array.from({ length: count }, (_, i) => {
    const x = row.x + row.w * i / (count - 1)
    return {
      x,
      bend: 0,
      vel: 0,
      stiff: STIFF_MIN + scatter(x, 1) * STIFF_RANGE,
      damp: DAMP_MIN + scatter(x, 2) * DAMP_RANGE,
      push: PUSH_MIN + scatter(x, 3) * PUSH_RANGE
    }
  })
}
//
// The mesh: under every node a column of points, the lowest band the still
// part (from its base down to the picture's bottom), BANDS - 1 over it.
//
function layMesh(row) {
  const { k, frame, nodes } = row
  const per = BANDS + 1
  const mesh = { pts: [], uv: [], lean: [], indices: [] }
  nodes.forEach((node, i) => {
    const base = Math.max(row.y, Math.min(row.y + row.h, row.baseAt(node.x)))
    for (let b = 0; b <= BANDS; b++) {
      const y = b === BANDS ? row.y + row.h : row.y + (base - row.y) * b / (BANDS - 1)
      mesh.pts.push(k.vec2(node.x, y))
      mesh.uv.push(k.vec2(frame.q.x + frame.q.w * i / (nodes.length - 1), frame.q.y + frame.q.h * (y - row.y) / row.h))
      mesh.lean.push(leanAt(base - y, row.bendH))
      if (i === 0 || b === 0) continue
      const at = i * per + b
      mesh.indices.push(at - per - 1, at - 1, at - per, at - 1, at, at - per)
    }
  })
  return mesh
}
//
// How far a point `up` px over the ground goes aside for a bend of 1 (px).
//
function leanAt(up, bendH) {
  if (up <= 0) return 0
  return up < bendH ? up * up / bendH : up * 2 - bendH
}
function pushRow(row, mover, dt) {
  if (mover.reach <= 0 || mover.share < MIN_SHARE) return
  const reach = mover.reach + REACH_MORE
  if (mover.x < row.x - reach || mover.x > row.x + row.w + reach) return
  const kick = Math.sign(mover.vx) * mover.share * PUSH * (mover.force ?? 1) * dt
  for (const node of row.nodes) {
    const near = 1 - Math.abs(node.x - mover.x) / reach
    if (near <= 0) continue
    node.vel += kick * near * node.push
    row.moving = true
  }
}
function swingRow(row, dt) {
  const { nodes } = row
  let moving = false
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    const left = nodes[Math.max(0, i - 1)].bend
    const right = nodes[Math.min(nodes.length - 1, i + 1)].bend
    node.vel += (-node.stiff * node.bend - node.damp * node.vel + TIE * (left + right - node.bend * 2)) * dt
  }
  for (const node of nodes) {
    node.bend = Math.max(-MAX_BEND, Math.min(MAX_BEND, node.bend + node.vel * dt))
    Math.abs(node.bend) === MAX_BEND && (node.vel = 0)
    Math.abs(node.bend) + Math.abs(node.vel) > REST_EPS && (moving = true)
  }
  row.moving = moving
  moving || nodes.forEach(settle)
}
function settle(node) {
  node.bend = 0
  node.vel = 0
}
//
// A node's own even random (0 … 1), the same for its place every time.
//
function scatter(x, salt) {
  const v = Math.sin(x * SCATTER_X + salt * SCATTER_SALT) * SCATTER_MULT
  return v - Math.floor(v)
}
