import * as BakeCache from './bake-cache.js'
import { parseHex, vecLen } from './helper.js'
import { isTouchDevice } from './touch-input.js'
//
// A dark place in a level, and the small lights that show what is in it —
// as many as there are (every glowing aphid a little lamp of its own).
// Its area (world px, fixed whatever the camera does) is an outline of
// its own — no collision shape — feathered `feather` px soft, times what
// the level makes of it at a point (coverAt: an entrance fading in) — or,
// anywhere in its rect, as much as its halo has there if that is more —, deep
// in it (depthAt 0 … 1) the darker; what blocks light there (solidAt: the
// soil) is read from the level once. All three are baked once into a map
// texture (MAP_STEP world px a texel: cover, depth, soil — a data map,
// never seen, so no film grain on it).
// Every frame the light there is worked out on the GPU into a framebuffer
// STEP world px a texel (TOUCH_STEP on a phone or tablet), fixed to the world's grid (no swimming as the
// camera moves) and FB_PAD texels past the view — as how much of the dark
// is left (its transmission, per colour channel):
// - first all of it unlit (START_SHADER: the dark all left);
// - then the lights by the view, BATCH at a time, each batch's share
//   multiplied in (LIGHT_SHADER, a multiply): each light (makeLight: where
//   it is, how far it reaches, its colour and power, a little natural
//   flicker) falls off as the square of what is left of its reach; on its
//   way it is dimmed by the soil it goes through (OCCLUDE samples along
//   it: to 1/e by every PENETRATE px of soil — soil faces toward it lit,
//   never anything through a wall or a ceiling).
// Into a second framebuffer as big (SHADE_SHADER, batch by batch, the
// same lights) goes what of that light the bodies keep off the far walls:
// every body by a light (cfg.shades: a capsule each — a stroke from one
// end to the other, so round — shaped to the animal) throws its shadow
// from it — so many lamps, many shadows —, as e^−(the light it keeps off;
// where none is kept off, no soil is sampled: only shadows cost). The
// lamps stand in front, the bodies behind them, so the shadows fall back,
// on the far walls only (the open air's: the parallax backdrop behind; the
// soil, the bodies' own plane, takes none), laid on them right where they
// are drawn (cfg.under: the z just over the backdrop; SHADOW_SHADER, a
// multiply: what is left of the light there with the shadows, over what
// is left without them — the dark over all laid on later makes it so) —
// under every body: each body drawn over its own shadow, the shadow meets
// it at its outline, from its feet on, never a gap round it,
// in the body's own shape: one standing on the ground (cfg.shades'
//   `foot`: the ground's Y under it) from its feet on back into the
//   distance — up over the parallax behind it, SHADOW_DEEP times as tall
//   as the body (`tall`) and SHADOW_LEAST px at the least (a low body's
//   reaches past it), leaning away from the light by SHADOW_SIDE of its
//   way up (as much as the light is to the side of its feet: `x`) — a
//   body of several capsules gives them all one foot, one `x`, one
//   `tall`, so they stretch as one and throw one whole shadow —, paling
//   as it goes off
//   (SHADOW_FADE of it gone FADE_LEN px up); one in the air (no foot: a
//   fly) as on a wall behind it, its plane PROJECT of the way from the
//   light to the wall, so its shadow there is 1 / PROJECT as big and as
//   far from the light — soft (SOFT of a body's radius) and softer the
//   farther the wall point (SPREAD a px). The level's still things (cfg.stills:
//   plants, stones — too many to go in the bodies' rows) throw theirs
//   in their own shapes, off a bake made with the map (bakeStills, as big as
//   it): each one's silhouette grown from its foot (STILL_DEEP times, as
//   tall as STILL_LEAST px at the least: a lamp's shadow of it on the wall
//   behind, its shape kept), only over the ground, paling as it goes up
//   (SHADOW_FADE, FADE_LEN), its steps on the map's grid softened
//   (STILL_SOFT_PASSES box passes STILL_SOFT texels each way); straight back (no lean: one shadow a thing,
//   whichever lamp it keeps off), in two groups shown or hidden each as
//   one (the bake's red and green). Light
//   added up so is e^−sum of
//   it: lamps together never blow a spot out. A shadow keeps off its
//   lamps' light as if the place were at least SHADOW_DARK_LEAST dark:
//   where the dark lies thin (the depths, a third dark) the light it
//   keeps off was only a third of what is seen there, and on the dark
//   far walls a shadow did not show at all.
// That is then laid over the world under it with a multiply (COMPOSE_SHADER:
// the world keeps `near` of its light unlit by the area's entrance and
// `far` of it deepest in — look; tinted `tint` —, the lights' share of the
// rest; its own colours, lit), and over it (COMPOSE_AIR_SHADER) the dark's air
// (look.air, as much as it is dark: a deep blue-green black, never a flat
// grey) and a sheen of the lights' own colour (look.glow of it where they
// shine fully: the cave's dark far walls take it — but not in a body's
// shadow: the light it keeps off is kept off the sheen too, so the
// shadows show on it). Both are worked out first into framebuffers of
// their own, COMPOSE_STEP world px a texel (the map's grid: the dark and
// its light are smooth at it), and only laid over the screen's every
// pixel (APPLY_SHADER, AIR_SHADER: a texture read and the dither) — the
// work of every pixel done for one in COMPOSE_STEP² of them. Those (and
// the shadows' pass) read the light's framebuffer from LIT_UNIT, the map
// from texture unit MAP_UNIT, the shadows' framebuffer from SHADE_UNIT,
// the still things'
// bake from STILL_UNIT (bound there here,
// outside Kaplay's own units: it hands out a new one for every texture
// given as a uniform, never freeing them, and every engine reboot makes a
// new map texture). How lit a spot is can be read on the CPU too
// (lightAt: its cover and depth off the bake, the lights by it without
// their soil — the hero, drawn over the dark as much as he would be seen). BATCH × MAX_BATCHES lights the
// nearest the view's middle and MAX_SHADES of the bodies' capsules at the
// most: of up to LIST_ROOM times as many the level gives, whole bodies
// (a body's capsules share their feet's x and height) the nearest the
// view's middle first — those the level marks `late` (a thing that
// mostly lies still) only after every one of the rest (pickShades). Each
// light's data goes in packed three floats a uniform row (x, y, reach;
// its colour times its power), the bodies' in two (one end, radius; the
// other end, foot) and a pair (its feet's x, its stretch): few rows, as a
// phone's GPU has.
// The frame's light (and shade) is worked out into its framebuffers at
// the end of the frame's update (a Kaplay system, AFTER_UPDATE: the camera
// and every light where they will be drawn), before the screen is
// cleared and drawn on: a phone's or tablet's GPU draws the screen in
// tiles kept on the chip, and a framebuffer drawn into between the
// screen's draws made it write out all the screen drawn so far and read
// it back in, every frame — the dark cost a tablet 60 fps → 40, a little
// of it in each of its passes. A frame with no update (the game paused)
// works it out as it draws, as before. In its light-weight look (setLite:
// a device that cannot hold its frame rate) it is worked out every other
// frame only, the one between laying what the frame before worked out —
// while that still covers the view (COMPOSE_PAD): the light is soft and its
// lamps slow, a frame late is not seen.
//
// The two groups of the still things (cfg.stills), each shown or hidden
// as one: the bake's red and its green.
//
export const STILL_GROUP = { FIRST: 0, SECOND: 1 }
//
// Its parts a debug panel may leave out one by one (setPart), to read what
// each costs on a device: the lights worked out (left out: none lit), the
// dark laid over the world, its air added over it.
//
export const PART = { LIGHTS: 'lights', SHADE: 'shade', AIR: 'air' }
const START_SHADER = 'darkness-start'
const LIGHT_SHADER = 'darkness-light'
const SHADE_SHADER = 'darkness-shade'
const SHADOW_SHADER = 'darkness-shadow'
const APPLY_SHADER = 'darkness-apply'
const AIR_SHADER = 'darkness-air'
const COMPOSE_SHADER = 'darkness-compose'
const COMPOSE_AIR_SHADER = 'darkness-compose-air'
const BATCH = 16
const MAX_BATCHES = 8
const MAX_SHADES = 32
const LIST_ROOM = 4
const STEP = 4
//
// On a phone or tablet the light is worked out TOUCH_STEP world px a
// texel: its passes cost the GPU by their texels times the lights by (a
// glowing aphid each), and a tablet fell to 40 fps where many of them
// gathered (the chamber, by the pool); the light is soft, its grid is
// not seen.
//
const TOUCH_STEP = 8
const MAP_STEP = 4
const COMPOSE_STEP = MAP_STEP
//
// Its framebuffers (once per live k each, bufferOf): the light's and the
// light the bodies keep off (the device's step a texel, FB_PAD texels past
// the view each way), the dark and its air worked out for the screen
// (COMPOSE_STEP a texel, COMPOSE_PAD past the view) — those two in one
// framebuffer, the dark in its top band, its air in its bottom one (BAND):
// a phone's or tablet's GPU pays for every framebuffer drawn into apart,
// however small, and a tablet held 43–52 fps with all the dark's passes
// left out but those.
//
const BUFFER = { LIGHT: 'light', SHADE: 'shade', COMPOSE: 'compose' }
const BAND = { DARK: { base: 0.5, share: 0.5 }, AIR: { base: 0, share: 0.5 }, WHOLE: { base: 0, share: 1 } }
const COMPOSE_ROWS = 2
const FB_PAD = 2
const COMPOSE_PAD = 6
const OCCLUDE = 12
//
// On a phone or tablet a light's way through the soil is read at
// TOUCH_OCCLUDE points, not OCCLUDE (see TOUCH_STEP): the shaders are
// built for the device the page runs on (OCCLUDE_AT).
//
const TOUCH_OCCLUDE = 8
const OCCLUDE_AT = isTouchDevice() ? TOUCH_OCCLUDE : OCCLUDE
//
// Its light-weight look (setLite: for a device that cannot hold its frame
// rate under it): no shadows of bodies — their pass costs the GPU as many
// times over as there are lights, every texel each.
//
const PENETRATE = 10
const LIGHT_CLEAR = 6
const SOFT = 0.35
const SPREAD = 0.03
const PROJECT = 0.75
const SHADOW_DEEP = 2
const SHADOW_LEAST = 90
const SHADOW_SIDE = 0.55
const SHADOW_FADE = 0.65
const FADE_LEN = 170
const AIRBORNE_Y = -100000
const BLUR_PASSES = 3
const MAP_UNIT = 7
const SHADE_UNIT = 6
const STILL_UNIT = 5
const LIT_UNIT = 4
const STILL_DEEP = 1.6
const STILL_LEAST = 40
const STILL_SOFT = 1
const STILL_SOFT_PASSES = 1
const SHADOW_NONE = 0.999
const SHADOW_DARK_LEAST = 0.8
const RGBA = 4
const SOIL_TAPS = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
const SOIL_TAP = 0.25
//
// The dark's gradients are smooth, but the screen keeps 256 steps a
// colour: in the dark a step is a big share of what is left, and a slow
// gradient shows them as bands. Its light is laid on dithered (DITHER of
// a step either way, noise fixed to the screen's pixels: interleaved
// gradient noise), and its air (AIR_DITHER of a step, up only: it is
// added) — the bands broken into an even grain.
//
const DITHER = 3
const AIR_DITHER = 1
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
const AFTER_UPDATE_SYSTEM = 'darkness-after-update'
const shadersFor = new WeakSet()
const earlyFor = new WeakMap()
const buffersFor = new WeakMap()
const fields = new Map()
const mapsFor = new WeakMap()
const bakes = new Map()
const edges = new Map()
const FRAG_HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
`
const START_FRAG = `${FRAG_HEAD}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  return vec4(1.0);
}
`
const LIGHT_HEAD = `${FRAG_HEAD}
uniform vec3 u_light[${BATCH}];
uniform vec3 u_glow[${BATCH}];
uniform vec2 u_mapPos;
uniform vec2 u_mapSize;
uniform float u_pen;
uniform float u_clear;
float soilOn(sampler2D tex, vec2 light, vec2 v, float d) {
  float from = min(0.5, u_clear / max(d, 1.0));
  float soil = 0.0;
  for (int s = 0; s < ${OCCLUDE_AT}; s++) {
    float t = from + (1.0 - from) * (float(s) + 0.5) / ${OCCLUDE_AT}.0;
    soil += texture2D(tex, (light + v * t - u_mapPos) / u_mapSize).b;
  }
  return soil * d * (1.0 - from) / ${OCCLUDE_AT}.0;
}
bool outside(vec2 uv) {
  return uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0;
}
`
const LIGHT_FRAG = `${LIGHT_HEAD}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  if (outside(uv)) return vec4(1.0);
  vec4 m = texture2D(tex, uv);
  if (m.r <= 0.0) return vec4(1.0);
  vec2 w = u_mapPos + uv * u_mapSize;
  vec3 lit = vec3(0.0);
  for (int i = 0; i < ${BATCH}; i++) {
    float reach = u_light[i].z;
    if (reach <= 0.0) continue;
    vec2 v = w - u_light[i].xy;
    float d = length(v);
    if (d >= reach) continue;
    float f = 1.0 - d / reach;
    lit += u_glow[i] * f * f * exp(-soilOn(tex, u_light[i].xy, v, d) / u_pen);
  }
  return vec4(exp(-lit), 1.0);
}
`
const SHADE_FRAG = `${LIGHT_HEAD}
uniform vec3 u_shadeA[${MAX_SHADES}];
uniform vec3 u_shadeB[${MAX_SHADES}];
uniform vec2 u_shadeC[${MAX_SHADES}];
uniform sampler2D u_still;
uniform vec2 u_stillOn;
uniform float u_side;
uniform float u_fade;
uniform float u_soft;
uniform float u_spread;
uniform float u_proj;
float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
  return length(p - a - ab * t);
}
float shadowOf(vec2 w, vec2 light, vec2 v, float d) {
  vec2 p = light + v * u_proj;
  float lit = 1.0;
  for (int j = 0; j < ${MAX_SHADES}; j++) {
    float r = u_shadeA[j].z;
    if (r <= 0.0) continue;
    vec2 a = u_shadeA[j].xy;
    vec2 b = u_shadeB[j].xy;
    float foot = u_shadeB[j].z;
    if (foot < ${AIRBORNE_Y}.0 + 1.0) {
      float far = r * u_soft + d * u_proj * u_spread;
      lit *= smoothstep(r - far, r + far, segDist(p, a, b));
      continue;
    }
    vec2 f = vec2(u_shadeC[j].x, foot);
    float up = f.y - w.y;
    if (up <= 0.0) continue;
    float side = clamp((f.x - light.x) / max(length(f - light), 1.0), -1.0, 1.0);
    vec2 q = vec2(w.x - side * u_side * up, f.y - up / u_shadeC[j].y);
    float far = r * u_soft + up * u_spread;
    float dark = 1.0 - smoothstep(r - far, r + far, segDist(q, a, b));
    lit *= 1.0 - dark * (1.0 - u_fade * min(1.0, up / ${FADE_LEN}.0));
  }
  return lit;
}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  if (outside(uv)) return vec4(1.0);
  vec4 m = texture2D(tex, uv);
  if (m.r <= 0.0 || m.b >= 0.5) return vec4(1.0);
  vec2 w = u_mapPos + uv * u_mapSize;
  vec2 still = texture2D(u_still, uv).rg * u_stillOn;
  float stillLit = 1.0 - max(still.r, still.g);
  vec3 kept = vec3(0.0);
  for (int i = 0; i < ${BATCH}; i++) {
    float reach = u_light[i].z;
    if (reach <= 0.0) continue;
    vec2 v = w - u_light[i].xy;
    float d = length(v);
    if (d >= reach) continue;
    float s = shadowOf(w, u_light[i].xy, v, d) * stillLit;
    if (s >= ${SHADOW_NONE}) continue;
    float f = 1.0 - d / reach;
    kept += u_glow[i] * f * f * exp(-soilOn(tex, u_light[i].xy, v, d) / u_pen) * (1.0 - s);
  }
  return vec4(exp(-kept), 1.0);
}
`
//
// The passes laid over every pixel of the screen read each texture once
// (the map, the light, the shade) and take the hue scaled already
// (u_tint: tintOf) — on a phone or tablet these passes, not the light's
// small framebuffer, are most of what the dark costs.
//
const LIT_OF = `${FRAG_HEAD}
uniform sampler2D u_map;
uniform vec2 u_mapPos;
uniform vec2 u_mapSize;
uniform float u_near;
uniform float u_far;
uniform vec3 u_tint;
float dither() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
}
vec4 mapAt(vec2 pos) {
  return texture2D(u_map, (pos - u_mapPos) / u_mapSize);
}
vec3 darkIn(vec4 m) {
  return m.r * (1.0 - mix(u_near, u_far, m.g) * u_tint);
}
`
const COMPOSE_OF = `${LIT_OF}
uniform sampler2D u_lit;
uniform vec2 u_litPos;
uniform vec2 u_litSize;
vec2 litUv(vec2 uv) {
  vec2 w = u_mapPos + uv * u_mapSize;
  return vec2((w.x - u_litPos.x) / u_litSize.x, 1.0 - (w.y - u_litPos.y) / u_litSize.y);
}
`
const COMPOSE_FRAG = `${COMPOSE_OF}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  return vec4(1.0 - darkIn(texture2D(tex, uv)) * texture2D(u_lit, litUv(uv)).rgb, 1.0);
}
`
const APPLY_FRAG = `${FRAG_HEAD}
float dither() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  return vec4(texture2D(tex, uv).rgb + dither() * ${(DITHER / BYTE_MAX).toFixed(5)}, 1.0);
}
`
const AIR_FRAG = `${FRAG_HEAD}
float dither() {
  return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  return vec4(texture2D(tex, uv).rgb + (dither() + 0.5) * ${(AIR_DITHER / BYTE_MAX).toFixed(5)}, 1.0);
}
`
const SHADOW_FRAG = `${LIT_OF}
uniform sampler2D u_shade;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  vec3 dark = max(darkIn(mapAt(pos)), vec3(${SHADOW_DARK_LEAST}));
  vec3 left = texture2D(tex, uv).rgb;
  vec3 kept = max(texture2D(u_shade, uv).rgb, vec3(0.001));
  vec3 lit = max(1.0 - dark * left, vec3(0.001));
  return vec4((1.0 - dark * min(vec3(1.0), left / kept)) / lit, 1.0);
}
`
const COMPOSE_AIR_FRAG = `${COMPOSE_OF}
uniform sampler2D u_shade;
uniform float u_shaded;
uniform vec3 u_air;
uniform float u_glow;
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  vec4 m = texture2D(tex, uv);
  vec2 at = litUv(uv);
  vec3 light = texture2D(u_lit, at).rgb;
  vec3 kept = vec3(1.0);
  if (u_shaded > 0.5) kept = max(texture2D(u_shade, at).rgb, vec3(0.001));
  vec3 shine = (1.0 - min(vec3(1.0), light / kept)) * m.r * u_glow;
  return vec4(u_air * darkIn(m).g * light.g + shine, 1.0);
}
`

/**
 * Makes a dark area of a level with its lights (see the header); drawn at
 * its z over everything under it, its bodies' shadows at `under`.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.z - Draw layer (over the world it darkens, under the HUD)
 * @param {number} [cfg.under] - Draw layer of the bodies' shadows: right over the far walls they fall on, under everything else (none: no shadows)
 * @param {Object} cfg.area - The dark area (world px; one object per level: its bake is kept by it)
 * @param {string} cfg.area.id - Its name (its map's sprite)
 * @param {number} cfg.area.x - Left of the rect its map covers
 * @param {number} cfg.area.y - Top of that rect
 * @param {number} cfg.area.w - Its width
 * @param {number} cfg.area.h - Its height
 * @param {Array<Array<number>>} cfg.area.outline - [x, y] points round the dark (inside the rect, its feather too)
 * @param {number} cfg.area.feather - How soft its edge is (px) on its light side
 * @param {number} [cfg.area.featherIn] - How far into the dark its edge runs on (px; as `feather` if not given): the dark half there on the outline either way, coming on slower inside it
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
 * @param {() => Array<Object>} [cfg.lights] - Lights the level keeps (makeLight), each frame
 * @param {(out: Array<{ax: number, ay: number, bx: number, by: number, r: number, foot: number|null, x: number|null, tall: number|null, late: boolean}>) => number} [cfg.shades] - Writes the bodies throwing shadows (each a capsule: its ends, its radius; the ground's Y under one standing on it — null for one in the air; the x of its feet and its height over them, which a body's capsules share, written one after another — null: the capsule's own; late: one that mostly lies still, after the rest); how many (MAX_SHADES of them throw them: pickShades)
 * @param {Object} [cfg.stills] - The level's still things throwing shadows in their own shapes (baked once with the map: bakeStills)
 * @param {() => Array<{paint: (ctx: CanvasRenderingContext2D) => void, x: number, foot: number, tall: number, x1: number, x2: number, group: number}>} cfg.stills.casters - Each one: how it is painted (world px; only its alpha is taken), its foot (x; y: the ground's under it), its height over that, its left and right, its group (STILL_GROUP)
 * @param {(group: number) => boolean} cfg.stills.shown - Whether a group's shadows are shown now
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether it is drawn
 * @param {string} [cfg.bakeScope] - The bake store's folder its map and still shadows are kept in between visits (bake-cache.js, under their sprites' names; none: not kept) — both opaque, kept to the bit
 * @param {string} [cfg.edge] - Its edge drawn over it in this colour (hex), to lay it out by (see EDGE_AT); none: not drawn
 * @param {() => boolean} [cfg.showEdge] - Whether that edge is drawn now (none: always)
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
    getView: cfg.getView,
    isShown: cfg.isShown ?? null,
    edge: cfg.edge ? { color: k.rgb(...parseHex(cfg.edge)), p1: k.vec2(0, 0), p2: k.vec2(0, 0), shown: cfg.showEdge ?? null } : null,
    picked: [],
    shadeList: Array.from({ length: MAX_SHADES * LIST_ROOM }, () => ({ ax: 0, ay: 0, bx: 0, by: 0, r: 0, foot: null, x: null, tall: null, late: false })),
    shadeGroups: Array.from({ length: MAX_SHADES * LIST_ROOM }, () => ({ from: 0, to: 0, d: 0, late: false })),
    shadeOrder: [],
    shadePick: new Int32Array(MAX_SHADES),
    shadeA: Array.from({ length: MAX_SHADES }, () => k.rgb(0, 0, 0)),
    shadeB: Array.from({ length: MAX_SHADES }, () => k.rgb(0, 0, 0)),
    shadeC: Array.from({ length: MAX_SHADES }, () => k.vec2(0, SHADOW_DEEP)),
    stills: cfg.stills ?? null,
    stillOn: k.vec2(0, 0),
    mapName: `darkness-${area.id}`,
    stillName: `darkness-${area.id}-stills`,
    fb: bufferOf(k, BUFFER.LIGHT),
    shadeFb: cfg.under === undefined ? null : bufferOf(k, BUFFER.SHADE),
    composeFb: bufferOf(k, BUFFER.COMPOSE),
    fresh: false,
    litFrame: { x: 0, y: 0, w: 0, h: 0 },
    composeFrame: { x: 0, y: 0, w: 0, h: 0 },
    lite: false,
    parts: { [PART.LIGHTS]: true, [PART.SHADE]: true, [PART.AIR]: true },
    near: look.near,
    far: look.far,
    start: null,
    batches: [],
    shadeBatches: [],
    count: 0,
    ready: false,
    compose: null,
    composeAir: null,
    multiply: null,
    air: null,
    shadow: null
  }
  const mapAt = { u_mapPos: k.vec2(area.x, area.y), u_mapSize: k.vec2(area.w, area.h) }
  const full = { pos: k.vec2(0, 0), width: k.width(), height: k.height(), fixed: true }
  inst.start = { ...full, shader: START_SHADER }
  for (let b = 0; b < MAX_BATCHES; b++) {
    const uniform = {
      ...mapAt,
      u_light: Array.from({ length: BATCH }, () => k.rgb(0, 0, 0)),
      u_glow: Array.from({ length: BATCH }, () => k.rgb(0, 0, 0)),
      u_pen: PENETRATE,
      u_clear: LIGHT_CLEAR
    }
    const batch = { ...full, tex: null, quad: k.quad(0, 0, 1, 1), blend: k.BlendMode.Multiply, shader: LIGHT_SHADER, uniform }
    inst.batches.push(batch)
    inst.shadeBatches.push({
      ...batch,
      shader: SHADE_SHADER,
      uniform: { ...uniform, u_shadeA: inst.shadeA, u_shadeB: inst.shadeB, u_shadeC: inst.shadeC, u_stillOn: inst.stillOn, u_soft: SOFT, u_spread: SPREAD, u_proj: PROJECT, u_side: SHADOW_SIDE, u_fade: SHADOW_FADE }
    })
  }
  const lit = { ...mapAt, u_near: look.near, u_far: look.far, u_tint: tintOf(k, look.tint) }
  inst.compose = { ...full, tex: null, quad: k.quad(0, 0, 1, 1), shader: COMPOSE_SHADER, uniform: { ...lit, u_litPos: k.vec2(0, 0), u_litSize: k.vec2(1, 1) } }
  inst.compose.height = k.height() / COMPOSE_ROWS
  inst.composeAir = { ...inst.compose, pos: k.vec2(0, k.height() / COMPOSE_ROWS), shader: COMPOSE_AIR_SHADER, uniform: { ...inst.compose.uniform, u_air: k.rgb(...parseHex(look.air).map(c => c / BYTE_MAX)), u_glow: look.glow, u_shaded: inst.shadeFb ? 1 : 0 } }
  inst.multiply = { pos: k.vec2(0, 0), width: 0, height: 0, tex: inst.composeFb.fb.tex, quad: k.quad(0, 0, 1, 1), flipY: true, blend: k.BlendMode.Multiply, shader: APPLY_SHADER }
  inst.air = { ...inst.multiply, quad: k.quad(0, 0, 1, 1), blend: k.BlendMode.Add, shader: AIR_SHADER }
  inst.shadow = { ...inst.multiply, tex: inst.fb.fb.tex, quad: k.quad(0, 0, 1, 1), shader: SHADOW_SHADER, uniform: lit }
  inst.paint = () => paintLight(inst)
  inst.paintShade = () => paintShade(inst)
  inst.paintCompose = () => paintCompose(inst)
  mapsFor.get(k)?.has(inst.mapName) || loadMap(k, inst.mapName, area, cfg.bakeScope)
  inst.stills && !mapsFor.get(k).has(inst.stillName) && loadStills(k, inst.stillName, area, inst.stills.casters, cfg.bakeScope)
  inst.shadeFb && k.add([k.z(cfg.under), { draw: () => onDrawShadows(inst) }])
  k.add([k.z(cfg.z), { draw: () => onDraw(inst) }])
  early(k).add(inst)
  k.onSceneLeave(() => early(k).delete(inst))
  return inst
}

/**
 * How lit a spot is (green's share of the world's light it keeps, 0 …
 * 1) — off the bake's cover and depth there and the lights by it as they
 * are now, their soil not felt (for one in the open air).
 * @param {Object} inst - Darkness inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {number}
 */
export function lightAt(inst, x, y) {
  const field = fields.get(inst.area.id)
  if (!field) return 1
  const a = inst.area
  const i = Math.max(0, Math.min(field.w - 1, Math.floor((x - a.x) / MAP_STEP)))
  const j = Math.max(0, Math.min(field.h - 1, Math.floor((y - a.y) / MAP_STEP)))
  const at = (j * field.w + i) * RGBA
  const vis = inst.near + (inst.far - inst.near) * field.data[at + 1] / BYTE_MAX
  const t = inst.k.time()
  const lit = litBy(inst.lights ? inst.lights() : [], x, y, t)
  return 1 - field.data[at] / BYTE_MAX * (1 - vis) * Math.exp(-lit)
}

/**
 * Turns its light-weight look on or off: no shadows of bodies (its lights
 * all as ever).
 * @param {Object} inst - Darkness inst
 * @param {boolean} on - Light-weight
 */
export function setLite(inst, on) {
  inst.lite = on
  inst.composeAir.uniform.u_shaded = inst.shadeFb && !on ? 1 : 0
}

/**
 * One of its parts (PART) drawn or left out — for a debug panel.
 * @param {Object} inst - Darkness inst
 * @param {string} part - One of PART
 * @param {boolean} on - Drawn
 */
export function setPart(inst, part, on) {
  inst.parts[part] = on
}

/**
 * A light for a dark area, kept by the level and given each frame
 * (cfg.lights). Move it by its x and y; its power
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
 * How much of an area's dark there is `d` px in from a straight stretch of
 * its outline (under 0: out from it) — the very profile its feathered edge
 * is blurred to (BLUR_PASSES box blurs of a step: the Irwin–Hall
 * distribution's; inside the outline the wider one of `featherIn`), for
 * an edge a level lays out by a rule of its own beside the outline: no
 * seam where the two meet.
 * @param {{feather: number, featherIn: number}} area - The area (its feathers)
 * @param {number} d - Px in from the edge
 * @returns {number} 0 … 1
 */
export function featherAt(area, d) {
  const box = blurBox(d > 0 ? featherIn(area) : area.feather)
  const s = Math.max(0, Math.min(BLUR_PASSES, d / box + BLUR_PASSES * HALF))
  let sum = 0
  let ways = 1
  for (let n = 0; n <= s; n++) {
    sum += (n % 2 ? -1 : 1) * ways * (s - n) ** BLUR_PASSES
    ways = ways * (BLUR_PASSES - n) / (n + 1)
  }
  return sum / factorial(BLUR_PASSES)
}

/**
 * How far into the dark an area's feathered edge reaches (px): all of its
 * dark that far in from the outline (see featherAt).
 * @param {{feather: number, featherIn: number}} area - The area (its feathers)
 * @returns {number}
 */
export function featherReach(area) {
  return blurBox(featherIn(area)) * BLUR_PASSES * HALF
}
//
// How far into the dark an area's edge runs on (see cfg.area.featherIn).
//
function featherIn(area) {
  return Math.max(area.feather, area.featherIn ?? area.feather)
}
//
// The width of one of the box blurs feathering an edge `feather` px soft
// (world px; its radius in texels: blurRadius).
//
function blurBox(feather) {
  return (blurRadius(feather) * 2 + 1) * MAP_STEP
}
function blurRadius(feather) {
  return Math.max(1, Math.round(feather / MAP_STEP / Math.sqrt(BLUR_PASSES)))
}
//
// The dark's hue scaled to be as bright as white on the whole (its
// channels' mean 1; one under a byte on the whole left as it is) — a
// colour of shares, not bytes.
//
function tintOf(k, hex) {
  const rgb = parseHex(hex)
  const mean = Math.max((rgb[0] + rgb[1] + rgb[2]) / rgb.length, 1)
  return k.rgb(...rgb.map(c => c / mean))
}
function factorial(n) {
  return n <= 1 ? 1 : n * factorial(n - 1)
}
//
// The dark's shaders (once per live k); the two reading the map told it
// lies in MAP_UNIT.
//
function loadShaders(k) {
  if (shadersFor.has(k)) return
  k.loadShader(START_SHADER, null, START_FRAG)
  k.loadShader(LIGHT_SHADER, null, LIGHT_FRAG)
  k.loadShader(SHADE_SHADER, null, SHADE_FRAG)
  k.loadShader(SHADOW_SHADER, null, SHADOW_FRAG)
  k.loadShader(APPLY_SHADER, null, APPLY_FRAG)
  k.loadShader(AIR_SHADER, null, AIR_FRAG)
  k.loadShader(COMPOSE_SHADER, null, COMPOSE_FRAG)
  k.loadShader(COMPOSE_AIR_SHADER, null, COMPOSE_AIR_FRAG)
  const gl = bufferOf(k, BUFFER.LIGHT).fb.tex.ctx.gl
  unitOf(k, gl, COMPOSE_SHADER, 'u_lit', LIT_UNIT)
  unitOf(k, gl, COMPOSE_AIR_SHADER, 'u_lit', LIT_UNIT)
  unitOf(k, gl, COMPOSE_AIR_SHADER, 'u_shade', SHADE_UNIT)
  unitOf(k, gl, SHADOW_SHADER, 'u_map', MAP_UNIT)
  unitOf(k, gl, SHADOW_SHADER, 'u_shade', SHADE_UNIT)
  unitOf(k, gl, SHADE_SHADER, 'u_still', STILL_UNIT)
  shadersFor.add(k)
}
function unitOf(k, gl, name, sampler, unit) {
  const program = k.getShader(name).data.glProgram
  const was = gl.getParameter(gl.CURRENT_PROGRAM)
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, sampler), unit)
  gl.useProgram(was)
}
//
// One of the framebuffers (BUFFER) of a live k (its size is the screen's,
// which a resize reboots the engine for), smoothed when it is read.
//
function bufferOf(k, name) {
  buffersFor.has(k) || buffersFor.set(k, {})
  const all = buffersFor.get(k)
  all[name] ??= name === BUFFER.COMPOSE ? makeBuffer(k, COMPOSE_STEP, COMPOSE_PAD, COMPOSE_ROWS) : makeBuffer(k, lightStep(), FB_PAD, 1)
  return all[name]
}
function lightStep() {
  return isTouchDevice() ? TOUCH_STEP : STEP
}
function makeBuffer(k, step, pad, rows) {
  const fb = k.makeCanvas(Math.ceil(k.width() / step) + pad * 2 + 1, (Math.ceil(k.height() / step) + pad * 2 + 1) * rows)
  fb.step = step
  fb.pad = pad
  fb.rows = rows
  const tex = fb.fb.tex
  const gl = tex.ctx.gl
  tex.bind()
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  tex.unbind()
  return fb
}
//
// The area's map (see the header), baked once a page, loaded once per
// live k.
//
function loadMap(k, name, area, scope) {
  bakes.has(name) || bakes.set(name, keptMap(name, area, scope) ?? keptBake(scope, name, bakeMap(area)))
  k.loadSprite(name, bakes.get(name), { singular: true, filter: 'linear' })
  mapsFor.has(k) || mapsFor.set(k, new Set())
  mapsFor.get(k).add(name)
}
//
// The still things' shadows (see the header), baked once a page with the
// map's size and place, loaded once per live k.
//
function loadStills(k, name, area, casters, scope) {
  bakes.has(name) || bakes.set(name, (scope && BakeCache.image(scope, name)) || keptBake(scope, name, bakeStills(area, casters())))
  k.loadSprite(name, bakes.get(name), { singular: true, filter: 'linear' })
  mapsFor.get(k).add(name)
}
//
// A map as kept (see cfg.bakeScope): what is read off it worked out again
// from its pixels, as bakeMap does; null when it was not kept.
//
function keptMap(name, area, scope) {
  const canvas = scope ? BakeCache.image(scope, name, true) : null
  if (!canvas) return null
  const w = canvas.width
  const h = canvas.height
  const data = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data
  edges.set(area.id, edgeOf(area, data, w, h))
  fields.set(area.id, { data, w, h })
  return canvas
}
//
// A baked map or still shadows kept for the next visit (with a scope).
//
function keptBake(scope, name, canvas) {
  scope && BakeCache.keepImage(scope, name, canvas)
  return canvas
}
function bakeStills(area, casters) {
  const w = Math.ceil(area.w / MAP_STEP)
  const h = Math.ceil(area.h / MAP_STEP)
  const groups = Object.values(STILL_GROUP).map(() => new Float32Array(w * h))
  const one = document.createElement('canvas')
  const ctx = one.getContext('2d', { willReadFrequently: true })
  casters.forEach(still => layStill(area, one, ctx, groups[still.group], w, h, still))
  groups.forEach(field => blur(field, w, h, STILL_SOFT, STILL_SOFT_PASSES))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const out = canvas.getContext('2d')
  const image = out.createImageData(w, h)
  for (let i = 0; i < w * h; i++) {
    image.data[i * RGBA] = Math.round(groups[STILL_GROUP.FIRST][i] * BYTE_MAX)
    image.data[i * RGBA + 1] = Math.round(groups[STILL_GROUP.SECOND][i] * BYTE_MAX)
    image.data[i * RGBA + 3] = BYTE_MAX
  }
  out.putImageData(image, 0, 0)
  return canvas
}
//
// One still thing's shadow into its group's field: painted on a canvas
// of its own as big as that shadow (the map's texels), grown from its
// foot (none under it), paling up; laid over what is there (each darkens
// what the others left).
//
function layStill(area, one, ctx, field, w, h, still) {
  const deep = Math.max(STILL_DEEP, STILL_LEAST / Math.max(1, still.tall))
  const i1 = Math.max(0, Math.floor((still.x + (still.x1 - still.x) * deep - area.x) / MAP_STEP))
  const i2 = Math.min(w, Math.ceil((still.x + (still.x2 - still.x) * deep - area.x) / MAP_STEP))
  const j1 = Math.max(0, Math.floor((still.foot - still.tall * deep - area.y) / MAP_STEP))
  const j2 = Math.min(h, Math.ceil((still.foot - area.y) / MAP_STEP))
  if (i2 <= i1 || j2 <= j1) return
  const cw = i2 - i1
  const ch = j2 - j1
  one.width = cw
  one.height = ch
  ctx.setTransform(deep / MAP_STEP, 0, 0, deep / MAP_STEP, (still.x * (1 - deep) - area.x) / MAP_STEP - i1, (still.foot * (1 - deep) - area.y) / MAP_STEP - j1)
  still.paint(ctx)
  const data = ctx.getImageData(0, 0, cw, ch).data
  for (let j = 0; j < ch; j++) {
    const up = still.foot - (area.y + (j1 + j + HALF) * MAP_STEP)
    if (up <= 0) continue
    const keep = 1 - SHADOW_FADE * Math.min(1, up / FADE_LEN)
    for (let i = 0; i < cw; i++) {
      const a = data[(j * cw + i) * RGBA + 3] / BYTE_MAX * keep
      const at = (j1 + j) * w + i1 + i
      field[at] += a * (1 - field[at])
    }
  }
}
//
// An area's map: its outline filled and feathered (`feather` px soft out
// from it, `featherIn` on into it: half the dark on the outline, the
// slower of the two blurs inside it), each texel's cover, depth and soil.
//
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
  const inward = Float32Array.from(cover)
  blur(cover, w, h, blurRadius(area.feather))
  blur(inward, w, h, blurRadius(featherIn(area)))
  for (let i = 0; i < cover.length; i++) cover[i] >= HALF && (cover[i] = Math.max(HALF, Math.min(cover[i], inward[i])))
  const soil = soilField(area, w, h)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) writeTexel(area, image.data, j * w + i, area.x + (i + HALF) * MAP_STEP, area.y + (j + HALF) * MAP_STEP, cover[j * w + i], soil[j * w + i])
  }
  ctx.putImageData(image, 0, 0)
  edges.set(area.id, edgeOf(area, image.data, w, h))
  fields.set(area.id, { data: image.data, w, h })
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
// A field blurred by boxes `r` texels each way, `passes` times across and
// down (BLUR_PASSES: near enough a gaussian).
//
function blur(field, w, h, r, passes = BLUR_PASSES) {
  const line = new Float32Array(Math.max(w, h))
  for (let pass = 0; pass < passes; pass++) {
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
// The bodies' shadows laid on the far walls in sight (see the header),
// the frame's light worked out for it first.
//
function onDrawShadows(inst) {
  if (inst.lite || (inst.isShown && !inst.isShown())) return
  inst.ready ||= prepare(inst)
  if (!inst.ready) return
  bindTex(inst.k.getSprite(inst.mapName).data.frames[0].tex, MAP_UNIT)
  bindTex(inst.shadeFb.fb.tex, SHADE_UNIT)
  inst.k.drawUVQuad(inst.shadow)
}
//
// The darks of a live k worked out at the end of every update (see the
// header): its set, the system made once per live k.
//
function early(k) {
  if (earlyFor.has(k)) return earlyFor.get(k)
  const set = new Set()
  earlyFor.set(k, set)
  k.system(AFTER_UPDATE_SYSTEM, () => prepareEarly(set), [k.SystemPhase.AfterUpdate])
  return set
}
function prepareEarly(set) {
  for (const inst of set) inst.ready = (!inst.isShown || inst.isShown()) && prepare(inst)
}
//
// The light (worked out for this frame at the end of its update, else here)
// laid over the world in sight — the part of it in the area — and the
// dark's air with it.
//
function onDraw(inst) {
  if (inst.isShown && !inst.isShown()) return
  const ready = inst.ready || prepare(inst)
  inst.ready = false
  if (!ready) return
  inst.parts[PART.SHADE] && inst.k.drawUVQuad(inst.multiply)
  inst.parts[PART.AIR] && inst.k.drawUVQuad(inst.air)
  inst.edge && (!inst.edge.shown || inst.edge.shown()) && drawEdge(inst, inst.getView())
}
//
// The frame's light worked out for the view (see the header) — and, with
// shadows, the light its bodies keep off —, the quads laying them over the
// world fitted to the part of the area in sight; false for none in sight
// (or its map not in yet).
//
function prepare(inst) {
  const tex = inst.k.getSprite(inst.mapName)?.data?.frames?.[0]?.tex
  if (!tex) return false
  const view = inst.getView()
  const a = inst.area
  const x1 = Math.max(view.left, a.x)
  const x2 = Math.min(view.right, a.x + a.w)
  const y1 = Math.max(view.top, a.y)
  const y2 = Math.min(view.bottom, a.y + a.h)
  if (x2 <= x1 || y2 <= y1) return false
  const reuse = inst.lite && inst.fresh && covers(inst.composeFb, inst.composeFrame, view)
  inst.fresh = !reuse
  reuse || work(inst, tex, view)
  laid(inst.multiply, x1, y1, x2, y2, inst.composeFrame, BAND.DARK)
  laid(inst.air, x1, y1, x2, y2, inst.composeFrame, BAND.AIR)
  laid(inst.shadow, x1, y1, x2, y2, inst.litFrame, BAND.WHOLE)
  return true
}
//
// The frame's light, the light its bodies keep off (with shadows), the
// dark and its air worked out into their framebuffers for the view.
//
function work(inst, tex, view) {
  const a = inst.area
  const lit = frameOf(inst.fb, view, inst.litFrame)
  setShades(inst)
  inst.count = setLights(inst, view, tex, (lit.x - a.x) / a.w, (lit.y - a.y) / a.h, lit.w / a.w, lit.h / a.h)
  inst.fb.draw(inst.paint)
  const shaded = inst.shadeFb && !inst.lite
  shaded && bindTex(inst.stills ? inst.k.getSprite(inst.stillName).data.frames[0].tex : tex, STILL_UNIT)
  shaded && inst.shadeFb.draw(inst.paintShade)
  const composed = frameOf(inst.composeFb, view, inst.composeFrame)
  setCompose(inst, tex, lit, composed)
  bindTex(inst.fb.fb.tex, LIT_UNIT)
  shaded && bindTex(inst.shadeFb.fb.tex, SHADE_UNIT)
  inst.composeFb.draw(inst.paintCompose)
}
//
// Whether a framebuffer's rect (frameOf) still covers the view, a texel
// to spare each way (its smoothing reads one past).
//
function covers(fb, frame, view) {
  const s = fb.step
  return frame.x + s <= view.left && frame.y + s <= view.top && frame.x + frame.w - s >= view.right && frame.y + frame.h - s >= view.bottom
}
//
// The dark and its air into their bands of the compose framebuffer.
//
function paintCompose(inst) {
  inst.k.drawUVQuad(inst.compose)
  inst.k.drawUVQuad(inst.composeAir)
}
//
// The world rect a framebuffer covers this frame (see FB_PAD): its left
// and top on its step's grid, its width and height.
//
function frameOf(fb, view, out) {
  const step = fb.step
  out.x = Math.floor(view.left / step) * step - fb.pad * step
  out.y = Math.floor(view.top / step) * step - fb.pad * step
  out.w = fb.width * step
  out.h = fb.height / fb.rows * step
  return out
}
//
// The dark and its air worked out over the compose framebuffers' rect:
// the map's part under it, the light's framebuffer's rect to read it at.
//
function setCompose(inst, tex, lit, composed) {
  const a = inst.area
  const c = inst.compose
  c.tex = tex
  inst.composeAir.tex = tex
  c.quad.x = (composed.x - a.x) / a.w
  c.quad.y = (composed.y - a.y) / a.h
  c.quad.w = composed.w / a.w
  c.quad.h = composed.h / a.h
  c.uniform.u_litPos.x = lit.x
  c.uniform.u_litPos.y = lit.y
  c.uniform.u_litSize.x = lit.w
  c.uniform.u_litSize.y = lit.h
}
//
// A quad laid over the world from x1, y1 to x2, y2, reading the part of a
// framebuffer (its rect: frameOf) there — in its band (BAND).
//
function laid(over, x1, y1, x2, y2, frame, band) {
  over.pos.x = x1
  over.pos.y = y1
  over.width = x2 - x1
  over.height = y2 - y1
  over.quad.x = (x1 - frame.x) / frame.w
  over.quad.y = band.base + (1 - (y2 - frame.y) / frame.h) * band.share
  over.quad.w = (x2 - x1) / frame.w
  over.quad.h = (y2 - y1) / frame.h * band.share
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
// The light into the framebuffer: all of it unlit, then every batch of lights
// that has any (none while the lights are left out, PART).
//
function paintLight(inst) {
  inst.k.drawUVQuad(inst.start)
  for (let b = 0; inst.parts[PART.LIGHTS] && b < inst.count; b++) inst.k.drawUVQuad(inst.batches[b])
}
//
// What the bodies keep off into its framebuffer: none of it first, then
// every batch of lights that has any (the same batches' lights: each
// light's slot shared with the light's own batch).
//
function paintShade(inst) {
  inst.k.drawUVQuad(inst.start)
  for (let b = 0; b < inst.count; b++) inst.k.drawUVQuad(inst.shadeBatches[b])
}
//
// A texture in a unit of its own for the passes reading it (MAP_UNIT,
// SHADE_UNIT; Kaplay's own unit, 0, left active).
//
function bindTex(tex, unit) {
  const gl = tex.ctx.gl
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, tex.glTex)
  gl.activeTexture(gl.TEXTURE0)
}
//
// How much light (green's) a list of lights gives a point, their soil not
// felt.
//
function litBy(list, x, y, t) {
  let lit = 0
  for (let i = 0; i < list.length; i++) {
    const l = list[i]
    const d = vecLen(x - l.x, y - l.y)
    if (d >= l.r || l.power <= 0) continue
    const f = 1 - d / l.r
    lit += l.color[1] * l.power * (1 + l.flicker * flickerOf(l.seed, t)) * f * f
  }
  return lit
}
//
// The lights shining into the view (the level's), the
// nearest its middle first, flickering, into the batches' slots (their
// framebuffer rect in the map's coordinates: qx, qy, qw, qh); how many
// batches hold any.
//
function setLights(inst, view, tex, qx, qy, qw, qh) {
  const picked = inst.picked
  picked.length = 0
  inst.lights && pickLights(picked, inst.lights(), view)
  const most = BATCH * MAX_BATCHES
  nearestFirst(picked, Math.min(picked.length, most), (view.left + view.right) * HALF, (view.top + view.bottom) * HALF)
  const n = Math.min(picked.length, most)
  const t = inst.k.time()
  const count = Math.ceil(n / BATCH)
  for (let b = 0; b < count; b++) {
    const batch = inst.batches[b]
    batch.tex = tex
    inst.shadeBatches[b].tex = tex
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
// The bodies picked (pickShades) into the shader's rows (shared by every
// batch): one end of each and its radius, its other end and its foot; its
// feet's x and how many times its height its shadow is (SHADOW_DEEP,
// SHADOW_LEAST px at the least) — and which groups of the still things'
// shadows are shown.
//
function setShades(inst) {
  inst.stillOn.x = inst.stills?.shown(STILL_GROUP.FIRST) ? 1 : 0
  inst.stillOn.y = inst.stills?.shown(STILL_GROUP.SECOND) ? 1 : 0
  const n = pickShades(inst, inst.shades ? inst.shades(inst.shadeList) : 0)
  for (let i = 0; i < MAX_SHADES; i++) {
    const shade = i < n ? inst.shadeList[inst.shadePick[i]] : null
    const a = inst.shadeA[i]
    const b = inst.shadeB[i]
    a.r = shade ? shade.ax : 0
    a.g = shade ? shade.ay : 0
    a.b = shade ? shade.r : 0
    b.r = shade ? shade.bx : 0
    b.g = shade ? shade.by : 0
    b.b = shade?.foot ?? AIRBORNE_Y
    inst.shadeC[i].x = shade ? shade.x ?? (shade.ax + shade.bx) * HALF : 0
    inst.shadeC[i].y = shade?.foot == null ? SHADOW_DEEP : Math.max(SHADOW_DEEP, SHADOW_LEAST / Math.max(1, shade.tall ?? shade.foot - Math.min(shade.ay, shade.by) + shade.r))
  }
}
//
// Which of the n capsules the level gave throw their shadows this frame
// (their places in its list into shadePick; how many): all of them if
// they fit, else whole bodies — a run of capsules sharing their feet's x
// and height is one — the nearest the view's middle first, every one not
// `late` before any `late` one, as many as MAX_SHADES capsules hold.
//
function pickShades(inst, n) {
  const pick = inst.shadePick
  if (n <= MAX_SHADES) {
    for (let i = 0; i < n; i++) pick[i] = i
    return n
  }
  const list = inst.shadeList
  const view = inst.getView()
  const cx = (view.left + view.right) * HALF
  const cy = (view.top + view.bottom) * HALF
  const order = inst.shadeOrder
  order.length = 0
  let i = 0
  while (i < n) {
    const group = inst.shadeGroups[order.length]
    group.from = i
    group.d = farOf(list[i], cx, cy)
    group.late = Boolean(list[i].late)
    i++
    while (i < n && oneBody(list[i - 1], list[i])) group.d = Math.min(group.d, farOf(list[i++], cx, cy))
    group.to = i
    order.push(group)
  }
  order.sort(byNearness)
  let count = 0
  for (const group of order) {
    if (count + group.to - group.from > MAX_SHADES) continue
    for (let j = group.from; j < group.to; j++) pick[count++] = j
  }
  return count
}
function farOf(shade, cx, cy) {
  return ((shade.ax + shade.bx) * HALF - cx) ** 2 + ((shade.ay + shade.by) * HALF - cy) ** 2
}
function oneBody(a, b) {
  return a.x !== null && a.x === b.x && a.tall === b.tall
}
function byNearness(a, b) {
  if (a.late !== b.late) return a.late ? 1 : -1
  return a.d - b.d
}
//
// The `most` of a list's entries nearest a point moved to its front,
// picked one by one.
//
function nearestFirst(list, most, x, y) {
  if (list.length <= most) return
  for (let i = 0; i < most; i++) {
    let best = i
    let near = Infinity
    for (let j = i; j < list.length; j++) {
      const d = (list[j].x - x) ** 2 + (list[j].y - y) ** 2
      if (d >= near) continue
      near = d
      best = j
    }
    const pick = list[best]
    list[best] = list[i]
    list[i] = pick
  }
}
