import { getRGB, parseHex } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as Growth from '../../../utils/root-growth.js'
import * as RootNet from '../../../utils/root-net.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// The way down out of the cave, under the last hall's stalk-eye (Layout.DEN_HOLE): torn out with its
// roots (open), it leaves a ragged hole through the soil down out of the world — its walls uneven,
// the ends of torn roots hanging into it —, and clods of soil fly up and fall round it. The ball of
// roots that came out with the eye (drawRoots) goes with it.
//
// Both are painted once per live k. The hole lies over the soil, behind the hero falling into it.
//
const HOLE = 'cave0-den-hole'
const ROOTS = 'cave0-den-hole-roots'
const HOLE_SEED = 9811
const ROOTS_SEED = 9817
const HOLE_GRAIN = 9821
const ROOTS_GRAIN = 9829
const SCALE = 2
const PAD = 34
//
// Its half width by depth: a funnel at the top, narrower under it (share of the way down, px), uneven by
// ROUGH px in steps STEP px high; OVER px over the soil's line it starts, so none of that is left across it.
//
const HALF_BY_DEPTH = [[0, 78], [0.04, 66], [0.1, 57], [0.2, 49], [0.34, 42], [0.52, 46], [0.74, 39], [1, 44]]
const ROUGH = 7
const DEEP_AT = 0.42
const STEP = 9
const OVER = 3
const RIM_W = 7
const LIT_W = 1.6
const RIM_ALPHA = 0.8
const LIT_ALPHA = 0.7
const ENDS = [[-1, 0.13, 40], [1, 0.2, 52], [-1, 0.42, 34], [1, 0.56, 38], [-1, 0.75, 30]]
const END_W = 5
//
// The roots that came out with the eye: how long, how far aside each goes, how thick it leaves the foot.
//
const TUFT = [[-0.95, 44, 5], [-0.5, 62, 7], [-0.12, 78, 9], [0.3, 66, 7], [0.72, 50, 6], [1.1, 34, 4]]
const TUFT_BOX = { half: 74, up: 8, down: 92 }
const TUFT_LIMBS = { from: 10, gap: 14, odds: [0, 0.4], reach: 0.4 }
const KNOTS = 4
const BEND = 9
const OPEN_TIME = 0.35
const CLODS = 34
const CLOD_R = [1.6, 4.6]
const CLOD_UP = [160, 470]
const CLOD_ASIDE = 190
const CLOD_LIFE = [0.7, 1.5]
const CLOD_FADE = 0.3
const GRAVITY = 1300
const VIEW_PAD = 20
const HALF = 0.5
const bakedFor = new WeakSet()

/**
 * Creates the hole (shut till it is opened).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {boolean} cfg.isOpen - It is open already
 * @returns {Object} Den hole inst
 */
export function create(cfg) {
  const { k, isOpen } = cfg
  const box = boxOf()
  bakedFor.has(k) || bake(k, box)
  bakedFor.add(k)
  const colors = CAVE_CFG.denHole
  return {
    k,
    box,
    isOpen,
    share: isOpen ? 1 : 0,
    clods: [],
    tones: colors.clods.map(hex => getRGB(k, hex)),
    draw: { sprite: HOLE, pos: k.vec2(box.x1, box.y1), width: box.x2 - box.x1, height: box.y2 - box.y1, opacity: 1 },
    tuft: { sprite: ROOTS, pos: k.vec2(-TUFT_BOX.half, -TUFT_BOX.up), width: TUFT_BOX.half * 2, height: TUFT_BOX.up + TUFT_BOX.down },
    clod: { pos: k.vec2(0, 0), radius: 1, color: null, opacity: 1 }
  }
}

/**
 * The soil gives: the hole opens, its clods fly up.
 * @param {Object} inst - Den hole inst
 */
export function open(inst) {
  inst.isOpen = true
  const { x } = Layout.DEN_HOLE
  const y = inst.box.ground
  for (let i = 0; i < CLODS; i++) {
    const aside = Math.random() * 2 - 1
    inst.clods.push({ x: x + aside * HALF_BY_DEPTH[1][1], y, vx: aside * CLOD_ASIDE, vy: -between(CLOD_UP), r: between(CLOD_R), left: between(CLOD_LIFE), tone: inst.tones[i % inst.tones.length] })
  }
}

/**
 * Runs it on by a frame.
 * @param {Object} inst - Den hole inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  if (!inst.isOpen) return
  inst.share = Math.min(1, inst.share + dt / OPEN_TIME)
  for (let i = inst.clods.length - 1; i >= 0; i--) {
    const clod = inst.clods[i]
    clod.vy += GRAVITY * dt
    clod.x += clod.vx * dt
    clod.y += clod.vy * dt
    clod.left -= dt
    clod.left <= 0 && inst.clods.splice(i, 1)
  }
}

/**
 * Draws the hole.
 * @param {Object} inst - Den hole inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const { box } = inst
  if (!inst.isOpen || view.right < box.x1 - VIEW_PAD || view.left > box.x2 + VIEW_PAD || view.bottom < box.y1 - VIEW_PAD) return
  inst.draw.opacity = inst.share
  inst.k.drawSprite(inst.draw)
}

/**
 * Draws the clods in the air.
 * @param {Object} inst - Den hole inst
 */
export function onDrawClods(inst) {
  const { clod } = inst
  for (let i = 0; i < inst.clods.length; i++) {
    const one = inst.clods[i]
    clod.pos.x = one.x
    clod.pos.y = one.y
    clod.radius = one.r
    clod.color = one.tone
    clod.opacity = Math.min(1, one.left / CLOD_FADE)
    inst.k.drawCircle(clod)
  }
}

/**
 * Draws the roots torn out with the eye, their top at the drawing's origin.
 * @param {Object} inst - Den hole inst
 */
export function drawRoots(inst) {
  inst.k.drawSprite(inst.tuft)
}
function between(range) {
  return range[0] + Math.random() * (range[1] - range[0])
}
//
// The picture's box: from a little over the soil's line to the world's bottom.
//
function boxOf() {
  const { x } = Layout.DEN_HOLE
  const half = HALF_BY_DEPTH[0][1] + PAD
  const ground = groundAt(x)
  return { x1: x - half, x2: x + half, y1: Math.floor(ground - PAD), y2: Layout.WORLD_H, ground }
}
function groundAt(x) {
  return Ground.topAt(Layout.PLATFORMS.find(p => p.id === Layout.DEN_FLOOR), x)
}
function bake(k, box) {
  bakeHole(k, box)
  bakeRoots(k)
}
//
// The hole's picture: the cave's air going dark down it, its rim worked into
// the soil round it, the ends of roots out of its walls.
//
function bakeHole(k, box) {
  const colors = CAVE_CFG.denHole
  const canvas = canvasOf(box.x2 - box.x1, box.y2 - box.y1)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(SCALE, SCALE)
  ctx.translate(-box.x1, -box.y1)
  const rng = createSeededRandom(HOLE_SEED)
  const left = wall(rng, -1, box)
  const right = wall(rng, 1, box)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const side of [left, right]) strokeWall(ctx, side, colors.rim, RIM_W, RIM_ALPHA)
  const dark = ctx.createLinearGradient(0, box.ground, 0, box.y2)
  dark.addColorStop(0, colors.top)
  dark.addColorStop(DEEP_AT, colors.deep)
  dark.addColorStop(1, colors.void)
  ctx.fillStyle = dark
  ctx.beginPath()
  for (let x = Math.ceil(left[0].x); x <= right[0].x; x++) ctx.lineTo(x, groundAt(x) - OVER)
  right.forEach(p => ctx.lineTo(p.x, p.y))
  ;[...left].reverse().forEach(p => ctx.lineTo(p.x, p.y))
  ctx.closePath()
  ctx.fill()
  for (const side of [left, right]) strokeWall(ctx, side, colors.lit, LIT_W, LIT_ALPHA)
  paintEnds(ctx, rng, left, right, box)
  applyForestFilmGrainToCanvas(canvas, HOLE_GRAIN)
  k.loadSprite(HOLE, canvas, { singular: true, filter: 'linear' })
}
//
// One wall from the soil's line down: uneven steps.
//
function wall(rng, side, box) {
  const { x } = Layout.DEN_HOLE
  const at = x + side * HALF_BY_DEPTH[0][1]
  const pts = [{ x: at, y: groundAt(at) - OVER }]
  const deep = box.y2 - box.ground
  for (let d = STEP; d < deep + STEP; d += STEP * (HALF + rng())) pts.push({ x: x + side * (halfAt(d / deep) + (rng() - HALF) * ROUGH * 2), y: box.ground + d })
  return pts
}
function halfAt(share) {
  const i = Math.max(1, HALF_BY_DEPTH.findIndex(([at]) => at >= share))
  const [a, from] = HALF_BY_DEPTH[i - 1]
  const [b, to] = HALF_BY_DEPTH[i]
  return from + (to - from) * Math.min(1, (share - a) / (b - a))
}
function strokeWall(ctx, pts, color, width, alpha) {
  const [r, g, b] = parseHex(color)
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`
  ctx.lineWidth = width
  ctx.beginPath()
  pts.forEach(p => ctx.lineTo(p.x, p.y))
  ctx.stroke()
}
//
// The torn roots' ends (ENDS: which wall, how far down, how long), hanging into it.
//
function paintEnds(ctx, rng, left, right, box) {
  const lines = ENDS.map(([side, share, long]) => {
    const y = box.ground + (box.y2 - box.ground) * share
    const wallPts = side < 0 ? left : right
    const from = wallPts.reduce((best, p) => (Math.abs(p.y - y) < Math.abs(best.y - y) ? p : best))
    return rootLine(rng, from.x + side * END_W, from.y, side < 0 ? HALF : Math.PI - HALF, long, END_W)
  })
  Growth.paint(ctx, { limbs: [], lines, necks: [] }, inks(), 0, 0)
}
function bakeRoots(k) {
  const canvas = canvasOf(TUFT_BOX.half * 2, TUFT_BOX.up + TUFT_BOX.down)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(SCALE, SCALE)
  const rng = createSeededRandom(ROOTS_SEED)
  const lines = TUFT.map(([aside, long, w]) => rootLine(rng, TUFT_BOX.half + aside * END_W, TUFT_BOX.up, Math.PI * HALF - aside, long, w))
  const limbs = lines.flatMap(line => Growth.sprout(rng, line, anywhere, TUFT_LIMBS, new Map()))
  Growth.paint(ctx, { limbs, lines, necks: [] }, inks(), 0, 0)
  applyForestFilmGrainToCanvas(canvas, ROOTS_GRAIN)
  k.loadSprite(ROOTS, canvas, { singular: true, filter: 'linear' })
}
//
// A root's line from a point `long` px on at `angle`, bending downward and
// about, thinning to nothing.
//
function rootLine(rng, x, y, angle, long, w) {
  const knots = [[x, y]]
  for (let i = 1; i <= KNOTS; i++) {
    const s = long * i / KNOTS
    knots.push([x + Math.cos(angle) * s + (rng() - HALF) * BEND, y + Math.sin(angle) * s + (rng() - HALF) * BEND + s * s / long * HALF * HALF])
  }
  const line = RootNet.growLine(rng, knots, anywhere)
  RootNet.widen(line, w, 1)
  return line
}
function anywhere() {
  return true
}
function inks() {
  return { ...CAVE_CFG.creature, ...CAVE_CFG.soilRoot, neck: RootNet.NECK }
}
function canvasOf(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * SCALE)
  canvas.height = Math.ceil(h * SCALE)
  return canvas
}
