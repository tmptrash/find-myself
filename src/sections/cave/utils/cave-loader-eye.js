import * as Bark from '../../../utils/loader-bark.js'
import * as Branch from '../../../utils/loader-branch.js'
import * as Ink from '../../../utils/loader-ink.js'
import { FOREST_EYE_LIT_FRAC, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y } from '../../forest/utils/forest-eye-light.js'
import { CAVE_CFG } from '../cfg.js'
import { BULB_EYE, halfHeight, lowerEdge, upperEdge } from './cave-bulb-eye.js'
import { PLAN } from './cave-loader-branch.js'
import { FRONT_THORN_SHAPE, SPIKE, SPIKE_SHAPE, STALK_THORN, STALK_THORN_SHAPE, thornLook } from './cave-thorn-look.js'
//
// The cave's stalk-eye as the loader draws it (loader-stalk-eye.js): an old
// thorny root in the owner's painting of it (cave-loader-branch.js), its lids
// covered with its bark. Till that painting is in (a slow line), a plain one: the
// level's own (cave-stalk-eye.js, cave-creature-paint.js), armed, in its shapes
// and its sizes — a stalk tapering to the eye, thorns on its sides and on its near
// face, spikes on the bulb the eye sits in, its lids shutting from above. It
// stands big on a darkened backdrop: in the level's red and bone white it shone
// there, so it wears an old root's bark (loader-bark.js) in inks of its own. A
// change of the level's shapes is made here too. Drawn off the page's thread too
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
// The stalk: its widths at the foot and at the eye, its contour CONTOUR px
// wider.
//
const W_BASE = 15 * SCALE
const W_TIP = 9 * SCALE
const CONTOUR = 2.4
//
// Its thorns: one every `step` px from `from` on, sides taking turns, `len` px
// long at the foot, `tipLen` at the eye (their shapes and which stand on its
// near face: cave-thorn-look.js). One comes out over `grow` px of the stalk
// grown past it. Its bone is at its palest BONE_AT of the way up.
//
const THORNS = { from: 14, step: 16 * SCALE, len: 26 * SCALE, tipLen: 16 * SCALE, grow: 30 }
const BONE_AT = 0.75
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
const LOOK_OUT = EYE_R * 0.4
const LID_COLS = 16
const LID_PAD = 2
const LID_RIM = 1.4
//
// The painted eye: its ball's radius; where its lids meet, rad round the ball
// down from its middle.
//
const PAINTED_R = 14.9
const LIDS_MEET = 0.42
const QUARTER = Math.PI / 2
const HALF = 0.5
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
  kit ? Branch.onDraw(PLAN, kit, ctx, line, len, PX, time) : drawPlainStalk(ctx, line, len)
}
//
// In the level's order: every thorn's edge and those behind the stalk under it,
// those on its near face over its bark.
//
function drawPlainStalk(ctx, line, len) {
  const thorns = thornsOf(line, len)
  thorns.forEach(thorn => drawThorn(ctx, thorn, false))
  Ink.band(ctx, line, W_BASE + CONTOUR, W_TIP + CONTOUR, C.contour)
  Bark.onDraw(BARK, ctx, line, len, W_BASE, W_TIP)
  Bark.drawMoss(BARK, ctx, line, len, W_BASE, W_TIP)
  thorns.forEach(thorn => thorn.front && drawThorn(ctx, thorn, true))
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
  ctx.fillStyle = boneAlong(ctx, x, y, a, len)
  ctx.fill()
}
//
// A thorn's bone, brown at its root, paler to its tip.
//
function boneAlong(ctx, x, y, a, len) {
  const bone = ctx.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len)
  bone.addColorStop(0, C.thornRoot)
  bone.addColorStop(BONE_AT, C.thorn)
  return bone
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
// The painted eye, its lids drawn only as they shut, or the plain one.
//
function drawEye(ctx, pupilX, pupilY, lid, kit) {
  if (!kit) return drawPlainEye(ctx, pupilX, pupilY, lid)
  Branch.drawEye(PLAN, kit, ctx, PX, pupilX, pupilY)
  lid > 0 && drawBarkLids(ctx, lid, kit)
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
// The eye: the bulb, set back behind the ball away from where the pupil looks,
// with the spikes on its back and its lit top; the ball; the lids over it.
//
function drawPlainEye(ctx, pupilX, pupilY, lid) {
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
  ctx.fillStyle = boneAlong(ctx, x + Math.cos(a) * root, y + Math.sin(a) * root, a, len)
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
