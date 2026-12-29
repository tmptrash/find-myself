import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as BentPlant from '../../../utils/bent-plant.js'
import { getRGB } from '../../../utils/helper.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as CaveGlow from '../utils/cave-glow.js'
import * as Ground from '../utils/cave-ground.js'
import * as Layout from '../utils/cave-layout.js'
//
// A cluster of glowing mushrooms (Layout.GLOW_SHROOMS: on the prong, at
// the corridor's end, all through the depths): one of the plants
// sheets' clusters that shine (its `look`), `h` px tall, standing on its
// platform's soil as drawn (Ground.topAt) — its caps as drawn over the
// soil's highest point under it, the lower STEM_ZONE of it drawn out down
// to the soil under every column of it (SINK px into it): on a slope its
// stems reach down to the ground under each, longer on the low side, its
// caps level — none of it over a gap. The stems and the grass at their feet
// end each at a height of its own in the picture (rootsOf: the lowest
// painted px, as solid as INK, of a column and of those within ROOT_NEAR px
// of it, no higher than ROOT_ZONE of it: over that are the caps): that end is what stands on the soil, not the picture's edge — on a
// slope the empty px under it were drawn out to a hole —, and what lies
// lower is cut off along the soil. Baked once per live k for each spot
// (BAKE_OVER times its size, grained with its own seed, smoothly sampled:
// a texture of its own). A soft glow round their caps (CAP_UP of its
// height over its foot, HALO of its height round, HALO_ALPHA, breathing BREATH of
// that at BREATH_HZ) shows them lit by themselves. They give way to the hero
// and the animals going through them (bent-plant.js; the box they are felt in
// is BOX_IN of the picture's width in from its sides), a little stiffer than
// the plants (SWAY), each cluster its own way (SWAY_SEED and its X), the glow
// going with the caps.
//
const SPRITE = 'cave0-glow-shroom-v3'
const SINK = 3
const STEM_ZONE = 0.28
const ROOT_ZONE = 0.16
const INK = 150
const ROOT_NEAR = 5
const RGBA = 4
const ALPHA = 3
const FOOT_SHADE = 'cc'
const BAKE_OVER = 2
const GRAIN_SEED = 4471
const BOX_IN = 0.12
const SWAY_SEED = 4490
const SWAY = { ...BentPlant.SWAY_IN.AIR, push: 0.104, kick: 0.65 }
const UP = { x: 0, y: -1 }
const WHOLE = { x: 0, y: 0, w: 1, h: 1 }
//
// Where something light may sit on its caps: the top of the picture in each of
// CAP_COLS columns (shares of its width). It dips under it: NUDGE of its pace.
//
const CAP_COLS = [0.3, 0.5, 0.7]
const NUDGE = 0.0016
const CAP_UP = 0.7
const HALO = 0.8
const HALO_ALPHA = 0.32
const BREATH = 0.25
const BREATH_HZ = 0.35
const C = CAVE_CFG.glows
const TAU = Math.PI * 2
const HALF = 0.5
const bakedFor = new WeakMap()

/**
 * A cluster of the mushrooms at a spot (its picture baked on this live k
 * once, standing on the soil under it column by column).
 * @param {Object} k - Kaplay instance
 * @param {{on: string, x: number, h: number, look: string, flip: boolean}} [spot=Layout.GLOW_SHROOM] - Its platform, its X on it, its height (px), its painted piece and whether that is mirrored
 * @returns {Object|null} Glow shroom inst, null before the cave's sheets are in
 */
export function create(k, spot = Layout.GLOW_SHROOM) {
  const art = Atlas.piece(spot.look)
  if (!art) return null
  const src = spot.flip ? mirrored(art) : art
  const floor = Layout.PLATFORMS.find(p => p.id === spot.on)
  const w = src.width * spot.h / src.height
  const x1 = spot.x - w * HALF
  const feet = Array.from({ length: Math.ceil(w * BAKE_OVER) }, (_, i) => footAt(floor, x1 + (i + HALF) / BAKE_OVER))
  const low = Math.max(...feet)
  const high = Math.min(...feet)
  const top = high - spot.h
  const sprite = `${SPRITE}-${spot.on}-${spot.x}`
  bakedFor.get(k)?.has(sprite) || bake(k, sprite, src, feet, top, low, spot.x)
  const caps = bakedFor.get(k).get(sprite).map(cap => ({ x: x1 + cap.x, y: top + cap.y }))
  return {
    k,
    x: spot.x,
    sprite,
    pos: k.vec2(x1, top),
    pic: { x: x1, y: top, w, h: low - top, quad: WHOLE, root: { x: spot.x, y: high }, dir: UP },
    tall: spot.h,
    caps,
    box: { x1: x1 + w * BOX_IN, y1: top, x2: x1 + w * (1 - BOX_IN), y2: low },
    spring: BentPlant.createSpring(),
    sway: BentPlant.varied(createSeededRandom(SWAY_SEED + spot.x), SWAY, spot.h),
    mesh: BentPlant.createMesh(k, sprite),
    capY: high - spot.h * CAP_UP,
    haloR: spot.h * HALO,
    halo: getRGB(k, C.shroomHalo),
    glow: CaveGlow.create(k)
  }
}

/**
 * Lets those about brush through them.
 * @param {Object} inst - Glow shroom inst
 * @param {Array<Object>} bodies - The hero, the animals (BentPlant.pushOn's)
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, bodies, dt) {
  BentPlant.onUpdate(inst.spring, inst.sway, BentPlant.pushOn(inst.box, bodies), dt)
}

/**
 * Where one of the spots on its caps is now, as it sways.
 * @param {Object} inst - Glow shroom inst
 * @param {{x: number, y: number}} cap - One of inst.caps
 * @param {{x: number, y: number}} out - Written: world point
 */
export function capAt(inst, cap, out) {
  out.x = cap.x + inst.spring.bend * inst.tall * BentPlant.shareAt(Math.max(0, inst.pic.root.y - cap.y) / inst.tall)
  out.y = cap.y
}

/**
 * Something light came down on its caps, or sprang off them.
 * @param {Object} inst - Glow shroom inst
 * @param {number} vx - How fast it went, across (px/s)
 */
export function nudge(inst, vx) {
  BentPlant.kick(inst.spring, vx * NUDGE)
}

/**
 * Draws the mushrooms (in the world, in front of the slug).
 * @param {Object} inst - Glow shroom inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, view) {
  if (isOutOfView(inst, view)) return
  if (inst.spring.bend && BentPlant.draw(inst.mesh, inst.pic, inst.spring.bend)) return
  inst.k.drawSprite({ sprite: inst.sprite, pos: inst.pos, width: inst.pic.w, height: inst.pic.h })
}

/**
 * Draws the glow round their caps (over what stands in front of them).
 * @param {Object} inst - Glow shroom inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawGlow(inst, view) {
  if (isOutOfView(inst, view)) return
  const breath = 1 - BREATH * (HALF + HALF * Math.sin(inst.k.time() * BREATH_HZ * TAU))
  const aside = inst.spring.bend * inst.tall * BentPlant.shareAt(CAP_UP)
  CaveGlow.drawGlow(inst.k, inst.x + aside, inst.capY, inst.haloR, inst.halo, HALO_ALPHA * breath)
}
//
// Its glow reaches farthest, by a sway more to either side.
//
function isOutOfView({ x, capY, haloR, tall }, view) {
  const reach = haloR + tall
  return x < view.left - reach || x > view.right + reach || capY < view.top - reach || capY > view.bottom + reach
}
function mirrored(art) {
  const canvas = document.createElement('canvas')
  canvas.width = art.width
  canvas.height = art.height
  const ctx = canvas.getContext('2d')
  ctx.translate(art.width, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(art, 0, 0)
  return canvas
}
//
// Where a column of it stands (world Y): the soil's top under its X, SINK
// px into it.
//
function footAt(floor, x) {
  return Ground.topAt(floor, x) + SINK
}
//
// Its picture, BAKE_OVER times finer (`feet`: one a baked column, world
// Y; `top` its caps' top, `low` the lowest foot): every column's upper
// part as it is, its lower STEM_ZONE drawn out down to its own foot;
// grained, loaded on this k once.
//
function bake(k, sprite, src, feet, top, low, seed) {
  const canvas = document.createElement('canvas')
  canvas.width = feet.length
  canvas.height = Math.ceil((low - top) * BAKE_OVER)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const h = (Math.min(...feet) - top) * BAKE_OVER
  const capH = h * (1 - STEM_ZONE)
  const srcCap = src.height * (1 - STEM_ZONE)
  const step = src.width / feet.length
  const roots = rootsOf(src)
  for (let i = 0; i < feet.length; i++) {
    const foot = (feet[i] - top) * BAKE_OVER
    const root = roots[Math.min(roots.length - 1, Math.floor((i + HALF) * step))]
    ctx.drawImage(src, i * step, 0, step, srcCap, i, 0, 1, capH)
    ctx.drawImage(src, i * step, srcCap, step, root - srcCap, i, capH, 1, foot - capH)
  }
  shadeFoot(ctx, capH)
  const caps = capsOf(ctx)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + seed)
  k.loadSprite(sprite, canvas, { singular: true, filter: 'linear' })
  bakedFor.has(k) || bakedFor.set(k, new Map())
  bakedFor.get(k).set(sprite, caps)
}
//
// The tops of its caps on the picture just painted (see CAP_COLS), px of the
// world from its corner.
//
function capsOf(ctx) {
  const { width, height } = ctx.canvas
  return CAP_COLS.map(share => {
    const x = Math.round(width * share)
    const { data } = ctx.getImageData(x, 0, 1, height)
    let y = 0
    while (y < height - 1 && data[y * RGBA + ALPHA] < INK) y++
    return { x: x / BAKE_OVER, y: y / BAKE_OVER }
  })
}
//
// Its leaves at the foot do not shine: from the caps' lower edge (`from`)
// down they sink into the soil's shade (FOOT_SHADE: hex alpha at the foot).
//
function shadeFoot(ctx, from) {
  const { width, height } = ctx.canvas
  const top = from * HALF
  const shade = ctx.createLinearGradient(0, top, 0, height)
  shade.addColorStop(0, `${CAVE_CFG.earth.shade}00`)
  shade.addColorStop(1, `${CAVE_CFG.earth.shade}${FOOT_SHADE}`)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = shade
  ctx.fillRect(0, top, width, height - top)
}
//
// Where each column of the picture ends in the soil (px down it): the
// highest of the painted ends in its ROOT_ZONE within ROOT_NEAR px, the
// picture's edge where there is none.
//
function rootsOf(src) {
  const from = Math.ceil(src.height * (1 - ROOT_ZONE))
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = src.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(src, 0, 0)
  const { data } = ctx.getImageData(0, 0, src.width, src.height)
  const ends = Array.from({ length: src.width }, (_, x) => endOf(data, src.width, src.height, x, from))
  return ends.map((_, x) => Math.min(src.height, ...ends.slice(Math.max(0, x - ROOT_NEAR), x + ROOT_NEAR + 1)))
}
function endOf(data, w, h, x, from) {
  for (let y = h - 1; y > from; y--) if (data[(y * w + x) * RGBA + ALPHA] >= INK) return y + 1
  return Infinity
}
