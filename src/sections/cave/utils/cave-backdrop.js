import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { drawFiltered } from '../../../utils/canvas-filter.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from './cave-layout.js'
import { lookOf } from './cave-view.js'
//
// The back of the cave: one picture behind the platforms on its own
// parallax layer (it goes by SPEED as fast as the world as the camera
// moves), drawn before the terrain, which hides it wherever the soil is.
// Its relief is its own and follows nothing of the platforms: a cold void
// and, standing out of it, three back walls one behind another (LAYERS),
// each a wall of rock with its own uneven openings cut in it — rows of
// them (rows), of unlike sizes, at unlike heights, running into one
// another or parted by a column —, rock hanging into them and rising out
// of them here and there (a stalactite, a stalagmite, a pillar). Large
// forms only. Every wall further back is closer to the void's colour,
// softer and barer: the nearest has broad broken planes, lit tops and
// shaded undersides, the farthest is a flat shape. Each wall casts a soft
// shadow on what lies behind it.
// The picture of the whole world is painted once per page, BAKE_DOWN
// times smaller (drawn smooth), film-grained. Each live k lays it on its
// layer (the window plus SPEED of the camera's travel, per axis; an axis
// the camera cannot travel keeps the world's own size and moves with it)
// squeezed so that wherever the camera looks at the hero, what was
// painted round him stands behind him (see axisPieces): the picture's
// middle SPEED as large, its ends — where the camera stops at the world's
// edge — as they are. The layer is cut into columns under TILE_MAX
// painted px and drawn as just the window's part of it: one quad a column
// it crosses.
//
const COLORS = CAVE_CFG.backdrop
const SPRITE_PREFIX = 'cave0-backdrop-v19-'
const SPEED = 0.7
const BAKE_DOWN = 2
const TILE_MAX = 2048
const GRAIN_SEED = 9100
//
// The back walls, farthest first. Each row of openings runs from x1 to x2
// at height y, its openings `half` (least, range) px high either way from
// their middle. `soft`: the blur it is laid with (painted px). Per
// opening, the chance of a stalactite, a stalagmite and a pillar; `teeth`:
// their size (share of the nearest wall's). `planes`: how strongly its
// broken planes show; `lip` and `under`: its lit tops and shaded
// undersides.
//
const LAYERS = [
  {
    color: COLORS.far,
    seed: 9111,
    soft: 2.6,
    stalactite: 0.3,
    stalagmite: 0.12,
    pillar: 0.05,
    teeth: 0.7,
    planes: 0,
    lip: 0,
    under: 0,
    rows: [
      { x1: -200, x2: 4600, y: 610, half: [160, 190] },
      { x1: 1900, x2: 4600, y: 960, half: [150, 170] },
      { x1: -200, x2: 3100, y: 1770, half: [100, 120] },
      { x1: -200, x2: 4600, y: 2460, half: [190, 210] }
    ]
  },
  {
    color: COLORS.mid,
    seed: 9112,
    soft: 1.2,
    stalactite: 0.45,
    stalagmite: 0.2,
    pillar: 0.1,
    teeth: 0.85,
    planes: 0.3,
    lip: 0.25,
    under: 0.3,
    rows: [
      { x1: -200, x2: 4600, y: 670, half: [90, 220] },
      { x1: 2000, x2: 4600, y: 1070, half: [120, 160] },
      { x1: -200, x2: 3000, y: 1700, half: [80, 100] },
      { x1: -200, x2: 1300, y: 2140, half: [100, 130] },
      { x1: -200, x2: 4600, y: 2640, half: [140, 170] }
    ]
  },
  {
    color: COLORS.near,
    seed: 9113,
    soft: 0,
    stalactite: 0.6,
    stalagmite: 0.25,
    pillar: 0.12,
    teeth: 1,
    planes: 0.45,
    lip: 0.55,
    under: 0.6,
    rows: [
      { x1: -200, x2: 4600, y: 620, half: [90, 270] },
      { x1: 100, x2: 2400, y: 760, half: [50, 90] },
      { x1: 2200, x2: 4600, y: 1180, half: [140, 180] },
      { x1: -200, x2: 2900, y: 1750, half: [100, 100] },
      { x1: -200, x2: 1500, y: 2150, half: [120, 140] },
      { x1: 700, x2: 4600, y: 2300, half: [50, 100] },
      { x1: -200, x2: 4600, y: 2540, half: [180, 180] }
    ]
  }
]
//
// An opening: the next one STEP (least, range) px along its row, its
// middle up to WANDER px off the row's height, HALF_W (least, range) of
// the step wide either way; a broken ring of CORNERS (least, range)
// corners, each CORNER_REACH (least, range) of the way out, its floor
// flatter (FLOOR_FLAT). Every side of it is broken again JAG_LEVELS times,
// its middle pushed up to JAG of its length off.
//
const STEP = [260, 340]
const WANDER = 170
const HALF_W = [0.44, 0.42]
const CORNERS = [8, 5]
const CORNER_REACH = [0.62, 0.7]
const FLOOR_FLAT = 0.78
const JAG_LEVELS = 3
const JAG = 0.2
//
// Rock hanging into an opening or rising out of it: its length and half
// width (least, range, px), never longer than TOOTH_MOST of the room
// there; it starts TOOTH_ROOT px inside the rock and its tip leans up to
// TOOTH_LEAN of its half width. Its sides: where down its length each
// point stands and how much of its half width it keeps (TOOTH_SHAPE, one
// side; the other mirrored), each shaken by TOOTH_SHAKE. A pillar: half
// as wide at its waist (PILLAR_WAIST) as at its ends (PILLAR_HALF), in
// rooms no higher than PILLAR_ROOM.
//
const STALACTITE = { len: [60, 150], half: [16, 30] }
const STALAGMITE = { len: [40, 90], half: [30, 40] }
const TOOTH_MOST = 0.5
const TOOTH_ROOT = 30
const TOOTH_LEAN = 0.6
const TOOTH_SHAPE = [[0.16, 0.6], [0.45, 0.42], [0.75, 0.18]]
const TOOTH_SHAKE = 0.3
const PILLAR_HALF = [40, 50]
const PILLAR_WAIST = 0.45
const PILLAR_ROOM = 460
//
// The broken planes of a wall's face: one every PLANE_AREA world px²,
// PLANE (least, range) px across and PLANE_FLAT as high, lit or a step
// toward the dark by turns of chance.
//
const PLANE_AREA = 130000
const PLANE = [180, 260]
const PLANE_CORNERS = 5
const PLANE_FLAT = 0.75
//
// The lit tops and shaded undersides (painted px wide), and a wall's
// shadow on what lies behind it: blurred and dropped (painted px), this
// strong, worked out SHADOW_DOWN times smaller.
//
const LIP_W = 3
const UNDER_W = 8
const SHADOW_BLUR = 10
const SHADOW_DROP = 7
const SHADOW_ALPHA = 0.55
const SHADOW_DOWN = 4
const HALF = 0.5
const TAU = Math.PI * 2
const PICTURE_BAKE = 'backdrop'
const layerFor = new WeakMap()
let baked = null
let painting = null

/**
 * Builds the shared picture in stages so the menu loader can keep moving.
 * A synchronous caller can finish the same picture between frames.
 * @returns {Promise<void>}
 */
export async function prewarm() {
  while (!baked) {
    paintNextStage()
    await new Promise(resolve => requestAnimationFrame(resolve))
  }
}

/**
 * The back wall on this k: its layer laid out for the window's size and
 * loaded once per live k (the picture painted once per page).
 * @param {Object} k - Kaplay instance
 * @param {{w: number, h: number}} view - Visible world window size
 * @returns {Object} Backdrop instance
 */
export function create(k, view) {
  const layer = layerFor.get(k) ?? bakeLayer(k, view)
  layerFor.set(k, layer)
  const pos = k.vec2(0, 0)
  return { k, layer, pos, draw: { sprite: '', quad: null, pos, width: 0, height: 0 } }
}

/**
 * Draws the window's part of the back wall's layer, where its share of
 * the camera's travel puts it: one quad a column (nothing allocated per
 * frame).
 * @param {Object} inst - Backdrop instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const layer = inst.layer
  const ox = Math.round(view.left * (1 - layer.speedX))
  const oy = Math.round(view.top * (1 - layer.speedY))
  const top = Math.max(view.top, oy)
  const bottom = Math.min(view.bottom, oy + layer.h)
  if (bottom <= top) return
  const draw = inst.draw
  for (let i = 0; i < layer.tiles.length; i++) {
    const tile = layer.tiles[i]
    const x0 = ox + tile.x
    const left = Math.max(view.left, x0)
    const right = Math.min(view.right, x0 + tile.w)
    if (right <= left) continue
    tile.quad.x = (left - x0) / tile.w
    tile.quad.y = (top - oy) / layer.h
    tile.quad.w = (right - left) / tile.w
    tile.quad.h = (bottom - top) / layer.h
    inst.pos.x = left
    inst.pos.y = top
    draw.sprite = tile.name
    draw.quad = tile.quad
    draw.width = right - left
    draw.height = bottom - top
    inst.k.drawSprite(draw)
  }
}

/**
 * Paints the back wall over a world rect into a 2D canvas (the forest's
 * peek, the menu's pictures): the picture's part there, still, the void's
 * colour past the world's edges.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect
 */
export function paintBackdrop(ctx, rect) {
  const canvas = picture()
  const x1 = Math.max(0, rect.x1)
  const y1 = Math.max(0, rect.y1)
  const x2 = Math.min(Layout.WORLD_W, rect.x2)
  const y2 = Math.min(Layout.WORLD_H, rect.y2)
  ctx.save()
  ctx.fillStyle = COLORS.void
  ctx.fillRect(rect.x1, rect.y1, rect.x2 - rect.x1, rect.y2 - rect.y1)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  x2 > x1 && y2 > y1 && ctx.drawImage(canvas, x1 / BAKE_DOWN, y1 / BAKE_DOWN, (x2 - x1) / BAKE_DOWN, (y2 - y1) / BAKE_DOWN, x1, y1, x2 - x1, y2 - y1)
  ctx.restore()
}
//
// The layer for a window's size: the picture laid on it piece by piece
// (see axisPieces), cut into columns, loaded; the columns' places on it
// (world px) and its own shares of the camera's travel.
//
function bakeLayer(k, view) {
  const pic = picture()
  const xs = axisPieces(view.w, Layout.WORLD_W, 0)
  const ys = axisPieces(view.h, Layout.WORLD_H, lookOf(view.h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(xs.len / BAKE_DOWN)
  canvas.height = Math.ceil(ys.len / BAKE_DOWN)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  xs.pieces.forEach(px => ys.pieces.forEach(py => ctx.drawImage(
    pic,
    px.from / BAKE_DOWN, py.from / BAKE_DOWN, (px.to - px.from) / BAKE_DOWN, (py.to - py.from) / BAKE_DOWN,
    px.at / BAKE_DOWN, py.at / BAKE_DOWN, (px.to - px.from) * px.scale / BAKE_DOWN, (py.to - py.from) * py.scale / BAKE_DOWN
  )))
  const count = Math.ceil(canvas.width / TILE_MAX)
  const tileW = Math.ceil(canvas.width / count)
  const tiles = []
  for (let c = 0; c < count; c++) {
    const name = `${SPRITE_PREFIX}${c}`
    const w = Math.min(tileW, canvas.width - c * tileW)
    k.loadSprite(name, count > 1 ? columnOf(canvas, c * tileW, w) : canvas, { singular: true, filter: 'linear' })
    tiles.push({ name, x: c * tileW * BAKE_DOWN, w: w * BAKE_DOWN, quad: { x: 0, y: 0, w: 1, h: 1 } })
  }
  const layer = { tiles, h: canvas.height * BAKE_DOWN, speedX: xs.speed, speedY: ys.speed }
  canvas.width = 0
  canvas.height = 0
  return layer
}
function columnOf(canvas, x, w) {
  const out = document.createElement('canvas')
  out.width = w
  out.height = canvas.height
  out.getContext('2d').drawImage(canvas, x, 0, w, canvas.height, 0, 0, w, canvas.height)
  return out
}
//
// How the picture lies on the layer along one axis (a window `view` px
// long over a world `world` px long; `look`: how far past the hero's
// point the camera's middle stays): the camera looking at a point X stands
// at home(X) = X - view / 2 + look, kept within the world; the layer shows
// X right where the world has it then — at X - (1 - SPEED) · home(X). So
// the picture's start, till the camera can move, lies as it is; its
// middle squeezed SPEED times; its end, past where the camera stops, as it
// is again. An axis the window spans whole moves with the world.
//
function axisPieces(view, world, look) {
  if (world <= view) return { speed: 1, len: world, pieces: [{ from: 0, to: world, at: 0, scale: 1 }] }
  const a = Math.max(0, view / 2 - look)
  const b = a + world - view
  const pieces = [
    { from: 0, to: a, at: 0, scale: 1 },
    { from: a, to: b, at: a, scale: SPEED },
    { from: b, to: world, at: a + SPEED * (b - a), scale: 1 }
  ]
  return { speed: SPEED, len: view + SPEED * (world - view), pieces: pieces.filter(p => p.to > p.from) }
}
//
// The picture of the whole world (once per page): the void and the back
// walls laid over it, farthest first, film-grained — kept between visits
// (PICTURE_BAKE, bake-cache.js): taken from the store, it is not painted.
//
function picture() {
  while (!baked) paintNextStage()
  return baked
}
function paintNextStage() {
  if (!painting) {
    baked = BakeCache.image(Layout.BAKE_SCOPE, PICTURE_BAKE)
    if (baked) return
    painting = paintPicture()
  }
  const step = painting.next()
  if (!step.done) return
  baked = step.value
  painting = null
  BakeCache.keepImage(Layout.BAKE_SCOPE, PICTURE_BAKE, baked)
}
function* paintPicture() {
  const canvas = sheet()
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = COLORS.void
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (const layer of LAYERS) {
    const wall = paintWall(layer)
    yield
    castShadow(ctx, wall)
    layer.soft ? drawFiltered(ctx, { blur: layer.soft }, wall, 0, 0) : ctx.drawImage(wall, 0, 0)
    wall.width = 0
    yield
  }
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
}
//
// A canvas of the whole world, BAKE_DOWN times smaller.
//
function sheet() {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(Layout.WORLD_W / BAKE_DOWN)
  canvas.height = Math.ceil(Layout.WORLD_H / BAKE_DOWN)
  return canvas
}
//
// One back wall on a canvas of its own (see LAYERS): the rock over the
// whole world, its openings cut out, rock grown back into them, its face
// broken into planes, its tops lit and its undersides shaded.
//
function paintWall(layer) {
  const wall = sheet()
  const ctx = wall.getContext('2d')
  const rng = createSeededRandom(layer.seed)
  const openings = layer.rows.flatMap(row => openingsAlong(rng, row))
  ctx.scale(1 / BAKE_DOWN, 1 / BAKE_DOWN)
  ctx.fillStyle = layer.color
  ctx.fillRect(0, 0, Layout.WORLD_W, Layout.WORLD_H)
  ctx.globalCompositeOperation = 'destination-out'
  openings.forEach(opening => fillShape(ctx, opening.points))
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = layer.color
  openings.forEach(opening => growRock(ctx, rng, opening, openings, layer))
  ctx.globalCompositeOperation = 'source-atop'
  layer.planes && paintPlanes(ctx, rng, layer.planes)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  layer.lip && paintEdge(ctx, wall, COLORS.lit, LIP_W, layer.lip)
  layer.under && paintEdge(ctx, wall, COLORS.shade, -UNDER_W, layer.under)
  return wall
}
//
// The openings of one row, one after another along it.
//
function openingsAlong(rng, row) {
  const openings = []
  for (let x = row.x1; x < row.x2;) {
    const step = within(rng, STEP)
    const x0 = x + step * HALF
    const y0 = row.y + (rng() * 2 - 1) * WANDER
    const rx = step * within(rng, HALF_W)
    const ry = within(rng, row.half)
    openings.push({ x: x0, y: y0, rx, points: brokenRing(rng, x0, y0, rx, ry) })
    x += step
  }
  return openings
}
//
// A ring of a few uneven corners round a point, every side broken again.
//
function brokenRing(rng, x, y, rx, ry) {
  const count = CORNERS[0] + Math.floor(rng() * CORNERS[1])
  const corners = []
  for (let i = 0; i < count; i++) {
    const a = (i + rng() * HALF) / count * TAU
    const reach = within(rng, CORNER_REACH)
    const sin = Math.sin(a)
    corners.push([x + Math.cos(a) * rx * reach, y + sin * ry * reach * (sin > 0 ? FLOOR_FLAT : 1)])
  }
  return jagged(rng, corners)
}
//
// A closed outline with every side broken in two, JAG_LEVELS times over.
//
function jagged(rng, points) {
  let line = points
  for (let level = 0; level < JAG_LEVELS; level++) {
    line = line.flatMap(([x, y], i) => {
      const [nx, ny] = line[(i + 1) % line.length]
      const push = (rng() - HALF) * JAG
      return [[x, y], [(x + nx) * HALF - (ny - y) * push, (y + ny) * HALF + (nx - x) * push]]
    })
  }
  return line
}
//
// Rock grown back into an opening: a stalactite from its roof, a
// stalagmite from its floor, a pillar from the one to the other — each by
// its chance, standing in the room as all the openings together leave it
// there (so none hangs in the air).
//
function growRock(ctx, rng, opening, openings, layer) {
  rng() < layer.stalactite && growTooth(ctx, rng, opening, openings, layer.teeth, STALACTITE, 1)
  rng() < layer.stalagmite && growTooth(ctx, rng, opening, openings, layer.teeth, STALAGMITE, -1)
  rng() < layer.pillar && growPillar(ctx, rng, opening, openings, layer.teeth)
}
//
// One tooth of rock: `way` 1 hangs from the roof, -1 rises from the floor.
//
function growTooth(ctx, rng, opening, openings, size, shape, way) {
  const x = opening.x + (rng() * 2 - 1) * opening.rx * HALF
  const room = roomAt(openings, x, opening.y)
  if (!room) return
  const root = way > 0 ? room.top : room.bottom
  const len = Math.min(within(rng, shape.len) * size, (room.bottom - room.top) * TOOTH_MOST)
  const half = within(rng, shape.half) * size
  const tooth = { x, root, len: way * len, half, lean: (rng() * 2 - 1) * half * TOOTH_LEAN }
  const near = toothSide(rng, tooth, -1)
  const far = toothSide(rng, tooth, 1).reverse()
  fillShape(ctx, [[x - half, root - way * TOOTH_ROOT], ...near, [x + tooth.lean, root + tooth.len], ...far, [x + half, root - way * TOOTH_ROOT]])
}
//
// One side of a tooth (dir -1 the left, 1 the right), from its root to
// its tip.
//
function toothSide(rng, tooth, dir) {
  return TOOTH_SHAPE.map(([down, wide]) => {
    const shake = 1 + (rng() * 2 - 1) * TOOTH_SHAKE
    return [tooth.x + tooth.lean * down + dir * tooth.half * wide * shake, tooth.root + tooth.len * down * shake]
  })
}
//
// A column of rock from the roof down to the floor, pinched at its waist.
//
function growPillar(ctx, rng, opening, openings, size) {
  const x = opening.x + (rng() * 2 - 1) * opening.rx * HALF
  const room = roomAt(openings, x, opening.y)
  if (!room || room.bottom - room.top > PILLAR_ROOM) return
  const half = within(rng, PILLAR_HALF) * size
  const top = room.top - TOOTH_ROOT
  const bottom = room.bottom + TOOTH_ROOT
  const waist = top + (bottom - top) * (HALF + (rng() - HALF) * HALF)
  const pinch = half * PILLAR_WAIST
  fillShape(ctx, jagged(rng, [[x - half, top], [x + half, top], [x + pinch, waist], [x + half, bottom], [x - half, bottom], [x - pinch, waist]]))
}
//
// The room on the upright line at `x` through height `y`: the openings'
// spans there joined, the one holding `y` (none: rock stands there).
//
function roomAt(openings, x, y) {
  const spans = openings.map(opening => spanAt(opening.points, x)).filter(Boolean).sort((a, b) => a.top - b.top)
  const joined = []
  spans.forEach(span => {
    const last = joined[joined.length - 1]
    if (last && span.top <= last.bottom) last.bottom = Math.max(last.bottom, span.bottom)
    else joined.push(span)
  })
  return joined.find(span => y >= span.top && y <= span.bottom)
}
//
// A ring's highest and lowest crossing of the upright line at `x`.
//
function spanAt(points, x) {
  let top = Infinity
  let bottom = -Infinity
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length]
    if ((x1 <= x) === (x2 <= x)) return
    const y = y1 + (y2 - y1) * (x - x1) / (x2 - x1)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  })
  return top < bottom ? { top, bottom } : null
}
//
// Broad planes over a wall's face, lit or dimmer: rock broken in large
// facets (painted only onto the rock: the context draws atop it).
//
function paintPlanes(ctx, rng, strength) {
  const count = Math.round(Layout.WORLD_W * Layout.WORLD_H / PLANE_AREA)
  ctx.globalAlpha = strength
  for (let i = 0; i < count; i++) {
    const x = rng() * Layout.WORLD_W
    const y = rng() * Layout.WORLD_H
    const size = within(rng, PLANE)
    const turn = rng() * TAU
    ctx.fillStyle = rng() < HALF ? COLORS.lit : COLORS.far
    fillShape(ctx, Array.from({ length: PLANE_CORNERS }, (_, n) => {
      const a = turn + (n + rng() * HALF) / PLANE_CORNERS * TAU
      const reach = size * HALF * within(rng, CORNER_REACH)
      return [x + Math.cos(a) * reach, y + Math.sin(a) * reach * PLANE_FLAT]
    }))
  }
  ctx.globalAlpha = 1
}
//
// A wall's edge picked out in `color`: what of the wall is left when it is
// cut by itself moved `dy` px (down: its tops; up, `dy` under 0: its
// undersides), laid back onto it.
//
function paintEdge(ctx, wall, color, dy, alpha) {
  const edge = sheet()
  const ectx = edge.getContext('2d')
  ectx.drawImage(wall, 0, 0)
  ectx.globalCompositeOperation = 'destination-out'
  ectx.drawImage(wall, 0, dy)
  ectx.globalCompositeOperation = 'source-in'
  ectx.fillStyle = color
  ectx.fillRect(0, 0, edge.width, edge.height)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = alpha
  ctx.drawImage(edge, 0, 0)
  ctx.globalAlpha = 1
  edge.width = 0
}
//
// A wall's soft shadow on what is painted behind it: its shape in the
// shade's colour, blurred and dropped on a canvas SHADOW_DOWN times
// smaller than the picture (a shadow has nothing fine to lose, and a
// browser without canvas filters blurs it pixel by pixel), laid back over
// it.
//
function castShadow(ctx, wall) {
  const w = Math.ceil(wall.width / SHADOW_DOWN)
  const h = Math.ceil(wall.height / SHADOW_DOWN)
  const shape = document.createElement('canvas')
  shape.width = w
  shape.height = h
  const sctx = shape.getContext('2d')
  sctx.drawImage(wall, 0, 0, w, h)
  sctx.globalCompositeOperation = 'source-in'
  sctx.fillStyle = COLORS.shade
  sctx.fillRect(0, 0, w, h)
  const shadow = document.createElement('canvas')
  shadow.width = w
  shadow.height = h
  drawFiltered(shadow.getContext('2d'), { blur: SHADOW_BLUR / SHADOW_DOWN }, shape, 0, SHADOW_DROP / SHADOW_DOWN)
  ctx.globalAlpha = SHADOW_ALPHA
  ctx.drawImage(shadow, 0, 0, wall.width, wall.height)
  ctx.globalAlpha = 1
  shape.width = 0
  shadow.width = 0
}
//
// A closed outline filled.
//
function fillShape(ctx, points) {
  ctx.beginPath()
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  ctx.closePath()
  ctx.fill()
}
//
// A value picked in a [least, range] pair.
//
function within(rng, [least, range]) {
  return least + rng() * range
}
