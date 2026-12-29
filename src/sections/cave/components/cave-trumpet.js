import { CFG } from '../../../cfg.js'
import * as BakeCache from '../../../utils/bake-cache.js'
import { getRGB } from '../../../utils/helper.js'
import * as Ring from '../../../utils/ring-draw.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Atlas from '../utils/cave-atlas.js'
import * as Layout from '../utils/cave-layout.js'
import * as CaveLake from '../utils/cave-lake.js'
//
// The trumpeter (plant_right.png): a creature living like a plant on the
// lake's bed near the right bank — a body in a ring of leaves, two eyes,
// and a stalk up from it with a funnel on top, its nose.
//
// Hidden it is a plant: its stalk drawn all the way in (as long as it is
// painted), its narrowed funnel deep under the water just over its body,
// its eyes shut (lids drawn over them), its stalk swaying it slowly to and
// fro. Only fish leaping at the swarm's fireflies near it (a school in a
// frenzy; a fish snapping at a lone firefly it lets be) bring it up: its
// eyes open (pupils drawn, on the nearest fish), its stalk grows up (more
// of its ringed middle shows) till the funnel's rim stands just out of the
// water, and whenever a fish leaps near it at the swarm's fireflies it
// picks that one fish and follows its flight with its funnel
// till it has it: the funnel rising out of the water, opening wider and
// going to and fro under where the fish will come down, the stalk leaning
// under it. The fish drops into the funnel like a ball into a basket: once
// its head is in it is the trumpeter's, sliding on down into the mouth
// (drawn in front of the funnel, cut off along the mouth's near lip) till
// it is all gone inside; the funnel opens wide with a gulp, popping up,
// its teeth showing; then it chews
// (the funnel squeezing in and out), then swallows — a lump running down
// its throat to its body. Once no fish has leapt near it for a good while
// it draws its stalk back in deep, narrows its funnel and shuts its eyes.
//
// It never comes up for anything else — the hero coming down over it
// neither: hidden it sits deep under the water. The hero dropping into
// its funnel while it is up (even while it is busy with a fish: that one
// goes down at once; even while it is still rising and he, sinking, comes
// down on its rim under the water) it grabs (drawn
// in front of it, his lower half gone in it past the mouth's near lip),
// shakes him to and fro and spits him out up and to the right, over onto
// the right bank (the level throws him: ctx.onSpit). Hidden deep, or
// drawing back in, it lets him be.
//
const SPRITE = 'cave0-trumpet'
const GRAIN_SEED = 9700
const C = CAVE_CFG.trumpet
//
// Size and place: world px per sheet px (BAKE_OVER times finer baked); it
// stands TRUMPET_DX px left of the right bank's tip, its foot (the sheet's
// bottom row) FOOT_SINK px into the bed.
//
const SCALE = 0.15
const BAKE_OVER = 2.5
const ATLAS_GAP = 4
const TRUMPET_DX = 230
const FOOT_SINK = 18
//
// The picture (trumpet piece px), its middle at MID_X: the funnel (rows
// 0..CUP_ROWS, columns CUP_X1..CUP_X2; drawn in CUP_SLICES strips, its
// widening growing from none at its foot to all of it at its rim, so its
// foot always meets the throat), the throat under it (to THROAT_ROWS, its
// stalk STALK_TOP_W wide there; drawn in THROAT_SLICES strips so a lump
// can swell it), the body with its eyes and leaves under it (BODY_ROW
// down: the stalk meets it at its narrowest, BAND_X1..BAND_X2). The stalk
// between the throat and the body (STALK_REST long as painted, longer as
// it grows) narrows all the way down from the throat to the body: the
// stalk's rows BAND_ROWS (just over the body), each drawn out across to
// that narrowest width, laid on repeat in BAND_SUBS strips a tile, each
// strip as wide as the stalk is there; the rows just under them faded in
// over their top BAND_BLEND rows so the repeats meet without a seam (a
// row's stalk: its opaque run, SOLID_ALPHA or more, through MID_X). The rim's top row (RIM_ROW); the mouth
// inside the rim (an ellipse: MOUTH); the eyes (EYES: middles, the ball's
// radius EYE_R, the lid's LID_R).
//
const MID_X = 886
const CUP_ROWS = 300
const CUP_X1 = 640
const CUP_X2 = 1135
const THROAT_ROWS = 470
const STALK_TOP_W = 129
const BAND_SUBS = 3
const CUP_SLICES = 12
const THROAT_SLICES = 10
const BAND_ROWS = [550, 580]
const BAND_X1 = 840
const BAND_X2 = 924
const BAND_BLEND = 10
const BODY_ROW = 580
const RIM_ROW = 6
const STALK_REST = (BODY_ROW - THROAT_ROWS) * SCALE
const SOLID_ALPHA = 128
const RGBA = 4
const ALPHA_OFFSET = 3
const MOUTH = { x: 886, y: 135, rx: 168, ry: 100 }
const EYES = [{ x: 740, y: 630 }, { x: 1032, y: 631 }]
const EYE_R = 34
const LID_R = 42
const PUPIL_R = 0.5
const PUPIL_SHIFT = 0.4
//
// An open eye shows plain in the murky water: its lit white over the
// painted one (EYE_WHITE of the ball), an amber iris (IRIS of it) round a
// pupil (PUPIL_OPEN), a glint (GLINT of it, GLINT_AT up and back) — and,
// over the water's paint, a faint shine round it (a ring SHINE times the
// ball out, SHINE_W of it wide, SHINE_ALPHA), its white (WHITE_ALPHA),
// iris and pupil again (OVER_ALPHA, so the water does not wash its look
// out) and its glint; all as open as its lids are — and, as it opens them
// (hunting fish), they bulge out of its head: EYE_GROW bigger, wide open.
//
const EYE_GROW = 0.5
const EYE_WHITE = 0.95
const IRIS = 0.6
const PUPIL_OPEN = 0.36
const GLINT = 0.16
const GLINT_AT = { x: -0.32, y: -0.36 }
const SHINE = 1.2
const SHINE_W = 0.3
const SHINE_ALPHA = 0.14
const WHITE_ALPHA = 0.45
const OVER_ALPHA = 0.8
//
// Its face and the leaves at its sides, as plain in the murky water as it has
// its funnel up: laid once more over the water's paint, BODY_OVER of them, coming
// and going with the funnel — and the stalk's foot with it, less and less up to
// STALK_OVER px over the face, so no edge shows where that ends.
//
// None of it lies over the soil: it ends along the bed's line, softly over FACE_EDGE px
// (the line taken every FACE_STEP sheet px).
//
const BODY_OVER = 0.6
const STALK_OVER = 60
const FACE_EDGE = 3
const FACE_STEP = 8
//
// Its leaves lie along the bed, up and down its slope: past LEAVES_FROM px off its
// middle they are drawn as much higher or lower as the bed is there, coming into it
// over LEAVES_EASE px (up the slope from its middle, so they lie on it, not in it).
//
const LEAVES_FROM = 26
const LEAVES_EASE = 30
const BED_EVEN = 7
//
// Rising and hiding: the stalk grows (lift 0..1) at LIFT_RATE per s till
// the rim stands RIM_UP px out of the water, and hiding draws back in as
// fast (lift 0: as long as it is painted, the funnel deep under the
// water); its eyes open and shut at
// LID_RATE; the funnel's width eases at CUP_RATE between NARROW hidden, 1
// up and WIDE while it follows a leaping fish. Eating (or holding the
// hero), it holds its funnel EAT_UP px higher out of the water (eased at
// EAT_RATE), its teeth seen over the water.
//
const RIM_UP = 4
const EAT_UP = 30
const EAT_RATE = 14
const LIFT_RATE = 0.9
const LID_RATE = 3
const CUP_RATE = 5
const NARROW = 0.8
const WIDE = 1.25
const LEAP_NEAR = 160
//
// The fish leaping nearest it within LEAP_NEAR px it follows with its
// funnel till it is caught or back in the water: leaning to right under
// where it will come down through the rim (at most FOLLOW_MAX px across),
// eased at FOLLOW_RATE per s, back upright at FOLLOW_BACK; the funnel held
// LEAP_UP px higher out of the water meanwhile. A catch is a gulp: the
// funnel GULP_WIDE wide for GULP_TIME s, opening at GULP_RATE per s.
//
const FOLLOW_MAX = 70
const FOLLOW_RATE = 12
const LEAP_UP = 26
const FOLLOW_BACK = 2
const GULP_WIDE = 1.4
const GULP_TIME = 0.35
const GULP_RATE = 16
//
// Hidden its stalk sways: the funnel goes SWAY px to either side at
// SWAY_HZ, the stalk leaning under it (none at its foot); the sway eases in
// and out at SWAY_RATE per s as it hides and comes up.
//
const SWAY = 4
const SWAY_HZ = 0.22
const SWAY_RATE = 1.5
//
// Coming up: a fish leaping at the swarm within WAKE_R px of it along the
// lake (the school in its frenzy come close to it); it hides again
// SLEEP_AFTER s after the last such leap.
//
const WAKE_R = 200
const SLEEP_AFTER = 12
//
// Chewing, its round mouth goes flat into an oval and back with each
// bite: the funnel CHEW_WIDE times CHEW_SQUEEZE wider, CHEW_CLOSE times it
// lower.
//
// Catching: the fish it follows coming down within CATCH_R px of the
// funnel's middle (times its width), its head through the rim: it is
// seized and slides on down into the mouth (on at the speed it fell, at
// least SLIDE_MIN px/s, drawn to the funnel's middle at SLIDE_CENTER per s)
// till its middle is SLIDE_PAST px under the mouth's near lip — eaten. The
// near lip (the mouth's lower arc, LIP_STEPS points) cuts it off: drawn
// in front of the funnel, only what is over the lip shows (the mask's top
// MASK_H px over the mouth's middle, MASK_W px either side). Then it chews CHEW_TIME s (teeth out over TEETH_IN s; the
// funnel squeezed by up to CHEW_SQUEEZE at CHEW_HZ) and swallows over
// SWALLOW_TIME s: a lump BULGE wider than the throat, BULGE_LEN px long,
// running down it to the body.
//
const CATCH_R = 22
const SLIDE_MIN = 160
const SLIDE_CENTER = 6
const SLIDE_PAST = 30
const LIP_STEPS = 16
const MASK_H = 400
const MASK_W = 200
const DOWN = { x: 0, y: 1 }
const CHEW_TIME = 1.3
const TEETH_IN = 0.08
const CHEW_SQUEEZE = 0.2
const CHEW_WIDE = 0.6
const CHEW_CLOSE = 2.2
const CHEW_HZ = 2.5
const SWALLOW_TIME = 1.4
const BULGE = 0.55
const BULGE_LEN = 9
//
// Teeth, as a shark's: TEETH of them round the far half of the mouth's
// rim (from TEETH_FROM rad past its sides), TOOTH_LEN sheet px long,
// TOOTH_W wide at the root, pointing in — and deeper in, rows all round
// the mouth (TOOTH_ROWS: on a ring `ring` of the mouth's size, `count` of
// them, `size` of a rim tooth's, each row turned half a tooth on from the
// last), darker (toothDeep), drawn deepest first.
//
const TEETH = 9
const TEETH_FROM = 0.35
const TOOTH_LEN = 34
const TOOTH_W = 26
const TOOTH_EDGE = 1
const TOOTH_ROWS = [{ ring: 0.45, count: 10, size: 0.75 }, { ring: 0.72, count: 13, size: 0.9 }]
//
// The hero: taken as his feet fall through its rim within TAKE_SHARE of
// its wide mouth's half width of where it can lean (see HERO_REACH). He
// falls on into the mouth (at the speed he fell, at least SLIDE_MIN px/s, faster
// as he falls), his own way across carried on till the funnel's wall turns
// him back to its middle (CENTRE), and wedges with his centre HELD_DEPTH px under
// the rim (his lower half in it). His weight and speed go into what caught him: GIVE.share
// of it presses the stalk down, which springs back up under him, bobbing (GIVE), the
// rest drives him a little deeper into the funnel (WEDGE), LEAN.share of his way across
// bends the stalk, which swings back upright (LEAN). LAND_TIME s after it has
// him it goes at him: for SHAKE_TIME s it tries to swallow him — GULP_HZ times a
// second it squeezes its funnel GULP_SQUEEZE in and pulls him GULP_PULL px
// deeper — shaking him SHAKE px to and fro at SHAKE_HZ; he will not go
// down. Then it winds up: over WIND_TIME s its stalk draws in WIND_DOWN px
// (him with it); then over SPIT_TIME s, faster and faster, it shoots out THRUST_UP px longer,
// pushing him up to SPIT_DEPTH px over the rim (his feet out), the funnel
// leaning SPIT_LEAN px right and turned SPIT_TILT rad over to the right
// (its mouth up and to the right, after a WIND_TILT turn back to the left
// as it winds up), and spits him out (a splash: the level's), thrown back down
// by it (RECOIL px/s); its stalk eases back to its length and upright at THRUST_RATE per s.
//
const TAKE_SHARE = 0.85
const HELD_DEPTH = 22
const GULP_HZ = 1.6
const GULP_SQUEEZE = 0.14
const GULP_PULL = 7
const SHAKE = 22
const SHAKE_HZ = 2.2
const SHAKE_TIME = 1.3
const SPIT_TIME = 0.18
const WIND_TIME = 0.35
const WIND_DOWN = 14
const THRUST_UP = 16
const THRUST_RATE = 6
const SPIT_TILT = 0.9
const WIND_TILT = 0.15
const SPIT_DEPTH = -46
const SPIT_LEAN = 30
const LAND_TIME = 0.4
const RECOIL = 260
const CENTRE = { hz: 1.9, damp: 0.6, tilt: 0.5 }
const WEDGE = { hz: 4.5, damp: 0.45 }
const GIVE = { hz: 2, damp: 0.33, share: 0.5 }
const LEAN = { hz: 1.3, damp: 0.4, share: 0.35 }
const WALL_IN = 0.8
//
// The hero coming down anywhere its mouth can lean to (falling through the
// air no more than HERO_WATCH px over its rim, or sinking in the lake)
// while it is up for its fish (never for him alone: hidden, or drawing
// back in, it lets him be — only its fish leaping bring it up) keeps it
// up, leans its funnel under where he will come down through its rim, opens it wide and takes him as his feet
// come down through its rim — a rim rising to meet him too (his feet no
// more than TAKE_SLACK px under it a frame ago).
//
const HERO_WATCH = 400
const SEEN_EASE = 20
const TAKE_SLACK = HELD_DEPTH
const HERO_REACH = FOLLOW_MAX + MOUTH.rx * SCALE * WIDE * TAKE_SHARE
const DEG = 180 / Math.PI
const STATE = { SLEEP: 'sleep', AWAKE: 'awake', CHEW: 'chew', SWALLOW: 'swallow', HOLD: 'hold' }
const HALF = 0.5
const FULL_TURN = Math.PI * 2
const TRANSPARENT = '00'
const bakedFor = new WeakMap()
let atlas = null

/**
 * Creates the trumpeter on the lake's bed near the right bank.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.lake - Lake instance (cave-lake.js)
 * @returns {Object} Trumpeter instance
 */
export function create(cfg) {
  const { k, lake } = cfg
  const x = Layout.BANK_TIP_X2 - TRUMPET_DX
  bake(k, lake, x)
  const foot = CaveLake.bedTopAt(lake, x) + FOOT_SINK
  const bodyTop = foot - (atlas ? atlas.h - BODY_ROW : 0) * SCALE
  const restRim = bodyTop - STALK_REST - (THROAT_ROWS - RIM_ROW) * SCALE
  const reach = Math.max(0, restRim - (Layout.LAKE_SURFACE_Y - RIM_UP))
  const inst = {
    k,
    lake,
    x,
    foot,
    bodyTop,
    reach,
    state: STATE.SLEEP,
    stateT: 0,
    lift: 0,
    sway: 1,
    swayT: 0,
    follow: 0,
    gulp: 0,
    target: null,
    swallow: null,
    lastX: 0,
    lastY: 0,
    cupNow: null,
    drawWith: null,
    lipPts: Array.from({ length: LIP_STEPS + 1 }, () => k.vec2(0, 0)),
    maskFn: null,
    heroFn: null,
    fishFn: null,
    heldDepth: 0,
    heldDx: 0,
    heldVx: 0,
    wedge: { x: 0, v: 0 },
    lean: { x: 0, v: 0 },
    give: 0,
    giveV: 0,
    seenX: null,
    seenVx: 0,
    fallIn: Infinity,
    heroX: null,
    thrust: 0,
    tilt: 0,
    heldV: 0,
    stuckT: -1,
    pop: 0,
    lid: 1,
    cup: NARROW,
    awakeFor: 0,
    look: null,
    color: getRGB(k, C.tint),
    lidRgb: getRGB(k, C.lid),
    lidEdgeRgb: getRGB(k, C.lidEdge),
    pupilRgb: getRGB(k, C.pupil),
    eyeWhiteRgb: getRGB(k, C.eyeWhite),
    irisRgb: getRGB(k, C.iris),
    glintRgb: getRGB(k, C.glint),
    shineRgb: getRGB(k, C.eyeShine),
    toothRgb: getRGB(k, C.tooth),
    toothDeepRgb: getRGB(k, C.toothDeep),
    toothEdgeRgb: getRGB(k, C.toothEdge),
    v: k.vec2(0, 0),
    tri: [k.vec2(0, 0), k.vec2(0, 0), k.vec2(0, 0)]
  }
  inst.maskFn = () => drawLipMask(inst)
  inst.heroFn = () => inst.drawWith.hero(heldInCup(inst))
  inst.fishFn = () => inst.drawWith.fish(inst.swallow.fish)
  return inst
}

/**
 * Runs it on: coming up for leaping fish and hiding deep again, its stalk,
 * eyes and funnel easing, a catch, its chewing and swallowing.
 * @param {Object} inst - Trumpeter instance
 * @param {Object} ctx
 * @param {Array<Object>} ctx.school - The lake's fish
 * @param {(fish: Object) => {x: number, y: number}|null} ctx.headOf - A fish's head while it swims in the water
 * @param {(fish: Object) => {x: number, y: number}|null} ctx.leapOf - A fish's head while it leaps out of the water at the swarm's fireflies (the only leaps it heeds)
 * @param {(fish: Object) => {x: number, y: number}|null} ctx.tailOf - A fish's tail while it leaps out of the water
 * @param {(fish: Object, y: number) => number|null} ctx.landingOf - Where a leaping fish comes down through height y
 * @param {(fish: Object, out: {x: number, y: number}) => void} ctx.seizeFish - It has that fish (Fish.seize: head along `out`)
 * @param {(fish: Object, at: Object, angle: number, dir: Object, share: number) => void} ctx.holdFish - Holds it with its middle at `at` (Fish.hold)
 * @param {(fish: Object) => void} ctx.onCatch - It has eaten that fish (it is gone)
 * @param {(at: {x: number, y: number}) => void} ctx.onSpit - It spat the hero out (his centre now)
 * @param {number} [dt] - Seconds to run it on by (the frame's own when left out)
 */
export function onUpdate(inst, ctx, dt = inst.k.dt()) {
  if (dt <= 0) return
  inst.stateT += dt
  const near = nearFish(inst, ctx)
  pickTarget(inst, ctx, near)
  inst.look = (inst.target && ctx.leapOf(inst.target)) ?? near.nearest
  inst.awakeFor = near.wake || inst.heroX !== null ? SLEEP_AFTER : inst.awakeFor - dt
  inst.state === STATE.SLEEP && inst.awakeFor > 0 && setState(inst, STATE.AWAKE)
  inst.state === STATE.AWAKE && inst.awakeFor <= 0 && !inst.swallow && setState(inst, STATE.SLEEP)
  inst.state === STATE.CHEW && inst.stateT >= CHEW_TIME && setState(inst, STATE.SWALLOW)
  inst.state === STATE.SWALLOW && inst.stateT >= SWALLOW_TIME && setState(inst, inst.awakeFor > 0 ? STATE.AWAKE : STATE.SLEEP)
  const asleep = inst.state === STATE.SLEEP
  inst.lift += Math.max(-LIFT_RATE * dt, Math.min(LIFT_RATE * dt, (asleep ? 0 : 1) - inst.lift))
  inst.sway += Math.max(-SWAY_RATE * dt, Math.min(SWAY_RATE * dt, (asleep ? 1 : 0) - inst.sway))
  inst.swayT += dt
  inst.lid += Math.max(-LID_RATE * dt, Math.min(LID_RATE * dt, (asleep ? 1 : 0) - inst.lid))
  const eating = inst.state === STATE.CHEW || inst.state === STATE.SWALLOW || inst.state === STATE.HOLD
  const reaching = Boolean(inst.target) || inst.heroX !== null
  inst.pop += ((eating ? EAT_UP : (reaching || inst.swallow ? LEAP_UP : 0)) - inst.pop) * Math.min(1, EAT_RATE * dt)
  inst.state === STATE.HOLD && inst.swallow && gulpDown(inst, ctx)
  inst.state === STATE.HOLD ? holdHero(inst, ctx, dt) : follow(inst, ctx, dt)
  inst.state === STATE.HOLD || (inst.thrust -= inst.thrust * Math.min(1, THRUST_RATE * dt))
  inst.state === STATE.HOLD || (inst.tilt -= inst.tilt * Math.min(1, THRUST_RATE * dt))
  springBack(inst, dt)
  inst.gulp = Math.max(0, inst.gulp - dt)
  const gulping = inst.gulp > 0
  const cup = asleep ? NARROW : (gulping ? GULP_WIDE : (reaching ? WIDE : 1))
  inst.cup += (cup - inst.cup) * Math.min(1, (gulping ? GULP_RATE : CUP_RATE) * dt)
  inst.state === STATE.AWAKE && catchTarget(inst, ctx, dt)
  inst.swallow && slideIn(inst, ctx, dt)
}

/**
 * Shows it the hero this frame (see HERO_WATCH): coming down anywhere its
 * mouth can lean to while it is up, it stays up for him, leans its funnel under him and
 * opens it wide; else it heeds only its fish.
 * @param {Object} inst - Trumpeter instance
 * @param {number} x - Hero X
 * @param {number} feetY - His feet's Y
 * @param {boolean} coming - He falls through the air or sinks in the lake
 * @param {number} [fallV=0] - His fall speed (px/s)
 */
export function watch(inst, x, feetY, coming, fallV = 0) {
  const dt = inst.k.dt()
  const seen = coming && inst.state !== STATE.HOLD && inst.state !== STATE.SLEEP && feetY > rimY(inst) - HERO_WATCH
  seen && inst.seenX !== null && dt > 0 && (inst.seenVx += ((x - inst.seenX) / dt - inst.seenVx) * Math.min(1, SEEN_EASE * dt))
  seen || (inst.seenVx = 0)
  inst.seenX = seen ? x : null
  inst.fallIn = seen ? fallTime(rimY(inst) - feetY, fallV) : Infinity
  const lands = seen ? x + inst.seenVx * inst.fallIn : x
  inst.heroX = seen && reaches(inst, x) ? Math.max(inst.x - HERO_REACH, Math.min(inst.x + HERO_REACH, lands)) : null
}

/**
 * How soon the hero it comes for falls into its funnel.
 * @param {Object} inst - Trumpeter instance
 * @returns {number} Seconds (Infinity: it does not come for him)
 */
export function fallsInAfter(inst) {
  return inst.heroX === null ? Infinity : inst.fallIn
}

/**
 * Whether it takes the hero now: up (not hidden nor drawing back in) and
 * not holding him already, his feet coming down
 * through its rim anywhere its mouth can lean to (see HERO_REACH,
 * TAKE_SLACK).
 * @param {Object} inst - Trumpeter instance
 * @param {number} x - Hero X
 * @param {number} feetY - His feet's Y now
 * @param {number} prevFeetY - His feet's Y last frame
 * @returns {boolean}
 */
export function takes(inst, x, feetY, prevFeetY) {
  if (inst.state === STATE.HOLD || inst.state === STATE.SLEEP || !reaches(inst, x)) return false
  const rim = rimY(inst)
  return feetY > prevFeetY && feetY >= rim && prevFeetY <= rim + TAKE_SLACK
}

/**
 * It grabs the hero (his centre at heroX, heroY now, falling at heroVy):
 * he falls on into its funnel, drawn to its middle, and sticks there; it
 * tries to swallow him and spits him out (ctx.onSpit).
 * @param {Object} inst - Trumpeter instance
 * @param {number} heroX - World X of his centre
 * @param {number} heroY - World Y of his centre
 * @param {number} heroVy - His fall speed (px/s)
 */
export function grab(inst, heroX, heroY, heroVy) {
  setState(inst, STATE.HOLD)
  inst.target = null
  inst.heroX = null
  inst.gulp = GULP_TIME
  inst.heldDepth = heroY - rimY(inst)
  inst.heldDx = heroX - (inst.x + inst.follow)
  inst.heldVx = inst.seenVx
  inst.heldV = Math.max(SLIDE_MIN, heroVy)
  inst.seenX = null
  Object.assign(inst.wedge, { x: 0, v: 0 })
  Object.assign(inst.lean, { x: inst.follow, v: inst.seenVx * LEAN.share })
  inst.stuckT = -1
}

/**
 * Where the hero it holds is: his centre (world) and his tilt (degrees,
 * with the funnel's lean).
 * @param {Object} inst - Trumpeter instance
 * @returns {{x: number, y: number, angle: number}}
 */
export function heldPoint(inst) {
  const at = heldInCup(inst)
  const pivot = cupPivot(inst, rimY(inst))
  const c = Math.cos(inst.tilt)
  const sn = Math.sin(inst.tilt)
  return {
    x: pivot.x + (at.x - pivot.x) * c - (at.y - pivot.y) * sn,
    y: pivot.y + (at.x - pivot.x) * sn + (at.y - pivot.y) * c,
    angle: at.angle + inst.tilt * DEG
  }
}

/**
 * Draws what shows of it over the water's paint: its face and leaves while
 * its funnel is up (see BODY_OVER), its open eyes' shine (see EYE_WHITE) — a
 * soft glow round each and its glint, nothing while they are shut.
 * @param {Object} inst - Trumpeter instance
 * @param {{left: number, right: number}} view - World rect in view
 */
export function onDrawShine(inst, view) {
  const open = 1 - inst.lid
  const parts = bakedFor.get(inst.k)
  const halfW = atlas ? atlas.w * SCALE * HALF : 0
  if (!parts || inst.x + halfW < view.left || inst.x - halfW > view.right) return
  inst.lift > 0 && drawFace(inst, parts, BODY_OVER * inst.lift)
  if (open <= 0) return
  const k = inst.k
  const r = eyeRadius(open)
  const pr = r * (PUPIL_R + (PUPIL_OPEN - PUPIL_R) * open)
  EYES.forEach(eye => {
    const x = inst.x + (eye.x - MID_X) * SCALE
    const y = inst.bodyTop + (eye.y - BODY_ROW) * SCALE
    const lx = inst.look ? inst.look.x - x : 0
    const ly = inst.look ? inst.look.y - y : 0
    const l = Math.hypot(lx, ly) || 1
    const px = x + lx / l * r * PUPIL_SHIFT
    const py = y + ly / l * r * PUPIL_SHIFT
    Ring.ring(k, x, y, r * SHINE, r * SHINE, r * SHINE_W, inst.shineRgb, SHINE_ALPHA * open)
    Ring.disc(k, x, y, r * EYE_WHITE, r * EYE_WHITE, inst.eyeWhiteRgb, WHITE_ALPHA * open)
    Ring.disc(k, px, py, r * IRIS, r * IRIS, inst.irisRgb, OVER_ALPHA * open)
    Ring.disc(k, px, py, pr, pr, inst.pupilRgb, OVER_ALPHA * open)
    Ring.disc(k, px + r * GLINT_AT.x, py + r * GLINT_AT.y, r * GLINT, r * GLINT, inst.glintRgb, open)
  })
}

/**
 * Draws it (under the water's see-through paint): its body and leaves,
 * its stalk (swollen where a lump goes down), its throat, its funnel (its
 * teeth while it eats), its eyes (lidded, or open with pupils).
 * @param {Object} inst - Trumpeter instance
 * @param {{left: number, right: number}} view - World rect in view
 * @param {Object} draw
 * @param {(at: {x: number, y: number, angle: number}) => void} draw.hero - Draws the hero it holds (his centre, his tilt)
 * @param {(fish: Object) => void} draw.fish - Draws the fish it has (held)
 */
export function onDraw(inst, view, draw) {
  const parts = bakedFor.get(inst.k)
  const halfW = atlas ? atlas.w * SCALE * HALF : 0
  if (!parts || inst.x + halfW < view.left || inst.x - halfW > view.right) return
  const ext = stalkLen(inst)
  const throatBottom = inst.bodyTop - ext
  const throatTop = throatBottom - (THROAT_ROWS - CUP_ROWS) * SCALE
  const lump = lumpY(inst, throatTop)
  const lean = leanOf(inst, throatTop)
  drawStalk(inst, parts.band, ext, lump, lean)
  drawBody(inst, parts.body)
  for (let i = 0; i < THROAT_SLICES; i++) {
    const rows = (THROAT_ROWS - CUP_ROWS) / THROAT_SLICES
    const y = throatTop + i * rows * SCALE
    drawSlice(inst, parts.throat, i * rows, rows, y, swell(y + rows * SCALE * HALF, lump), leanAt(inst, lean, y + rows * SCALE * HALF))
  }
  const sq = squeeze(inst)
  const chewing = inst.state === STATE.CHEW
  const sx = inst.cup * (chewing ? 1 + sq * CHEW_WIDE : 1 - sq)
  const sy = inst.cup * (1 - (chewing ? sq * CHEW_CLOSE : 0))
  inst.cupNow = { top: throatTop - CUP_ROWS * SCALE * sy, sx, sy, dx: lean.at }
  drawEyes(inst)
  inst.drawWith = draw
  const k = inst.k
  k.pushTransform()
  k.pushTranslate(k.vec2(inst.x + lean.at, throatTop))
  k.pushRotate(inst.tilt * DEG)
  k.pushTranslate(k.vec2(-inst.x - lean.at, -throatTop))
  drawCup(inst, parts.cup, inst.cupNow)
  drawTeeth(inst, inst.cupNow)
  inst.state === STATE.HOLD && k.drawMasked(inst.heroFn, inst.maskFn)
  inst.swallow && k.drawMasked(inst.fishFn, inst.maskFn)
  k.popTransform()
}
//
// The hero it holds as in its funnel before the funnel's tilt (drawn under
// the funnel's own turn): his centre (off its middle by heldDx, taken
// there), his lean (degrees) and where its rim bites him (`bite`: px from
// his centre along him, up negative).
//
function heldInCup(inst) {
  const rim = rimY(inst)
  return { x: inst.x + inst.follow + inst.heldDx, y: rim + inst.heldDepth, angle: Math.atan2(inst.follow, inst.bodyTop - rim) * DEG + inst.heldDx * CENTRE.tilt, bite: -inst.heldDepth }
}
//
// Where the funnel turns (tilting to spit): the middle of its foot on the
// throat.
//
function cupPivot(inst, rim) {
  return { x: inst.x + inst.follow, y: rim + (CUP_ROWS - RIM_ROW) * SCALE * inst.cup }
}
//
// The mask over the mouth's near lip: all over the mouth's middle row, and
// the lower half of the mouth under it.
//
function drawLipMask(inst) {
  const cup = inst.cupNow
  const c = cupPoint(inst, cup, MOUTH.x, MOUTH.y)
  const rx = MOUTH.rx * SCALE * cup.sx
  const ry = MOUTH.ry * SCALE * cup.sy
  inst.k.drawRect({ pos: inst.v.set(c.x - MASK_W, c.y - MASK_H), width: MASK_W * 2, height: MASK_H })
  inst.lipPts.forEach((p, i) => {
    const t = Math.PI * i / LIP_STEPS
    p.x = c.x + Math.cos(t) * rx
    p.y = c.y + Math.sin(t) * ry
  })
  inst.k.drawPolygon({ pts: inst.lipPts })
}
//
// Its face and leaves over the water, `opacity` of them, and its stalk's foot (see STALK_OVER).
//
function drawFace(inst, parts, opacity) {
  const ext = stalkLen(inst)
  const throatTop = inst.bodyTop - ext - (THROAT_ROWS - CUP_ROWS) * SCALE
  drawStalk(inst, parts.band, ext, lumpY(inst, throatTop), leanOf(inst, throatTop), up => opacity * Math.max(0, 1 - up / STALK_OVER))
  drawBody(inst, parts.face, opacity)
}
//
// How long its stalk is now; how it leans under a funnel whose throat's top is at a height.
//
function stalkLen(inst) {
  return STALK_REST + inst.lift * inst.reach + inst.pop + inst.thrust - inst.give
}
function leanOf(inst, throatTop) {
  return { h: inst.bodyTop - throatTop, at: SWAY * inst.sway * Math.sin(inst.swayT * SWAY_HZ * FULL_TURN) + inst.follow }
}
//
// How far across the stalk leans at y: none at its foot, all of the sway
// at the funnel.
//
function leanAt(inst, lean, y) {
  return lean.h > 0 ? lean.at * Math.max(0, Math.min(1, (inst.bodyTop - y) / lean.h)) : 0
}
//
// Awake, it picks the fish leaping nearest it and keeps to that one till
// it is back in the water (or caught); not awake, none.
//
function pickTarget(inst, ctx, near) {
  if (inst.state !== STATE.AWAKE) {
    inst.target = null
    return
  }
  inst.target && !ctx.leapOf(inst.target) && (inst.target = null)
  if (inst.target || inst.swallow || !near.leaper) return
  inst.target = near.leaper
  const head = ctx.leapOf(near.leaper)
  inst.lastX = head.x
  inst.lastY = head.y
}
//
// Its funnel under the hero coming down over it, else under where the fish
// it follows will come down through its rim (upright again once there is
// neither).
//
function follow(inst, ctx, dt) {
  const x = inst.heroX ?? (inst.target ? ctx.landingOf(inst.target, rimY(inst)) : null)
  const to = x === null ? 0 : Math.max(-FOLLOW_MAX, Math.min(FOLLOW_MAX, x - inst.x))
  inst.follow += (to - inst.follow) * Math.min(1, (x === null ? FOLLOW_BACK : FOLLOW_RATE) * dt)
}
//
// The hero in its funnel: falling on in till he wedges, bobbing on its stalk, then
// gulped at and shaken to and fro; its stalk winds up shorter and shoots out longer,
// pushing him up out of it leaning right; spat out.
//
function holdHero(inst, ctx, dt) {
  centreHero(inst, dt)
  spring(inst.lean, LEAN, dt)
  if (inst.stuckT < 0) {
    inst.follow = inst.lean.x
    inst.heldV += CFG.game.gravity * dt
    inst.heldDepth += inst.heldV * dt
    inst.heldDepth >= HELD_DEPTH && wedgeHero(inst)
    return
  }
  inst.stuckT += dt
  spring(inst.wedge, WEDGE, dt)
  inst.heldDepth = HELD_DEPTH + inst.wedge.x + GULP_PULL * gulpPull(inst)
  const t = inst.stuckT - LAND_TIME
  if (t < SHAKE_TIME) {
    inst.follow = inst.lean.x + (t < 0 ? 0 : SHAKE * Math.sin(Math.PI * t / SHAKE_TIME) * Math.sin(t * SHAKE_HZ * FULL_TURN))
    return
  }
  const wind = (t - SHAKE_TIME) / WIND_TIME
  inst.follow = inst.lean.x
  if (wind < 1) {
    inst.thrust = -WIND_DOWN * wind * (2 - wind)
    inst.tilt = -WIND_TILT * wind * (2 - wind)
    return
  }
  const u = Math.min(1, (t - SHAKE_TIME - WIND_TIME) / SPIT_TIME)
  const pushed = u * u
  inst.thrust = -WIND_DOWN + (WIND_DOWN + THRUST_UP) * pushed
  inst.tilt = -WIND_TILT + (WIND_TILT + SPIT_TILT) * pushed
  inst.heldDepth += (SPIT_DEPTH - inst.heldDepth) * pushed
  inst.follow += SPIT_LEAN * pushed
  if (u < 1) return
  ctx.onSpit(heldPoint(inst))
  inst.giveV += RECOIL
  inst.gulp = GULP_TIME
  inst.awakeFor = SLEEP_AFTER
  setState(inst, STATE.AWAKE)
}
//
// He has gone in as far as he fits: his speed goes into the stalk and into his seat.
//
function wedgeHero(inst) {
  inst.wedge.x = 0
  inst.wedge.v = inst.heldV * (1 - GIVE.share)
  inst.giveV += inst.heldV * GIVE.share
  inst.heldDepth = HELD_DEPTH
  inst.stuckT = 0
}
//
// His way across in the funnel: on as he flew, back to its middle, never out through its wall.
//
function centreHero(inst, dt) {
  const across = { x: inst.heldDx, v: inst.heldVx }
  spring(across, CENTRE, dt)
  const wall = Math.max(Math.abs(inst.heldDx), MOUTH.rx * SCALE * inst.cup * WALL_IN)
  inst.heldDx = Math.max(-wall, Math.min(wall, across.x))
  inst.heldVx = inst.heldDx === across.x ? across.v : 0
}
//
// The stalk pressed down springs back to its length.
//
function springBack(inst, dt) {
  const down = { x: inst.give, v: inst.giveV }
  spring(down, GIVE, dt)
  inst.give = down.x
  inst.giveV = down.v
}
//
// A damped spring to nought run on, exactly for any dt: `hz` of its swing, `damp` of the
// damping that would stop it swinging.
//
function spring(at, { hz, damp }, dt) {
  const w = hz * FULL_TURN
  const swing = w * Math.sqrt(1 - damp * damp)
  const a = at.x
  const b = (at.v + damp * w * a) / swing
  const cos = Math.cos(swing * dt)
  const sin = Math.sin(swing * dt)
  const left = Math.exp(-damp * w * dt)
  at.x = left * (a * cos + b * sin)
  at.v = left * ((b * swing - damp * w * a) * cos - (a * swing + damp * w * b) * sin)
}
//
// How long a fall of `down` px takes, begun at `v` px/s.
//
function fallTime(down, v) {
  const g = CFG.game.gravity
  return down <= 0 ? 0 : (Math.sqrt(v * v + 2 * g * down) - v) / g
}
function setState(inst, state) {
  inst.state = state
  inst.stateT = 0
}
//
// The fish round it: whether a leap near it brings it up (or keeps it up),
// the one leaping nearest it, and the nearest one's head (for its eyes).
//
function nearFish(inst, ctx) {
  let leaper = null
  let leapD = LEAP_NEAR
  let nearest = null
  let best = Infinity
  let wake = false
  ctx.school.forEach(fish => {
    const leap = ctx.leapOf(fish)
    const head = leap ?? ctx.headOf(fish)
    if (!head) return
    const dx = Math.abs(head.x - inst.x)
    if (leap && dx < leapD) {
      leapD = dx
      leaper = fish
    }
    leap && dx < WAKE_R && (wake = true)
    const d = Math.hypot(head.x - inst.x, head.y - inst.bodyTop)
    if (d >= best) return
    best = d
    nearest = head
  })
  return { wake, leaper, nearest }
}
//
// The fish it follows, coming down over its funnel, drops into it: its
// head through the rim, it is seized (head on the way it falls) and slides
// on in (slideIn).
//
function catchTarget(inst, ctx, dt) {
  const fish = inst.target
  const head = fish && ctx.leapOf(fish)
  //
  // A frame of no time tells no pace (0 / 0: the caught fish was set adrift
  // at NaN, and the game fell over in the lake).
  //
  if (!head || dt <= 0) return
  const vx = (head.x - inst.lastX) / dt
  const vy = (head.y - inst.lastY) / dt
  inst.lastX = head.x
  inst.lastY = head.y
  const rim = rimY(inst)
  const mouthX = inst.x + inst.follow
  if (vy <= 0 || head.y < rim || rim > Layout.LAKE_SURFACE_Y || Math.abs(head.x - mouthX) >= CATCH_R * inst.cup) return
  const tail = ctx.tailOf(fish) ?? head
  const v = Math.hypot(vx, vy) || 1
  ctx.seizeFish(fish, { x: vx / v, y: vy / v })
  inst.swallow = { fish, dx: (head.x + tail.x) * HALF - mouthX, dy: (head.y + tail.y) * HALF - rim, v: Math.max(SLIDE_MIN, vy) }
  inst.target = null
  inst.gulp = GULP_TIME
  slideIn(inst, ctx, 0)
}
//
// The hero dropped in while a fish was still sliding into its mouth: that
// fish is gone down at once.
//
function gulpDown(inst, ctx) {
  ctx.onCatch(inst.swallow.fish)
  inst.swallow = null
}
//
// The fish it has sliding on down into its mouth, drawn to its middle;
// all of it gone past the near lip, it is eaten and chewed.
//
function slideIn(inst, ctx, dt) {
  const s = inst.swallow
  s.dy += s.v * dt
  s.dx *= Math.exp(-SLIDE_CENTER * dt)
  const rim = rimY(inst)
  ctx.holdFish(s.fish, { x: inst.x + inst.follow + s.dx, y: rim + s.dy }, 0, DOWN, 0)
  if (s.dy < (MOUTH.y + MOUTH.ry - RIM_ROW) * SCALE * inst.cup + SLIDE_PAST) return
  inst.swallow = null
  ctx.onCatch(s.fish)
  setState(inst, STATE.CHEW)
}
//
// The rim's top: its stalk grown by its lift, its funnel at its width.
//
function rimY(inst) {
  return inst.bodyTop - stalkLen(inst) - (THROAT_ROWS - CUP_ROWS) * SCALE - (CUP_ROWS - RIM_ROW) * SCALE * inst.cup
}
//
// Whether x is where its mouth can lean to (HERO_REACH of its foot).
//
function reaches(inst, x) {
  return Math.abs(x - inst.x) < HERO_REACH
}
//
// How far the funnel is squeezed in now (chewing, or gulping at the hero).
//
function squeeze(inst) {
  if (inst.state === STATE.HOLD) return GULP_SQUEEZE * gulpPull(inst)
  return inst.state === STATE.CHEW ? CHEW_SQUEEZE * (HALF - HALF * Math.cos(inst.stateT * CHEW_HZ * FULL_TURN)) : 0
}
//
// How hard it gulps at the hero stuck in it now (0..1; none before he
// sticks, nor once it spits).
//
function gulpPull(inst) {
  const t = inst.stuckT - LAND_TIME
  return t < 0 || t >= SHAKE_TIME ? 0 : HALF - HALF * Math.cos(t * GULP_HZ * FULL_TURN)
}
//
// Where the lump of a swallowed fish is now (null: none): from the
// funnel's foot down to the body.
//
function lumpY(inst, throatTop) {
  if (inst.state !== STATE.SWALLOW) return null
  const u = inst.stateT / SWALLOW_TIME
  return throatTop + (inst.bodyTop - throatTop) * u * u * (3 - 2 * u)
}
//
// How much wider the stalk is at y with a lump at `lump`.
//
function swell(y, lump) {
  if (lump === null) return 1
  const d = (y - lump) / BULGE_LEN
  return 1 + BULGE * Math.exp(-d * d)
}
//
// The stalk from the body up to the throat (len px of it): its tile laid
// on repeat in thin strips, each as wide as the stalk is there — narrow at
// the body, as wide as the throat's foot at the top (the topmost strip cut
// short), each as plain as `shownAt` has it so far up over the body (all of it, if none).
//
function drawStalk(inst, part, len, lump, lean, shownAt = null) {
  const tile = (BAND_ROWS[1] - BAND_ROWS[0]) * SCALE
  const step = tile / BAND_SUBS
  const widen = STALK_TOP_W / (BAND_X2 - BAND_X1) - 1
  const mid = ((BAND_X1 + BAND_X2) * HALF - MID_X) * SCALE
  for (let i = 0; i * step < len; i++) {
    const d = i * step
    const h = Math.min(step, len - d)
    const opacity = shownAt?.(d) ?? 1
    if (opacity <= 0) return
    const y = inst.bodyTop - d - h
    const sub = i % BAND_SUBS
    const w = part.w * (1 + widen * (d + h * HALF) / len) * swell(y + h * HALF, lump)
    inst.k.drawSprite({
      sprite: SPRITE,
      quad: { x: part.quad.x, y: part.quad.y + part.quad.h * (1 - sub / BAND_SUBS - h / tile), w: part.quad.w, h: part.quad.h * h / tile },
      width: w,
      height: h,
      pos: inst.v.set(inst.x + leanAt(inst, lean, y + h * HALF) + mid - w * HALF, y),
      color: inst.color,
      opacity
    })
  }
}
//
// The funnel in strips, each as much wider as it is near the rim (its foot
// as painted, meeting the throat), sy times as tall.
//
function drawCup(inst, part, cup) {
  const rows = CUP_ROWS / CUP_SLICES
  for (let i = 0; i < CUP_SLICES; i++) {
    const s = rowScale(cup, (i + HALF) * rows)
    inst.k.drawSprite({
      sprite: SPRITE,
      quad: { x: part.quad.x, y: part.quad.y + part.quad.h * i / CUP_SLICES, w: part.quad.w, h: part.quad.h / CUP_SLICES },
      width: part.w * s,
      height: rows * SCALE * cup.sy,
      pos: inst.v.set(inst.x + cup.dx + (part.x1 - MID_X) * SCALE * s, cup.top + i * rows * SCALE * cup.sy),
      color: inst.color
    })
  }
}
//
// How much wider the funnel is drawn at a row of it: all of its widening
// at the rim, none at its foot.
//
function rowScale(cup, row) {
  return 1 + (cup.sx - 1) * (1 - row / CUP_ROWS)
}
//
// Its body and leaves (or what of them lies over the water, see BODY_OVER), as much of
// them as `opacity`.
//
function drawBody(inst, part, opacity = 1) {
  inst.k.drawSprite({
    sprite: SPRITE,
    quad: part.quad,
    width: part.w,
    height: part.h,
    pos: inst.v.set(inst.x + (part.x1 - MID_X) * SCALE, inst.bodyTop - part.up),
    color: inst.color,
    opacity
  })
}
//
// A strip of a part (rows from..+count of it, from its own top) at a world
// top, `widen` times as wide, shifted dx px across.
//
function drawSlice(inst, part, from, count, top, widen, dx) {
  inst.k.drawSprite({
    sprite: SPRITE,
    quad: { x: part.quad.x, y: part.quad.y + part.quad.h * from / part.rows, w: part.quad.w, h: part.quad.h * count / part.rows },
    width: part.w * widen,
    height: count * SCALE,
    pos: inst.v.set(inst.x + dx + (part.x1 - MID_X) * SCALE * widen, top),
    color: inst.color
  })
}
//
// Teeth round the far half of its mouth, pointing in, while it eats.
//
function drawTeeth(inst, cup) {
  const out = inst.swallow ? 1 : inst.state === STATE.CHEW || inst.state === STATE.HOLD ? Math.min(1, inst.stateT / TEETH_IN) : (inst.state === STATE.SWALLOW ? Math.max(0, 1 - inst.stateT / TEETH_IN) : 0)
  if (out <= 0) return
  TOOTH_ROWS.forEach((row, r) => {
    for (let i = 0; i < row.count; i++) {
      const t = FULL_TURN * (i + HALF * (r + 1)) / row.count
      drawTooth(inst, cup, t, row.ring, row.size * out, row.size, inst.toothDeepRgb)
    }
  })
  const span = Math.PI - TEETH_FROM * 2
  for (let i = 0; i < TEETH; i++) drawTooth(inst, cup, Math.PI + TEETH_FROM + span * (i + HALF) / TEETH, 1, out, 1, inst.toothRgb)
}
//
// One tooth on a ring of the mouth (`ring` of its size) at angle t,
// pointing in to its middle: `grow` of a rim tooth's length, `size` of its
// width.
//
function drawTooth(inst, cup, t, ring, grow, size, color) {
  const bx = MOUTH.x + Math.cos(t) * MOUTH.rx * ring
  const by = MOUTH.y + Math.sin(t) * MOUTH.ry * ring
  const ix = MOUTH.x - bx
  const iy = MOUTH.y - by
  const il = Math.hypot(ix, iy) || 1
  const ux = ix / il
  const uy = iy / il
  const len = TOOTH_LEN * grow
  const half = TOOTH_W * size * HALF
  const p1 = cupPoint(inst, cup, bx - uy * half, by + ux * half)
  const p2 = cupPoint(inst, cup, bx + uy * half, by - ux * half)
  const p3 = cupPoint(inst, cup, bx + ux * len, by + uy * len)
  inst.k.drawTriangle({
    p1: inst.tri[0].set(p1.x, p1.y),
    p2: inst.tri[1].set(p2.x, p2.y),
    p3: inst.tri[2].set(p3.x, p3.y),
    color,
    outline: { width: TOOTH_EDGE, color: inst.toothEdgeRgb }
  })
}
//
// A point of the funnel's picture (sheet px) in the world, the funnel at
// its place and size now.
//
function cupPoint(inst, cup, px, py) {
  return { x: inst.x + cup.dx + (px - MID_X) * SCALE * rowScale(cup, py), y: cup.top + py * SCALE * cup.sy }
}
//
// Its eyes: open, a lit white, an amber iris and a pupil on each looking
// at the nearest fish, a glint (see EYE_WHITE); shutting, a lid coming
// down over each (its edge darker).
//
function drawEyes(inst) {
  const k = inst.k
  const open = 1 - inst.lid
  EYES.forEach(eye => {
    const x = inst.x + (eye.x - MID_X) * SCALE
    const y = inst.bodyTop + (eye.y - BODY_ROW) * SCALE
    const r = eyeRadius(open)
    if (inst.lid < 1) {
      const lx = inst.look ? inst.look.x - x : 0
      const ly = inst.look ? inst.look.y - y : 0
      const l = Math.hypot(lx, ly) || 1
      const px = x + lx / l * r * PUPIL_SHIFT
      const py = y + ly / l * r * PUPIL_SHIFT
      Ring.disc(k, x, y, r * EYE_WHITE, r * EYE_WHITE, inst.eyeWhiteRgb, open)
      Ring.disc(k, px, py, r * IRIS, r * IRIS, inst.irisRgb, open)
      const pr = r * (PUPIL_R + (PUPIL_OPEN - PUPIL_R) * open)
      Ring.disc(k, px, py, pr, pr, inst.pupilRgb, 1)
    }
    if (inst.lid <= 0) return
    const lr = LID_R * SCALE
    const lidY = y - lr + lr * inst.lid
    const lidH = Math.max(TOOTH_EDGE, lr * inst.lid)
    Ring.disc(k, x, lidY, lr, lidH, inst.lidRgb, 1)
    Ring.ring(k, x, lidY, lr, lidH, TOOTH_EDGE, inst.lidEdgeRgb, 1)
  })
}
//
// An eye's radius, `open` (0 … 1) as its lids are: bulging as it opens.
//
function eyeRadius(open) {
  return EYE_R * SCALE * (1 + EYE_GROW * open)
}
//
// The picture cut into its parts, baked once per live k at BAKE_OVER times
// its drawn size (the stalk's middle as a seamless repeat), grained,
// loaded and given back; per part its quad, drawn size, left column and
// rows.
//
function bake(k, lake, x) {
  if (bakedFor.has(k)) return
  const baked = buildAtlas(lake, x)
  if (!baked) return
  atlas = baked
  k.loadSprite(SPRITE, baked.canvas, { singular: true, filter: 'linear' })
  BakeCache.freeCanvas(baked.canvas)
  bakedFor.set(k, baked.parts)
}
function buildAtlas(lake, x) {
  const src = Atlas.piece('trumpet')
  if (!src) return null
  const lying = lieDown(src, lake, x)
  const face = overWater(lying, lake, x)
  const items = [
    { name: 'cup', src, x1: CUP_X1, x2: CUP_X2, y1: 0, y2: CUP_ROWS },
    { name: 'throat', src, x1: CUP_X1, x2: CUP_X2, y1: CUP_ROWS, y2: THROAT_ROWS },
    { name: 'band', src: bandTile(src), x1: BAND_X1, x2: BAND_X2, y1: 0, y2: BAND_ROWS[1] - BAND_ROWS[0], own: true },
    { name: 'body', src: lying.canvas, x1: 0, x2: src.width, y1: 0, y2: lying.canvas.height },
    { name: 'face', src: face, x1: 0, x2: src.width, y1: 0, y2: face.height }
  ]
  const s = SCALE * BAKE_OVER
  const w = Math.ceil(Math.max(...items.map(it => (it.x2 - it.x1) * s))) + ATLAS_GAP * 2
  const h = items.reduce((sum, it) => sum + Math.ceil((it.y2 - it.y1) * s) + ATLAS_GAP, ATLAS_GAP)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const parts = {}
  let y = ATLAS_GAP
  items.forEach(it => {
    const pw = Math.ceil((it.x2 - it.x1) * s)
    const ph = Math.ceil((it.y2 - it.y1) * s)
    ctx.drawImage(it.src, it.own ? 0 : it.x1, it.y1, it.x2 - it.x1, it.y2 - it.y1, ATLAS_GAP, y, pw, ph)
    parts[it.name] = { quad: { x: ATLAS_GAP / w, y: y / h, w: pw / w, h: ph / h }, w: (it.x2 - it.x1) * SCALE, h: (it.y2 - it.y1) * SCALE, x1: it.x1, rows: it.y2 - it.y1, up: lying.up * SCALE }
    y += ph + ATLAS_GAP
  })
  lying.canvas.width = 0
  face.width = 0
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return { canvas, parts, w: src.width, h: src.height }
}
//
// Its body with the leaves laid along the bed (sheet px): each column as much higher or
// lower as the bed is there. `up`: rows over the body's own top row.
//
function lieDown(src, lake, x) {
  const drops = Array.from({ length: src.width }, (_, col) => leafDrop(lake, x, (col + HALF - MID_X) * SCALE) / SCALE)
  const up = Math.ceil(Math.max(0, -Math.min(...drops)))
  const canvas = document.createElement('canvas')
  canvas.width = src.width
  canvas.height = up + src.height - BODY_ROW + Math.ceil(Math.max(0, ...drops))
  const ctx = canvas.getContext('2d')
  drops.forEach((drop, col) => ctx.drawImage(src, col, BODY_ROW, 1, src.height - BODY_ROW, col, up + drop, 1, src.height - BODY_ROW))
  return { canvas, up, foot: up + src.height - BODY_ROW }
}
//
// How much lower than its foot the bed is `dx` px off its middle (see LEAVES_FROM).
//
function leafDrop(lake, x, dx) {
  const past = Math.abs(dx) - LEAVES_FROM
  if (past <= 0) return 0
  const higher = Math.max(CaveLake.bedTopAt(lake, x), CaveLake.bedTopAt(lake, x + Math.sign(dx) * LEAVES_FROM))
  return (evenBedAt(lake, x + dx) - higher) * Math.min(1, past / LEAVES_EASE)
}
//
// The bed's height with its small steps evened out (over BED_EVEN px either side).
//
function evenBedAt(lake, x) {
  let sum = 0
  for (let i = -BED_EVEN; i <= BED_EVEN; i++) sum += CaveLake.bedTopAt(lake, x + i)
  return sum / (BED_EVEN * 2 + 1)
}
//
// What of the lying body is over the soil (see BODY_OVER): the rest rubbed out along the
// bed's line, a little more with each px down.
//
function overWater({ canvas: lying, foot }, lake, x) {
  const canvas = document.createElement('canvas')
  canvas.width = lying.width
  canvas.height = lying.height
  const ctx = canvas.getContext('2d')
  const bed = CaveLake.bedTopAt(lake, x) + FOOT_SINK
  ctx.drawImage(lying, 0, 0)
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i <= FACE_EDGE; i++) {
    ctx.globalAlpha = 1 / (FACE_EDGE - i + 1)
    ctx.beginPath()
    ctx.moveTo(0, canvas.height)
    for (let col = 0; col <= canvas.width; col += FACE_STEP) {
      ctx.lineTo(col, foot + (CaveLake.bedTopAt(lake, x + (col - MID_X) * SCALE) - bed + i) / SCALE)
    }
    ctx.lineTo(canvas.width, canvas.height)
    ctx.fill()
  }
  return canvas
}
//
// The stalk's rows (BAND_ROWS) as a tile that repeats up without a seam,
// each row's stalk drawn out to the tile's width: its top BAND_BLEND rows
// faded into the rows just under the band.
//
function bandTile(src) {
  const w = BAND_X2 - BAND_X1
  const rows = BAND_ROWS[1] - BAND_ROWS[0]
  const alpha = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, src.width, src.height).data
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = rows
  const ctx = canvas.getContext('2d')
  for (let r = 0; r < rows; r++) stalkRow(ctx, src, alpha, BAND_ROWS[0] + r, r, w)
  const over = document.createElement('canvas')
  over.width = w
  over.height = BAND_BLEND
  const octx = over.getContext('2d')
  for (let r = 0; r < BAND_BLEND; r++) stalkRow(octx, src, alpha, BAND_ROWS[1] + r, r, w)
  const fade = octx.createLinearGradient(0, 0, 0, BAND_BLEND)
  fade.addColorStop(0, C.pupil)
  fade.addColorStop(1, C.pupil + TRANSPARENT)
  octx.globalCompositeOperation = 'destination-in'
  octx.fillStyle = fade
  octx.fillRect(0, 0, w, BAND_BLEND)
  ctx.drawImage(over, 0, 0)
  return canvas
}
//
// One row of the stalk (its opaque run through MID_X) drawn out to w px at
// row `to` of a tile.
//
function stalkRow(ctx, src, alpha, row, to, w) {
  let l = MID_X
  let r = MID_X
  while (l > 0 && isSolid(alpha, src.width, l - 1, row)) l--
  while (r < src.width - 1 && isSolid(alpha, src.width, r + 1, row)) r++
  ctx.drawImage(src, l, row, r - l + 1, 1, 0, to, w, 1)
}
function isSolid(alpha, width, x, row) {
  return alpha[(row * width + x) * RGBA + ALPHA_OFFSET] >= SOLID_ALPHA
}
