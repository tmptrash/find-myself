import * as Ink from '../../../utils/loader-ink.js'
import { FOREST_EYE_LIT_FRAC, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y } from '../../forest/utils/forest-eye-light.js'
import { CAVE_CFG } from '../cfg.js'
import { BULB_EYE, halfHeight, lowerEdge, upperEdge } from './cave-bulb-eye.js'
import { FRONT_THORN_SHAPE, SPIKE, SPIKE_SHAPE, STALK_THORN, STALK_THORN_SHAPE, thornLook } from './cave-thorn-look.js'
//
// The cave's stalk-eye as the loader draws it (loader-stalk-eye.js): the
// level's own (cave-stalk-eye.js, cave-creature-paint.js), armed, in its inks
// and its sizes — a fleshy red stalk tapering to the eye, with a lit line and an
// ochre vein up it, bone-white thorns on its sides and on its near face, spikes
// on the bulb the eye sits in, its lids shutting from above. A change of the level's
// is made here too. Drawn off the page's thread too (loader-worker.js), so
// nothing of the page is used here.
//
const C = CAVE_CFG.creature
const PX = 1.2
//
// How big the level's stalk-eyes stand (its STALK_EYE_SCALE): what is as big as
// that is given by it.
//
const SCALE = 0.6
//
// The stalk: its widths at the foot and at the eye, its contour CONTOUR px
// wider, its lit line LIGHT of its width; its vein VEIN.w px wide (half that at
// the eye), wandering VEIN.wave of its half width off its middle, VEIN.turn
// rad a px.
//
const W_BASE = 15 * SCALE
const W_TIP = 9 * SCALE
const CONTOUR = 2.4
const LIGHT = 0.35
const VEIN = { w: 1.1, wave: 0.45, turn: 1.7 / (28 * SCALE), phase: 1.3 }
//
// Its thorns: one every `step` px from `from` on, sides taking turns, `len` px
// long at the foot, `tipLen` at the eye (their shapes and which stand on its
// near face: cave-thorn-look.js). One comes out over `grow` px of the stalk
// grown past it.
//
const THORNS = { from: 14, step: 16 * SCALE, len: 26 * SCALE, tipLen: 16 * SCALE, grow: 30 }
//
// The eye: its ball's radius, the ring round it, its pupil and iris, the glint
// on that; its lids' edges laid through LID_COLS + 1 points, each a rim
// LID_RIM px wide.
//
const EYE_R = 26 * SCALE
const RING = 1.8
const BULB_R = EYE_R * BULB_EYE.bulb
const PUPIL_R = EYE_R * 0.3
const IRIS_R = PUPIL_R * 1.55
const GLINT = { x: PUPIL_R * 0.3, y: PUPIL_R * -0.35, r: PUPIL_R * 0.26 }
const LOOK_OUT = EYE_R * 0.42
const LID_COLS = 16
const LID_PAD = 2
const LID_RIM = 1.4
const HALF = 0.5
const TAU = Math.PI * 2

/**
 * The cave's look of the loader's stalk-eye (loader-stalk-eye.js create).
 */
export const LOOK = { px: PX, pupilOut: LOOK_OUT, drawStalk, drawEye }

//
// In the level's order: every thorn's edge and those behind the stalk under it,
// those on its near face over its vein.
//
function drawStalk(ctx, line, len) {
  const thorns = thornsOf(line, len)
  thorns.forEach(thorn => drawThorn(ctx, thorn, false))
  Ink.band(ctx, line, W_BASE + CONTOUR, W_TIP + CONTOUR, C.contour)
  Ink.band(ctx, line, W_BASE, W_TIP, C.stem)
  Ink.band(ctx, line, W_BASE * LIGHT, W_TIP * LIGHT, C.stemLight)
  Ink.band(ctx, line, VEIN.w, VEIN.w * HALF, C.stalkVein, i => veinOff(i, line.length - 1))
  thorns.forEach(thorn => thorn.front && drawThorn(ctx, thorn, true))
}
function veinOff(i, last) {
  return Math.sin(i * Ink.STEP * VEIN.turn + VEIN.phase) * VEIN.wave * Ink.widthAt(W_BASE, W_TIP, i / last) * HALF
}
//
// The thorns out on a stalk `len` px long: each one's root, its way, length and
// width (its sign: which way it bends, toward the eye).
//
function thornsOf(line, len) {
  const thorns = []
  for (let i = 0; THORNS.from + i * THORNS.step < len; i++) {
    const s = THORNS.from + i * THORNS.step
    const at = Ink.pointOn(line, s)
    const side = i % 2 ? 1 : -1
    const { front, inset } = thornLook(i)
    const root = Ink.widthAt(W_BASE, W_TIP, s / len) * HALF * (1 - inset) * side
    const long = Ink.widthAt(THORNS.len, THORNS.tipLen, s / len) * Math.min(1, (len - s) / THORNS.grow)
    const a = Math.atan2(at.ny * side, at.nx * side) + side * STALK_THORN.lean
    thorns.push({ front, x: at.x + at.nx * root, y: at.y + at.ny * root, a, len: long, w: long * STALK_THORN.base * side })
  }
  return thorns
}
function drawThorn(ctx, { front, x, y, a, len, w }, over) {
  tracePointed(ctx, front ? FRONT_THORN_SHAPE : STALK_THORN_SHAPE, x, y, a, len, w)
  Ink.stroke(ctx, C.contour, STALK_THORN.edge * 2)
  if (front && !over) return
  ctx.fillStyle = C.thorn
  ctx.fill()
}
//
// The path round a thorn's shape (pairs of points up its two sides) from its
// root at (x, y) heading `a`.
//
function tracePointed(ctx, shape, x, y, a, len, w) {
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const to = ([u, v]) => ctx.lineTo(x + u * len * cos - v * w * sin, y + u * len * sin + v * w * cos)
  ctx.beginPath()
  for (let i = 0; i < shape.length; i += 2) to(shape[i])
  for (let i = shape.length - 1; i > 0; i -= 2) to(shape[i])
  ctx.closePath()
}
//
// The eye: the bulb, set back behind the ball away from where the pupil looks,
// with the spikes on its back and its lit top; the ball; the lids over it.
//
function drawEye(ctx, pupilX, pupilY, lid) {
  const back = Math.atan2(-pupilY, -pupilX)
  const x = Math.cos(back) * EYE_R * BULB_EYE.back
  const y = Math.sin(back) * EYE_R * BULB_EYE.back
  const lit = { x: x - BULB_R * BULB_EYE.litAt * HALF, y: y - BULB_R * BULB_EYE.litAt, r: BULB_R * BULB_EYE.lit }
  BULB_EYE.tufts.forEach(tuft => drawSpike(ctx, x, y, back + tuft.a, EYE_R * tuft.len * SPIKE.len))
  Ink.disc(ctx, x, y, BULB_R + RING, C.contour)
  Ink.disc(ctx, x, y, BULB_R, C.bulb)
  Ink.disc(ctx, lit.x, lit.y, lit.r, C.bulbLight)
  Ink.disc(ctx, 0, 0, EYE_R + RING, C.contour)
  Ink.disc(ctx, 0, 0, EYE_R, C.scleraShade)
  Ink.disc(ctx, EYE_R * FOREST_SUN_LIT_OFFSET_X, EYE_R * FOREST_SUN_LIT_OFFSET_Y, EYE_R * FOREST_EYE_LIT_FRAC, C.sclera)
  Ink.disc(ctx, pupilX, pupilY, IRIS_R, C.irisOuter)
  Ink.disc(ctx, pupilX, pupilY, IRIS_R * BULB_EYE.irisInner, C.irisInner)
  Ink.disc(ctx, pupilX, pupilY, PUPIL_R, C.pupil)
  Ink.disc(ctx, pupilX + GLINT.x, pupilY + GLINT.y, GLINT.r, C.glint)
  drawLids(ctx, lid, lit)
}
function drawSpike(ctx, x, y, a, len) {
  const root = BULB_R * BULB_EYE.tuftRoot
  tracePointed(ctx, SPIKE_SHAPE, x + Math.cos(a) * root, y + Math.sin(a) * root, a, len, len * SPIKE.base)
  Ink.stroke(ctx, C.contour, SPIKE.contour * 2)
  ctx.fillStyle = C.thorn
  ctx.fill()
}
//
// The lids as far shut as `close` (cave-bulb-eye.js), kept on the ball: the
// upper one, lit where the bulb's lit top lies on it, and the lower one, then the
// rims along their edges.
//
function drawLids(ctx, close, lit) {
  const R = EYE_R + RING
  const lower = edgeOf(R, close, lowerEdge)
  const upper = edgeOf(R, close, upperEdge)
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, R, 0, TAU)
  ctx.clip()
  layLid(ctx, lower, R + LID_PAD)
  ctx.fillStyle = C.bulb
  ctx.fill()
  ctx.save()
  layLid(ctx, upper, -R - LID_PAD)
  ctx.fill()
  ctx.clip()
  Ink.disc(ctx, lit.x, lit.y, lit.r, C.bulbLight)
  ctx.restore()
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
