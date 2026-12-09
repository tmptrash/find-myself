import { parseHex } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
//
// The pool's mud on the hero: all under its water (head and all), he
// comes out muddy all over (dirt 1); every px he goes on after that —
// running, jumping, falling — wipes CLEAN_RUN-th of it off him, till he
// is clean again; standing still he stays as muddy as he is. Muddy past
// BAIT, he draws the flies (cave-level.js).
// Drawn over him as he is (Hero.setLook: a shader of its own, loaded once
// per live k): blotches of mud — SPOT px across, fixed on his body (they
// turn with him), lit and dark mud mixed, the darker the less he is lit —
// over COVER of him at the most (fewer, smaller ones as he gets cleaner,
// their edges SOFT), the rest of him stained toward the mud's tan by up to
// STAIN; his outline and his pupils (darker than INK) stay as they are.
//
const SHADER = 'cave0-mud'
const CLEAN_RUN = 1400
const BAIT = 0.35
const SPOT = 7
const COVER = 0.85
const SOFT = 0.12
const STAIN = 0.55
const INK = [0.12, 0.3]
const BYTE_MAX = 255
const C = CAVE_CFG.mud
const loadedFor = new WeakSet()
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_at;
uniform float u_face;
uniform float u_dirt;
uniform vec3 u_light;
uniform vec3 u_dark;
uniform vec3 u_stain;
uniform float u_byte;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  vec4 c = def_frag();
  if (c.a <= 0.0 || u_dirt <= 0.0) return c;
  vec2 p = (pos - u_at) * vec2(u_face, 1.0) / ${SPOT.toFixed(1)};
  float n = noise(p) * 0.6 + noise(mat2(0.8, -0.6, 0.6, 0.8) * p * 2.7 + 3.1) * 0.4;
  float edge = 1.0 - u_dirt * ${COVER};
  float blot = smoothstep(edge, edge + ${SOFT}, n);
  vec3 rgb = c.rgb / c.a;
  float lum = dot(rgb, vec3(0.299, 0.587, 0.114));
  float keep = smoothstep(${INK[0]}, ${INK[1]}, lum);
  vec3 mud = mix(u_dark, u_light, noise(p * 3.3 + 9.0)) / u_byte * (0.55 + 0.45 * lum);
  vec3 stained = rgb * mix(vec3(1.0), u_stain / u_byte, u_dirt * ${STAIN});
  rgb = mix(rgb, mix(stained, mud, blot), keep);
  return vec4(rgb * c.a, c.a);
}
`

/**
 * The hero's mud.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @returns {Object} Mud inst
 */
export function create(cfg) {
  const { k } = cfg
  loadedFor.has(k) || k.loadShader(SHADER, null, FRAG)
  loadedFor.add(k)
  return {
    k,
    dirt: 0,
    look: {
      shader: SHADER,
      uniform: { u_at: k.vec2(0, 0), u_face: 1, u_dirt: 0, u_light: k.rgb(...parseHex(C.light)), u_dark: k.rgb(...parseHex(C.dark)), u_stain: k.rgb(...parseHex(C.stain)), u_byte: BYTE_MAX }
    }
  }
}

/**
 * All of him under the pool's water: muddy all over.
 * @param {Object} inst - Mud inst
 */
export function soak(inst) {
  inst.dirt = 1
}

/**
 * He has gone `px` on: as much of the mud wiped off (see CLEAN_RUN).
 * @param {Object} inst - Mud inst
 * @param {number} px - How far he went this frame
 */
export function wipe(inst, px) {
  inst.dirt = Math.max(0, inst.dirt - px / CLEAN_RUN)
}

/**
 * Clean again at once (a new hero after a death).
 * @param {Object} inst - Mud inst
 */
export function clear(inst) {
  inst.dirt = 0
}

/**
 * Whether he is muddy enough to draw the flies (see BAIT).
 * @param {Object} inst - Mud inst
 * @returns {boolean}
 */
export function isBait(inst) {
  return inst.dirt >= BAIT
}

/**
 * The look to lay over him (Hero.setLook), set to where he is and the way
 * he faces; null: he is clean.
 * @param {Object} inst - Mud inst
 * @param {number} x - World X of his middle
 * @param {number} y - World Y of his middle
 * @param {number} face - The way he faces (1 / -1)
 * @returns {{shader: string, uniform: Object}|null}
 */
export function lookOf(inst, x, y, face) {
  if (inst.dirt <= 0) return null
  const u = inst.look.uniform
  u.u_at.x = x
  u.u_at.y = y
  u.u_face = face || 1
  u.u_dirt = inst.dirt
  return inst.look
}
