import { parseHex } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
//
// The pool's mud on the hero: in its water, he comes out muddy up to as
// high on him as the water came (`level`: 0 at his feet … 1 over his head;
// the highest it came since he was last clean) — muddy all over only once
// he has been all under it. Every px he goes on after that wipes
// CLEAN_RUN-th of it off him (AIR_WIPE times as much in the air: a jump
// shakes it off), till he is clean again; standing still he stays as muddy
// as he is. Muddy past BAIT and all over, he draws the flies (cave-level.js).
// Drawn over him as he is (Hero.setLook: a shader of its own, loaded once
// per live k): blotches of mud — SPOT px across, fixed on his body (they
// turn with him), lit and dark mud mixed, the darker the less he is lit —
// over COVER of him at the most (fewer, smaller ones as he gets cleaner,
// their edges SOFT), the rest of him stained toward the mud's tan by up to
// STAIN; none of it over the water's line on him (LINE_SOFT px soft; all
// over him: a line OVER_ALL px over him); his
// outline and his pupils (darker than INK) stay as they are.
//
const SHADER = 'cave0-mud'
const CLEAN_RUN = 1400
const AIR_WIPE = 3
const BAIT = 0.35
const ALL_OVER = 0.99
const SPOT = 7
const COVER = 0.85
const SOFT = 0.12
const STAIN = 0.55
const LINE_SOFT = 3
const OVER_ALL = 1000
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
uniform float u_line;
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
  float wet = smoothstep(u_line - ${LINE_SOFT}.0, u_line + ${LINE_SOFT}.0, pos.y);
  if (wet <= 0.0) return c;
  vec2 p = (pos - u_at) * vec2(u_face, 1.0) / ${SPOT.toFixed(1)};
  float n = noise(p) * 0.6 + noise(mat2(0.8, -0.6, 0.6, 0.8) * p * 2.7 + 3.1) * 0.4;
  float edge = 1.0 - u_dirt * ${COVER};
  float blot = smoothstep(edge, edge + ${SOFT}, n);
  vec3 rgb = c.rgb / c.a;
  float lum = dot(rgb, vec3(0.299, 0.587, 0.114));
  float keep = smoothstep(${INK[0]}, ${INK[1]}, lum) * wet;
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
 * @param {number} cfg.feet - How far under his middle his feet are (px)
 * @param {number} cfg.tall - How high over his feet his head is (px)
 * @returns {Object} Mud inst
 */
export function create(cfg) {
  const { k } = cfg
  loadedFor.has(k) || k.loadShader(SHADER, null, FRAG)
  loadedFor.add(k)
  return {
    k,
    feet: cfg.feet,
    tall: cfg.tall,
    dirt: 0,
    level: 0,
    look: {
      shader: SHADER,
      uniform: { u_at: k.vec2(0, 0), u_face: 1, u_dirt: 0, u_line: 0, u_light: k.rgb(...parseHex(C.light)), u_dark: k.rgb(...parseHex(C.dark)), u_stain: k.rgb(...parseHex(C.stain)), u_byte: BYTE_MAX }
    }
  }
}

/**
 * In the pool's water up to `share` of his height (0 … 1: all under it):
 * muddy afresh up to there (or as high as it came before, if higher).
 * @param {Object} inst - Mud inst
 * @param {number} share - How much of him is under the water
 */
export function soak(inst, share) {
  if (share <= 0) return
  inst.dirt = 1
  inst.level = Math.max(inst.level, Math.min(1, share))
}

/**
 * He has gone `px` on: as much of the mud wiped off (see CLEAN_RUN, AIR_WIPE).
 * @param {Object} inst - Mud inst
 * @param {number} px - How far he went this frame
 * @param {boolean} airborne - Whether he is in the air (a jump, a fall)
 */
export function wipe(inst, px, airborne) {
  inst.dirt = Math.max(0, inst.dirt - px * (airborne ? AIR_WIPE : 1) / CLEAN_RUN)
  inst.dirt > 0 || (inst.level = 0)
}

/**
 * Clean again at once (a new hero after a death).
 * @param {Object} inst - Mud inst
 */
export function clear(inst) {
  inst.dirt = 0
  inst.level = 0
}

/**
 * Whether he draws the flies (see BAIT): muddy enough, all over.
 * @param {Object} inst - Mud inst
 * @returns {boolean}
 */
export function isBait(inst) {
  return inst.dirt >= BAIT && inst.level >= ALL_OVER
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
  u.u_line = inst.level >= ALL_OVER ? y - OVER_ALL : y + inst.feet - inst.level * inst.tall
  return inst.look
}
