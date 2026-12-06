import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import * as Lake from '../../../components/lake.js'
import * as Water from '../../../components/water.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from './cave-atlas.js'
import { FISH_TYPES, paintFishAtlas } from './cave-fish-paint.js'
import * as Layout from './cave-layout.js'
//
// The lake in the ceiling's soil over the chamber's right end
// (Layout.UPPER_LAKE), seen cut away from the side: the shared water
// (components/water.js) in the big lake's colours, filling its room from
// its surface — SURFACE_UP px over the world's top, out of sight — down to
// its bed (BED_OVERLAP px into the soil); and what lies in it, drawn under
// the soil (onDrawBed: only the room cut out of the ceiling shows it):
// STONES of the ground's rocks half sunk into its bed (STONE_H..+RANGE px
// tall, STONE_SINK of them in it, kept STONE_CLEAR px off its bank), the
// big lake's swaying algae, and FISH small fish of the big lake's kinds
// (FISH_LEN px long; their pictures cut from the big lake's, baked at
// FISH_BAKE over that size and grained), each swimming level across the
// lake at its own depth and pace (FISH_SPEED..+RANGE px/s, bobbing
// FISH_BOB px at FISH_BOB_HZ, its tail beating FISH_BEAT rad at
// FISH_BEAT_HZ) from its bank — turning where the bed ahead rises to it —
// out past the world's right edge (FISH_OUT px) and back after
// FISH_AWAY..+RANGE s out of sight, at a new depth (FISH_TOP px under the
// world's top at the least, FISH_BED_CLEAR px over the bed). Its pictures
// are baked once per live k.
//
const COLORS = CAVE_CFG.water
const WATER_KEY = 'cave0-upper-lake'
const SURFACE_UP = 70
const BED_OVERLAP = 4
const SEED = 7700
const STONES = 7
const STONE_H = 9
const STONE_H_RANGE = 10
const STONE_SINK = 0.35
const STONE_CLEAR = 90
const STONE_SPRITE = 'cave0-upper-lake-stones-v1'
const STONE_GRAIN_SEED = 7710
const FISH = 3
const FISH_LEN = 30
const FISH_BAKE = 2
const FISH_SPRITE = 'cave0-upper-fish-v1'
const FISH_GRAIN_SEED = 7720
const FISH_SPEED = 14
const FISH_SPEED_RANGE = 16
const FISH_BOB = 3
const FISH_BOB_HZ = 0.35
const FISH_BEAT = 0.12
const FISH_BEAT_HZ = 2.2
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
    tune: COLORS.tune
  })
  const rng = createSeededRandom(SEED)
  const look = bakedFor.get(k) ?? bake(k, rng)
  bakedFor.set(k, look)
  const algae = Lake.createAlgaeField(k, { paint: COLORS.paint, x1: lake.x1 + STONE_CLEAR, x2: Layout.WORLD_W, surfaceY, bedAt: Layout.upperBedAt })
  const fish = Array.from({ length: FISH }, (_, i) => newFish(rng, i))
  return { k, water, algae, look, fish, rng, t: 0, pos: k.vec2(0, 0) }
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
  if (view.top > inst.look.box.y2 || view.right < inst.look.box.x1) return
  k.drawSprite({ sprite: STONE_SPRITE, pos: k.vec2(inst.look.box.x1, inst.look.box.y1) })
  Lake.drawAlgaeField(k, inst.algae)
  inst.fish.forEach(fish => fish.away <= 0 && drawFish(inst, fish))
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
// The bed's stones (one picture over the lake's span) and the fish's
// pictures, baked on this k.
//
function bake(k, rng) {
  const lake = Layout.UPPER_LAKE
  const box = { x1: lake.x1, y1: 0, x2: Layout.WORLD_W, y2: Math.ceil(Math.max(...lake.bed.map(([, y]) => y))) + STONE_H + STONE_H_RANGE }
  const canvas = document.createElement('canvas')
  canvas.width = box.x2 - box.x1
  canvas.height = box.y2 - box.y1
  const ctx = canvas.getContext('2d')
  ctx.translate(-box.x1, -box.y1)
  for (let i = 0; i < STONES; i++) {
    const x = lake.x1 + STONE_CLEAR + rng() * (Layout.WORLD_W - lake.x1 - STONE_CLEAR)
    const h = STONE_H + rng() * STONE_H_RANGE
    Atlas.drawPiece(ctx, Atlas.GROUND_ROCKS[Math.floor(rng() * Atlas.GROUND_ROCKS.length)], x, Layout.upperBedAt(x) + h * STONE_SINK, h, { flip: rng() < HALF })
  }
  applyForestFilmGrainToCanvas(canvas, STONE_GRAIN_SEED)
  k.loadSprite(STONE_SPRITE, canvas, { singular: true, filter: 'linear' })
  const fish = bakeFish(k)
  return { box, fish }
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
  const fish = { type: FISH_TYPES[i % FISH_TYPES.length], x: lake.x1 + STONE_CLEAR + rng() * (Layout.WORLD_W - lake.x1 - STONE_CLEAR), y: 0, dir: rng() < HALF ? -1 : 1, speed: FISH_SPEED + rng() * FISH_SPEED_RANGE, phase: rng() * TAU, away: 0 }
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
function drawFish(inst, fish) {
  const k = inst.k
  const look = inst.look.fish[fish.type]
  const beat = Math.sin(inst.t * FISH_BEAT_HZ * TAU + fish.phase)
  inst.pos.x = fish.x
  inst.pos.y = fish.y + Math.sin(inst.t * FISH_BOB_HZ * TAU + fish.phase) * FISH_BOB
  k.drawSprite({
    sprite: look.sprite,
    pos: inst.pos,
    anchor: 'center',
    width: FISH_LEN,
    height: look.h,
    angle: beat * FISH_BEAT * DEG,
    flipX: fish.dir < 0
  })
}
