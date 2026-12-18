import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { unloadSprite } from '../../../utils/sprite-unload.js'
import * as ReadyNewt from '../../../components/ready-newt.js'
import * as Fly from '../components/cave-fly.js'
import * as Newt from '../components/cave-newt.js'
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
// sitting on the soil), buzzing, and one of the level's blind newts
// darting to and fro along the soil's top and resting now and then
// (ready-newt.js: on a floor of its own along the soil's painted top, as
// big beside the menu's hero as a newt is beside the hero in the level:
// cfg.scale, the hero's drawing scale). The flies land on the soil as
// painted and keep off it (their world: cave-fly.js cfg.world); a running
// newt they fear — one sitting there flies up as it comes running —, a
// still one not: they may settle by it. Drawn inside the
// panel's rounded shape by the menu; the picture (wall and soil) is baked
// once per live k and panel size, the soil's solid shape kept once per
// page.
//
const SPRITE_PREFIX = 'cave0-menu-panel-v1-'
const GRAIN_SEED = 9450
//
// The soil's top: from the eye's foot to the hero's feet (eased, level at
// both), with a gentle wave GROUND_WAVE_AMP px high about GROUND_WAVE_LEN px
// long over it, whole half-waves between the two so it passes through both
// (both stand on the line as painted). The soil runs GROUND_PAD px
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
// line); they fear the newt while it runs (faster than NEWT_STILL px/s,
// FLY_FEAR_NEWT px round its middle) and one another (FLY_FEAR_FLY px).
// Each buzzes while it flies (cfg.onBuzz: a voice of the cave's buzz each,
// FLY_NEAR loud: quiet — a hum under the menu, not over it).
//
const FLY_COUNT = 2
const FLY_INSET = 6
const FLY_HOMES = [{ x: 0.3, y: 0.4 }, { x: 0.7, y: 0.6 }]
const FLY_FEAR_NEWT = 100
const FLY_FEAR_FLY = 34
const FLY_NEAR = 0.22
const NO_PERCHES = []
const NEWT_STILL = 8
const SOLID_ALPHA = 128
const RGBA = 4
const ALPHA_AT = 3
const HALF = 0.5
const bakedFor = new WeakMap()
const soilFor = new Map()

/**
 * Creates the panel's cave inside for the panel's card (baking its picture
 * on first use).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {{x1: number, y1: number, w: number, h: number}} cfg.panel - The panel's card (screen)
 * @param {{eye: {x: number, y: number}, hero: {x: number, y: number}}} cfg.ground - The soil's line (screen) through the eye's foot and the hero's feet
 * @param {number} [cfg.scale=1] - The menu hero's drawing scale (the newt is drawn as much: its size in the level beside his)
 * @param {(i: number, near: number, ear: {x: number, y: number}, x: number, tone: Object) => void} [cfg.onBuzz] - Fly i buzzes in its own tone as loud as `near` (0: it sits) at screen X `x`, heard from `ear`
 * @returns {Object} Panel inside instance
 */
export function create(cfg) {
  const { k, panel, ground } = cfg
  const local = { eye: localOf(ground.eye, panel), hero: localOf(ground.hero, panel) }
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
    scale: cfg.scale ?? 1,
    newt: soil ? createNewt(k, soil, panel, cfg.scale ?? 1) : null,
    middle: { x: 0, y: 0 }
  }
  inst.flies = inst.world ? FLY_HOMES.slice(0, FLY_COUNT).map(home => createFly(inst, panel.x1 + panel.w * home.x, panel.y1 + (ground.eye.y - panel.y1) * home.y)) : []
  inst.threats = [{ x: 0, y: 0, r: FLY_FEAR_NEWT, who: null }, ...inst.flies.map(fly => ({ x: 0, y: 0, r: FLY_FEAR_FLY, who: fly }))]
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
 * Moves the living parts: the newt darts and rests, the flies hover, dart
 * and sit (buzzing in the air), fearing it while it runs.
 * @param {Object} inst - Panel inside instance
 */
export function onUpdate(inst) {
  inst.newt && ReadyNewt.onUpdate(inst.newt, inst.k.dt())
  updateFlies(inst)
}

/**
 * Draws the inside (the menu masks it to the panel's shape), all of it
 * opaque — the menu fades the other look over it: the wall and soil, the
 * newt (in the hero's scale, cfg.scale), the flies.
 * @param {Object} inst - Panel inside instance
 */
export function onDraw(inst) {
  const k = inst.k
  k.drawSprite({ sprite: inst.sprite, pos: k.vec2(inst.panel.x1, inst.panel.y1) })
  inst.newt && drawNewt(inst)
  for (let i = 0; i < inst.flies.length; i++) Fly.onDraw(inst.flies[i], inst.view)
}
//
// The newt on a floor of its own along the soil's painted top (the first
// solid px down each column of the soil), in a world `scale` times the
// panel's (its own px: the level's, drawn as the menu's hero is).
//
function createNewt(k, soil, panel, scale) {
  const data = soil.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, soil.width, soil.height).data
  const w = Math.ceil(panel.w / scale)
  const ground = new Float32Array(w)
  for (let i = 0; i < w; i++) {
    const x = Math.min(soil.width - 1, Math.round(i * scale))
    let y = 0
    while (y < soil.height - 1 && data[(y * soil.width + x) * RGBA + ALPHA_AT] < SOLID_ALPHA) y++
    ground[i] = y / scale
  }
  return ReadyNewt.create({ k, w, h: Math.ceil(panel.h / scale), ground })
}
function drawNewt(inst) {
  const k = inst.k
  k.pushTransform()
  k.pushTranslate(k.vec2(inst.panel.x1, inst.panel.y1))
  k.pushScale(k.vec2(inst.scale, inst.scale))
  ReadyNewt.onDraw(inst.newt)
  k.popTransform()
}
//
// A fly of the panel's own world at a spot in its air.
//
function createFly(inst, x, y) {
  return Fly.create({ k: inst.k, parts: inst.parts, x, y, perches: NO_PERCHES, top: inst.world.y1, world: inst.world })
}
//
// The flies on by a frame, fearing the newt while it runs (at its middle,
// in the panel's px) and one another; each one's buzz while it flies.
//
function updateFlies(inst) {
  const dt = inst.k.dt()
  const newt = inst.threats[0]
  const runs = inst.newt && inst.newt.newt.speed > NEWT_STILL
  runs && Newt.middleOf(inst.newt.newt, inst.middle)
  newt.x = runs ? inst.panel.x1 + inst.middle.x * inst.scale : -Infinity
  newt.y = runs ? inst.panel.y1 + inst.middle.y * inst.scale : -Infinity
  for (let i = 0; i < inst.flies.length; i++) {
    inst.threats[i + 1].x = inst.flies[i].x
    inst.threats[i + 1].y = inst.flies[i].y
  }
  for (let i = 0; i < inst.flies.length; i++) {
    const fly = inst.flies[i]
    Fly.onUpdate(fly, dt, inst.threats, inst.threats.length, true, null, null)
    inst.onBuzz?.(i, Fly.isFlying(fly) ? FLY_NEAR : 0, inst.ear, fly.x, fly.tone)
  }
}
function localOf(spot, panel) {
  return { x: spot.x - panel.x1, y: spot.y - panel.y1 }
}
//
// The soil's top line at a panel-local X: through the eye's foot and the
// hero's feet (smoothstep between them, level past them), waving gently.
//
function groundTopAt(ground, x) {
  const { eye, hero } = ground
  const span = hero.x - eye.x
  const t = Math.min(1, Math.max(0, (x - eye.x) / span))
  const halves = Math.max(1, Math.round(Math.abs(span) / (GROUND_WAVE_LEN * HALF)))
  return eye.y + (hero.y - eye.y) * t * t * (3 - 2 * t) + GROUND_WAVE_AMP * Math.sin((x - eye.x) / span * halves * Math.PI)
}
//
// The line's spots, rounded: names its painted soil and picture.
//
function groundTag(ground) {
  return [ground.eye.x, ground.eye.y, ground.hero.x, ground.hero.y].map(Math.round).join('-')
}
//
// The panel's soil (panel-local, see-through over it): the cave's soil —
// its block, stones, the top strips along its line — painted once per
// size, the last size's kept; the flies' and the newt's ground and the picture's lower
// part.
//
function soilOf(w, h, ground) {
  const key = `${w}x${h}-${groundTag(ground)}`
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
  canvas.getContext('2d', { willReadFrequently: true }).drawImage(layer.canvas, layer.x, layer.y - topDrop(layer, ground))
  layer.canvas.width = 0
  layer.canvas.height = 0
  //
  // Only the current size's soil is kept: every rotation or fullscreen
  // change asks for a new one, and the old sizes' canvases piled up for
  // the page's life.
  //
  soilFor.clear()
  soilFor.set(key, canvas)
  return canvas
}
//
// How far under its line the soil's painted top lies at the eye's foot and
// at the hero's feet, on average (its top strips' upper part is
// see-through): the soil is drawn that much higher, so the eye grows out
// of what shows and the hero stands on it.
//
function topDrop(layer, ground) {
  return Math.max(0, (dropAt(layer, ground, ground.eye.x) + dropAt(layer, ground, ground.hero.x)) * HALF)
}
function dropAt(layer, ground, x) {
  const { height } = layer.canvas
  const column = layer.ctx.getImageData(Math.round(x - layer.x), 0, 1, height).data
  let y = 0
  while (y < height - 1 && column[y * RGBA + ALPHA_AT] < SOLID_ALPHA) y++
  return layer.y + y - groundTopAt(ground, x)
}
//
// The picture, once per live k and panel size: the far wall over the whole
// card, the soil over its lower part, film grain.
//
function bake(k, w, h, ground, soil) {
  const name = `${SPRITE_PREFIX}${w}x${h}-${groundTag(ground)}`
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
