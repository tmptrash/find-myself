import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as UpperFish from '../components/cave-upper-fish.js'
import * as Atlas from './cave-atlas.js'
import * as Channels from './cave-channels.js'
import { FISH_TYPES, paintFishAtlas } from './cave-fish-paint.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
//
// The lake in the ceiling's soil over the chamber's right end
// (Layout.UPPER_LAKE), seen cut away from the side between its two steep
// banks: the shared water (components/water.js) in the big lake's colours
// (clearer: CAVE_CFG.water.upperTune), filling its room from its surface —
// SURFACE_UP px over the world's top, out of sight — down to its bed
// (BED_OVERLAP px into the soil); and what lies in it, drawn under the
// soil (onDrawBed: only the room cut out of the ceiling shows it):
// sand drifted over its bed (CAVE_CFG.colors.upperSand) — SAND_H px deep
// over it, drifts swelling SAND_DRIFT px more every SAND_DRIFT_LEN px,
// rippled SAND_RIPPLE px every SAND_RIPPLE_LEN px, none where the bed is
// steeper than SAND_STEEP (its slope read SAND_SLOPE_DX px either side),
// on down SAND_UNDER px into the soil; its crest lit SAND_RIM px thick,
// SAND_GRAINS dark and light grains a px of its length speckled over it —,
// STONES of the ground's rocks and PEBBLES smaller ones half sunk into
// that sand (STONE_H..+RANGE and PEBBLE_H..+RANGE px tall, STONE_SINK of
// them in it, kept STONE_CLEAR px off its left bank and BANK_CLEAR px off
// its right one), the big lake's swaying algae rooted in it, and FISH small
// fish of the big lake's kinds (FISH_LEN px long; their pictures cut from
// the big lake's, baked at FISH_BAKE over that size and grained), swimming
// as the big lake's do (cave-upper-fish.js) where the water is FISH_ROOM
// px deep at least between FISH_TOP px under the world's top and
// FISH_BED_CLEAR px over the sand. Its pictures are baked once per live k.
// Its water seeps down through the soil under it in channels
// (cave-channels.js), drawn over that soil (onDrawChannels; nothing of them
// out of the soil, nor in the wet band under its bed: they come out of
// the foot of it): their walls dark (the water's darkest shade), the
// water in them its own colour CHANNEL_RIM px a side in.
//
const COLORS = CAVE_CFG.water
const WATER_KEY = 'cave0-upper-lake'
const SURFACE_UP = 70
const BED_OVERLAP = 12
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
const BANK_CLEAR = 40
const STONE_SPRITE = 'cave0-upper-lake-bed-v2'
const STONE_GRAIN_SEED = 7710
const CHANNEL_SPRITE = 'cave0-upper-lake-channels-v1'
const CHANNEL_GRAIN_SEED = 7730
const CHANNEL_RIM = 0.9
const CHANNEL_PAD = 4
const RGBA = 4
const ALPHA = 3
const FISH = 3
const FISH_LEN = 36
const FISH_BAKE = 2
const FISH_SPRITE = 'cave0-upper-fish-v1'
const FISH_GRAIN_SEED = 7720
const FISH_TOP = 26
const FISH_BED_CLEAR = 22
const FISH_ROOM = 12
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
  for (let x = lake.x1; x <= lake.x2; x++) {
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
  const algae = Lake.createAlgaeField(k, { paint: COLORS.paint, x1: lake.x1 + STONE_CLEAR, x2: lake.x2 - BANK_CLEAR, surfaceY, bedAt: sandTop })
  const bounds = fishBounds()
  const fish = Array.from({ length: FISH }, (_, i) => UpperFish.create({
    k,
    rng,
    x: bounds.x1 + rng() * (bounds.x2 - bounds.x1),
    y: bounds.top,
    len: FISH_LEN,
    look: look.fish[FISH_TYPES[i % FISH_TYPES.length]],
    bounds
  }))
  return { k, water, algae, look, fish }
}

/**
 * Swims its fish on.
 * @param {Object} inst - Upper lake instance
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.fish.forEach(fish => UpperFish.onUpdate(fish, dt))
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
  inst.fish.forEach(UpperFish.onDraw)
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
  const box = { x1: lake.x1, y1: 0, x2: lake.x2, y2: Math.ceil(Math.max(...lake.bed.map(([, y]) => y))) + STONE_H + STONE_H_RANGE }
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const ctx = canvas.getContext('2d')
  ctx.translate(-box.x1, -box.y1)
  paintSand(ctx, rng)
  for (let i = 0; i < STONES + PEBBLES; i++) {
    const x = lake.x1 + STONE_CLEAR + rng() * (lake.x2 - BANK_CLEAR - lake.x1 - STONE_CLEAR)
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
  for (let x = lake.x1; x <= lake.x2; x += SAND_STEP) tops.push({ x, y: sandTop(x) })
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
  const grains = Math.round((lake.x2 - lake.x1) * SAND_GRAINS)
  for (let i = 0; i < grains; i++) {
    const x = lake.x1 + rng() * (lake.x2 - lake.x1)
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
// all of it outside the soil, or over the foot of the wet band the water
// leaves on the soil under its bed (BED_OVERLAP), cleared.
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
    for (let x = 0; x < w; x++) Surface.isSoil(box.x1 + x, box.y1 + y) && box.y1 + y >= Layout.upperBedAt(box.x1 + x) + BED_OVERLAP || (image.data[(y * w + x) * RGBA + ALPHA] = 0)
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
//
// The water the fish swim in: where it is FISH_ROOM px deep at least
// between FISH_TOP and FISH_BED_CLEAR over the sand (a fish's length in
// from there).
//
function fishBounds() {
  const lake = Layout.UPPER_LAKE
  const floorAt = x => sandTop(x) - FISH_BED_CLEAR
  const deep = x => floorAt(x) - FISH_TOP >= FISH_ROOM
  let x1 = lake.x1
  while (x1 < lake.x2 && !deep(x1)) x1++
  let x2 = lake.x2
  while (x2 > x1 && !deep(x2)) x2--
  return { x1: x1 + FISH_LEN, x2: x2 - FISH_LEN, top: FISH_TOP, floorAt }
}
