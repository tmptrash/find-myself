import * as Bark from '../../../utils/loader-bark.js'
import * as Branch from '../../../utils/loader-branch.js'
import * as Ink from '../../../utils/loader-ink.js'
import * as Twig from '../../../utils/loader-twig.js'
import { FOREST_EYE_LIT_FRAC, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y } from '../../forest/utils/forest-eye-light.js'
import { CAVE_CFG } from '../cfg.js'
import { BULB_EYE, halfHeight, lowerEdge, upperEdge } from './cave-bulb-eye.js'
import { PLAN, THICK } from './cave-loader-branch.js'
//
// The cave's stalk-eye as the loader draws it (loader-stalk-eye.js): an old
// root wound round with rootlets, in the owner's painting of it (cave-loader-branch.js), its lids
// covered with its bark. Till that painting is in (a slow line), a plain one in its
// colours: a stalk of bark (loader-bark.js) tapering to the eye, a forked rootlet
// on every joint, moss on the eye's ring, its lids shutting as the level's own do
// (cave-bulb-eye.js). Drawn off the page's thread too
// (loader-worker.js), so nothing of the page is used here.
//
const C = { ...CAVE_CFG.creature, ...CAVE_CFG.loaderEye }
const PX = 1.2
const BARK_SEED = 7309
//
// How big the level's stalk-eyes stand (its STALK_EYE_SCALE): what is as big as
// that is given by it.
//
const SCALE = 0.6
//
// The stalk: its widths at the foot and at the eye (as thin as the painted one is laid), its contour CONTOUR px
// wider.
//
const W_BASE = 15 * SCALE * THICK
const W_TIP = 9 * SCALE * THICK
const CONTOUR = 2.4
//
// Its rootlets, one a joint (loader-twig.js), TWIG_W wide.
//
const TWIG = { step: 24, len: 13, wobble: 3, wobbleFreq: 1.17, drop: 3, grow: 14, fork: 0.5, forkBack: 0.5 }
const TWIG_W = 1.7
//
// The eye: its ball's radius, the contour round it (RING) and the wood round that (WOOD), its pupil and iris, the glint
// on that; its lids' edges laid through LID_COLS + 1 points, each a rim
// LID_RIM px wide.
//
const EYE_R = 26 * SCALE
const RING = 1.8
const WOOD = 4
const PUPIL_R = EYE_R * 0.3
const IRIS_R = PUPIL_R * 1.55
const GLINT = { x: PUPIL_R * 0.3, y: PUPIL_R * -0.35, r: PUPIL_R * 0.26 }
const LOOK_OUT = EYE_R * 0.4
const LID_COLS = 16
const LID_PAD = 2
const LID_RIM = 1.4
//
// The moss on its ring, its clumps the darkest first: [their middle from the eye's,
// radius].
//
const MOSS = {
  moss: [[-13, -16, 3.6], [-6, -20, 3.4], [6, -20, 4], [13, -16.5, 4.2], [18, -11.5, 3]],
  mossLight: [[-13.5, -17, 2], [7, -21.5, 2.3], [13.5, -18, 2.4]]
}
//
// The painted eye: its ball's radius; where its lids meet, rad round the ball
// down from its middle.
//
const PAINTED_R = 16
//
// The painting has it bigger than the forest's: drawn so much smaller, the balls of both are alike.
//
const EYE_SHARE = 0.8
const LIDS_MEET = 0.42
const QUARTER = Math.PI / 2
const TAU = Math.PI * 2
const BARK = Bark.create(PX, BARK_SEED, C)

/**
 * The cave's look of the loader's stalk-eye (loader-stalk-eye.js create).
 */
export const LOOK = { px: PX, pupilOut: LOOK_OUT, drawStalk, drawEye }

//
// The painted root, once it is in.
//
function drawStalk(ctx, line, len, kit, time) {
  kit ? Branch.onDraw(PLAN, kit, ctx, line, len, PX, time, C) : drawPlainStalk(ctx, line, len)
}
//
// Every contour, then every rootlet, then the stalk over their roots.
//
function drawPlainStalk(ctx, line, len) {
  const twigs = Twig.along(TWIG, line, len)
  Ink.band(ctx, line, W_BASE + CONTOUR, W_TIP + CONTOUR, C.contour)
  twigs.forEach(twig => Twig.onDraw(ctx, twig, C.contour, TWIG_W + CONTOUR))
  twigs.forEach(twig => Twig.onDraw(ctx, twig, C.light, TWIG_W))
  Bark.onDraw(BARK, ctx, line, len, W_BASE, W_TIP)
  Bark.drawMoss(BARK, ctx, line, len, W_BASE, W_TIP)
}
//
// The painted eye, its lids drawn only as they shut, or the plain one.
//
function drawEye(ctx, pupilX, pupilY, lid, kit) {
  ctx.save()
  ctx.scale(EYE_SHARE, EYE_SHARE)
  if (kit) {
    Branch.drawEye(PLAN, kit, ctx, PX, pupilX, pupilY)
    lid > 0 && drawBarkLids(ctx, lid, kit)
  } else {
    drawPlainEye(ctx, pupilX, pupilY, lid)
  }
  ctx.restore()
}
//
// Its lids, round shells of bark: the lower one comes up to where they meet, the
// upper one down onto it.
//
function drawBarkLids(ctx, close, kit) {
  const lid = { px: PX, r: PAINTED_R, ink: C }
  Branch.drawLid(PLAN, kit, ctx, { ...lid, edge: -QUARTER + (QUARTER - LIDS_MEET) * close, turn: -QUARTER })
  Branch.drawLid(PLAN, kit, ctx, { ...lid, edge: -QUARTER + (LIDS_MEET + QUARTER) * close, turn: QUARTER })
}
//
// The eye: its wood and the moss on that; the ball; the lids over it.
//
function drawPlainEye(ctx, pupilX, pupilY, lid) {
  Ink.disc(ctx, 0, 0, EYE_R + RING + WOOD, C.contour)
  Ink.disc(ctx, 0, 0, EYE_R + WOOD, C.body)
  Object.entries(MOSS).forEach(([ink, clumps]) => clumps.forEach(([x, y, r]) => Ink.disc(ctx, x, y, r, C[ink])))
  Ink.disc(ctx, 0, 0, EYE_R + RING, C.contour)
  Ink.disc(ctx, 0, 0, EYE_R, C.scleraShade)
  Ink.disc(ctx, EYE_R * FOREST_SUN_LIT_OFFSET_X, EYE_R * FOREST_SUN_LIT_OFFSET_Y, EYE_R * FOREST_EYE_LIT_FRAC, C.sclera)
  Ink.disc(ctx, pupilX, pupilY, IRIS_R, C.irisOuter)
  Ink.disc(ctx, pupilX, pupilY, IRIS_R * BULB_EYE.irisInner, C.irisInner)
  Ink.disc(ctx, pupilX, pupilY, PUPIL_R, C.pupil)
  Ink.disc(ctx, pupilX + GLINT.x, pupilY + GLINT.y, GLINT.r, C.glint)
  lid > 0 && drawLids(ctx, lid)
}
//
// The lids as far shut as `close` (cave-bulb-eye.js), kept on the ball: the
// upper one and the lower one, then the rims along their edges.
//
function drawLids(ctx, close) {
  const R = EYE_R + RING
  const lower = edgeOf(R, close, lowerEdge)
  const upper = edgeOf(R, close, upperEdge)
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, R, 0, TAU)
  ctx.clip()
  layLid(ctx, lower, R + LID_PAD)
  ctx.fillStyle = C.body
  ctx.fill()
  layLid(ctx, upper, -R - LID_PAD)
  ctx.fill()
  drawRim(ctx, lower)
  drawRim(ctx, upper)
  ctx.restore()
}
//
// A lid's edge across the ball, kept on it.
//
function edgeOf(R, close, edgeAt) {
  return Array.from({ length: LID_COLS + 1 }, (_, i) => {
    const u = i / LID_COLS * 2 - 1
    const h = halfHeight(R, u)
    return { x: u * R, y: Math.max(-h, Math.min(h, edgeAt(R, u, close, 0))) }
  })
}
function layLid(ctx, edge, farY) {
  ctx.beginPath()
  edge.forEach(p => ctx.lineTo(p.x, p.y))
  ctx.lineTo(edge.at(-1).x, farY)
  ctx.lineTo(edge[0].x, farY)
  ctx.closePath()
}
function drawRim(ctx, edge) {
  ctx.beginPath()
  edge.forEach(p => ctx.lineTo(p.x, p.y))
  Ink.stroke(ctx, C.contour, LID_RIM + RING)
  Ink.stroke(ctx, C.lidRim, LID_RIM)
}
