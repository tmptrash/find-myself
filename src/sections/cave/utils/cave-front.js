import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as BentPlant from '../../../utils/bent-plant.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Earth from './cave-earth.js'
import * as LakeBed from './cave-lake-bed.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as Plants from './cave-plants.js'
import * as Scene from './cave-scene.js'
import * as Sedge from './cave-sedge.js'
//
// The big stone of every cluster on the platforms' tops (cave-platform.js;
// the small ones round it are part of the platform, walked over). Each lies
// on the surface on its joints of soil, under every animal and over the
// hero — he walks behind it, his feet hidden for a few steps (the level
// draws the part: cave-level.js Z_STONES, Z_STONES_OVER_HERO) —, let into
// the ground along its slope so that nothing of him shows under it
// (Earth.seatStone). Under the terrain it is bare: the terrain's moss, soil
// and the shade of its edge lie over it; over the hero it has the same laid
// on it already (coverStone), so it looks the very same there. Both are a
// little darker than the soil, out of the light. With them, shaded as they
// are, the low plants that grow in front of him (cave-plants.js: the greenery
// — on the tops, and moss and vines hanging under the ceilings), cut away
// wherever a plant of the rock lies over one (Plants.inRock: the low greenery
// grows behind the tall plants and their flowers); and, not darkened, those
// plants of the rock (drawn over the hero and what walks behind them) and what
// grows on the lake's bed and its shores (LakeBed.plants, Sedge.tufts: drawn
// right on the terrain, under the water). The level's terrain has none of
// these plants in it: they are alive, they sway. All are baked once per page
// into one atlas (each in its own cell, clipped to it; a plant's cell is
// its box and PLANT_PAD px round it), then packed anew without the empty part of each cell (`ink`: what is left of it),
// a third of it, and loaded once per live k; each part
// is drawn apart (FRONT_PART), so a level lays each where it belongs.
//
// Only what grows up from a top stands before the hero: what hangs from a
// ceiling or grows out of a wall is behind him, as the soil it grows from is
// (onDrawBehind).
//
export const FRONT_PART = { STONES: 'stones', STONES_OVER: 'stonesOver', PLANTS: 'plants', ROCK_PLANTS: 'rockPlants', BED_PLANTS: 'bedPlants' }
const SPRITE = 'cave0-front-v13'
const GRAIN_SEED = 9600
const COLOR = CAVE_CFG.front
//
// A stone's cell round its foot (world px): its width is the stone's
// times CELL_W_SHARE (its joints spread past it), its top CELL_UP of the
// stone's height over the foot, its bottom CELL_DOWN px under it; cells
// lie CELL_GAP px apart on shelves ATLAS_W px wide.
//
const CELL_W_SHARE = 2.4
const CELL_UP = 1.3
const CELL_DOWN = 10
const CELL_GAP = 2
const ATLAS_W = 2048
const PLANT_PAD = 2
const BUCKET_W = 256
//
// Where a fly may sit on a plant (plantPerches): the top of its leaves in
// each of PERCH_COLS columns (shares of its cell's width), the first
// pixel down from BASE_ALPHA alpha; and the top of a stone in its middle. A
// grasshopper, heavier, sits on the plants from SEAT_TALL px tall up alone, in
// their middle (plantTops); it dips them (NUDGE of its pace).
//
const PERCH_COLS = [0.3, 0.5, 0.7]
const MIDDLE = PERCH_COLS[1]
const SEAT_TALL = 24
const NUDGE = 0.0016
const BASE_ALPHA = 160
const RGBA = 4
const ALPHA = 3
//
// Every plant sways when the hero or an animal brushes through it
// (bent-plant.js) but the kit's moss cushions (STILL_KINDS); each in its own
// way, seeded by SWAY_SEED.
//
const STILL_KINDS = ['kitMoss']
const SWAY_SEED = 9700
const UP = { x: 0, y: -1 }
const DOWN = { x: 0, y: 1 }
const LEFT = { x: -1, y: 0 }
const RIGHT = { x: 1, y: 0 }
const ATLAS_BAKE = 'front'
const CELLS_BAKE = 'front-cells'
let atlas = null
const loadedFor = new WeakSet()

/**
 * Bakes the front stones (once per page) and loads them on this k.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Front stones instance
 */
export function create(k) {
  atlas ??= bakeAtlas()
  loadedFor.has(k) || k.loadSprite(SPRITE, pictureOf(atlas))
  loadedFor.add(k)
  return { k, cells: atlas.cells, standing: standingCells(atlas.cells), behind: atlas.cells.flatMap((cell, i) => (isBehind(cell) ? [i] : [])), pos: k.vec2(0, 0), plants: true, springs: atlas.cells.map(BentPlant.createSpring), moving: new Set(), mesh: BentPlant.createMesh(k, SPRITE) }
}

/**
 * Gives the atlas's picture back once all that is read off it has been (it is on the GPU, and in the store): asked for again, it is
 * taken from there, or painted anew.
 */
export function releasePicture() {
  if (!atlas?.canvas) return
  BakeCache.freeCanvas(atlas.canvas)
  atlas.canvas = null
}

/**
 * Sways the plants the brushers (the hero, the animals) go through and
 * those still swinging after them.
 * @param {Object} inst - Front stones instance
 * @param {Array<Object>} brushers - Bodies about (BentPlant.pushOn's)
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, brushers, dt) {
  for (let i = 0; i < brushers.length; i++) brush(inst, brushers[i])
  for (const i of inst.moving) {
    const cell = inst.cells[i]
    BentPlant.onUpdate(inst.springs[i], cell.sway, BentPlant.pushOn(cell.plant.box, brushers, cell.dir.y !== 0), dt) || inst.moving.delete(i)
  }
}

/**
 * Draws one part (FRONT_PART: the stones as they lie under the terrain or
 * as they are seen through it, the low plants in front of the hero unless
 * inst.plants is off — the layers panel hides them —, the plants of the
 * rock, those of the lake's bed and shores) where the window overlaps it.
 * @param {Object} inst - Front stones instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {string} part - One of FRONT_PART
 */
export function onDraw(inst, view, part) {
  if (part === FRONT_PART.PLANTS && !inst.plants) return
  const list = inst.standing[part]
  for (let n = 0; n < list.length; n++) drawCell(inst, list[n], view)
}

/**
 * Whether anything of a part (as onDraw draws it) reaches into a rect.
 * @param {Object} inst - Front stones instance
 * @param {{left: number, top: number, right: number, bottom: number}} rect - World rect
 * @param {string} part - One of FRONT_PART
 * @returns {boolean}
 */
export function reaches(inst, rect, part) {
  return anyIn(inst, inst.standing[part], rect)
}

/**
 * Whether any of the sedge before the big stones (onDrawBeforeStones) reaches
 * into a rect.
 * @param {Object} inst - Front stones instance
 * @param {{left: number, top: number, right: number, bottom: number}} rect - World rect
 * @returns {boolean}
 */
export function sedgeReaches(inst, rect) {
  return anyIn(inst, atlas.beforeStones, rect)
}

/**
 * Draws the plants on the ceilings and the walls, which the hero is in front
 * of, where the window overlaps them.
 * @param {Object} inst - Front stones instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {boolean} [rock=true] - The plants of the rock too, not the low ones alone (those go by inst.plants)
 */
export function onDrawBehind(inst, view, rock = true) {
  for (let n = 0; n < inst.behind.length; n++) {
    const i = inst.behind[n]
    ;(inst.cells[i].part === FRONT_PART.PLANTS ? inst.plants : rock) && drawCell(inst, i, view)
  }
}

/**
 * Draws the shores' sedge that stands before a big stone: over the hero
 * behind that stone it is before him too.
 * @param {Object} inst - Front stones instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDrawBeforeStones(inst, view) {
  atlas.beforeStones.forEach(i => drawCell(inst, i, view))
}

/**
 * Where a fly may sit on the plants (see PERCH_COLS), those in front of
 * the hero marked `front` (made once per page with the atlas).
 * @returns {Array<{x: number, y: number, front: boolean, cell: number, share: number}>}
 */
export function plantPerches() {
  atlas ??= bakeAtlas()
  return atlas.perches.filter(perch => !isStone(atlas.cells[perch.cell]))
}

/**
 * The plants' tops a grasshopper may sit on (see SEAT_TALL).
 * @returns {Array<Object>} Those of plantPerches
 */
export function plantTops() {
  return plantPerches().filter(perch => perch.share === MIDDLE && atlas.cells[perch.cell].plant.h >= SEAT_TALL && atlas.cells[perch.cell].sway)
}

/**
 * The big stones' tops.
 * @returns {Array<{x: number, y: number}>}
 */
export function stoneTops() {
  atlas ??= bakeAtlas()
  return atlas.perches.filter(perch => perch.share === MIDDLE && isStone(atlas.cells[perch.cell]))
}

/**
 * Where a plant's top (plantTops) is now, as it sways.
 * @param {Object} inst - Front stones instance
 * @param {{x: number, y: number, cell: number}} top - The top
 * @param {{x: number, y: number}} out - Written: world point
 */
export function topAt(inst, top, out) {
  const { root, y } = inst.cells[top.cell]
  const tall = root.y - y
  out.x = top.x + inst.springs[top.cell].bend * tall * BentPlant.shareAt(Math.max(0, root.y - top.y) / tall)
  out.y = top.y
}

/**
 * Something light came down on a plant's top, or sprang off it.
 * @param {Object} inst - Front stones instance
 * @param {{cell: number}} top - The top
 * @param {number} vx - How fast it went, across (px/s)
 */
export function nudge(inst, top, vx) {
  BentPlant.kick(inst.springs[top.cell], vx * NUDGE)
  inst.moving.add(top.cell)
}

/**
 * The front stones (with their joints) as layers, each its cell of the
 * atlas at its world top-left: solid things on the platforms for what
 * climbs (cave-haggy-solid.js). Made when called.
 * @returns {Array<{canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, x: number, y: number}>}
 */
export function stoneLayers() {
  atlas ??= bakeAtlas()
  return atlas.cells.filter(cell => cell.part === FRONT_PART.STONES).map(cellLayer)
}
//
// One cell, where the window overlaps it (a swaying plant bent).
//
function drawCell(inst, i, view) {
  const cell = inst.cells[i]
  const { ink } = cell
  if (!ink || !isIn(cell, view)) return
  if (inst.springs[i].bend && BentPlant.draw(inst.mesh, cell, inst.springs[i].bend)) return
  inst.k.drawSprite({ sprite: SPRITE, quad: cell.quad, width: ink.w, height: ink.h, pos: inst.pos.set(ink.x, ink.y) })
}
function isIn(cell, view) {
  return cell.x < view.right && cell.x + cell.w > view.left && cell.y < view.bottom && cell.y + cell.h > view.top
}
function anyIn({ cells }, list, rect) {
  for (let n = 0; n < list.length; n++) {
    if (isIn(cells[list[n]], rect)) return true
  }
  return false
}
//
// The cells of every part but those behind the hero, by their numbers.
//
function standingCells(cells) {
  return Object.fromEntries(Object.values(FRONT_PART).map(part => [part, cells.flatMap((cell, i) => (cell.part === part && !isBehind(cell) ? [i] : []))]))
}
//
// Every swaying plant a brusher is in set swinging.
//
function brush(inst, body) {
  for (let b = Math.floor(body.x1 / BUCKET_W); b <= Math.floor(body.x2 / BUCKET_W); b++) {
    const sways = atlas.sways.get(b)
    if (!sways) continue
    for (let n = 0; n < sways.length; n++) inBrush(sways[n].box, body) && inst.moving.add(sways[n].i)
  }
}
function inBrush(box, body) {
  return box.x1 < body.x2 && box.x2 > body.x1 && box.y1 < body.y2 && box.y2 > body.y1
}
//
// One cell of the atlas on a canvas of its own, at its world place.
//
function cellLayer(cell) {
  const canvas = document.createElement('canvas')
  canvas.width = cell.w
  canvas.height = cell.h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const { ink } = cell
  ink && ctx.drawImage(pictureOf(atlas), ink.ax, ink.ay, ink.w, ink.h, ink.x - cell.x, ink.y - cell.y, ink.w, ink.h)
  return { canvas, ctx, x: cell.x, y: cell.y }
}
//
// The atlas: kept between visits (ATLAS_BAKE its picture, CELLS_BAKE its
// cells — each one's part, world rect and ink with its place on the picture — and the
// perches; bake-cache.js), each cell given its stone or plant again in
// the order they were laid out (the front stones, bare and covered, then the
// plants in front of the hero, in the rock, of the lake) — else painted.
//
function bakeAtlas() {
  return keptAtlas() ?? paintAtlas()
}
//
// The atlas's picture, there or got again (see releasePicture).
//
function pictureOf(baked) {
  baked.canvas ??= BakeCache.image(Layout.BAKE_SCOPE, ATLAS_BAKE) ?? paintAtlas().canvas
  return baked.canvas
}
function keptAtlas() {
  const kept = BakeCache.json(Layout.BAKE_SCOPE, CELLS_BAKE)
  const canvas = kept && BakeCache.image(Layout.BAKE_SCOPE, ATLAS_BAKE)
  if (!canvas) return null
  const stones = Platform.frontStones()
  const lists = { [FRONT_PART.STONES]: stones, [FRONT_PART.STONES_OVER]: stones, [FRONT_PART.PLANTS]: Plants.frontPlants(), [FRONT_PART.ROCK_PLANTS]: Plants.inRock(), [FRONT_PART.BED_PLANTS]: bedPlants() }
  const taken = Object.fromEntries(Object.values(FRONT_PART).map(part => [part, 0]))
  const cells = kept.cells.map(cell => ({ ...cell, [isStone(cell) ? 'stone' : 'plant']: lists[cell.part][taken[cell.part]++] }))
  cells.forEach(cell => quadOf(cell, canvas))
  return { canvas, cells, perches: kept.perches, sways: swayBuckets(cells), beforeStones: beforeStones(cells) }
}
//
// Every front stone and plant in its own cell of one canvas (world px),
// shaded toward the room's dark — then the plants of the rock and of the
// lake, their colours as they are — and grained; each cell's world rect and
// quad. Kept for the next visit (see keptAtlas).
//
function paintAtlas() {
  const cells = [FRONT_PART.STONES, FRONT_PART.STONES_OVER].flatMap(part => Platform.frontStones().map(laid => {
    const stone = Earth.seatStone(laid, x => Platform.surfaceAt(laid.p, x))
    const w = Math.ceil(Atlas.widthAt(stone.name, stone.h) * CELL_W_SHARE)
    const up = Math.ceil(stone.h * CELL_UP)
    return { stone, part, w, h: up + CELL_DOWN, x: Math.round(stone.x - w / 2), y: Math.round(stone.foot - up) }
  }))
  const plantCells = Plants.frontPlants().map(plant => plantCell(plant, FRONT_PART.PLANTS))
  const rockCells = Plants.inRock().map(plant => plantCell(plant, FRONT_PART.ROCK_PLANTS))
  const bedCells = bedPlants().map(plant => plantCell(plant, FRONT_PART.BED_PLANTS))
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS_W
  canvas.height = shelveAll([...cells, ...plantCells, ...rockCells, ...bedCells])
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  cells.forEach(cell => paintCell(ctx, cell))
  plantCells.forEach(cell => paintPlantCell(ctx, cell))
  const rocks = rockBuckets()
  plantCells.forEach(cell => cutUnder(ctx, cell, rocks))
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = COLOR.shadeAmount
  ctx.fillStyle = COLOR.shade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
  cells.forEach(cell => cell.part === FRONT_PART.STONES_OVER && coverStone(ctx, cell))
  rockCells.forEach(cell => paintPlantCell(ctx, cell))
  bedCells.forEach(cell => paintPlantCell(ctx, cell))
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  cells.push(...plantCells, ...rockCells, ...bedCells)
  const perches = cells.flatMap((cell, i) => (isPerched(cell) ? perchesOf(data, canvas.width, cell, i) : []))
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  cells.forEach(cell => (cell.ink = inkOf(data, canvas.width, cell)))
  const packed = pack(canvas, cells)
  cells.forEach(cell => quadOf(cell, packed))
  BakeCache.keepImage(Layout.BAKE_SCOPE, ATLAS_BAKE, packed)
  BakeCache.keepJson(Layout.BAKE_SCOPE, CELLS_BAKE, { cells: cells.map(({ part, w, h, x, y, ink }) => ({ part, w, h, x, y, ink })), perches })
  return { canvas: packed, cells, perches, sways: swayBuckets(cells), beforeStones: beforeStones(cells) }
}
//
// What may be sat on: the stones, the plants standing up in front of the hero
// and in the rock.
//
function isPerched({ part, plant }) {
  if (part === FRONT_PART.STONES) return true
  return (part === FRONT_PART.PLANTS || part === FRONT_PART.ROCK_PLANTS) && !plant.turned && !plant.hang
}
//
// Whether a plant grows from a ceiling or a wall (the lake's own are apart).
//
function isBehind({ part, plant }) {
  return (part === FRONT_PART.PLANTS || part === FRONT_PART.ROCK_PLANTS) && !plant.up
}
function isStone(cell) {
  return cell.part === FRONT_PART.STONES || cell.part === FRONT_PART.STONES_OVER
}
function quadOf(cell, canvas) {
  const { ink } = cell
  ink && (cell.quad = { x: ink.ax / canvas.width, y: ink.ay / canvas.height, w: ink.w / canvas.width, h: ink.h / canvas.height })
}
//
// The part of a cell that holds anything, in the world (null: it is empty); `data`: the atlas as painted.
//
function inkOf(data, wide, { x, y, w, h, ax, ay }) {
  let left = w
  let right = -1
  let top = h
  let bottom = -1
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      if (!data[((ay + row) * wide + ax + col) * RGBA + ALPHA]) continue
      left = Math.min(left, col)
      right = Math.max(right, col)
      top = Math.min(top, row)
      bottom = row
    }
  }
  return right < 0 ? null : { x: x + left, y: y + top, w: right - left + 1, h: bottom - top + 1, ax: 0, ay: 0 }
}
//
// The atlas anew, of the cells' ink alone; the old one is given back.
//
function pack(canvas, cells) {
  const inked = cells.filter(cell => cell.ink)
  const from = inked.map(({ x, y, ax, ay, ink }) => ({ x: ax + ink.x - x, y: ay + ink.y - y }))
  const packed = document.createElement('canvas')
  packed.width = ATLAS_W
  packed.height = shelveAll(inked.map(cell => cell.ink))
  const ctx = packed.getContext('2d', { willReadFrequently: true })
  inked.forEach(({ ink }, i) => ctx.drawImage(canvas, from[i].x, from[i].y, ink.w, ink.h, ink.ax, ink.ay, ink.w, ink.h))
  BakeCache.freeCanvas(canvas)
  return packed
}
//
// What grows on the lake's bed, then on its shores (in the order they are
// drawn).
//
function bedPlants() {
  return [...LakeBed.plants(), ...Sedge.tufts()]
}
//
// The plants that sway (see STILL_KINDS) by the columns of the world they
// cross (BUCKET_W px wide each), each cell given its root, the way it grows
// and its own sway.
//
function swayBuckets(cells) {
  const buckets = new Map()
  const rng = createSeededRandom(SWAY_SEED)
  cells.forEach((cell, i) => {
    const plant = cell.plant
    if (!plant || STILL_KINDS.some(prefix => plant.name?.startsWith(prefix))) return
    placeRoot(cell, plant)
    const { box } = plant
    const tall = cell.dir.y !== 0 ? box.y2 - box.y1 : box.x2 - box.x1
    cell.sway = BentPlant.varied(rng, plant.y > Layout.LAKE_SURFACE_Y && cell.part === FRONT_PART.BED_PLANTS ? BentPlant.SWAY_IN.WATER : BentPlant.SWAY_IN.AIR, tall)
    for (let b = Math.floor(plant.box.x1 / BUCKET_W); b <= Math.floor(plant.box.x2 / BUCKET_W); b++) {
      buckets.has(b) || buckets.set(b, [])
      buckets.get(b).push({ i, box: plant.box })
    }
  })
  return buckets
}
//
// The lake's own plants rooted within a big stone's width (their cells'
// numbers).
//
function beforeStones(cells) {
  const stones = cells.filter(cell => cell.part === FRONT_PART.STONES)
  return cells.flatMap(({ part, plant }, i) => (part === FRONT_PART.BED_PLANTS && stones.some(stone => plant.x > stone.x && plant.x < stone.x + stone.w && plant.y > stone.y && plant.y < stone.y + stone.h) ? [i] : []))
}
//
// Where a plant is held and the way it grows from there: up off a top, down
// off an underside, out of a wall (one painted growing sideways, turned about
// its middle, is held by the side of it the soil is at).
//
function placeRoot(cell, plant) {
  const pivotY = plant.hang ? plant.y + plant.h * plant.pivot : plant.y - plant.h * (1 - (plant.pivot ?? 1))
  cell.root = { x: plant.x, y: pivotY }
  cell.dir = UP
  if (plant.hang || plant.turned) cell.dir = DOWN
  else if (plant.sideways) {
    cell.dir = plant.flip ? LEFT : RIGHT
    cell.root.x = plant.flip ? plant.box.x2 : plant.box.x1
  } else if (!plant.up && plant.angle) cell.dir = plant.angle > 0 ? RIGHT : LEFT
}
//
// The plants painted into the rock by the columns of the world they
// cross (BUCKET_W px wide each): to find those over a front plant fast.
//
function rockBuckets() {
  const buckets = new Map()
  for (const plant of Plants.inRock()) {
    for (let b = Math.floor(plant.box.x1 / BUCKET_W); b <= Math.floor(plant.box.x2 / BUCKET_W); b++) {
      buckets.has(b) || buckets.set(b, [])
      buckets.get(b).push(plant)
    }
  }
  return buckets
}
//
// A front plant's cell with every plant painted into the rock that lies
// over it cut out of it.
//
function cutUnder(ctx, cell, rocks) {
  const seen = new Set()
  ctx.save()
  ctx.beginPath()
  ctx.rect(cell.ax, cell.ay, cell.w, cell.h)
  ctx.clip()
  ctx.translate(cell.ax - cell.x, cell.ay - cell.y)
  ctx.globalCompositeOperation = 'destination-out'
  for (let b = Math.floor(cell.x / BUCKET_W); b <= Math.floor((cell.x + cell.w) / BUCKET_W); b++) {
    for (const rock of rocks.get(b) ?? []) {
      if (seen.has(rock) || !overlaps(rock.box, cell)) continue
      seen.add(rock)
      Plants.paintPlant(ctx, rock)
    }
  }
  ctx.restore()
}
function overlaps(box, cell) {
  return box.x2 > cell.x && box.x1 < cell.x + cell.w && box.y2 > cell.y && box.y1 < cell.y + cell.h
}
//
// A cell's perches (see PERCH_COLS) read off the atlas; `at`: its number.
//
function perchesOf(data, w, cell, at) {
  const out = []
  for (const share of PERCH_COLS) {
    const ax = cell.ax + Math.round(cell.w * share)
    for (let ay = cell.ay; ay < cell.ay + cell.h; ay++) {
      if (data[(ay * w + ax) * RGBA + ALPHA] < BASE_ALPHA) continue
      out.push({ x: cell.x + ax - cell.ax, y: cell.y + ay - cell.ay, front: cell.part === FRONT_PART.PLANTS && !isBehind(cell), cell: at, share })
      break
    }
  }
  return out
}
//
// A plant's cell (its box and PLANT_PAD px round it) on the shelves.
//
function plantCell(plant, part) {
  const x = Math.floor(plant.box.x1) - PLANT_PAD
  const y = Math.floor(plant.box.y1) - PLANT_PAD
  return { plant, part, w: Math.ceil(plant.box.x2) + PLANT_PAD - x, h: Math.ceil(plant.box.y2) + PLANT_PAD - y, x, y }
}
//
// Every cell's place on the atlas's shelves, the tallest first (a shelf
// then holds cells of near its own height: the atlas stays under the
// 2048 px a phone's GPU takes); the atlas's height.
//
function shelveAll(cells) {
  const shelves = { ax: CELL_GAP, ay: CELL_GAP, shelf: 0 }
  const tallFirst = [...cells].sort((a, b) => b.h - a.h)
  tallFirst.forEach(cell => shelve(shelves, cell))
  return shelves.ay + shelves.shelf + CELL_GAP
}
//
// A cell at the next free place on the shelves (a new shelf once the row
// is full).
//
function shelve(shelves, cell) {
  if (shelves.ax + cell.w + CELL_GAP > ATLAS_W) {
    shelves.ax = CELL_GAP
    shelves.ay += shelves.shelf + CELL_GAP
    shelves.shelf = 0
  }
  cell.ax = shelves.ax
  cell.ay = shelves.ay
  shelves.ax += cell.w + CELL_GAP
  shelves.shelf = Math.max(shelves.shelf, cell.h)
}
//
// A plant drawn at its world place shifted into its cell (clipped to it), the
// lake's by what they are painted with (`paint`); the front ones are darkened
// with the stones after, nearer the eye and out of the light.
//
function paintPlantCell(ctx, cell) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(cell.ax, cell.ay, cell.w, cell.h)
  ctx.clip()
  ctx.translate(cell.ax - cell.x, cell.ay - cell.y)
  cell.plant.paint ? cell.plant.paint(ctx) : Plants.paintPlant(ctx, cell.plant)
  ctx.restore()
}
//
// One stone on its joints, drawn at its world place shifted into its cell
// (clipped to it).
//
function paintCell(ctx, cell) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(cell.ax, cell.ay, cell.w, cell.h)
  ctx.clip()
  ctx.translate(cell.ax - cell.x, cell.ay - cell.y)
  const stone = cell.stone
  Earth.restStone(ctx, stone, x => Platform.surfaceAt(stone.p, x))
  ctx.restore()
}
//
// What of the terrain lies over a stone (it is drawn over the bare ones),
// laid on the stone itself, within its own shape.
//
function coverStone(ctx, { x, y, w, h, ax, ay }) {
  const cover = document.createElement('canvas')
  cover.width = w
  cover.height = h
  const own = cover.getContext('2d')
  own.translate(-x, -y)
  Scene.paintTerrain(own, { x1: x, y1: y, x2: x + w, y2: y + h }, false, false)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.drawImage(cover, ax, ay)
  ctx.globalCompositeOperation = 'source-over'
  cover.width = 0
}
