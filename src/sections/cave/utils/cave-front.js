import { CFG } from '../../../cfg.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Earth from './cave-earth.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as Plants from './cave-plants.js'
import * as Scene from './cave-scene.js'
//
// The big stone of every cluster on the platforms' tops (cave-platform.js;
// the small ones round it are part of the platform, walked over). Each lies
// on the surface on its joints of soil, under every animal and over the
// hero — he walks behind it, his feet hidden for a few steps (the level
// draws the part: cave-level.js Z_STONES, Z_STONES_OVER_HERO) —, let into
// the ground along its slope so that nothing of him shows under it
// (Earth.seatStone), and with what the terrain lays over it — moss, soil —
// on it too (coverStone: bare, it grew longer wherever the hero's legs were
// behind it, over the moss at its foot), a little
// darker than the soil, out of the light. With them, shaded as they are,
// the low plants that grow in front of him (cave-plants.js: the greenery — on the tops, and moss and vines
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
const SPRITE = 'cave0-front-v12'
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
//
// The low plants standing in front of the hero sway when he or an animal
// brushes through them (not the kit's moss cushions, STILL_KINDS, nor
// what hangs or grows turned off an underside): a body (a brusher: its
// box and its pace) in a plant's box leans its top its way — a shear
// about its foot, the foot itself still — by up to SWAY.push (px aside a
// px up) at the hero's run speed, a flick of SWAY.kick (px a px a second)
// at the first touch, and it springs back after it (SWAY.stiff,
// SWAY.damp: a few ebbing wobbles), at rest again under SWAY.rest;
// SWAY_DT_MOST s of it at most a frame. No two plants sway alike: each its
// own share of every one of them (SWAY_VARY: its least and most, seeded
// by the plant, SWAY_SEED).
//
const STILL_KINDS = ['kitMoss']
const SWAY = { push: 0.14, kick: 0.9, stiff: 120, damp: 5, rest: 0.002 }
const SWAY_VARY = { push: [0.5, 1.3], kick: [0.3, 1.6], stiff: [0.55, 1.6], damp: [0.6, 1.7] }
const SWAY_DT_MOST = 1 / 30
const SWAY_SEED = 9700
const BENT_INDICES = [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]
const BENT_ROWS = 3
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
  loadedFor.has(k) || k.loadSprite(SPRITE, atlas.canvas)
  loadedFor.add(k)
  const n = atlas.cells.length
  const pts = Array.from({ length: BENT_ROWS * 2 }, () => k.vec2(0, 0))
  const uv = Array.from({ length: BENT_ROWS * 2 }, () => k.vec2(0, 0))
  return { k, cells: atlas.cells, pos: k.vec2(0, 0), plants: true, bend: new Float32Array(n), speed: new Float32Array(n), swaying: new Uint8Array(n), moving: [], frame: null, pts, uv }
}

/**
 * Sways the plants the brushers (the hero, the animals) go through and
 * those still swinging after them (see SWAY).
 * @param {Object} inst - Front stones instance
 * @param {Array<{x1: number, x2: number, y1: number, y2: number, vx: number}>} brushers - Bodies about (world box, signed pace px/s)
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, brushers, dt) {
  for (let i = 0; i < brushers.length; i++) brushers[i].vx && brush(inst, brushers[i])
  const step = Math.min(dt, SWAY_DT_MOST)
  for (let n = inst.moving.length - 1; n >= 0; n--) swing(inst, n, brushers, step)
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
  for (let i = 0; i < inst.cells.length; i++) inst.cells[i].part === part && drawCell(inst, i, view)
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
// One cell, where the window overlaps it (a swaying plant bent).
//
function drawCell(inst, i, view) {
  const cell = inst.cells[i]
  if (cell.x >= view.right || cell.x + cell.w <= view.left || cell.y >= view.bottom || cell.y + cell.h <= view.top) return
  inst.frame ??= inst.k.getSprite(SPRITE)?.data?.frames?.[0] ?? null
  if (inst.bend[i] && inst.frame) drawBent(inst, cell, inst.bend[i])
  else inst.k.drawSprite({ sprite: SPRITE, quad: cell.quad, width: cell.w, height: cell.h, pos: inst.pos.set(cell.x, cell.y) })
}
//
// A swaying plant's cell as a mesh of BENT_ROWS rows (its top, its foot,
// its bottom): the top shifted `bend` px aside a px over the foot, the
// foot and what is under it where they were.
//
function drawBent(inst, cell, bend) {
  const q = inst.frame.q
  const rows = [cell.y, cell.foot, cell.y + cell.h]
  for (let r = 0; r < BENT_ROWS; r++) {
    const shift = Math.max(0, cell.foot - rows[r]) * bend
    const v = q.y + q.h * (cell.quad.y + cell.quad.h * (rows[r] - cell.y) / cell.h)
    inst.pts[r * 2].x = cell.x + shift
    inst.pts[r * 2].y = rows[r]
    inst.pts[r * 2 + 1].x = cell.x + cell.w + shift
    inst.pts[r * 2 + 1].y = rows[r]
    inst.uv[r * 2].x = q.x + q.w * cell.quad.x
    inst.uv[r * 2].y = v
    inst.uv[r * 2 + 1].x = q.x + q.w * (cell.quad.x + cell.quad.w)
    inst.uv[r * 2 + 1].y = v
  }
  inst.k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: BENT_INDICES, tex: inst.frame.tex })
}
//
// Every swaying plant a brusher is in set swinging (see SWAY), flicked its
// way at the first touch.
//
function brush(inst, body) {
  for (let b = Math.floor(body.x1 / BUCKET_W); b <= Math.floor(body.x2 / BUCKET_W); b++) {
    for (const i of atlas.sways.get(b) ?? []) {
      if (inst.swaying[i] || !inBrush(inst.cells[i], body)) continue
      inst.swaying[i] = 1
      inst.speed[i] += paceShare(body) * inst.cells[i].sway.kick
      inst.moving.push(i)
    }
  }
}
function inBrush(cell, body) {
  const box = cell.plant.box
  return box.x1 < body.x2 && box.x2 > body.x1 && box.y1 < body.y2 && box.y2 > body.y1
}
//
// How far a brusher leans a plant (see SWAY.push): with its pace, its
// share of the hero's run (signed, no more than whole).
//
function leanOf(cell, body) {
  return paceShare(body) * cell.sway.push
}
function paceShare(body) {
  return Math.max(-1, Math.min(1, body.vx / CFG.game.moveSpeed))
}
//
// One swaying plant a step on: leaning with the strongest brusher in it,
// springing back after them by its own spring; off the list once at rest.
//
function swing(inst, n, brushers, dt) {
  const i = inst.moving[n]
  const cell = inst.cells[i]
  let lean = 0
  for (let b = 0; b < brushers.length; b++) {
    const by = inBrush(cell, brushers[b]) ? leanOf(cell, brushers[b]) : 0
    Math.abs(by) > Math.abs(lean) && (lean = by)
  }
  inst.speed[i] += (cell.sway.stiff * (lean - inst.bend[i]) - cell.sway.damp * inst.speed[i]) * dt
  inst.bend[i] += inst.speed[i] * dt
  if (lean || Math.abs(inst.bend[i]) > SWAY.rest || Math.abs(inst.speed[i]) > SWAY.rest) return
  inst.bend[i] = 0
  inst.speed[i] = 0
  inst.swaying[i] = 0
  inst.moving[n] = inst.moving[inst.moving.length - 1]
  inst.moving.pop()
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
// The atlas: kept between visits (ATLAS_BAKE its picture, CELLS_BAKE its
// cells — each one's part, world rect and place on the picture — and the
// perches; bake-cache.js), each cell given its stone or plant again in
// the order they were laid out (the front stones, then the plants in
// front of the hero, then those in the rock) — else painted.
//
function bakeAtlas() {
  return keptAtlas() ?? paintAtlas()
}
function keptAtlas() {
  const kept = BakeCache.json(Layout.BAKE_SCOPE, CELLS_BAKE)
  const canvas = kept && BakeCache.image(Layout.BAKE_SCOPE, ATLAS_BAKE)
  if (!canvas) return null
  const lists = { [FRONT_PART.STONES]: Platform.frontStones(), [FRONT_PART.PLANTS]: Plants.frontPlants(), [FRONT_PART.ROCK_PLANTS]: Plants.inRock() }
  const taken = { [FRONT_PART.STONES]: 0, [FRONT_PART.PLANTS]: 0, [FRONT_PART.ROCK_PLANTS]: 0 }
  const cells = kept.cells.map(cell => ({ ...cell, [cell.part === FRONT_PART.STONES ? 'stone' : 'plant']: lists[cell.part][taken[cell.part]++] }))
  cells.forEach(cell => quadOf(cell, canvas))
  return { canvas, cells, perches: kept.perches, sways: swayBuckets(cells) }
}
//
// Every front stone and plant in its own cell of one canvas (world px),
// shaded toward the room's dark — then the plants painted into the rock,
// as the terrain has them — and grained; each cell's world rect and
// quad. Kept for the next visit (see keptAtlas).
//
function paintAtlas() {
  const cells = Platform.frontStones().map(laid => {
    const stone = Earth.seatStone(laid, x => Platform.surfaceAt(laid.p, x))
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
  cells.forEach(cell => coverStone(ctx, cell))
  rockCells.forEach(cell => paintPlantCell(ctx, cell))
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const perches = [...plantCells, ...rockCells].filter(cell => !cell.plant.turned && !cell.plant.hang).flatMap(cell => perchesOf(data, canvas.width, cell))
  cells.push(...plantCells, ...rockCells)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  cells.forEach(cell => quadOf(cell, canvas))
  BakeCache.keepImage(Layout.BAKE_SCOPE, ATLAS_BAKE, canvas)
  BakeCache.keepJson(Layout.BAKE_SCOPE, CELLS_BAKE, { cells: cells.map(({ part, w, h, x, y, ax, ay }) => ({ part, w, h, x, y, ax, ay })), perches })
  return { canvas, cells, perches, sways: swayBuckets(cells) }
}
function quadOf(cell, canvas) {
  cell.quad = { x: cell.ax / canvas.width, y: cell.ay / canvas.height, w: cell.w / canvas.width, h: cell.h / canvas.height }
}
//
// The plants that sway (see STILL_KINDS) by the columns of the world they
// cross (BUCKET_W px wide each), each cell given its foot's world Y and
// its own sway (see SWAY_VARY).
//
function swayBuckets(cells) {
  const buckets = new Map()
  const rng = createSeededRandom(SWAY_SEED)
  cells.forEach((cell, i) => {
    const plant = cell.plant
    if (cell.part !== FRONT_PART.PLANTS || !plant.up || STILL_KINDS.some(prefix => plant.name.startsWith(prefix))) return
    cell.foot = Math.min(cell.y + cell.h, plant.y - plant.h * (1 - plant.pivot))
    cell.sway = Object.fromEntries(Object.entries(SWAY_VARY).map(([key, [least, most]]) => [key, SWAY[key] * (least + rng() * (most - least))]))
    for (let b = Math.floor(plant.box.x1 / BUCKET_W); b <= Math.floor(plant.box.x2 / BUCKET_W); b++) {
      buckets.has(b) || buckets.set(b, [])
      buckets.get(b).push(i)
    }
  })
  return buckets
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
// What of the terrain lies over a stone (it is drawn over the stones), laid
// on the stone itself, within its own shape.
//
function coverStone(ctx, { x, y, w, h, ax, ay }) {
  const cover = document.createElement('canvas')
  cover.width = w
  cover.height = h
  const own = cover.getContext('2d')
  own.translate(-x, -y)
  Scene.paintTerrain(own, { x1: x, y1: y, x2: x + w, y2: y + h })
  ctx.globalCompositeOperation = 'source-atop'
  ctx.drawImage(cover, ax, ay)
  ctx.globalCompositeOperation = 'source-over'
  cover.width = 0
}
