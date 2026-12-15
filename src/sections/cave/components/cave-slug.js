import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
//
// A slug (slug.png: a fat pale-orange slug with blue spots, its tail to the
// left, its head to the right, two eyes on stalks over it), living on its
// own on the soil: it creeps on, stops now and then, looks at what lies
// ahead, turns round, pulls its eyes in when something comes at it, falls
// when it is pushed off what it lies on and lands soft.
//
// Its picture is cut once per live k (bake): the two eye stalks (of the
// picture over DOME — an arch over its head from DOME.x1 to DOME.x2,
// DOME.top high at DOME.mid, DOME.left / DOME.right at its ends — the
// biggest piece either side of DOME.split, the back one left of it) apart
// from its body; each stalk
// into its stem (baked upright: its base at the foot of its canvas, its
// eye's middle at the top) and its eye (all of it within the eye's radius
// of its pupil's middle: the stalk's top down to the pupil, EYE_GROW more,
// EYE_PAD px round) — so an eye is moved, never squeezed. A stem goes on
// STEM_ROOT px down into the head under its base (the head's own flesh
// there, as wide as the stem is over its first ROOT_BAND px, ROOT_PAD px
// more either side — as wide as the whole stalk with its eye, it stood
// out past the head's outline going round its bend as a stub): drawn
// behind the body, it fills the cut between them however the stalk
// sways — no gap ever shows at its foot; drawn smaller (narrower and
// shorter) as the body under its base is seen end on going round a bend,
// from as long as TURN_THICK of it down to none at ROOT_HIDE (the head
// there is a sliver its stem stands on the end of, and the root hung out
// of it sideways as a stub).
// Where two cut pieces meet, each cut's edge is half see-through, and
// over each other the two let the dark behind show through as a line: so
// under the head's cut over a stalk's foot the stem carries the picture
// there SEAM px either side of the dome (the head's own flesh under it,
// its own foot over it: across its foot, SEAM_PAD px more either side),
// and under its eye's edge the eye's own rim (from
// EYE_UNDER of the eye's radius out) — the cut drawn over something solid
// of its own colour, no seam ever shows.
// Baked at BAKE_SCALE over its drawn size (SLUG_H px for the whole
// picture), grained, dimmed to TINT in the cave's dark.
//
// Its body is a mesh (COLS × ROWS cells over the picture from BODY_TOP down,
// its rows closer toward its sole: ROW_BIAS) laid along what it lies on:
// its sole a smooth curve through the soil's top (`surface`) under its two
// ends and its middle (each averaged over SOLE_AVG px either way, every
// SOLE_STEP px: no bump of the ground kinks it), eased toward where that
// lies at SOLE_EASE a second — it glides on, never jerked up or down by
// the ground under it —, SOLE_Y on the picture FOOT_SINK px into it; each
// column stands on that curve square to it (leaning LEAN_MOST at the
// most). Over its sole (the last
// SOLE_BAND px of the picture) muscle waves run on from its tail toward its
// head: each part of the sole pushed on and back along it (WAVE_LEN of its
// length a wave; up to the cfg's waveAmp px at full pace, fading with its
// pace and dying away as it stops) while the flank over it swells a little
// with them (FLANK of that, over the FLANK_BAND px over the sole). Its
// tail (TAIL_SHARE of its length) stretches up to TAIL_STRETCH longer as it
// creeps, easing after its pace (TAIL_EASE); its front stays as it is.
//
// Turning round (setting off and coming to rest gently, its quickest
// part — TURN_PEAK times its mean pace — no faster than it creeps) it
// creeps round a U in depth: on along its way, round half a circle TURN_R
// of its length round toward the eye (less where the end of what it lies
// on comes sooner: its bend never goes out over the air, TURN_R_LEAST of
// its length at the least), and back the other way along itself, nearer
// the eye — its head first, the rest of it after it along that way; each
// part of it shown where its place on that way lies, seen from the side
// (the parts past the bend over the rest), a part going round the bend
// no shorter than TURN_THICK of its length (a body seen end on is as
// thick as it is wide: never a flat sheet) — but turned from one way to
// the other over FLIP_ARC rad of the bend, so nothing of it ever jumps;
// and its side round the bend bulges out as the body is round across: a
// part pushed on out the bend's way by up to TURN_BULGE of its own height
// (the picture's body over its sole there, TOP_ALPHA opaque, read off at
// bake) — most at BULGE_AT of that height, round from there up to none at
// its top and down to BULGE_SOLE of the most at its sole (pushed as much
// all the way down, its side stood upright there) —, as far as it runs
// across the eye's way (the share it does not run along it, to the
// TURN_BULGE_POW): seen end on at the bend's far end, its outline is the
// round of its side, never an upright cut; and never lowered: its head
// and its eye stalks keep their height (lowered there, the head sank and
// its stalks stood out of it cut off); it ends where it started, facing
// the other way.
//
// Its two eye stalks sway on their own (STALK_SWAY rad on two slow waves of
// STALK_HZ, each its own phases; reaching STALK_EXT longer or shorter now
// and then), following what they turn to at the cfg's stalkReact a
// second: ahead and down (GAZE_TILT) at what it looks at; pulled in to
// RETRACT_EXT of their length at RETRACT_RATE when something comes at it
// (the hero within FEAR_R px of its head moving faster than FEAR_SPEED
// px/s, or its own fall), let out again at RECOVER_RATE once all has been
// calm CALM_TIME s.
//
// Its ways (none of them for a still one, cfg.still: it rests where it
// lies for good, shoved on only by the hero — creeping on, it turned at
// the prong's end as he flew up to it on the flies, and he came down where
// it had been): creeping (the cfg's crawlSpeed, its pace easing at ACCEL
// px/s²); now and then (IDLE_CHANCE a second) resting IDLE_TIME..+RANGE s;
// before the end of where it may creep (its span, x1..x2), an edge
// (nothing to lie on as far past its head as its turn's bend and its
// side's bulge reach, twice LOOK_AHEAD px more) or a rise or a drop steeper than MAX_SLOPE it stops
// and looks at it INSPECT_TIME..+RANGE s, then turns.
// Nothing under its middle (the hero pushed it off — walking into it he
// shoves it before him, no farther a frame than he steps, its body kept
// HERO_HALF px off his middle while his feet are within HERO_BAND px of
// its height; landing by it or on it he shoves it not; one shoved only
// one way, cfg.push, he passes by going the other) it falls (FALL_G px/s²) till it comes down on
// something (`landing`), there squashed LAND_SQUASH flatter (and as much
// longer) and getting its shape back over the cfg's fallRecover s. Falling
// toward a mark (aimFall: the guarding stalk-eye's eye under it) it drifts
// across as it falls, its middle over the mark by the time it is down to
// it.
//
// Fallen onto a round thing (cling: the guarding stalk-eye's eye) it wraps
// itself round it over CLING_WRAP s — its sole bent from all but straight
// (CLING_FLAT of the bend) round a ring CLING_RING of that thing's radius
// (never so tight its ends would pass each other: CLING_SPAN rad round at
// the most), its middle turned from on top of the thing to its far side
// from the stalk (the ring's gap where the stalk goes in), CLING_SQUASH
// flatter, hugging it — and stays there for good, following it as it
// sways and thrashes, its eyes on their stalks waving about CLING_SWAY
// times as far as they sway (pulled in till it has wrapped itself round
// it).
//
// Its slime trail: a point under its tail end every TRAIL_STEP px it
// creeps (TRAIL_MOST at the most), drawn as a thin line (TRAIL_W px) of
// CAVE_CFG.colors.slime TRAIL_ALPHA see-through, fading out over the cfg's
// trailLife s in TRAIL_BANDS steps (one draw for each), then gone.
//
const SPRITE_BODY = 'cave0-slug-body-v3'
const SPRITE_STEM = 'cave0-slug-stem-v3-'
const SPRITE_EYE = 'cave0-slug-eye-v3-'
const PIECE = 'slug'
const GRAIN_SEED = 9620
const SLUG_H = 46
const BAKE_SCALE = 2
const TINT = 0.82
const BYTE_MAX = 255
const DOME = { x1: 975, x2: 1340, mid: 1090, top: 300, left: 357, right: 440, split: 1128 }
const STALK_ALPHA = 32
const PUPIL_DARK = 60
const EYE_GROW = 1.05
const EYE_PAD = 4
const EYE_UNDER = 0.7
const SEAM = 18
const SEAM_PAD = 4
const STEM_PAD = 6
const STEM_ROOT = 40
const ROOT_BAND = 60
const ROOT_PAD = 4
const ROOT_HIDE = 0.5
const BASE_BAND = 10
const LUMA = { r: 0.299, g: 0.587, b: 0.114 }
const BODY_TOP = 270
const SOLE_Y = 762
const SOLE_BAND = 120
const FLANK_BAND = 220
const FLANK = 0.35
const COLS = 24
const ROWS = 6
const ROW_BIAS = 1.6
const FOOT_SINK = 1
const LEAN_MOST = 0.5
const SOLE_AVG = 16
const SOLE_STEP = 8
const SOLE_EASE = 5
const WAVE_LEN = 0.34
const TAIL_SHARE = 0.3
const TAIL_STRETCH = 0.08
const TAIL_EASE = 1.2
const WAVE_EASE = 1.5
const ACCEL = 4
const TURN_R = 0.32
const TURN_THICK = 0.8
const FLIP_ARC = 0.35
const TURN_PEAK = 1.5
const TURN_R_LEAST = 0.08
const TURN_BULGE = 0.32
const TURN_BULGE_POW = 2
const BULGE_AT = 0.35
const BULGE_SOLE = 0.55
const TOP_ALPHA = 128
const STALK_SWAY = 0.14
const STALK_HZ = [0.13, 0.31]
const STALK_EXT = 0.06
const STALK_EXT_HZ = 0.09
const GAZE_TILT = 0.35
const RETRACT_EXT = 0.3
const RETRACT_RATE = 14
const RECOVER_RATE = 1.2
const FEAR_R = 60
const FEAR_SPEED = 40
const CALM_TIME = 1.5
const IDLE_CHANCE = 0.06
const IDLE_TIME = 2
const IDLE_TIME_RANGE = 3
const LOOK_AHEAD = 6
const MAX_SLOPE = 0.45
const INSPECT_TIME = 1.2
const INSPECT_TIME_RANGE = 1
const HERO_HALF = 14
const HERO_BAND = 8
const FALL_G = 900
const LAND_SQUASH = 0.22
const TRAIL_STEP = 3
const TRAIL_MOST = 160
//
// It is drawn only near the view: VIEW_PAD px round its body (and its
// trail's reach behind it).
//
const VIEW_PAD = 120
const TRAIL_W = 1.3
const TRAIL_ALPHA = 0.32
const TRAIL_BANDS = 8
const TRAIL_GAP = 12
const CLING_WRAP = 0.6
const CLING_FLAT = 0.08
const CLING_RING = 0.7
const CLING_SPAN = 5.8
const CLING_SQUASH = 0.3
const CLING_SWAY = 2
//
// Its body for the dark's shadows (shadesOf): SHADE_PARTS capsules — its
// body in SHADE_SPANS stretches of its columns from its tail to its head,
// each half as thick as the body is tall at its tallest there (the
// picture's tops) and that high over its sole, drawn in at its two ends
// (its tail's tip, its head's round); each of its two stalks' stem,
// STEM_SHADE of its eye's radius round, and its eye (STALK_SHADES).
//
const SHADE_SPANS = [[0, COLS / 3], [COLS / 3, COLS * 2 / 3], [COLS * 2 / 3, COLS]]
const STEM_SHADE = 0.55
const STALK_SHADES = 4
export const SHADE_PARTS = SHADE_SPANS.length + STALK_SHADES
const STATE = { IDLE: 'idle', CRAWL: 'crawl', INSPECT: 'inspect', TURN: 'turn', RETRACT: 'retract', FALL: 'fall', LAND: 'land', CLING: 'cling' }
const CFG = CAVE_CFG.slug
const HALF = 0.5
const QUAD_INDICES = 6
const TAU = Math.PI * 2
const EDGE_EPS = 1e-6
const looks = new WeakMap()

/**
 * Creates a slug lying on something.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {*} cfg.support - What it lies on (handed back to `surface`)
 * @param {(support: *, x: number) => number|null} cfg.surface - The soil's top of a support at a world X (null: nothing there)
 * @param {(x: number, y1: number, y2: number) => {support: *, y: number}|null} cfg.landing - What a falling slug at a world X comes down on between two world Y's
 * @param {number} cfg.x - World X of its middle
 * @param {number} [cfg.x1] - Left end of where it creeps (world X; none: anywhere)
 * @param {number} [cfg.x2] - Right end of where it creeps
 * @param {number} [cfg.push=0] - The only way the hero shoves it (1: right, -1: left; 0: either way)
 * @param {number} [cfg.dir=1] - Way it faces (1: right)
 * @param {number} [cfg.seed=0] - Its own draw (its stalks' sway)
 * @param {boolean} [cfg.still=false] - It never creeps: it rests where it lies, moved only when shoved
 * @returns {Object} Slug inst
 */
export function create(cfg) {
  const { k } = cfg
  const look = looks.get(k) ?? bake(k)
  looks.set(k, look)
  const dir = cfg.dir ?? 1
  const seed = cfg.seed ?? 0
  const len = look.w * look.scale
  const verts = (COLS + 1) * (ROWS + 1)
  return {
    k,
    look,
    support: cfg.support,
    surface: cfg.surface,
    landing: cfg.landing,
    x1: cfg.x1 ?? -Infinity,
    push: cfg.push ?? 0,
    x2: cfg.x2 ?? Infinity,
    dir,
    head: cfg.x + dir * len * HALF,
    len,
    y: cfg.surface(cfg.support, cfg.x) ?? 0,
    vy: 0,
    speed: 0,
    still: Boolean(cfg.still),
    state: cfg.still ? STATE.IDLE : STATE.CRAWL,
    wait: cfg.still ? Infinity : 0,
    phase: 0,
    waveK: 0,
    tailK: 0,
    turnP: 0,
    turnR: 0,
    tailX0: 0,
    landT: 0,
    calmFor: 0,
    retracted: false,
    gaze: 0,
    t: seed * TAU,
    stalks: look.stalks.map((stalk, i) => ({ ext: 1, sway: 0, phases: [seed + i * 1.7, seed * 2.3 + i, seed * 0.7 + i * 2.9], bx: 0, by: 0, ex: 0, ey: 0, drawn: false })),
    pts: Array.from({ length: verts }, () => k.vec2(0, 0)),
    uv: look.uv,
    back: [],
    front: [],
    cols: Array.from({ length: COLS + 1 }, () => ({ x: 0, y: 0, nx: 0, ny: -1, tx: 1, ty: 0, cos: 1, shown: 1, d: 0 })),
    sole: null,
    laid: false,
    trail: [],
    walked: 0,
    batch: PolyBatch.create(),
    tint: k.rgb(Math.round(BYTE_MAX * TINT), Math.round(BYTE_MAX * TINT), Math.round(BYTE_MAX * TINT)),
    slime: getRGB(k, CAVE_CFG.colors.slime),
    pos: k.vec2(0, 0),
    under: { shown: 1, tx: 1, ty: 0 },
    clingTo: null,
    clingT: 0,
    clingDx: 0,
    clingDy: 0,
    bulb: { x: 0, y: 0, r: 0, way: -Math.PI * HALF },
    aimX: 0,
    aimY: 0,
    aimed: false
  }
}

/**
 * Runs it on: its ways, its fall, its waves, its stalks, its trail.
 * @param {Object} inst - Slug inst
 * @param {number} dt - Seconds since the last frame
 * @param {{x: number, feet: number, vx: number, grounded: boolean}|null} [hero] - The hero (null: none about)
 */
export function onUpdate(inst, dt, hero = null) {
  if (dt <= 0) return
  inst.t += dt
  if (inst.state === STATE.CLING) return clingOn(inst, dt)
  const threat = inst.state !== STATE.FALL && inst.state !== STATE.LAND && fears(inst, hero)
  threat && inst.state !== STATE.RETRACT && setState(inst, STATE.RETRACT)
  inst.calmFor = threat ? CALM_TIME : Math.max(0, inst.calmFor - dt)
  hero && inst.state !== STATE.FALL && inst.state !== STATE.TURN && pushedBy(inst, hero, dt)
  STEPS[inst.state](inst, dt)
  const ground = inst.state === STATE.FALL ? null : inst.surface(inst.support, middleOf(inst))
  ground !== null && (inst.y = ground)
  inst.state !== STATE.FALL && inst.state !== STATE.TURN && ground === null && startFall(inst)
  const share = inst.speed / CFG.crawlSpeed
  inst.waveK += (share - inst.waveK) * Math.min(1, WAVE_EASE * dt)
  inst.tailK += (share - inst.tailK) * Math.min(1, TAIL_EASE * dt)
  inst.phase = (inst.phase + (CFG.waveHzRest * inst.waveK + CFG.waveHz * inst.speed) * TAU * dt) % TAU
  moveStalks(inst, dt)
  ageTrail(inst)
  pose(inst, dt)
}

/**
 * The stretch of it falling now (its ends' world X's, its sole's Y and how
 * fast it falls; written to out); null while it is not falling.
 * @param {Object} inst - Slug inst
 * @param {{x1: number, x2: number, y: number, vy: number}} out - Written
 * @returns {{x1: number, x2: number, y: number, vy: number}|null}
 */
export function fallSpan(inst, out) {
  if (inst.state !== STATE.FALL) return null
  const mid = middleOf(inst)
  out.x1 = mid - inst.len * HALF
  out.x2 = mid + inst.len * HALF
  out.y = inst.y
  out.vy = inst.vy
  return out
}

/**
 * Falling, it drifts across toward a mark this frame (see aimFall in the
 * header): its middle over it by the time it is down to it.
 * @param {Object} inst - Slug inst
 * @param {number} x - The mark's world X
 * @param {number} y - The mark's world Y (where its sole meets it)
 */
export function aimFall(inst, x, y) {
  inst.aimX = x
  inst.aimY = y
  inst.aimed = true
}

/**
 * It has fallen onto a round thing (the guarding stalk-eye's eye): it
 * wraps itself round it and stays there for good (see CLING_WRAP).
 * @param {Object} inst - Slug inst
 * @param {(out: {x: number, y: number, r: number, way: number}) => Object} bulbOf - That thing's middle, radius and the way its stalk runs into it (rad) now (written to out)
 * @param {boolean} [atOnce=false] - Wrapped round it already (kept from before)
 */
export function cling(inst, bulbOf, atOnce = false) {
  inst.clingTo = bulbOf
  bulbOf(inst.bulb)
  inst.clingDx = atOnce ? 0 : middleOf(inst) - inst.bulb.x
  inst.clingDy = atOnce ? 0 : inst.y - (inst.bulb.y - ringOf(inst))
  inst.clingT = atOnce ? CLING_WRAP : 0
  inst.speed = 0
  inst.vy = 0
  setState(inst, STATE.CLING)
}

/**
 * Draws its slime trail, its eye stalks (behind it) and its body (as
 * onUpdate laid it) — nothing while none of it is near the view.
 * @param {Object} inst - Slug inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  const k = inst.k
  const frame = k.getSprite(SPRITE_BODY)?.data?.frames?.[0]
  if (!frame || !inst.laid || !nearView(inst, view)) return
  drawTrail(inst)
  inst.look.stalks.forEach((stalk, i) => drawStalk(inst, stalk, inst.stalks[i]))
  inst.back.length && k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: inst.back, tex: frame.tex, color: inst.tint })
  inst.front.length && k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: inst.front, tex: frame.tex, color: inst.tint })
}

/**
 * Whether it is wrapped round something (cling).
 * @param {Object} inst - Slug inst
 * @returns {boolean}
 */
export function isClinging(inst) {
  return inst.state === STATE.CLING
}

/**
 * Draws its eye stalks and its body once more, `bright` as bright as they
 * are and `opacity` of themselves (over the dark, as bright as what it
 * clings to is drawn there: its stalks left under the dark, its body shone
 * with them dark).
 * @param {Object} inst - Slug inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {number} bright - Its colours' share (0 … 1)
 * @param {number} opacity - How much of it shows (0 … 1)
 */
export function onDrawLit(inst, view, bright, opacity) {
  const k = inst.k
  const frame = k.getSprite(SPRITE_BODY)?.data?.frames?.[0]
  if (!frame || !inst.laid || opacity <= 0 || !nearView(inst, view)) return
  inst.litTint ??= k.rgb(BYTE_MAX, BYTE_MAX, BYTE_MAX)
  inst.litTint.r = Math.round(inst.tint.r * bright)
  inst.litTint.g = Math.round(inst.tint.g * bright)
  inst.litTint.b = Math.round(inst.tint.b * bright)
  inst.look.stalks.forEach((stalk, i) => drawStalk(inst, stalk, inst.stalks[i], inst.litTint, opacity))
  inst.back.length && k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: inst.back, tex: frame.tex, color: inst.litTint, opacity })
  inst.front.length && k.drawPolygon({ pts: inst.pts, uv: inst.uv, indices: inst.front, tex: frame.tex, color: inst.litTint, opacity })
}

/**
 * Its body for the dark's shadows (see SHADE_SPANS), as onUpdate laid it
 * and onDraw drew its stalks, written to `out` from its start: each part a
 * capsule, all with one foot (the ground's Y under its sole's lowest
 * point; none while it falls or clings: on their own then), one x (its
 * middle) and one height — one whole shadow; how many (none before it is
 * first laid, its stalks before they are first drawn).
 * @param {Object} inst - Slug inst
 * @param {Array<{ax: number, ay: number, bx: number, by: number, r: number, foot: number|null, x: number, tall: number}>} out - SHADE_PARTS of them, written
 * @returns {number} How many parts are written
 */
export function shadesOf(inst, out) {
  if (!inst.laid) return 0
  const { cols, look } = inst
  let n = 0
  for (const [from, to] of SHADE_SPANS) n = bodyShade(out[n], cols[from], cols[to], spanHigh(look, from, to) * HALF, from === 0, to === COLS) ? n + 1 : n
  for (let i = 0; i < inst.stalks.length; i++) n = stalkShades(inst, out, n, look.stalks[i], inst.stalks[i])
  const grounded = inst.state !== STATE.FALL && inst.state !== STATE.CLING
  let foot = -Infinity
  let top = Infinity
  for (const col of cols) foot = Math.max(foot, col.y)
  for (let i = 0; i < n; i++) top = Math.min(top, out[i].ay - out[i].r, out[i].by - out[i].r)
  for (let i = 0; i < n; i++) {
    out[i].foot = grounded ? foot : null
    out[i].x = (cols[0].x + cols[COLS].x) * HALF
    out[i].tall = foot - top
  }
  return n
}

//
// What it does each frame in each of its ways.
//
const STEPS = {
  [STATE.CRAWL]: crawl,
  [STATE.IDLE]: rest,
  [STATE.INSPECT]: inspect,
  [STATE.TURN]: turn,
  [STATE.RETRACT]: retract,
  [STATE.FALL]: fall,
  [STATE.LAND]: land
}
function crawl(inst, dt) {
  ease(inst, CFG.crawlSpeed, dt)
  inst.head += inst.dir * inst.speed * dt
  trailOn(inst, inst.speed * dt)
  inst.gaze += -inst.gaze * Math.min(1, CFG.stalkReact * dt)
  if (blocked(inst)) {
    setState(inst, STATE.INSPECT)
    inst.wait = INSPECT_TIME + Math.random() * INSPECT_TIME_RANGE
    return
  }
  Math.random() < IDLE_CHANCE * dt && rest(inst, 0, true)
}
//
// Resting where it is (`start`: it has just stopped to rest).
//
function rest(inst, dt, start = false) {
  if (start) {
    setState(inst, STATE.IDLE)
    inst.wait = inst.still ? Infinity : IDLE_TIME + Math.random() * IDLE_TIME_RANGE
    return
  }
  ease(inst, 0, dt)
  inst.head += inst.dir * inst.speed * dt
  inst.wait -= dt
  inst.wait <= 0 && setState(inst, STATE.CRAWL)
}
function inspect(inst, dt) {
  ease(inst, 0, dt)
  inst.head += inst.dir * inst.speed * dt
  inst.gaze += (1 - inst.gaze) * Math.min(1, CFG.stalkReact * dt)
  inst.wait -= dt
  inst.wait > 0 || inst.speed > 0 || startTurn(inst)
}
function startTurn(inst) {
  setState(inst, STATE.TURN)
  inst.turnP = 0
  inst.tailX0 = inst.head - inst.dir * inst.len
  inst.turnR = Math.max(inst.len * TURN_R_LEAST, Math.min(inst.len * TURN_R, roomAhead(inst) - LOOK_AHEAD - bulgeMost(inst)))
}
//
// How far on past its head what it lies on goes (as far as its turn's
// bend and its side's bulge may reach at the most); its bend's bulge
// stays LOOK_AHEAD px short of that.
//
function roomAhead(inst) {
  const most = inst.len * TURN_R + bulgeMost(inst) + LOOK_AHEAD
  for (let d = LOOK_AHEAD; d <= most; d += LOOK_AHEAD) {
    const x = inst.head + inst.dir * d
    if (x > inst.x2 || x < inst.x1 || inst.surface(inst.support, x) === null) return d - LOOK_AHEAD
  }
  return most
}
//
// How far its side bulges out at the most going round the bend (see
// TURN_BULGE).
//
function bulgeMost(inst) {
  return inst.look.h * TURN_BULGE
}
function turn(inst, dt) {
  inst.gaze += -inst.gaze * Math.min(1, CFG.stalkReact * dt)
  inst.turnP = Math.min(1, inst.turnP + dt * CFG.crawlSpeed / ((inst.len + Math.PI * inst.turnR) * TURN_PEAK))
  if (inst.turnP < 1) return
  inst.head = inst.tailX0
  inst.dir = -inst.dir
  setState(inst, STATE.CRAWL)
}
function retract(inst, dt) {
  ease(inst, 0, dt * RETRACT_RATE / ACCEL)
  inst.head += inst.dir * inst.speed * dt
  if (inst.calmFor > 0) return
  inst.still ? rest(inst, 0, true) : setState(inst, STATE.CRAWL)
}
function startFall(inst) {
  inst.vy = 0
  inst.speed = 0
  setState(inst, STATE.FALL)
}
function fall(inst, dt) {
  const from = inst.y
  inst.vy += FALL_G * dt
  inst.y += inst.vy * dt
  inst.aimed && driftTo(inst, dt)
  inst.aimed = false
  const hit = inst.landing(middleOf(inst), from, inst.y)
  if (!hit) return
  inst.support = hit.support
  inst.y = hit.y
  inst.x1 = -Infinity
  inst.x2 = Infinity
  inst.landT = 0
  setState(inst, STATE.LAND)
}
//
// Drifting across toward its mark (see aimFall): what is left between its
// middle and the mark spread over the time it still takes to fall to it.
//
function driftTo(inst, dt) {
  const drop = inst.aimY - inst.y
  const left = drop > 0 ? (Math.sqrt(inst.vy * inst.vy + 2 * FALL_G * drop) - inst.vy) / FALL_G : 0
  const off = inst.aimX - middleOf(inst)
  inst.head += left > dt ? off * dt / left : off
}
function land(inst, dt) {
  inst.landT += dt
  if (inst.landT < CFG.fallRecover) return
  inst.still ? rest(inst, 0, true) : setState(inst, STATE.CRAWL)
}
function setState(inst, state) {
  inst.state = state
  inst.retracted = state === STATE.RETRACT || state === STATE.FALL || state === STATE.LAND || state === STATE.CLING
}
//
// Clinging (see CLING_WRAP): wrapping itself round what it fell onto,
// then holding on as that sways, its stalks waving.
//
function clingOn(inst, dt) {
  inst.clingT = Math.min(CLING_WRAP, inst.clingT + dt)
  inst.retracted = inst.clingT < CLING_WRAP
  inst.clingTo(inst.bulb)
  inst.waveK += -inst.waveK * Math.min(1, WAVE_EASE * dt)
  inst.tailK += -inst.tailK * Math.min(1, TAIL_EASE * dt)
  inst.phase = (inst.phase + CFG.waveHzRest * TAU * dt) % TAU
  moveStalks(inst, dt)
  ageTrail(inst)
  pose(inst, dt)
}
//
// Its pace eased toward `want` (see ACCEL).
//
function ease(inst, want, dt) {
  const d = want - inst.speed
  inst.speed += Math.sign(d) * Math.min(Math.abs(d), ACCEL * dt)
}
//
// What stops it creeping on: the end of its span, an edge, a steep rise
// or drop.
//
function blocked(inst) {
  const ahead = inst.head + inst.dir * LOOK_AHEAD
  const bend = inst.head + inst.dir * (LOOK_AHEAD * 2 + inst.len * TURN_R + bulgeMost(inst))
  const tail = inst.head - inst.dir * inst.len
  if (Math.max(bend, tail) > inst.x2 || Math.min(bend, tail) < inst.x1) return true
  const y = inst.surface(inst.support, ahead)
  const here = inst.surface(inst.support, inst.head)
  return y === null || here === null || inst.surface(inst.support, bend) === null || Math.abs(here - y) / LOOK_AHEAD > MAX_SLOPE
}
//
// Whether something comes at it (see FEAR_R).
//
function fears(inst, hero) {
  return Boolean(hero) && Math.abs(hero.vx) > FEAR_SPEED && Math.hypot(hero.x - inst.head, hero.feet - soleAtMiddle(inst)) < FEAR_R
}
//
// Shoved on before the hero walking into it, no farther than he steps
// this frame (see HERO_HALF; not by him in the air; only its one way, if
// it has one).
//
function pushedBy(inst, hero, dt) {
  const mid = middleOf(inst)
  const sole = inst.surface(inst.support, mid)
  if (!hero.grounded || sole === null || hero.feet < sole - inst.look.h - HERO_BAND || hero.feet > sole + HERO_BAND) return
  const left = Math.min(inst.head, inst.head - inst.dir * inst.len)
  const right = left + inst.len
  const step = Math.abs(hero.vx) * dt
  if (inst.push >= 0 && hero.x < mid && hero.vx > 0 && hero.x + HERO_HALF > left) inst.head += Math.min(step, hero.x + HERO_HALF - left)
  else if (inst.push <= 0 && hero.x >= mid && hero.vx < 0 && hero.x - HERO_HALF < right) inst.head -= Math.min(step, right - (hero.x - HERO_HALF))
}
function middleOf(inst) {
  return inst.state === STATE.TURN ? inst.tailX0 + inst.dir * inst.len * HALF : inst.head - inst.dir * inst.len * HALF
}
function soleAtMiddle(inst) {
  return inst.state === STATE.FALL ? inst.y : inst.surface(inst.support, middleOf(inst)) ?? inst.y
}
//
// Its stalks swaying, reaching, looking, pulled in or let out.
//
function moveStalks(inst, dt) {
  const far = inst.state === STATE.CLING ? CLING_SWAY : 1
  inst.stalks.forEach(stalk => {
    const [a, b, c] = stalk.phases
    stalk.sway = (Math.sin(inst.t * STALK_HZ[0] * TAU + a) + Math.sin(inst.t * STALK_HZ[1] * TAU + b) * HALF) * STALK_SWAY * far
    const want = inst.retracted ? RETRACT_EXT : 1 + Math.sin(inst.t * STALK_EXT_HZ * TAU + c) * STALK_EXT
    const rate = want < stalk.ext ? (inst.retracted ? RETRACT_RATE : CFG.stalkReact) : (inst.calmFor > 0 ? 0 : RECOVER_RATE)
    stalk.ext += (want - stalk.ext) * Math.min(1, rate * dt)
  })
}
//
// A point of its trail under its tail end every TRAIL_STEP px it creeps.
//
function trailOn(inst, step) {
  inst.walked += step
  if (inst.walked < TRAIL_STEP) return
  inst.walked = 0
  const x = inst.head - inst.dir * inst.len
  const y = inst.surface(inst.support, x)
  y !== null && inst.trail.push({ x, y, t: inst.t })
  inst.trail.length > TRAIL_MOST && inst.trail.shift()
}
function ageTrail(inst) {
  while (inst.trail.length && inst.t - inst.trail[0].t > CFG.trailLife) inst.trail.shift()
}
//
// Its body's mesh laid for this frame: each column on the soil (or level
// in the air, falling), its sole's waves, its turn.
//
function pose(inst, dt) {
  const { look, cols } = inst
  const falling = inst.state === STATE.FALL
  const squash = inst.state === STATE.LAND ? LAND_SQUASH * (1 - inst.landT / CFG.fallRecover) ** 2 : 0
  cols.forEach((col, c) => {
    const px = c / COLS * look.w
    col.d = (look.w - px) * look.scale * (1 + squash * HALF) * (1 + stretchAt(inst, px))
    col.cos = 1
    col.shown = 1
  })
  if (inst.state === STATE.CLING) return wrapRound(inst)
  inst.state === STATE.TURN ? layTurn(inst) : cols.forEach(col => (col.x = inst.head - inst.dir * col.d))
  let left = Infinity
  let right = -Infinity
  cols.forEach(col => {
    left = Math.min(left, col.x)
    right = Math.max(right, col.x)
  })
  const sole = settleSole(inst, soleOf(inst, left, right, falling), falling, dt)
  cols.forEach(col => {
    const t = (col.x - sole.mid) / sole.half
    const lean = Math.max(-LEAN_MOST, Math.min(LEAN_MOST, Math.atan((sole.tilt + 2 * t * sole.bow) / sole.half)))
    col.y = sole.m + t * sole.tilt + t * t * sole.bow + FOOT_SINK
    col.tx = Math.cos(lean)
    col.ty = Math.sin(lean)
    col.nx = Math.sin(lean)
    col.ny = -Math.cos(lean)
  })
  layVertices(inst, squash)
  layIndices(inst)
  inst.laid = true
}
//
// Its body wrapped round what it clings to (see CLING_WRAP): its sole on
// an arc bent from all but straight round the ring, its middle turned
// from on top of the thing to its far side from the stalk and drawn from
// where it caught hold onto the ring, each column square to the arc;
// flattened as it hugs.
//
function wrapRound(inst) {
  const { cols, bulb } = inst
  const u = smooth(inst.clingT / CLING_WRAP)
  const ring = ringOf(inst)
  const r = ring / (CLING_FLAT + (1 - CLING_FLAT) * u)
  const top = -Math.PI * HALF
  const turn = bulb.way - top
  const at = top + Math.atan2(Math.sin(turn), Math.cos(turn)) * u
  const ox = Math.cos(at)
  const oy = Math.sin(at)
  const cx = bulb.x + ox * (ring - r) + inst.clingDx * (1 - u)
  const cy = bulb.y + oy * (ring - r) + inst.clingDy * (1 - u)
  const half = cols[0].d * HALF
  cols.forEach(col => {
    const a = at + inst.dir * (half - col.d) / r
    col.nx = Math.cos(a)
    col.ny = Math.sin(a)
    col.tx = -col.ny
    col.ty = col.nx
    col.x = cx + col.nx * r
    col.y = cy + col.ny * r
  })
  layVertices(inst, CLING_SQUASH * u)
  layIndices(inst)
  inst.laid = true
}
//
// The ring its sole wraps round (see CLING_RING, CLING_SPAN).
//
function ringOf(inst) {
  return Math.max(inst.bulb.r * CLING_RING, inst.len / CLING_SPAN)
}
//
// Its columns turning round (see TURN_R): its tail `turnP` of the way
// along the U (eased in and out), each column on along it from there;
// seen from the side, each step along it shown as long as it runs across
// the eye's way (see turnShown), and which way it runs there (cos).
//
function layTurn(inst) {
  const cols = inst.cols
  const long = cols[0].d
  const r = inst.turnR
  const tail = smooth(inst.turnP) * (long + Math.PI * r)
  for (let c = 0; c < cols.length; c++) {
    const s = tail + long - cols[c].d
    cols[c].cos = turnCos(s, long, r)
    cols[c].shown = turnShown(s, long, r)
  }
  cols[0].x = turnX(inst, tail, long, r)
  for (let c = 1; c < cols.length; c++) cols[c].x = cols[c - 1].x + inst.dir * (cols[c - 1].d - cols[c].d) * (cols[c].shown + cols[c - 1].shown) * HALF
}
//
// How long a part of it `s` px along the U looks seen from the side, by
// the way it runs there (signed): as it runs, but going round the bend
// no shorter than TURN_THICK — turned over from the one way to the other
// within FLIP_ARC rad either side of the bend's middle, not at once.
//
function turnShown(s, long, r) {
  if (s <= long) return 1
  if (s >= long + Math.PI * r) return -1
  const a = (s - long) / r
  const cos = Math.cos(a)
  if (Math.abs(cos) >= TURN_THICK) return cos
  return TURN_THICK * Math.max(-1, Math.min(1, (Math.PI * HALF - a) / FLIP_ARC))
}
//
// The way along the U at `s` px along it (its first leg `long` px, its
// bend `r` px round): how much of it runs on the slug's first way (cos),
// and where it lies seen from the side (world X).
//
function turnCos(s, long, r) {
  if (s <= long) return 1
  return s >= long + Math.PI * r ? -1 : Math.cos((s - long) / r)
}
function turnX(inst, s, long, r) {
  if (s <= long) return inst.tailX0 + inst.dir * s
  if (s >= long + Math.PI * r) return inst.tailX0 + inst.dir * (long - (s - long - Math.PI * r))
  return inst.tailX0 + inst.dir * (long + r * Math.sin((s - long) / r))
}
//
// Its sole eased toward where the ground has it (see SOLE_EASE; set
// there at once falling, landing, or laid the first time).
//
function settleSole(inst, want, falling, dt) {
  const was = inst.sole
  if (!was || falling || inst.state === STATE.LAND) {
    inst.sole = want
    return want
  }
  const u = 1 - Math.exp(-SOLE_EASE * dt)
  was.mid = want.mid
  was.half = want.half
  was.m += (want.m - was.m) * u
  was.tilt += (want.tilt - was.tilt) * u
  was.bow += (want.bow - was.bow) * u
  return was
}
//
// The curve its sole lies on between two world X's: through the soil's top
// (averaged) under both and their middle — level at its height falling.
//
function soleOf(inst, left, right, falling) {
  const half = Math.max(1, (right - left) * HALF)
  const a = falling ? inst.y : groundAt(inst, left)
  const m = falling ? inst.y : groundAt(inst, left + half)
  const b = falling ? inst.y : groundAt(inst, right)
  return { mid: left + half, half, m, tilt: (b - a) * HALF, bow: (a + b) * HALF - m }
}
//
// The soil's top at a world X averaged over SOLE_AVG px either way, every
// SOLE_STEP px (where there is any; under none, the soil under its
// middle).
//
function groundAt(inst, x) {
  let sum = 0
  let n = 0
  for (let dx = -SOLE_AVG; dx <= SOLE_AVG; dx += SOLE_STEP) {
    const y = inst.surface(inst.support, x + dx)
    y !== null && (sum += y, n++)
  }
  return n ? sum / n : soleAtMiddle(inst)
}
//
// Every vertex of the mesh off its column's sole point: up square to the
// soil by its height over the picture's sole (squashed landing), on along
// the soil by its sole's wave (and its flank's swell), and — going round
// the bend — out the bend's way by its side's bulge (see TURN_BULGE).
//
function layVertices(inst, squash) {
  const { look, cols, pts } = inst
  const amp = CFG.waveAmp * inst.waveK
  for (let c = 0; c <= COLS; c++) {
    const col = cols[c]
    const px = c / COLS * look.w
    const wave = Math.sin(TAU * px / (look.w * WAVE_LEN) - inst.phase)
    const way = inst.dir * Math.sign(col.cos || 1) * Math.abs(col.cos)
    const tall = SOLE_Y - look.tops[c]
    const bulge = TURN_BULGE * tall * look.scale * (1 - Math.abs(col.cos)) ** TURN_BULGE_POW
    for (let r = 0; r <= ROWS; r++) {
      const py = look.rows[r]
      const sole = smooth((py - (SOLE_Y - SOLE_BAND)) / SOLE_BAND)
      const flank = smooth((py - (SOLE_Y - FLANK_BAND)) / (FLANK_BAND - SOLE_BAND)) * (1 - sole)
      const up = (SOLE_Y - py) * look.scale * (1 - squash) + flank * FLANK * amp * Math.max(0, wave) ** 2
      const t = tall > 0 ? Math.max(0, Math.min(1, (SOLE_Y - py) / tall)) : 1
      const on = sole * amp * wave * way + bulge * sideRound(t)
      pts[c * (ROWS + 1) + r].set(col.x + col.tx * on * inst.dir + col.nx * up, col.y + col.ty * on * inst.dir + col.ny * up)
    }
  }
}
//
// How far its side bulges out at a share of its height (see BULGE_AT): a
// quarter ellipse up to none at its top, a flatter one down to BULGE_SOLE
// at its sole.
//
function sideRound(t) {
  if (t >= BULGE_AT) return Math.sqrt(Math.max(0, 1 - ((t - BULGE_AT) / (1 - BULGE_AT)) ** 2))
  return Math.sqrt(1 - ((BULGE_AT - t) / BULGE_AT) ** 2 * (1 - BULGE_SOLE * BULGE_SOLE))
}
//
// The mesh's triangles, the part of it turned round (nearer the eye) last
// — written in place, the lists cut to what they hold (emptied and pushed
// anew they were made over every frame).
//
function layIndices(inst) {
  const { back, front, cols } = inst
  let nb = 0
  let nf = 0
  for (let c = 0; c < COLS; c++) {
    const turned = (cols[c].cos + cols[c + 1].cos) * HALF < 0
    const out = turned ? front : back
    for (let r = 0; r < ROWS; r++) {
      const a = c * (ROWS + 1) + r
      const b = a + ROWS + 1
      const n = turned ? nf : nb
      out[n] = a
      out[n + 1] = b
      out[n + 2] = b + 1
      out[n + 3] = a
      out[n + 4] = b + 1
      out[n + 5] = a + 1
      turned ? (nf += QUAD_INDICES) : (nb += QUAD_INDICES)
    }
  }
  back.length !== nb && (back.length = nb)
  front.length !== nf && (front.length = nf)
}
//
// How much longer a part of its tail is, stretched as it creeps.
//
function stretchAt(inst, px) {
  const tail = inst.look.w * TAIL_SHARE
  return px >= tail ? 0 : TAIL_STRETCH * inst.tailK * smooth(1 - px / tail)
}
function smooth(u) {
  const t = Math.max(0, Math.min(1, u))
  return t * t * (3 - 2 * t)
}
//
// An eye stalk off its base on the head (where the mesh has it now): its
// stem stretched along its way (`ext`; as much of its way as runs across
// the eye's shown shorter, its head turned toward the eye), its root on
// down into the head, its eye at the stem's end — turned and leaning as
// the body under its base is (eased between the two columns about it,
// not as the head's tip is: going round a bend the tip turns first, and
// the stalks stood off the head) — tinted `color`, `opacity` of it shown
// (drawn again over the dark: onDrawLit).
//
function drawStalk(inst, stalk, live, color = inst.tint, opacity = 1) {
  const k = inst.k
  const base = meshAt(inst, stalk.base.x, stalk.base.y)
  const under = colAt(inst, stalk.base.x)
  const facing = inst.dir * Math.sign(under.shown || 1)
  const lean = Math.atan2(under.ty, under.tx) * inst.dir
  const angle = stalk.angle + live.sway - inst.gaze * GAZE_TILT
  const ux = Math.cos(angle) * inst.dir * under.shown
  const uy = Math.sin(angle)
  const shown = Math.hypot(ux, uy)
  const wx = (ux * Math.cos(lean) - uy * Math.sin(lean)) / shown
  const wy = (ux * Math.sin(lean) + uy * Math.cos(lean)) / shown
  const len = stalk.len * live.ext * shown
  const turn = Math.atan2(wx, -wy) * 180 / Math.PI
  const root = smooth((Math.abs(under.shown) - ROOT_HIDE) / (TURN_THICK - ROOT_HIDE))
  inst.pos.x = base.x
  inst.pos.y = base.y
  root > 0 && k.drawSprite({ sprite: stalk.stem, quad: stalk.lower, pos: inst.pos, anchor: 'top', width: stalk.stemW * root, height: stalk.root * root, angle: turn, flipX: facing < 0, color, opacity })
  k.drawSprite({ sprite: stalk.stem, quad: stalk.upper, pos: inst.pos, anchor: 'bot', width: stalk.stemW, height: stalk.tall * live.ext * shown, angle: turn, flipX: facing < 0, color, opacity })
  inst.pos.x = base.x + wx * len
  inst.pos.y = base.y + wy * len
  k.drawSprite({ sprite: stalk.eye, pos: inst.pos, anchor: 'center', width: stalk.eyeW, height: stalk.eyeW, flipX: facing < 0, color, opacity })
  live.bx = base.x
  live.by = base.y
  live.ex = inst.pos.x
  live.ey = inst.pos.y
  live.drawn = true
}
//
// A stretch of its body for its shadow: a capsule from one column to
// another, `r` round, its middle r over its sole — drawn in by r at its
// tail's end and its head's (`tail`, `head`); false for none (its two
// ends one: seen end on).
//
function bodyShade(part, a, b, r, tail, head) {
  const ax = a.x + a.nx * r
  const ay = a.y + a.ny * r
  const bx = b.x + b.nx * r
  const by = b.y + b.ny * r
  const long = Math.hypot(bx - ax, by - ay)
  if (long < EDGE_EPS) return false
  const inA = tail ? Math.min(r, long * HALF) / long : 0
  const inB = head ? Math.min(r, long * HALF) / long : 0
  part.ax = ax + (bx - ax) * inA
  part.ay = ay + (by - ay) * inA
  part.bx = bx - (bx - ax) * inB
  part.by = by - (by - ay) * inB
  part.r = r
  return true
}
//
// How tall its body is at its tallest over a stretch of its columns
// (world px).
//
function spanHigh(look, from, to) {
  let top = SOLE_Y
  for (let c = from; c <= to; c++) top = Math.min(top, look.tops[c])
  return (SOLE_Y - top) * look.scale
}
//
// A stalk's stem and eye for its shadow, where it was drawn last (none
// before that), written to out at n; how many are written then.
//
function stalkShades(inst, out, n, stalk, live) {
  if (!live.drawn) return n
  const eyeR = stalk.eyeW * HALF - EYE_PAD * inst.look.scale
  const stem = out[n]
  stem.ax = live.bx
  stem.ay = live.by
  stem.bx = live.ex
  stem.by = live.ey
  stem.r = eyeR * STEM_SHADE
  const eye = out[n + 1]
  eye.ax = live.ex
  eye.ay = live.ey
  eye.bx = live.ex
  eye.by = live.ey
  eye.r = eyeR
  return n + 2
}
//
// The body's way and how it is shown under a point of its picture (px
// across): eased between the two columns about it (written to inst.under).
//
function colAt(inst, px) {
  const at = Math.max(0, Math.min(COLS - EDGE_EPS, px / inst.look.w * COLS))
  const c = Math.floor(at)
  const f = at - c
  const a = inst.cols[c]
  const b = inst.cols[c + 1]
  const out = inst.under
  out.shown = a.shown + (b.shown - a.shown) * f
  out.tx = a.tx + (b.tx - a.tx) * f
  out.ty = a.ty + (b.ty - a.ty) * f
  return out
}
//
// Where a point of its picture (px) lies on the mesh now — on the very
// triangle of its cell it is drawn on (layIndices: corner to far corner),
// as the picture is laid on it there, not eased across the whole cell (a
// bent cell is no parallelogram: eased so, a stalk's base sat a px over
// the head's top drawn under it, the head's cut edge showing as a line).
//
function meshAt(inst, px, py) {
  const { look, pts } = inst
  const u = Math.max(0, Math.min(COLS - EDGE_EPS, px / look.w * COLS))
  const c = Math.floor(u)
  let r = 0
  while (r < ROWS - 1 && look.rows[r + 1] < py) r++
  const v = Math.max(0, Math.min(1, (py - look.rows[r]) / (look.rows[r + 1] - look.rows[r])))
  const a = pts[c * (ROWS + 1) + r]
  const b = pts[(c + 1) * (ROWS + 1) + r]
  const d = pts[c * (ROWS + 1) + r + 1]
  const e = pts[(c + 1) * (ROWS + 1) + r + 1]
  const f = u - c
  if (f >= v) return { x: a.x + (b.x - a.x) * f + (e.x - b.x) * v, y: a.y + (b.y - a.y) * f + (e.y - b.y) * v }
  return { x: a.x + (d.x - a.x) * v + (e.x - d.x) * f, y: a.y + (d.y - a.y) * v + (e.y - d.y) * f }
}
//
// Its slime trail: each piece in the band of its age, one draw a band.
//
//
// Whether any of it is near the view: its body's points VIEW_PAD px round
// (its stalks), on along its trail as far as a trail reaches.
//
function nearView(inst, view) {
  let x1 = Infinity
  let x2 = -Infinity
  let y1 = Infinity
  let y2 = -Infinity
  for (let i = 0; i < inst.pts.length; i++) {
    const p = inst.pts[i]
    x1 = Math.min(x1, p.x)
    x2 = Math.max(x2, p.x)
    y1 = Math.min(y1, p.y)
    y2 = Math.max(y2, p.y)
  }
  const reach = VIEW_PAD + TRAIL_STEP * TRAIL_MOST
  return x2 + reach > view.left && x1 - reach < view.right && y2 + VIEW_PAD > view.top && y1 - VIEW_PAD < view.bottom
}
function drawTrail(inst) {
  const { trail, batch, k } = inst
  for (let band = TRAIL_BANDS - 1; band >= 0; band--) {
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1]
      const b = trail[i]
      const age = (inst.t - b.t) / CFG.trailLife
      Math.min(TRAIL_BANDS - 1, Math.floor(age * TRAIL_BANDS)) === band && Math.abs(b.x - a.x) < TRAIL_GAP && PolyBatch.addLine(batch, a.x, a.y, b.x, b.y, TRAIL_W, inst.slime)
    }
    PolyBatch.flush(batch, k, TRAIL_ALPHA * (1 - band / TRAIL_BANDS))
  }
}
//
// Its pictures, cut and baked on this k (see DOME): the body's (its mesh's
// rows and texture spots kept), each stalk's stem and eye.
//
function bake(k) {
  const src = Atlas.piece(PIECE)
  const w = src.width
  const h = src.height
  const image = src.getContext('2d').getImageData(0, 0, w, h)
  const parts = stalkParts(image)
  const f = SLUG_H * BAKE_SCALE / h
  const body = document.createElement('canvas')
  body.width = Math.round(w * f)
  body.height = Math.round((h - BODY_TOP) * f)
  const cut = document.createElement('canvas')
  cut.width = w
  cut.height = h
  const bodyImage = new ImageData(new Uint8ClampedArray(image.data), w, h)
  parts.forEach(part => part.pixels.forEach(i => (bodyImage.data[i * 4 + 3] = 0)))
  cut.getContext('2d').putImageData(bodyImage, 0, 0)
  body.getContext('2d').drawImage(cut, 0, BODY_TOP, w, h - BODY_TOP, 0, 0, body.width, body.height)
  applyForestFilmGrainToCanvas(body, GRAIN_SEED)
  k.loadSprite(SPRITE_BODY, body, { singular: true, filter: 'linear' })
  const scale = SLUG_H / h
  const rows = Array.from({ length: ROWS + 1 }, (_, r) => BODY_TOP + (h - BODY_TOP) * (r / ROWS) ** (1 / ROW_BIAS))
  const uv = []
  for (let c = 0; c <= COLS; c++) rows.forEach(y => uv.push(k.vec2(c / COLS, (y - BODY_TOP) / (h - BODY_TOP))))
  const stalks = parts.map((part, i) => bakeStalk(k, src, image, part, i, f, scale))
  return { w, h: (SOLE_Y - BODY_TOP) * scale, scale, rows, uv, stalks, tops: bodyTops(bodyImage) }
}
//
// The top of the picture's body (its stalks cut away) over each column of
// the mesh: its highest pixel at least TOP_ALPHA opaque within the
// column's width (the sole where there is none).
//
function bodyTops(image) {
  const { width: w, data } = image
  const half = w / COLS * HALF
  return Array.from({ length: COLS + 1 }, (_, c) => {
    const x1 = Math.max(0, Math.round(c / COLS * w - half))
    const x2 = Math.min(w - 1, Math.round(c / COLS * w + half))
    for (let y = BODY_TOP; y < SOLE_Y; y++) {
      for (let x = x1; x <= x2; x++) if (data[(y * w + x) * 4 + 3] >= TOP_ALPHA) return y
    }
    return SOLE_Y
  })
}
//
// The two eye stalks: the biggest piece of the picture over DOME (alpha
// STALK_ALPHA at least) either side of DOME.split, the back one first;
// each its pixels (index into the picture).
//
function stalkParts(image) {
  return [[DOME.x1, DOME.split - 1], [DOME.split, Math.min(DOME.x2, image.width - 1)]].map(([x1, x2]) => {
    const seen = new Uint8Array(image.width * image.height)
    let best = null
    for (let x = x1; x <= x2; x++) {
      for (let y = 0; y < domeY(x); y++) {
        const i = y * image.width + x
        if (seen[i] || image.data[i * 4 + 3] < STALK_ALPHA) continue
        const part = flood(image, seen, i, x1, x2)
        best = !best || part.pixels.length > best.pixels.length ? part : best
      }
    }
    return best
  })
}
//
// A stalk's piece: the pixels joined to `start` between x1 and x2 over the
// dome — every step of it over the dome, sideways too (else it ran on
// along a row under the dome from where the dome is low, and took a band
// of the head's top with it: the head drawn cut flat, the band turning
// with the stalk).
//
function flood(image, seen, start, x1, x2) {
  const { width: w, data } = image
  const pixels = []
  const stack = [start]
  seen[start] = 1
  while (stack.length) {
    const i = stack.pop()
    pixels.push(i)
    const x = i % w
    const y = (i - x) / w
    const near = [x > x1 && y < domeY(x - 1) ? i - 1 : -1, x < x2 && y < domeY(x + 1) ? i + 1 : -1, y > 0 ? i - w : -1, y + 1 < domeY(x) ? i + w : -1]
    near.forEach(j => j >= 0 && !seen[j] && data[j * 4 + 3] >= STALK_ALPHA && (seen[j] = 1, stack.push(j)))
  }
  return { pixels }
}
//
// The arch over the head the stalks are cut off at (picture px).
//
function domeY(x) {
  if (x < DOME.x1 || x > DOME.x2) return 0
  const side = x < DOME.mid ? (DOME.mid - x) / (DOME.mid - DOME.x1) : (x - DOME.mid) / (DOME.x2 - DOME.mid)
  const end = x < DOME.mid ? DOME.left : DOME.right
  return DOME.top + (end - DOME.top) * side * side
}
//
// One stalk baked: its eye (round its pupil's middle) and its stem (the
// rest of it, turned upright about its base, the head's flesh under that
// base on down STEM_ROOT px as wide as it is: see STEM_ROOT).
//
function bakeStalk(k, src, image, part, i, f, scale) {
  const { width: w, data } = image
  let px = 0
  let py = 0
  let dark = 0
  let top = Infinity
  let bx = 0
  let bases = 0
  let footX1 = Infinity
  let footX2 = -Infinity
  part.pixels.forEach(p => {
    const x = p % w
    const y = (p - x) / w
    top = Math.min(top, y)
    const luma = data[p * 4] * LUMA.r + data[p * 4 + 1] * LUMA.g + data[p * 4 + 2] * LUMA.b
    luma < PUPIL_DARK && data[p * 4 + 3] > BYTE_MAX * HALF && (px += x, py += y, dark++)
    if (y <= domeY(x) - BASE_BAND) return
    bx += x
    bases++
    footX1 = Math.min(footX1, x)
    footX2 = Math.max(footX2, x)
  })
  const eye = { x: px / Math.max(1, dark), y: py / Math.max(1, dark) }
  const r = (eye.y - top) * EYE_GROW
  const base = { x: bx / Math.max(1, bases), y: domeY(bx / Math.max(1, bases)) }
  const angle = Math.atan2(eye.y - base.y, eye.x - base.x)
  const len = Math.hypot(eye.x - base.x, eye.y - base.y)
  const eyeCanvas = pieceCanvas(image, part.pixels, p => dist(p, w, eye) <= r)
  const stemCanvas = pieceCanvas(image, part.pixels, p => dist(p, w, eye) > r * EYE_UNDER)
  const half = part.pixels.reduce((most, p) => Math.max(most, Math.abs(cross(p, w, base, angle))), 0) + STEM_PAD
  const foot = part.pixels.filter(p => dist(p, w, eye) > r && along(p, w, base, angle) < ROOT_BAND)
  const rootHalf = foot.reduce((most, p) => Math.max(most, Math.abs(cross(p, w, base, angle))), 0) + ROOT_PAD
  const stem = document.createElement('canvas')
  stem.width = Math.ceil(half * 2 * f)
  stem.height = Math.ceil((len + STEM_PAD + STEM_ROOT) * f)
  const ctx = stem.getContext('2d')
  ctx.translate(stem.width * HALF, stem.height - STEM_ROOT * f)
  ctx.scale(f, f)
  ctx.save()
  ctx.beginPath()
  ctx.rect(-rootHalf, 0, rootHalf * 2, STEM_ROOT)
  ctx.clip()
  ctx.rotate(-Math.PI * HALF - angle)
  ctx.translate(-base.x, -base.y)
  ctx.drawImage(src, 0, 0)
  ctx.restore()
  ctx.rotate(-Math.PI * HALF - angle)
  ctx.translate(-base.x, -base.y)
  drawSeam(ctx, src, footX1 - SEAM_PAD, footX2 + SEAM_PAD)
  ctx.drawImage(stemCanvas, 0, 0)
  const eyeSize = Math.ceil((r + EYE_PAD) * 2 * f)
  const eyeOut = document.createElement('canvas')
  eyeOut.width = eyeSize
  eyeOut.height = eyeSize
  eyeOut.getContext('2d').drawImage(eyeCanvas, eye.x - r - EYE_PAD, eye.y - r - EYE_PAD, (r + EYE_PAD) * 2, (r + EYE_PAD) * 2, 0, 0, eyeSize, eyeSize)
  applyForestFilmGrainToCanvas(stem, GRAIN_SEED + 1 + i * 2)
  applyForestFilmGrainToCanvas(eyeOut, GRAIN_SEED + 2 + i * 2)
  k.loadSprite(SPRITE_STEM + i, stem, { singular: true, filter: 'linear' })
  k.loadSprite(SPRITE_EYE + i, eyeOut, { singular: true, filter: 'linear' })
  const upper = (len + STEM_PAD) / (len + STEM_PAD + STEM_ROOT)
  return {
    stem: SPRITE_STEM + i,
    eye: SPRITE_EYE + i,
    base,
    angle,
    len: len * scale,
    tall: (len + STEM_PAD) * scale,
    root: STEM_ROOT * scale,
    upper: k.quad(0, 0, 1, upper),
    lower: k.quad(0, upper, 1, 1 - upper),
    stemW: stem.width / f * scale,
    eyeW: eyeSize / f * scale
  }
}
//
// The picture round a stalk's foot (see SEAM): from SEAM px over the dome
// to SEAM px under it, from x1 to x2, into the stem's canvas (its
// transform laid to the picture's own px).
//
function drawSeam(ctx, src, x1, x2) {
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x1, domeY(x1) - SEAM)
  for (let x = x1; x <= x2; x++) ctx.lineTo(x, domeY(x) - SEAM)
  for (let x = x2; x >= x1; x--) ctx.lineTo(x, domeY(x) + SEAM)
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(src, 0, 0)
  ctx.restore()
}
//
// A canvas of the whole picture's size holding only those of a piece's
// pixels that `keep` takes.
//
function pieceCanvas(image, pixels, keep) {
  const { width: w, height: h, data } = image
  const out = new ImageData(w, h)
  pixels.forEach(p => keep(p) && out.data.set(data.subarray(p * 4, p * 4 + 4), p * 4))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').putImageData(out, 0, 0)
  return canvas
}
function dist(p, w, at) {
  const x = p % w
  return Math.hypot(x - at.x, (p - x) / w - at.y)
}
//
// How far a pixel lies off a line through `at` heading `angle` (px).
//
function cross(p, w, at, angle) {
  const x = p % w
  return (x - at.x) * Math.sin(angle) - ((p - x) / w - at.y) * Math.cos(angle)
}
//
// How far on along a line through `at` heading `angle` a pixel lies (px).
//
function along(p, w, at, angle) {
  const x = p % w
  return (x - at.x) * Math.cos(angle) + ((p - x) / w - at.y) * Math.sin(angle)
}
