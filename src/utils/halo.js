import { CFG } from '../cfg.js'
import { parseHex } from './helper.js'
import { get, set } from './progress.js'
//
// What the hero needs now winks at him as he comes up to it: as he gets within
// NEAR px of such a thing (its own `near`) it winks, WINK s long, and is as it was
// again. Its soft look is after flatline's sketch: a round warm glow comes up behind
// the thing (GLOW), a thin pale line runs round its outline (EDGE), it warms a little
// itself (TINT), what lies farther round it grows a touch darker (SHADE), and it stirs:
// one that hangs swings on its stalk, grows a little and a gleam runs over it (SWING,
// GLEAM), one that stands gives and springs back up on its foot (SPRING). How it stirs is
// told to the thing by its `move` (turn: radians, wide and tall: of its size), which it
// draws itself by, so its light goes along with it. Nothing flies off it. It winks once
// (`winked`, by the level's section, kept with its progress but for those out of the order: not again as he comes up to it
// anew or after a death; all of the level's do so again once
// it is started over from the menu: forget) — only the one he had come to as he left the level, the last that
// has winked and he is not past, does so once again on his next entry (`again`) —, and once more as it comes to its next `stage` — START s
// after a level's entry or a comeback at the soonest (restart). He looks at it for
// LOOK s (lookAt), while it is there. The things are given in the order he needs them: only the
// first he is not past (`isDone`) nor has made use of since the level started
// anew (use) may wink —
// with all of its name together (the bombs in their trees), as he comes near
// any of them. One that stands aside of that order (`isAside`: an apple just
// grown) winks whatever he needs now, after what is winking. Each
// has a layer right under its own and one right over it. The level hears
// of a thing once, as it begins to wink (onWink), and lets its sound be heard
// there (wink-sound.js), SOUND_IN s later: with its light. Nothing winks while he cannot
// look (his eyes shut, dizzy after a fall).
//
export const WAY = { HANGS: 'hangs', STANDS: 'stands' }
const WINK = 1.7
const NEAR = 300
const LOOK = 3
const START = 1.6
//
// The sketch's beats, each [from, how long] in s from DELAY s after the wink's start.
//
const DELAY = 0.08
export const SOUND_IN = DELAY
const LIGHT = { rise: [-0.09, 0.32], fall: [0.58, 0.86] }
const SWELL = { rise: [0.03, 0.19], fall: [0.27, 0.49], glow: 0.17 }
const DIM = { rise: [-DELAY, 0.48], fall: [0.82, 0.76] }
//
// The glow, px: `base` and `more` of the thing's radius `r`; the line round
// it, px wide, laid as COPIES of its silhouette moved off it — or, of one that draws its
// outline by itself (drawLine), that `line` strong over it.
//
const GLOW = { sprite: 'wink-glow-v1', size: 128, base: 10, more: 1.25, strong: 0.66, stops: [[0, 1], [0.22, 0.78], [0.55, 0.3], [1, 0]] }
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
const SILHOUETTE = 'thing-silhouette'
const WARMTH = 'thing-warmth'
const SURROUND = 'thing-surround'
const OFFSETS = Array.from({ length: EDGE.copies }, (_, i) => {
  const turn = Math.PI * 2 * i / EDGE.copies
  return { x: Math.cos(turn) * EDGE.wide, y: Math.sin(turn) * EDGE.wide }
})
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
 * @param {Array<{name: string, under: number, over: number, isDone: () => boolean, at: () => ({x: number, y: number, r: number, stage?: number}|null), way: string, stir: (move: {turn: number, wide: number, tall: number}) => void, draw: (paint: {opacity: number, color?: Object, shader?: string, blend?: number}) => void, prepare?: () => void, glow?: {x: number, y: number, w: number, h: number}, drawLine?: (paint: {opacity: number, color: Object}) => void, near?: number, isAside?: boolean, where?: () => ({x: number, y: number}|null)}>} cfg.things - Each
 *   one's name (several may share one), the layers under it and over it, whether he is past needing it; where its
 *   middle is and its radius (world px; null: not there now), its stage; whether it hangs or stands (WAY); takes the move it
 *   draws itself by from its wink's start on; how it is drawn as it is now with a paint of ours, and what must be done before that each time; its glow's middle and size, where it is not round its
 *   middle; its outline drawn by itself, for one with no silhouette of its own (a pool in the soil); how near he
 *   comes (px); whether it winks out of the order; where he glances at it as he needs it next (none: `at`)
 * @param {boolean} [cfg.isOnce=false] - A thing that has winked is done with: the next one's turn has come
 * @returns {Object} Halo inst
 */
export function create({ k, section, onWink, things, isOnce = false }) {
  loadedFor.has(k) || loadLook(k)
  winked[section] ??= new Set(get(`${section}.${KEPT}`, []))
  const inst = { k, section, onWink, isOnce, winked: winked[section], again: null, isBack: false, used: {}, lights: things.map(newLight), shown: null, t: 0, waitFor: START, canLook: true, v: k.vec2(0, 0), at: k.vec2(0, 0), colors: colorsOf(k) }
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
  inst.isBack || inst.waitFor > 0 || comeBack(inst)
  inst.canLook = canLook
  const next = nextLight(inst)
  inst.lights.forEach(light => {
    updateLight(inst, light, light.isAside || light.name === next?.name || light.name === inst.shown?.name ? hero : null)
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
  const next = nextLight(inst)
  if (!next) return null
  const spots = inst.lights.filter(({ name }) => name === next.name).map(({ where, at }) => (where ?? at)()).filter(Boolean)
  return spots.reduce((best, spot) => (best && far(best, hero) <= far(spot, hero) ? best : spot), null)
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
 * A level is started over from its beginning: all of its things wink again.
 * @param {string} section - The level's section
 */
export function forget(section) {
  winked[section]?.clear()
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
// The first of the things in order he still needs.
//
function nextLight(inst) {
  const { lights, used, isOnce } = inst
  return lights.find(light => !light.isAside && !used[light.name] && !(isOnce && hasWinked(inst, light)) && !light.isDone())
}
//
// The level entered (its saved state is back by then): the one he had come to last is to wink again.
//
function comeBack(inst) {
  inst.isBack = true
  const names = [...inst.winked].map(wink => wink.slice(0, wink.lastIndexOf(' '))).reverse()
  inst.again = names.find(name => inst.lights.some(light => light.name === name && !light.isAside && !light.isDone())) ?? null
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
  inst.winked.delete(wink)
  inst.winked.add(wink)
  light.isAside || set(`${inst.section}.${KEPT}`, [...inst.winked].filter(one => !inst.lights.some(({ name, isAside }) => isAside && one.startsWith(`${name} `))))
}
function far(spot, hero) {
  return Math.hypot(spot.x - hero.x, spot.y - hero.y)
}
function newLight(thing) {
  return { near: NEAR, ...thing, x: 0, y: 0, r: 0, stage: 0, isThere: false, move: { turn: 0, wide: 1, tall: 1 } }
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
  light.stage = spot.stage ?? 0
  if (inst.shown || !inst.canLook || inst.waitFor > 0 || hasWinked(inst, light)) return
  if (Math.hypot(light.x - hero.x, light.y - hero.y) > light.near) return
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
// How far a thing's wink has gone (s past its DELAY; null: it does not wink now).
//
function momentOf(inst, light) {
  return inst.shown?.name === light.name && light.isThere && inst.t < WINK ? inst.t - DELAY : null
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
// Behind the thing: the round glow, then the line round its outline.
//
function drawHalo(inst, light) {
  const u = momentOf(inst, light)
  const bright = u === null ? 0 : comesAndGoes(u, LIGHT)
  if (bright <= 0) return
  const { k, v, colors } = inst
  const size = (GLOW.base + GLOW.more * light.r) * 2
  const grown = 1 + SWELL.glow * swellAt(u)
  const { x: midX, y: midY, w, h } = light.glow ?? { x: light.x, y: light.y, w: size, h: size }
  k.drawSprite({ sprite: GLOW.sprite, pos: v.set(midX, midY), anchor: 'center', width: w * grown, height: h * grown, color: colors.glow, opacity: GLOW.strong * bright, blend: k.BlendMode.Screen })
  if (light.drawLine) return
  light.prepare?.()
  const paint = { opacity: bright * EDGE.strong, color: colors.edge, shader: SILHOUETTE }
  OFFSETS.forEach(({ x, y }) => {
    k.pushTransform()
    k.pushTranslate(v.set(x, y))
    light.draw(paint)
    k.popTransform()
  })
}
//
// Over the thing: its own warmth, and the gleam running over one that hangs.
//
function drawOver(inst, light) {
  const u = momentOf(inst, light)
  const bright = u === null ? 0 : comesAndGoes(u, LIGHT)
  if (bright <= 0) return
  const { k, colors } = inst
  if (light.drawLine) return light.drawLine({ opacity: bright * EDGE.line, color: colors.edge })
  const isGleaming = light.way === WAY.HANGS
  const along = (beat(u, GLEAM.run) * 2 - 1) * GLEAM.reach
  const zoom = placeOnScreen(inst, light.x + along * light.r, light.y - GLEAM.up * light.r)
  const uniform = { u_at: inst.at, u_r: GLEAM.r * light.r * zoom, u_gleam: isGleaming ? GLEAM.strong * swellAt(u) : 0, u_pale: colors.gleam }
  light.prepare?.()
  light.draw({ opacity: bright * TINT, color: colors.tint, shader: WARMTH, uniform, blend: k.BlendMode.Screen })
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
// The three shaders and the glow's soft disc, once a live k.
//
function loadLook(k) {
  loadedFor.add(k)
  k.loadShader(SILHOUETTE, null, SILHOUETTE_FRAG)
  k.loadShader(WARMTH, null, WARMTH_FRAG)
  k.loadShader(SURROUND, null, SURROUND_FRAG)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = GLOW.size
  const ctx = canvas.getContext('2d')
  const half = GLOW.size / 2
  const disc = ctx.createRadialGradient(half, half, 0, half, half, half)
  GLOW.stops.forEach(([at, alpha]) => disc.addColorStop(at, `rgba(255, 255, 255, ${alpha})`))
  ctx.fillStyle = disc
  ctx.fillRect(0, 0, GLOW.size, GLOW.size)
  k.loadSprite(GLOW.sprite, canvas, { filter: 'linear', singular: true })
}
function colorsOf(k) {
  return Object.fromEntries(Object.entries(CFG.visual.colors.halo).map(([name, hex]) => [name, k.rgb(...parseHex(hex))]))
}
