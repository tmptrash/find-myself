import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// The stakes on the stakes' hall's sunken floor (Layout.STAKES): sharpened
// stakes driven into the soil from wall to wall under the hanging rocks —
// whoever comes down among them dies on them (hits: the level kills the
// hero). One stands every GAP..+RANGE px, H..+RANGE px tall (TALL_CHANCE
// of them TALL_MORE times that: no row of them of one height), W..+RANGE
// px thick at its foot, leaning up to LEAN of its height either way, its
// foot SINK px in the soil (the soil's own top under it); each a tapered
// body bent a little on its way up (BEND px: none ruler-straight) with a
// dark contour (CONTOUR px), a lit side (LIGHT of its width) and a pale
// sharpened point (its top TIP). Baked once per live k as one sprite
// (grained, PAD px round the field), drawn in the world under the dark:
// in the dark of their hall they are not seen till something lights them.
//
// A body is on them (hits) when its feet have come HIT_IN px down past the
// point of a stake standing under it (within its half width and the
// stake's own of its middle).
//
const C = CAVE_CFG.stakes
const SPRITE = 'cave0-stakes-v1'
const SEED = 9137
const GRAIN_SEED = 9141
const GAP = 13
const GAP_RANGE = 15
const H = 44
const H_RANGE = 34
const TALL_CHANCE = 0.22
const TALL_MORE = 1.55
const W = 9
const W_RANGE = 6
const LEAN = 0.12
const SINK = 5
const BEND = 1.6
const CONTOUR = 2
const LIGHT = 0.3
const TIP = 0.24
const PAD = 6
const HIT_IN = 6
const HALF = 0.5
const bakedFor = new WeakSet()
let stakes = null

/**
 * Creates the stakes on this k (laid out once per page, baked once per
 * live k).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @returns {Object} Stakes inst
 */
export function create(cfg) {
  const { k } = cfg
  stakes ??= layOut()
  const top = Math.min(...stakes.map(stake => stake.tipY))
  const bottom = Math.max(...stakes.map(stake => stake.y))
  const box = { x1: Layout.STAKES.x1 - PAD, y1: Math.floor(top) - PAD, x2: Layout.STAKES.x2 + PAD, y2: Math.ceil(bottom) + PAD }
  bake(k, box)
  return { k, stakes, at: k.vec2(box.x1, box.y1) }
}

/**
 * Whether a body's feet are on the stakes (see HIT_IN).
 * @param {Object} inst - Stakes inst
 * @param {number} x - The body's middle (world X)
 * @param {number} feetY - Its feet (world Y)
 * @param {number} half - Its half width (px)
 * @returns {boolean}
 */
export function hits(inst, x, feetY, half) {
  if (x < Layout.STAKES.x1 - half || x > Layout.STAKES.x2 + half) return false
  for (let i = 0; i < inst.stakes.length; i++) {
    const stake = inst.stakes[i]
    if (Math.abs(stake.tipX - x) <= half + stake.w * HALF && feetY >= stake.tipY + HIT_IN) return true
  }
  return false
}

/**
 * Draws the stakes (in the world, under the dark).
 * @param {Object} inst - Stakes inst
 */
export function onDraw(inst) {
  inst.k.drawSprite({ sprite: SPRITE, pos: inst.at })
}
//
// The stakes along the field (see GAP): each with its foot on the soil,
// its point, its thickness and the bend of its sides.
//
function layOut() {
  const rng = createSeededRandom(SEED)
  const floor = Layout.PLATFORMS.find(p => p.id === Layout.STAKES.on)
  const out = []
  for (let x = Layout.STAKES.x1 + GAP * rng(); x < Layout.STAKES.x2; x += GAP + rng() * GAP_RANGE) {
    const h = (H + rng() * H_RANGE) * (rng() < TALL_CHANCE ? TALL_MORE : 1)
    const y = Ground.topAt(floor, x) + SINK
    out.push({ x, y, w: W + rng() * W_RANGE, tipX: x + (rng() * 2 - 1) * LEAN * h, tipY: y - h, bendL: (rng() * 2 - 1) * BEND, bendR: (rng() * 2 - 1) * BEND, lit: rng() < HALF ? -1 : 1 })
  }
  return out
}
//
// The field's picture, baked for this k.
//
function bake(k, box) {
  if (bakedFor.has(k)) return
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const ctx = canvas.getContext('2d')
  ctx.translate(-box.x1, -box.y1)
  ctx.lineJoin = 'round'
  stakes.forEach(stake => paintStake(ctx, stake))
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true })
  bakedFor.add(k)
}
//
// One stake: its contour, its body, its lit side, its pale point.
//
function paintStake(ctx, stake) {
  const half = stake.w * HALF
  tracePath(ctx, stake, -half, half, 0)
  ctx.strokeStyle = C.contour
  ctx.lineWidth = CONTOUR * 2
  ctx.stroke()
  ctx.fillStyle = C.body
  ctx.fill()
  const from = stake.lit < 0 ? -half : half * (1 - LIGHT * 2)
  tracePath(ctx, stake, from, from + stake.w * LIGHT, 0)
  ctx.fillStyle = C.light
  ctx.fill()
  tracePath(ctx, stake, -half, half, 1 - TIP)
  ctx.fillStyle = C.tip
  ctx.fill()
}
//
// A stake's shape from `from` to `to` px across its foot (from its
// middle), from `up` of the way to its point on: its two sides bent on
// their way, meeting at the point.
//
function tracePath(ctx, stake, from, to, up) {
  const lx = stake.x + from
  const rx = stake.x + to
  const ly = stake.y
  ctx.beginPath()
  ctx.moveTo(lx + (stake.tipX - lx) * up, ly + (stake.tipY - ly) * up)
  ctx.quadraticCurveTo(sideMid(lx, stake.tipX, up) + stake.bendL * (1 - up), sideMid(ly, stake.tipY, up), stake.tipX, stake.tipY)
  ctx.quadraticCurveTo(sideMid(rx, stake.tipX, up) + stake.bendR * (1 - up), sideMid(ly, stake.tipY, up), rx + (stake.tipX - rx) * up, ly + (stake.tipY - ly) * up)
  ctx.closePath()
}
//
// Half way from a side's point `up` of the way along it to its end.
//
function sideMid(from, to, up) {
  return from + (to - from) * (up + (1 - up) * HALF)
}
