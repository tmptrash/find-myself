import { CFG } from '../cfg.js'
import { parseHex } from './helper.js'
import { get, set } from './progress.js'
//
// What the hero needs now winks at him as he comes up to it: as he gets within
// NEAR px of such a thing (its own `near`) it winks WINKS times, WINK s each,
// and is as it was again — a warm glow round its own outline and the thing
// itself lighting up with it, OVER as bright. The glow is the thing's
// silhouette, all of one colour, drawn behind it over and over: moved off it
// RINGS px every way (COPIES a ring, COPY_ALPHA each), so it follows every
// bend of the outline and fades away from it; nothing of it goes down into the
// ground the thing stands on. It winks again only once he has been FAR px away
// from it and AGAIN s have gone by, as it comes to its next `stage` — or as
// the level starts anew (a level's entry, a comeback after a death: restart):
// START s after that, he being near it. He stands still: he looks at it for
// LOOK s (lookAt). The things are given in the order he needs them: only the
// first he has not made use of (use: saved) nor is past (`isDone`) may wink —
// with all of its name together (the bombs in their trees), as he comes near
// any of them. One that stands aside of that order (`isAside`: an apple just
// ripe) winks once a stage, whatever he needs now, after what is winking. Each
// has a layer right under its own and one right over it.
//
const SHADER = 'thing-silhouette'
const RINGS = [2.5, 5, 8]
const COPIES = 12
const COPY_ALPHA = 0.075
const OFFSETS = RINGS.flatMap(ringOffsets)
const NEAR = 300
const FAR = 420
const AGAIN = 20
const WINKS = 2
const WINK = 0.75
const SHOW = WINKS * WINK
const LOOK = 3
const START = 1.6
const OVER = 0.4
const FRAG = `
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  float a = smoothstep(0.15, 0.6, texture2D(tex, uv).a) * color.a;
  return vec4(color.rgb * a, a);
}
`
const loadedFor = new WeakSet()

/**
 * Creates a level's winking things.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {string} cfg.usedKey - localStorage key of the things he has made use of
 * @param {Array<{name: string, under: number, over: number, isDone: () => boolean, at: () => ({x: number, y: number, onGround?: boolean, stage?: number}|null), draw: (paint: {opacity: number, color?: Object, shader?: string, blend?: number}) => void, near?: number, isAside?: boolean}>} cfg.things - Each
 *   one's name (several may share one), the layers under it and over it, whether he is past needing it; where its
 *   middle is (world px; null: not there now), whether it stands on the ground, its stage; how it is drawn as it
 *   is now with a paint of ours; how near he comes (px); whether it winks out of the order
 * @returns {Object} Halo inst
 */
export function create({ k, usedKey, things }) {
  loadedFor.has(k) || k.loadShader(SHADER, null, FRAG)
  loadedFor.add(k)
  const inst = { k, usedKey, used: get(usedKey, {}), lights: things.map(newLight), shown: null, t: 0, waitFor: START, glow: k.rgb(...parseHex(CFG.visual.colors.halo)), v: k.vec2(0, 0) }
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
  const next = inst.lights.find(light => !light.isAside && !inst.used[light.name] && !light.isDone())
  inst.lights.forEach(light => updateLight(inst, light, dt, light.isAside || light.name === next?.name ? hero : null))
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
    light.isAside || (light.isMet = false)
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
  return { near: NEAR, ...thing, x: 0, y: 0, onGround: false, stage: 0, isThere: false, isMet: false, restFor: 0 }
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
  light.onGround = Boolean(spot.onGround)
  if (spot.stage !== undefined && spot.stage !== light.stage) {
    light.stage = spot.stage
    light.isMet = false
    light.restFor = 0
  }
  const d = Math.hypot(light.x - hero.x, light.y - hero.y)
  d > FAR && !light.isAside && (light.isMet = false)
  if (light.isMet || d > light.near || light.restFor > 0 || inst.shown || inst.waitFor > 0) return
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
//
// The glow: its silhouette moved off it every way (see RINGS).
//
function drawHalo(inst, light) {
  const bright = brightOf(inst, light)
  if (bright <= 0) return
  const { k, v } = inst
  const paint = { opacity: bright * COPY_ALPHA, color: inst.glow, shader: SHADER }
  OFFSETS.forEach(({ x, y }) => {
    k.pushTransform()
    k.pushTranslate(v.set(x, light.onGround ? Math.min(0, y) : y))
    light.draw(paint)
    k.popTransform()
  })
}
function drawOver(inst, light) {
  const opacity = brightOf(inst, light) * OVER
  opacity > 0 && light.draw({ opacity, blend: inst.k.BlendMode.Add })
}
function ringOffsets(r) {
  return Array.from({ length: COPIES }, (_, i) => {
    const turn = Math.PI * 2 * i / COPIES
    return { x: Math.cos(turn) * r, y: Math.sin(turn) * r }
  })
}
