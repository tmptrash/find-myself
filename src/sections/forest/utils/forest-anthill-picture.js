import { CFG } from '../../../cfg.js'
import * as Plan from './forest-anthill-plan.js'
import * as QueenTurn from './forest-anthill-queen-turn.js'
import { FOREST_LAYER_GRADE, FOREST_GRAIN_BLOCK_PX, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { cutPicture, cutsOf } from './forest-picture.js'
//
// The pictures of the anthill, cut from assets/forest/anthill.png once per live k: the nest cut open in the
// soil with what is kept in it, its mound and the queen, no ants (these live: components/ants.js).
//
const URL = 'forest/compact/anthill.webp'
//
// Baked DENSITY px to a world px: what lies in the chambers is tiny.
//
export const DENSITY = 2.5
//
// Each piece's rect on the sheet, and where its corner was in the picture the plan is traced off.
//
const NEST = { rect: { x: 4, y: 4, w: 936, h: 807 }, at: { x: 56, y: 549 } }
const MOUND = { rect: { x: 4, y: 819, w: 472, h: 212 }, at: { x: 262, y: 356 } }
const QUEEN = { rect: { x: 500, y: 819, w: 148, h: 72 }, at: { x: 0, y: 0 } }
//
// The queen is drawn a little smaller than painted: a worker here is smaller beside her.
//
const QUEEN_SCALE = 0.72
//
// Her legs do not move in the painting: they are wiped off it (WIPED: the outline of where they are, px of her rect) and painted anew, in the painted ones' colours, for each of
// STEPS pictures of two steps. Each leg is a `hip`, where its `foot` is in the middle of its stride, and how far up its knee bends; an ant goes by threes (`turn`: which three), a foot
// on the floor going back by `stride` under her, then up by `lift` and forward. The three beyond her are `deep` px higher on the floor, painted first.
//
const WIPED = [[41, 58], [52, 53.5], [59, 48.5], [65, 45], [72, 42.4], [90, 42.4], [97, 44], [108, 46.5], [113, 45], [122, 44], [122, 70], [41, 70]]
const STEPS = 12
//
// Her turn is TURNS pictures (forest-anthill-queen-turn.js), painted for each of STANDS: how her legs stand as she stops, after an even or an odd step.
//
const TURNS = 22
const STANDS = 2
const LEGS = {
  near: [{ hip: 69, foot: 54, turn: 0 }, { hip: 79, foot: 73, turn: 1 }, { hip: 90, foot: 103, turn: 0 }],
  far: [{ hip: 73, foot: 62, turn: 1 }, { hip: 83, foot: 86, turn: 0 }, { hip: 93, foot: 112, turn: 1 }],
  top: 41, floor: 65.5, knee: { at: 0.45, up: 5, out: 0.16 }, stride: 13, lift: 4, deep: 4, wide: 2.6, rim: 1.1
}
//
// How far she goes with one step (world px).
//
export const STEP = LEGS.stride * Plan.SCALE * QUEEN_SCALE
const SPRITE = { nest: 'forest0-anthill-nest-v3', mound: 'forest0-anthill-mound-v3', queen: 'forest0-anthill-queen-v3', queenTurn: 'forest0-anthill-queen-turn' }
const GRAIN_SEED = 8311
const bakedFor = new WeakMap()

/**
 * Bakes the anthill's pictures (waits for the sheet to load). Each k cuts pieces of its own: a phone going fullscreen while the menu
 * loads has two engines waiting here at once, and the pieces they shared came to the second one emptied by the first.
 * @param {Object} k - Kaplay instance
 * @returns {Promise<Object|null>} What `get` gives (null if the picture failed to load)
 */
export async function load(k) {
  if (bakedFor.has(k)) return bakedFor.get(k)
  const pieces = await cutsOf(URL, cutPieces)
  if (bakedFor.has(k)) return bakedFor.get(k)
  if (!pieces) return null
  const [nest, mound, queen, queenTurn] = pieces
  bakedFor.set(k, {
    nest: finish(k, nest, SPRITE.nest, NEST, GRAIN_SEED),
    mound: finish(k, mound, SPRITE.mound, MOUND, GRAIN_SEED + 1),
    queen: { ...finishQueen(k, queen), turn: finishTurn(k, queenTurn) }
  })
  return bakedFor.get(k)
}

/**
 * The pictures baked for a k.
 * @param {Object} k - Kaplay instance
 * @returns {{nest: Object, mound: Object, queen: Object}|null} Each { sprite, x, y, w, h }: world px from the mound's middle on the ground's line; the queen's `w` and `h` only, one of her `frames` of two steps, and her `turn` alike, from right to left, a row of `frames` for each of the two ways her legs stand; null: not baked
 */
export function get(k) {
  return bakedFor.get(k) ?? null
}
function cutPieces(img) {
  const scale = Plan.SCALE * DENSITY
  return [cutPicture(img, NEST.rect, scale), cutPicture(img, MOUND.rect, scale), cutPicture(img, QUEEN.rect, scale * QUEEN_SCALE), cutTurn(img)]
}
function finish(k, canvas, sprite, { at }, seed) {
  const [w, h] = [canvas.width / DENSITY, canvas.height / DENSITY]
  applyForestLayerGradeToCanvas(canvas, { ...FOREST_LAYER_GRADE.material, grainBlockSize: FOREST_GRAIN_BLOCK_PX }, seed)
  k.loadSprite(sprite, canvas, { singular: true, filter: 'linear' })
  canvas.width = 0
  return { sprite, x: (at.x - Plan.MIDDLE.x) * Plan.SCALE, y: (at.y - Plan.MIDDLE.y) * Plan.SCALE, w, h }
}
//
// The queen's steps, one under another; each is graded and grained by itself and alike, so that her body keeps still.
//
function finishQueen(k, canvas) {
  const scale = Plan.SCALE * DENSITY * QUEEN_SCALE
  const { width, height } = canvas
  wipeLegs(canvas.getContext('2d'), scale)
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height * STEPS
  const step = document.createElement('canvas')
  step.width = width
  step.height = height
  const ctx = step.getContext('2d', { willReadFrequently: true })
  for (let i = 0; i < STEPS; i++) {
    ctx.clearRect(0, 0, width, height)
    paintLegs(ctx, scale, LEGS.far, i / STEPS, true)
    ctx.drawImage(canvas, 0, 0)
    paintLegs(ctx, scale, LEGS.near, i / STEPS, false)
    applyForestLayerGradeToCanvas(step, { ...FOREST_LAYER_GRADE.material, grainBlockSize: FOREST_GRAIN_BLOCK_PX }, GRAIN_SEED + 2)
    sheet.getContext('2d').drawImage(step, 0, height * i)
  }
  k.loadSprite(SPRITE.queen, sheet, { sliceY: STEPS, singular: true, filter: 'linear' })
  canvas.width = step.width = sheet.width = 0
  return { sprite: SPRITE.queen, w: width / DENSITY, h: height / DENSITY, frames: STEPS }
}
//
// Her turn on one sheet, a column for each of the two ways she stands, graded and grained as her steps are.
//
function cutTurn(img) {
  const painting = cutPicture(img, QUEEN.rect, 1)
  wipeLegs(painting.getContext('2d', { willReadFrequently: true }), 1)
  const scale = Plan.SCALE * DENSITY * QUEEN_SCALE
  const views = QueenTurn.paint({ painting, legs: LEGS, footAt, colors: CFG.visual.colors.palette.antQueen, scale, count: TURNS, stands: STANDS })
  const [{ width, height }] = views
  const sheet = document.createElement('canvas')
  sheet.width = width * STANDS
  sheet.height = height * TURNS
  const ctx = sheet.getContext('2d')
  views.forEach((view, i) => {
    applyForestLayerGradeToCanvas(view, { ...FOREST_LAYER_GRADE.material, grainBlockSize: FOREST_GRAIN_BLOCK_PX }, GRAIN_SEED + 2)
    ctx.drawImage(view, i % STANDS * width, Math.floor(i / STANDS) * height)
    view.width = 0
  })
  painting.width = 0
  return sheet
}
function finishTurn(k, sheet) {
  const [w, h] = [sheet.width / STANDS / DENSITY, sheet.height / TURNS / DENSITY]
  k.loadSprite(SPRITE.queenTurn, sheet, { sliceX: STANDS, sliceY: TURNS, singular: true, filter: 'linear' })
  sheet.width = 0
  return { sprite: SPRITE.queenTurn, w, h, frames: TURNS, stands: STANDS }
}
function wipeLegs(ctx, scale) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  WIPED.forEach(([x, y]) => ctx.lineTo(x * scale, y * scale))
  ctx.fill()
  ctx.restore()
}
//
// Three legs at a share of the two steps: first the rim of them all, then their own colour.
//
function paintLegs(ctx, scale, legs, share, isFar) {
  const { leg, far, rim } = CFG.visual.colors.palette.antQueen
  const { top, floor, deep, wide } = LEGS
  ctx.save()
  ctx.scale(scale, scale)
  ctx.lineCap = ctx.lineJoin = 'round'
  ;[[rim, wide + LEGS.rim * 2], [isFar ? far : leg, wide]].forEach(([color, width]) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    legs.forEach(({ hip, foot, turn }) => {
      const at = footAt(share + turn / 2)
      traceLeg(ctx, hip, top, foot + at.x, floor - (isFar ? deep : 0) - at.up)
    })
  })
  ctx.restore()
}
//
// Where a foot is in its stride, `x` from the middle of it: half of the time on the floor, half in the air.
//
function footAt(share) {
  const { stride, lift } = LEGS
  const t = share % 1 * 2
  return t < 1 ? { x: stride * (0.5 - t), up: 0 } : { x: stride * (t - 1.5), up: Math.sin((t - 1) * Math.PI) * lift }
}
function traceLeg(ctx, hip, top, x, y) {
  const { at, up, out } = LEGS.knee
  ctx.beginPath()
  ctx.moveTo(hip, top)
  ctx.lineTo(hip + (x - hip) * (at + out), top + (y - top) * at - up)
  ctx.lineTo(x, y)
  ctx.stroke()
}
