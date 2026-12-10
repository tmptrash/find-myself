import { parseHex } from './helper.js'
//
// A dark place in a level, and the small lights that show what is in it —
// as many as there are (every glowing aphid a little lamp of its own).
// Its area (world px, fixed whatever the camera does) is an outline of
// its own — no collision shape — feathered `feather` px soft, times what
// the level makes of it at a point (coverAt: an entrance fading in) — or,
// anywhere in its rect, as much as its halo has there if that is more; in
// the soil, with a `band`, only that far along every face of it from its
// air (parallel to the ground: a distance field over the map) —, deep
// in it (depthAt 0 … 1) the darker; what blocks light there (solidAt: the
// soil) is read from the level once. All three are baked once into a map
// texture (MAP_STEP world px a texel: cover, depth, soil — a data map,
// never seen, so no film grain on it).
// Every frame the light there is worked out on the GPU into a framebuffer
// STEP world px a texel, fixed to the world's grid (no swimming as the
// camera moves) and FB_PAD texels past the view — as how much of the dark
// is left (its transmission, per colour channel):
// - first the ambient light (cfg.ambient times look.ambient) as e^−ambient
//   (START_SHADER);
// - then the lights by the view, BATCH at a time, each batch's share
//   multiplied in (LIGHT_SHADER, a multiply): each light (makeLight: where
//   it is, how far it reaches, its colour and power, a little natural
//   flicker) falls off as the square of what is left of its reach; on its
//   way it is dimmed by the soil it goes through (OCCLUDE samples along
//   it: to 1/e by every PENETRATE px of soil — soil faces toward it lit,
//   never anything through a wall or a ceiling), and every body by it
//   (cfg.shades) throws its shadow from it — so many lamps, many shadows,
//   each soft (SOFT of a body's radius at it, SPREAD more a px on past it)
//   and reaching on over the cave's far walls. Light added up so is e^−sum
//   of it: lamps together never blow a spot out.
// That is then laid over the world under it with a multiply (APPLY_SHADER:
// the world keeps `near` of its light unlit by the area's entrance and
// `far` of it deepest in — look; tinted `tint` —, the lights' share of the
// rest; its own colours, lit), and over it (AIR_SHADER) the dark's air
// (look.air, as much as it is dark: a deep blue-green black, never a flat
// grey) and a sheen of the lights' own colour (look.glow of it where they
// shine fully: the cave's dark far walls take it, and the shadows on them
// show). Those two read the map from texture unit MAP_UNIT (bound
// there here, outside Kaplay's own units: it hands out a new one for
// every texture given as a uniform, never freeing them, and every engine
// reboot makes a new map texture). BATCH × MAX_BATCHES lights and
// MAX_SHADES bodies the nearest the view's middle at the most (the level
// gives up to LIST_ROOM times as many bodies). Each light's data goes in
// packed three floats a uniform row (x, y, reach; its colour times its
// power), the bodies' too (x, y, radius): few rows, as a phone's GPU has.
//
const START_SHADER = 'darkness-start'
const LIGHT_SHADER = 'darkness-light'
const APPLY_SHADER = 'darkness-apply'
const AIR_SHADER = 'darkness-air'
const BATCH = 16
const MAX_BATCHES = 8
const MAX_SHADES = 12
const LIST_ROOM = 4
const STEP = 4
const MAP_STEP = 4
const FB_PAD = 2
const OCCLUDE = 12
const PENETRATE = 10
const LIGHT_CLEAR = 6
const SOFT = 0.35
const SPREAD = 0.03
const BLUR_PASSES = 3
const MAP_UNIT = 7
const SOIL_TAPS = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
const SOIL_TAP = 0.25
const FAR = 1e9
const DIAG = Math.SQRT2
//
// Laying the dark out (cfg.edge): its edge — where its cover is EDGE_AT
// of a byte — drawn over it as a line EDGE_W px wide.
//
const EDGE_AT = 128
const EDGE_W = 2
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
const edges = new Map()
const FRAG_HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
`
const START_FRAG = `${FRAG_HEAD}
uniform vec3 u_ambient;
uniform float u_byte;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  return vec4(exp(-u_ambient / u_byte), 1.0);
}
`
const LIGHT_FRAG = `${FRAG_HEAD}
uniform vec3 u_light[${BATCH}];
uniform vec3 u_glow[${BATCH}];
uniform vec3 u_shade[${MAX_SHADES}];
uniform vec2 u_mapPos;
uniform vec2 u_mapSize;
uniform float u_pen;
uniform float u_clear;
uniform float u_soft;
uniform float u_spread;
float shadowOf(vec2 w, vec2 light, vec2 v, float d) {
  float vv = max(dot(v, v), 1.0);
  float lit = 1.0;
  for (int j = 0; j < ${MAX_SHADES}; j++) {
    float r = u_shade[j].z;
    if (r <= 0.0) continue;
    vec2 c = u_shade[j].xy - light;
    float t = dot(c, v) / vv;
    if (t <= 0.0 || t >= 1.0) continue;
    vec2 s = w - u_shade[j].xy;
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
  if (texture2D(tex, uv).r <= 0.0) return vec4(1.0);
  vec2 w = u_mapPos + uv * u_mapSize;
  vec3 lit = vec3(0.0);
  for (int i = 0; i < ${BATCH}; i++) {
    float reach = u_light[i].z;
    if (reach <= 0.0) continue;
    vec2 v = w - u_light[i].xy;
    float d = length(v);
    if (d >= reach) continue;
    float f = 1.0 - d / reach;
    lit += u_glow[i] * f * f * exp(-soilOn(tex, u_light[i].xy, v, d) / u_pen) * shadowOf(w, u_light[i].xy, v, d);
  }
  return vec4(exp(-lit), 1.0);
}
`
const LIT_OF = `${FRAG_HEAD}
uniform sampler2D u_map;
uniform vec2 u_mapPos;
uniform vec2 u_mapSize;
uniform float u_near;
uniform float u_far;
uniform vec3 u_tint;
vec3 lightOf(vec2 pos, vec2 uv, sampler2D tex) {
  vec4 m = texture2D(u_map, (pos - u_mapPos) / u_mapSize);
  vec3 vis = mix(u_near, u_far, m.g) * u_tint / max((u_tint.r + u_tint.g + u_tint.b) / 3.0, 1.0);
  return 1.0 - m.r * (1.0 - vis) * texture2D(tex, uv).rgb;
}
`
const APPLY_FRAG = `${LIT_OF}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  return vec4(lightOf(pos, uv, tex), 1.0);
}
`
const AIR_FRAG = `${LIT_OF}
uniform vec3 u_air;
uniform float u_byte;
uniform float u_glow;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  float cover = texture2D(u_map, (pos - u_mapPos) / u_mapSize).r;
  vec3 shine = (1.0 - texture2D(tex, uv).rgb) * cover * u_glow;
  return vec4(u_air / u_byte * (1.0 - lightOf(pos, uv, tex).g) + shine, 1.0);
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
 * @param {number} [cfg.area.band] - How far into the soil by its air the dark goes, along every face of it (px; then `feather` more, fading): the soil past that lit (none: the outline's cover in the soil too)
 * @param {(x: number, y: number) => number} cfg.area.coverAt - How much of the dark there is at a point besides the outline (0 … 1)
 * @param {(x: number, y: number) => number} [cfg.area.halo] - How much of the dark there is at a point of its rect outside the outline too (0 … 1; where both reach, the more of the two)
 * @param {(x: number, y: number) => number} cfg.area.depthAt - How deep in the dark a point is (0: its entrance … 1)
 * @param {(x: number, y: number) => boolean} cfg.area.solidAt - Whether a point blocks light (soil)
 * @param {Object} cfg.look - How the dark looks
 * @param {number} cfg.look.near - How much light the world keeps unlit by the entrance (0 … 1)
 * @param {number} cfg.look.far - The same deepest in
 * @param {string} cfg.look.tint - The dark's hue (hex: its light times this, scaled to be as bright as white on the whole)
 * @param {string} cfg.look.air - The dark's own air added over it (hex, very dark)
 * @param {number} cfg.look.glow - How much of the lights' colour is added where they shine fully (0 … 1)
 * @param {string} cfg.look.ambient - The colour of the ambient light (hex)
 * @param {() => Array<Object>} [cfg.lights] - Lights the level keeps (makeLight), each frame
 * @param {(out: Array<{x: number, y: number, r: number}>) => number} [cfg.shades] - Writes the bodies throwing shadows (middles, radii); how many
 * @param {() => number} [cfg.ambient] - How much ambient light there is now (0 … 1)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether it is drawn
 * @param {string} [cfg.edge] - Its edge drawn over it in this colour (hex), to lay it out by (see EDGE_AT); none: not drawn
 * @returns {Object} Darkness inst
 */
export function create(cfg) {
  const { k } = cfg
  loadShaders(k)
  const look = cfg.look
  const area = cfg.area
  const inst = {
    k,
    area,
    lights: cfg.lights ?? null,
    shades: cfg.shades ?? null,
    ambient: cfg.ambient ?? null,
    getView: cfg.getView,
    isShown: cfg.isShown ?? null,
    edge: cfg.edge ? { color: k.rgb(...parseHex(cfg.edge)), p1: k.vec2(0, 0), p2: k.vec2(0, 0) } : null,
    added: [],
    picked: [],
    shadeList: Array.from({ length: MAX_SHADES * LIST_ROOM }, () => ({ x: 0, y: 0, r: 0 })),
    shadeRows: Array.from({ length: MAX_SHADES }, () => k.rgb(0, 0, 0)),
    ambientColor: parseHex(look.ambient),
    mapName: `darkness-${area.id}`,
    fb: frameBuffer(k),
    start: null,
    batches: [],
    count: 0,
    multiply: null,
    air: null
  }
  const mapAt = { u_mapPos: k.vec2(area.x, area.y), u_mapSize: k.vec2(area.w, area.h) }
  const full = { pos: k.vec2(0, 0), width: k.width(), height: k.height(), fixed: true }
  inst.start = { ...full, shader: START_SHADER, uniform: { u_ambient: k.rgb(0, 0, 0), u_byte: BYTE_MAX } }
  for (let b = 0; b < MAX_BATCHES; b++) {
    const uniform = {
      ...mapAt,
      u_light: Array.from({ length: BATCH }, () => k.rgb(0, 0, 0)),
      u_glow: Array.from({ length: BATCH }, () => k.rgb(0, 0, 0)),
      u_shade: inst.shadeRows,
      u_pen: PENETRATE,
      u_clear: LIGHT_CLEAR,
      u_soft: SOFT,
      u_spread: SPREAD
    }
    inst.batches.push({ ...full, tex: null, quad: k.quad(0, 0, 1, 1), blend: k.BlendMode.Multiply, shader: LIGHT_SHADER, uniform })
  }
  const lit = { ...mapAt, u_near: look.near, u_far: look.far, u_tint: k.rgb(...parseHex(look.tint)) }
  inst.multiply = { pos: k.vec2(0, 0), width: 0, height: 0, tex: inst.fb.fb.tex, quad: k.quad(0, 0, 1, 1), flipY: true, blend: k.BlendMode.Multiply, shader: APPLY_SHADER, uniform: lit }
  inst.air = { ...inst.multiply, blend: k.BlendMode.Add, shader: AIR_SHADER, uniform: { ...lit, u_air: k.rgb(...parseHex(look.air)), u_byte: BYTE_MAX, u_glow: look.glow } }
  inst.paint = () => paintLight(inst)
  mapsFor.get(k)?.has(inst.mapName) || loadMap(k, inst.mapName, area)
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
// The dark's shaders (once per live k); the two reading the map told it
// lies in MAP_UNIT.
//
function loadShaders(k) {
  if (shadersFor.has(k)) return
  k.loadShader(START_SHADER, null, START_FRAG)
  k.loadShader(LIGHT_SHADER, null, LIGHT_FRAG)
  k.loadShader(APPLY_SHADER, null, APPLY_FRAG)
  k.loadShader(AIR_SHADER, null, AIR_FRAG)
  const gl = frameBuffer(k).fb.tex.ctx.gl
  mapUnitOf(k, gl, APPLY_SHADER)
  mapUnitOf(k, gl, AIR_SHADER)
  shadersFor.add(k)
}
function mapUnitOf(k, gl, name) {
  const program = k.getShader(name).data.glProgram
  const was = gl.getParameter(gl.CURRENT_PROGRAM)
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, 'u_map'), MAP_UNIT)
  gl.useProgram(was)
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
  const soil = soilField(area, w, h)
  area.band && bandInSoil(area, cover, soil, w, h)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) writeTexel(area, image.data, j * w + i, area.x + (i + HALF) * MAP_STEP, area.y + (j + HALF) * MAP_STEP, cover[j * w + i], soil[j * w + i])
  }
  ctx.putImageData(image, 0, 0)
  edges.set(area.id, edgeOf(area, image.data, w, h))
  return canvas
}
//
// How much of every texel is soil (SOIL_TAPS points round its middle).
//
function soilField(area, w, h) {
  const soil = new Float32Array(w * h)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) soil[j * w + i] = soilAt(area, area.x + (i + HALF) * MAP_STEP, area.y + (j + HALF) * MAP_STEP)
  }
  return soil
}
function soilAt(area, x, y) {
  let soil = 0
  for (let t = 0; t < SOIL_TAPS.length; t++) area.solidAt(x + SOIL_TAPS[t][0] * MAP_STEP * HALF * HALF, y + SOIL_TAPS[t][1] * MAP_STEP * HALF * HALF) && (soil += SOIL_TAP)
  return soil
}
//
// The dark in the soil as a band along every face of it (area.band): as
// dark as the air it borders up to `band` px into it, fading out over
// `feather` px more — parallel to the ground, the ceiling, the walls —,
// the soil past that as lit as outside the dark. Its air keeps the
// outline's own cover.
//
function bandInSoil(area, cover, soil, w, h) {
  const dist = distanceTo(cover, soil, w, h)
  const from = area.band / MAP_STEP
  const soft = area.feather / MAP_STEP
  for (let i = 0; i < cover.length; i++) {
    const u = Math.max(0, Math.min(1, (dist[i] - from) / soft))
    cover[i] = cover[i] * (1 - soil[i]) + (1 - u * u * (3 - 2 * u)) * soil[i]
  }
}
//
// How far every texel is from the dark's air (texels; a chamfer distance:
// two passes, straight steps 1, diagonal ones DIAG).
//
function distanceTo(cover, soil, w, h) {
  const d = new Float32Array(w * h)
  for (let i = 0; i < d.length; i++) d[i] = soil[i] < HALF && cover[i] >= HALF ? 0 : FAR
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) d[j * w + i] = nearer(d, w, h, i, j, -1)
  }
  for (let j = h - 1; j >= 0; j--) {
    for (let i = w - 1; i >= 0; i--) d[j * w + i] = nearer(d, w, h, i, j, 1)
  }
  return d
}
function nearer(d, w, h, i, j, way) {
  const n = j * w + i
  const row = j + way
  let v = d[n]
  i - way >= 0 && i - way < w && (v = Math.min(v, d[n - way] + 1))
  if (row < 0 || row >= h) return v
  const up = row * w + i
  v = Math.min(v, d[up] + 1)
  i > 0 && (v = Math.min(v, d[up - 1] + DIAG))
  i < w - 1 && (v = Math.min(v, d[up + 1] + DIAG))
  return v
}
//
// One texel of the map: its cover, its depth and its soil, opaque (its
// colour kept as it is).
//
function writeTexel(area, data, n, x, y, cover, soil) {
  const at = n * 4
  data[at] = Math.round(Math.max(cover * area.coverAt(x, y), area.halo ? area.halo(x, y) : 0) * BYTE_MAX)
  data[at + 1] = Math.round(area.depthAt(x, y) * BYTE_MAX)
  data[at + 2] = Math.round(soil * BYTE_MAX)
  data[at + 3] = BYTE_MAX
}
//
// The dark's edge (where its cover is half): line pieces across the map's
// cells (marching squares), world [x1, y1, x2, y2] each — for laying it
// out (cfg.edge).
//
function edgeOf(area, data, w, h) {
  const out = []
  const pts = []
  for (let j = 0; j < h - 1; j++) {
    for (let i = 0; i < w - 1; i++) {
      pts.length = 0
      crossing(area, data, w, i, j, i + 1, j, pts)
      crossing(area, data, w, i + 1, j, i + 1, j + 1, pts)
      crossing(area, data, w, i + 1, j + 1, i, j + 1, pts)
      crossing(area, data, w, i, j + 1, i, j, pts)
      for (let p = 0; p + 3 < pts.length; p += 4) out.push(pts[p], pts[p + 1], pts[p + 2], pts[p + 3])
    }
  }
  return Float32Array.from(out)
}
function crossing(area, data, w, ai, aj, bi, bj, pts) {
  const a = data[(aj * w + ai) * 4]
  const b = data[(bj * w + bi) * 4]
  if ((a < EDGE_AT) === (b < EDGE_AT)) return
  const t = (EDGE_AT - a) / (b - a)
  pts.push(area.x + (ai + HALF + (bi - ai) * t) * MAP_STEP, area.y + (aj + HALF + (bj - aj) * t) * MAP_STEP)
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
  setShades(inst, view)
  inst.count = setLights(inst, view, tex, (ox - a.x) / a.w, (oy - a.y) / a.h, spanW / a.w, spanH / a.h)
  const level = inst.ambient ? inst.ambient() : 0
  const ambient = inst.start.uniform.u_ambient
  ambient.r = inst.ambientColor[0] * level
  ambient.g = inst.ambientColor[1] * level
  ambient.b = inst.ambientColor[2] * level
  fb.draw(inst.paint)
  bindMap(tex)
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
  inst.edge && drawEdge(inst, view)
}
//
// The dark's edge over it, where it is in sight (see EDGE_AT).
//
function drawEdge(inst, view) {
  const segs = edges.get(inst.area.id)
  const e = inst.edge
  for (let s = 0; segs && s < segs.length; s += 4) {
    const x1 = segs[s]
    const y1 = segs[s + 1]
    const x2 = segs[s + 2]
    const y2 = segs[s + 3]
    if (Math.max(x1, x2) < view.left || Math.min(x1, x2) > view.right || Math.max(y1, y2) < view.top || Math.min(y1, y2) > view.bottom) continue
    inst.k.drawLine({ p1: e.p1.set(x1, y1), p2: e.p2.set(x2, y2), width: EDGE_W, color: e.color })
  }
}
//
// The light into the framebuffer: the ambient, then every batch of lights
// that has any.
//
function paintLight(inst) {
  inst.k.drawUVQuad(inst.start)
  for (let b = 0; b < inst.count; b++) inst.k.drawUVQuad(inst.batches[b])
}
//
// The map in MAP_UNIT for the two passes reading it (Kaplay's own unit,
// 0, left active).
//
function bindMap(tex) {
  const gl = tex.ctx.gl
  gl.activeTexture(gl.TEXTURE0 + MAP_UNIT)
  gl.bindTexture(gl.TEXTURE_2D, tex.glTex)
  gl.activeTexture(gl.TEXTURE0)
}
//
// The lights shining into the view (the level's and those added), the
// nearest its middle first, flickering, into the batches' slots (their
// framebuffer rect in the map's coordinates: qx, qy, qw, qh); how many
// batches hold any.
//
function setLights(inst, view, tex, qx, qy, qw, qh) {
  const picked = inst.picked
  picked.length = 0
  inst.lights && pickLights(picked, inst.lights(), view)
  pickLights(picked, inst.added, view)
  const most = BATCH * MAX_BATCHES
  nearestFirst(picked, Math.min(picked.length, most), (view.left + view.right) * HALF, (view.top + view.bottom) * HALF)
  const n = Math.min(picked.length, most)
  const t = inst.k.time()
  const count = Math.ceil(n / BATCH)
  for (let b = 0; b < count; b++) {
    const batch = inst.batches[b]
    batch.tex = tex
    batch.quad.x = qx
    batch.quad.y = qy
    batch.quad.w = qw
    batch.quad.h = qh
    for (let i = 0; i < BATCH; i++) setLight(batch.uniform, i, b * BATCH + i < n ? picked[b * BATCH + i] : null, t)
  }
  return count
}
function setLight(uniform, i, light, t) {
  const power = light ? light.power * (1 + light.flicker * flickerOf(light.seed, t)) : 0
  const at = uniform.u_light[i]
  const glow = uniform.u_glow[i]
  at.r = light ? light.x : 0
  at.g = light ? light.y : 0
  at.b = light && power > 0 ? light.r : 0
  glow.r = light ? light.color[0] * power : 0
  glow.g = light ? light.color[1] * power : 0
  glow.b = light ? light.color[2] * power : 0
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
// the shader's rows (shared by every batch).
//
function setShades(inst, view) {
  const count = inst.shades ? inst.shades(inst.shadeList) : 0
  const n = nearestFirst(inst.shadeList, Math.min(count, MAX_SHADES), (view.left + view.right) * HALF, (view.top + view.bottom) * HALF, count)
  for (let i = 0; i < MAX_SHADES; i++) {
    const shade = i < n ? inst.shadeList[i] : null
    const row = inst.shadeRows[i]
    row.r = shade ? shade.x : 0
    row.g = shade ? shade.y : 0
    row.b = shade ? shade.r : 0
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
