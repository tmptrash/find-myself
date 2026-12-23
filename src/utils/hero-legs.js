import { CFG } from '../cfg.js'
import { parseHex } from './helper.js'
import * as HeroPicture from './hero-picture.js'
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
// round them and a fill that rounds from it to a light core; a running
// pair's far leg is the sheet's grey one and goes behind the body and the
// near leg with its whole contour.
//
// Both legs grow out of the body like the legs of the sheet: their
// contours are drawn behind the body, so their sides carry the body's
// outline on down the legs, and their fills are drawn over the body from
// CONTOUR_COVER px above its bottom contour (a running pair's RUN_COVER px:
// its body's rounded corners rise higher) — hiding that dark line where a
// leg joins (between the legs it stays, as the crotch). Over each fill
// lies a veil of the body's own tone at the join (sampled from the bake,
// see sampleBodyTones) in the fill's shape, faded by height alone: from
// clear FADE_IN px above the fill's start to opaque at it, opaque on down to
// the body's bottom contour (CONTOUR_COVER px lower), then clear again
// BLEND_DEPTH px below that — so at any swing the body runs into the leg
// with no edge: whatever of a slanted leg's shaded side lies inside the
// body's silhouette takes the body's tone, and the leg's own shading and
// edges only come up below the join. A running pair's veil stays inside the
// run body's silhouette (sampled from its bake, VEIL_INSET px in from its
// edge on every row), so where a leg swings out past the body's rounded
// corner the veil never paints over the body's outline — but in the body's
// last INSET_ROWS rows, where that outline runs in under the leg: there the
// inset goes down to none, else its end stood in the leg as a dark dash. A running pair's
// veils stay opaque RUN_VEIL_HOLD px longer and fade over RUN_BLEND_DEPTH px
// (the far leg, the sheet's grey one, over FAR_BLEND_DEPTH): a running leg
// folds its knee up close to the join, and the edges of its shaded bands
// there would otherwise come up through a short fade in row-by-row steps,
// reading as grey dashes into the body. They begin RUN_FADE_IN px above the
// fill's start and take the body's own tone column by column (TONE_ROWS of
// its bake, over where its belly darkens, evened out over TONE_EVEN px
// either way), not one tone for all: the run body is lit from its back and
// shaded at its front, and one flat tone laid over that in FADE_IN px stood
// out as a line across his hips.
// The top flares out by up to FLARE px a side (a fillet curve), so the
// body's outline bends into the leg's outline instead of meeting it at a
// corner. The joined part is measured level (across, not square to the
// bone) from the fill's start down to the fillet's end, so its top lies
// flat along the body's bottom at any swing. The near leg's contour
// is drawn again over the far leg's fill below the fillets, so the near leg
// stays ringed where they overlap without a line into the body — never
// higher than RING_FROM px under its fill's start, on the body's bottom
// contour (a knee folded right up ends its
// fillet over it: the ring stood up into the belly as a dark dash). The near
// leg takes the body's own colour (sampled from its lit lower part, above
// the shaded bottom); the far leg's is the sheet's grey. Both legs' line
// is the body's own line colour (sampled along its back): one contour
// colour round the whole hero.
// A standing pair takes the body's tone column by column too, from its rows
// right over the join (STAND_TONE_ROWS), and keeps it down to the feet: the
// body is lit from its left, and one tone for both legs, the shaded right
// side's, stood out over the left one as a line across the hips.
// A standing pair's hips sit close to
// the idle body's rounded bottom corners, so their fillets flare only
// STAND_FLARE px a side: the corners' outline bends into the legs' outline
// instead of meeting a top wider than the body there; their veils are only
// LEG_W wide, so the line always rings them where the leg
// runs out past the body's corner. Behind the body each contour also
// rises CONTOUR_RISE px above the fill's start at its top width: hidden by
// the body, it shows only where the body's bottom corners round off inside
// the veil's reach, carrying the body's outline on into the leg's with no
// light step between them (a running pair's contours do not rise: past the
// run body's rounded back corner a risen one would poke out).
//
// The engine draws polygons without antialiasing, and the bodies are
// painted pictures scaled down: their outline is a soft line. Polygons
// beside it read as another hand (a hard, stepped, thinner line), so the
// legs are not built of polygons but shaded like a picture: a mesh of 1 px
// cells lies over them, its points on the pixel centres (MESH_PAD px of
// room round the legs), and every point takes the colour and opacity the
// legs have there, worked out from how far it lies from their bones. The
// line is the body's own, as measured across the run body's back in its
// bake — by how deep a point lies inside the leg's outline (px): clear
// LINE_OUT px outside it and solid LINE_IN px inside (straight between),
// the line's colour LINE_W px deep, and from there on turning to the leg's
// own colour, all but 1/e of what is left every LINE_FADE px — so a leg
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
const SEAM_UP = 2
const SEAM_DOWN = 0.5
const RUN_COVER = 4
const RING_FROM = 1.5
const FADE_IN = 3
const RUN_FADE_IN = 14
const BLEND_DEPTH = 6
const RUN_VEIL_HOLD = 2
const RUN_BLEND_DEPTH = 9
const FAR_BLEND_DEPTH = 12
const FLARE = 3
const FLARE_LEN = 8
const FLARE_KNEE_SHARE = 0.9
const STAND_FLARE = 1.5
const CONTOUR_RISE = FADE_IN + 1
const TONE_SAMPLE_HALF_W = 2
const TONE_SAMPLE_ROW = CONTOUR_COVER + 1
const TONE_ROWS = { from: 21, to: 14 }
export const STAND_TONE_ROWS = { from: 9, to: 4 }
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
const LINE_OUT = 1
const LINE_IN = 0.8
const LINE_W = 1
const LINE_FADE = 1.2
const SOFT = 1
const LINE_SAMPLE_FROM = 0.3
const LINE_SAMPLE_TO = 0.6
const BEHIND = 0
const FRONT = 1
const FADE_CUT = 3.2
const FADE_BARE = 0.6
const POSE_PER_LEG = 7
const POSE_BODY = 3
const FILL_W = LEG_W + LEG_OUTLINE
const FOOT_R = LEG_W / 2 + LEG_OUTLINE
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
const STAND_KNEE_SHARE = 0.3
//
// A leg rubbing the other one bends in one round sweep, not at a corner: its
// bones run as a curve (leg.round, ROUND_PARTS straight parts) as long as the
// leg was standing, its foot no farther from the hip than FOLD_REACH of that,
// and the join's fillet over it is shorter by ROUND_FILLET to leave the curve
// room.
//
const FOLD_REACH = 0.97
const ROUND_PARTS = 8
const ROUND_FILLET = 0.6
//
// Feet whose grounds are nearer in height than this stand evenly (px).
//
const EVEN_GROUND = 1.5
const SIT_SINK = 7
const SIT_SPREAD = 11
const SIT_DOWN = 3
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
// body) stands over the feet line, and half a foot's width.
//
export const LEG_TOP_HEIGHT = HeroPicture.FEET_Y - Math.min(...HeroPicture.RUN_HIP_POINTS.map(hip => hip.y))
export const FOOT_HALF_W = FOOT_R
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

/**
 * Creates one hero's legs (pose state and shaded mesh): a running pair by
 * default, a standing pair under the idle body with opts.standing.
 * @param {Object} k - Kaplay instance
 * @param {{join: Object, body: Object, columns: Array<Object>}|null} tones - Body colours from sampleBodyTones()
 * @param {Object} [opts]
 * @param {boolean} [opts.standing=false] - Legs of the idle body (both near ones)
 * @returns {Object} Legs inst
 */
export function create(k, tones, opts = {}) {
  const standing = Boolean(opts.standing)
  const hips = standing ? HeroPicture.IDLE_HIP_POINTS : HeroPicture.RUN_HIP_POINTS
  return {
    k,
    standing,
    hips,
    colors: legColors(tones, standing),
    tones: tones?.columns ?? null,
    mesh: { x0: 0, y0: 0, cols: 0, rows: 0, size: 0, layers: [newLayer(0), newLayer(0)], slot: new Int32Array(0), pose: new Float64Array(hips.length * POSE_PER_LEG + POSE_BODY).fill(NaN) },
    at: { x: 0, y: 0, cap: 0, side: 0 },
    px: [{ r: 0, g: 0, b: 0, a: 0 }, { r: 0, g: 0, b: 0, a: 0 }],
    clipL: -Infinity,
    clipR: Infinity,
    silhouette: tones?.silhouette ?? null,
    ownBody: tones,
    bodyX: 0,
    bodyTop: 0,
    facing: 1,
    legs: hips.map((_, i) => legShape(standing, !standing && i === FAR_LEG)),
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
 * of the bake (the veils take it, a standing pair's legs whole: from the
 * rows given); body — the mean of the body's lit lower part above
 * that shading (BODY_SAMPLE_TOP..BODY_SAMPLE_BOTTOM px up), the near leg's
 * own colour; line — the mean of the body's outermost solid pixel down its
 * left side (its back, or a flank), LINE_SAMPLE_FROM..LINE_SAMPLE_TO of
 * the way down its rows: the colour of its outline, the near leg's too.
 * @param {HTMLCanvasElement} canvas - Run or idle body bake, FRAME_SIZE square
 * @param {{x: number, y: number}} [hip] - The hip to sample by (the run body's near hip)
 * @param {{from: number, to: number}} [rows] - Which rows the columns' tones are of (px over the hip)
 * @returns {{join: {r: number, g: number, b: number}, columns: Array<{r: number, g: number, b: number}>, body: {r: number, g: number, b: number}, line: {r: number, g: number, b: number}|null, silhouette: Array<{left: number, right: number}|null>}}
 */
export function sampleBodyTones(canvas, hip = HeroPicture.RUN_HIP_POINTS[NEAR_LEG], rows = TONE_ROWS) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const silhouette = sampleSilhouette(ctx, canvas.width, canvas.height)
  return {
    join: meanColor(ctx, hip.x - TONE_SAMPLE_HALF_W, hip.y - TONE_SAMPLE_ROW, TONE_SAMPLE_HALF_W * 2 + 1, 1),
    columns: columnTones(ctx, silhouette, Math.round(hip.y), rows),
    body: meanColor(ctx, hip.x - BODY_SAMPLE_HALF_W, hip.y - BODY_SAMPLE_TOP, BODY_SAMPLE_HALF_W * 2 + 1, BODY_SAMPLE_TOP - BODY_SAMPLE_BOTTOM + 1),
    line: lineColor(ctx, silhouette),
    silhouette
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
 */
export function pose(inst, cfg) {
  const { x, y, facing, phase, groundAt, dt } = cfg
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
  inst.bodyDy = inst.shift + BOB * 0.5 * Math.cos(phase * Math.PI * 2 * count)
  inst.bodyX = x
  inst.bodyTop = y + inst.bodyDy - HALF
  inst.facing = facing
  inst.hips.forEach((hip, i) => {
    const leg = inst.legs[i]
    leg.hx = x + (hip.x - HALF) * facing
    leg.hy = y + hip.y - HALF - HIP_TUCK + inst.bodyDy
    const ground = inst.ground[i] ?? groundOver(groundAt, leg.fx, y + hip.y - HALF)
    const lifted = ground === null ? leg.hy + REACH : ground - FOOT_R - inst.lift[i]
    const footY = ground === null ? lifted : Math.max(leg.hy, lifted, Math.min(ground - FOOT_R, leg.hy + HIP_TUCK + FOOT_R + FOOT_CLEAR))
    solveKnee(leg, leg.fx, footY, facing)
    layJoin(leg)
  })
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
 * @param {number} [cfg.sit=0] - Sitting down on the ground, legs stretched out: how far (0 … 1)
 * @param {{leg: number, up: number, over: number, lift: number, straight: number}|null} [cfg.rub] - One foot off the ground (HeroGesture.rubbing)
 * @param {{share: number, facing: number, feet: Array<number>, body: Object|null}|null} [cfg.turn] - Turned side on: how far (0 … 1), which way, how far ahead of their hips the feet stand then, the body picture's sampleBodyTones()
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
    leg.fx = x + hipDx(hip, i, cfg.turn)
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
  const level = planted && (hangs || low > fold) ? Math.min(fold, STAND_SINK_MAX) : reached
  const target = cfg.rub?.straight ? level + (straightOn(inst, 1 - cfg.rub.leg, y, level) - level) * cfg.rub.straight : level
  inst.shift = dt > 0 ? inst.shift + (target - inst.shift) * Math.min(1, dt * SURFACE_SHIFT_RATE) : target
  const body = cfg.turn?.body ?? inst.ownBody
  inst.tones = body?.columns ?? null
  inst.silhouette = body?.silhouette ?? null
  const sit = cfg.sit ?? 0
  inst.bodyDy = inst.shift + sit * SIT_SINK
  inst.bodyX = x
  inst.bodyTop = y + inst.bodyDy - HALF
  inst.facing = cfg.facing ?? 1
  inst.hips.forEach((hip, i) => {
    const leg = inst.legs[i]
    const side = Math.sign(hip.x - HALF) || 1
    leg.hx = x + hipDx(hip, i, cfg.turn)
    leg.hy = y + hip.y - HALF - HIP_TUCK + inst.bodyDy
    const ground = inst.ground[i] ?? groundOver(groundAt, leg.fx, y + hip.y - HALF)
    const footY = ground === null ? leg.hy + REACH : Math.max(leg.hy, ground - FOOT_R)
    leg.fx = leg.hx + side * splayOf(footY - leg.hy)
    leg.round = 0
    if (sit > 0) stretchOut(leg, footY, side, sit)
    else {
      const out = cfg.turn ? side + (cfg.turn.facing - side) * cfg.turn.share : side
      solveKnee(leg, leg.fx, footY, Math.sign(out) || side, STAND_KNEE_SHARE * Math.abs(out))
      cfg.rub?.leg === i && foldOver(leg, side, cfg.rub)
    }
    layJoin(leg)
  })
}

/**
 * Which leg of a standing pair is the longer one now: the foot on the lower
 * ground, or hanging over none.
 * @param {Object} inst - Legs inst (standing)
 * @returns {number} Its index; -1: both stand evenly
 */
export function longLeg(inst) {
  const [left, right] = inst.ground.map(y => y ?? Infinity)
  if (left === right || Math.abs(left - right) < EVEN_GROUND) return -1
  return Number(right > left)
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
 * Lays the body's own tone over its bottom contour between a standing pair's
 * legs (after the body, before drawFront): on a see-through hero that dark
 * line stood out as a bar across the tops of his legs.
 * @param {Object} inst - Legs inst
 */
export function drawSeam(inst) {
  const [left, right] = inst.legs
  const top = Math.min(left.startY, right.startY) - SEAM_UP
  const x = Math.min(left.hx, right.hx)
  const { r, g, b } = toneAt(inst, inst.bodyX) ?? inst.colors[NEAR_LEG].tone
  inst.k.drawRect({ pos: inst.k.vec2(x, top), width: Math.abs(right.hx - left.hx), height: SEAM_UP + CONTOUR_COVER + SEAM_DOWN, color: inst.k.rgb(r, g, b) })
}
//
// One leg's pose state and its join's shape (fillet, veil, contour cap).
//
function legShape(standing, far) {
  return {
    hx: 0, hy: 0, kx: 0, ky: 0, fx: 0, fy: 0,
    startY: 0, ex: 0, ey: 0,
    x1: 0, x2: 0, y1: 0, y2: 0,
    round: 0,
    curve: Array.from({ length: ROUND_PARTS + 1 }, () => ({ x: 0, y: 0 })),
    flare: standing ? STAND_FLARE : FLARE,
    veilW: standing ? LEG_W : FILL_W,
    cover: standing ? CONTOUR_COVER : RUN_COVER,
    fadeIn: standing ? FADE_IN : RUN_FADE_IN,
    veilHold: standing ? 0 : RUN_VEIL_HOLD,
    veilFade: veilFadeDepth(standing, far),
    rise: standing ? CONTOUR_RISE : 0
  }
}
function veilFadeDepth(standing, far) {
  if (standing) return BLEND_DEPTH
  return far ? FAR_BLEND_DEPTH : RUN_BLEND_DEPTH
}
function clampShift(shift, sink = SURFACE_SINK_MAX) {
  return Math.max(-SURFACE_RISE_MAX, Math.min(sink, shift))
}
//
// How far a standing foot's middle is under its hip, the body unshifted.
//
function spanOf(hip, y, ground) {
  return ground - FOOT_R - (y + hip.y - HALF - HIP_TUCK)
}
//
// How far the body is shifted for one leg to stand straight (`level`: for
// both to stand, when that one has no ground).
//
function straightOn(inst, i, y, level) {
  const ground = inst.ground[i]
  return ground === null ? level : clampShift(spanOf(inst.hips[i], y, ground) - REACH)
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
// near leg's).
//
function hipDx(hip, i, turn) {
  const dx = hip.x - HALF
  if (!turn) return dx
  const at = turn.facing > 0 ? i : HeroPicture.RUN_HIP_POINTS.length - 1 - i
  return dx + ((HeroPicture.RUN_HIP_POINTS[at].x - HALF + turn.feet[at]) * turn.facing - dx) * turn.share
}
//
// A standing leg (posed) lifted over to the other one: its thigh comes
// straight down out of the body (tilted, its contour stood out of the body's
// side) and bends round into the shin, which goes over. It is as long as it
// stood all the while: such a curve is a third of its two bones and two
// thirds of its chord long, and its knee is as far down as makes that so.
//
function foldOver(leg, side, { up, over, lift }) {
  const long = Math.hypot(leg.fx - leg.hx, leg.fy - leg.hy)
  const dx = leg.fx - side * over - leg.hx
  const dy = leg.fy - lift - leg.hy
  const d = Math.max(EPS, Math.hypot(dx, dy))
  const far = Math.min(long * FOLD_REACH, d)
  const bones = long * 3 - far * 2
  leg.fx = leg.hx + dx / d * far
  leg.fy = leg.hy + dy / d * far
  leg.kx += (leg.hx - leg.kx) * up
  leg.ky += (leg.hy + (bones * bones - far * far) / (2 * (bones - leg.fy + leg.hy)) - leg.ky) * up
  leg.round = up
}
//
// A sitting hero's leg (`sit`: how far down he is): stretched out towards the
// player, straight, its foot out to its own side and a little lower on the
// screen than where he stood.
//
function stretchOut(leg, footY, side, sit) {
  leg.fx += side * SIT_SPREAD * sit
  leg.fy = footY + SIT_DOWN * sit
  leg.kx = (leg.hx + leg.fx) / 2
  leg.ky = (leg.hy + leg.fy) / 2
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
  hasMoved(inst) && shadeMesh(inst)
  const shape = inst.mesh.layers[layer].shape
  if (!shape.indices.length) return
  opacity < 1 && fadeShape(inst, shape, opacity)
  inst.k.drawPolygon({ pts: shape.pts, colors: shape.colors, indices: shape.indices, opacities: opacity < 1 ? shape.faded : shape.ops, shader: look?.shader, uniform: look?.uniform })
}
function fadeShape(inst, shape, opacity) {
  const cut = Math.max(inst.legs[0].startY, inst.legs[1].startY) + FADE_CUT
  const over = opacity * Math.max(0, (opacity - FADE_BARE) / (1 - FADE_BARE))
  shape.faded.length = shape.ops.length
  for (let i = 0; i < shape.ops.length; i++) shape.faded[i] = shape.ops[i] * (shape.pts[i].y < cut ? over : opacity)
}
//
// Whether the legs lie otherwise than the mesh was shaded for (their
// joints, the body's place and facing); notes how they lie now.
//
function hasMoved(inst) {
  const pose = inst.mesh.pose
  let moved = false
  let n = 0
  for (let i = 0; i < inst.legs.length; i++) {
    const leg = inst.legs[i]
    moved = notePose(pose, n++, leg.hx) || moved
    moved = notePose(pose, n++, leg.hy) || moved
    moved = notePose(pose, n++, leg.kx) || moved
    moved = notePose(pose, n++, leg.ky) || moved
    moved = notePose(pose, n++, leg.fx) || moved
    moved = notePose(pose, n++, leg.fy) || moved
    moved = notePose(pose, n++, leg.round) || moved
  }
  moved = notePose(pose, n++, inst.bodyX) || moved
  moved = notePose(pose, n++, inst.bodyTop) || moved
  return notePose(pose, n, inst.facing) || moved
}
function notePose(pose, n, value) {
  if (pose[n] === value) return false
  pose[n] = value
  return true
}
//
// Shades the mesh over the room the legs take: every point is given what
// each layer shows there (a row's points share the row's clip).
//
function shadeMesh(inst) {
  const mesh = inst.mesh
  const at = inst.at
  spanMesh(mesh, inst.legs)
  for (let j = 0; j < mesh.rows; j++) {
    at.y = mesh.y0 + j
    clipRow(inst, at.y)
    for (let i = 0; i < mesh.cols; i++) {
      at.x = mesh.x0 + i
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
// both, its points on pixel centres; its layers grow to hold it.
//
function spanMesh(mesh, legs) {
  let left = Infinity
  let right = -Infinity
  let top = Infinity
  let bottom = -Infinity
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]
    const rise = leg.startY - Math.max(CONTOUR_RISE, leg.fadeIn)
    const wide = FOOT_R + leg.flare
    leg.x1 = Math.min(boneXAt(leg, rise) - wide, boneXAt(leg, leg.startY) - wide, leg.kx - FOOT_R, leg.fx - FOOT_R) - MESH_PAD
    leg.x2 = Math.max(boneXAt(leg, rise) + wide, boneXAt(leg, leg.startY) + wide, leg.kx + FOOT_R, leg.fx + FOOT_R) + MESH_PAD
    leg.y1 = rise - MESH_PAD
    leg.y2 = Math.max(leg.ky, leg.fy) + FOOT_R + MESH_PAD
    left = Math.min(left, leg.x1)
    right = Math.max(right, leg.x2)
    top = Math.min(top, leg.y1)
    bottom = Math.max(bottom, leg.y2)
  }
  mesh.x0 = Math.floor(left) + PIXEL_CENTER
  mesh.y0 = Math.floor(top) + PIXEL_CENTER
  mesh.cols = Math.ceil(right - mesh.x0) + 1
  mesh.rows = Math.ceil(bottom - mesh.y0) + 1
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
// `spare` keeps every vertex and colour ever made, to be used again).
//
function newLayer(size) {
  return {
    r: new Float32Array(size),
    g: new Float32Array(size),
    b: new Float32Array(size),
    a: new Float32Array(size),
    shape: { pts: [], colors: [], ops: [], indices: [], faded: [], spare: [], n: 0 }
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
  made.pt.x = mesh.x0 + n % mesh.cols
  made.pt.y = mesh.y0 + Math.floor(n / mesh.cols)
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
// room. Behind the body: each leg's contour in the line's colour, a
// standing leg's risen leg.rise px over its fill's start. Over the body:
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
  if (Math.min(at.cap, at.side) - FOOT_R > LINE_OUT) return
  const contour = lineShare(-tubeGap(inst, leg, FOOT_R, leg.startY, false))
  const risen = leg.rise > 0 ? lineShare(-tubeGap(inst, leg, FOOT_R, leg.startY - leg.rise, false)) : contour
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
// height from the leg's fadeIn above the start, is one layer with the fill (two
// soft edges laid one over the other would let the fill's dark rim
// through between them); what of the veil reaches past the fill — above
// its start — is laid on its own.
//
function paintFill(inst, leg, colors) {
  const at = inst.at
  const { outline } = colors
  const tone = toneAt(inst, at.x) ?? colors.tone
  const core = inst.standing ? tone : colors.core
  const top = leg.startY - leg.fadeIn
  const held = leg.startY + leg.cover + leg.veilHold
  const fill = cover(Math.max(tubeGap(inst, leg, FILL_W / 2, leg.startY, true), leg.startY - at.y))
  const band = bandShare(at.y, top, leg.startY, held, held + leg.veilFade)
  const veil = band > 0 ? cover(Math.max(tubeGap(inst, leg, leg.veilW / 2, top, true), top - at.y)) * band : 0
  if (fill > 0) {
    const depth = FOOT_R - Math.min(at.cap, at.y <= leg.ey ? at.side : Infinity)
    const own = depth <= LINE_W ? 0 : 1 - Math.exp((LINE_W - depth) / LINE_FADE)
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
  const column = Math.floor((x - inst.bodyX) * inst.facing + HALF)
  return inst.tones[Math.max(0, Math.min(inst.tones.length - 1, column))]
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
  at.cap = leg.round > 0 ? curveGap(at, leg) : Math.min(segmentGap(at.x, at.y, leg.ex, leg.ey, leg.kx, leg.ky), segmentGap(at.x, at.y, leg.kx, leg.ky, leg.fx, leg.fy))
  at.side = Math.abs(at.x - boneXAt(leg, at.y)) - leg.flare * (1 - t) * (1 - t)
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
// How solid the body's line is `depth` px inside the outline (see
// LINE_OUT).
//
function lineShare(depth) {
  return Math.max(0, Math.min(1, (depth + LINE_OUT) / (LINE_OUT + LINE_IN)))
}
//
// A band's share at a height: clear at y0, full from y1 down to y1End,
// clear again at y2 (straight between).
//
function bandShare(y, y0, y1, y1End, y2) {
  if (y < y1) return Math.max(0, Math.min(1, (y - y0) / (y1 - y0)))
  return y <= y1End ? 1 : Math.max(0, Math.min(1, (y2 - y) / (y2 - y1End)))
}
//
// How far the point lies from a leg bent round (leg.curve), its ends straight.
//
function curveGap({ x, y }, { ex, ey, fx, fy, curve }) {
  const last = curve[ROUND_PARTS]
  let gap = Math.min(segmentGap(x, y, ex, ey, curve[0].x, curve[0].y), segmentGap(x, y, last.x, last.y, fx, fy))
  for (let i = 1; i <= ROUND_PARTS; i++) gap = Math.min(gap, segmentGap(x, y, curve[i - 1].x, curve[i - 1].y, curve[i].x, curve[i].y))
  return gap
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
function sampleSilhouette(ctx, w, h) {
  const px = ctx.getImageData(0, 0, w, h).data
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
  const reach = len > EPS ? Math.min(FLARE_LEN, len * FLARE_KNEE_SHARE) * (1 - ROUND_FILLET * leg.round) / len : 0
  leg.ex = startX + dx * reach
  leg.ey = leg.startY + dy * reach
  leg.round > 0 && layCurve(leg)
}
//
// The bend of a leg round its knee (`round`: how much of both bones it takes).
//
function layCurve(leg) {
  const { ex, ey, kx, ky, fx, fy, round, curve } = leg
  curve.forEach((p, i) => {
    const u = i / ROUND_PARTS
    const up = (1 - u) * (1 - u) * round
    const down = u * u * round
    p.x = kx + (ex - kx) * up + (fx - kx) * down
    p.y = ky + (ey - ky) * up + (fy - ky) * down
  })
}
//
// The body's line colour: the mean of each row's outermost solid pixel on
// its left, over the rows LINE_SAMPLE_FROM..LINE_SAMPLE_TO of the way down
// the body (null for a bake with none).
//
function lineColor(ctx, silhouette) {
  const rows = silhouette.map((row, y) => (row ? y : -1)).filter(y => y >= 0)
  if (!rows.length) return null
  const from = rows[Math.floor((rows.length - 1) * LINE_SAMPLE_FROM)]
  const to = rows[Math.floor((rows.length - 1) * LINE_SAMPLE_TO)]
  const sum = { r: 0, g: 0, b: 0, n: 0 }
  for (let y = from; y <= to; y++) {
    const px = ctx.getImageData(silhouette[y].left, y, 1, 1).data
    sum.r += px[0]
    sum.g += px[1]
    sum.b += px[2]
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
// The body's tone in each column over the join (hipY less `rows`), evened
// out; TONE_INSET px in from its outline and past it the nearest tone inside.
//
function columnTones(ctx, silhouette, hipY, rows) {
  const top = hipY - rows.from
  const row = silhouette[top] ?? { left: 0, right: silhouette.length - 1 }
  const first = row.left + TONE_INSET + TONE_EVEN
  const last = Math.max(first, row.right - TONE_INSET - TONE_EVEN)
  return silhouette.map((_, x) => {
    const middle = Math.max(first, Math.min(last, x))
    return meanColor(ctx, middle - TONE_EVEN, top, TONE_EVEN * 2 + 1, rows.from - rows.to)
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
