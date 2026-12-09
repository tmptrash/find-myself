import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import * as Fly from '../components/cave-fly.js'
import * as Runner from '../components/cave-runner.js'
import * as Atlas from './cave-atlas.js'
import * as Backdrop from './cave-backdrop.js'
import * as Earth from './cave-earth.js'
import * as JumperParts from './cave-jumper-parts.js'
import * as Surface from './cave-surface.js'
//
// The inside of the menu's level panel when the cave level is chosen: the
// level's far parallax wall with the cave's soil over its lower part — its
// line runs through the foot of the cave level's eye, so the eye grows out
// of it — a couple of the level's flies about the air over it (and
// sitting on the soil), buzzing, and one runner scurrying along the
// soil's top, now and then leaping for a fly (a caught one comes back in
// at once, so they never run out). Flies and runner live on the soil as
// painted: the runner's legs' rays (Surface.raycastIn) meet the painted
// soil's own pixels, lumps and all, and the flies land on it and keep off
// it the same way (their world: cave-fly.js cfg.world). Drawn inside the
// panel's rounded shape by the menu; the picture (wall and soil) is baked
// once per live k and panel size, the soil's solid shape kept once per
// page.
//
const SPRITE_PREFIX = 'cave0-menu-panel-v1-'
const GRAIN_SEED = 9450
//
// The soil's top: a gentle wave GROUND_WAVE_AMP px high, GROUND_WAVE_LEN px
// long, level with the line at the eye's foot. The soil runs GROUND_PAD px
// past the panel's sides (its painted edges never show), its top line
// sampled every GROUND_STEP px.
//
const GROUND_WAVE_AMP = 3
const GROUND_WAVE_LEN = 120
const GROUND_PAD = 32
const GROUND_STEP = 6
const GROUND_SEED = 9460
//
// Flies: FLY_COUNT of them, kept FLY_INSET px inside the panel, put at
// FLY_HOMES (shares of the panel's width, of its height over the soil's
// line); they fear the runner and one another as in the level
// (FLY_FEAR_RUNNER, FLY_FEAR_FLY px). One the runner catches comes back
// in at once at one of the panel's upper corners (FLY_RETURN px in from
// it). Each buzzes while it flies (cfg.onBuzz: a voice of the cave's buzz
// each, FLY_NEAR loud: quiet — a hum under the menu, not over it).
//
const FLY_COUNT = 2
const FLY_INSET = 6
const FLY_HOMES = [{ x: 0.3, y: 0.4 }, { x: 0.7, y: 0.6 }]
const FLY_FEAR_RUNNER = 100
const FLY_FEAR_FLY = 34
const FLY_RETURN = 24
const FLY_NEAR = 0.22
const NO_PERCHES = []
//
// The runner: its size, its seed; it starts RUNNER_START of the way along
// the soil's top.
//
const RUNNER_SIZE = 0.85
const RUNNER_SEED = 4521
const RUNNER_START = 0.5
const HALF = 0.5
const bakedFor = new WeakMap()
const soilFor = new Map()

/**
 * Creates the panel's cave inside for the panel's card (baking its picture
 * on first use).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {{x1: number, y1: number, w: number, h: number}} cfg.panel - The panel's card (screen)
 * @param {{y: number, eyeX: number}} cfg.ground - The soil's line (screen Y) through the eye's foot at eyeX
 * @param {(i: number, near: number, ear: {x: number, y: number}, x: number, tone: Object) => void} [cfg.onBuzz] - Fly i buzzes in its own tone as loud as `near` (0: it sits) at screen X `x`, heard from `ear`
 * @returns {Object} Panel inside instance
 */
export function create(cfg) {
  const { k, panel, ground } = cfg
  const local = { y: ground.y - panel.y1, eyeX: ground.eyeX - panel.x1 }
  const ready = Atlas.isLoaded()
  const soil = ready ? soilOf(panel.w, panel.h, local) : null
  const mask = soil ? Surface.maskFromCanvas(soil, panel.x1, panel.y1) : null
  const inst = {
    k,
    panel,
    ground,
    mask,
    sprite: bake(k, panel.w, panel.h, local, soil),
    view: { left: panel.x1, top: panel.y1, right: panel.x1 + panel.w, bottom: panel.y1 + panel.h },
    world: mask ? { mask, x1: panel.x1 + FLY_INSET, y1: panel.y1 + FLY_INSET, x2: panel.x1 + panel.w - FLY_INSET, y2: panel.y1 + panel.h - FLY_INSET } : null,
    parts: mask ? JumperParts.create(k) : null,
    flies: [],
    threats: [],
    ear: { x: panel.x1 + panel.w * HALF, y: panel.y1 + panel.h * HALF },
    onBuzz: cfg.onBuzz ?? null,
    runner: mask ? createRunner(k, mask) : null,
    food: { prey: [], onEat: null }
  }
  inst.flies = inst.world ? FLY_HOMES.slice(0, FLY_COUNT).map(home => createFly(inst, panel.x1 + panel.w * home.x, panel.y1 + (ground.y - panel.y1) * home.y)) : []
  inst.threats = [{ x: 0, y: 0, r: FLY_FEAR_RUNNER, who: null }, ...inst.flies.map(fly => ({ x: 0, y: 0, r: FLY_FEAR_FLY, who: fly }))]
  inst.food.onEat = fly => flyBack(inst, fly)
  return inst
}

/**
 * Frees the baked picture on this engine (the menu is left for a level).
 * @param {Object} k - Kaplay instance
 */
export function release(k) {
  bakedFor.get(k)?.forEach(name => unloadSprite(k, name))
  bakedFor.delete(k)
}

/**
 * Moves the living parts: the flies hover, dart and sit (buzzing in the
 * air), the runner scurries and hunts them.
 * @param {Object} inst - Panel inside instance
 */
export function onUpdate(inst) {
  updateFlies(inst)
  if (!inst.runner) return
  inst.food.prey.length = 0
  for (let i = 0; i < inst.flies.length; i++) inst.food.prey.push(inst.flies[i])
  Runner.onUpdate(inst.runner, null, inst.food)
}

/**
 * Draws the inside (the menu masks it to the panel's shape), all of it
 * opaque — the menu fades the other look over it: the wall and soil, the
 * runner, the flies.
 * @param {Object} inst - Panel inside instance
 */
export function onDraw(inst) {
  const k = inst.k
  k.drawSprite({ sprite: inst.sprite, pos: k.vec2(inst.panel.x1, inst.panel.y1) })
  inst.runner && Runner.onDraw(inst.runner, inst.view)
  for (let i = 0; i < inst.flies.length; i++) Fly.onDraw(inst.flies[i], inst.view)
}
//
// The runner, on the soil's top.
//
function createRunner(k, mask) {
  const runs = Surface.crawlRunsOf(mask)
  if (!runs.length) return null
  const run = runs.reduce((a, b) => (b.len > a.len ? b : a))
  return Runner.create({ k, run, s: run.len * RUNNER_START, dir: 1, size: RUNNER_SIZE, seed: RUNNER_SEED, mask })
}
//
// A fly of the panel's own world at a spot in its air.
//
function createFly(inst, x, y) {
  return Fly.create({ k: inst.k, parts: inst.parts, x, y, perches: NO_PERCHES, curious: false, top: inst.world.y1, world: inst.world })
}
//
// The flies on by a frame, fearing the runner and one another; each one's
// buzz while it flies.
//
function updateFlies(inst) {
  const dt = inst.k.dt()
  const runner = inst.threats[0]
  runner.x = inst.runner ? inst.runner.pos.x : -Infinity
  runner.y = inst.runner ? inst.runner.pos.y : -Infinity
  for (let i = 0; i < inst.flies.length; i++) {
    inst.threats[i + 1].x = inst.flies[i].x
    inst.threats[i + 1].y = inst.flies[i].y
  }
  for (let i = 0; i < inst.flies.length; i++) {
    const fly = inst.flies[i]
    Fly.onUpdate(fly, dt, inst.threats, inst.threats.length, null, true, null, null)
    inst.onBuzz?.(i, Fly.isFlying(fly) ? FLY_NEAR : 0, inst.ear, fly.x, fly.tone)
  }
}
//
// A fly the runner has caught: a new one comes in at once at the upper
// corner farther from the runner.
//
function flyBack(inst, fly) {
  const i = inst.flies.indexOf(fly)
  if (i < 0) return
  const left = inst.runner && inst.runner.pos.x > inst.ear.x
  const x = left ? inst.world.x1 + FLY_RETURN : inst.world.x2 - FLY_RETURN
  inst.flies[i] = createFly(inst, x, inst.world.y1 + FLY_RETURN)
  inst.threats[i + 1].who = inst.flies[i]
}
//
// The soil's top line at a panel-local X: level with the eye's foot there,
// waving gently either side.
//
function groundTopAt(ground, x) {
  return ground.y + GROUND_WAVE_AMP * Math.sin((x - ground.eyeX) / GROUND_WAVE_LEN * Math.PI * 2)
}
//
// The panel's soil (panel-local, see-through over it): the cave's soil —
// its block, stones, the top strips along its line — painted once per
// page and size; the runner's ground and the picture's lower part.
//
function soilOf(w, h, ground) {
  const key = `${w}x${h}-${Math.round(ground.y)}-${Math.round(ground.eyeX)}`
  const cached = soilFor.get(key)
  if (cached) return cached
  const x1 = -GROUND_PAD
  const x2 = w + GROUND_PAD
  const core = []
  for (let x = x1; x <= x2; x += GROUND_STEP) core.push({ x, y: groundTopAt(ground, x) + Earth.TOP_INSET })
  core.push({ x: x2, y: h + GROUND_PAD }, { x: x1, y: h + GROUND_PAD })
  const layer = Earth.soilLayer({ core, top: { x1, x2, at: x => groundTopAt(ground, x), fadeL: false, fadeR: false } }, GROUND_SEED)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d', { willReadFrequently: true }).drawImage(layer.canvas, layer.x, layer.y)
  layer.canvas.width = 0
  layer.canvas.height = 0
  soilFor.set(key, canvas)
  return canvas
}
//
// The picture, once per live k and panel size: the far wall over the whole
// card, the soil over its lower part, film grain.
//
function bake(k, w, h, ground, soil) {
  const name = `${SPRITE_PREFIX}${w}x${h}-${Math.round(ground.y)}-${Math.round(ground.eyeX)}`
  if (k.getSprite(name) || !soil) return name
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  Backdrop.paintBackdrop(ctx, { x1: 0, y1: 0, x2: w, y2: h })
  ctx.drawImage(soil, 0, 0)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(name, canvas)
  canvas.width = 0
  canvas.height = 0
  bakedFor.has(k) || bakedFor.set(k, new Set())
  bakedFor.get(k).add(name)
  return name
}
