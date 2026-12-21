import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as UpperFish from '../components/cave-upper-fish.js'
import { getRGB } from '../../../utils/helper.js'
import { noise1 } from '../../../utils/value-noise.js'
import * as Atlas from './cave-atlas.js'
import * as Channels from './cave-channels.js'
import * as CaveGlow from './cave-glow.js'
import { FISH_TYPES, paintFishAtlas } from './cave-fish-paint.js'
import * as Layout from './cave-layout.js'
import * as Sand from './cave-sand.js'
import * as Surface from './cave-surface.js'
//
// The lake in the ceiling's soil over the chamber's right end
// (Layout.UPPER_LAKE), seen cut away from the side between its two steep
// banks: the shared water (components/water.js) in the big lake's colours
// (clearer: CAVE_CFG.water.upperTune), filling its room from its surface —
// SURFACE_UP px over the world's top, out of sight — down to its bed
// (BED_OVERLAP px into the soil); and what lies in it, drawn under the
// soil (onDrawBed: only the room cut out of the ceiling shows it):
// sand drifted over its bed (cave-sand.js, of SAND_LOOK: its depth, its
// drifts and ripples, the steepest bed it lies on),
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
// water in them CHANNEL_RIM px a side in the lake's own as it shows
// (COLORS.channel).
//
const COLORS = CAVE_CFG.water
const WATER_KEY = 'cave0-upper-lake'
const SURFACE_UP = 70
const BED_OVERLAP = 12
//
// The wet band its water leaves on the soil under its bed (BED_OVERLAP px
// deep), painted with the channels in their water's colour
// (COLORS.channel: band, channels and drops one colour) — under the sand
// (where it lies SAND_LEAST px deep at least, and slanting down past its
// ends) filled with sand, so the sand lies on the soil, not over a strip
// of water —, its water drawn over it down to its foot; the band ends
// ragged: its foot as much
// as RAG px higher or lower, by noise RAG_LEN px a wave (and RAG_FINE of
// it RAG_FINE_LEN px a wave over that). The channels come right out of
// that foot (painted under the band: no seam of soil between).
//
const RAG = 6
const RAG_LEN = 22
const RAG_FINE = 0.8
const RAG_FINE_LEN = 3.5
const RAG_SEED = 7741
const RAG_FINE_SEED = 7742
const SAND_LEAST = 1
const SAND_GRAINS = 0.05
const SEED = 7700
const SAND_LOOK = { h: 9, drift: 4, driftLen: 170, ripple: 1.2, rippleLen: 14, steep: 1.2 }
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
const HALF = 0.5
//
// Its algae glow: each blade in a soft glow of its own
// light at its middle (ALGAE_GLOW_R px round, ALGAE_GLOW_ALPHA; many
// together make a clump's glow), breathing ALGAE_BREATH of that at
// ALGAE_HZ, each in its own time (its phase).
//
const ALGAE_GLOW_R = 26
const ALGAE_GLOW_ALPHA = 0.11
const ALGAE_BREATH = 0.35
const ALGAE_HZ = 0.22
const TAU = Math.PI * 2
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
    bed > surfaceY && columns.push({ x, top: surfaceY, y: wetFoot(x) })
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
  CaveGlow.create(k)
  return { k, water, algae, look, fish, glowColor: getRGB(k, CAVE_CFG.glows.algae) }
}

/**
 * Draws its algae's glow.
 * @param {Object} inst - Upper lake instance
 */
export function onDrawGlow(inst) {
  const t = inst.k.time() * ALGAE_HZ * TAU
  const blades = inst.algae.blades
  for (let i = 0; i < blades.length; i++) {
    const mid = blades[i].spine[Math.floor(blades[i].spine.length * HALF)]
    const breath = 1 - ALGAE_BREATH * (HALF + HALF * Math.sin(t + blades[i].phase))
    CaveGlow.drawGlow(inst.k, mid.x, mid.y, ALGAE_GLOW_R, inst.glowColor, ALGAE_GLOW_ALPHA * breath)
  }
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
  Sand.paint(ctx, rng, SAND_LOOK, Layout.upperBedAt, lake.x1, lake.x2)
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
// The channels' picture's box grown to hold the wet band under the bed.
//
function withBand(box) {
  const lake = Layout.UPPER_LAKE
  let y1 = box.y1
  let y2 = box.y2
  for (let x = lake.x1; x <= lake.x2; x++) {
    y1 = Math.min(y1, Math.floor(Layout.upperBedAt(x)))
    y2 = Math.max(y2, Math.ceil(wetFoot(x)))
  }
  return { x1: Math.min(box.x1, lake.x1), y1, x2: Math.max(box.x2, lake.x2 + 1), y2 }
}
//
// The wet band under the bed (see RAG), a px column at a time — grown
// `grow` px past its foot (and past its neighbours' feet: the sides of
// its ragged steps too) for its contour.
//
function paintBand(ctx, grow, color) {
  const lake = Layout.UPPER_LAKE
  ctx.fillStyle = color
  for (let x = lake.x1; x <= lake.x2; x++) {
    const bed = Layout.upperBedAt(x)
    const foot = grow > 0 ? Math.max(wetFoot(x - 1), wetFoot(x), wetFoot(x + 1)) : wetFoot(x)
    ctx.fillRect(x, bed, 1, foot + grow - bed)
  }
}
//
// The sand in the wet band: from the bed down to the band's foot where
// sand lies over it, past its ends sloping down to the foot, speckled with
// grains as the rest of it is.
//
function paintBandSand(ctx) {
  const lake = Layout.UPPER_LAKE
  const { sand, dark, light } = CAVE_CFG.colors.sand
  const rng = createSeededRandom(SEED)
  const isSandy = x => Layout.upperBedAt(x) - sandTop(x) >= SAND_LEAST
  let x1 = lake.x1
  while (!isSandy(x1)) x1++
  let x2 = lake.x2
  while (!isSandy(x2)) x2--
  for (let x = lake.x1; x <= lake.x2; x++) {
    const top = Math.floor(Layout.upperBedAt(x) + Math.max(0, x1 - x, x - x2))
    const foot = wetFoot(x)
    if (top >= foot) continue
    ctx.fillStyle = sand
    ctx.fillRect(x, top, 1, foot - top)
    for (let y = top; y < foot - 1; y++) {
      if (rng() >= SAND_GRAINS) continue
      ctx.fillStyle = rng() < HALF ? dark : light
      ctx.fillRect(x, y, 1, 1)
    }
  }
}
function fillChannels(ctx, pieces, joints, shrink, color) {
  ctx.fillStyle = color
  pieces.forEach(piece => fillPoly(ctx, Channels.outlineOf(piece, shrink)))
  joints.forEach(joint => fillPoly(ctx, Channels.roundOf(joint, shrink)))
}
//
// The foot of the wet band under the bed at x (see RAG): ragged.
//
function wetFoot(x) {
  const coarse = noise1(x / RAG_LEN, RAG_SEED) * 2 - 1
  const fine = noise1(x / RAG_FINE_LEN, RAG_FINE_SEED) * 2 - 1
  return Layout.upperBedAt(x) + BED_OVERLAP + RAG * (coarse + fine * RAG_FINE) / (1 + RAG_FINE)
}
//
// The sand's top at a world X (see SAND_LOOK).
//
function sandTop(x) {
  return Sand.topAt(SAND_LOOK, Layout.upperBedAt, x)
}
//
// The water down the channels and the wet band under the bed (one
// picture over all of them), both with the same dark contour: each piece
// and fork filled dark, the band dark CHANNEL_RIM px past its ragged foot
// (wetFoot), then the channels' water inside them, CHANNEL_RIM px a side
// in (over the band's dark: no line across where a channel leaves it),
// and the band's water from the bed down to its foot, in the channels'
// water's colour, the sand in it; all of it outside the soil, or over the bed, cleared.
//
function bakeChannels(k) {
  const box = withBand(Channels.boxOf(CHANNEL_PAD))
  const { pieces, joints } = Channels.get()
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const ctx = canvas.getContext('2d')
  ctx.translate(-box.x1, -box.y1)
  fillChannels(ctx, pieces, joints, 0, COLORS.paint.depthDark)
  paintBand(ctx, CHANNEL_RIM, COLORS.paint.depthDark)
  fillChannels(ctx, pieces, joints, CHANNEL_RIM, COLORS.channel)
  paintBand(ctx, 0, COLORS.channel)
  paintBandSand(ctx)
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
    for (let x = 0; x < w; x++) Surface.isSoil(box.x1 + x, box.y1 + y) && box.y1 + y >= Layout.upperBedAt(box.x1 + x) || (image.data[(y * w + x) * RGBA + ALPHA] = 0)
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
