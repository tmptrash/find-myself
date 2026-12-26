import * as Bark from '../../../utils/loader-bark.js'
import * as Branch from '../../../utils/loader-branch.js'
import * as Ink from '../../../utils/loader-ink.js'
import * as Twig from '../../../utils/loader-twig.js'
import { PLAN } from './forest-loader-branch.js'
import { FOREST_PAL } from './forest-palette.js'
import { FOREST_EYE_LIT_FRAC, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y } from './forest-eye-light.js'
//
// The forest's stalk-eye as the loader draws it (loader-stalk-eye.js): a living
// branch in the owner's painting of it (forest-loader-branch.js), its eye in a
// wooden ring, a lid of bark rolling over it from the left. Till that painting is
// in (a slow line), the same branch drawn plainly in its colours: a stalk of bark
// (loader-bark.js) tapering to the eye, a forked twig on every joint.
// Drawn off the page's thread too (loader-worker.js), so nothing of the page is
// used here.
//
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
// Its twigs, one a joint (loader-twig.js), TWIG_W wide.
//
const TWIG = { step: SEGMENT, len: SEGMENT_W * 2.6, wobble: SEGMENT_W * 0.35, wobbleFreq: 1.17, drop: SEGMENT_W * 0.35, grow: 12, fork: 0.5, forkBack: 0.5 }
const TWIG_W = SEGMENT_W * 0.36
//
// The eye: its white's radius, the pupil's, how near its rim that comes, the
// wooden ring round it, the glint on the plain pupil. The plain lid's edge bows
// LID_BULGE of the radius, its ends past its rim, LID_EDGE px wide; the bark one
// comes from the left turned LID_TURN rad up.
//
const EYE_R = 11
const PUPIL_R = 5
const PUPIL_MARGIN = 0.75
const GLINT = { x: PUPIL_R * -0.3, y: PUPIL_R * -0.33, r: PUPIL_R * 0.2 }
const RING = 2.4
const LID_R = EYE_R + 0.4
const LID_BULGE = EYE_R * 0.9
const LID_SIDE = LID_R + 2
const LID_EDGE = 1.1
const LID_TURN = 0.4
//
// The crown on its top (a plain one: see drawPlainEye), its clumps the darkest first: [their
// middle from the eye's, radius].
//
const CROWN = {
  moss: [[-5.5, -14.5, 3.4], [0, -16, 3.8], [6.5, -15, 4], [10.5, -13, 2.6]],
  mossLight: [[-6.5, -15.5, 1.9], [1, -17.5, 2.3], [7, -17, 2.6]]
}
const HALF = 0.5
const TAU = Math.PI * 2
const BARK = Bark.create(PX, BARK_SEED, INK)

/**
 * The forest's look of the loader's stalk-eye (loader-stalk-eye.js create).
 */
export const LOOK = { px: PX, pupilOut: EYE_R - PUPIL_R - PUPIL_MARGIN, drawStalk, drawEye }

//
// The painted branch, once it is in.
//
function drawStalk(ctx, line, len, kit, time) {
  kit ? Branch.onDraw(PLAN, kit, ctx, line, len, PX, time, INK) : drawPlainStalk(ctx, line, len)
}
//
// Every contour, then every twig, then the stalk over their roots — so the
// contour stays on the outer silhouette alone.
//
function drawPlainStalk(ctx, line, len) {
  const twigs = Twig.along(TWIG, line, len)
  Ink.band(ctx, line, W_BASE + CONTOUR, W_TIP + CONTOUR, INK.contour)
  twigs.forEach(twig => Twig.onDraw(ctx, twig, INK.contour, TWIG_W + CONTOUR))
  twigs.forEach(twig => Twig.onDraw(ctx, twig, INK.body, TWIG_W))
  Bark.onDraw(BARK, ctx, line, len, W_BASE, W_TIP)
  Bark.drawMoss(BARK, ctx, line, len, W_BASE, W_TIP)
}
function drawEye(ctx, pupilX, pupilY, lid, kit) {
  kit ? Branch.drawEye(PLAN, kit, ctx, PX, pupilX, pupilY) : drawPlainEye(ctx, pupilX, pupilY)
  lid > 0 && (kit ? drawBarkLid(ctx, lid, kit) : drawPlainLid(ctx, lid))
}
function drawPlainEye(ctx, pupilX, pupilY) {
  Object.entries(CROWN).forEach(([ink, clumps]) => clumps.forEach(([x, y, r]) => Ink.disc(ctx, x, y, r, INK[ink])))
  Ink.disc(ctx, 0, 0, EYE_R + RING, INK.contour)
  Ink.disc(ctx, 0, 0, EYE_R + RING - CONTOUR * HALF * HALF, INK.body)
  Ink.disc(ctx, 0, 0, EYE_R, INK.whiteShade)
  Ink.disc(ctx, EYE_R * FOREST_SUN_LIT_OFFSET_X, EYE_R * FOREST_SUN_LIT_OFFSET_Y, EYE_R * FOREST_EYE_LIT_FRAC, INK.white)
  Ink.disc(ctx, pupilX, pupilY, PUPIL_R, INK.pupil)
  Ink.disc(ctx, pupilX + GLINT.x, pupilY + GLINT.y, GLINT.r, INK.white)
}
//
// The painted eye's lid: a round shell of bark rolling over it from the left and
// a little from above.
//
function drawBarkLid(ctx, close, kit) {
  Branch.drawLid(PLAN, kit, ctx, { px: PX, r: LID_R, edge: (close - HALF) * Math.PI, turn: LID_TURN, ink: INK })
}
//
// The plain lid, `close` of the way across from the left, its edge bowed.
//
function drawPlainLid(ctx, close) {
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
  Ink.stroke(ctx, INK.contour, LID_EDGE)
  ctx.restore()
}
