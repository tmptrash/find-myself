import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import * as Channels from './cave-channels.js'
import { FISH_TYPES, paintFishAtlas } from './cave-fish-paint.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
//
// The lake in the ceiling's soil over the chamber's right end
// (Layout.UPPER_LAKE), seen cut away from the side: the shared water
// (components/water.js) in the big lake's colours (clearer:
// CAVE_CFG.water.upperTune), filling its room from
// its surface — SURFACE_UP px over the world's top, out of sight — down to
// its bed (BED_OVERLAP px into the soil); and what lies in it, drawn under
// the soil (onDrawBed: only the room cut out of the ceiling shows it):
// sand drifted over its bed (CAVE_CFG.colors.upperSand) — SAND_H px deep
// over it, drifts swelling SAND_DRIFT px more every SAND_DRIFT_LEN px,
// rippled SAND_RIPPLE px every SAND_RIPPLE_LEN px, none where the bed is
// steeper than SAND_STEEP (its slope read SAND_SLOPE_DX px either side),
// on down SAND_UNDER px into the soil; its crest lit SAND_RIM px thick,
// SAND_GRAINS dark and light grains a px of its length speckled over it —,
// STONES of the ground's rocks and PEBBLES smaller ones half sunk into
// that sand (STONE_H..+RANGE and PEBBLE_H..+RANGE px tall, STONE_SINK of
// them in it, kept STONE_CLEAR px off its bank), the big lake's swaying
// algae rooted in it, and FISH small fish of the big lake's kinds
// (FISH_LEN px long; their pictures cut from the big lake's, baked at
// FISH_BAKE over that size and grained), each swimming level across the
// lake at its own depth and pace (FISH_SPEED..+RANGE px/s, bobbing
// FISH_BOB px at FISH_BOB_HZ) from its bank — turning where the bed ahead
// rises to it — out past the world's right edge (FISH_OUT px) and back after
// FISH_AWAY..+RANGE s out of sight, at a new depth (FISH_TOP px under the
// world's top at the least, FISH_BED_CLEAR px over the bed). A fish wags
// its tail as the big lake's do, its head held steady: its tail beats
// FISH_BEAT_HZ times a second (FISH_BEAT_PER_SPEED more per px/s of its
// pace); from FISH_WAG_FROM of its length back its body bends in a wave
// running back along it (FISH_WAG_LAG rad behind by its tail's end), up
// to FISH_WAG px off its line there; its tail fan (from FISH_FAN_FROM of
// its length) swings toward the eye and away, seen from the side growing
// shorter by up to FISH_FAN_SQUEEZE of it twice a beat. It is drawn in
// FISH_STRIPS upright slices of its picture along that bent line (each
// FISH_STRIP_OVERLAP px wider than its share: no seam shows). Its
// pictures are baked once per live k.
// Its water seeps down through the soil under it in channels
// (cave-channels.js), drawn over that soil (onDrawChannels; their tips run
// up under its water; nothing of them out of the soil): their walls dark
// (the water's darkest shade), the water in them its own colour
// CHANNEL_RIM px a side in.
//
const COLORS = CAVE_CFG.water
const WATER_KEY = 'cave0-upper-lake'
const SURFACE_UP = 70
const BED_OVERLAP = 4
const SEED = 7700
const SAND = CAVE_CFG.colors.upperSand
const SAND_H = 9
const SAND_DRIFT = 4
const SAND_DRIFT_LEN = 170
const SAND_RIPPLE = 1.2
const SAND_RIPPLE_LEN = 14
const SAND_STEEP = 1.2
const SAND_SLOPE_DX = 6
const SAND_UNDER = 6
const SAND_RIM = 1.5
const SAND_GRAINS = 0.6
const SAND_STEP = 2
const STONES = 14
const STONE_H = 9
const STONE_H_RANGE = 12
const PEBBLES = 26
const PEBBLE_H = 4
const PEBBLE_H_RANGE = 3
const STONE_SINK = 0.35
const STONE_CLEAR = 90
const STONE_SPRITE = 'cave0-upper-lake-bed-v2'
const STONE_GRAIN_SEED = 7710
const CHANNEL_SPRITE = 'cave0-upper-lake-channels-v1'
const CHANNEL_GRAIN_SEED = 7730
const CHANNEL_RIM = 0.9
const CHANNEL_PAD = 4
const RGBA = 4
const ALPHA = 3
const FISH = 3
const FISH_LEN = 30
const FISH_BAKE = 2
const FISH_SPRITE = 'cave0-upper-fish-v1'
const FISH_GRAIN_SEED = 7720
const FISH_SPEED = 14
const FISH_SPEED_RANGE = 16
const FISH_BOB = 3
const FISH_BOB_HZ = 0.35
const FISH_BEAT_HZ = 1.4
const FISH_BEAT_PER_SPEED = 0.04
const FISH_WAG_FROM = 0.35
const FISH_WAG = 1.1
const FISH_WAG_LAG = 2.4
const FISH_FAN_FROM = 0.72
const FISH_FAN_SQUEEZE = 0.22
const FISH_STRIPS = 10
const FISH_STRIP_OVERLAP = 0.8
const FISH_OUT = 120
const FISH_AWAY = 4
const FISH_AWAY_RANGE = 10
const FISH_TOP = 26
const FISH_BED_CLEAR = 22
const DEG = 180 / Math.PI
const TAU = Math.PI * 2
const HALF = 0.5
const bakedFor = new WeakMap()

/**
 * The upper lake on this k: its water, its bed's stones and algae, its
 * fish.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Upper lake instance
 */
export function create(k) {
  const lake = Layout.UPPER_LAKE
  const surfaceY = -SURFACE_UP
  const columns = []
  for (let x = lake.x1; x <= Layout.WORLD_W; x++) {
    const bed = Layout.upperBedAt(x)
    bed > surfaceY && columns.push({ x, top: surfaceY, y: bed + BED_OVERLAP })
  }
  const water = Water.create({
    k,
    key: WATER_KEY,
    columns,
    surfaceY,
    waveX1: columns[0].x,
    waveX2: columns[columns.length - 1].x + 1,
    palette: { water: COLORS.water, paint: COLORS.paint },
    tune: COLORS.upperTune
  })
  const rng = createSeededRandom(SEED)
  const look = bakedFor.get(k) ?? bake(k, rng)
  bakedFor.set(k, look)
  const algae = Lake.createAlgaeField(k, { paint: COLORS.paint, x1: lake.x1 + STONE_CLEAR, x2: Layout.WORLD_W, surfaceY, bedAt: sandTop })
  const fish = Array.from({ length: FISH }, (_, i) => newFish(rng, i))
  const quads = Array.from({ length: FISH_STRIPS }, (_, i) => k.quad(1 - (i + 1) / FISH_STRIPS, 0, 1 / FISH_STRIPS, 1))
  const spine = Array.from({ length: FISH_STRIPS + 1 }, () => ({ x: 0, y: 0 }))
  return { k, water, algae, look, fish, rng, t: 0, quads, spine, pos: k.vec2(0, 0) }
}

/**
 * Swims its fish on.
 * @param {Object} inst - Upper lake instance
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.t += dt
  inst.fish.forEach(fish => swim(inst, fish, dt))
}

/**
 * Draws what lies in its water — its stones, its algae, its fish — under
 * the soil (only the room cut out of the ceiling shows them).
 * @param {Object} inst - Upper lake instance
 * @param {{left: number, right: number, top: number}} view - Visible world rect
 */
export function onDrawBed(inst, view) {
  const k = inst.k
  const box = inst.look.box
  if (view.top > box.y2 || view.right < box.x1) return
  k.drawSprite({ sprite: STONE_SPRITE, pos: k.vec2(box.x1, box.y1) })
  Lake.drawAlgaeField(k, inst.algae)
  inst.fish.forEach(fish => fish.away <= 0 && drawFish(inst, fish))
}

/**
 * Draws the channels its water seeps down through, over the soil.
 * @param {Object} inst - Upper lake instance
 * @param {{left: number, right: number, top: number}} view - Visible world rect
 */
export function onDrawChannels(inst, view) {
  const box = inst.look.channels
  view.top < box.y2 && view.right > box.x1 && inst.k.drawSprite({ sprite: CHANNEL_SPRITE, pos: inst.k.vec2(box.x1, box.y1) })
}

/**
 * Draws its water over what lies in it.
 * @param {Object} inst - Upper lake instance
 * @param {{left: number, right: number, top: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  view.top < inst.look.box.y2 && Water.onDraw(inst.water, view)
}
//
// The bed's sand and stones (one picture over the lake's span) and the
// fish's pictures, baked on this k.
//
function bake(k, rng) {
  const lake = Layout.UPPER_LAKE
  const box = { x1: lake.x1, y1: 0, x2: Layout.WORLD_W, y2: Math.ceil(Math.max(...lake.bed.map(([, y]) => y))) + STONE_H + STONE_H_RANGE }
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const ctx = canvas.getContext('2d')
  ctx.translate(-box.x1, -box.y1)
  paintSand(ctx, rng)
  for (let i = 0; i < STONES + PEBBLES; i++) {
    const x = lake.x1 + STONE_CLEAR + rng() * (Layout.WORLD_W - lake.x1 - STONE_CLEAR)
    const h = i < STONES ? STONE_H + rng() * STONE_H_RANGE : PEBBLE_H + rng() * PEBBLE_H_RANGE
    Atlas.drawPiece(ctx, Atlas.GROUND_ROCKS[Math.floor(rng() * Atlas.GROUND_ROCKS.length)], x, sandTop(x) + h * STONE_SINK, h, { flip: rng() < HALF })
  }
  applyForestFilmGrainToCanvas(canvas, STONE_GRAIN_SEED)
  k.loadSprite(STONE_SPRITE, canvas, { singular: true, filter: 'linear' })
  const fish = bakeFish(k)
  return { box, fish, channels: bakeChannels(k) }
}
//
// The sand over the bed (see SAND_H): its body down into the soil, its lit
// crest, its grains.
//
function paintSand(ctx, rng) {
  const lake = Layout.UPPER_LAKE
  const tops = []
  for (let x = lake.x1; x <= Layout.WORLD_W; x += SAND_STEP) tops.push({ x, y: sandTop(x) })
  ctx.fillStyle = SAND.sand
  ctx.beginPath()
  tops.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)))
  for (let i = tops.length - 1; i >= 0; i--) ctx.lineTo(tops[i].x, Layout.upperBedAt(tops[i].x) + SAND_UNDER)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = SAND.light
  ctx.lineWidth = SAND_RIM
  ctx.beginPath()
  tops.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y + SAND_RIM * HALF) : ctx.moveTo(pt.x, pt.y + SAND_RIM * HALF)))
  ctx.stroke()
  const grains = Math.round((Layout.WORLD_W - lake.x1) * SAND_GRAINS)
  for (let i = 0; i < grains; i++) {
    const x = lake.x1 + rng() * (Layout.WORLD_W - lake.x1)
    const top = sandTop(x) + SAND_RIM
    const deep = Layout.upperBedAt(x) + SAND_UNDER - top
    ctx.fillStyle = rng() < HALF ? SAND.dark : SAND.light
    deep > 1 && ctx.fillRect(Math.round(x), Math.round(top + rng() * deep), 1, 1)
  }
}
//
// The sand's top at a world X (see SAND_H): the bed where it is too steep
// for any to lie on it.
//
function sandTop(x) {
  const bed = Layout.upperBedAt(x)
  const slope = Math.abs(Layout.upperBedAt(x + SAND_SLOPE_DX) - Layout.upperBedAt(x - SAND_SLOPE_DX)) / (2 * SAND_SLOPE_DX)
  const lies = Math.max(0, 1 - slope / SAND_STEEP)
  const swell = (Math.sin(TAU * x / SAND_DRIFT_LEN) * HALF + HALF) * SAND_DRIFT + Math.sin(TAU * x / SAND_RIPPLE_LEN) * SAND_RIPPLE
  return bed - (SAND_H + swell) * lies
}
//
// The water down the channels (one picture over all of them): each piece
// and fork filled dark, then its water inside, CHANNEL_RIM px a side in;
// all of it outside the soil cleared.
//
function bakeChannels(k) {
  const box = Channels.boxOf(CHANNEL_PAD)
  const { pieces, joints } = Channels.get()
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const ctx = canvas.getContext('2d')
  ctx.translate(-box.x1, -box.y1)
  ;[[0, COLORS.paint.depthDark], [CHANNEL_RIM, COLORS.water]].forEach(([shrink, color]) => {
    ctx.fillStyle = color
    pieces.forEach(piece => fillPoly(ctx, Channels.outlineOf(piece, shrink)))
    joints.forEach(joint => fillPoly(ctx, Channels.roundOf(joint, shrink)))
  })
  keepInSoil(ctx, box)
  applyForestFilmGrainToCanvas(canvas, CHANNEL_GRAIN_SEED)
  k.loadSprite(CHANNEL_SPRITE, canvas, { singular: true, filter: 'linear' })
  return box
}
function keepInSoil(ctx, box) {
  const w = box.x2 - box.x1
  const h = box.y2 - box.y1
  const image = ctx.getImageData(0, 0, w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) Surface.isSoil(box.x1 + x, box.y1 + y) || (image.data[(y * w + x) * RGBA + ALPHA] = 0)
  }
  ctx.putImageData(image, 0, 0)
}
function fillPoly(ctx, pts) {
  ctx.beginPath()
  pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)))
  ctx.closePath()
  ctx.fill()
}
//
// Every kind's picture cut from the big lake's fish, FISH_LEN px long (at
// FISH_BAKE over that); its drawn height kept with it.
//
function bakeFish(k) {
  const { canvas, parts } = paintFishAtlas()
  return Object.fromEntries(FISH_TYPES.map((type, i) => {
    const part = parts[`${type}.body`]
    const scale = FISH_LEN * FISH_BAKE / part.w
    const pic = document.createElement('canvas')
    pic.width = Math.round(part.w * scale)
    pic.height = Math.round(part.h * scale)
    pic.getContext('2d').drawImage(canvas, part.x, part.y, part.w, part.h, 0, 0, pic.width, pic.height)
    applyForestFilmGrainToCanvas(pic, FISH_GRAIN_SEED + i)
    k.loadSprite(`${FISH_SPRITE}-${type}`, pic, { singular: true, filter: 'linear' })
    return [type, { sprite: `${FISH_SPRITE}-${type}`, h: pic.height / FISH_BAKE }]
  }))
}
function newFish(rng, i) {
  const lake = Layout.UPPER_LAKE
  const fish = { type: FISH_TYPES[i % FISH_TYPES.length], x: lake.x1 + STONE_CLEAR + rng() * (Layout.WORLD_W - lake.x1 - STONE_CLEAR), y: 0, dir: rng() < HALF ? -1 : 1, speed: FISH_SPEED + rng() * FISH_SPEED_RANGE, phase: rng() * TAU, beat: rng() * TAU, away: 0 }
  fish.y = depthOf(rng)
  return fish
}
//
// A depth to swim at: between FISH_TOP and FISH_BED_CLEAR over the
// lake's deepest bed.
//
function depthOf(rng) {
  const deepest = Math.max(...Layout.UPPER_LAKE.bed.map(([, y]) => y))
  return FISH_TOP + rng() * (deepest - FISH_BED_CLEAR - FISH_TOP)
}
function swim(inst, fish, dt) {
  if (fish.away > 0) {
    fish.away -= dt
    fish.away <= 0 && comeBack(inst, fish)
    return
  }
  fish.x += fish.dir * fish.speed * dt
  fish.beat = (fish.beat + (FISH_BEAT_HZ + FISH_BEAT_PER_SPEED * fish.speed) * TAU * dt) % TAU
  const ahead = Layout.upperBedAt(fish.x + fish.dir * FISH_LEN) - FISH_BED_CLEAR
  fish.dir < 0 && ahead < fish.y && (fish.dir = 1)
  fish.dir > 0 && fish.x > Layout.WORLD_W + FISH_OUT && (fish.away = FISH_AWAY + inst.rng() * FISH_AWAY_RANGE)
}
//
// Back from out of sight: in again over the world's right edge, at a new
// depth, swimming left.
//
function comeBack(inst, fish) {
  fish.away = 0
  fish.dir = -1
  fish.x = Layout.WORLD_W + FISH_OUT
  fish.y = depthOf(inst.rng)
}
//
// A fish along its line bent by its beat (see FISH_WAG): its spine's
// points from its head back, each slice of its picture laid between two
// of them.
//
function drawFish(inst, fish) {
  const k = inst.k
  const look = inst.look.fish[fish.type]
  const y = fish.y + Math.sin(inst.t * FISH_BOB_HZ * TAU + fish.phase) * FISH_BOB
  const piece = FISH_LEN / FISH_STRIPS
  const spine = inst.spine
  let along = FISH_LEN * HALF
  spine.forEach((pt, i) => {
    i > 0 && (along -= piece * squeezeAt(fish, (i - HALF) / FISH_STRIPS))
    pt.x = fish.x + fish.dir * along
    pt.y = y + wagAt(fish, i / FISH_STRIPS)
  })
  inst.quads.forEach((quad, i) => {
    const a = spine[i]
    const b = spine[i + 1]
    inst.pos.x = (a.x + b.x) * HALF
    inst.pos.y = (a.y + b.y) * HALF
    k.drawSprite({
      sprite: look.sprite,
      quad,
      pos: inst.pos,
      anchor: 'center',
      width: Math.abs(b.x - a.x) + FISH_STRIP_OVERLAP,
      height: look.h,
      angle: Math.atan((b.y - a.y) / (b.x - a.x)) * DEG,
      flipX: fish.dir < 0
    })
  })
}
//
// How far off its line the fish's body is `u` of its length back from its
// head (see FISH_WAG_FROM).
//
function wagAt(fish, u) {
  if (u <= FISH_WAG_FROM) return 0
  const s = (u - FISH_WAG_FROM) / (1 - FISH_WAG_FROM)
  return FISH_WAG * s * s * Math.sin(fish.beat - s * FISH_WAG_LAG)
}
//
// How much of its length a slice `u` of it back from its head shows, its
// tail fan swung toward the eye or away (see FISH_FAN_FROM).
//
function squeezeAt(fish, u) {
  if (u <= FISH_FAN_FROM) return 1
  const s = (u - FISH_FAN_FROM) / (1 - FISH_FAN_FROM)
  const swing = Math.sin(fish.beat - FISH_WAG_LAG)
  return 1 - FISH_FAN_SQUEEZE * s * swing * swing
}
