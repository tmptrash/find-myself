import { CFG } from '../../../cfg.js'
import { createCanvasAtlasBuilder } from '../../../utils/helper.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
//
// What a bomb of the forest bursts into, painted as the level's trees are: the big trees' leaves (notched leaflets round one middle), the
// bomb trees' olive ones with their veins and their red petals, and the bomb's own pale petals; each has a dark contour, a lit side and
// tones of its own (cfg burstLeaf). All on one picture, baked once per live k.
//
const HALF = 14
const ROOM = 3
const LINE = 0.1
const GRAIN_SEED = 7500
const SHAPE = { CLOVER: 'clover', LEAF: 'leaf', PETAL: 'petal' }
//
// The kinds: the tones they are painted in and how many of ten are of that kind.
//
const KINDS = [
  { shape: SHAPE.PETAL, tones: 'red', share: 3 },
  { shape: SHAPE.PETAL, tones: 'pale', share: 2 },
  { shape: SHAPE.CLOVER, tones: 'light', share: 2 },
  { shape: SHAPE.CLOVER, tones: 'deep', share: 1 },
  { shape: SHAPE.LEAF, tones: 'olive', share: 2 }
]
//
// A clover's leaflets: how many, and from where to where out of the middle they grow lighter.
//
const LEAFLETS = 5
const LIT = { from: 0.25, to: 0.95 }
//
// A leaf's side veins: how far along it they start, how far aside and up they go.
//
const VEINS = { at: [0.45, 0.05, -0.35], aside: 0.34, up: 0.26, line: 0.055 }
const FOLDS = { aside: 0.26, from: 0.6, to: -0.35, alpha: 0.4 }
const PAINTERS = { [SHAPE.CLOVER]: paintClover, [SHAPE.LEAF]: paintLeaf, [SHAPE.PETAL]: paintPetal }
const bakedByK = new WeakMap()

/**
 * Bakes them all (at the level's load, so that no burst bakes in the game).
 * @param {Object} k - Kaplay instance
 */
export function bake(k) {
  if (bakedByK.has(k)) return
  const atlas = createCanvasAtlasBuilder(null, { filter: 'linear', singular: true })
  const byTones = {}
  const lots = KINDS.flatMap(({ shape, tones, share }, i) => {
    byTones[tones] = atlas.register(paintLook(shape, CFG.visual.forest.burstLeaf[tones], GRAIN_SEED + i))
    return Array(share).fill(byTones[tones])
  })
  atlas.build(k)
  bakedByK.set(k, { lots, byTones })
}

/**
 * One of them by chance.
 * @param {Object} k - Kaplay instance
 * @returns {{name: string, quad: Object}} Its sprite and its place on it (a square, the leaf in its middle)
 */
export function pick(k) {
  bake(k)
  const { lots } = bakedByK.get(k)
  return lots[Math.floor(Math.random() * lots.length)]
}

/**
 * The one of given tones.
 * @param {Object} k - Kaplay instance
 * @param {string} tones - Their name (cfg burstLeaf)
 * @returns {{name: string, quad: Object}} Its sprite and its place on it
 */
export function pickOf(k, tones) {
  bake(k)
  return bakedByK.get(k).byTones[tones]
}
//
// One on a square of its own, painted in units of half its size, its tip up.
//
function paintLook(shape, tones, seed) {
  const canvas = document.createElement('canvas')
  canvas.width = (HALF + ROOM) * 2
  canvas.height = canvas.width
  const ctx = canvas.getContext('2d')
  ctx.translate(HALF + ROOM, HALF + ROOM)
  ctx.scale(HALF, HALF)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  PAINTERS[shape](ctx, tones)
  applyForestLayerGradeToCanvas(canvas, FOREST_LAYER_GRADE.decor, seed)
  return canvas
}
function paintClover(ctx, { edge, base, lit }) {
  const leaflet = new Path2D('M0 0C-.1-.24-.42-.42-.4-.72C-.38-.98-.12-1.02 0-.8C.12-1.02.38-.98 .4-.72C.42-.42.1-.24 0 0Z')
  const light = ctx.createRadialGradient(0, 0, LIT.from, 0, 0, LIT.to)
  light.addColorStop(0, base)
  light.addColorStop(1, lit)
  ctx.strokeStyle = edge
  ctx.lineWidth = LINE * 2
  onEachLeaflet(ctx, () => ctx.stroke(leaflet))
  ctx.fillStyle = light
  onEachLeaflet(ctx, () => ctx.fill(leaflet))
}
function onEachLeaflet(ctx, paint) {
  for (let i = 0; i < LEAFLETS; i++) {
    ctx.save()
    ctx.rotate(i / LEAFLETS * Math.PI * 2)
    paint()
    ctx.restore()
  }
}
//
// An egg-shaped leaf on a short stalk, its right half lit.
//
function paintLeaf(ctx, { edge, base, lit }) {
  const outline = new Path2D('M0 .7C-.62.42-.6-.4 0-1C.6-.4.62.42 0 .7Z')
  outlined(ctx, outline, edge, base)
  ctx.fillStyle = lit
  ctx.fill(new Path2D('M0 .7C.62.42.6-.4 0-1Z'))
  ctx.lineWidth = VEINS.line
  ctx.beginPath()
  VEINS.at.forEach(y => {
    ctx.moveTo(-VEINS.aside, y - VEINS.up)
    ctx.lineTo(0, y)
    ctx.lineTo(VEINS.aside, y - VEINS.up)
  })
  ctx.stroke()
  ctx.lineWidth = LINE
  ctx.stroke(new Path2D('M0-.8L0 1'))
}
//
// A broad pointed petal, lit towards its tip, with two faint folds.
//
function paintPetal(ctx, { edge, base, lit }) {
  const outline = new Path2D('M0 .9C-.7.66-.82-.3 0-1C.82-.3.7.66 0 .9Z')
  const light = ctx.createLinearGradient(0, 1, 0, -1)
  light.addColorStop(0, base)
  light.addColorStop(1, lit)
  outlined(ctx, outline, edge, light)
  ctx.globalAlpha = FOLDS.alpha
  ctx.lineWidth = LINE
  ctx.beginPath()
  ;[-FOLDS.aside, FOLDS.aside].forEach(x => {
    ctx.moveTo(x / 2, FOLDS.from)
    ctx.lineTo(x, FOLDS.to)
  })
  ctx.stroke()
  ctx.globalAlpha = 1
}
function outlined(ctx, outline, edge, fill) {
  ctx.strokeStyle = edge
  ctx.lineWidth = LINE * 2
  ctx.stroke(outline)
  ctx.fillStyle = fill
  ctx.fill(outline)
}
