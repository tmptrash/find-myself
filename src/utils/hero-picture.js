import { CFG } from '../cfg.js'
import { lazyPicture, pictureOf } from '../sections/forest/utils/forest-picture.js'
import { parseHex } from './helper.js'
//
// The hero's frames cut from assets/hero.png: the leg-less run body (top
// row, first figure — the leg pieces beside it are ignored), the jump
// (bottom row, first 7 frames) and the idle body (the last frame of the
// bottom row cut off under its crotch, IDLE.bottomY — its painted legs are
// dropped; its eye rings are empty, the pupils are painted into them here).
// The legs of the run and the idle stance are drawn live by hero-legs.js.
// The sheet loads once first asked for (lazyPicture).
//
// A sheet exported on an opaque paper background (or with the paper's white
// left in its figures' soft edge) is keyed out once on load (see
// keyOutBackground).
//
// Every frame lands in the hero's FRAME_SIZE sprite canvas at PICTURE_SCALE,
// and is registered so the hero never jitters between frames:
//   - the run body and the jump frames hold their eye still at RUN_EYE_X /
//     JUMP_EYE_X;
//   - the run body is drawn RUN_BODY_SHARE of the sheet scale (it is a
//     taller figure than the idle stance) with its bottom on
//     RUN_BODY_BOTTOM_Y, so the running hero stands about as tall as the
//     idle one while the live legs still reach FEET_Y slightly bent;
//   - jump frames share their row's ground line, so the airborne poses keep
//     the lift the sheet gives them;
//   - the idle body is centred on IDLE_CENTER_X with its bottom on
//     RUN_BODY_BOTTOM_Y too, scaled (IDLE_SCALE) to stand as tall as the run
//     body, so both stand on the same live legs at the same height.
//
const URL = 'compact/hero.webp'
export const FRAME_SIZE = 96
const PICTURE_SCALE = 70 / 171
export const FEET_Y = 86
const RUN_EYE_X = 61.6
const RUN_BODY_BOTTOM_Y = 72
const RUN_BODY_SHARE = 0.94
const RUN_SCALE = PICTURE_SCALE * RUN_BODY_SHARE
const JUMP_EYE_X = 56.5
const IDLE_CENTER_X = 48
//
// Sheet boxes (with a little clear margin round each figure) and anchors in
// sheet px: eyeX, eyeY the centre of the frame's eye ring, topY / bottomY the
// top and bottom of a leg-less body (the idle one's bottom is the cut under
// its crotch outline), centerX the idle body's middle. RUN_HIPS / IDLE_HIPS
// are where the legs join a body (on its bottom contour): the run's on its
// flat stretch — far enough from its rounded corners that each leg's flared
// top stays inside the body's silhouette; the idle's in the middle of its
// painted legs, so the live ones carry its sides on down. JUMP_GROUND_Y is
// the jump row's ground line (its crouches).
//
const RUN_BODY = { x: 78, y: 121, w: 101, h: 143, eyeX: 151.4, eyeY: 153, topY: 124, bottomY: 261 }
//
// The clear margin under each jump figure inside its box (sheet px).
//
const JUMP_BOX_MARGIN = 3
const RUN_HIPS = [{ x: 110, y: 260 }, { x: 128, y: 260 }]
const JUMP_GROUND_Y = 631
const JUMP = [
  { x: 81, y: 508, w: 101, h: 126, eyeX: 153.8, eyeY: 538.5 },
  { x: 354, y: 438, w: 96, h: 177, eyeX: 422.8, eyeY: 468 },
  { x: 624, y: 453, w: 99, h: 131, eyeX: 695.4, eyeY: 481 },
  { x: 898, y: 459, w: 98, h: 98, eyeX: 968.2, eyeY: 488 },
  { x: 1172, y: 454, w: 98, h: 131, eyeX: 1243.1, eyeY: 482 },
  { x: 1445, y: 435, w: 97, h: 180, eyeX: 1513.2, eyeY: 465 },
  { x: 1713, y: 510, w: 101, h: 124, eyeX: 1785.7, eyeY: 540.5 }
]
const IDLE = { x: 1986, y: 473, w: 92, h: 129, centerX: 2031.5, topY: 476, bottomY: 602 }
const IDLE_HIPS = [{ x: 2002.8, y: 601 }, { x: 2059, y: 601 }]
//
// The idle eyes (ring centres, left then right) and the pupil painted into
// them, measured from the run/jump eyes: a near-black disc of PUPIL_R that
// sits PUPIL_TRAVEL off the eye's centre when it looks aside, with a light
// notch (the glint) on its upper left — GLINT_X/Y off the pupil's centre,
// GLINT_R wide, cutting GLINT_CUT of the pupil away. Sheet px.
//
const IDLE_EYES = [{ x: 2018, y: 502.3 }, { x: 2048.6, y: 502.3 }]
const PUPIL_R = 5.2
const PUPIL_TRAVEL = 5
const GLINT_X = -3.4
const GLINT_Y = -2.8
const GLINT_R = 1.9
const GLINT_CUT = 0.7
//
// A lid closing over an open eye (the hero dozing off): its edge is a
// LID_LINE_W stroke across the ring (EYE_RING_R, the ring line's middle)
// sagging LID_SAG at the middle; the pupil shows only below it. At lid 0
// the edge stands EYE_INNER_R above the eye's centre, at 1 as far below.
// Sheet px.
//
const EYE_RING_R = 9.8
const EYE_INNER_R = 8.5
//
// An eye all in all, out to its ring's outer edge: EYE_OUTER_R round its
// centre (sheet px) — the body round it no part of it.
//
const EYE_OUTER_R = 10.8
const LID_LINE_W = 2.2
//
// The body turning from the idle stance side on (bakeTurnFrames): his skin
// under an eye is taken from TURN_SKIN_DY px lower down and TURN_SKIN_DX
// nearer his middle (as wide as the eye and TURN_SKIN_PAD more, its edge
// fading out over that). Both eyes go round with the body as on a drum of
// TURN_EYE_DRUM px, by the same angle: the one from where the idle body has it
// to where the run body does, the other, ever narrower, out of sight round
// the side (under TURN_EYE_LEAST of its width it is not drawn). The body is worked out on
// TURN_FINE times finer rows and columns; an eye keeps TURN_EYE_INSET px inside its sides, off its
// contour.
//
const TURN_FINE = 3
const TURN_SOFT = 1.5
const TURN_EVEN = 3
const TURN_EYE_INSET = 1.6
const TURN_SKIN_DY = 42
const TURN_SKIN_DX = 10
const TURN_SKIN_PAD = 6
const TURN_EYE_DRUM = 14.5
const TURN_EYE_LEAST = 0.3
const LID_SAG = 2
//
// The bodies' bellies are painted darkening towards their bottom; next to
// the live legs (drawn in the body's own colour) that reads as a dark band. In
// the bottom BELLY_LIFT_BAND px above each column's bottom edge, the body's
// inside takes the colours of that column's pixels above the band, mirrored
// down (the sideways shading and the painted texture stay) — of the pixel
// just above the band where one is lighter or darker than that by more than
// BELLY_LIKE of it (the eye's or the outline's); pixels darker
// than BELLY_INSIDE_SHARE of it are the outline and its soft edge and stay.
//
const BELLY_LIFT_BAND = 10
const BELLY_INSIDE_SHARE = 0.75
const BELLY_LIKE = 0.06
const OPAQUE_ALPHA = 128
const HALF = 0.5
const RGBA = 4
//
// Keying the paper out: it is light (KEY_PAPER_MIN_LUM and up) and neutral
// (red and blue within KEY_NEUTRAL_SPREAD), the body is warm and the
// outline dark, so a flood from the sheet's border over paper pixels stops
// at every figure's outline. From there the outline's soft outer edge (a mix
// of outline and paper) is followed inwards up to KEY_EDGE_PX px, while it
// is lighter than KEY_EDGE_CORE_LUM — the outline's dark core stops it.
// Paper and edge pixels lighter than that core become the outline colour
// (CFG hero.sheetEdge), as opaque as they are darker than KEY_PAPER_LUM (and
// no more than they were) — a clean soft edge darker than that is kept:
// the edge stays soft, no light rim is left round a figure — also on a sheet
// exported with a clear background whose edge still holds the paper's white.
//
const KEY_PAPER_MIN_LUM = 215
const KEY_PAPER_LUM = 250
const KEY_NEUTRAL_SPREAD = 12
const KEY_EDGE_PX = 3
const KEY_EDGE_CORE_LUM = 110
const RGB = 3
export const JUMP_FRAME_COUNT = JUMP.length
const IDLE_SCALE = RUN_SCALE * (RUN_BODY.bottomY - RUN_BODY.topY) / (IDLE.bottomY - IDLE.topY)
//
// Where the legs meet the bodies' bottom contour, in FRAME_SIZE canvas px
// (run: back hip first; idle: left hip first).
//
export const RUN_HIP_POINTS = RUN_HIPS.map(hip => ({
  x: RUN_EYE_X + (hip.x - RUN_BODY.eyeX) * RUN_SCALE,
  y: RUN_BODY_BOTTOM_Y - (RUN_BODY.bottomY - hip.y) * RUN_SCALE
}))
export const IDLE_HIP_POINTS = IDLE_HIPS.map(hip => ({
  x: IDLE_CENTER_X + (hip.x - IDLE.centerX) * IDLE_SCALE,
  y: RUN_BODY_BOTTOM_Y - (IDLE.bottomY - hip.y) * IDLE_SCALE
}))
//
// The eyes in the baked frames, FRAME_SIZE canvas px (each its centre and
// its radius, EYE_OUTER_R): the idle frames' two (open or shut), the run
// body's one, each jump frame's one — what a look laid over him leaves
// as it is (the cave's mud).
//
export const IDLE_EYE_SPOTS = IDLE_EYES.map(eye => ({
  x: IDLE_CENTER_X + (eye.x - IDLE.centerX) * IDLE_SCALE,
  y: RUN_BODY_BOTTOM_Y - (IDLE.bottomY - eye.y) * IDLE_SCALE,
  r: EYE_OUTER_R * IDLE_SCALE
}))
export const RUN_EYE_SPOTS = [{
  x: RUN_EYE_X,
  y: RUN_BODY_BOTTOM_Y - (RUN_BODY.bottomY - RUN_BODY.eyeY) * RUN_SCALE,
  r: EYE_OUTER_R * RUN_SCALE
}]
export const JUMP_EYE_SPOTS = JUMP.map(box => [{
  x: JUMP_EYE_X,
  y: FEET_Y - (JUMP_GROUND_Y - box.eyeY) * PICTURE_SCALE,
  r: EYE_OUTER_R * PICTURE_SCALE
}])
//
// The sheet is kept only as keyed (keyOutBackground): the picture drawn
// back to its original's size is given back once its paper is keyed out.
//
const sheet = lazyPicture(URL, keyOutBackground, true)
const FULL_TURN = Math.PI * 2
let picture = null
let white = null

/**
 * Waits for the hero sheet and keys its paper out (once per page).
 * @returns {Promise<void>}
 */
export async function load() {
  if (picture) return
  const keyed = await pictureOf(sheet)
  if (!keyed) throw new Error('Could not load the hero sheet')
  picture ??= keyed
}

/**
 * The leg-less run body in a FRAME_SIZE canvas (null until load() has resolved).
 * @returns {HTMLCanvasElement|null}
 */
export function bakeRunBody() {
  if (!picture) return null
  const box = RUN_BODY
  const canvas = bakeBox(picture, box, RUN_EYE_X - (box.eyeX - box.x) * RUN_SCALE, RUN_BODY_BOTTOM_Y - (box.bottomY - box.y) * RUN_SCALE, RUN_SCALE)
  liftBellyShading(canvas)
  return canvas
}

/**
 * The leg-less run body looking along `look` (a panic's darting eye, a look
 * down or up at something): its
 * painted pupil wiped out with the white of the idle stance's empty eye
 * (EYE_INNER_R px round its eye) and a pupil painted there as the idle
 * frames' are (null until load() has resolved).
 * @param {{x: number, y: number}} look - Look direction, length 0..1
 * @returns {HTMLCanvasElement|null}
 */
export function bakeRunBodyLooking(look) {
  if (!picture) return null
  const box = RUN_BODY
  const work = document.createElement('canvas')
  work.width = box.w
  work.height = box.h
  const ctx = work.getContext('2d')
  ctx.drawImage(picture, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h)
  ctx.fillStyle = eyeWhite()
  ctx.beginPath()
  ctx.arc(box.eyeX - box.x, box.eyeY - box.y, EYE_INNER_R, 0, FULL_TURN)
  ctx.fill()
  const pupil = bakePupil()
  paintEye(ctx, pupil, box.eyeX - box.x, box.eyeY - box.y, look, 0)
  pupil.width = 0
  pupil.height = 0
  const canvas = bakeBox(work, { x: 0, y: 0, w: box.w, h: box.h }, RUN_EYE_X - (box.eyeX - box.x) * RUN_SCALE, RUN_BODY_BOTTOM_Y - (box.bottomY - box.y) * RUN_SCALE, RUN_SCALE)
  work.width = 0
  work.height = 0
  liftBellyShading(canvas)
  return canvas
}

/**
 * The frames of the leg-less body on its way from the idle stance to side on
 * (facing right): the idle body turning into the run one, every row of it as
 * wide and where it would be by then, one eye going over to where the run body
 * has its, the other out of sight round its side (none until load() has
 * resolved).
 * @param {number} count - How many: the last one all side on
 * @param {Array<{x: number, y: number}>} looks - Where his eyes look, length 0..1
 * @param {function(HTMLCanvasElement, number, number): void} take - Given each frame as it is baked: its picture, its index, its look's index
 */
export function bakeTurnFrames(count, looks, take) {
  if (!picture) return
  const from = placed(IDLE, IDLE_CENTER_X - (IDLE.centerX - IDLE.x) * IDLE_SCALE, IDLE_SCALE)
  const to = placed(RUN_BODY, RUN_EYE_X - (RUN_BODY.eyeX - RUN_BODY.x) * RUN_SCALE, RUN_SCALE)
  const bodies = [bareBody(from), bareBody(to)]
  for (let i = 0; i < count; i++) bakeTurnedBody(bodies, from, to, (i + 1) / count, looks).forEach((canvas, l) => take(canvas, i, l))
}

/**
 * The eyes of a frame bakeTurnFrames gives: the one that stays, and the other
 * while it is in sight.
 * @param {number} turn - How far round, 0 idle … 1 side on
 * @returns {Array<{x: number, y: number, r: number, narrow: number}>} Frame px, `narrow`: its width's share
 */
export function turnEyeSpots(turn) {
  const [stays, goes] = IDLE_EYE_SPOTS
  const [side] = RUN_EYE_SPOTS
  const y = mix(stays.y, side.y, turn)
  const idleMiddle = (stays.x + goes.x) / 2
  const sideMiddle = RUN_EYE_X + (RUN_BODY.x + RUN_BODY.w / 2 - RUN_BODY.eyeX) * RUN_SCALE
  const middle = mix(idleMiddle, sideMiddle, turn)
  const apart = Math.asin((goes.x - idleMiddle) / TURN_EYE_DRUM)
  const round = (apart + Math.asin((side.x - sideMiddle) / TURN_EYE_DRUM)) * turn
  const spots = [{ x: middle + Math.sin(round - apart) * TURN_EYE_DRUM, y, r: stays.r, narrow: 1 }]
  const narrow = Math.cos(round + apart) / Math.cos(apart)
  return narrow < TURN_EYE_LEAST ? spots : [...spots, { x: middle + Math.sin(round + apart) * TURN_EYE_DRUM, y, r: goes.r, narrow }]
}

/**
 * How far a jump frame's feet stand over the jump row's ground line once
 * baked (canvas px: the frame drawn that much lower stands on the ground).
 * @param {number} frame - Jump frame index
 * @returns {number}
 */
export function jumpFeetLift(frame) {
  const box = JUMP[frame]
  return (JUMP_GROUND_Y - (box.y + box.h - JUMP_BOX_MARGIN)) * PICTURE_SCALE
}

/**
 * One jump frame in a FRAME_SIZE canvas (null until load() has resolved).
 * @param {number} frame - 0..JUMP_FRAME_COUNT-1
 * @returns {HTMLCanvasElement|null}
 */
export function bakeJumpFrame(frame) {
  const box = JUMP[frame]
  return picture && bakeBox(picture, box, JUMP_EYE_X - (box.eyeX - box.x) * PICTURE_SCALE, FEET_Y - (JUMP_GROUND_Y - box.y) * PICTURE_SCALE)
}

/**
 * The idle stance in a FRAME_SIZE canvas with a pupil painted into each
 * open eye (null until load() has resolved). A pupil is a look direction
 * {x, y} of length 0..1 (0: straight ahead, 1: against the eye's rim);
 * null keeps that eye shut (its empty ring reads as a closed lid). A lid
 * above 0 closes over both open eyes that far (1: down to the ring's bottom).
 * @param {Array<{x: number, y: number}|null>} pupils - Left eye, right eye
 * @param {number} [lid=0] - How far the lids have closed (0..1)
 * @returns {HTMLCanvasElement|null}
 */
export function bakeIdleFrame(pupils, lid = 0) {
  if (!picture) return null
  const work = document.createElement('canvas')
  work.width = IDLE.w
  work.height = IDLE.h
  const ctx = work.getContext('2d')
  ctx.drawImage(picture, IDLE.x, IDLE.y, IDLE.w, IDLE.h, 0, 0, IDLE.w, IDLE.h)
  const pupil = bakePupil()
  pupils.forEach((look, i) => look && paintEye(ctx, pupil, IDLE_EYES[i].x - IDLE.x, IDLE_EYES[i].y - IDLE.y, look, lid))
  pupil.width = 0
  pupil.height = 0
  const canvas = bakeBox(work, { x: 0, y: 0, w: IDLE.w, h: IDLE.h }, IDLE_CENTER_X - (IDLE.centerX - IDLE.x) * IDLE_SCALE, RUN_BODY_BOTTOM_Y - (IDLE.bottomY - IDLE.y) * IDLE_SCALE, IDLE_SCALE)
  work.width = 0
  work.height = 0
  liftBellyShading(canvas)
  return canvas
}
//
// The sheet on a canvas with its paper keyed out (an already transparent
// sheet passes through: its clear pixels count as paper too).
//
function keyOutBackground(img) {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const paper = floodPaper(image)
  const edge = parseHex(CFG.visual.colors.hero.sheetEdge)
  const edgeLum = (edge[0] + edge[1] + edge[2]) / RGB
  const px = image.data
  paper.forEach((isPaper, j) => {
    const i = j * RGBA
    if (!isPaper || px[i + 3] === 0) return
    const lum = (px[i] + px[i + 1] + px[i + 2]) / RGB
    if (lum < KEY_EDGE_CORE_LUM) return
    const alpha = Math.round(255 * Math.max(0, Math.min(1, (KEY_PAPER_LUM - lum) / (KEY_PAPER_LUM - edgeLum))))
    px[i] = edge[0]
    px[i + 1] = edge[1]
    px[i + 2] = edge[2]
    px[i + 3] = Math.min(px[i + 3], alpha)
  })
  ctx.putImageData(image, 0, 0)
  return canvas
}
//
// Which pixels are paper: those reached from the sheet's border through
// clear, or light and neutral, pixels.
//
// Queue each pixel once. Reuse the flood's queue for the soft edge so a
// full sheet needs no growing stacks or per-pixel neighbour arrays.
//
function floodPaper(image) {
  const { width: w, height: h, data: px } = image
  const paper = new Uint8Array(w * h)
  const queue = new Int32Array(w * h)
  let end = 0
  function visit(j, soft) {
    if (paper[j]) return
    const i = j * RGBA
    if (soft ? (px[i] + px[i + 1] + px[i + 2]) / RGB < KEY_EDGE_CORE_LUM : !isPaperPixel(px, i)) return
    paper[j] = 1
    queue[end++] = j
  }
  function spread(j, soft) {
    const x = j % w
    if (x > 0) visit(j - 1, soft)
    if (x < w - 1) visit(j + 1, soft)
    if (j >= w) visit(j - w, soft)
    if (j < w * (h - 1)) visit(j + w, soft)
  }
  for (let x = 0; x < w; x++) {
    visit(x, false)
    visit((h - 1) * w + x, false)
  }
  for (let y = 1; y < h - 1; y++) {
    visit(y * w, false)
    visit(y * w + w - 1, false)
  }
  for (let i = 0; i < end; i++) spread(queue[i], false)
  //
  // First expand from all paper, then from just the last ring.
  //
  let start = 0
  for (let step = 0; step < KEY_EDGE_PX && start < end; step++) {
    const limit = end
    while (start < limit) spread(queue[start++], true)
  }
  return paper
}
function isPaperPixel(px, i) {
  if (px[i + 3] < OPAQUE_ALPHA) return true
  return (px[i] + px[i + 1] + px[i + 2]) / RGB >= KEY_PAPER_MIN_LUM && Math.abs(px[i] - px[i + 2]) <= KEY_NEUTRAL_SPREAD
}
//
// A leg-less body's sheet box and where it lies in a frame (px).
//
function placed(box, x, scale) {
  return { box, x, y: RUN_BODY_BOTTOM_Y - (box.bottomY - box.y) * scale, w: box.w * scale, h: box.h * scale }
}
//
// The turned body at `turn` (0 idle … 1 side on), one frame a look: both
// bodies laid over each other, each row of either stretched to the width
// between theirs. Worked out on the pixels, TURN_FINE × TURN_FINE points in
// each: drawn row by row his sides came out in steps, their contour broken.
//
function bakeTurnedBody(bodies, from, to, turn, looks) {
  const y1 = mix(from.y + bodies[0].top * IDLE_SCALE, to.y + bodies[1].top * RUN_SCALE, turn)
  const y2 = mix(from.y + from.h, to.y + to.h, turn)
  const canvas = document.createElement('canvas')
  canvas.width = FRAME_SIZE
  canvas.height = FRAME_SIZE
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(FRAME_SIZE, FRAME_SIZE)
  const sum = new Float32Array(FRAME_SIZE * RGBA)
  const inside = new Path2D()
  for (let row = Math.floor(y1) - 1; row < Math.min(FRAME_SIZE, y2 + 1); row++) {
    sum.fill(0)
    for (let j = 0; j < TURN_FINE; j++) {
      const y = row + (j + HALF) / TURN_FINE
      const down = (y - y1) / (y2 - y1)
      const spans = bodies.map(body => rowSpan(body, down))
      const x = mix(spans[0].x, spans[1].x, turn)
      const w = mix(spans[0].w, spans[1].w, turn)
      bodies.forEach((body, i) => addRow(sum, body, spans[i], x, w, i ? turn : 1 - turn))
      w > TURN_EYE_INSET * 2 && inside.rect(x + TURN_EYE_INSET, row + j / TURN_FINE, w - TURN_EYE_INSET * 2, 1 / TURN_FINE)
    }
    keepRow(image.data, sum, row)
  }
  ctx.putImageData(image, 0, 0)
  liftBellyShading(canvas)
  const others = looks.slice(1).map(() => copyOf(canvas))
  return [canvas, ...others].map((frame, i) => withTurnedEyes(frame, inside, turn, looks[i]))
}
//
// One line of points of a body, `share` of it, stretched to lie from `x`, `w`
// px wide (and TURN_SOFT px past that either side: its soft edge), added to a
// row of the frame, the colours times their opacity.
//
function addRow(sum, body, span, x, w, share) {
  if (share <= 0 || w <= 0) return
  const { px, box } = body
  const last = box.w - 1
  const row = Math.max(0, Math.min(box.h - 1, span.row))
  const above = Math.floor(row)
  const under = Math.min(box.h - 1, above + 1)
  const v = row - above
  const first = Math.max(0, Math.floor((x - TURN_SOFT) * TURN_FINE))
  const end = Math.min(FRAME_SIZE * TURN_FINE, Math.ceil((x + w + TURN_SOFT) * TURN_FINE))
  for (let i = first; i < end; i++) {
    const at = span.from + ((i + HALF) / TURN_FINE - x) / w * span.long - HALF
    if (at < 0 || at >= last) continue
    const left = Math.floor(at)
    const u = at - left
    const out = Math.floor(i / TURN_FINE) * RGBA
    addPoint(sum, out, px, (above * box.w + left) * RGBA, (1 - u) * (1 - v) * share)
    addPoint(sum, out, px, (above * box.w + left + 1) * RGBA, u * (1 - v) * share)
    addPoint(sum, out, px, (under * box.w + left) * RGBA, (1 - u) * v * share)
    addPoint(sum, out, px, (under * box.w + left + 1) * RGBA, u * v * share)
  }
}
function addPoint(sum, out, px, at, share) {
  const alpha = px[at + 3] * share
  sum[out] += px[at] * alpha
  sum[out + 1] += px[at + 1] * alpha
  sum[out + 2] += px[at + 2] * alpha
  sum[out + 3] += alpha
}
function keepRow(data, sum, row) {
  for (let x = 0; x < FRAME_SIZE; x++) {
    const alpha = sum[x * RGBA + 3]
    if (alpha <= 0) continue
    const at = (row * FRAME_SIZE + x) * RGBA
    data[at] = sum[x * RGBA] / alpha
    data[at + 1] = sum[x * RGBA + 1] / alpha
    data[at + 2] = sum[x * RGBA + 2] / alpha
    data[at + 3] = alpha / (TURN_FINE * TURN_FINE)
  }
}
//
// A turned body's frame with his eyes on it, kept `inside` its sides.
//
function withTurnedEyes(canvas, inside, turn, look) {
  const ctx = canvas.getContext('2d')
  ctx.clip(inside)
  ctx.globalCompositeOperation = 'source-atop'
  turnEyeSpots(turn).reverse().forEach(eye => stampEye(ctx, look, eye.x, eye.y, eye.narrow))
  return canvas
}
function copyOf(canvas) {
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d').drawImage(canvas, 0, 0)
  return copy
}
//
// A placed body's picture (sheet px) with its eyes painted over, and where
// every row of it begins and ends, from its first row that has any (`top`).
//
function bareBody(body) {
  const { box } = body
  const canvas = document.createElement('canvas')
  canvas.width = box.w
  canvas.height = box.h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(picture, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h)
  eyesOf(box).forEach(eye => coverEye(ctx, eye, box))
  const px = ctx.getImageData(0, 0, box.w, box.h).data
  const rows = Array.from({ length: box.h }, (_, y) => {
    let from = 0
    let to = box.w
    while (from < box.w && px[(y * box.w + from) * RGBA + 3] < OPAQUE_ALPHA) from++
    while (to > from && px[(y * box.w + to - 1) * RGBA + 3] < OPAQUE_ALPHA) to--
    return { from: from - softPart(px, y * box.w + from, -1), to: to + softPart(px, y * box.w + to - 1, 1) }
  })
  canvas.width = 0
  canvas.height = 0
  return { ...body, px, rows, top: rows.findIndex(row => row.to > row.from), bottom: rows.findLastIndex(row => row.to > row.from) }
}
//
// How far past an outermost solid pixel its row's edge lies (px, HALF of it
// where the next one is clear): where the opacity comes down to OPAQUE_ALPHA.
//
function softPart(px, at, way) {
  const solid = px[at * RGBA + 3]
  const next = px[(at + way) * RGBA + 3] ?? 0
  return solid > next ? (solid - OPAQUE_ALPHA) / (solid - next) - HALF : 0
}
//
// A bare body's row at a share of the way down it (past its ends the row
// beyond them, as wide as the last one): which it is and what of it
// is solid (sheet px, evened out over TURN_EVEN rows either way), and where
// that lies in a frame.
//
function rowSpan(body, down) {
  const row = body.top + (body.bottom - body.top) * down
  let from = 0
  let to = 0
  for (let i = -TURN_EVEN; i <= TURN_EVEN; i++) {
    const near = body.rows[Math.max(body.top, Math.min(body.bottom, Math.round(row) + i))]
    from += near.from / (TURN_EVEN * 2 + 1)
    to += near.to / (TURN_EVEN * 2 + 1)
  }
  const scale = body.w / body.box.w
  return { row, from, long: to - from, x: body.x + from * scale, w: (to - from) * scale }
}
function eyesOf(box) {
  return box === IDLE ? IDLE_EYES : [{ x: box.eyeX, y: box.eyeY }]
}
//
// An eye painted over with the skin from under it, the patch soft-edged.
//
function coverEye(ctx, eye, box) {
  const r = EYE_OUTER_R + TURN_SKIN_PAD
  const patch = document.createElement('canvas')
  patch.width = Math.ceil(r) * 2
  patch.height = patch.width
  const c = patch.width / 2
  const pctx = patch.getContext('2d')
  const soft = pctx.createRadialGradient(c, c, EYE_OUTER_R + 1, c, c, r)
  soft.addColorStop(0, '#000000ff')
  soft.addColorStop(1, '#00000000')
  pctx.fillStyle = soft
  pctx.fillRect(0, 0, patch.width, patch.height)
  pctx.globalCompositeOperation = 'source-in'
  pctx.drawImage(picture, eye.x - c + TURN_SKIN_DX * (eye.x > box.x + box.w / 2 ? -1 : 1), eye.y - c + TURN_SKIN_DY, patch.width, patch.height, 0, 0, patch.width, patch.height)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.drawImage(patch, eye.x - box.x - c, eye.y - box.y - c)
  patch.width = 0
  patch.height = 0
}
//
// An idle eye looking along `look`, set in a frame at (x, y), its width
// `narrow` of itself.
//
function stampEye(ctx, look, x, y, narrow) {
  const size = Math.ceil(EYE_OUTER_R) * 2
  const half = size / 2
  const eye = document.createElement('canvas')
  eye.width = size
  eye.height = size
  const ectx = eye.getContext('2d')
  ectx.beginPath()
  ectx.arc(half, half, EYE_OUTER_R, 0, FULL_TURN)
  ectx.clip()
  ectx.drawImage(picture, IDLE_EYES[0].x - half, IDLE_EYES[0].y - half, size, size, 0, 0, size, size)
  const pupil = bakePupil()
  paintEye(ectx, pupil, half, half, look, 0)
  pupil.width = 0
  pupil.height = 0
  const h = size * IDLE_SCALE
  ctx.drawImage(eye, x - h * narrow / 2, y - h / 2, h * narrow, h)
  eye.width = 0
  eye.height = 0
}
function mix(a, b, share) {
  return a + (b - a) * share
}
//
// A sheet box scaled into a fresh FRAME_SIZE canvas with its top-left at (x, y).
//
function bakeBox(source, box, x, y, scale = PICTURE_SCALE) {
  const canvas = document.createElement('canvas')
  canvas.width = FRAME_SIZE
  canvas.height = FRAME_SIZE
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, box.x, box.y, box.w, box.h, x, y, box.w * scale, box.h * scale)
  return canvas
}
//
// Evens out a body's darkening belly bottom, column by column: its rows
// take the rows over them mirrored — one row drawn out down all of them
// left upright stripes on the belly.
//
function liftBellyShading(canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const image = ctx.getImageData(0, 0, FRAME_SIZE, FRAME_SIZE)
  for (let x = 0; x < FRAME_SIZE; x++) liftBellyColumn(image.data, x)
  ctx.putImageData(image, 0, 0)
}
function liftBellyColumn(px, x) {
  let bottom = FRAME_SIZE - 1
  while (bottom >= 0 && px[(bottom * FRAME_SIZE + x) * RGBA + 3] < OPAQUE_ALPHA) bottom--
  const refY = bottom - BELLY_LIFT_BAND
  if (refY < 0) return
  const ref = (refY * FRAME_SIZE + x) * RGBA
  if (px[ref + 3] < OPAQUE_ALPHA) return
  const refLum = px[ref] + px[ref + 1] + px[ref + 2]
  for (let y = refY + 1; y <= bottom; y++) {
    const i = (y * FRAME_SIZE + x) * RGBA
    if (px[i] + px[i + 1] + px[i + 2] < refLum * BELLY_INSIDE_SHARE) continue
    const over = ((refY * 2 - y) * FRAME_SIZE + x) * RGBA
    const from = Math.abs(px[over] + px[over + 1] + px[over + 2] - refLum) > refLum * BELLY_LIKE ? ref : over
    px[i] = px[from]
    px[i + 1] = px[from + 1]
    px[i + 2] = px[from + 2]
  }
}
//
// One open eye's pupil, under its lid when the lid has started closing:
// the pupil is clipped to below the lid's edge, and the edge is drawn.
//
function paintEye(ctx, pupil, cx, cy, look, lid) {
  const px = cx + look.x * PUPIL_TRAVEL - pupil.width / 2
  const py = cy + look.y * PUPIL_TRAVEL - pupil.height / 2
  if (lid <= 0) {
    ctx.drawImage(pupil, px, py)
    return
  }
  const lidY = cy - EYE_INNER_R + lid * EYE_INNER_R * 2
  const halfW = Math.sqrt(Math.max(0, EYE_RING_R * EYE_RING_R - (lidY - cy) * (lidY - cy)))
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(cx - halfW, lidY)
  ctx.quadraticCurveTo(cx, lidY + LID_SAG * 2, cx + halfW, lidY)
  ctx.lineTo(cx + EYE_RING_R, cy + EYE_RING_R)
  ctx.lineTo(cx - EYE_RING_R, cy + EYE_RING_R)
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(pupil, px, py)
  ctx.restore()
  ctx.strokeStyle = CFG.visual.colors.hero.eyeLid
  ctx.lineWidth = LID_LINE_W
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx - halfW, lidY)
  ctx.quadraticCurveTo(cx, lidY + LID_SAG * 2, cx + halfW, lidY)
  ctx.stroke()
}
//
// The white of the idle stance's empty eye (read once off the sheet).
//
function eyeWhite() {
  if (white) return white
  const [r, g, b] = picture.getContext('2d', { willReadFrequently: true }).getImageData(Math.round(IDLE_EYES[0].x), Math.round(IDLE_EYES[0].y), 1, 1).data
  white = `rgb(${r}, ${g}, ${b})`
  return white
}
//
// One pupil at sheet scale, centred in its canvas: the dark disc with the
// glint notch cut out of it.
//
function bakePupil() {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(PUPIL_R * 2) + 2
  canvas.height = canvas.width
  const ctx = canvas.getContext('2d')
  const c = canvas.width / 2
  ctx.fillStyle = CFG.visual.colors.hero.eyePupil
  ctx.beginPath()
  ctx.arc(c, c, PUPIL_R, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.globalAlpha = GLINT_CUT
  ctx.beginPath()
  ctx.arc(c + GLINT_X, c + GLINT_Y, GLINT_R, 0, Math.PI * 2)
  ctx.fill()
  return canvas
}
