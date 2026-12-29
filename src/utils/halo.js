import { CFG } from '../cfg.js'
import * as FadeLayer from './fade-layer.js'
import { parseHex } from './helper.js'
import { get, set } from './progress.js'
//
// What the hero needs now winks at him as he comes up to it: as he gets within
// NEAR px of such a thing (its own `near`) it winks twice, WINK s long each, the second
// AGAIN s after the first, and is as it was again. Its soft look is after flatline's sketch: a warm glow comes up behind
// the thing, going round its outline (GLOW), a thin pale line runs round its outline (EDGE), it warms a little
// itself (TINT), what lies farther round it grows a touch darker (SHADE), and it stirs:
// one that hangs swings on its stalk, grows a little and a gleam runs over it (SWING,
// GLEAM), one that stands gives and springs back up on its foot (SPRING). How it stirs is
// told to the thing by its `move` (turn: radians, wide and tall: of its size), which it
// draws itself by, so its light goes along with it. Nothing flies off it. It does so once
// (`winked`, by the level's section, kept with its progress but for those that wink anew each time, `isAnew`: not again as he comes up to it
// anew or after a death; all of the level's do so again once
// it is started over from the menu: forget) — only the one he had come to as he left the level, the last that
// has winked and he is not past, does so once again on his next entry (`again`; `first`: that one, or the one he
// needs next where he is past all that have, winks then however far off it is, as soon as it is on the screen) —, and once more as it comes to its next `stage` — START s
// after a level's entry or a comeback at the soonest (restart). He looks at it for
// LOOK s (lookAt), while it is there. The things are given in the order he needs them: only the
// first he is not past (`isDone`) may wink —
// with all of its name together (the bombs in their trees), as he comes near
// any of them. Whose turn it is is looked at anew only as the hero moves (STILL px from where it was looked at last): while he just
// stands, it stays as it is, whatever goes on round him. One that stands aside of that order (`isAside`: an apple just
// grown, a drop just filled) winks whatever he needs now, after what is winking. One that winks
// `isAnew` does so at each new `stage` of it, on every entry, at once: not waiting for its turn to be told. Each
// has a layer right under its own and one right over it. The level hears
// of a thing once, as it begins to wink (onWink), and lets its sound be heard
// there (wink-sound.js), SOUND_IN s later: with its first light, the second has none. Nothing winks while he cannot
// look (his eyes shut, dizzy after a fall).
//
export const WAY = { HANGS: 'hangs', STANDS: 'stands' }
const WINK = 1.7
const AGAIN = 1.5
const NEAR = 300
const LOOK = 3.4
const START = 1.6
const STILL = 24
//
// The sketch's beats, each [from, how long] in s from DELAY s after the wink's start.
//
const DELAY = 0.08
export const SOUND_IN = DELAY
const LIGHT = { rise: [-0.09, 0.32], fall: [0.58, 0.86] }
const SWELL = { rise: [0.03, 0.19], fall: [0.27, 0.49], glow: 0.17 }
const DIM = { rise: [-DELAY, 0.48], fall: [0.82, 0.76] }
//
// The glow: as wide past the thing's outline as `base` px and `more` of its radius `r`, the
// fainter the farther off it: how much of the thing lies round a spot, the nearer the more (TAPS looks
// into its picture, kept in a layer: FadeLayer.keep), `full` of it as bright as it gets, `soft` how it falls. The line round
// it, px wide, laid as COPIES of its silhouette moved off it — or, of one that draws its
// outline by itself (drawLine), that `line` strong over it.
//
const GLOW = { base: 7, more: 0.175, strong: 0.66, full: 0.45, soft: 0.8 }
const TAPS = 64
const GOLDEN = 2.39996
//
// A thing drawn right from its sprites lies within this many of its radius round its middle, if it
// tells no `half` of its own.
//
const HALF_IN_R = 1.8
//
// The layer the winking things' pictures are taken in: before all else of the frame (see FadeLayer.keep).
//
const FIRST_Z = -1000
const PLAIN = { opacity: 1 }
const EDGE = { wide: 1.3, copies: 12, strong: 0.3, line: 0.85 }
const TINT = 0.26
const GLEAM = { run: [0.1, 0.46], reach: 1.2, up: 0.4, r: 0.6, strong: 0.72 }
const SHADE = { z: CFG.visual.zIndex.ui - 1, clear: 10, far: 94, strong: 0.066 }
const SWING = { turn: 0.44, pace: 14, die: 3.4, end: [0.86, 0.55], grow: 0.09 }
const SPRING = {
  press: { down: [0, 0.153], back: [0.153, 0.103], tall: -0.2, wide: 0.12 },
  up: { rise: [0.153, 0.105], fall: [0.265, 0.23], tall: 0.16, wide: -0.04 },
  settle: { at: 0.56, long: 0.066, tall: -0.055 }
}
const AROUND = 'thing-around'
const SILHOUETTE = 'thing-silhouette'
const WARMTH = 'thing-warmth'
const SURROUND = 'thing-surround'
const OFFSETS = Array.from({ length: EDGE.copies }, (_, i) => {
  const turn = Math.PI * 2 * i / EDGE.copies
  return { x: Math.cos(turn) * EDGE.wide, y: Math.sin(turn) * EDGE.wide }
})
const AROUND_FRAG = `
uniform vec2 u_reach;
uniform float u_hollow;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  float near = 0.0;
  float all = 0.0;
  for (int i = 0; i < ${TAPS}; i++) {
    float off = sqrt((float(i) + 0.5) / ${TAPS}.0);
    float turn = float(i) * ${GOLDEN};
    float weight = 1.0 - off;
    near += weight * smoothstep(0.15, 0.6, texture2D(tex, uv + vec2(cos(turn), sin(turn)) * off * u_reach).a);
    all += weight;
  }
  float a = pow(min(1.0, near / all / ${GLOW.full}), ${GLOW.soft}) * color.a;
  a *= 1.0 - u_hollow * smoothstep(0.15, 0.6, texture2D(tex, uv).a);
  return vec4(color.rgb * a, a);
}
`
const SILHOUETTE_FRAG = `
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  float a = smoothstep(0.15, 0.6, texture2D(tex, uv).a) * color.a;
  return vec4(color.rgb * a, a);
}
`
const WARMTH_FRAG = `
uniform vec2 u_at;
uniform float u_r;
uniform float u_gleam;
uniform vec3 u_pale;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  float a = smoothstep(0.15, 0.6, texture2D(tex, uv).a);
  float off = 1.0 - min(1.0, distance(gl_FragCoord.xy, u_at) / u_r);
  vec3 lit = color.rgb * color.a;
  lit += (1.0 - lit) * u_pale / 255.0 * u_gleam * off * off;
  return vec4(lit * a, a);
}
`
const SURROUND_FRAG = `
uniform vec2 u_at;
uniform float u_clear;
uniform float u_far;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  float a = clamp((distance(gl_FragCoord.xy, u_at) - u_clear) / (u_far - u_clear), 0.0, 1.0) * color.a;
  return vec4(color.rgb * a, a);
}
`
const KEPT = 'winked'
const loadedFor = new WeakSet()
const winked = {}

/**
 * Creates a level's winking things.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {string} cfg.section - The level's section (its things' winks are remembered under it)
 * @param {(x: number, y: number) => void} cfg.onWink - A thing at (x, y) begins to wink
 * @param {Array<{name: string, under: number, over: number, isDone: () => boolean, at: () => ({x: number, y: number, r: number, half?: number, stage?: number}|null), way: string, stir: (move: {turn: number, wide: number, tall: number}) => void, draw: (paint: {opacity: number, color?: Object, shader?: string, blend?: number}, slot: number) => void, prepare?: (slot: number) => void, isHollow?: boolean, isAnew?: boolean, drawLine?: (paint: {opacity: number, color: Object}) => void, near?: number, isAside?: boolean, where?: () => ({x: number, y: number}|null)}>} cfg.things - Each
 *   one's name (several may share one), the layers under it and over it, whether he is past needing it; where its
 *   middle is and its radius (world px; null: not there now), how far from there all of it lies (HALF_IN_R), its stage; whether it hangs or stands (WAY); takes the move it
 *   draws itself by from its wink's start on; how it is drawn as it is now with a paint of ours, and what must be done before that once a frame (it keeps its picture in the slot told: FadeLayer.keep); whether it is
 *   a hollow, no light in it, only round it; its outline drawn by itself, for one with no silhouette of its own (a pool in the soil); how near he
 *   comes (px); whether it winks out of the order; whether its winks are forgotten by the next entry; where he glances at it as he needs it next (none: `at`)
 * @param {boolean} [cfg.isOnce=false] - A thing that has winked is done with: the next one's turn has come
 * @returns {Object} Halo inst
 */
export function create({ k, section, onWink, things, isOnce = false }) {
  loadedFor.has(k) || loadLook(k)
  winked[section] ??= new Set(get(`${section}.${KEPT}`, []))
  things.forEach(thing => thing.isAnew && forgetThing(winked[section], thing))
  const inst = { k, box: { x: 0, y: 0, w: 0, h: 0 }, section, onWink, isOnce, winked: winked[section], again: null, first: null, isBack: false, turn: null, now: null, next: null, seenFrom: { x: Infinity, y: Infinity }, lights: things.map(newLight), shown: null, t: 0, waitFor: START, canLook: true, v: k.vec2(0, 0), at: k.vec2(0, 0), colors: colorsOf(k) }
  k.add([k.z(FIRST_Z), { draw: () => takePictures(inst) }])
  inst.lights.forEach(light => {
    k.add([k.z(light.under), { draw: () => drawHalo(inst, light) }])
    k.add([k.z(light.over), { draw: () => drawOver(inst, light) }])
  })
  k.add([k.z(SHADE.z), { draw: () => drawShade(inst) }])
  return inst
}

/**
 * Runs the winks on.
 * @param {Object} inst - Halo inst
 * @param {number} dt - Frame delta
 * @param {{x: number, y: number}|null} hero - The hero's middle (null: none now)
 * @param {boolean} [canLook=true] - Whether he can look at a thing now
 */
export function onUpdate(inst, dt, hero, canLook = true) {
  inst.t += dt
  inst.shown && inst.t >= LOOK && (inst.shown = null)
  hero && (inst.waitFor -= dt)
  inst.canLook = canLook
  hero && !inst.isBack && comeBack(inst)
  hero && far(inst.seenFrom, hero) > STILL && takeTurn(inst, hero)
  inst.lights.forEach(light => {
    updateLight(inst, light, light.isAside || ((light.isAnew || light.name === inst.turn) && isNeeded(inst, light)) || light.name === inst.shown?.name ? hero : null)
    moveLight(light, momentOf(inst, light))
  })
}

/**
 * Where the thing he needs next is, whether it has winked already or not: of
 * several of its name the one nearest him.
 * @param {Object} inst - Halo inst
 * @param {{x: number, y: number}} hero - Where he is
 * @returns {{x: number, y: number}|null} Null: he needs none, or it is not there now
 */
export function nextTo(inst, hero) {
  const next = inst.lights.find(light => light.name === inst.turn && isNeeded(inst, light)) ?? nextLight(inst)
  if (!next) return null
  const spots = inst.lights.filter(({ name }) => name === next.name).map(({ where, at }) => (where ?? at)()).filter(Boolean)
  return spots.reduce((best, spot) => (best && far(best, hero) <= far(spot, hero) ? best : spot), null)
}

/**
 * Whose turn it is, for the layers panel: the one that winks, else the last that has and he is not
 * past, else the one to wink next; and the one that comes after it. One out of the order (isAside) takes no turn.
 * @param {Object} inst - Halo inst
 * @returns {{now: string|null, next: string|null}} Their names (null: none)
 */
export function turnOf({ now, next }) {
  return { now, next }
}

/**
 * The level starts anew for the hero (he has come back after a death): nothing
 * winks for START s.
 * @param {Object} inst - Halo inst
 */
export function restart(inst) {
  inst.shown = null
  inst.waitFor = START
}

/**
 * A level is started over from its beginning: all of its things wink again.
 * @param {string} section - The level's section
 */
export function forget(section) {
  winked[section]?.clear()
}

/**
 * Whether a thing is the one winking now, or just looked at after it has.
 * @param {Object} inst - Halo inst
 * @param {string} name - The thing's name
 * @returns {boolean}
 */
export function isWinking(inst, name) {
  return inst.shown?.name === name
}

/**
 * What the hero looks at now: the thing that has winked at him.
 * @param {Object} inst - Halo inst
 * @returns {{x: number, y: number}|null}
 */
export function lookAt(inst) {
  return inst.shown?.isThere ? inst.shown : null
}

//
// A thing that winks anew each time does so on the level's next entry too.
//
function forgetThing(winks, { name }) {
  [...winks].forEach(wink => wink.startsWith(`${name} `) && winks.delete(wink))
}
//
// The first of the things in order he still needs.
//
function nextLight(inst) {
  return inst.lights.find(light => isNeeded(inst, light))
}
//
// Whose turn it is as things are now, seen from where the hero is.
//
function takeTurn(inst, { x, y }) {
  Object.assign(inst.seenFrom, { x, y })
  inst.turn = (firstLight(inst) ?? nextLight(inst))?.name ?? null
  const winking = inst.shown && !inst.shown.isAside ? inst.shown.name : null
  tellTurn(inst, winking ?? (inst.isOnce ? lastWinked(inst) : null) ?? inst.turn)
}
//
// The panel's: that one, and the next after it he needs.
//
function tellTurn(inst, name) {
  const from = inst.lights.findIndex(light => light.name === name)
  inst.now = name
  inst.next = inst.lights.find((light, i) => i > from && light.name !== name && isNeeded(inst, light))?.name ?? null
}
function isNeeded(inst, light) {
  return !light.isAside && !(inst.isOnce && hasWinked(inst, light)) && !light.isDone()
}
//
// The level entered (its saved state is back by then): the one he had come to last is to wink again.
//
function comeBack(inst) {
  inst.isBack = true
  inst.again = lastWinked(inst)
  inst.first = inst.again ?? (inst.winked.size ? nextLight(inst)?.name ?? null : null)
}
//
// The one to wink first on his entry, till it has or he is past it.
//
function firstLight(inst) {
  return inst.first && inst.lights.find(light => light.name === inst.first && isNeeded(inst, light))
}
//
// Whether a thing is on the screen, its middle.
//
function isOnScreen({ k, v }, { x, y }) {
  const on = k.toScreen(v.set(x, y))
  return on.x > 0 && on.x < k.width() && on.y > 0 && on.y < k.height()
}
//
// The last that has winked and he is not past.
//
function lastWinked(inst) {
  const names = [...inst.winked].map(wink => wink.slice(0, wink.lastIndexOf(' '))).reverse()
  return names.find(name => inst.lights.some(light => light.name === name && !light.isAside && !light.isDone())) ?? null
}
function hasWinked({ winked, again }, light) {
  return light.name !== again && winked.has(winkOf(light))
}
//
// A thing begins to wink: remembered, for the next visits too.
//
function keepWink(inst, light) {
  const wink = winkOf(light)
  inst.again === light.name && (inst.again = null)
  inst.first = null
  light.isAside || tellTurn(inst, light.name)
  inst.winked.delete(wink)
  inst.winked.add(wink)
  light.isAnew || set(`${inst.section}.${KEPT}`, [...inst.winked].filter(one => !inst.lights.some(({ name, isAnew }) => isAnew && one.startsWith(`${name} `))))
}
function far(spot, hero) {
  return Math.hypot(spot.x - hero.x, spot.y - hero.y)
}
function newLight(thing) {
  return { near: NEAR, ...thing, x: 0, y: 0, r: 0, half: 0, stage: 0, slot: 0, isThere: false, move: { turn: 0, wide: 1, tall: 1 } }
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
  light.r = spot.r
  light.half = spot.half ?? spot.r * HALF_IN_R
  light.stage = spot.stage ?? 0
  if (inst.shown || !inst.canLook || inst.waitFor > 0 || hasWinked(inst, light)) return
  const isIn = light.name === inst.first ? isOnScreen(inst, light) : Math.hypot(light.x - hero.x, light.y - hero.y) <= light.near
  if (!isIn) return
  keepWink(inst, light)
  inst.shown = light
  inst.t = 0
  inst.lights.forEach(one => one.name === light.name && one.stir(one.move))
  inst.onWink(light.x, light.y)
}
//
// A thing's wink at the stage it is at: one for all of its name.
//
function winkOf({ name, stage }) {
  return `${name} ${stage}`
}
//
// How far a thing's wink, the first or the second, has gone (s past its DELAY; null: it does not wink now).
//
function momentOf(inst, light) {
  const t = inst.t < AGAIN ? inst.t : inst.t - AGAIN
  return inst.shown?.name === light.name && light.isThere && t < WINK ? t - DELAY : null
}
//
// How the thing stirs at that moment, told to its move.
//
function moveLight({ way, move }, u) {
  if (u === null || u <= 0) return Object.assign(move, { turn: 0, wide: 1, tall: 1 })
  if (way === WAY.HANGS) {
    move.turn = SWING.turn * Math.sin(u * SWING.pace) * Math.exp(-u * SWING.die) * (1 - beat(u, SWING.end))
    move.wide = move.tall = 1 + SWING.grow * swellAt(u)
    return
  }
  const { press, up, settle } = SPRING
  const down = beat(u, press.down) - beat(u, press.back)
  const rise = beat(u, up.rise) * (1 - beat(u, up.fall))
  move.wide = 1 + press.wide * down + up.wide * rise
  move.tall = 1 + press.tall * down + up.tall * rise + settle.tall * Math.exp(-(((u - settle.at) / settle.long) ** 2))
}
//
// A beat [from, how long] at a moment: 0 before it, 1 after, softly between.
//
function beat(u, [from, long]) {
  const v = Math.max(0, Math.min(1, (u - from) / long))
  return v * v * (3 - 2 * v)
}
function comesAndGoes(u, { rise, fall }) {
  return beat(u, rise) * (1 - beat(u, fall))
}
function swellAt(u) {
  return comesAndGoes(u, SWELL)
}
//
// How bright a thing's light is that moment of its wink.
//
function lightAt(u) {
  return u === null ? 0 : comesAndGoes(u, LIGHT)
}
function wideAt({ r }, u) {
  return (GLOW.base + GLOW.more * r) * (1 + SWELL.glow * swellAt(u))
}
//
// The pictures of all that shine now, each in a slot of its own.
//
function takePictures(inst) {
  let slot = 0
  for (let i = 0; i < inst.lights.length; i++) {
    const light = inst.lights[i]
    const u = momentOf(inst, light)
    if (lightAt(u) <= 0) continue
    light.slot = slot++
    light.prepare ? light.prepare(light.slot) : keepPicture(inst, light, wideAt(light, u))
  }
}
//
// Behind the thing: the glow round its outline, then the line round it.
//
function drawHalo(inst, light) {
  const u = momentOf(inst, light)
  const bright = lightAt(u)
  if (bright <= 0) return
  const { k, v, colors } = inst
  const uniform = { u_reach: FadeLayer.keptReach(k, wideAt(light, u), light.slot), u_hollow: light.isHollow ? 1 : 0 }
  FadeLayer.layKept(k, { opacity: GLOW.strong * bright, color: colors.glow, shader: AROUND, uniform, blend: k.BlendMode.Screen }, light.slot)
  if (light.isHollow) return
  const paint = { opacity: bright * EDGE.strong, color: colors.edge, shader: SILHOUETTE }
  OFFSETS.forEach(({ x, y }) => {
    k.pushTransform()
    k.pushTranslate(v.set(x, y))
    light.draw(paint, light.slot)
    k.popTransform()
  })
}
//
// The picture of one drawn right from its sprites, with room for its glow round it.
//
function keepPicture({ k, box }, { x, y, half, draw, slot }, wide) {
  const reach = half + wide
  Object.assign(box, { x: x - reach, y: y - reach, w: reach * 2, h: reach * 2 })
  FadeLayer.keep(k, box, () => draw(PLAIN), slot)
}
//
// Over the thing: its own warmth, and the gleam running over one that hangs.
//
function drawOver(inst, light) {
  const u = momentOf(inst, light)
  const bright = lightAt(u)
  if (bright <= 0) return
  const { k, colors } = inst
  if (light.drawLine) return light.drawLine({ opacity: bright * EDGE.line, color: colors.edge })
  const isGleaming = light.way === WAY.HANGS
  const along = (beat(u, GLEAM.run) * 2 - 1) * GLEAM.reach
  const zoom = placeOnScreen(inst, light.x + along * light.r, light.y - GLEAM.up * light.r)
  const uniform = { u_at: inst.at, u_r: GLEAM.r * light.r * zoom, u_gleam: isGleaming ? GLEAM.strong * swellAt(u) : 0, u_pale: colors.gleam }
  light.draw({ opacity: bright * TINT, color: colors.tint, shader: WARMTH, uniform, blend: k.BlendMode.Screen }, light.slot)
}
//
// All round the thing a touch darker while it winks.
//
function drawShade(inst) {
  const { k, shown, colors, at } = inst
  const u = shown && momentOf(inst, shown)
  if (u === null) return
  const zoom = placeOnScreen(inst, shown.x, shown.y)
  const uniform = { u_at: at, u_clear: (shown.r + SHADE.clear) * zoom, u_far: (shown.r + SHADE.far) * zoom }
  k.drawRect({ width: k.width(), height: k.height(), fixed: true, color: colors.shade, opacity: SHADE.strong * comesAndGoes(u, DIM), shader: SURROUND, uniform })
}
//
// A world spot in the canvas's own px, from its lower left corner (inst.at);
// how many of them a world px takes is given back.
//
function placeOnScreen({ k, at }, x, y) {
  const { width, height } = k.canvas
  const zoom = width / k.width()
  const on = k.toScreen(k.vec2(x, y))
  at.x = on.x * zoom
  at.y = height - on.y * zoom
  return zoom * k.getCamScale().x
}
//
// The shaders, once a live k.
//
function loadLook(k) {
  loadedFor.add(k)
  k.loadShader(AROUND, null, AROUND_FRAG)
  k.loadShader(SILHOUETTE, null, SILHOUETTE_FRAG)
  k.loadShader(WARMTH, null, WARMTH_FRAG)
  k.loadShader(SURROUND, null, SURROUND_FRAG)
}
function colorsOf(k) {
  return Object.fromEntries(Object.entries(CFG.visual.colors.halo).map(([name, hex]) => [name, k.rgb(...parseHex(hex))]))
}
