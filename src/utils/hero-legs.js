import { CFG } from '../cfg.js'
import { parseHex } from './helper.js'
import * as HeroPicture from './hero-picture.js'
import * as HeroSkin from './hero-skin.js'
//
// The hero's legs, drawn live under the leg-less run body and idle body
// (hero-picture.js): two short fat legs, each bent by two-bone IK from its
// hip on the body to a foot planted on the surface a downward ray finds
// under it. A running pair walks in profile (pose); a standing pair stands
// apart under the front-facing idle body, each foot on its own surface,
// knees bowed outwards (poseStand), and both legs are near ones (the body's
// own colour).
//
// A standing pair's feet stand right under their hips. The body sits at the
// mean height of their surfaces, held
// where every leg stays between STAND_MIN_LEN px (hip to foot) and its full
// reach — so on a slope or a stone one knee folds more than the other. Only
// where a foot could not reach its surface so (a foot over a ledge's
// edge) the body sinks further, as low as STAND_SINK_MAX px under its
// hitbox's ground line, for it to reach: the other leg folds on down to
// STAND_FOLD_LEN px for it, its foot set out sideways from its hip by up
// to STAND_SPLAY px the more it folds past STAND_MIN_LEN. Seen from the front, a folding
// knee mostly comes forward, so it shows only STAND_KNEE_SHARE of its bend
// sideways. A foot that finds no surface it could reach even so (nothing
// under it, or the feet's surfaces too far apart for both) hangs: the body
// sinks all that way anyway — the leg still standing folds as far as it
// goes, the hanging one straight down at its full reach.
//
// The legs look like the legs of the hero sheet: the body's own dark line
// round them and a fill that rounds from it to a light core; the leg away from
// the viewer (a running pair's, or a standing one's turned side on) is the
// sheet's grey one and goes behind the near leg.
//
// Drawn with a whole body, running or standing, the legs and the body's bottom are one
// shape with one contour (setSkinned, hero-skin.js). Only under a body bent out
// of shape (a bitten, a held or a drowning hero) are they legs apart from it,
// as follows.
//
// Their contours are drawn behind the body, so their sides carry the body's
// outline on down the legs, and their fills are drawn over the body from
// CONTOUR_COVER px above its bottom contour — hiding that dark line where a
// leg joins (between the legs it stays, as the crotch). Over each fill
// lies a veil of the body's own tone at the join (column by column, sampled from the bake,
// see sampleBodyTones) in the fill's shape, faded by height alone: from
// clear FADE_IN px above the fill's start to opaque at it, opaque on down to
// the body's bottom contour, then clear again
// BLEND_DEPTH px below that — so the body runs into the leg
// with no edge. The veil stays inside the
// body's silhouette (VEIL_INSET px in from its edge on every row, down to none
// over the last INSET_ROWS rows, where the outline runs in under the leg).
// The top flares out by up to FLARE px a side (a fillet curve), so the
// body's outline bends into the leg's outline instead of meeting it at a
// corner. The joined part is measured level (across, not square to the
// bone) from the fill's start down to the fillet's end, so its top lies
// flat along the body's bottom. The near leg's contour
// is drawn again over the far leg's fill below the fillets — never
// higher than RING_FROM px under its fill's start, on the body's bottom
// contour. Behind the body each contour also
// rises CONTOUR_RISE px above the fill's start at its top width: hidden by
// the body, it shows only where the body's bottom corners round off inside
// the veil's reach, carrying the body's outline on into the leg's with no
// light step between them.
//
// The engine draws polygons without antialiasing, and the bodies are
// painted pictures scaled down: their outline is a soft line. Polygons
// beside it read as another hand (a hard, stepped, thinner line), so the
// legs are not built of polygons but shaded like a picture: a mesh of small
// cells lies over them (SKIN_CELL px as one shape with the body, else 1 px, with MESH_PAD px of
// room round the legs), and every point takes the colour and opacity the
// legs have there, worked out from how far it lies from their bones. The
// line is the body's own, as measured across the bodies' sides in their
// bakes — by how deep a point lies inside the leg's outline
// (HeroSkin.lineShare, ownShare) — so a leg
// rounds from its dark line to its light core just as the body does. Every
// other edge (a fill's, a veil's, a cut) is SOFT px soft. A fill is
// FILL_W wide: it starts half the contour's width inside the outline,
// still the line's colour there. The mesh's two layers (behind the body
// and over it) are shaded in one pass and kept as vertices: legs that have
// not moved since are drawn as they were, at no more than the draw. A look
// laid over the legs (the cave's mud) is told where their bones are
// (bonesInto), to lay itself on them as they swing and bend.
//
// Sizes are hero sprite px: LEG_W wide inside a LEG_OUTLINE contour, two
// BONE_LEN bones (hip–knee–foot), the hip HIP_TUCK px up inside the body.
// The foot's round end sits on the surface.
//
const LEG_W = 8.6
const LEG_OUTLINE = 1.5
const BONE_LEN = 7.4
const HIP_TUCK = 4
const CONTOUR_COVER = 3
const RUN_COVER = 4
const RING_FROM = 1.5
const FADE_IN = 3
const BLEND_DEPTH = 6
const FLARE = 1.5
const FLARE_LEN = 8
const FLARE_KNEE_SHARE = 0.9
const CONTOUR_RISE = FADE_IN + 1
const TONE_SAMPLE_HALF_W = 2
const TONE_SAMPLE_ROW = CONTOUR_COVER + 1
const TONE_ROWS = { from: 9, to: 4 }
const TONE_EVEN = 2
const TONE_INSET = 4
const BODY_SAMPLE_HALF_W = 3
const BODY_SAMPLE_TOP = 12
const BODY_SAMPLE_BOTTOM = 8
const RGBA = 4
const SOLID_ALPHA = 128
const VEIL_INSET = 2
const INSET_ROWS = 4
const MESH_PAD = 2
const PIXEL_CENTER = 0.5
const SOFT = 1
const SKIN_CELL = { standing: 0.5, running: 0.75 }
//
// Screen px a px of the world from which a standing pair is shaded in cells of its own: on a screen
// that shows a world px as one of its own (a tablet), half of one is seen by nobody, and he is drawn
// up to four times a frame (the shape what stands before him is seen through).
//
const FINE_FROM = 1.25
const SKIN_SEAM = { standing: 0.5, running: 0.75 }
const LINE_SAMPLE_FROM = 0.3
const LINE_SAMPLE_TO = 0.6
const LINE_ALPHA = 210
const BEHIND = 0
const FRONT = 1
const FADE_CUT = 3.2
const FADE_BARE = 0.6
const POSE_PER_LEG = 6
const POSE_BODY = 7
const FILL_W = LEG_W + LEG_OUTLINE
const FOOT_R = LEG_W / 2 + LEG_OUTLINE
//
// The far leg is thinner by FAR_THINNER px a side: as wide as the near one, it
// looked the bigger of the two — its grey runs into its dark line in one blot,
// where of the near one the eye takes in only what is light inside the line.
//
const FAR_THINNER = 1.1
const REACH = BONE_LEN * 2 - 0.01
//
// The upper bone's line is read past its ends no farther than BONE_PAST of
// its length (boneXAt): a bone lying all but level — a foot planted up a
// steep slope as high as its hip — threw that x hundreds of px out, and
// the legs' mesh spread across the screen in a long white stripe.
//
const BONE_PAST = 1.5
const MIN_REACH = 2
const EPS = 1e-6
const STAND_MIN_LEN = 6
const STAND_FOLD_LEN = 3
const STAND_SINK_MAX = 14
const STAND_SPLAY = 3
const STAND_KNEE_SHARE = 0.04
//
// In the air his knees show AIR_KNEE_SHARE of their bend: tucked up his legs are short and
// round, as they are painted.
//
const AIR_KNEE_SHARE = 0.12
//
// Turning side on he steps from foot to foot: a foot goes up by STEP_LIFT px,
// his body down by STEP_DIP over the other one — the less the nearer he is to
// facing the player: turned back to him, he must not rise at the very end.
//
const STEP_LIFT = 2.6
const STEP_DIP = 0.8
//
// A leg he shakes: its foot goes up and out to its side by so much at the most.
//
const SHAKEN = { lift: 5.5, out: 3 }
//
// Kicking in the water he hangs in, facing the player: his legs tread it by turns,
// HZ times a second, each drawn up by `up` px and let down again, its foot swinging
// `out` px out to its side as it comes up and `in` px under him as it goes down, the
// knee bent out by `knee` of the bones' own bend.
//
const KICK = { hz: 2.2, up: 7, out: 4.5, in: 1.5, knee: 0.7 }
//
// Squatting he lets his body down till its bottom is CROUCH_OVER px over the
// ground under it (its mean height CROUCH_AT px off his middle; CROUCH_FLAT px
// down with none there), CROUCH_MOST px at the most, both feet staying on it
// CROUCH_SPREAD px farther out from under their hips, his knees bent out to
// their sides (CROUCH_KNEE of the bones' own bend). Each foot stands on the
// ground where it has come to, one lower than the other on uneven soil: he sits
// down on the higher one (no lower than its hip), the other reaches down to its
// own. A foot that would come out over an edge stays where it stood.
// The foot up a slope is not set out into it, nor its knee: that leg stuck out of him sideways as a
// stump. The steeper the ground rises to its side (over UPHILL.look px; UPHILL.full px up a px: all of it) the
// more it stands straight under its hip, short, at least UPHILL.long px of it; so it does by how much higher than the other foot it stands.
//
const CROUCH_OVER = 4
const CROUCH_AT = [-9, 0, 9]
const CROUCH_FLAT = HeroPicture.FEET_Y - HeroPicture.BODY_BOTTOM_Y
const CROUCH_MOST = 16
const CROUCH_SPREAD = 3
const CROUCH_KNEE = 1
//
// His knee comes out no farther than its foot has (KNEE_PAST px over it at the most): over an edge or down a slope the foot stays right under
// its hip, and a knee bent out of that leg stood off it as a hook.
//
const KNEE_PAST = 0.3
const UPHILL = { look: 8, full: 0.6, long: 5 }
//
// Gait, one cycle per RUN_CYCLE_SEC, the legs half a cycle apart: a foot
// plants STRIDE/2 ahead of its hip, slides back along the surface for the
// STANCE_SHARE of the cycle to STRIDE/2 behind it, then lifts up to LIFT
// and swings forward — never so high that the foot's top comes within
// FOOT_CLEAR px of the body's bottom contour (a foot kicked up behind would
// poke out past the body's rounded back corner). The body bobs BOB px round its standing height (half
// up, half down) each step, so on stopping it settles where it ran.
//
export const RUN_CYCLE_SEC = 0.2667
const STRIDE = 14
const LIFT = 5
const FOOT_CLEAR = 1
//
// A foot that finds no ground under its hip looks again from this far over
// it: up a steep slope the soil ahead lies higher than the hip, the ray
// started inside it, and the leg hung down into the soil. The body's height
// is still worked out from the ground under the hips alone.
//
const GROUND_LOOK_UP = 16
const STANCE_SHARE = 0.5
const BOB = 1.5
const HALF = HeroPicture.FRAME_SIZE / 2
//
// For surfaces built for the feet: how high a leg's top (where it joins the
// body) stands over the feet line.
//
export const LEG_TOP_HEIGHT = HeroPicture.FEET_Y - Math.min(...HeroPicture.RUN_HIP_POINTS.map(hip => hip.y))
//
// The body follows the surface under the planted feet: it moves by the mean
// height of their surfaces against the hitbox's ground line — up by as much
// as anything built for the feet can stand (LEG_TOP_HEIGHT and
// SURFACE_RISE_SLACK px), down by at most SURFACE_SINK_MAX px — easing there
// at SURFACE_SHIFT_RATE per second. A ray looks RAY_DEPTH px down from the
// hip; with nothing under a foot it hangs at full reach.
//
const SURFACE_RISE_SLACK = 2
const SURFACE_RISE_MAX = LEG_TOP_HEIGHT + SURFACE_RISE_SLACK
const SURFACE_SINK_MAX = 6
export const SURFACE_SHIFT_RATE = 14
export const RAY_DEPTH = REACH + FOOT_R + 24
const FAR_LEG = 0
const NEAR_LEG = 1
//
// A mesh cell's two triangles take QUAD_INDICES indices.
//
const QUAD_INDICES = 6
//
// Legs that lie within UNSEEN (px, deg) of how the mesh was last shaded are not shaded again: standing, his breath
// moves him by less from frame to frame.
//
const UNSEEN = 0.02
//
// On ground that rocks (the lily pads) his legs shift against his body by a hair every frame. As one with it
// (hero-skin.js) they are shaded for where they lie against his body: the mesh goes along with it (drawLayer) and
// is shaded anew only once a joint is LEG_UNSEEN px off, or the body leans LEAN_UNSEEN deg otherwise.
//
const LEG_UNSEEN = 0.1
const LEAN_UNSEEN = 0.1

/**
 * Creates one hero's legs (pose state and shaded mesh): a running pair by
 * default, a standing pair under the idle body with opts.standing.
 * @param {Object} k - Kaplay instance
 * @param {{join: Object, body: Object, columns: Array<Object>}|null} tones - Body colours from sampleBodyTones()
 * @param {Object} [opts]
 * @param {boolean} [opts.standing=false] - Legs of the idle body (both near ones)
 * @param {boolean} [opts.air=false] - Legs of the body in the air (both near ones too)
 * @returns {Object} Legs inst
 */
export function create(k, tones, opts = {}) {
  const air = Boolean(opts.air)
  const standing = Boolean(opts.standing) || air
  const hips = air ? HeroPicture.AIR_HIP_POINTS : standing ? HeroPicture.IDLE_HIP_POINTS : HeroPicture.RUN_HIP_POINTS
  return {
    k,
    standing,
    cells: standing && !air ? 'standing' : 'running',
    hips,
    colors: legColors(tones, standing),
    tones: tones?.columns ?? null,
    mesh: { x0: 0, y0: 0, cell: 1, cells: 'running', isMoving: false, body: null, bodyX: 0, bodyTop: 0, shift: k.vec2(), cols: 0, rows: 0, size: 0, layers: [newLayer(0), newLayer(0)], slot: new Int32Array(0), pose: new Float64Array(hips.length * POSE_PER_LEG + POSE_BODY).fill(NaN) },
    at: { x: 0, y: 0, cap: 0, side: 0 },
    px: [{ r: 0, g: 0, b: 0, a: 0 }, { r: 0, g: 0, b: 0, a: 0 }],
    clipL: -Infinity,
    clipR: Infinity,
    silhouette: tones?.silhouette ?? null,
    ownBody: tones,
    body: tones,
    skin: HeroSkin.create(),
    isSkinned: false,
    lean: 0,
    near: NEAR_LEG,
    grey: standing ? 0 : 1,
    skinCfg: null,
    bodyX: 0,
    bodyTop: 0,
    facing: 1,
    legs: hips.map(() => legShape(standing)),
    bodyDy: 0,
    shift: 0,
    ground: [],
    lift: []
  }
}

/**
 * A body's colours by a near leg, its line's colour and its silhouette,
 * from the finished (graded) bake:
 * join — the mean of the body's row right above where the legs' fills start
 * (TONE_SAMPLE_ROW px up from the bottom contour; the veil takes it, so a
 * fill carries the body on without a step — the body darkens fast towards
 * its bottom outline); columns — the body's tone over that in each column
 * of the bake (the legs take it: from TONE_ROWS px over the hip); body — the mean of the body's lit lower part above
 * that shading (BODY_SAMPLE_TOP..BODY_SAMPLE_BOTTOM px up), the near leg's
 * own colour; line — the mean of the body's outermost solid pixel down its
 * left side (its back, or a flank), LINE_SAMPLE_FROM..LINE_SAMPLE_TO of
 * the way down its rows: the colour of its outline, the near leg's too.
 * @param {HTMLCanvasElement} canvas - Run or idle body bake, FRAME_SIZE square
 * @param {{x: number, y: number}} [hip] - The hip to sample by (the run body's near hip)
 * @returns {{join: {r: number, g: number, b: number}, columns: Array<{r: number, g: number, b: number}>, body: {r: number, g: number, b: number}, line: {r: number, g: number, b: number}|null, silhouette: Array<{left: number, right: number}|null>, edge: Object}} `edge`: the picture's own at its bottom (HeroSkin.noteEdge)
 */
export function sampleBodyTones(canvas, hip = HeroPicture.RUN_HIP_POINTS[NEAR_LEG]) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const silhouette = sampleSilhouette(px, canvas.width, canvas.height)
  return {
    join: meanColor(ctx, hip.x - TONE_SAMPLE_HALF_W, hip.y - TONE_SAMPLE_ROW, TONE_SAMPLE_HALF_W * 2 + 1, 1),
    columns: columnTones(ctx, silhouette, Math.round(hip.y)),
    body: meanColor(ctx, hip.x - BODY_SAMPLE_HALF_W, hip.y - BODY_SAMPLE_TOP, BODY_SAMPLE_HALF_W * 2 + 1, BODY_SAMPLE_TOP - BODY_SAMPLE_BOTTOM + 1),
    line: lineColor(px, canvas.width, silhouette),
    silhouette,
    edge: HeroSkin.noteEdge(px)
  }
}

/**
 * Poses the legs for a running hero: feet on the surfaces under them, the
 * body bobbing and following those surfaces, knees solved by IK.
 * @param {Object} inst - Legs inst
 * @param {Object} cfg
 * @param {number} cfg.x - Hero centre X (world)
 * @param {number} cfg.y - Hero centre Y (world, hitbox position)
 * @param {number} cfg.facing - 1 right, -1 left
 * @param {number} cfg.phase - Gait phase 0..1
 * @param {function(number, number): (number|null)} cfg.groundAt - Surface Y under (x, from y), null when none
 * @param {number} cfg.dt - Seconds since the last pose (0 snaps the body to its surface height)
 * @param {number} [cfg.sink=0] - How far down the body is let over its legs (px)
 */
export function pose(inst, cfg) {
  const { x, y, facing, phase, groundAt, dt, sink = 0 } = cfg
  const flatGround = y + HeroPicture.FEET_Y - HALF
  const count = inst.hips.length
  let sum = 0
  let planted = 0
  inst.hips.forEach((hip, i) => {
    const gait = legGait(phase + i / count)
    const leg = inst.legs[i]
    leg.fx = x + (hip.x - HALF + gait.ahead) * facing
    const ground = groundAt(leg.fx, y + hip.y - HALF)
    inst.ground[i] = ground
    inst.lift[i] = gait.lift
    if (!gait.stance || ground === null) return
    sum += ground - flatGround
    planted++
  })
  const target = planted ? clampShift(sum / planted) : 0
  inst.shift = dt > 0 ? inst.shift + (target - inst.shift) * Math.min(1, dt * SURFACE_SHIFT_RATE) : target
  inst.bodyDy = inst.shift + sink + BOB * 0.5 * Math.cos(phase * Math.PI * 2 * count)
  inst.bodyX = x
  inst.bodyTop = y + inst.bodyDy - HALF
  inst.facing = facing
  inst.hips.forEach((hip, i) => {
    const leg = inst.legs[i]
    leg.hx = x + (hip.x - HALF) * facing
    leg.hy = y + hip.y - HALF - HIP_TUCK + inst.bodyDy
    const ground = inst.ground[i] ?? groundOver(groundAt, leg.fx, y + hip.y - HALF)
    const footR = legR(inst, i)
    const lifted = ground === null ? leg.hy + REACH : ground - footR - inst.lift[i]
    const footY = ground === null ? lifted : Math.max(leg.hy, lifted, Math.min(ground - footR, leg.hy + HIP_TUCK + footR + FOOT_CLEAR))
    solveKnee(leg, leg.fx, footY, facing)
    layJoin(leg)
  })
}

/**
 * Poses the legs of a hero in the air (hero-air.js), each foot where it is told.
 * @param {Object} inst - Legs inst (create's `air`)
 * @param {Object} cfg
 * @param {number} cfg.x - Hero centre X (world)
 * @param {number} cfg.y - Hero centre Y (world, hitbox position)
 * @param {number} cfg.facing - 1 right, -1 left
 * @param {number} cfg.bodyDy - How far down the body is moved
 * @param {number} cfg.lean - Deg it leans the way he faces
 * @param {Array<{up: number, ahead: number}>} cfg.feet - Each foot: how far over the ground line of a hero standing there, how far ahead of its hip
 */
export function poseAir(inst, { x, y, facing, bodyDy, lean, feet }) {
  const turn = lean * facing * Math.PI / 180
  const pivotY = y + bodyDy + HeroSkin.LEAN_PIVOT_Y
  inst.bodyDy = bodyDy
  inst.bodyX = x
  inst.bodyTop = y + bodyDy - HALF
  inst.facing = facing
  inst.lean = lean * facing
  inst.hips.forEach((hip, i) => {
    const leg = inst.legs[i]
    const dx = (hip.x - HALF) * facing
    const dy = hip.y - HALF - HIP_TUCK - HeroSkin.LEAN_PIVOT_Y
    leg.hx = x + Math.cos(turn) * dx - Math.sin(turn) * dy
    leg.hy = pivotY + Math.sin(turn) * dx + Math.cos(turn) * dy
    const footY = y + HeroPicture.FEET_Y - HALF - feet[i].up - FOOT_R
    solveKnee(leg, leg.hx + feet[i].ahead * facing, Math.max(leg.hy + HIP_TUCK, footY), facing, AIR_KNEE_SHARE)
    layJoin(leg)
  })
}

/**
 * Where the feet of a running or a standing pair are now, the hind one first.
 * @param {Object} inst - Legs inst
 * @param {number} x - Hero centre X (world)
 * @param {number} y - Hero centre Y (world)
 * @param {number} facing - 1 right, -1 left
 * @returns {Array<{up: number, x: number}>} How far over the ground line of a hero standing there, how far ahead of his middle
 */
export function feetNow(inst, x, y, facing) {
  return inst.legs.map((leg, i) => ({ up: y + HeroPicture.FEET_Y - HALF - leg.fy - legR(inst, i), x: (leg.fx - x) * facing })).sort((a, b) => a.x - b.x)
}

/**
 * Poses a standing pair under the idle body: each foot right under its hip
 * on its own surface, the body at their mean height within what both legs
 * can bridge, each knee bowed outwards by IK.
 * @param {Object} inst - Legs inst (standing)
 * @param {Object} cfg
 * @param {number} cfg.x - Hero centre X (world)
 * @param {number} cfg.y - Hero centre Y (world, hitbox position)
 * @param {function(number, number): (number|null)} cfg.groundAt - Surface Y under (x, from y), null when none
 * @param {number} cfg.dt - Seconds since the last pose (0 snaps the body to its height)
 * @param {number} [cfg.facing=1] - -1: the body is drawn mirrored
 * @param {number} [cfg.lean=0] - Deg the body leans round its join with the legs
 * @param {number} [cfg.crouch=0] - Squatting: how far down (0 … 1)
 * @param {{share: number, facing: number, feet: Array<number>, steps: Array<{share: number, lift: number}>, body: Object|null}|null} [cfg.turn] - Turned side on: how far (0 … 1), which way, how far ahead of their hips the feet stand then, how far round each foot has stepped and how high it is (the one on the side he turns to first), the body picture's sampleBodyTones()
 * @param {{leg: number, lift: number, out: number}|null} [cfg.shake] - The leg he shakes: how high its foot is and how far out (0 … 1)
 * @param {number|null} [cfg.kickAt] - He hangs in water and kicks (KICK): how long he has (s)
 */
export function poseStand(inst, cfg) {
  const { x, y, groundAt, dt } = cfg
  const flatGround = y + HeroPicture.FEET_Y - HALF
  let sum = 0
  let planted = 0
  let low = -Infinity
  let high = Infinity
  let fold = Infinity
  let hangs = false
  inst.hips.forEach((hip, i) => {
    const leg = inst.legs[i]
    leg.fx = x + hipDx(hip, i, cfg.turn, stepOf(cfg.turn, i)?.share)
    const ground = groundAt(leg.fx, y + hip.y - HALF)
    inst.ground[i] = ground
    hangs = hangs || ground === null
    if (ground === null) return
    const span = spanOf(hip, y, ground)
    low = Math.max(low, span - REACH)
    high = Math.min(high, span - STAND_MIN_LEN)
    fold = Math.min(fold, span - STAND_FOLD_LEN)
    sum += ground - flatGround
    planted++
  })
  const mean = planted ? sum / planted : 0
  const stand = clampShift(low > high ? high : Math.max(low, Math.min(high, mean)))
  const reached = low > stand && low <= fold ? Math.min(low, STAND_SINK_MAX) : stand
  const target = planted && (hangs || low > fold) ? Math.min(fold, STAND_SINK_MAX) : reached
  inst.shift = dt > 0 ? inst.shift + (target - inst.shift) * Math.min(1, dt * SURFACE_SHIFT_RATE) : target
  const body = cfg.turn?.body ?? inst.ownBody
  inst.body = body
  inst.lean = cfg.lean ?? 0
  inst.near = cfg.turn?.facing > 0 ? FAR_LEG : NEAR_LEG
  inst.grey = cfg.turn?.share ?? 0
  inst.tones = body?.columns ?? null
  inst.silhouette = body?.silhouette ?? null
  const crouch = cfg.crouch ?? 0
  inst.bodyDy = inst.shift + (crouch > 0 ? crouch * crouchSink(inst, x, y, groundAt) : 0) + dipOf(cfg.turn)
  inst.bodyX = x
  inst.bodyTop = y + inst.bodyDy - HALF
  inst.facing = cfg.facing ?? 1
  inst.hips.forEach((hip, i) => {
    const leg = inst.legs[i]
    const side = Math.sign(hip.x - HALF) || 1
    leg.hx = x + hipDx(hip, i, cfg.turn)
    leg.hy = y + hip.y - HALF - HIP_TUCK + inst.bodyDy
    if (Number.isFinite(cfg.kickAt)) {
      kickLeg(leg, i, side, cfg.kickAt)
      layJoin(leg)
      return
    }
    const ground = inst.ground[i] ?? groundOver(groundAt, leg.fx, y + hip.y - HALF)
    const shake = cfg.shake?.leg === i ? cfg.shake : null
    const lift = (stepOf(cfg.turn, i)?.lift ?? 0) * STEP_LIFT + (shake?.lift ?? 0) * SHAKEN.lift
    const footY = ground === null ? leg.hy + REACH : Math.max(leg.hy, ground - legR(inst, i) - lift)
    const out = side * splayOf(footY + lift - leg.hy)
    if (crouch > 0) {
      const free = 1 - uphillOf(inst, i, groundAt, leg.fx, side, y + hip.y - HALF) * crouch
      const spot = seatOf(groundAt, leg.fx, (out + side * CROUCH_SPREAD * crouch) * free, y + hip.y - HALF, leg.hy + REACH + legR(inst, i))
      leg.fx = spot.x
      const seatY = spot.ground === null ? footY : Math.max(leg.hy, spot.ground - legR(inst, i) - lift)
      solveKnee(leg, leg.fx, seatY, side, STAND_KNEE_SHARE + (CROUCH_KNEE - STAND_KNEE_SHARE) * crouch * free)
      holdKnee(leg, side)
    } else {
      leg.fx += out + side * (shake?.out ?? 0) * SHAKEN.out
      const way = cfg.turn ? side + (cfg.turn.facing - side) * cfg.turn.share : side
      solveKnee(leg, leg.fx, footY, Math.sign(way) || side, STAND_KNEE_SHARE * Math.abs(way))
    }
    layJoin(leg)
  })
}

/**
 * A place up a standing leg from its sole.
 * @param {Object} inst - Legs inst (standing)
 * @param {number} i - Which leg
 * @param {number} up - 0 its sole … 1 its knee
 * @param {{x: number, y: number}} out - Written: world px
 * @returns {{x: number, y: number}} `out`
 */
export function spotUpLeg(inst, i, up, out) {
  const { fx, fy, kx, ky } = inst.legs[i]
  const sole = fy + legR(inst, i)
  out.x = fx + (kx - fx) * up
  out.y = sole + (ky - sole) * up
  return out
}

/**
 * A place on a leg however it is posed: on its outline or within it.
 * @param {Object} inst - Legs inst
 * @param {number} i - Which leg
 * @param {number} up - 0 its sole … 1 its hip
 * @param {number} across - -1 its left side … 1 its right side
 * @param {number} inset - How far in from its outline it keeps (px)
 * @param {{x: number, y: number}} out - Written: world px
 * @returns {{x: number, y: number}} `out`
 */
export function spotOnLeg(inst, i, up, across, inset, out) {
  const { hx, hy, kx, ky, fx, fy } = inst.legs[i]
  const r = legR(inst, i)
  const isShin = up < 0.5
  const share = isShin ? up * 2 : up * 2 - 1
  const fromX = isShin ? fx : kx
  const fromY = isShin ? fy + r - inset : ky
  const dx = (isShin ? kx : hx) - fromX
  const dy = (isShin ? ky : hy) - fromY
  const off = across * (r - inset) / Math.max(EPS, Math.hypot(dx, dy))
  out.x = fromX + dx * share - dy * off
  out.y = fromY + dy * share + dx * off
  return out
}

/**
 * Where the legs' bones lie now (world px), for a look laid over them
 * (Hero's: the cave's mud): each leg's hip, knee and foot in turn (the far
 * leg first), into `out` (as many points).
 * @param {Object} inst - Legs inst
 * @param {Array<{x: number, y: number}>} out - Written
 */
export function bonesInto(inst, out) {
  inst.legs.forEach((leg, i) => {
    out[i * 3].x = leg.hx
    out[i * 3].y = leg.hy
    out[i * 3 + 1].x = leg.kx
    out[i * 3 + 1].y = leg.ky
    out[i * 3 + 2].x = leg.fx
    out[i * 3 + 2].y = leg.fy
  })
}

/**
 * How far a standing body moves onto the surface: the same measure a running
 * body takes, with both feet planted right under their hips.
 * @param {number} x - Hitbox centre X
 * @param {number} y - Hitbox centre Y
 * @param {number} facing - 1 right, -1 left
 * @param {function(number, number): (number|null)} groundAt - Surface Y under (x, from y), null when none
 * @returns {number} Shift in px (up is negative)
 */
export function standShift(x, y, facing, groundAt) {
  const flatGround = y + HeroPicture.FEET_Y - HALF
  let sum = 0
  let planted = 0
  HeroPicture.RUN_HIP_POINTS.forEach(hip => {
    const ground = groundAt(x + (hip.x - HALF) * facing, y + hip.y - HALF)
    if (ground === null) return
    sum += ground - flatGround
    planted++
  })
  return planted ? clampShift(sum / planted) : 0
}

/**
 * Draws what goes under the body: both legs' contours, the body's own soft
 * line all round them (world space).
 * @param {Object} inst - Legs inst
 * @param {number} [opacity=1] - Shared opacity
 * @param {{shader: string, uniform: Object}|null} [look=null] - A look laid over them (a shader and its uniforms)
 */
export function drawBehind(inst, opacity = 1, look = null) {
  drawLayer(inst, BEHIND, opacity, look)
}

/**
 * Draws the legs over the run body (world space): the far leg's fill, the
 * near leg's contour again where it lies over the far leg, then the near
 * leg's fill. Nothing of a fill shows above its start level, just above the
 * body's bottom contour; the near leg's contour over the far leg starts
 * only below its fillet, where the fills have turned from the body's tone
 * to the legs' own — higher up it would read as a line into the body.
 * @param {Object} inst - Legs inst
 * @param {number} [opacity=1] - Shared opacity
 * @param {{shader: string, uniform: Object}|null} [look=null] - A look laid over them (a shader and its uniforms)
 */
export function drawFront(inst, opacity = 1, look = null) {
  drawLayer(inst, FRONT, opacity, look)
}

/**
 * Has the legs drawn as one with the body's bottom (hero-skin.js), the
 * body's picture then drawn down to HeroSkin.CUT_ROW only — or as legs apart
 * from it, under and over a body whole or bent out of shape.
 * @param {Object} inst - Legs inst
 * @param {boolean} on - As one
 * @returns {boolean} Whether they are: not before the body's bake is sampled
 */
export function setSkinned(inst, on) {
  inst.isSkinned = on && Boolean(inst.body)
  return inst.isSkinned
}
//
// One leg's pose state, and how far over the body's bottom contour its fill
// starts (`cover`: a running body's rounded corners rise higher).
//
function legShape(standing) {
  return {
    hx: 0, hy: 0, kx: 0, ky: 0, fx: 0, fy: 0,
    startY: 0, ex: 0, ey: 0,
    x1: 0, x2: 0, y1: 0, y2: 0,
    cover: standing ? CONTOUR_COVER : RUN_COVER
  }
}
//
// A leg treading water (see KICK): drawn up slower than it is thrust down.
//
function kickLeg(leg, i, side, at) {
  const turn = (at * KICK.hz + i / 2) * Math.PI * 2
  const up = (1 - Math.cos(turn + Math.sin(turn) / 2)) / 2
  const footX = leg.hx + side * (KICK.out * up - KICK.in * (1 - up))
  solveKnee(leg, footX, leg.hy + REACH - KICK.up * up, side, KICK.knee)
}
function clampShift(shift) {
  return Math.max(-SURFACE_RISE_MAX, Math.min(SURFACE_SINK_MAX, shift))
}
//
// How far a standing foot's middle is under its hip, the body unshifted.
//
function spanOf(hip, y, ground) {
  return ground - FOOT_R - (y + hip.y - HALF - HIP_TUCK)
}
//
// The ground for a foot that found none under its hip (see GROUND_LOOK_UP);
// null when there is none there either.
//
function groundOver(groundAt, x, hipY) {
  return groundAt(x, hipY - GROUND_LOOK_UP)
}
//
// How far out a standing foot is set from under its hip (see STAND_SPLAY):
// none down to STAND_MIN_LEN, all of it folded to STAND_FOLD_LEN.
//
function splayOf(long) {
  return STAND_SPLAY * Math.max(0, Math.min(1, (STAND_MIN_LEN - long) / (STAND_MIN_LEN - STAND_FOLD_LEN)))
}
//
// Where a leg is in the gait at a phase: on the surface sliding back
// (stance) or lifted swinging forward with eased speed.
//
function legGait(phase) {
  const p = phase - Math.floor(phase)
  if (p < STANCE_SHARE) return { stance: true, ahead: STRIDE * (0.5 - p / STANCE_SHARE), lift: 0 }
  const u = (p - STANCE_SHARE) / (1 - STANCE_SHARE)
  const eased = u * u * (3 - 2 * u)
  return { stance: false, ahead: STRIDE * (eased - 0.5), lift: LIFT * Math.sin(Math.PI * u) }
}
//
// A standing leg's hip off the body's middle — turning, on its way to where
// the side-on body has that leg's (the one on the side he turns to: the
// near leg's): how far on it, `share`, as far as he has turned; a foot's own is
// as far as it has stepped.
//
function hipDx(hip, i, turn, share = turn?.share) {
  const dx = hip.x - HALF
  if (!turn) return dx
  const at = turn.facing > 0 ? i : HeroPicture.RUN_HIP_POINTS.length - 1 - i
  return dx + ((HeroPicture.RUN_HIP_POINTS[at].x - HALF + turn.feet[at]) * turn.facing - dx) * share
}
//
// Half a leg's width, its line in it: the far one's less, as far as he is
// turned side on (see FAR_THINNER).
//
function legR(inst, i) {
  return i === inst.near ? FOOT_R : FOOT_R - FAR_THINNER * inst.grey
}
//
// The step a standing leg's foot makes in a turn (HeroGesture's: the foot on
// the side he turns to first); undefined with no turn.
//
function stepOf(turn, i) {
  return turn?.steps[turn.facing > 0 ? turn.steps.length - 1 - i : i]
}
function dipOf(turn) {
  return turn ? Math.max(...turn.steps.map(step => step.lift)) * STEP_DIP * turn.share : 0
}
//
// How far his body goes down as he squats (see CROUCH_OVER).
//
function crouchSink(inst, x, y, groundAt) {
  const bottomY = y + HeroPicture.BODY_BOTTOM_Y - HALF + inst.shift
  let sum = 0
  let found = 0
  CROUCH_AT.forEach(dx => {
    const ground = groundAt(x + dx, bottomY) ?? groundOver(groundAt, x + dx, bottomY)
    if (ground === null) return
    sum += ground - bottomY
    found++
  })
  const down = Math.min(CROUCH_MOST, (found ? sum / found : CROUCH_FLAT) - CROUCH_OVER)
  return Math.max(0, inst.hips.reduce((most, hip, i) => Math.min(most, foldOf(inst, i, hip, y, groundAt)), down))
}
//
// How far his body can go down till a leg's foot, set out to its side, is as
// high as its hip (up a slope: so far under it, see UPHILL).
//
function foldOf(inst, i, hip, y, groundAt) {
  const side = Math.sign(hip.x - HALF) || 1
  const hipY = y + hip.y - HALF
  const uphill = uphillOf(inst, i, groundAt, inst.legs[i].fx, side, hipY)
  const { ground } = seatOf(groundAt, inst.legs[i].fx, side * (STAND_SPLAY + CROUCH_SPREAD) * (1 - uphill), hipY, Infinity)
  return ground === null ? Infinity : ground - legR(inst, i) - UPHILL.long * uphill - (hipY - HIP_TUCK + inst.shift)
}
//
// How steep the ground rises to a foot's own side, by it or up to it from the other foot (0 … 1, see UPHILL).
//
function uphillOf(inst, i, groundAt, x, side, hipY) {
  const here = slopeAt(groundAt, x, hipY)
  const there = slopeAt(groundAt, x + side * UPHILL.look, hipY)
  const aside = here === null || there === null ? 0 : (here - there) / UPHILL.look
  return Math.max(0, Math.min(1, Math.max(aside, riseBetween(inst, i)) / UPHILL.full))
}
//
// How steep it is up to a foot from the other one (one that hangs over an edge: as steep as can be).
//
function riseBetween({ ground, hips }, i) {
  const other = ground[1 - i]
  if (ground[i] === null) return 0
  return other === null ? UPHILL.full : (other - ground[i]) / Math.abs(hips[1 - i].x - hips[i].x)
}
//
// The ground by a foot up a slope, looked for from still higher where the soil reaches over that too.
//
function slopeAt(groundAt, x, hipY) {
  return groundOver(groundAt, x, hipY) ?? groundOver(groundAt, x, hipY - GROUND_LOOK_UP)
}
//
// Where a squatting foot stands, `out` px aside from `x`, and the ground there
// — at `x` still with none there, or it lower than `lowest` (an edge).
//
function seatOf(groundAt, x, out, hipY, lowest) {
  const ground = groundOver(groundAt, x + out, hipY)
  if (ground !== null && ground <= lowest) return { x: x + out, ground }
  return { x, ground: groundAt(x, hipY) ?? groundOver(groundAt, x, hipY) }
}
//
// Two-bone IK: the foot pulled within reach of the hip, the knee off the
// hip–foot line towards the facing side (running legs bend forward,
// standing ones outwards by bendShare of the bend), never up in the join
// with the body.
//
function solveKnee(leg, footX, footY, facing, bendShare = 1) {
  let dx = footX - leg.hx
  let dy = footY - leg.hy
  let d = Math.hypot(dx, dy)
  if (d < MIN_REACH) {
    dx = 0
    dy = MIN_REACH
    d = MIN_REACH
  }
  const reach = Math.min(d, REACH)
  const ux = dx / d
  const uy = dy / d
  leg.fx = leg.hx + ux * reach
  leg.fy = leg.hy + uy * reach
  const side = -uy * facing >= 0 ? 1 : -1
  const midY = leg.hy + uy * reach / 2
  const rise = ux * side
  const minKneeY = fillStartY(leg) + FLARE_LEN
  const bend = kneeBend(reach, rise, midY, minKneeY) * bendShare
  leg.kx = leg.hx + ux * reach / 2 - uy * bend * side
  leg.ky = midY + rise * bend
}
//
// A squatting leg's knee brought back towards the line from its hip to its foot till it is no farther out than the foot (see KNEE_PAST).
//
function holdKnee(leg, side) {
  const footOut = side * (leg.fx - leg.hx)
  const kneeOut = side * (leg.kx - leg.hx)
  const most = Math.max(0, footOut) + KNEE_PAST
  if (kneeOut <= most) return
  const midX = (leg.hx + leg.fx) / 2
  const midY = (leg.hy + leg.fy) / 2
  const midOut = footOut / 2
  const share = (most - midOut) / (kneeOut - midOut)
  leg.kx = midX + (leg.kx - midX) * share
  leg.ky = midY + (leg.ky - midY) * share
}
//
// How far the knee sits off the hip–foot line: the bones' full bend, eased
// back where it would lift the knee above minKneeY (a fillet's length under
// the fill's start) — a folded leg never pokes its knee up into the body or
// into the join, where the fill is still turning from the body's tone.
//
function kneeBend(reach, rise, midY, minKneeY) {
  const bend = Math.sqrt(Math.max(0, BONE_LEN * BONE_LEN - reach * reach / 4))
  if (rise >= 0 || midY + rise * bend >= minKneeY) return bend
  return Math.max(0, (midY - minKneeY) / -rise)
}
//
// The level the near leg's fill starts at: its `cover` px above the body's
// bottom contour (which runs HIP_TUCK below the hip).
//
function fillStartY(leg) {
  return leg.hy + HIP_TUCK - leg.cover
}
//
// One layer of the legs' shaded mesh (BEHIND the body, or in FRONT of it)
// in one draw. Both layers are shaded and laid out as vertices together,
// and only when the legs have moved: a hero standing still draws the
// vertices he has. A shared opacity under 1 goes into a copy of their
// opacities (the engine takes a vertex's own opacity as it is) — and what
// of the legs lies over or under the body (above where their fills start,
// FADE_CUT px on: the veil blending them into it, the far leg behind it)
// fades out sooner than the rest, gone by FADE_BARE: the hero faded (his
// blink after a death), body and legs lay over each other half seen
// through, and where they did he was lighter — a pale band across the
// legs' tops.
//
function drawLayer(inst, layer, opacity, look) {
  layer === BEHIND ? shadeAnew(inst) : hasMoved(inst) && shadeMesh(inst)
  const shape = inst.mesh.layers[layer].shape
  if (!shape.indices.length) return
  opacity < 1 && fadeShape(inst, shape, opacity)
  inst.k.pushTransform()
  inst.k.pushTranslate(inst.mesh.shift.set(inst.bodyX - inst.mesh.bodyX, inst.bodyTop - inst.mesh.bodyTop))
  inst.k.drawPolygon({ pts: shape.pts, colors: shape.colors, indices: shape.indices, opacities: opacity < 1 ? shape.faded : shape.ops, shader: look?.shader, uniform: look?.uniform, kept: opacity < 1 ? undefined : shape.kept })
  inst.k.popTransform()
}
//
// Once a frame, as its first layer is drawn. A standing pair that moves frame after frame (he turns, scratches a leg) is
// shaded in a running one's bigger cells, less than half as many of them, and in its own the moment it comes to rest —
// on a screen that shows them (FINE_FROM).
//
function shadeAnew(inst) {
  const { mesh } = inst
  const moved = hasMoved(inst)
  const cells = inst.cells === 'standing' && !(moved && mesh.isMoving) && densityOf(inst.k) >= FINE_FROM ? 'standing' : 'running'
  mesh.isMoving = moved
  if (!moved && (mesh.cells === cells || !inst.isSkinned)) return
  mesh.cells = cells
  moved || notePose(inst, inst.bodyX, inst.bodyTop)
  shadeMesh(inst)
}
//
// Screen px a px of the world is drawn on.
//
function densityOf(k) {
  return k.canvas.width / k.width() * k.getCamScale().x
}
function fadeShape(inst, shape, opacity) {
  const cut = inst.isSkinned ? -Infinity : Math.max(inst.legs[0].startY, inst.legs[1].startY) + FADE_CUT
  const over = opacity * Math.max(0, (opacity - FADE_BARE) / (1 - FADE_BARE))
  shape.faded.length = shape.ops.length
  for (let i = 0; i < shape.ops.length; i++) shape.faded[i] = shape.ops[i] * (shape.pts[i].y < cut ? over : opacity)
}
//
// Whether the legs lie otherwise than the mesh was shaded for (their
// joints, the body's place and facing) by what can be seen; notes how they lie now, if so.
// As one with the body they are looked at from it, wherever it goes (LEG_UNSEEN).
//
function hasMoved(inst) {
  const { mesh, legs, isSkinned } = inst
  const { pose } = mesh
  const x = isSkinned ? inst.bodyX : 0
  const y = isSkinned ? inst.bodyTop : 0
  const least = isSkinned ? LEG_UNSEEN : UNSEEN
  let moved = mesh.body !== inst.body
  let n = 0
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]
    moved = isOff(pose[n++], leg.hx - x, least) || moved
    moved = isOff(pose[n++], leg.hy - y, least) || moved
    moved = isOff(pose[n++], leg.kx - x, least) || moved
    moved = isOff(pose[n++], leg.ky - y, least) || moved
    moved = isOff(pose[n++], leg.fx - x, least) || moved
    moved = isOff(pose[n++], leg.fy - y, least) || moved
  }
  moved = isOff(pose[n++], inst.bodyX - x, UNSEEN) || moved
  moved = isOff(pose[n++], inst.bodyTop - y, UNSEEN) || moved
  moved = isOff(pose[n++], inst.lean, isSkinned ? LEAN_UNSEEN : UNSEEN) || moved
  moved = isOff(pose[n++], inst.near, UNSEEN) || moved
  moved = isOff(pose[n++], inst.grey, UNSEEN) || moved
  moved = isOff(pose[n++], Number(isSkinned), UNSEEN) || moved
  moved = isOff(pose[n], inst.facing, UNSEEN) || moved
  moved && notePose(inst, x, y)
  return moved
}
function isOff(was, value, least) {
  return !(Math.abs(was - value) < least)
}
function notePose(inst, x, y) {
  const { mesh, legs } = inst
  const { pose } = mesh
  let n = 0
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]
    pose[n++] = leg.hx - x
    pose[n++] = leg.hy - y
    pose[n++] = leg.kx - x
    pose[n++] = leg.ky - y
    pose[n++] = leg.fx - x
    pose[n++] = leg.fy - y
  }
  pose[n++] = inst.bodyX - x
  pose[n++] = inst.bodyTop - y
  pose[n++] = inst.lean
  pose[n++] = inst.near
  pose[n++] = inst.grey
  pose[n++] = Number(inst.isSkinned)
  pose[n] = inst.facing
  mesh.body = inst.body
  mesh.bodyX = inst.bodyX
  mesh.bodyTop = inst.bodyTop
}
//
// Shades the mesh over the room the legs take: every point is given what
// each layer shows there (a row's points share the row's clip).
//
function shadeMesh(inst) {
  const mesh = inst.mesh
  const at = inst.at
  if (inst.isSkinned) {
    shadeSkin(inst)
    return
  }
  spanMesh(mesh, inst.legs)
  for (let j = 0; j < mesh.rows; j++) {
    at.y = mesh.y0 + j * mesh.cell
    clipRow(inst, at.y)
    for (let i = 0; i < mesh.cols; i++) {
      at.x = mesh.x0 + i * mesh.cell
      shadePoint(inst)
      keepPoint(mesh.layers[BEHIND], inst.px[BEHIND], j * mesh.cols + i)
      keepPoint(mesh.layers[FRONT], inst.px[FRONT], j * mesh.cols + i)
    }
  }
  const edge = inst.colors[NEAR_LEG].outline
  layShape(mesh, mesh.layers[FRONT], null, edge)
  layShape(mesh, mesh.layers[BEHIND], mesh.layers[FRONT], edge)
}
//
// The same of the body's bottom and the legs as one (hero-skin.js): one layer, the points clear
// of him passed over many at a time.
//
function shadeSkin(inst) {
  const { mesh, at, skin } = inst
  spanSkin(inst)
  const layer = mesh.layers[FRONT]
  const px = inst.px[FRONT]
  const size = mesh.cols * mesh.rows
  layer.r.fill(0, 0, size)
  layer.g.fill(0, 0, size)
  layer.b.fill(0, 0, size)
  layer.a.fill(0, 0, size)
  for (let j = 0; j < mesh.rows; j++) {
    at.y = mesh.y0 + j * mesh.cell
    for (let i = 0; i < mesh.cols; i++) {
      at.x = mesh.x0 + i * mesh.cell
      const clear = HeroSkin.shadePoint(skin, at, inst.skinCfg, px)
      clear > 0 ? i += clear : keepPoint(layer, px, j * mesh.cols + i)
    }
  }
  layShape(mesh, layer, null, inst.colors[NEAR_LEG].outline)
  emptyShape(mesh.layers[BEHIND].shape)
}
//
// A point of a layer taken from the point shaded, which is cleared for the
// next one.
//
function keepPoint(layer, px, n) {
  layer.r[n] = px.r
  layer.g[n] = px.g
  layer.b[n] = px.b
  layer.a[n] = px.a
  px.r = px.g = px.b = px.a = 0
}
//
// The mesh's room: each leg's own (its join from as high as a contour
// rises or its veil begins, its bones and foot, a contour's half width and MESH_PAD px round
// them — a point outside it has nothing of that leg) and the mesh's over
// both.
//
function spanMesh(mesh, legs) {
  let left = Infinity
  let right = -Infinity
  let top = Infinity
  let bottom = -Infinity
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]
    const rise = leg.startY - CONTOUR_RISE
    const wide = FOOT_R + FLARE
    leg.x1 = Math.min(boneXAt(leg, rise) - wide, boneXAt(leg, leg.startY) - wide, leg.kx - FOOT_R, leg.fx - FOOT_R) - MESH_PAD
    leg.x2 = Math.max(boneXAt(leg, rise) + wide, boneXAt(leg, leg.startY) + wide, leg.kx + FOOT_R, leg.fx + FOOT_R) + MESH_PAD
    leg.y1 = rise - MESH_PAD
    leg.y2 = Math.max(leg.ky, leg.fy) + FOOT_R + MESH_PAD
    left = Math.min(left, leg.x1)
    right = Math.max(right, leg.x2)
    top = Math.min(top, leg.y1)
    bottom = Math.max(bottom, leg.y2)
  }
  sizeMesh(mesh, left, top, right, bottom, 1)
}
//
// The mesh over the body's bottom and the legs as one (hero-skin.js), its cells
// SKIN_CELL px: the contour is all its own there, and stays even on a screen
// that shows it bigger (a pair's shaded anew every frame, running, in the air or turning, coarser: shadeAnew).
//
function spanSkin(inst) {
  const { skin, legs } = inst
  HeroSkin.lay(skin, { body: inst.body, legs, bodyX: inst.bodyX, bodyTop: inst.bodyTop, facing: inst.facing, lean: inst.lean, near: inst.near, grey: inst.grey, legR: FOOT_R, farR: legR(inst, 1 - inst.near) })
  const { cells } = inst.mesh
  inst.skinCfg ??= { legs, legR: FOOT_R, seam: 0, cell: 0, toneAt: columnTone.bind(null, inst), line: inst.colors[NEAR_LEG].outline, farCore: hexRgb(CFG.visual.colors.hero.legFar.core) }
  inst.skinCfg.seam = SKIN_SEAM[cells]
  inst.skinCfg.cell = SKIN_CELL[cells]
  sizeMesh(inst.mesh, skin.x1, skin.y1, skin.x2, skin.y2, SKIN_CELL[cells])
}
//
// The mesh laid over a room, its first point on a pixel's centre; its layers
// grow to hold it.
//
function sizeMesh(mesh, left, top, right, bottom, cell) {
  mesh.cell = cell
  mesh.x0 = Math.floor(left) + PIXEL_CENTER
  mesh.y0 = Math.floor(top) + PIXEL_CENTER
  mesh.cols = Math.ceil((right - mesh.x0) / cell) + 1
  mesh.rows = Math.ceil((bottom - mesh.y0) / cell) + 1
  const size = mesh.cols * mesh.rows
  if (mesh.size >= size) return
  mesh.size = size
  mesh.layers[BEHIND] = newLayer(size)
  mesh.layers[FRONT] = newLayer(size)
  mesh.slot = new Int32Array(size)
}
//
// A layer: its points' colours (times their opacity) and opacities, and
// its shape — the vertices it is drawn with (pts, colors, ops, indices;
// `spare` keeps every vertex and colour ever made, to be used again; `kept`:
// what the engine keeps of it while it stays as it is).
//
function newLayer(size) {
  return {
    r: new Float32Array(size),
    g: new Float32Array(size),
    b: new Float32Array(size),
    a: new Float32Array(size),
    shape: { pts: [], colors: [], ops: [], indices: [], faded: [], spare: [], n: 0, kept: { isNew: true } }
  }
}
//
// A layer's shape from its points: every cell with anything to show, its
// corners made vertices once (mesh.slot: a point's vertex in this shape)
// — but no cell all of whose corners the layer `over` it covers whole
// (the legs' contours behind the body under their own fills: that cell
// would never be seen).
//
function layShape(mesh, layer, over, edge) {
  const { cols, rows } = mesh
  const a = layer.a
  const shape = layer.shape
  const idx = shape.indices
  let m = 0
  shape.n = 0
  mesh.slot.fill(-1, 0, cols * rows)
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const n = j * cols + i
      if (a[n] <= 0 && a[n + 1] <= 0 && a[n + cols] <= 0 && a[n + cols + 1] <= 0) continue
      if (over && over.a[n] >= 1 && over.a[n + 1] >= 1 && over.a[n + cols] >= 1 && over.a[n + cols + 1] >= 1) continue
      const p0 = vertexAt(mesh, layer, n, edge)
      const p1 = vertexAt(mesh, layer, n + 1, edge)
      const p2 = vertexAt(mesh, layer, n + cols + 1, edge)
      const p3 = vertexAt(mesh, layer, n + cols, edge)
      idx[m] = p0
      idx[m + 1] = p1
      idx[m + 2] = p2
      idx[m + 3] = p0
      idx[m + 4] = p2
      idx[m + 5] = p3
      m += QUAD_INDICES
    }
  }
  cut(idx, m)
  cutVertices(shape)
  shape.kept.isNew = true
}
//
// A shape with nothing in it.
//
function emptyShape(shape) {
  shape.n = 0
  cut(shape.indices, 0)
  cutVertices(shape)
}
function cutVertices(shape) {
  cut(shape.pts, shape.n)
  cut(shape.colors, shape.n)
  cut(shape.ops, shape.n)
}
//
// An array cut to its first n items (written in place frame after frame:
// emptied and pushed anew it was made over every frame).
//
function cut(list, n) {
  list.length !== n && (list.length = n)
}
//
// A mesh point's vertex in its layer's shape: its place, colour and
// opacity; a clear point takes the colour left on it (see leaveTone), else
// the line's (`edge`), so nothing darkens on the way to it.
//
function vertexAt(mesh, layer, n, edge) {
  if (mesh.slot[n] >= 0) return mesh.slot[n]
  const shape = layer.shape
  const at = shape.n++
  const alpha = layer.a[n]
  const made = shape.spare[at] ?? (shape.spare[at] = { pt: { x: 0, y: 0 }, tint: { r: 0, g: 0, b: 0 } })
  made.pt.x = mesh.x0 + n % mesh.cols * mesh.cell
  made.pt.y = mesh.y0 + Math.floor(n / mesh.cols) * mesh.cell
  made.tint.r = alpha > 0 ? layer.r[n] / alpha : layer.r[n] || edge.r
  made.tint.g = alpha > 0 ? layer.g[n] / alpha : layer.g[n] || edge.g
  made.tint.b = alpha > 0 ? layer.b[n] / alpha : layer.b[n] || edge.b
  shape.pts[at] = made.pt
  shape.colors[at] = made.tint
  shape.ops[at] = alpha
  mesh.slot[n] = at
  return at
}
//
// What the legs show at the point, a leg measured only inside its own
// room. Behind the body: each leg's contour in the line's colour,
// risen CONTOUR_RISE px over its fill's start. Over the body:
// the far leg's fill, the near leg's contour below its fillet's end, the
// near leg's fill.
//
function shadePoint(inst) {
  const at = inst.at
  const far = inst.legs[FAR_LEG]
  const near = inst.legs[NEAR_LEG]
  reaches(far, at) && shadeLeg(inst, far, inst.colors[FAR_LEG], false)
  reaches(near, at) && shadeLeg(inst, near, inst.colors[NEAR_LEG], true)
  at.y < Math.max(far.startY, near.startY) && leaveTone(inst)
}
//
// A clear point beside a veil, on the body: its tone left on
// it. With the line's colour there the veil's edge showed as a dotted line.
//
function leaveTone(inst) {
  const px = inst.px[FRONT]
  const tone = px.a > 0 ? null : toneAt(inst, inst.at.x)
  if (!tone) return
  px.r = tone.r
  px.g = tone.g
  px.b = tone.b
}
function reaches(leg, at) {
  return at.x >= leg.x1 && at.x <= leg.x2 && at.y >= leg.y1 && at.y <= leg.y2
}
//
// One leg at the point: nothing where the point lies clear of its line;
// else its contour behind the body, over the body its contour again below
// its fillet's end if it is `ringed` (the same contour, unless it is
// risen behind), and its fill.
//
function shadeLeg(inst, leg, colors, ringed) {
  const at = inst.at
  const line = colors.outline
  measure(at, leg)
  if (Math.min(at.cap, at.side) - FOOT_R > HeroSkin.LINE_OUT) return
  const contour = HeroSkin.lineShare(-tubeGap(inst, leg, FOOT_R, leg.startY, false))
  const risen = HeroSkin.lineShare(-tubeGap(inst, leg, FOOT_R, leg.startY - CONTOUR_RISE, false))
  paint(inst.px[BEHIND], line.r, line.g, line.b, risen)
  ringed && paint(inst.px[FRONT], line.r, line.g, line.b, contour * cover(Math.max(leg.ey, leg.startY + RING_FROM) - at.y))
  paintFill(inst, leg, colors)
}
//
// A leg's fill at the point (measured): from its start level down, inside
// the body's silhouette while it runs within the body's rows (like the
// veil: where a leg's top reaches the body's rounded corner it would
// otherwise lie over the body's outline, or poke out past it), its colour
// the line's turning to the leg's own with its depth inside the outline —
// and to the body's tone as far as the veil lies on it: the veil, faded by
// height from FADE_IN px above the start, is one layer with the fill (two
// soft edges laid one over the other would let the fill's dark rim
// through between them); what of the veil reaches past the fill — above
// its start — is laid on its own.
//
function paintFill(inst, leg, colors) {
  const at = inst.at
  const { outline } = colors
  const tone = toneAt(inst, at.x) ?? colors.tone
  const core = inst.standing ? tone : colors.core
  const top = leg.startY - FADE_IN
  const held = leg.startY + leg.cover
  const fill = cover(Math.max(tubeGap(inst, leg, FILL_W / 2, leg.startY, true), leg.startY - at.y))
  const band = bandShare(at.y, top, leg.startY, held, held + BLEND_DEPTH)
  const veil = band > 0 ? cover(Math.max(tubeGap(inst, leg, LEG_W / 2, top, true), top - at.y)) * band : 0
  if (fill > 0) {
    const depth = FOOT_R - Math.min(at.cap, at.y <= leg.ey ? at.side : Infinity)
    const own = HeroSkin.ownShare(depth)
    const toned = Math.min(1, veil / fill)
    const r = outline.r + (core.r - outline.r) * own
    const g = outline.g + (core.g - outline.g) * own
    const b = outline.b + (core.b - outline.b) * own
    paint(inst.px[FRONT], r + (tone.r - r) * toned, g + (tone.g - g) * toned, b + (tone.b - b) * toned, fill)
  }
  veil > fill && paint(inst.px[FRONT], tone.r, tone.g, tone.b, (veil - fill) / (1 - fill))
}
//
// The body's own tone over the join at a world x, the body mirrored when
// it faces left; none till its bake is sampled.
//
function toneAt(inst, x) {
  if (!inst.tones) return null
  return columnTone(inst, (x - inst.bodyX) * inst.facing + HALF)
}
//
// The body's tone in a column of its frame.
//
function columnTone({ tones }, x) {
  return tones[Math.max(0, Math.min(tones.length - 1, Math.floor(x)))]
}
//
// Lays a colour over what the point holds so far, `share` of it (the
// point's colour is kept times its opacity).
//
function paint(px, r, g, b, share) {
  if (share <= 0) return
  const rest = 1 - share
  px.r = r * share + px.r * rest
  px.g = g * share + px.g * rest
  px.b = b * share + px.b * rest
  px.a = share + px.a * rest
}
//
// Where the point lies by a leg: `cap` px from its bones below the
// fillet's end (round ends), `side` px across from the bone at the point's
// height, less the fillet's flare there — what the joined part is measured
// by.
//
function measure(at, leg) {
  const drop = leg.ey - leg.startY
  const t = drop > EPS ? Math.max(0, Math.min(1, (at.y - leg.startY) / drop)) : 1
  at.cap = Math.min(segmentGap(at.x, at.y, leg.ex, leg.ey, leg.kx, leg.ky), segmentGap(at.x, at.y, leg.kx, leg.ky, leg.fx, leg.fy))
  at.side = Math.abs(at.x - boneXAt(leg, at.y)) - FLARE * (1 - t) * (1 - t)
}
//
// How far outside a leg's tube the measured point lies (negative: inside),
// the tube `half` px thick either side of its bones: the joined part from
// `top` down to the fillet's end — level, its top flat, cut to the row's
// clip if `clipped` — and the round-jointed bones on from there.
//
function tubeGap(inst, leg, half, top, clipped) {
  const at = inst.at
  if (at.y < top - SOFT || at.y > leg.ey + SOFT) return at.cap - half
  const joined = Math.max(at.side - half, top - at.y, at.y - leg.ey)
  return Math.min(clipped ? Math.max(joined, inst.clipL - at.x, at.x - inst.clipR) : joined, at.cap - half)
}
//
// How much of a point an edge `gap` px away covers (SOFT px soft).
//
function cover(gap) {
  return Math.max(0, Math.min(1, PIXEL_CENTER - gap / SOFT))
}
//
// A band's share at a height: clear at y0, full from y1 down to y1End,
// clear again at y2 (straight between).
//
function bandShare(y, y0, y1, y1End, y2) {
  if (y < y1) return Math.max(0, Math.min(1, (y - y0) / (y1 - y0)))
  return y <= y1End ? 1 : Math.max(0, Math.min(1, (y2 - y) / (y2 - y1End)))
}
function segmentGap(x, y, ax, ay, bx, by) {
  const dx = bx - ax
  const dy = by - ay
  const len2 = dx * dx + dy * dy
  const u = len2 > EPS ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2)) : 0
  const gx = x - ax - dx * u
  const gy = y - ay - dy * u
  return Math.sqrt(gx * gx + gy * gy)
}
//
// The inside of the body at a world height (VEIL_INSET px in from its
// edges, mirrored when it faces left) as the row's clip; none below or
// above it, or with no silhouette sampled.
//
function clipRow(inst, y) {
  const rows = inst.silhouette
  const at = Math.floor(y - inst.bodyTop)
  const row = rows?.[at]
  const inset = insetNear(rows, at)
  const right = inst.facing === 1
  inst.clipL = row ? inst.bodyX - HALF + (right ? row.left : HeroPicture.FRAME_SIZE - row.right - 1) + inset : -Infinity
  inst.clipR = row ? inst.bodyX - HALF + (right ? row.right + 1 : HeroPicture.FRAME_SIZE - row.left) - inset : Infinity
}
//
// The inset on one of the body's rows: VEIL_INSET, less the nearer its
// bottom one over the last INSET_ROWS.
//
function insetNear(rows, at) {
  let under = 0
  while (under < INSET_ROWS && rows?.[at + under + 1]) under++
  return VEIL_INSET * under / INSET_ROWS
}
//
// Each row's leftmost and rightmost solid pixel of a body bake (null where
// the row is empty).
//
function sampleSilhouette(px, w, h) {
  return Array.from({ length: h }, (_, y) => {
    let left = -1
    let right = -1
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * RGBA + 3] < SOLID_ALPHA) continue
      left < 0 && (left = x)
      right = x
    }
    return left < 0 ? null : { left, right }
  })
}
//
// The upper bone's x at a height (along its line, see BONE_PAST).
//
function boneXAt(leg, y) {
  const drop = leg.ky - leg.hy
  return drop > EPS ? leg.hx + (leg.kx - leg.hx) * Math.max(-BONE_PAST, Math.min(1 + BONE_PAST, (y - leg.hy) / drop)) : leg.hx
}
//
// A leg's join as it lies now: the level its fill starts at, and where its
// fillet ends — FLARE_LEN down the upper bone from there, short of the knee
// (FLARE_KNEE_SHARE of the way to it at the most).
//
function layJoin(leg) {
  leg.startY = fillStartY(leg)
  const startX = boneXAt(leg, leg.startY)
  const dx = leg.kx - startX
  const dy = leg.ky - leg.startY
  const len = Math.hypot(dx, dy)
  const reach = len > EPS ? Math.min(FLARE_LEN, len * FLARE_KNEE_SHARE) / len : 0
  leg.ex = startX + dx * reach
  leg.ey = leg.startY + dy * reach
}
//
// The body's line colour: the mean of each row's outermost pixel on its left
// that is all but solid (LINE_ALPHA; a half clear one has its colour rounded
// off), over the rows LINE_SAMPLE_FROM..LINE_SAMPLE_TO of the way down
// the body (null for a bake with none).
//
function lineColor(px, w, silhouette) {
  const rows = silhouette.map((row, y) => (row ? y : -1)).filter(y => y >= 0)
  if (!rows.length) return null
  const from = rows[Math.floor((rows.length - 1) * LINE_SAMPLE_FROM)]
  const to = rows[Math.floor((rows.length - 1) * LINE_SAMPLE_TO)]
  const sum = { r: 0, g: 0, b: 0, n: 0 }
  for (let y = from; y <= to; y++) {
    let at = (y * w + silhouette[y].left) * RGBA
    px[at + 3] < LINE_ALPHA && (at += RGBA)
    sum.r += px[at]
    sum.g += px[at + 1]
    sum.b += px[at + 2]
    sum.n++
  }
  return { r: sum.r / sum.n, g: sum.g / sum.n, b: sum.b / sum.n }
}
//
// Mean colour of the opaque pixels in a canvas box.
//
function meanColor(ctx, x, y, w, h) {
  const px = ctx.getImageData(Math.round(x), Math.round(y), w, h).data
  const sum = { r: 0, g: 0, b: 0, n: 0 }
  for (let i = 0; i < px.length; i += RGBA) {
    if (px[i + 3] === 0) continue
    sum.r += px[i]
    sum.g += px[i + 1]
    sum.b += px[i + 2]
    sum.n++
  }
  const n = sum.n || 1
  return { r: sum.r / n, g: sum.g / n, b: sum.b / n }
}
//
// The body's tone in each column over the join (TONE_ROWS), evened
// out; TONE_INSET px in from its outline and past it the nearest tone inside.
//
function columnTones(ctx, silhouette, hipY) {
  const top = hipY - TONE_ROWS.from
  const row = silhouette[top] ?? { left: 0, right: silhouette.length - 1 }
  const first = row.left + TONE_INSET + TONE_EVEN
  const last = Math.max(first, row.right - TONE_INSET - TONE_EVEN)
  return silhouette.map((_, x) => {
    const middle = Math.max(first, Math.min(last, x))
    return meanColor(ctx, middle - TONE_EVEN, top, TONE_EVEN * 2 + 1, TONE_ROWS.from - TONE_ROWS.to)
  })
}
//
// Colours per leg (back hip first): its line, its own colour and the join
// tone for its veil. The line is the body's everywhere (sampled along its
// back in the bake), on the far leg too: one contour colour round the
// whole hero. The near leg's own colour is the body's, the far leg's the
// sheet's grey (cfg's fallbacks for the body's until its bake is sampled);
// a standing pair has two near legs.
//
function legColors(tones, standing) {
  const hero = CFG.visual.colors.hero
  const tone = tones?.join ?? hexRgb(hero.legNear.joinFallback)
  const outline = tones?.line ?? hexRgb(hero.legNear.outline)
  const near = { outline, core: tones?.body ?? hexRgb(hero.legNear.bodyFallback), tone }
  const far = { outline, core: hexRgb(hero.legFar.core), tone }
  const colors = []
  colors[FAR_LEG] = standing ? near : far
  colors[NEAR_LEG] = near
  return colors
}
function hexRgb(hex) {
  const [r, g, b] = parseHex(hex)
  return { r, g, b }
}
