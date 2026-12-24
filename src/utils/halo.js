import { applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import { CFG } from '../cfg.js'
import * as BakeCache from './bake-cache.js'
import { get, set } from './progress.js'
//
// What the hero needs now winks at him as he comes up to it: as he gets within
// NEAR px of such a thing it winks WINKS times, WINK s each, and is as it was
// again — a small halo of warm light behind it (PAD px and SPREAD times its
// own half size past its middle) and the thing itself lighting up with it, OVER
// as bright (its own `draw`, else the same soft light laid over it). It winks
// again only once he has been FAR px away from it and AGAIN s have gone by, as
// it comes to its next `stage` — or as the level starts anew (a level's entry,
// a comeback after a death: restart): START s after that, he being near it. He
// stands still: he looks at it for LOOK s (lookAt). The things are given in the
// order he needs them: only the first he has not made use of (use: saved) nor
// is past (`isDone`) may wink — with all of its name together (the bombs in
// their trees), as he comes near any of them. Each has a layer right
// under its own and one right over it. The light is baked once per live k.
//
const SPRITE = 'thing-halo'
const BAKE_R = 64
const GRAIN_SEED = 5519
const PAD = 6
const SPREAD = 1.04
const NEAR = 300
const FAR = 420
const AGAIN = 20
const WINKS = 2
const WINK = 0.75
const SHOW = WINKS * WINK
const LOOK = 3
const START = 1.6
const OVER = 0.4
const CORE_STOP = 0.6
const bakedFor = new WeakSet()

/**
 * Creates a level's winking things.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {string} cfg.usedKey - localStorage key of the things he has made use of
 * @param {Array<{name: string, under: number, over: number, isDone: () => boolean, at: () => ({x: number, y: number, rx: number, ry: number, floor?: number, stage?: number}|null), draw?: (light: number) => void}>} cfg.things - Each
 *   one's name (several may share one), the layers under it and over it, whether he is past needing it; where it
 *   is: its middle, half its width and height, the ground's Y under it (world px; null: not there now), its stage; how it draws its own light, 0 … 1 bright
 * @returns {Object} Halo inst
 */
export function create({ k, usedKey, things }) {
  bakedFor.has(k) || bake(k)
  bakedFor.add(k)
  const inst = { k, usedKey, used: get(usedKey, {}), lights: things.map(newLight), shown: null, t: 0, waitFor: START }
  inst.lights.forEach(light => {
    k.add([k.z(light.under), { draw: () => drawHalo(inst, light) }])
    k.add([k.z(light.over), { draw: () => drawOver(inst, light) }])
  })
  return inst
}

/**
 * Runs the winks on.
 * @param {Object} inst - Halo inst
 * @param {number} dt - Frame delta
 * @param {{x: number, y: number}|null} hero - The hero's middle (null: none now)
 */
export function onUpdate(inst, dt, hero) {
  inst.t += dt
  inst.shown && inst.t >= LOOK && (inst.shown = null)
  hero && (inst.waitFor -= dt)
  const next = inst.lights.find(light => !inst.used[light.name] && !light.isDone())
  for (let i = 0; i < inst.lights.length; i++) updateLight(inst, inst.lights[i], dt, inst.lights[i].name === next?.name ? hero : null)
}

/**
 * The level starts anew for the hero (he has come back after a death): what he
 * needs now winks at him again, if he is near it.
 * @param {Object} inst - Halo inst
 */
export function restart(inst) {
  inst.shown = null
  inst.waitFor = START
  inst.lights.forEach(light => {
    light.isMet = false
    light.restFor = 0
  })
}

/**
 * The hero has made use of a thing: it winks no more.
 * @param {Object} inst - Halo inst
 * @param {string} name - The thing's name
 */
export function use(inst, name) {
  if (inst.used[name]) return
  inst.used[name] = true
  set(inst.usedKey, inst.used)
}

/**
 * What the hero looks at now: the thing that has winked at him.
 * @param {Object} inst - Halo inst
 * @returns {{x: number, y: number}|null}
 */
export function lookAt(inst) {
  return inst.shown
}
function newLight(thing) {
  return { ...thing, x: 0, y: 0, rx: 0, ry: 0, floor: Infinity, stage: 0, isThere: false, isMet: false, restFor: 0 }
}
//
// Where a thing is now, and whether the hero has just come up to it (`hero`
// null: it is not its turn).
//
function updateLight(inst, light, dt, hero) {
  light.restFor -= dt
  const spot = hero && light.at()
  light.isThere = Boolean(spot)
  if (!spot) return
  light.x = spot.x
  light.y = spot.y
  light.rx = spot.rx
  light.ry = spot.ry
  light.floor = spot.floor ?? Infinity
  if (spot.stage !== undefined && spot.stage !== light.stage) {
    light.stage = spot.stage
    light.isMet = false
    light.restFor = 0
  }
  const d = Math.hypot(light.x - hero.x, light.y - hero.y)
  d > FAR && (light.isMet = false)
  if (light.isMet || d > NEAR || light.restFor > 0 || inst.shown || inst.waitFor > 0) return
  inst.lights.filter(({ name }) => name === light.name).forEach(one => {
    one.isMet = true
    one.restFor = AGAIN
  })
  inst.shown = light
  inst.t = 0
}
//
// How brightly a thing is lit now (0 … 1): it comes and goes with each wink.
//
function brightOf(inst, light) {
  return inst.shown?.name === light.name && light.isThere && inst.t < SHOW ? Math.sin(Math.PI * inst.t / WINK) ** 2 : 0
}
function drawHalo(inst, light) {
  const bright = brightOf(inst, light)
  bright > 0 && drawLight(inst.k, light, light.rx * SPREAD + PAD, light.ry * SPREAD + PAD, bright)
}
function drawOver(inst, light) {
  const bright = brightOf(inst, light) * OVER
  if (bright <= 0) return
  light.draw ? light.draw(bright) : drawLight(inst.k, light, light.rx, light.ry, bright)
}
//
// The soft light round a thing's middle, cut off at the ground it stands on.
//
function drawLight(k, { x, y, floor }, rx, ry, opacity) {
  const top = y - ry
  const seen = Math.min(1, (floor - top) / (ry * 2))
  k.drawSprite({ sprite: SPRITE, pos: k.vec2(x - rx, top), quad: k.quad(0, 0, 1, seen), width: rx * 2, height: ry * 2 * seen, opacity })
}
//
// The light: warm, even over the thing itself, then gone softly.
//
function bake(k) {
  const canvas = document.createElement('canvas')
  canvas.width = BAKE_R * 2
  canvas.height = BAKE_R * 2
  const ctx = canvas.getContext('2d')
  const { core, mid, rim } = CFG.visual.colors.halo
  const soft = ctx.createRadialGradient(BAKE_R, BAKE_R, 0, BAKE_R, BAKE_R, BAKE_R)
  soft.addColorStop(0, core)
  soft.addColorStop(CORE_STOP, mid)
  soft.addColorStop(1, rim)
  ctx.fillStyle = soft
  ctx.fillRect(0, 0, BAKE_R * 2, BAKE_R * 2)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { singular: true, filter: 'linear' })
  BakeCache.freeCanvas(canvas)
}
