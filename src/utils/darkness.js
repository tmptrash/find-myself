import { parseHex } from './helper.js'
//
// A dark place in a level, and the small lights that show what is in it.
// Its area (world px, fixed whatever the camera does) is an outline of
// its own — no collision shape — feathered `feather` px soft, times what
// the level makes of it at a point (coverAt: an entrance fading in), deep
// in it (depthAt 0 … 1) the darker; what blocks light there (solidAt: the
// soil) is read from the level once. All three are baked once into a map
// texture (MAP_STEP world px a texel: cover, depth, soil — a data map,
// never seen, so no film grain on it).
// Every frame the light there is worked out on the GPU (a shader of its
// own) into a framebuffer STEP world px a texel, fixed to the world's grid
// (no swimming as the camera moves) and FB_PAD texels past the view:
// - without light the world there keeps `near` of its light by the area's
//   entrance and `far` of it deepest in (look; tinted `tint`, its hue —
//   the hero still sees that the cave goes on, not where its edges are);
// - each light (makeLight: where it is, how far it reaches, its colour and
//   power, a little natural flicker) falls off as the square of what is
//   left of its reach; on its way it is dimmed by the soil it goes through
//   (OCCLUDE samples along it: to 1/e by every PENETRATE px of soil — soil
//   faces toward it lit, never anything through a wall or a ceiling), and
//   the bodies by it (cfg.shades) throw its shadows — soft, SOFT of a
//   body's radius at it, SPREAD more a px on past it;
// - lights add up and the ambient (cfg.ambient times look.ambient) with
//   them, eased toward full light (never past it: no blown-out spots).
// That light is then laid over the world under it with a multiply (the
// world's own colours, lit), and the dark's air (look.air, as much as it
// is dark) added over it: a deep blue-green black, never a flat grey.
// MAX_LIGHTS lights and MAX_SHADES bodies the nearest the view at the
// most (the level gives up to LIST_ROOM times as many shades).
//
const LIGHT_SHADER = 'darkness-light'
const AIR_SHADER = 'darkness-air'
const MAX_LIGHTS = 16
const MAX_SHADES = 10
const LIST_ROOM = 4
const STEP = 4
const MAP_STEP = 4
const FB_PAD = 2
const OCCLUDE = 16
const PENETRATE = 10
const LIGHT_CLEAR = 8
const SOFT = 0.35
const SPREAD = 0.06
const BLUR_PASSES = 3
const SOIL_TAPS = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
const SOIL_TAP = 0.25
//
// A light's flicker: two slow waves of its own (FLICKER_HZ, mixed
// FLICKER_MIX), its seed setting where in them it is — never in step with
// another's.
//
const FLICKER_HZ = [1.3, 3.1]
const FLICKER_MIX = [0.6, 0.4]
const SEED_MIX = 2.3
const BYTE_MAX = 255
const HALF = 0.5
const TAU = Math.PI * 2
const shadersFor = new WeakSet()
const buffersFor = new WeakMap()
const mapsFor = new WeakMap()
const bakes = new Map()
const FRAG_HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
`
const LIGHT_FRAG = `${FRAG_HEAD}
uniform vec2 u_lights[${MAX_LIGHTS}];
uniform float u_reach[${MAX_LIGHTS}];
uniform float u_lr[${MAX_LIGHTS}];
uniform float u_lg[${MAX_LIGHTS}];
uniform float u_lb[${MAX_LIGHTS}];
uniform vec2 u_shades[${MAX_SHADES}];
uniform float u_shadeR[${MAX_SHADES}];
uniform vec2 u_mapPos;
uniform vec2 u_mapSize;
uniform float u_near;
uniform float u_far;
uniform vec3 u_tint;
uniform vec3 u_ambient;
uniform float u_byte;
uniform float u_pen;
uniform float u_clear;
uniform float u_soft;
uniform float u_spread;
float shadowOf(vec2 w, vec2 light, vec2 v, float d) {
  float vv = max(dot(v, v), 1.0);
  float lit = 1.0;
  for (int j = 0; j < ${MAX_SHADES}; j++) {
    float r = u_shadeR[j];
    if (r <= 0.0) continue;
    vec2 c = u_shades[j] - light;
    float t = dot(c, v) / vv;
    if (t <= 0.0 || t >= 1.0) continue;
    vec2 s = w - u_shades[j];
    if (dot(s, s) < r * r) continue;
    float off = length(c - v * t);
    float soft = r * u_soft + d * (1.0 - t) * u_spread;
    lit *= smoothstep(r - soft, r + soft, off);
  }
  return lit;
}
float soilOn(sampler2D tex, vec2 light, vec2 v, float d) {
  float from = min(0.5, u_clear / max(d, 1.0));
  float soil = 0.0;
  for (int s = 0; s < ${OCCLUDE}; s++) {
    float t = from + (1.0 - from) * (float(s) + 0.5) / ${OCCLUDE}.0;
    soil += texture2D(tex, (light + v * t - u_mapPos) / u_mapSize).b;
  }
  return soil * d * (1.0 - from) / ${OCCLUDE}.0;
}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return vec4(1.0);
  vec4 m = texture2D(tex, uv);
  if (m.r <= 0.0) return vec4(1.0);
  vec2 w = u_mapPos + uv * u_mapSize;
  vec3 base = mix(u_near, u_far, m.g) * u_tint / max((u_tint.r + u_tint.g + u_tint.b) / 3.0, 1.0);
  vec3 lit = u_ambient / u_byte;
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    float reach = u_reach[i];
    if (reach <= 0.0) continue;
    vec2 v = w - u_lights[i];
    float d = length(v);
    if (d >= reach) continue;
    float f = 1.0 - d / reach;
    float glow = f * f * exp(-soilOn(tex, u_lights[i], v, d) / u_pen) * shadowOf(w, u_lights[i], v, d);
    lit += vec3(u_lr[i], u_lg[i], u_lb[i]) * glow;
  }
  vec3 light = base + (vec3(1.0) - base) * (vec3(1.0) - exp(-lit));
  return vec4(mix(vec3(1.0), light, m.r), 1.0);
}
`
const AIR_FRAG = `${FRAG_HEAD}
uniform vec3 u_air;
uniform float u_byte;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  return vec4(u_air / u_byte * (1.0 - texture2D(tex, uv).g), 1.0);
}
`

/**
 * Makes a dark area of a level with its lights (see the header); drawn at
 * its z over everything under it.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.z - Draw layer (over the world it darkens, under the HUD)
 * @param {Object} cfg.area - The dark area (world px; one object per level: its bake is kept by it)
 * @param {string} cfg.area.id - Its name (its map's sprite)
 * @param {number} cfg.area.x - Left of the rect its map covers
 * @param {number} cfg.area.y - Top of that rect
 * @param {number} cfg.area.w - Its width
 * @param {number} cfg.area.h - Its height
 * @param {Array<Array<number>>} cfg.area.outline - [x, y] points round the dark (inside the rect, its feather too)
 * @param {number} cfg.area.feather - How soft its edge is (px)
 * @param {(x: number, y: number) => number} cfg.area.coverAt - How much of the dark there is at a point besides the outline (0 … 1)
 * @param {(x: number, y: number) => number} cfg.area.depthAt - How deep in the dark a point is (0: its entrance … 1)
 * @param {(x: number, y: number) => boolean} cfg.area.solidAt - Whether a point blocks light (soil)
 * @param {Object} cfg.look - How the dark looks
 * @param {number} cfg.look.near - How much light the world keeps unlit by the entrance (0 … 1)
 * @param {number} cfg.look.far - The same deepest in
 * @param {string} cfg.look.tint - The dark's hue (hex: its light times this, scaled to be as bright as white on the whole)
 * @param {string} cfg.look.air - The dark's own air added over it (hex, very dark)
 * @param {string} cfg.look.ambient - The colour of the ambient light (hex)
 * @param {() => Array<Object>} [cfg.lights] - Lights the level keeps (makeLight), each frame
 * @param {(out: Array<{x: number, y: number, r: number}>) => number} [cfg.shades] - Writes the bodies throwing shadows (middles, radii); how many
 * @param {() => number} [cfg.ambient] - How much ambient light there is now (0 … 1)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether it is drawn
 * @returns {Object} Darkness inst
 */
export function create(cfg) {
  const { k } = cfg
  loadShaders(k)
  const look = cfg.look
  const inst = {
    k,
    area: cfg.area,
    lights: cfg.lights ?? null,
    shades: cfg.shades ?? null,
    ambient: cfg.ambient ?? null,
    getView: cfg.getView,
    isShown: cfg.isShown ?? null,
    added: [],
    picked: [],
    shadeList: Array.from({ length: MAX_SHADES * LIST_ROOM }, () => ({ x: 0, y: 0, r: 0 })),
    ambientColor: parseHex(look.ambient),
    mapName: `darkness-${cfg.area.id}`,
    fb: frameBuffer(k),
    uniform: {
      u_lights: Array.from({ length: MAX_LIGHTS }, () => k.vec2(0, 0)),
      u_reach: new Array(MAX_LIGHTS).fill(0),
      u_lr: new Array(MAX_LIGHTS).fill(0),
      u_lg: new Array(MAX_LIGHTS).fill(0),
      u_lb: new Array(MAX_LIGHTS).fill(0),
      u_shades: Array.from({ length: MAX_SHADES }, () => k.vec2(0, 0)),
      u_shadeR: new Array(MAX_SHADES).fill(0),
      u_mapPos: k.vec2(cfg.area.x, cfg.area.y),
      u_mapSize: k.vec2(cfg.area.w, cfg.area.h),
      u_near: look.near,
      u_far: look.far,
      u_tint: k.rgb(...parseHex(look.tint)),
      u_ambient: k.rgb(0, 0, 0),
      u_byte: BYTE_MAX,
      u_pen: PENETRATE,
      u_clear: LIGHT_CLEAR,
      u_soft: SOFT,
      u_spread: SPREAD
    },
    pass: null,
    multiply: null,
    air: null
  }
  inst.pass = { pos: k.vec2(0, 0), width: k.width(), height: k.height(), fixed: true, tex: null, quad: k.quad(0, 0, 1, 1), shader: LIGHT_SHADER, uniform: inst.uniform }
  inst.multiply = { pos: k.vec2(0, 0), width: 0, height: 0, tex: inst.fb.fb.tex, quad: k.quad(0, 0, 1, 1), flipY: true, blend: k.BlendMode.Multiply }
  inst.air = { ...inst.multiply, quad: inst.multiply.quad, pos: inst.multiply.pos, blend: k.BlendMode.Add, shader: AIR_SHADER, uniform: { u_air: k.rgb(...parseHex(look.air)), u_byte: BYTE_MAX } }
  inst.paint = () => paintLight(inst)
  mapsFor.get(k)?.has(inst.mapName) || loadMap(k, inst.mapName, cfg.area)
  k.add([k.z(cfg.z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * A light for a dark area: added to it (addLight), or kept by the level
 * and given each frame (cfg.lights). Move it by its x and y; its power
 * may change too.
 * @param {Object} cfg
 * @param {number} cfg.x - World X
 * @param {number} cfg.y - World Y
 * @param {number} cfg.r - How far it reaches (px)
 * @param {number} cfg.power - How strong it is (1: lights a spot by it nearly fully)
 * @param {string} cfg.color - Its colour (hex)
 * @param {number} [cfg.flicker=0] - How much its power wavers (0 … 1)
 * @param {number} [cfg.seed] - Where in its flicker it is (any number)
 * @returns {{x: number, y: number, r: number, power: number, color: Array<number>, flicker: number, seed: number}}
 */
export function makeLight(cfg) {
  const [r, g, b] = parseHex(cfg.color)
  return { x: cfg.x, y: cfg.y, r: cfg.r, power: cfg.power, color: [r / BYTE_MAX, g / BYTE_MAX, b / BYTE_MAX], flicker: cfg.flicker ?? 0, seed: cfg.seed ?? Math.random() * TAU }
}

/**
 * Adds a light to the area (it shines there till it is removed).
 * @param {Object} inst - Darkness inst
 * @param {Object} light - From makeLight
 * @returns {Object} The light
 */
export function addLight(inst, light) {
  inst.added.includes(light) || inst.added.push(light)
  return light
}

/**
 * Takes a light added to the area away.
 * @param {Object} inst - Darkness inst
 * @param {Object} light - One added (addLight)
 */
export function removeLight(inst, light) {
  const i = inst.added.indexOf(light)
  i >= 0 && inst.added.splice(i, 1)
}
//
// The dark's two shaders (once per live k).
//
function loadShaders(k) {
  if (shadersFor.has(k)) return
  k.loadShader(LIGHT_SHADER, null, LIGHT_FRAG)
  k.loadShader(AIR_SHADER, null, AIR_FRAG)
  shadersFor.add(k)
}
//
// The framebuffer the light is worked out into (once per live k: its size
// is the screen's, which a resize reboots the engine for), smoothed when
// it is laid over the world.
//
function frameBuffer(k) {
  if (buffersFor.has(k)) return buffersFor.get(k)
  const fb = k.makeCanvas(Math.ceil(k.width() / STEP) + FB_PAD * 2 + 1, Math.ceil(k.height() / STEP) + FB_PAD * 2 + 1)
  const tex = fb.fb.tex
  const gl = tex.ctx.gl
  tex.bind()
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  tex.unbind()
  buffersFor.set(k, fb)
  return fb
}
//
// The area's map (see the header), baked once a page, loaded once per
// live k.
//
function loadMap(k, name, area) {
  bakes.has(name) || bakes.set(name, bakeMap(area))
  k.loadSprite(name, bakes.get(name), { singular: true, filter: 'linear' })
  mapsFor.has(k) || mapsFor.set(k, new Set())
  mapsFor.get(k).add(name)
}
function bakeMap(area) {
  const w = Math.ceil(area.w / MAP_STEP)
  const h = Math.ceil(area.h / MAP_STEP)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  for (let i = 0; i < area.outline.length; i++) ctx.lineTo((area.outline[i][0] - area.x) / MAP_STEP, (area.outline[i][1] - area.y) / MAP_STEP)
  ctx.closePath()
  ctx.fill()
  const image = ctx.getImageData(0, 0, w, h)
  const cover = new Float32Array(w * h)
  for (let i = 0; i < cover.length; i++) cover[i] = image.data[i * 4] / BYTE_MAX
  blur(cover, w, h, Math.max(1, Math.round(area.feather / MAP_STEP / Math.sqrt(BLUR_PASSES))))
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) writeTexel(area, image.data, (j * w + i) * 4, area.x + (i + HALF) * MAP_STEP, area.y + (j + HALF) * MAP_STEP, cover[j * w + i])
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}
//
// One texel of the map: its cover, its depth and its soil (SOIL_TAPS
// points round its middle), opaque (its colour kept as it is).
//
function writeTexel(area, data, at, x, y, cover) {
  let soil = 0
  for (let t = 0; t < SOIL_TAPS.length; t++) area.solidAt(x + SOIL_TAPS[t][0] * MAP_STEP * HALF * HALF, y + SOIL_TAPS[t][1] * MAP_STEP * HALF * HALF) && (soil += SOIL_TAP)
  data[at] = Math.round(cover * area.coverAt(x, y) * BYTE_MAX)
  data[at + 1] = Math.round(area.depthAt(x, y) * BYTE_MAX)
  data[at + 2] = Math.round(soil * BYTE_MAX)
  data[at + 3] = BYTE_MAX
}
//
// A field blurred by boxes `r` texels each way, BLUR_PASSES times across
// and down (near enough a gaussian).
//
function blur(field, w, h, r) {
  const line = new Float32Array(Math.max(w, h))
  for (let pass = 0; pass < BLUR_PASSES; pass++) {
    for (let j = 0; j < h; j++) boxLine(field, line, j * w, 1, w, r)
    for (let i = 0; i < w; i++) boxLine(field, line, i, w, h, r)
  }
}
function boxLine(field, line, start, stride, n, r) {
  for (let i = 0; i < n; i++) line[i] = field[start + i * stride]
  let sum = 0
  for (let i = -r; i <= r; i++) sum += line[Math.max(0, Math.min(n - 1, i))]
  for (let i = 0; i < n; i++) {
    field[start + i * stride] = sum / (r * 2 + 1)
    sum += line[Math.min(n - 1, i + r + 1)] - line[Math.max(0, i - r)]
  }
}
//
// The light worked out for the view (see the header), then laid over the
// world there — the part of it in the area — and the dark's air with it.
//
function onDraw(inst) {
  if (inst.isShown && !inst.isShown()) return
  const tex = inst.k.getSprite(inst.mapName)?.data?.frames?.[0]?.tex
  if (!tex) return
  const view = inst.getView()
  const a = inst.area
  const x1 = Math.max(view.left, a.x)
  const x2 = Math.min(view.right, a.x + a.w)
  const y1 = Math.max(view.top, a.y)
  const y2 = Math.min(view.bottom, a.y + a.h)
  if (x2 <= x1 || y2 <= y1) return
  const fb = inst.fb
  const ox = Math.floor(view.left / STEP) * STEP - FB_PAD * STEP
  const oy = Math.floor(view.top / STEP) * STEP - FB_PAD * STEP
  const spanW = fb.width * STEP
  const spanH = fb.height * STEP
  setLights(inst, view)
  setShades(inst, view)
  const level = inst.ambient ? inst.ambient() : 0
  const u = inst.uniform
  u.u_ambient.r = inst.ambientColor[0] * level
  u.u_ambient.g = inst.ambientColor[1] * level
  u.u_ambient.b = inst.ambientColor[2] * level
  const pass = inst.pass
  pass.tex = tex
  pass.quad.x = (ox - a.x) / a.w
  pass.quad.y = (oy - a.y) / a.h
  pass.quad.w = spanW / a.w
  pass.quad.h = spanH / a.h
  fb.draw(inst.paint)
  const over = inst.multiply
  over.pos.x = x1
  over.pos.y = y1
  over.width = x2 - x1
  over.height = y2 - y1
  over.quad.x = (x1 - ox) / spanW
  over.quad.y = 1 - (y2 - oy) / spanH
  over.quad.w = (x2 - x1) / spanW
  over.quad.h = (y2 - y1) / spanH
  inst.air.width = over.width
  inst.air.height = over.height
  inst.k.drawUVQuad(over)
  inst.k.drawUVQuad(inst.air)
}
//
// The light over the framebuffer's world rect, into it.
//
function paintLight(inst) {
  inst.k.drawUVQuad(inst.pass)
}
//
// The lights shining into the view (the level's and those added), the
// nearest its middle first, flickering, into the shader's slots.
//
function setLights(inst, view) {
  const picked = inst.picked
  picked.length = 0
  inst.lights && pickLights(picked, inst.lights(), view)
  pickLights(picked, inst.added, view)
  const midX = (view.left + view.right) * HALF
  const midY = (view.top + view.bottom) * HALF
  nearestFirst(picked, Math.min(picked.length, MAX_LIGHTS), midX, midY)
  const u = inst.uniform
  const t = inst.k.time()
  for (let i = 0; i < MAX_LIGHTS; i++) {
    const light = i < picked.length ? picked[i] : null
    const power = light ? light.power * (1 + light.flicker * flickerOf(light.seed, t)) : 0
    u.u_lights[i].x = light ? light.x : 0
    u.u_lights[i].y = light ? light.y : 0
    u.u_reach[i] = light && power > 0 ? light.r : 0
    u.u_lr[i] = light ? light.color[0] * power : 0
    u.u_lg[i] = light ? light.color[1] * power : 0
    u.u_lb[i] = light ? light.color[2] * power : 0
  }
}
function pickLights(picked, list, view) {
  for (let i = 0; i < list.length; i++) {
    const l = list[i]
    l.power > 0 && l.x + l.r > view.left && l.x - l.r < view.right && l.y + l.r > view.top && l.y - l.r < view.bottom && picked.push(l)
  }
}
function flickerOf(seed, t) {
  return FLICKER_MIX[0] * Math.sin(t * FLICKER_HZ[0] * TAU + seed) + FLICKER_MIX[1] * Math.sin(t * FLICKER_HZ[1] * TAU + seed * SEED_MIX)
}
//
// The bodies by the view (the level's), the nearest its middle first, into
// the shader's slots.
//
function setShades(inst, view) {
  const count = inst.shades ? inst.shades(inst.shadeList) : 0
  const n = nearestFirst(inst.shadeList, Math.min(count, MAX_SHADES), (view.left + view.right) * HALF, (view.top + view.bottom) * HALF, count)
  const u = inst.uniform
  for (let i = 0; i < MAX_SHADES; i++) {
    const shade = i < n ? inst.shadeList[i] : null
    u.u_shades[i].x = shade ? shade.x : 0
    u.u_shades[i].y = shade ? shade.y : 0
    u.u_shadeR[i] = shade ? shade.r : 0
  }
}
//
// The `most` of a list's first `count` entries (all of it by default)
// nearest a point moved to its front, picked one by one; how many there
// are then.
//
function nearestFirst(list, most, x, y, count = list.length) {
  if (count <= most) return most
  for (let i = 0; i < most; i++) {
    let best = i
    let near = Infinity
    for (let j = i; j < count; j++) {
      const d = (list[j].x - x) ** 2 + (list[j].y - y) ** 2
      if (d >= near) continue
      near = d
      best = j
    }
    const pick = list[best]
    list[best] = list[i]
    list[i] = pick
  }
  return most
}
