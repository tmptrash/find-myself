import { parseHex } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
//
// The pool's mud on the hero: in its water, he comes out muddy up to as
// high on him as the water came (`level`: 0 at his feet … 1 over his head;
// the highest it came since he was last clean) — muddy all over only once
// he has been all under it. Every px he goes on after that wipes
// CLEAN_RUN-th of it off him (AIR_WIPE times as much in the air: a jump
// shakes some off), till he is clean again; standing still he stays as muddy
// as he is. Muddy past BAIT and all over, he draws the flies (cave-level.js).
// Drawn over him as he is (Hero.setLook: a shader of its own, loaded once
// per live k): on his body blotches of mud — SPOT px of its picture
// across, laid on the picture itself (its own texture's coordinates: they
// go with it as it bobs, leans, squashes and turns, never slide over it),
// lit and dark mud mixed, the darker the less he is lit — over COVER of
// him at the most (fewer, smaller ones as he gets cleaner, their edges
// SOFT); his legs (no picture of their own) blotched alike, the blotches
// laid by where each point lies on its leg — px across the nearest of its
// bones and along the leg from its hip (u_bones: each leg's hip, knee and
// foot, HeroLegs.bonesInto; the far leg LEG_APART px off the near one) —
// they go with a leg as it swings and bends, never crawl over it; the
// rest of him stained toward the
// mud's tan by up to STAIN; none of it over the water's line on him
// (LINE_SOFT px soft; all over him: a line OVER_ALL px over him), his
// outline too (as dark as it is under the mud) — but his eyes stay clean
// (u_eyeA, u_eyeB: where they are in the frame drawn, Hero.framedUniform),
// ringed by mud with no gap in it EYE_FRAME px round (none of the blotches'
// light gaps by them: the eyes stand out of the mud) (EYE_SOFT px soft at their rims).
//
const SHADER = 'cave0-mud'
const CLEAN_RUN = 1400
const AIR_WIPE = 1.2
const BAIT = 0.35
const ALL_OVER = 0.99
const SPOT = 7
const COVER = 0.85
const SOFT = 0.12
const STAIN = 0.55
const LINE_SOFT = 3
const OVER_ALL = 1000
const EYE_SOFT = 0.35
const EYE_FRAME = 3
const LEG_APART = 100
const BONES = 6
const BYTE_MAX = 255
const C = CAVE_CFG.mud
const loadedFor = new WeakSet()
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#endif
uniform vec2 u_frame;
uniform vec2 u_frameSize;
uniform vec2 u_size;
uniform float u_legs;
uniform float u_dirt;
uniform float u_line;
uniform vec3 u_light;
uniform vec3 u_dark;
uniform vec3 u_stain;
uniform float u_byte;
uniform float u_dim;
uniform vec3 u_eyeA;
uniform vec3 u_eyeB;
uniform vec2 u_bones[${BONES}];
vec3 boneAt(vec2 p, vec2 a, vec2 b, float along, float apart, vec3 best) {
  vec2 ab = b - a;
  float len = max(length(ab), 0.0001);
  float t = clamp(dot(p - a, ab) / (len * len), 0.0, 1.0);
  float gap = length(p - a - ab * t);
  if (gap >= best.z) return best;
  return vec3((p.x - a.x) * ab.y / len - (p.y - a.y) * ab.x / len + apart, along + len * t, gap);
}
vec2 legPx(vec2 p) {
  vec3 best = vec3(0.0, 0.0, 1.0e9);
  for (int i = 0; i < ${BONES / 3}; i++) {
    vec2 hip = u_bones[i * 3];
    vec2 knee = u_bones[i * 3 + 1];
    vec2 foot = u_bones[i * 3 + 2];
    best = boneAt(p, hip, knee, 0.0, float(i) * ${LEG_APART}.0, best);
    best = boneAt(p, knee, foot, length(knee - hip), float(i) * ${LEG_APART}.0, best);
  }
  return best.xy;
}
float eyeAt(vec2 px, vec3 eye, float pad) {
  return eye.z <= 0.0 ? 0.0 : 1.0 - smoothstep(eye.z + pad - ${EYE_SOFT}, eye.z + pad + ${EYE_SOFT}, length(px - eye.xy));
}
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
  if (c.a <= 0.0 || u_dirt <= 0.0) return vec4(c.rgb * u_dim, c.a);
  float wet = smoothstep(u_line - ${LINE_SOFT}.0, u_line + ${LINE_SOFT}.0, pos.y);
  if (wet <= 0.0) return vec4(c.rgb * u_dim, c.a);
  vec2 px = u_legs > 0.5 ? legPx(pos) : (uv - u_frame) / u_frameSize * u_size;
  vec2 p = px / ${SPOT.toFixed(1)};
  float n = noise(p) * 0.6 + noise(mat2(0.8, -0.6, 0.6, 0.8) * p * 2.7 + 3.1) * 0.4;
  float edge = 1.0 - u_dirt * ${COVER};
  float blot = max(smoothstep(edge, edge + ${SOFT}, n), max(eyeAt(px, u_eyeA, ${EYE_FRAME}.0), eyeAt(px, u_eyeB, ${EYE_FRAME}.0)));
  vec3 rgb = c.rgb / c.a;
  float lum = dot(rgb, vec3(0.299, 0.587, 0.114));
  float keep = wet * (1.0 - max(eyeAt(px, u_eyeA, 0.0), eyeAt(px, u_eyeB, 0.0)));
  vec3 mud = mix(u_dark, u_light, noise(p * 3.3 + 9.0)) / u_byte * (0.55 + 0.45 * lum);
  vec3 stained = rgb * mix(vec3(1.0), u_stain / u_byte, u_dirt * ${STAIN});
  rgb = mix(rgb, mix(stained, mud, blot), keep);
  return vec4(rgb * c.a * u_dim, c.a);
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
      frame: true,
      uniform: uniformOf(k, 0),
      legs: { shader: SHADER, uniform: uniformOf(k, 1) }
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
 * How strongly he lures the flies after him (0 … 1): as muddy as he is,
 * times how much of him the mud came up to.
 * @param {Object} inst - Mud inst
 * @returns {number}
 */
export function lureShare(inst) {
  return inst.dirt * inst.level
}

/**
 * The look to lay over him (Hero.setLook: his body's picture framed, his
 * legs' its own), its water line set to where he is; null: he is clean.
 * @param {Object} inst - Mud inst
 * @param {number} y - World Y of his middle
 * @returns {{shader: string, uniform: Object, frame: boolean, legs: Object}|null}
 */
export function lookOf(inst, y) {
  if (inst.dirt <= 0) return null
  const line = inst.level >= ALL_OVER ? y - OVER_ALL : y + inst.feet - inst.level * inst.tall
  setDirt(inst.look.uniform, inst.dirt, line)
  setDirt(inst.look.legs.uniform, inst.dirt, line)
  return inst.look
}
//
// A look's uniforms: for his body (legs 0: its frame set by Hero as it is
// drawn) or for his legs (1).
//
function uniformOf(k, legs) {
  return { u_frame: k.vec2(0, 0), u_frameSize: k.vec2(1, 1), u_size: k.vec2(1, 1), u_legs: legs, u_dirt: 0, u_line: 0, u_light: k.rgb(...parseHex(C.light)), u_dark: k.rgb(...parseHex(C.dark)), u_stain: k.rgb(...parseHex(C.stain)), u_byte: BYTE_MAX, u_dim: 1, u_eyeA: k.rgb(0, 0, 0), u_eyeB: k.rgb(0, 0, 0), u_bones: Array.from({ length: BONES }, () => k.vec2(0, 0)) }
}
function setDirt(u, dirt, line) {
  u.u_dirt = dirt
  u.u_line = line
}
