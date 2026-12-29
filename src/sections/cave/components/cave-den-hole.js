import { getRGB } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import * as InkAtlas from '../../../utils/ink-atlas.js'
import * as Growth from '../../../utils/root-growth.js'
import * as RootNet from '../../../utils/root-net.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as DenShaft from '../utils/cave-den-shaft.js'
import * as Layout from '../utils/cave-layout.js'
//
// The way down out of the cave, under the last hall's stalk-eye (Layout.DEN_HOLE): a shaft
// through the soil down out of the world (cut in it by cave-den-shaft.js), the ends of roots hanging into it. The eye grows in its very mouth and shuts it: its roots (PLUG) go out from its foot
// to the left and to the right into both walls. Torn out with them (open), it leaves the way
// free, and clods of soil fly up and fall round it. The ball of
// roots that came out with the eye (drawRoots) goes with it.
//
// All are painted once per live k, over the soil, behind the hero falling in.
//
const HANGING = 'cave0-den-hole-ends'
const ROOTS = 'cave0-den-hole-roots'
const SHUT = 'cave0-den-hole-shut'
const ENDS_SEED = 9811
const ROOTS_SEED = 9817
const SHUT_SEED = 9833
const ENDS_GRAIN = 9821
const ROOTS_GRAIN = 9829
const SHUT_GRAIN = 9839
const SCALE = 2
const PAD = 60
//
// The torn roots' ends: which wall, how far down (share of it), how long.
//
const ENDS = [[-1, 0.13, 40], [1, 0.2, 52], [-1, 0.42, 34], [1, 0.56, 38], [-1, 0.75, 30]]
const END_W = 5
//
// The roots it shuts the hole with: each through these points (px off its foot, down), how thick it leaves the foot and ends.
//
const PLUG = [
  { way: [[0, 14], [-4, 60], [8, 110], [-6, 165], [6, 220], [-2, 268]], w: [8, 1.6] },
  { way: [[-5, 12], [-18, 46], [-40, 86], [-62, 134], [-92, 176], [-112, 232]], w: [9, 2.2] },
  { way: [[5, 12], [20, 50], [38, 96], [66, 140], [90, 196], [120, 244]], w: [9, 2.2] },
  { way: [[-3, 8], [-14, 30], [-6, 60], [20, 92], [52, 122], [92, 148], [126, 158]], w: [7, 2] },
  { way: [[3, 8], [13, 28], [4, 58], [-22, 86], [-52, 104], [-88, 134], [-128, 146]], w: [7, 2] },
  { way: [[-2, 10], [-10, 44], [-28, 78], [-30, 122], [-54, 170], [-58, 214]], w: [6, 1.6] },
  { way: [[2, 10], [12, 46], [22, 82], [40, 130], [38, 178], [60, 226]], w: [6, 1.6] },
  { way: [[-4, 9], [-24, 30], [-54, 48], [-88, 82], [-126, 104], [-158, 150]], w: [9, 2.2] },
  { way: [[4, 9], [26, 30], [52, 56], [84, 84], [112, 124], [146, 150], [170, 196]], w: [9, 2.4] },
  { way: [[0, 5], [-28, 14], [-62, 16], [-100, 34], [-136, 52], [-172, 92]], w: [9, 2.2] },
  { way: [[0, 5], [26, 13], [60, 18], [94, 40], [124, 78], [138, 130], [160, 172]], w: [9, 2.2] },
  { way: [[0, -6], [1, 8], [-2, 26]], w: [9, 7] }
]
const PLUG_THICK = 0.3
const RED = [50, 200]
const PLUG_BOX = { half: 214, up: 10, down: 310 }
const PLUG_LIMBS = { from: 18, gap: 13, odds: [0, 0.4], reach: 0.45 }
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
const CLOD_FROM = 66
const CLOD_ASIDE = 190
const CLOD_LIFE = [0.7, 1.5]
const CLOD_FADE = 0.3
const GRAVITY = 1300
const VIEW_PAD = 20
const HALF = 0.5
const bakedFor = new WeakMap()

/**
 * Creates the hole (shut by the eye's roots till it is opened).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {boolean} cfg.isOpen - It is open already
 * @returns {Object} Den hole inst
 */
export function create(cfg) {
  const { k, isOpen } = cfg
  const box = boxOf()
  bakedFor.has(k) || bakedFor.set(k, bake(k, box))
  const colors = CAVE_CFG.denHole
  return {
    k,
    box,
    isOpen,
    share: isOpen ? 1 : 0,
    clods: [],
    tones: colors.clods.map(hex => getRGB(k, hex)),
    pics: bakedFor.get(k),
    tuft: { sprite: ROOTS, pos: k.vec2(-TUFT_BOX.half, -TUFT_BOX.up), width: TUFT_BOX.half * 2, height: TUFT_BOX.up + TUFT_BOX.down },
    clod: { pos: k.vec2(0, 0), radius: 1, color: null, opacity: 1 }
  }
}

/**
 * The eye's roots give: the hole opens, clods fly up.
 * @param {Object} inst - Den hole inst
 */
export function open(inst) {
  inst.isOpen = true
  const { x } = Layout.DEN_HOLE
  const y = inst.box.ground
  for (let i = 0; i < CLODS; i++) {
    const aside = Math.random() * 2 - 1
    inst.clods.push({ x: x + aside * CLOD_FROM, y, vx: aside * CLOD_ASIDE, vy: -between(CLOD_UP), r: between(CLOD_R), left: between(CLOD_LIFE), tone: inst.tones[i % inst.tones.length] })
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
 * Draws the root ends in the hole and, till it is open, the roots across it.
 * @param {Object} inst - Den hole inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const { box } = inst
  if (view.right < box.x1 - VIEW_PAD || view.left > box.x2 + VIEW_PAD || view.bottom < box.y1 - VIEW_PAD) return
  InkAtlas.onDraw(inst.pics.ends, box.x1, box.y1, 1 / SCALE, view)
  inst.share < 1 && InkAtlas.onDraw(inst.pics.shut, Layout.DEN_HOLE.x - PLUG_BOX.half, box.ground - PLUG_BOX.up, 1 / SCALE, view, 1 - inst.share)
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
// The room of the root ends' picture: the shaft from its mouth to the world's bottom.
//
function boxOf() {
  const { ground, left, right } = DenShaft.shapeOf()
  const xs = [...left, ...right].map(p => p.x)
  return { x1: Math.floor(Math.min(...xs) - PAD), x2: Math.ceil(Math.max(...xs) + PAD), y1: Math.floor(ground), y2: Layout.WORLD_H, ground }
}
function bake(k, box) {
  bakeRoots(k)
  return { ends: bakeEnds(k, box), shut: bakeShut(k) }
}
function packed(k, sprite, canvas) {
  const ink = InkAtlas.create(k, sprite, canvas)
  BakeCache.freeCanvas(canvas)
  return ink
}
//
// The torn roots' ends (ENDS), hanging out of its walls into it.
//
function bakeEnds(k, box) {
  const canvas = canvasOf(box.x2 - box.x1, box.y2 - box.y1)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(SCALE, SCALE)
  const rng = createSeededRandom(ENDS_SEED)
  const { left, right } = DenShaft.shapeOf()
  const lines = ENDS.map(([side, share, long]) => {
    const y = box.ground + (box.y2 - box.ground) * share
    const from = (side < 0 ? left : right).reduce((best, p) => (Math.abs(p.y - y) < Math.abs(best.y - y) ? p : best))
    return rootLine(rng, from.x + side * END_W, from.y, side < 0 ? HALF : Math.PI - HALF, long, END_W)
  })
  Growth.paint(ctx, { limbs: [], lines, necks: [] }, inks(), box.x1, box.y1)
  applyForestFilmGrainToCanvas(canvas, ENDS_GRAIN)
  return packed(k, HANGING, canvas)
}
function bakeRoots(k) {
  const canvas = canvasOf(TUFT_BOX.half * 2, TUFT_BOX.up + TUFT_BOX.down)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(SCALE, SCALE)
  const rng = createSeededRandom(ROOTS_SEED)
  const lines = TUFT.map(([aside, long, w]) => rootLine(rng, TUFT_BOX.half + aside * END_W, TUFT_BOX.up, Math.PI * HALF - aside, long, w))
  const limbs = lines.flatMap(line => Growth.sprout(rng, line, anywhere, TUFT_LIMBS, new Map()))
  paintOwn(canvas, limbs, lines, TUFT_BOX.half, TUFT_BOX.up)
  applyForestFilmGrainToCanvas(canvas, ROOTS_GRAIN)
  k.loadSprite(ROOTS, canvas, { singular: true, filter: 'linear' })
}
//
// The roots across the hole (PLUG), in the stalk's own inks by its foot, side roots off them.
//
function bakeShut(k) {
  const canvas = canvasOf(PLUG_BOX.half * 2, PLUG_BOX.up + PLUG_BOX.down)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(SCALE, SCALE)
  const rng = createSeededRandom(SHUT_SEED)
  const lines = PLUG.map(({ way, w }) => {
    const line = RootNet.growLine(rng, way.map(([dx, down]) => [PLUG_BOX.half + dx, PLUG_BOX.up + down]), anywhere)
    RootNet.widen(line, ...w)
    Growth.thicken(rng, line, PLUG_THICK)
    return line
  })
  const taken = new Map()
  const limbs = lines.flatMap(line => Growth.sprout(rng, line, anywhere, PLUG_LIMBS, taken))
  paintOwn(canvas, limbs, lines, PLUG_BOX.half, PLUG_BOX.up)
  applyForestFilmGrainToCanvas(canvas, SHUT_GRAIN)
  return packed(k, SHUT, canvas)
}
//
// The eye's own roots off its foot (`x`, `y` on the canvas): brown as all the cave's, and over that the
// stalk's flesh, gone by RED px off the foot.
//
function paintOwn(canvas, limbs, lines, x, y) {
  const flesh = canvasOf(canvas.width / SCALE, canvas.height / SCALE)
  const ctx = flesh.getContext('2d', { willReadFrequently: true })
  const { contour, stem, stemLight } = CAVE_CFG.creature
  ctx.scale(SCALE, SCALE)
  Growth.paint(ctx, { limbs, lines, necks: [] }, { ...inks(), rootContour: contour, root: stem, rootLight: stemLight }, 0, 0)
  const [near, far] = RED
  const fade = ctx.createRadialGradient(x, y, near, x, y, far)
  fade.addColorStop(0, 'rgba(0, 0, 0, 1)')
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, flesh.width, flesh.height)
  const own = canvas.getContext('2d')
  Growth.paint(own, { limbs, lines, necks: [] }, inks(), 0, 0)
  own.drawImage(flesh, 0, 0, canvas.width / SCALE, canvas.height / SCALE)
  flesh.width = 0
  flesh.height = 0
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
