import * as Ink from '../../../utils/loader-ink.js'
import { FOREST_PAL } from './forest-palette.js'
import { FOREST_EYE_LIT_FRAC, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y } from './forest-eye-light.js'
//
// The forest's stalk-eye as the loader draws it (loader-stalk-eye.js): the
// level's own (forest-chain-buoy.js, forest-eye-berry.js), in its inks and its
// sizes — a dull red stalk tapering to the eye, a lit line up its left side,
// a side stem with a round tip on every joint, a white eye-berry with a shaded
// underside, a lid sliding over it from the left. A change of the level's is
// made here too. Drawn off the page's thread too (loader-worker.js), so
// nothing of the page is used here.
//
const C = FOREST_PAL.forestEyeFlower
const PX = 1.4
//
// The stalk: SEGMENT px between its joints; as wide at its foot as STALK of
// a segment's width (SEGMENT_W), TIP of that at the eye; its contour CONTOUR
// px wider than it; its lit line LIGHT of its width, LIFT of it to the left.
//
const SEGMENT = 26
const SEGMENT_W = 4.1
const STALK = 1.6
const TIP = 0.6
const CONTOUR = 2
const LIGHT = 0.42
const LIFT = 0.18
const W_BASE = SEGMENT_W * STALK
const W_TIP = W_BASE * TIP
//
// Its side stems, turn about to the left and to the right: LEN long, a little
// more or less by LEN_WOBBLE (WOBBLE_FREQ rad a joint), W wide, their round
// tips BALL in radius, DROP px back toward the foot. One comes out over GROW px of
// the stalk grown past it.
//
const ARM = { len: SEGMENT_W * 2.6, wobble: SEGMENT_W * 0.35, wobbleFreq: 1.17, w: SEGMENT_W * 0.72, ball: SEGMENT_W * 0.95, drop: SEGMENT_W * 0.35, grow: 12 }
//
// The eye: its white's radius, the pupil's, how near its rim that comes, the
// ring round it. The lid's edge bows LID_BULGE of the radius, its ends
// LID_OVERHANG px past the ring, LID_EDGE px wide.
//
const EYE_R = 11
const PUPIL_R = 4.5
const PUPIL_MARGIN = 0.75
const RING = 1.5
const LID_R = EYE_R + RING * 0.5
const LID_BULGE = EYE_R * 0.9
const LID_SIDE = LID_R + 2
const LID_EDGE = 1.1
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * The forest's look of the loader's stalk-eye (loader-stalk-eye.js create).
 */
export const LOOK = { px: PX, pupilOut: EYE_R - PUPIL_R - PUPIL_MARGIN, drawStalk, drawEye }

//
// In the level's three passes: every contour, every fill, the lit line — so the
// contour stays on the outer silhouette alone.
//
function drawStalk(ctx, line, len) {
  drawBody(ctx, line, len, C.stalkContour, CONTOUR)
  drawBody(ctx, line, len, C.stalk, 0)
  Ink.band(ctx, line, W_BASE * LIGHT, W_TIP * LIGHT, C.stalkLight, i => LIFT * Ink.widthAt(W_BASE, W_TIP, i / (line.length - 1)))
}
function drawBody(ctx, line, len, color, pad) {
  Ink.band(ctx, line, W_BASE + pad, W_TIP + pad, color)
  for (let i = 1; i * SEGMENT < len; i++) drawArm(ctx, Ink.pointOn(line, i * SEGMENT), i, Math.min(1, (len - i * SEGMENT) / ARM.grow), color, pad)
}
function drawArm(ctx, at, i, grown, color, pad) {
  const out = (ARM.len + Math.sin(i * ARM.wobbleFreq) * ARM.wobble) * grown * (i % 2 ? -1 : 1)
  const x = at.x + at.nx * out - at.tx * ARM.drop
  const y = at.y + at.ny * out - at.ty * ARM.drop
  Ink.line(ctx, at.x, at.y, x, y, color, ARM.w + pad)
  Ink.disc(ctx, x, y, ARM.ball * grown + pad * HALF, color)
}
function drawEye(ctx, pupilX, pupilY, lid) {
  Ink.disc(ctx, 0, 0, EYE_R + RING, C.contour)
  Ink.disc(ctx, 0, 0, EYE_R, C.berryShade)
  Ink.disc(ctx, EYE_R * FOREST_SUN_LIT_OFFSET_X, EYE_R * FOREST_SUN_LIT_OFFSET_Y, EYE_R * FOREST_EYE_LIT_FRAC, C.berry)
  Ink.disc(ctx, pupilX, pupilY, PUPIL_R, C.pupil)
  lid > 0 && drawLid(ctx, lid)
}
//
// The lid `close` of the way across from the left, its edge bowed; the ring
// goes on top of it.
//
function drawLid(ctx, close) {
  const edge = -LID_R - LID_BULGE * HALF + (LID_R * 2 + LID_BULGE * HALF) * close
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, LID_R, 0, TAU)
  ctx.clip()
  ctx.beginPath()
  ctx.moveTo(-LID_SIDE, -LID_SIDE)
  ctx.lineTo(edge, -LID_SIDE)
  ctx.quadraticCurveTo(edge + LID_BULGE, 0, edge, LID_SIDE)
  ctx.lineTo(-LID_SIDE, LID_SIDE)
  ctx.closePath()
  ctx.fillStyle = C.stem
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(edge, -LID_SIDE)
  ctx.quadraticCurveTo(edge + LID_BULGE, 0, edge, LID_SIDE)
  Ink.stroke(ctx, C.contour, LID_EDGE)
  ctx.restore()
  ctx.beginPath()
  ctx.arc(0, 0, LID_R, 0, TAU)
  Ink.stroke(ctx, C.contour, RING)
}
