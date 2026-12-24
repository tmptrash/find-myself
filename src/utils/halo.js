import { CFG } from '../cfg.js'
import { parseHex } from './helper.js'
//
// What the hero needs now winks at him as he comes up to it: as he gets within
// NEAR px of such a thing (its own `near`) it winks, WINK s long,
// and is as it was again — a warm glow round its own outline and the thing
// itself lighting up with it, OVER as bright. The glow is the thing's
// silhouette, all of one colour, drawn behind it over and over: moved off it
// RINGS px every way (COPIES a ring, COPY_ALPHA each), so it follows every
// bend of the outline and fades away from it; nothing of it goes down into the
// ground the thing stands on. It winks once from the game's start on (`winked`:
// not again as he comes up to it anew, after a death or on another entry of the
// level), and once more as it comes to its next `stage` — START s after a level's
// entry or a comeback at the soonest (restart). He looks at it for
// LOOK s (lookAt), while it is there. The things are given in the order he needs them: only the
// first he is not past (`isDone`) nor has made use of since the level started
// anew (use) may wink —
// with all of its name together (the bombs in their trees), as he comes near
// any of them. One that stands aside of that order (`isAside`: an apple just
// ripe) winks whatever he needs now, after what is winking. Each
// has a layer right under its own and one right over it. The level hears
// of a thing once, as it begins to wink (onWink), and lets one soft hum sound there
// (wink-sound.js), as long as the wink and swelling and dying away with its light.
//
export const WINK = 1.2
const SHADER = 'thing-silhouette'
const RINGS = [2.5, 5, 8]
const COPIES = 12
const COPY_ALPHA = 0.075
const OFFSETS = RINGS.flatMap(ringOffsets)
const NEAR = 300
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
const winked = new Set()

/**
 * Creates a level's winking things.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {(x: number, y: number) => void} cfg.onWink - A thing at (x, y) begins to wink
 * @param {Array<{name: string, under: number, over: number, isDone: () => boolean, at: () => ({x: number, y: number, onGround?: boolean, stage?: number}|null), draw: (paint: {opacity: number, color?: Object, shader?: string, blend?: number}) => void, near?: number, isAside?: boolean}>} cfg.things - Each
 *   one's name (several may share one), the layers under it and over it, whether he is past needing it; where its
 *   middle is (world px; null: not there now), whether it stands on the ground, its stage; how it is drawn as it
 *   is now with a paint of ours; how near he comes (px); whether it winks out of the order
 * @returns {Object} Halo inst
 */
export function create({ k, onWink, things }) {
  loadedFor.has(k) || k.loadShader(SHADER, null, FRAG)
  loadedFor.add(k)
  const inst = { k, onWink, used: {}, lights: things.map(newLight), shown: null, t: 0, waitFor: START, glow: k.rgb(...parseHex(CFG.visual.colors.halo)), v: k.vec2(0, 0) }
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
  inst.lights.forEach(light => updateLight(inst, light, light.isAside || light.name === next?.name ? hero : null))
}

/**
 * The level starts anew for the hero (he has come back after a death): he needs
 * again what he has made use of.
 * @param {Object} inst - Halo inst
 */
export function restart(inst) {
  inst.shown = null
  inst.used = {}
  inst.waitFor = START
}

/**
 * The hero has made use of a thing: it winks no more till the level starts anew.
 * @param {Object} inst - Halo inst
 * @param {string} name - The thing's name
 */
export function use(inst, name) {
  inst.used[name] = true
}

/**
 * What the hero looks at now: the thing that has winked at him.
 * @param {Object} inst - Halo inst
 * @returns {{x: number, y: number}|null}
 */
export function lookAt(inst) {
  return inst.shown?.isThere ? inst.shown : null
}

/**
 * How strong a wink is, of its light and of its sound: it comes softly and goes so.
 * @param {number} share - How far through the wink: 0 … 1
 * @returns {number} 0 … 1
 */
export function strengthAt(share) {
  return Math.sin(Math.PI * share) ** 2
}
function newLight(thing) {
  return { near: NEAR, ...thing, x: 0, y: 0, onGround: false, stage: 0, isThere: false }
}
//
// Where a thing is now, and whether the hero has just come up to it (`hero`
// null: it is not its turn).
//
function updateLight(inst, light, hero) {
  const spot = hero && light.at()
  light.isThere = Boolean(spot)
  if (!spot) return
  light.x = spot.x
  light.y = spot.y
  light.onGround = Boolean(spot.onGround)
  light.stage = spot.stage ?? 0
  if (inst.shown || inst.waitFor > 0 || winked.has(winkOf(light))) return
  if (Math.hypot(light.x - hero.x, light.y - hero.y) > light.near) return
  winked.add(winkOf(light))
  inst.shown = light
  inst.t = 0
  inst.onWink(light.x, light.y)
}
//
// A thing's wink at the stage it is at: one for all of its name.
//
function winkOf({ name, stage }) {
  return `${name} ${stage}`
}
//
// How brightly a thing is lit now (0 … 1): it comes and goes with the wink.
//
function brightOf(inst, light) {
  return inst.shown?.name === light.name && light.isThere && inst.t < WINK ? strengthAt(inst.t / WINK) : 0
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
