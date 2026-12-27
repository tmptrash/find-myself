import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// The stakes on the stakes' hall's sunken floor (Layout.STAKES): sharp
// horns of hardened earth standing close from wall to wall under the
// hanging rocks — whoever comes down among them dies on them (hits: the
// level kills the hero). One stands every GAP..+RANGE px, H..+RANGE px
// tall (TALL_CHANCE of them TALL_MORE times that: no row of them of one
// height), WIDE..+RANGE of its height across its foot, leaning up to LEAN
// of its height either way, its foot SINK px in the soil (the soil's own
// top under it). Each a cone whose sides curve in a little on their way
// up (CONCAVE of its width: a horn, no ruler-straight side) to a sharp
// point: lit from the left — LIGHT across its left side, its body's tone
// in the middle, its shade over its right SHADE —, GROOVES..+RANGE
// grooves running up it from its foot and closing in toward its point
// (up GROOVE_UP of the way: each a dark line, a lit one beside it), its
// point paler (its top TIP), a dark contour (CONTOUR px) round it. The
// tall ones are drawn first, the small ones over them. At their feet
// small stones of the floor's own lie here and there (one every
// STONE_GAP..+RANGE px, STONE_H..+RANGE px tall) and small tufts of moss
// grass (one every TUFT_GAP..+RANGE px: TUFT_BLADES..+RANGE blades
// TUFT_H..+RANGE px tall). Baked once per live k as one sprite (grained,
// PAD px round the field), drawn in the world behind the soil (their feet
// in it, its lumps and stones over them). A woodlouse
// rolled down among them is drawn behind them (span: the level lays it
// there), never over them.
//
// A body is on them (hits) when its feet have come HIT_IN px down past the
// point of a stake standing under it (within its half width and HIT_WIDE
// of the stake's own width round its point's X).
//
const C = CAVE_CFG.stakes
const SPRITE = 'cave0-stakes-v2'
const SEED = 9137
const GRAIN_SEED = 9141
const GAP = 11
const GAP_RANGE = 13
const H = 26
const H_RANGE = 46
const TALL_CHANCE = 0.2
const TALL_MORE = 1.65
const WIDE = 0.24
const WIDE_RANGE = 0.1
const LEAN = 0.04
const SINK = 5
const CONCAVE = 0.06
const LIGHT = 0.34
const SHADE = 0.34
const GROOVES = 3
const GROOVES_RANGE = 3
const GROOVE_UP = 0.9
const GROOVE_W = 1
const GROOVE_LIT_W = 0.7
const TIP = 0.18
const CONTOUR = 1.2
const STONE_GAP = 46
const STONE_GAP_RANGE = 60
const STONE_H = 7
const STONE_H_RANGE = 7
const STONE_SINK = 2
const TUFT_GAP = 38
const TUFT_GAP_RANGE = 50
const TUFT_BLADES = 3
const TUFT_BLADES_RANGE = 3
const TUFT_H = 5
const TUFT_H_RANGE = 7
const TUFT_SPREAD = 5
const TUFT_LEAN = 0.5
const TUFT_W = 1.3
const PAD = 6
const HIT_IN = 6
//
// No farther than this under a stake's foot (px): below the soil it stands in
// lie the ways of the last hall.
//
const HIT_UNDER = 40
const HIT_WIDE = 0.35
const HALF = 0.5
const bakedFor = new WeakSet()
let field = null

/**
 * Creates the stakes on this k (laid out once per page, baked once per
 * live k).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @returns {Object} Stakes inst
 */
export function create(cfg) {
  const { k } = cfg
  field ??= layOut()
  const { stakes, span } = field
  const box = { x1: Layout.STAKES.x1 - PAD, y1: Math.floor(span.y1) - PAD, x2: Layout.STAKES.x2 + PAD, y2: Math.ceil(span.y2) + PAD }
  bake(k, box)
  return { k, stakes, at: k.vec2(box.x1, box.y1) }
}

/**
 * The box the stakes stand in (world px; laid out once per page, no k
 * needed): from the left end of the leftmost foot or point to the right
 * end of the rightmost one, from the tallest point down to the lowest
 * foot.
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function span() {
  field ??= layOut()
  return field.span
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
    if (Math.abs(stake.tipX - x) <= half + stake.w * HIT_WIDE && feetY >= stake.tipY + HIT_IN && feetY <= stake.y + HIT_UNDER) return true
  }
  return false
}

/**
 * Draws the stakes (in the world).
 * @param {Object} inst - Stakes inst
 */
export function onDraw(inst) {
  inst.k.drawSprite({ sprite: SPRITE, pos: inst.at })
}
//
// The stakes along the field (see GAP) — each with its foot on the soil,
// its point, its width and the grooves up it —, the stones and the tufts
// at their feet, the box the stakes stand in (see span).
//
function layOut() {
  const rng = createSeededRandom(SEED)
  const floor = Layout.PLATFORMS.find(p => p.id === Layout.STAKES.on)
  const stakes = []
  for (let x = Layout.STAKES.x1 + GAP * rng(); x < Layout.STAKES.x2; x += GAP + rng() * GAP_RANGE) {
    const h = (H + rng() * H_RANGE) * (rng() < TALL_CHANCE ? TALL_MORE : 1)
    const y = Ground.topAt(floor, x) + SINK
    const grooves = Array.from({ length: GROOVES + Math.floor(rng() * (GROOVES_RANGE + 1)) }, () => rng() * 2 - 1)
    stakes.push({ x, y, h, w: h * (WIDE + rng() * WIDE_RANGE), tipX: x + (rng() * 2 - 1) * LEAN * h, tipY: y - h, grooves })
  }
  const stones = []
  for (let x = Layout.STAKES.x1 + STONE_GAP * rng(); x < Layout.STAKES.x2; x += STONE_GAP + rng() * STONE_GAP_RANGE) {
    stones.push({ x, y: Ground.topAt(floor, x) + STONE_SINK, h: STONE_H + rng() * STONE_H_RANGE, pick: rng(), flip: rng() < HALF })
  }
  const tufts = []
  for (let x = Layout.STAKES.x1 + TUFT_GAP * rng(); x < Layout.STAKES.x2; x += TUFT_GAP + rng() * TUFT_GAP_RANGE) {
    const blades = Array.from({ length: TUFT_BLADES + Math.floor(rng() * (TUFT_BLADES_RANGE + 1)) }, () => ({ dx: (rng() * 2 - 1) * TUFT_SPREAD, h: TUFT_H + rng() * TUFT_H_RANGE, lean: (rng() * 2 - 1) * TUFT_LEAN, dark: rng() < HALF }))
    tufts.push({ x, y: Ground.topAt(floor, x) + STONE_SINK, blades })
  }
  stakes.sort((a, b) => b.h - a.h)
  const span = {
    x1: Math.min(...stakes.map(stake => Math.min(stake.x - stake.w * HALF, stake.tipX))),
    y1: Math.min(...stakes.map(stake => stake.tipY)),
    x2: Math.max(...stakes.map(stake => Math.max(stake.x + stake.w * HALF, stake.tipX))),
    y2: Math.max(...stakes.map(stake => stake.y))
  }
  return { stakes, stones, tufts, span }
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
  ctx.lineCap = 'round'
  field.stakes.forEach(stake => paintStake(ctx, stake))
  field.stones.forEach(stone => paintStone(ctx, stone))
  field.tufts.forEach(tuft => paintTuft(ctx, tuft))
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true })
  bakedFor.add(k)
}
//
// One stake: its body shaded from its lit left to its shaded right, its
// grooves, its paler point, its contour.
//
function paintStake(ctx, stake) {
  const half = stake.w * HALF
  ctx.save()
  tracePath(ctx, stake)
  ctx.clip()
  const shade = ctx.createLinearGradient(stake.x - half, 0, stake.x + half, 0)
  shade.addColorStop(0, C.light)
  shade.addColorStop(LIGHT, C.body)
  shade.addColorStop(1 - SHADE, C.body)
  shade.addColorStop(1, C.shade)
  ctx.fillStyle = shade
  ctx.fillRect(stake.x - half - CONTOUR, stake.tipY, stake.w + CONTOUR * 2, stake.h)
  stake.grooves.forEach(at => paintGroove(ctx, stake, at))
  const tip = ctx.createLinearGradient(0, stake.tipY, 0, stake.tipY + stake.h * TIP)
  tip.addColorStop(0, C.tip)
  tip.addColorStop(1, C.tipFade)
  ctx.fillStyle = tip
  ctx.fillRect(stake.tipX - half, stake.tipY, stake.w, stake.h * TIP)
  ctx.restore()
  tracePath(ctx, stake, false)
  ctx.strokeStyle = C.contour
  ctx.lineWidth = CONTOUR
  ctx.stroke()
}
//
// A groove up the stake from its foot `at` of its half width off its
// middle, closing in toward its point: a dark line, a lit one on its left.
//
function paintGroove(ctx, stake, at) {
  const fromX = stake.x + at * stake.w * HALF * (1 - CONCAVE)
  const toX = fromX + (stake.tipX - fromX) * GROOVE_UP
  const toY = stake.y - stake.h * GROOVE_UP
  ctx.beginPath()
  ctx.moveTo(fromX, stake.y)
  ctx.quadraticCurveTo(fromX + (toX - fromX) * HALF - at * stake.w * CONCAVE, stake.y - stake.h * HALF, toX, toY)
  ctx.strokeStyle = C.groove
  ctx.lineWidth = GROOVE_W
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(fromX - GROOVE_W, stake.y)
  ctx.quadraticCurveTo(fromX - GROOVE_W + (toX - fromX) * HALF - at * stake.w * CONCAVE, stake.y - stake.h * HALF, toX - GROOVE_LIT_W, toY)
  ctx.strokeStyle = C.grooveLit
  ctx.lineWidth = GROOVE_LIT_W
  ctx.stroke()
}
//
// A stake's outline: from its foot's left end up its side, curving in
// (CONCAVE), to its point, down its other side to its foot's right end —
// closed along its foot (`closed`; its contour runs up its sides only:
// its foot is in the soil).
//
function tracePath(ctx, stake, closed = true) {
  const half = stake.w * HALF
  const inward = stake.w * CONCAVE
  const midY = stake.y - stake.h * HALF
  ctx.beginPath()
  ctx.moveTo(stake.x - half, stake.y)
  ctx.quadraticCurveTo((stake.x - half + stake.tipX) * HALF + inward, midY, stake.tipX, stake.tipY)
  ctx.quadraticCurveTo((stake.x + half + stake.tipX) * HALF - inward, midY, stake.x + half, stake.y)
  closed && ctx.closePath()
}
//
// A small stone of the floor's own at a stake's feet (one of the ground's
// stones, as tall as it was laid out).
//
function paintStone(ctx, stone) {
  const names = Atlas.GROUND_ROCKS
  const src = names.length ? Atlas.piece(names[Math.floor(stone.pick * names.length)]) : null
  if (!src) return
  const w = src.width * stone.h / src.height
  ctx.save()
  ctx.translate(stone.x, stone.y)
  stone.flip && ctx.scale(-1, 1)
  ctx.drawImage(src, -w * HALF, -stone.h, w, stone.h)
  ctx.restore()
}
//
// A small tuft of moss grass: its blades from one foot, leaning out.
//
function paintTuft(ctx, tuft) {
  ctx.lineWidth = TUFT_W
  tuft.blades.forEach(blade => paintBlade(ctx, tuft, blade))
}
function paintBlade(ctx, tuft, blade) {
  const footX = tuft.x + blade.dx
  ctx.beginPath()
  ctx.moveTo(footX, tuft.y)
  ctx.quadraticCurveTo(footX + blade.lean * blade.h * HALF, tuft.y - blade.h * HALF, footX + blade.lean * blade.h, tuft.y - blade.h)
  ctx.strokeStyle = blade.dark ? C.grassDark : C.grass
  ctx.stroke()
}
