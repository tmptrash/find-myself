import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import * as Growth from '../../../utils/root-growth.js'
import * as RootNet from '../../../utils/root-net.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Layout from '../utils/cave-layout.js'
import * as Platform from '../utils/cave-platform.js'
import * as Surface from '../utils/cave-surface.js'
//
// The big root of the last hall and the small one that holds it up: out of the ramp before its cup
// the big one arches over the cup, past the lip and out over the lake; the small one grows out of
// the lip's soil (Layout.DEN_ROOT) and is grown together with it. Gnawed through by the woodlice
// (setGnawed, cut) the small one lets go: the big one comes down over the lip, its end hanging low
// over the lake, where the climber can take hold of it (bridge), swings a little and hangs still.
//
// Each is a strip of root painted once lying straight, its side roots about it, and bent every frame
// along a line of rows: the big one's go from where they are held up (UP) to where they lie (DOWN).
// Drawn just behind the soil, so both come out of it.
//
// What they hold the ramp by lies in its soil and stays there (onDrawSoil): GRIPS, each a line from
// where a trunk goes in, as thick there as the trunk is, thinning on its way through the slab, side
// roots about it (none nearer than GRIP_IN px to the slab's top or underside), in the same bark. It
// comes in over the trunk by FADE (`from` to `to` px down) at `x`, `half` px either side.
//
const SPRITE = 'cave0-den-root'
const GRAIN_SEED = 9731
const SEED = 9737
const PAD = 2
const SCALE = 2
const STEP = 8
const WAVER = 3
const SWELL = 0.3
const BIG = { long: 760, half: 38, from: 25, to: 6, rows: 60, limbs: { from: 60, gap: 34, odds: [0, 0.45], reach: 0.55 } }
const SMALL = { long: 236, half: 18, from: 5.5, to: 4.5, rows: 40, limbs: { from: 24, gap: 40, odds: [0, 0], reach: 0.35 } }
const RIM = 4
const SOIL_SPRITE = 'cave0-den-root-soil'
const SOIL_SEED = 9743
const SOIL_PAD = 8
const GRIP_IN = 7
const GRIP_LIMBS = { from: 26, gap: 26, odds: [0.1, 0.5], reach: 0.6 }
const GRIPS = [
  { way: [[2755, 3246], [2749, 3272], [2752, 3298], [2776, 3322], [2822, 3338], [2878, 3352], [2934, 3357], [2982, 3352]], from: 25, to: 4 },
  { way: [[2750, 3276], [2736, 3291], [2706, 3286], [2660, 3262], [2608, 3230], [2550, 3204], [2494, 3190]], from: 16, to: 3.5 },
  { way: [[2752, 3296], [2756, 3316], [2768, 3334]], from: 11, to: 3 },
  { way: [[3074, 3262], [3071, 3282], [3056, 3304], [3028, 3326], [2996, 3334]], from: 6, to: 2.5 }
]
const FADES = [{ x: 2752, half: 34, from: 3248, to: 3266 }, { x: 3073, half: 12, from: 3264, to: 3278 }]
const UP = [[2745, 3284], [2770, 3192], [2832, 3108], [2925, 3062], [3020, 3070], [3088, 3108], [3156, 3124], [3232, 3112], [3306, 3132], [3352, 3182]]
const DOWN = [[2745, 3284], [2776, 3210], [2850, 3168], [2960, 3170], [3060, 3190], [3122, 3212], [3178, 3258], [3232, 3328], [3310, 3388], [3400, 3412], [3466, 3402]]
const FINE = 12
//
// The small one: from down in the soil up to the big one, `at` its share of the way along; cut
// through at `bite` (its share), over the ground. Its upper part goes down with the big one, lying
// along it `under` px under its middle; the lower stays, a stub.
//
const HOLD = { at: 0.483, bend: [[-12, 0.35], [6, 0.7]], bite: 0.13, wide: 0.055, thin: 0.86, under: 7 }
//
// Falling it is drawn down as by a spring (PULL, slowed by SLOW), past where it hangs still only
// from the lip on (LIP: the share of its way there).
//
const PULL = 30
const SLOW = 3.4
const LIP = 0.52
const STILL = 0.0005
//
// Hanging, its end sways SWAY px either way; loaded by the climber it gives by SAG px where he hangs,
// eased in at SAG_RATE per s.
//
const SWAY = [2.2, 4]
const SWAY_HZ = 0.13
const SAG = 24
const SAG_RATE = 3
const SHAKE = 1.6
const SHAKE_HZ = 9
const VIEW_PAD = 60
const HALF = 0.5
const TAU = Math.PI * 2
const LIT = 255
const BRIDGE_STEP = 14
const BRIDGE_FROM = 3104
const RUBBED = 'rgba(0, 0, 0, 1)'
const LEFT = 'rgba(0, 0, 0, 0)'
const bakedFor = new WeakMap()

/**
 * Creates the two roots.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {boolean} cfg.isCut - The small one is gnawed through already: the big one hangs over the lake
 * @returns {Object} Den root inst
 */
export function create(cfg) {
  const { k, isCut } = cfg
  bakedFor.has(k) || bakedFor.set(k, bake(k))
  const up = rowsOf(UP, BIG.rows)
  const down = rowsOf(DOWN, BIG.rows)
  const foot = Layout.DEN_ROOT
  const top = up[Math.round(HOLD.at * BIG.rows)]
  const stem = rowsOf([[foot.x, foot.deep], ...HOLD.bend.map(([dx, share]) => [foot.x + dx, foot.deep + (top.y - foot.deep) * share]), [top.x, top.y]], SMALL.rows)
  return {
    k,
    quads: bakedFor.get(k),
    soil: { sprite: SOIL_SPRITE, pos: k.vec2(bakedFor.get(k).soil.x, bakedFor.get(k).soil.y), width: bakedFor.get(k).soil.w, height: bakedFor.get(k).soil.h },
    up,
    down,
    stem,
    rows: up.map(p => ({ ...p })),
    held: stem.map(p => ({ ...p })),
    mesh: MeshSink.create(k),
    uv: { x: 0, y: 0 },
    gnawed: isCut ? 1 : 0,
    isCut,
    low: isCut ? 1 : 0,
    v: 0,
    load: 0,
    loadTo: 0,
    shaken: 0,
    time: 0
  }
}

/**
 * Runs it on by a frame.
 * @param {Object} inst - Den root inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  inst.time += dt
  inst.load += (inst.loadTo - inst.load) * Math.min(1, SAG_RATE * dt)
  inst.shaken = Math.max(0, inst.shaken - dt)
  if (inst.isCut && (Math.abs(1 - inst.low) > STILL || Math.abs(inst.v) > STILL)) {
    inst.v += ((1 - inst.low) * PULL - inst.v * SLOW) * dt
    inst.low += inst.v * dt
  }
  layBig(inst)
  layHeld(inst)
}

/**
 * How far the small root is gnawed through; it trembles at a bite.
 * @param {Object} inst - Den root inst
 * @param {number} share - 0 … 1
 */
export function setGnawed(inst, share) {
  inst.gnawed = Math.min(1, share)
}

/**
 * A bite at the small root: both tremble a moment.
 * @param {Object} inst - Den root inst
 * @param {number} time - Seconds
 */
export function shake(inst, time) {
  inst.shaken = time
}

/**
 * The small root gives: the big one comes down.
 * @param {Object} inst - Den root inst
 */
export function cut(inst) {
  inst.gnawed = 1
  inst.isCut = true
}

/**
 * The climber hangs on it (or not).
 * @param {Object} inst - Den root inst
 * @param {boolean} isLoaded
 */
export function setLoad(inst, isLoaded) {
  inst.loadTo = isLoaded ? 1 : 0
}

/**
 * Where it lies come down, from the lip to its end, left to right: what the climber takes hold of.
 * @returns {Array<{x: number, y: number}>} World points
 */
export function bridge() {
  const long = rowsOf(DOWN, Math.round(BIG.long / BRIDGE_STEP))
  return long.filter(p => p.x > BRIDGE_FROM)
}

/**
 * Draws them.
 * @param {Object} inst - Den root inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const last = DOWN[DOWN.length - 1]
  if (view.right < DOWN[0][0] - VIEW_PAD || view.left > last[0] + VIEW_PAD || view.bottom < UP[3][1] - VIEW_PAD || view.top > last[1] + VIEW_PAD) return
  const tex = inst.k.getSprite(SPRITE)?.data?.frames?.[0]?.tex
  if (!tex) return
  MeshSink.clear(inst.mesh)
  addHeld(inst)
  for (let i = 0; i < inst.rows.length; i++) addRow(inst, inst.rows, i, inst.quads.big, BIG.half, i > 0)
  MeshSink.onDraw(inst.mesh, tex)
}

/**
 * Draws what of them lies in the ramp's soil (over it).
 * @param {Object} inst - Den root inst
 * @param {{left: number, right: number, top: number, bottom: number}} view - Visible world rect
 */
export function onDrawSoil(inst, view) {
  const { pos, width, height } = inst.soil
  if (view.right < pos.x || view.left > pos.x + width || view.bottom < pos.y || view.top > pos.y + height) return
  inst.k.drawSprite(inst.soil)
}
//
// The big root's rows as it is now.
//
function layBig(inst) {
  const { up, down, rows, low } = inst
  const last = rows.length - 1
  const trembles = inst.shaken > 0 ? Math.sin(inst.time * TAU * SHAKE_HZ) * SHAKE : 0
  for (let i = 0; i <= last; i++) {
    const free = Math.max(0, i / last - LIP) / (1 - LIP)
    const t = low > 1 ? 1 + (low - 1) * free : low
    const sway = free * free * Math.sin(inst.time * TAU * SWAY_HZ - free)
    const hang = Math.sin(Math.min(1, free) * Math.PI) * inst.load * SAG
    rows[i].x = up[i].x + (down[i].x - up[i].x) * t + sway * SWAY[1] * low
    rows[i].y = up[i].y + (down[i].y - up[i].y) * t + sway * SWAY[0] * (1 - low * HALF) + hang + trembles * i / last
  }
}
//
// The small one's: its top goes with the big one; cut, what is over the
// cut comes to lie along that.
//
function layHeld(inst) {
  const { stem, held, rows } = inst
  const at = HOLD.at * BIG.rows
  const top = rows[Math.round(at)]
  const from = stem[stem.length - 1]
  const last = held.length - 1
  const t = Math.min(1, Math.max(0, inst.low))
  for (let i = 0; i <= last; i++) {
    const share = i / last
    const isLoose = inst.isCut && share > HOLD.bite
    const go = isLoose ? 1 : share * (1 - t)
    const x = stem[i].x + (top.x - from.x) * go
    const y = stem[i].y + (top.y - from.y) * go
    if (!isLoose) {
      held[i].x = x
      held[i].y = y
      continue
    }
    const along = rows[Math.min(rows.length - 1, Math.round(at + (1 - share) * SMALL.long / BIG.long * BIG.rows))]
    held[i].x = x + (along.x - x) * t
    held[i].y = y + (along.y + HOLD.under - y) * t
  }
}
//
// The small one's strip, thinned where it is gnawed; cut, in two, both
// ends gnawed to a point.
//
function addHeld(inst) {
  const last = inst.held.length - 1
  let joins = false
  for (let i = 0; i <= last; i++) {
    const share = i / last
    const near = Math.max(0, 1 - Math.abs(share - HOLD.bite) / HOLD.wide)
    const isEnd = inst.isCut && share <= HOLD.bite && (i + 1) / last > HOLD.bite
    const thin = 1 - near * near * (3 - 2 * near) * inst.gnawed * (inst.isCut ? 1 : HOLD.thin)
    addRow(inst, inst.held, i, inst.quads.small, SMALL.half * thin, joins)
    joins = !isEnd
  }
}
//
// One row of a strip: its two edges, `half` px either side of the line, joined with the row before it.
//
function addRow({ mesh, uv }, rows, i, quad, half, joins) {
  const last = rows.length - 1
  const a = rows[Math.max(0, i - 1)]
  const b = rows[Math.min(last, i + 1)]
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const nx = (b.y - a.y) / long * half
  const ny = -(b.x - a.x) / long * half
  uv.x = quad.x + quad.w * i / last
  uv.y = quad.y
  MeshSink.addPoint(mesh, rows[i].x + nx, rows[i].y + ny, uv, LIT, 1)
  uv.y = quad.y + quad.h
  MeshSink.addPoint(mesh, rows[i].x - nx, rows[i].y - ny, uv, LIT, 1)
  joins && MeshSink.joinRows(mesh, 2)
}
//
// A smooth line through points as `count` + 1 rows evenly far apart along it.
//
function rowsOf(points, count) {
  const fine = []
  for (let i = 0; i < points.length - 1; i++) {
    for (let n = 0; n < FINE; n++) fine.push(bendAt(points, i, n / FINE))
  }
  const end = points[points.length - 1]
  fine.push({ x: end[0], y: end[1] })
  const far = [0]
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].y - fine[i - 1].y))
  const long = far[far.length - 1]
  let at = 0
  return Array.from({ length: count + 1 }, (_, i) => {
    const s = long * i / count
    while (at < fine.length - 2 && far[at + 1] < s) at++
    const t = Math.min(1, (s - far[at]) / (far[at + 1] - far[at]))
    return { x: fine[at].x + (fine[at + 1].x - fine[at].x) * t, y: fine[at].y + (fine[at + 1].y - fine[at].y) * t }
  })
}
function bendAt(points, i, t) {
  const at = n => points[Math.max(0, Math.min(points.length - 1, n))]
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
  const [x, y] = [0, 1].map(n => HALF * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))
  return { x, y }
}
//
// Both strips on one sheet, grained: where each lies on it (shares of it).
//
function bake(k) {
  const canvas = document.createElement('canvas')
  const w = BIG.long * SCALE
  const h = (BIG.half + SMALL.half) * 2 * SCALE
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const rng = createSeededRandom(SEED)
  paintStrip(ctx, rng, BIG, 0)
  paintStrip(ctx, rng, SMALL, BIG.half * 2 * SCALE)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
  const quad = (spec, top) => ({ x: 0, y: top * SCALE / h, w: spec.long * SCALE / w, h: spec.half * 2 * SCALE / h })
  return { big: quad(BIG, 0), small: quad(SMALL, BIG.half * 2), soil: bakeSoil(k) }
}
//
// What lies in the soil (GRIPS), grained: its place in the world.
//
function bakeSoil(k) {
  const rng = createSeededRandom(SOIL_SEED)
  const ramp = Layout.PLATFORMS.find(p => p.id === Layout.RAMP.id)
  const isIn = (x, y) => y > Platform.surfaceAt(ramp, x) + GRIP_IN && y < Surface.slabEndAt(ramp, x) - GRIP_IN
  const taken = new Map()
  const lines = GRIPS.map(({ way, from, to }) => {
    const line = RootNet.growLine(rng, way, () => true)
    RootNet.widen(line, from, to)
    Growth.thicken(rng, line, SWELL, from)
    return line
  })
  const limbs = lines.flatMap(line => Growth.sprout(rng, line, isIn, GRIP_LIMBS, taken))
  const box = RootNet.boxOf([...lines, ...limbs], SOIL_PAD)
  const at = { x: box.x1, y: box.y1, w: box.x2 - box.x1, h: box.y2 - box.y1 }
  const canvas = document.createElement('canvas')
  canvas.width = at.w * SCALE
  canvas.height = at.h * SCALE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(SCALE, SCALE)
  Growth.paint(ctx, { limbs, lines, necks: [] }, barkInks(), at.x, at.y)
  ctx.globalCompositeOperation = 'destination-out'
  FADES.forEach(fade => fadeIn(ctx, fade, at))
  applyForestFilmGrainToCanvas(canvas, SOIL_SEED)
  k.loadSprite(SOIL_SPRITE, canvas, { singular: true, filter: 'linear' })
  return at
}
//
// Rubs a line's top out, less and less the farther down (FADES).
//
function fadeIn(ctx, { x, half, from, to }, at) {
  const shade = ctx.createLinearGradient(0, from - at.y, 0, to - at.y)
  shade.addColorStop(0, RUBBED)
  shade.addColorStop(1, LEFT)
  ctx.fillStyle = shade
  ctx.fillRect(x - half - at.x, 0, half * 2, to - at.y)
}
function barkInks() {
  return { ...CAVE_CFG.creature, ...CAVE_CFG.soilRoot, neck: RootNet.NECK }
}
//
// One strip: its line along the strip's middle, wavering, thick to thin,
// its side roots kept off the strip's edges.
//
function paintStrip(ctx, rng, spec, top) {
  const canvas = document.createElement('canvas')
  canvas.width = spec.long * SCALE
  canvas.height = spec.half * 2 * SCALE
  const own = canvas.getContext('2d', { willReadFrequently: true })
  own.scale(SCALE, SCALE)
  const count = Math.round(spec.long / STEP)
  const turn = rng() * TAU
  const line = Array.from({ length: count + 1 }, (_, i) => ({ x: PAD + (spec.long - PAD * 2) * i / count, y: spec.half + WAVER * Math.sin(turn + i * HALF) * Math.sin(i * HALF * HALF), s: spec.long * i / count, w: 0 }))
  RootNet.widen(line, spec.from, spec.to)
  Growth.thicken(rng, line, SWELL)
  const isIn = (x, y) => x > RIM && x < spec.long - RIM && y > RIM && y < spec.half * 2 - RIM
  const limbs = Growth.sprout(rng, line, isIn, spec.limbs, new Map())
  Growth.paint(own, { limbs, lines: [line], necks: [] }, barkInks(), 0, 0)
  ctx.drawImage(canvas, 0, top)
  canvas.width = 0
  canvas.height = 0
}
