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
// per live k): an uneven coat of wet olive-brown slime — laid on the
// picture itself (its own texture's coordinates: it goes with it as it
// bobs, leans, squashes and turns, never slides over it) — thick here,
// thin or none there (fbm noise SPOT px of the picture across, its blobs
// DRIP_STRETCH times as long as wide: run down him; SAG thicker low on
// him than high, where it has run to), over COVER of him at the most
// (less, thinner, as he gets cleaner; its edges SOFT): its colour lit
// slime to dark as it lies deeper (THICK_SPAN, DEEP_DARK), mottled
// (MOTTLE), as dark as he is under it (SHADE_MIN of it where his outline
// lies: his shape still read through it); the top edge of every blob a
// wet lip catching the light (LIP px of it, LIP_SHINE), glints on the
// thick of it (GLINT_* specks); and in it bits of what the pool holds
// (DEBRIS_* specks: one in a cell at most, turned any way, up to
// DEBRIS_STRETCH times as long as thick — twigs, rotten leaf, a seed:
// dark rot, moss, pale husk by shares). Where no slime lies a thin wet
// film tints him (STAIN of the film's olive at the most). His legs (no
// picture of their own) are coated alike, the coat laid by where each
// point lies on its leg — px across the nearest of its bones and along
// the leg from its hip (u_bones: each leg's hip, knee and foot,
// HeroLegs.bonesInto; the far leg LEG_APART px off the near one) — it goes
// with a leg as it swings and bends, never crawls over it, as thick as
// the lowest of him. None of it over the water's line on him (LINE_SOFT
// px soft; all over him: a line OVER_ALL px over him).
// The red pool in the depths dyes him too (`dyed`: how high on him it came,
// kept till he is a new hero — nothing wipes it off; the layers panel's
// hidden hero takes none: fade): below its line his
// picture reddened (CAVE_CFG.redPool.stain, DYE of it, unevenly: DYE_PATCH
// of that by DYE_SPOT px blotches), a darker tide mark along the line
// (DYE_MARK px, DYE_MARK_SHARE of redPool.mark), the line itself ragged
// (DYE_RAG px); over the mud where he has both.
// Mud or dye, his eyes stay
// clean (u_eyeA, u_eyeB: where they are in the frame drawn,
// Hero.framedUniform), ringed by slime with no gap in it EYE_FRAME px
// round (the eyes stand out of it; the ring fading as the slime is wiped
// off, gone by RING_FROM of it) (EYE_SOFT px soft at their rims).
//
const SHADER = 'cave0-mud'
const CLEAN_RUN = 1680
const AIR_WIPE = 1.2
const BAIT = 0.35
const ALL_OVER = 0.99
const SPOT = 7
const DRIP_STRETCH = 1.8
const SAG = 0.35
const COVER = 0.8
const SOFT = 0.1
const THICK_SPAN = 0.35
const DEEP_DARK = 0.7
const MOTTLE = 0.3
const SHADE_MIN = 0.15
const LIP = 1.5
const LIP_SHINE = 0.55
const GLINT_CELL = 6
const GLINT_RATE = 0.16
const GLINT_SIZE = 0.6
const GLINT_SHINE = 0.8
const DEBRIS_CELL = 6
const DEBRIS_RATE = 0.24
const DEBRIS_SIZE = 0.8
const DEBRIS_STRETCH = 2.5
const DEBRIS_MOSS = 0.45
const DEBRIS_HUSK = 0.75
const STAIN = 0.5
const LINE_SOFT = 3
const OVER_ALL = 1000
const EYE_SOFT = 0.35
const EYE_FRAME = 3
const RING_FROM = 0.5
const LEG_APART = 100
const BONES = 6
const DYE = 0.85
const DYE_PATCH = 0.35
const DYE_SPOT = 6
const DYE_RAG = 4
const DYE_MARK = 4
const DYE_MARK_SHARE = 0.7
const BYTE_MAX = 255
const C = CAVE_CFG.mud
const RED = CAVE_CFG.redPool
const loadedFor = new WeakSet()
const F = n => n.toFixed(3)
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
uniform float u_dye;
uniform float u_dyeLine;
uniform vec3 u_stain;
uniform vec3 u_mark;
uniform vec3 u_light;
uniform vec3 u_dark;
uniform vec3 u_film;
uniform vec3 u_sheen;
uniform vec3 u_rot;
uniform vec3 u_moss;
uniform vec3 u_husk;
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
float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(mat2(0.8, -0.6, 0.6, 0.8) * p * 2.1 + 3.1) * 0.3 + noise(mat2(0.6, 0.8, -0.8, 0.6) * p * 4.3 + 7.7) * 0.15;
}
float slimeAt(vec2 px) {
  float low = u_legs > 0.5 ? 1.0 : px.y / max(u_size.y, 1.0);
  return fbm(px / vec2(${F(SPOT)}, ${F(SPOT * DRIP_STRETCH)})) + (low - 0.5) * ${F(SAG)};
}
float speckAt(vec2 px, float cell, float rate, float size, float stretch, float seed) {
  vec2 id = floor(px / cell);
  if (hash(id + seed) > rate) return 0.0;
  vec2 at = (id + 0.2 + 0.6 * vec2(hash(id + seed + 1.7), hash(id + seed + 4.1))) * cell;
  float turn = hash(id + seed + 8.3) * 6.2832;
  vec2 way = vec2(cos(turn), sin(turn));
  vec2 d = px - at;
  float len = size * (1.0 + hash(id + seed + 2.9) * stretch);
  return 1.0 - smoothstep(0.6, 1.0, length(vec2(dot(d, way) / len, dot(d, vec2(-way.y, way.x)) / size)));
}
vec3 muddied(vec2 px, vec3 rgb) {
  float edge = 1.0 - u_dirt * ${F(COVER)};
  float t = slimeAt(px);
  float ring = max(eyeAt(px, u_eyeA, ${EYE_FRAME}.0), eyeAt(px, u_eyeB, ${EYE_FRAME}.0)) * smoothstep(${F(RING_FROM)}, 1.0, u_dirt);
  float layer = max(smoothstep(edge, edge + ${F(SOFT)}, t), ring);
  float thick = max(clamp((t - edge) / ${F(THICK_SPAN)}, 0.0, 1.0), ring * 0.5);
  float lum = dot(rgb, vec3(0.299, 0.587, 0.114));
  float under = ${F(SHADE_MIN)} + ${F(1 - SHADE_MIN)} * lum;
  vec3 slime = mix(u_light, u_dark, clamp(thick * ${F(DEEP_DARK)} + (noise(px / ${F(SPOT)} * 3.3 + 9.0) - 0.5) * ${F(MOTTLE)}, 0.0, 1.0)) / u_byte * under;
  float lip = layer * (1.0 - smoothstep(edge, edge + ${F(SOFT)}, slimeAt(px - vec2(0.0, ${F(LIP)}))));
  float glint = speckAt(px, ${F(GLINT_CELL)}, ${F(GLINT_RATE)}, ${F(GLINT_SIZE)}, 0.0, 11.0) * thick;
  float bit = speckAt(px, ${F(DEBRIS_CELL)}, ${F(DEBRIS_RATE)} * u_dirt, ${F(DEBRIS_SIZE)}, ${F(DEBRIS_STRETCH)}, 0.0) * layer;
  float kind = hash(floor(px / ${F(DEBRIS_CELL)}) + 5.3);
  vec3 bitRgb = (kind < ${F(DEBRIS_MOSS)} ? u_rot : kind < ${F(DEBRIS_HUSK)} ? u_moss : u_husk) / u_byte * under;
  vec3 film = rgb * mix(vec3(1.0), u_film / u_byte * under, u_dirt * ${F(STAIN)});
  vec3 coat = mix(mix(film, slime, layer), bitRgb, bit);
  return mix(coat, u_sheen / u_byte * under, clamp(lip * ${F(LIP_SHINE)} + glint * ${F(GLINT_SHINE)}, 0.0, 1.0) * (1.0 - bit));
}
vec3 reddened(vec2 px, vec3 rgb, float below) {
  float share = ${F(DYE)} * (1.0 - ${F(DYE_PATCH)} * fbm(px / ${F(DYE_SPOT)} + 17.0));
  vec3 red = rgb * mix(vec3(1.0), u_stain / u_byte, share);
  float mark = 1.0 - smoothstep(0.0, ${F(DYE_MARK)}, below);
  return mix(red, rgb * u_mark / u_byte, mark * ${F(DYE_MARK_SHARE)});
}
vec4 frag(vec2 pos, vec2 uv, vec4 color, sampler2D tex) {
  vec4 c = def_frag();
  if (c.a <= 0.0 || (u_dirt <= 0.0 && u_dye <= 0.0)) return vec4(c.rgb * u_dim, c.a);
  vec2 px = u_legs > 0.5 ? legPx(pos) : (uv - u_frame) / u_frameSize * u_size;
  float wet = u_dirt <= 0.0 ? 0.0 : smoothstep(u_line - ${LINE_SOFT}.0, u_line + ${LINE_SOFT}.0, pos.y);
  float below = pos.y - u_dyeLine + (noise(vec2(px.x / ${F(DYE_RAG)}, 3.7)) - 0.5) * ${F(DYE_RAG)};
  float dyed = u_dye * smoothstep(-1.0, 1.0, below);
  if (wet <= 0.0 && dyed <= 0.0) return vec4(c.rgb * u_dim, c.a);
  float open = 1.0 - max(eyeAt(px, u_eyeA, 0.0), eyeAt(px, u_eyeB, 0.0));
  vec3 rgb = c.rgb / c.a;
  if (wet > 0.0) rgb = mix(rgb, muddied(px, rgb), wet * open);
  if (dyed > 0.0) rgb = mix(rgb, reddened(px, rgb, below), dyed * open);
  return vec4(rgb * c.a * u_dim, c.a);
}
`

/**
 * The hero's mud (and the red pool's dye on him).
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
    dyed: 0,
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
 * In the red pool's water up to `share` of his height: red up to there (or
 * as high as it came before, if higher) for as long as he lives.
 * @param {Object} inst - Mud inst
 * @param {number} share - How much of him is under the water
 */
export function dye(inst, share) {
  inst.dyed = Math.max(inst.dyed, Math.min(1, share))
}

/**
 * The red dye gone from him at once, the mud kept.
 * @param {Object} inst - Mud inst
 */
export function fade(inst) {
  inst.dyed = 0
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
 * How far he has to go yet till his mud lures the flies only `share`.
 * @param {Object} inst - Mud inst
 * @param {number} share - 0 … 1 (lureShare)
 * @returns {number} Px (as wipe takes them, not airborne)
 */
export function runLeft(inst, share) {
  return Math.max(0, inst.level > 0 ? inst.dirt - share / inst.level : 0) * CLEAN_RUN
}

/**
 * Clean again at once (a new hero after a death).
 * @param {Object} inst - Mud inst
 */
export function clear(inst) {
  inst.dirt = 0
  inst.level = 0
  inst.dyed = 0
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
 * legs' its own), its water lines set to where he is; null: he is clean.
 * @param {Object} inst - Mud inst
 * @param {number} y - World Y of his middle
 * @returns {{shader: string, uniform: Object, frame: boolean, legs: Object}|null}
 */
export function lookOf(inst, y) {
  if (inst.dirt <= 0 && inst.dyed <= 0) return null
  const line = inst.level >= ALL_OVER ? y - OVER_ALL : y + inst.feet - inst.level * inst.tall
  const dyeLine = y + inst.feet - inst.dyed * inst.tall
  setCoat(inst, inst.look.uniform, line, dyeLine)
  setCoat(inst, inst.look.legs.uniform, line, dyeLine)
  return inst.look
}
//
// A look's uniforms: for his body (legs 0: its frame set by Hero as it is
// drawn) or for his legs (1).
//
function uniformOf(k, legs) {
  return { u_frame: k.vec2(0, 0), u_frameSize: k.vec2(1, 1), u_size: k.vec2(1, 1), u_legs: legs, u_dirt: 0, u_line: 0, u_dye: 0, u_dyeLine: 0, u_stain: k.rgb(...parseHex(RED.stain)), u_mark: k.rgb(...parseHex(RED.mark)), u_light: k.rgb(...parseHex(C.light)), u_dark: k.rgb(...parseHex(C.dark)), u_film: k.rgb(...parseHex(C.film)), u_sheen: k.rgb(...parseHex(C.sheen)), u_rot: k.rgb(...parseHex(C.rot)), u_moss: k.rgb(...parseHex(C.moss)), u_husk: k.rgb(...parseHex(C.husk)), u_byte: BYTE_MAX, u_dim: 1, u_eyeA: k.rgb(0, 0, 0), u_eyeB: k.rgb(0, 0, 0), u_bones: Array.from({ length: BONES }, () => k.vec2(0, 0)) }
}
function setCoat(inst, u, line, dyeLine) {
  u.u_dirt = inst.dirt
  u.u_line = line
  u.u_dye = inst.dyed > 0 ? 1 : 0
  u.u_dyeLine = dyeLine
}
