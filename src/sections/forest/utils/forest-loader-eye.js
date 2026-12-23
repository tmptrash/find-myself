import * as Bark from '../../../utils/loader-bark.js'
import * as Ink from '../../../utils/loader-ink.js'
import { FOREST_PAL } from './forest-palette.js'
import { FOREST_EYE_LIT_FRAC, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y } from './forest-eye-light.js'
//
// The forest's stalk-eye as the loader draws it (loader-stalk-eye.js): the
// level's own (forest-chain-buoy.js, forest-eye-berry.js), in its shapes and its
// sizes — a stalk tapering to the eye, a side stem with a round tip on every
// joint, a white eye-berry with a shaded underside, a lid sliding over it from
// the left. The stalk is as big as a branch here and stands on a darkened
// backdrop: in the level's plain red it shone there, so it wears the trees' bark
// (loader-bark.js) in inks of its own. A change of the level's shapes is made here too. Drawn off the page's thread too (loader-worker.js), so
// nothing of the page is used here.
//
const C = FOREST_PAL.forestEyeFlower
const INK = FOREST_PAL.forestLoaderEye
const PX = 1.4
const BARK_SEED = 4127
//
// The stalk: SEGMENT px between its joints; as wide at its foot as STALK of
// a segment's width (SEGMENT_W), TIP of that at the eye; its contour CONTOUR
// px wider than it.
//
const SEGMENT = 26
const SEGMENT_W = 4.1
const STALK = 1.6
const TIP = 0.6
const CONTOUR = 2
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
// A round tip lit from the upper left as the stalk is: its bark, then its lit
// spot, `r` of its radius, `off` of it toward the light.
//
const BALL_BODY = { r: 0.76, off: 0.18 }
const BALL_LIT = { r: 0.34, off: 0.42 }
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
const BARK = Bark.create(PX, BARK_SEED, INK)

/**
 * The forest's look of the loader's stalk-eye (loader-stalk-eye.js create).
 */
export const LOOK = { px: PX, pupilOut: EYE_R - PUPIL_R - PUPIL_MARGIN, drawStalk, drawEye }

//
// Every contour, then every side stem, then the stalk over their roots — so the
// contour stays on the outer silhouette alone.
//
function drawStalk(ctx, line, len) {
  const arms = armsOf(line, len)
  Ink.band(ctx, line, W_BASE + CONTOUR, W_TIP + CONTOUR, INK.contour)
  arms.forEach(arm => drawArm(ctx, arm, INK.contour, CONTOUR))
  arms.forEach(arm => drawArm(ctx, arm, INK.shade, 0))
  Bark.onDraw(BARK, ctx, line, len, W_BASE, W_TIP)
  arms.forEach(arm => drawBall(ctx, arm))
  Bark.drawMoss(BARK, ctx, line, len, W_BASE, W_TIP)
}
//
// The side stems out on a stalk `len` px long: each one's root on it, its round
// tip's middle and radius.
//
function armsOf(line, len) {
  const arms = []
  for (let i = 1; i * SEGMENT < len; i++) arms.push(armAt(Ink.pointOn(line, i * SEGMENT), i, Math.min(1, (len - i * SEGMENT) / ARM.grow)))
  return arms
}
function armAt(at, i, grown) {
  const out = (ARM.len + Math.sin(i * ARM.wobbleFreq) * ARM.wobble) * grown * (i % 2 ? -1 : 1)
  return { at, x: at.x + at.nx * out - at.tx * ARM.drop, y: at.y + at.ny * out - at.ty * ARM.drop, r: ARM.ball * grown }
}
function drawArm(ctx, { at, x, y, r }, color, pad) {
  Ink.line(ctx, at.x, at.y, x, y, color, ARM.w + pad)
  Ink.disc(ctx, x, y, r + pad * HALF, color)
}
function drawBall(ctx, { x, y, r }) {
  Ink.disc(ctx, x + Bark.SUN.x * r * BALL_BODY.off, y + Bark.SUN.y * r * BALL_BODY.off, r * BALL_BODY.r, INK.body)
  Ink.disc(ctx, x + Bark.SUN.x * r * BALL_LIT.off, y + Bark.SUN.y * r * BALL_LIT.off, r * BALL_LIT.r, INK.light)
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
  ctx.fillStyle = INK.lid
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
