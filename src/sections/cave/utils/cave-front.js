import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Earth from './cave-earth.js'
import * as Platform from './cave-platform.js'
import * as Plants from './cave-plants.js'
//
// Stones in front of the hero: the big stone of every cluster on the
// platforms' tops (cave-platform.js; the small ones round it are part of
// the platform, walked over). Each lies on the surface on its joints of
// soil, drawn over the hero — he walks behind it, his feet hidden for a
// few steps — a little darker than the soil behind, nearer the eye, out of
// the light. With them, as darkened, the low plants that grow in front
// of him (cave-plants.js: the greenery — on the tops, and moss and vines
// hanging under the ceilings), cut away wherever a plant painted into the rock lies over
// one (Plants.inRock: the low greenery grows behind the tall plants and
// their flowers); and, as they are painted in the terrain (not darkened),
// those plants painted into the rock (Plants.inRock: drawn again over the
// hero and what walks behind them). All are baked once per page
// into one atlas (each in its own cell, clipped to it; a plant's cell is
// its box and PLANT_PAD px round it), loaded once per live k; each part
// is drawn apart (FRONT_PART), so a level lays each where it belongs.
//
export const FRONT_PART = { STONES: 'stones', PLANTS: 'plants', ROCK_PLANTS: 'rockPlants' }
const SPRITE = 'cave0-front-v11'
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
// pixel down from BASE_ALPHA alpha.
//
const PERCH_COLS = [0.3, 0.5, 0.7]
const BASE_ALPHA = 160
const RGBA = 4
const ALPHA = 3
let atlas = null
const loadedFor = new WeakSet()

/**
 * Bakes the front stones (once per page) and loads them on this k.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Front stones instance
 */
export function create(k) {
  atlas ??= bakeAtlas()
  loadedFor.has(k) || k.loadSprite(SPRITE, atlas.canvas)
  loadedFor.add(k)
  return { k, cells: atlas.cells, pos: k.vec2(0, 0), plants: true }
}

/**
 * Draws one part (FRONT_PART: the stones, the low plants in front of the
 * hero unless inst.plants is off — the layers panel hides them —, or the
 * plants painted into the rock) where the window overlaps it.
 * @param {Object} inst - Front stones instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {string} part - One of FRONT_PART
 */
export function onDraw(inst, view, part) {
  if (part === FRONT_PART.PLANTS && !inst.plants) return
  for (let i = 0; i < inst.cells.length; i++) inst.cells[i].part === part && drawCell(inst, inst.cells[i], view)
}

/**
 * Where a fly may sit on the plants (see PERCH_COLS), those in front of
 * the hero marked `front` (made once per page with the atlas).
 * @returns {Array<{x: number, y: number, front: boolean}>}
 */
export function plantPerches() {
  atlas ??= bakeAtlas()
  return atlas.perches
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
// One cell, where the window overlaps it.
//
function drawCell(inst, cell, view) {
  if (cell.x >= view.right || cell.x + cell.w <= view.left || cell.y >= view.bottom || cell.y + cell.h <= view.top) return
  inst.k.drawSprite({ sprite: SPRITE, quad: cell.quad, width: cell.w, height: cell.h, pos: inst.pos.set(cell.x, cell.y) })
}
//
// One cell of the atlas on a canvas of its own, at its world place.
//
function cellLayer(cell) {
  const canvas = document.createElement('canvas')
  canvas.width = cell.w
  canvas.height = cell.h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(atlas.canvas, cell.ax, cell.ay, cell.w, cell.h, 0, 0, cell.w, cell.h)
  return { canvas, ctx, x: cell.x, y: cell.y }
}
//
// Every front stone and plant in its own cell of one canvas (world px),
// shaded toward the room's dark — then the plants painted into the rock,
// as the terrain has them — and grained; each cell's world rect and
// quad.
//
function bakeAtlas() {
  const cells = Platform.frontStones().map(stone => {
    const w = Math.ceil(Atlas.widthAt(stone.name, stone.h) * CELL_W_SHARE)
    const up = Math.ceil(stone.h * CELL_UP)
    return { stone, part: FRONT_PART.STONES, w, h: up + CELL_DOWN, x: Math.round(stone.x - w / 2), y: Math.round(stone.foot - up) }
  })
  const plantCells = Plants.frontPlants().map(plant => plantCell(plant, FRONT_PART.PLANTS))
  const rockCells = Plants.inRock().map(plant => plantCell(plant, FRONT_PART.ROCK_PLANTS))
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS_W
  canvas.height = shelveAll([...cells, ...plantCells, ...rockCells])
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  cells.forEach((cell, i) => paintCell(ctx, cell, i))
  plantCells.forEach(cell => paintPlantCell(ctx, cell))
  const rocks = rockBuckets()
  plantCells.forEach(cell => cutUnder(ctx, cell, rocks))
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = COLOR.shadeAmount
  ctx.fillStyle = COLOR.shade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
  rockCells.forEach(cell => paintPlantCell(ctx, cell))
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const perches = [...plantCells, ...rockCells].filter(cell => !cell.plant.turned && !cell.plant.hang).flatMap(cell => perchesOf(data, canvas.width, cell))
  cells.push(...plantCells, ...rockCells)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  cells.forEach(cell => (cell.quad = { x: cell.ax / canvas.width, y: cell.ay / canvas.height, w: cell.w / canvas.width, h: cell.h / canvas.height }))
  return { canvas, cells, perches }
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
// A plant's perches (see PERCH_COLS) read off the atlas.
//
function perchesOf(data, w, cell) {
  const out = []
  for (const share of PERCH_COLS) {
    const ax = cell.ax + Math.round(cell.w * share)
    for (let ay = cell.ay; ay < cell.ay + cell.h; ay++) {
      if (data[(ay * w + ax) * RGBA + ALPHA] < BASE_ALPHA) continue
      out.push({ x: cell.x + ax - cell.ax, y: cell.y + ay - cell.ay, front: cell.part === FRONT_PART.PLANTS })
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
// A plant drawn at its world place shifted into its cell (clipped to it);
// darkened with the stones after, nearer the eye and out of the light.
//
function paintPlantCell(ctx, cell) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(cell.ax, cell.ay, cell.w, cell.h)
  ctx.clip()
  ctx.translate(cell.ax - cell.x, cell.ay - cell.y)
  Plants.paintPlant(ctx, cell.plant)
  ctx.restore()
}
//
// One stone on its joints, drawn at its world place shifted into its cell
// (clipped to it).
//
function paintCell(ctx, cell, i) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(cell.ax, cell.ay, cell.w, cell.h)
  ctx.clip()
  ctx.translate(cell.ax - cell.x, cell.ay - cell.y)
  const stone = cell.stone
  Earth.restStone(ctx, stone, x => Platform.surfaceAt(stone.p, x))
  ctx.restore()
}
