import * as Solid from './cave-solid.js'
//
// What of the cave's back wall shows at all: its layers
// (cave-backdrop.js) fill the window once each, the most a frame asks of a
// tablet's graphics chip, and much of that lies behind solid soil or a nearer layer's solid rock. The window is
// looked through in cells of the terrain's map (cave-solid.js), MARGIN of them more a side (the
// camera shakes): for each, how far back one sees there. The cells a
// layer shows in, and has anything in itself, are put together into as few rects as come easily, and only
// those are drawn: the same picture, pixel for pixel.
//
// The terrain's own tiles go by it too (onUpdateBare): they are drawn but for their bare cells — over a lake's
// open hall they are more air than soil, and a texture's clear pixels cost the chip as much as painted ones.
//
// Worked out anew only when the window or a layer has moved. The rects of a
// layer are four numbers each in one row, its mesh's points and uvs made once
// and used again: a frame leaves no garbage.
//
const MARGIN = 1
const SIDES = 4
const CORNERS = 4
const TRIANGLES = 6

/**
 * Creates the cover for so many layers.
 * @param {Object} k - Kaplay instance
 * @param {number} count - How many layers there are
 * @returns {Object} Cover inst
 */
export function create(k, count) {
  return {
    k,
    ground: null,
    seen: { left: NaN, top: NaN, right: NaN, bottom: NaN },
    grid: { col: 0, row: 0, cols: 0, rows: 0, depth: new Uint8Array(0), used: new Uint8Array(0) },
    shown: Array.from({ length: count }, () => ({ rects: [], count: 0 })),
    mesh: { pts: [], uv: [], indices: [], spare: { pts: [], uv: [] } },
    draw: { pts: null, uv: null, indices: null, tex: null, opacity: 1 }
  }
}

/**
 * Finds where each layer shows.
 * @param {Object} inst - Cover inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {Object} ground - The terrain's solid cells (cave-solid.js), its cells the ones looked through
 * @param {Array<{spot: {x: number, y: number}, w: number, h: number, tw: number, th: number, solid: Object, isHiding: boolean}>} layers - The farthest first: where each lies now and how large (world px), its picture's size and solid cells, whether it hides what is behind those
 */
export function onUpdate(inst, view, ground, layers) {
  if (isSame(inst, view, ground)) return
  layGrid(inst, view, ground.cell)
  lookThrough(inst.grid, ground, layers)
  for (let n = 0; n < layers.length; n++) {
    passBare(inst.grid, layers[n], ground.cell)
    gather(inst.grid, inst.shown[n], layers.length - n, ground.cell)
  }
}

/**
 * Finds where a picture of the terrain's size has anything in it.
 * @param {Object} inst - Cover inst, of one layer
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {Object} ground - The terrain's cells (cave-solid.js)
 */
export function onUpdateBare(inst, view, ground) {
  if (isSame(inst, view, ground)) return
  const { grid } = inst
  const { cell } = ground
  layGrid(inst, view, cell)
  grid.used.fill(0, 0, grid.cols * grid.rows)
  for (let row = 0, i = 0; row < grid.rows; row++) {
    const y = (grid.row + row) * cell
    for (let col = 0; col < grid.cols; col++, i++) {
      const x = (grid.col + col) * cell
      grid.depth[i] = Solid.isBare(ground, x, y, x + cell, y + cell) ? 0 : 1
    }
  }
  gather(grid, inst.shown[0], 1, cell)
}

/**
 * Has it worked out anew at the next frame, whether the window moves or not.
 * @param {Object} inst - Cover inst
 */
export function forget(inst) {
  inst.seen.left = NaN
}

/**
 * Draws a picture laid over a rect, only where a layer shows.
 * @param {Object} inst - Cover inst
 * @param {number} n - The layer (its index)
 * @param {{sprite: string, pos: {x: number, y: number}, width: number, height: number, opacity: number}} picture - The picture as k.drawSprite takes it, its sprite a texture of its own (it may be a part of what the rects lie over)
 */
export function onDraw(inst, n, picture) {
  const { rects, count } = inst.shown[n]
  const frame = inst.k.getSprite(picture.sprite)?.data?.frames?.[0]
  if (!frame || !count) return
  const { mesh, draw } = inst
  fitMesh(inst.k, mesh, count * CORNERS)
  let laid = 0
  for (let i = 0; i < count; i++) reaches(rects, i * SIDES, picture) && layRect(mesh, laid++ * CORNERS, rects, i * SIDES, picture, frame.q)
  if (!laid) return
  laid < count && fitMesh(inst.k, mesh, laid * CORNERS)
  draw.pts = mesh.pts
  draw.uv = mesh.uv
  draw.indices = mesh.indices
  draw.tex = frame.tex
  draw.opacity = picture.opacity
  inst.k.drawPolygon(draw)
}
function isSame(inst, view, ground) {
  const { seen } = inst
  if (inst.ground === ground && seen.left === view.left && seen.top === view.top && seen.right === view.right && seen.bottom === view.bottom) return true
  inst.ground = ground
  seen.left = view.left
  seen.top = view.top
  seen.right = view.right
  seen.bottom = view.bottom
  return false
}
//
// The cells the window lies on.
//
function layGrid({ grid }, view, cell) {
  grid.col = Math.floor(view.left / cell) - MARGIN
  grid.row = Math.floor(view.top / cell) - MARGIN
  grid.cols = Math.ceil(view.right / cell) + MARGIN - grid.col
  grid.rows = Math.ceil(view.bottom / cell) + MARGIN - grid.row
  const count = grid.cols * grid.rows
  if (grid.depth.length >= count) return
  grid.depth = new Uint8Array(count)
  grid.used = new Uint8Array(count)
}
//
// How many layers are seen in each cell, from the nearest back: none behind
// solid soil, no farther than the first that is solid there.
//
function lookThrough(grid, ground, layers) {
  const { cell } = ground
  for (let row = 0, i = 0; row < grid.rows; row++) {
    const y = (grid.row + row) * cell
    for (let col = 0; col < grid.cols; col++, i++) {
      const x = (grid.col + col) * cell
      grid.depth[i] = Solid.covers(ground, x, y, x + cell, y + cell) ? 0 : depthAt(layers, x, y, cell)
    }
  }
}
function depthAt(layers, x, y, cell) {
  for (let n = layers.length - 1; n > 0; n--) {
    if (hides(layers[n], x, y, cell)) return layers.length - n
  }
  return layers.length
}
function hides(layer, x, y, cell) {
  return layer.isHiding && isAll(Solid.covers, layer, x, y, cell)
}
//
// Whether all of a layer's picture there is so.
//
function isAll(isSo, { solid, spot, w, h, tw, th }, x, y, cell) {
  const across = tw / w
  const down = th / h
  return isSo(solid, (x - spot.x) * across, (y - spot.y) * down, (x + cell - spot.x) * across, (y + cell - spot.y) * down)
}
//
// The cells where a layer has nothing to show are done with before they are gathered.
//
function passBare(grid, layer, cell) {
  for (let row = 0, i = 0; row < grid.rows; row++) {
    const y = (grid.row + row) * cell
    for (let col = 0; col < grid.cols; col++, i++) grid.used[i] = Number(isAll(Solid.isBare, layer, (grid.col + col) * cell, y, cell))
  }
}
//
// The cells where one sees at least `depth` layers back, but for those done with (`used`), put together: each
// run of a row goes on down as long as all of it does.
//
function gather(grid, shown, depth, cell) {
  const { cols, rows, used } = grid
  shown.count = 0
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (!isFree(grid, row * cols + col, depth)) continue
      let to = col + 1
      while (to < cols && isFree(grid, row * cols + to, depth)) to++
      let end = row + 1
      while (end < rows && isRunFree(grid, end * cols, col, to, depth)) end++
      for (let y = row; y < end; y++) used.fill(1, y * cols + col, y * cols + to)
      addRect(shown, (grid.col + col) * cell, (grid.row + row) * cell, (grid.col + to) * cell, (grid.row + end) * cell)
      col = to
    }
  }
}
function isFree({ depth, used }, i, least) {
  return depth[i] >= least && !used[i]
}
function isRunFree(grid, start, from, to, depth) {
  for (let col = from; col < to; col++) {
    if (!isFree(grid, start + col, depth)) return false
  }
  return true
}
function addRect(shown, x1, y1, x2, y2) {
  const { rects } = shown
  const at = shown.count++ * SIDES
  rects[at] = x1
  rects[at + 1] = y1
  rects[at + 2] = x2
  rects[at + 3] = y2
}
//
// The mesh with so many points: those it has kept for their places.
//
function fitMesh(k, { pts, uv, indices, spare }, count) {
  for (let n = spare.pts.length; n < count; n++) {
    spare.pts.push(k.vec2(0, 0))
    spare.uv.push(k.vec2(0, 0))
  }
  for (let n = pts.length; n < count; n++) {
    pts.push(spare.pts[n])
    uv.push(spare.uv[n])
  }
  pts.length = count
  uv.length = count
  for (let n = indices.length / TRIANGLES * CORNERS; n < count; n += CORNERS) indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  indices.length = count / CORNERS * TRIANGLES
}
function reaches(rects, at, { pos, width, height }) {
  return rects[at] < pos.x + width && rects[at + 2] > pos.x && rects[at + 1] < pos.y + height && rects[at + 3] > pos.y
}
//
// One rect of the picture, no farther than its edges.
//
function layRect({ pts, uv }, n, rects, at, picture, q) {
  const { pos, width, height } = picture
  const x1 = Math.max(pos.x, Math.min(pos.x + width, rects[at]))
  const y1 = Math.max(pos.y, Math.min(pos.y + height, rects[at + 1]))
  const x2 = Math.max(pos.x, Math.min(pos.x + width, rects[at + 2]))
  const y2 = Math.max(pos.y, Math.min(pos.y + height, rects[at + 3]))
  const u1 = q.x + (x1 - pos.x) / width * q.w
  const u2 = q.x + (x2 - pos.x) / width * q.w
  const v1 = q.y + (y1 - pos.y) / height * q.h
  const v2 = q.y + (y2 - pos.y) / height * q.h
  pts[n].set(x1, y1)
  pts[n + 1].set(x2, y1)
  pts[n + 2].set(x2, y2)
  pts[n + 3].set(x1, y2)
  uv[n].set(u1, v1)
  uv[n + 1].set(u2, v1)
  uv[n + 2].set(u2, v2)
  uv[n + 3].set(u1, v2)
}
