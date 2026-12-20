import * as Ink from '../../../utils/loader-ink.js'
import * as Motion from '../../../utils/loader-eye-motion.js'
import * as Ring from '../../../utils/loader-ring.js'
import { FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y, FOREST_EYE_LIT_FRAC } from '../../forest/utils/forest-eye-light.js'
import { CAVE_CFG } from '../cfg.js'
import { BULB_EYE, upperEdge, lowerEdge, halfHeight } from './cave-bulb-eye.js'
import { LEAF_LOOK } from './cave-leaf-look.js'
//
// The loader's eye for the cave (loader-stage.js draws it while a cave level
// loads): the cave's stalk-eye (cave-stalk-eye.js) lying on its side (a
// level's loader: going round the level's own eye, loader-ring.js), calm,
// as the level draws it — a rose stalk tapering from its root to the eye,
// contoured, with a lit line and an ochre vein along it, round little
// leaves on either side of it; on its tip the eye in its fleshy bulb
// (tufts on its back, its lit top), open over
// its whole head, behind lids that shut from above (cave-bulb-eye.js). The
// stalk grows with the loading progress; it sways, the eye looks about
// and blinks (loader-eye-motion.js). Drawn on a 2D canvas, in units of
// its picture (VIEW: CSS px at full size) — off the page's thread too
// (loader-worker.js), so nothing of the page is used here.
//
const C = CAVE_CFG.creature
//
// The picture: VIEW_W × VIEW_H; the stalk's root at ROOT_X on the middle
// line, its widths W_BASE → W_TIP (with CONTOUR more for its outline), its
// lit line LIGHT_FRAC of its width, LIGHT_UP of its half width toward its
// top; drawn through a point every PATH_STEP px. It reaches at most
// STALK_MAX_LEN (the eye's bulb at its tip).
//
const VIEW_W = 360
const VIEW_H = 110
const ROOT_X = 24
const MID_Y = VIEW_H / 2
const W_BASE = 11
const W_TIP = 5
const CONTOUR = 2.4
const LIGHT_FRAC = 0.35
const LIGHT_UP = 0.3
const PATH_STEP = 3
//
// Sway: a main wave and a slower, weaker one, growing from nothing at the
// root (so it stays planted) to full at the tip.
//
const WAVE_AMP = 6
const WAVE_FREQ = 0.04
const WAVE_SPEED = 1.8
const WAVE2_AMP = 2.5
const WAVE2_FREQ = 0.019
const WAVE2_SPEED = 0.8
const WAVE2_PHASE = 1.4
//
// The wave as the stalk lies straight (round a circle: Ring.WAVE).
//
const STRAIGHT = { amp: 1, freq: 1 }
//
// The ochre vein along it: VEIN_W px wide, wandering VEIN_WAVE of the
// stalk's half width off its middle, VEIN_FREQ rad a px.
//
const VEIN_W = 1
const VEIN_WAVE = 0.45
const VEIN_FREQ = 0.075
const VEIN_PHASE = 1.3
//
// Round little leaves every LEAF_STEP px of the stalk (from LEAF_FROM to
// LEAF_TO of its full length), sides taking turns, LEAF_LEN px long, LEAF_W
// of that wide, leaning toward the tip (their look: LEAF_LOOK).
//
const LEAF_STEP = 14
const LEAF_FROM = 0.08
const LEAF_TO = 0.9
const LEAF_LEN = 9
const LEAF_W = 0.62
//
// The eye: its ball EYE_R round with an EYE_CONTOUR contour (its bulb
// BULB_EYE.bulb times that), its shaded white and lit face (as the
// forest's eye-berry's); the pupil (PUPIL_FRAC of the radius) in an iris
// IRIS_FRAC of it, olive round amber, with a glint; how far the pupil
// looks off the middle. Its lids' edges are laid through LID_PTS + 1
// points across the ball (their fill LID_PAD past it, kept on it), each a
// rim LID_RIM px wide, contoured.
//
const EYE_R = 15
const EYE_CONTOUR = 1.8
const BULB_R = EYE_R * BULB_EYE.bulb
const PUPIL_FRAC = 0.3
const IRIS_FRAC = 1.55
const GLINT_X = 0.3
const GLINT_Y = -0.35
const GLINT_R = 0.26
const LOOK_FRAC = 0.42
const LID_PTS = 16
const LID_PAD = 2
const LID_RIM = 1.2
const STALK_MAX_LEN = VIEW_W - ROOT_X - BULB_R - EYE_CONTOUR
const LEAF_OUTLINE = LEAF_LOOK.shape.slice(1)
const FULL = 100
const HALF = 0.5

/**
 * Its picture: `w` × `h` units, and where its stalk's root lies in it
 * (`rootOrigin`, a CSS transform-origin: what it sways about while the
 * page is too busy to draw it — boot-loader.js STALL_SWAY).
 */
export const VIEW = { w: VIEW_W, h: VIEW_H, zoom: 1, rootOrigin: `${ROOT_X / VIEW_W * FULL}% ${HALF * FULL}%` }

/**
 * Creates the cave's loader eye.
 * @param {boolean} ring - Going round the level's eye (loader-ring.js)
 * @returns {Object} Eye instance: its sway's time (s), its head's lean, its lids, its pupil's and lids' motion, its bulb's tufts (kept paths)
 */
export function create(ring) {
  return { ring, time: 0, lean: 0, lid: 0, motion: Motion.create(EYE_R * LOOK_FRAC, ring), tufts: tuftPaths() }
}

/**
 * Runs the eye on: its sway, its look, its blink.
 * @param {Object} inst - Eye instance
 * @param {number} dt - Seconds since the last frame
 * @param {number} pct - Shown progress (0..100)
 */
export function onUpdate(inst, dt, pct) {
  inst.time += dt
  inst.lid = Motion.onUpdate(inst.motion, dt)
  inst.ring && (inst.lean = Ring.easeLean(inst.lean, inst.motion, lengthAt(inst, pct), dt))
}

/**
 * Where its eye's middle is.
 * @param {Object} inst - Eye instance
 * @param {number} pct - Shown progress (0..100)
 * @returns {{x: number, y: number}} In the picture's units
 */
export function headAt(inst, pct) {
  const len = lengthAt(inst, pct)
  return pointAt(inst, len, len)
}

/**
 * Draws the eye: the stalk grown to the shown progress, swaying, its
 * leaves on it, the eye at its tip looking about and blinking.
 * @param {Object} inst - Eye instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the picture's units
 * @param {number} pct - Shown progress (0..100)
 */
export function onDraw(inst, ctx, pct) {
  const pts = stalkPoints(inst, lengthAt(inst, pct))
  Ink.fillPath(ctx, ribbonPath(pts, CONTOUR, 1, 0), C.contour)
  Ink.fillPath(ctx, ribbonPath(pts, 0, 1, 0), C.stem)
  Ink.fillPath(ctx, ribbonPath(pts, 0, LIGHT_FRAC, LIGHT_UP), C.stemLight)
  Ink.strokePath(ctx, veinPath(pts), C.stalkVein, VEIN_W)
  drawLeafInks(ctx, leafletPaths(inst, pts))
  const head = headAt(inst, pct)
  ctx.save()
  ctx.translate(head.x, head.y)
  drawEye(inst, ctx, inst.lid)
  ctx.restore()
}
//
// The bulb's tufts, laid heading straight back (+x; turned the way the
// bulb's back is, each frame): contours, bodies, lit midribs, kept as
// paths.
//
function tuftPaths() {
  const root = BULB_R * BULB_EYE.tuftRoot
  const d = { contour: '', body: '', rib: '' }
  for (const tuft of BULB_EYE.tufts) {
    const len = EYE_R * tuft.len
    addLeaf(d, Math.cos(tuft.a) * root, Math.sin(tuft.a) * root, tuft.a, len, len * BULB_EYE.tuftW)
  }
  return { contour: new Path2D(d.contour), body: new Path2D(d.body), rib: new Path2D(d.rib) }
}
//
// The eye, its ball's middle at the origin: the bulb (set back behind the
// ball, away from where the pupil looks; looking nowhere, toward the
// stalk) with its tufts and its lit top, the ball (contour, shaded white,
// lit face) under its iris, pupil and glint, the lids over it as far shut
// as `close`.
//
function drawEye(inst, ctx, close) {
  const m = inst.motion
  const look = Math.hypot(m.pupilX, m.pupilY)
  const bx = look > 0 ? -m.pupilX / look : -1
  const by = look > 0 ? -m.pupilY / look : 0
  const cx = bx * EYE_R * BULB_EYE.back
  const cy = by * EYE_R * BULB_EYE.back
  const lit = { x: cx - BULB_R * BULB_EYE.litAt * HALF, y: cy - BULB_R * BULB_EYE.litAt, r: BULB_R * BULB_EYE.lit }
  const iris = EYE_R * PUPIL_FRAC * IRIS_FRAC
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(Math.atan2(by, bx))
  drawLeafInks(ctx, inst.tufts)
  ctx.restore()
  Ink.disc(ctx, cx, cy, BULB_R + EYE_CONTOUR, C.contour)
  Ink.disc(ctx, cx, cy, BULB_R, C.bulb)
  Ink.disc(ctx, lit.x, lit.y, lit.r, C.bulbLight)
  Ink.disc(ctx, 0, 0, EYE_R + EYE_CONTOUR, C.contour)
  Ink.disc(ctx, 0, 0, EYE_R, C.scleraShade)
  Ink.disc(ctx, EYE_R * FOREST_SUN_LIT_OFFSET_X, EYE_R * FOREST_SUN_LIT_OFFSET_Y, EYE_R * FOREST_EYE_LIT_FRAC, C.sclera)
  Ink.disc(ctx, m.pupilX, m.pupilY, iris, C.irisOuter)
  Ink.disc(ctx, m.pupilX, m.pupilY, iris * BULB_EYE.irisInner, C.irisInner)
  Ink.disc(ctx, m.pupilX, m.pupilY, EYE_R * PUPIL_FRAC, C.pupil)
  Ink.disc(ctx, m.pupilX + EYE_R * PUPIL_FRAC * GLINT_X, m.pupilY + EYE_R * PUPIL_FRAC * GLINT_Y, EYE_R * PUPIL_FRAC * GLINT_R, C.glint)
  drawLids(ctx, close, lit)
}
//
// The lids as far shut as `close` (see cave-bulb-eye.js), kept on the
// ball: the upper one from over the ball down to its edge — lit where the
// bulb's lit top (`lit`) lies on it —, the lower one from its edge down,
// each edge's rim where it lies on the ball (contoured).
//
function drawLids(ctx, close, lit) {
  const R = EYE_R + EYE_CONTOUR
  const P = R + LID_PAD
  let upper = ''
  let lower = ''
  let upperRim = ''
  let lowerRim = ''
  for (let i = LID_PTS; i >= 0; i--) {
    const u = i / LID_PTS * 2 - 1
    const x = (u * R).toFixed(2)
    const h = halfHeight(R, u)
    const up = upperEdge(R, u, close, 0)
    const lo = lowerEdge(R, u, close, 0)
    const upOn = Math.min(h, Math.max(-h, up))
    const loOn = Math.min(h, Math.max(-h, lo))
    upper += ` L${x} ${upOn.toFixed(2)}`
    lower += ` L${x} ${loOn.toFixed(2)}`
    up >= -h && up <= h && (upperRim += `${upperRim ? ' L' : 'M'}${x} ${up.toFixed(2)}`)
    lo >= -h && lo <= h && (lowerRim += `${lowerRim ? ' L' : 'M'}${x} ${lo.toFixed(2)}`)
  }
  const upperLid = new Path2D(`M${-P} ${-P} L${P} ${-P}${upper} Z`)
  ctx.save()
  Ink.clipDisc(ctx, 0, 0, R)
  Ink.fillPath(ctx, upperLid, C.bulb)
  ctx.save()
  ctx.clip(upperLid)
  Ink.disc(ctx, lit.x, lit.y, lit.r, C.bulbLight)
  ctx.restore()
  Ink.fillPath(ctx, `M${-P} ${P} L${P} ${P}${lower} Z`, C.bulb)
  for (const rim of [lowerRim, upperRim]) {
    Ink.strokePath(ctx, rim, C.contour, LID_RIM + EYE_CONTOUR)
    Ink.strokePath(ctx, rim, C.lidRim, LID_RIM)
  }
  ctx.restore()
}
//
// The stalk's whole length: across its picture, or all round the circle,
// its eye ending on the root.
//
function fullLength(inst) {
  return inst.ring ? Ring.LENGTH : STALK_MAX_LEN
}
function lengthAt(inst, pct) {
  return fullLength(inst) * pct / FULL
}
//
// The stalk's middle line from the root to the tip; each point with its
// share along the full stalk, its width and its unit normal (toward the
// stalk's top).
//
function stalkPoints(inst, len) {
  const pts = []
  for (let s = 0; s < len; s += PATH_STEP) pts.push(pointAt(inst, s, len))
  pts.push(pointAt(inst, len, len))
  pts.length < 2 && pts.push(pointAt(inst, len + 1, len))
  pts.forEach(p => (p.w = W_BASE + (W_TIP - W_BASE) * p.u))
  return withNormals(pts)
}
//
// One point of it, `s` units along a stalk `len` long, swaying more toward
// the tip, along the straight spine or the round one.
//
function pointAt(inst, s, len) {
  const u = s / fullLength(inst)
  const x = ROOT_X + s
  const along = inst.ring ? Ring.WAVE : STRAIGHT
  const wave = Math.sin(x * WAVE_FREQ * along.freq - inst.time * WAVE_SPEED) * WAVE_AMP
  const drift = Math.sin(x * WAVE2_FREQ * along.freq - inst.time * WAVE2_SPEED + WAVE2_PHASE) * WAVE2_AMP
  const off = (wave + drift) * u * along.amp
  const at = inst.ring ? Ring.place(s, off + Ring.leanAt(inst.lean, s, len)) : { x, y: MID_Y + off }
  return { x: at.x, y: at.y, s, u }
}
//
// Each point's unit way along the line (tx, ty) and its normal (nx, ny:
// the way turned a quarter to its left).
//
function withNormals(pts) {
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
    p.tx = (b.x - a.x) / l
    p.ty = (b.y - a.y) / l
    p.nx = p.ty
    p.ny = -p.tx
  })
  return pts
}
//
// A tapered ribbon along a line: its width (plus `pad`) times `share`,
// shifted `up` of its half width toward the top; round at both ends.
//
function ribbonPath(pts, pad, share, up) {
  const top = pts.map(p => ribbonEdge(p, pad, share, up, 1))
  const bottom = pts.map(p => ribbonEdge(p, pad, share, up, -1)).reverse()
  const end = capRadius(pts[pts.length - 1], pad, share)
  const start = capRadius(pts[0], pad, share)
  return `M${top[0]} L${top.join(' L')} A${end} ${end} 0 0 1 ${bottom[0]} L${bottom.join(' L')} A${start} ${start} 0 0 1 ${top[0]} Z`
}
//
// A ribbon's edge point at a line point (`sign` 1 its top, -1 its bottom).
//
function ribbonEdge(p, pad, share, up, sign) {
  const off = p.w * HALF * up + sign * capRadius(p, pad, share)
  return `${(p.x + p.nx * off).toFixed(1)} ${(p.y + p.ny * off).toFixed(1)}`
}
function capRadius(p, pad, share) {
  return (p.w * share + pad) * HALF
}
//
// The ochre vein, wandering off the stalk's middle (see VEIN_WAVE).
//
function veinPath(pts) {
  return pts.map((p, i) => {
    const off = Math.sin(p.s * VEIN_FREQ + VEIN_PHASE) * VEIN_WAVE * p.w * HALF
    return `${i ? 'L' : 'M'}${(p.x + p.nx * off).toFixed(1)} ${(p.y + p.ny * off).toFixed(1)}`
  }).join(' ')
}
//
// Its round little leaves (see LEAF_STEP), on the stalk's edge, leaning
// toward its tip: their three inks' paths.
//
function leafletPaths(inst, pts) {
  const d = { contour: '', body: '', rib: '' }
  const from = LEAF_FROM * fullLength(inst)
  const to = LEAF_TO * fullLength(inst)
  const cos = Math.cos(LEAF_LOOK.lean)
  const sin = Math.sin(LEAF_LOOK.lean)
  let walked = 0
  let next = from
  let n = 0
  for (let i = 1; i < pts.length - 1 && next <= to; i++) {
    walked += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
    if (walked < next) continue
    next += LEAF_STEP
    const p = pts[i]
    const side = n++ % 2 === 0 ? 1 : -1
    const nx = p.nx * side
    const ny = p.ny * side
    const a = Math.atan2(ny * cos + p.ty * sin, nx * cos + p.tx * sin)
    addLeaf(d, p.x + nx * p.w * HALF, p.y + ny * p.w * HALF, a, LEAF_LEN, LEAF_LEN * LEAF_W)
  }
  return d
}
//
// Leaves drawn in their three inks (`d`: their paths): contours, bodies,
// lit midribs.
//
function drawLeafInks(ctx, d) {
  Ink.fillPath(ctx, d.contour, C.contour)
  Ink.fillPath(ctx, d.body, C.leaf)
  Ink.strokePath(ctx, d.rib, C.leafLight, LEAF_LOOK.rib)
}
//
// One leaf added to the paths in `d`: from (x, y) heading `a`, `len` long
// and `w` wide — its contour round it, its body, its midrib.
//
function addLeaf(d, x, y, a, len, w) {
  const c = LEAF_LOOK.contour
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  d.contour += leafPath(x - cos * c, y - sin * c, cos, sin, len + c * 2, w + c * 2)
  d.body += leafPath(x, y, cos, sin, len, w)
  d.rib += `M${x.toFixed(1)} ${y.toFixed(1)} L${(x + cos * len * LEAF_LOOK.ribLong).toFixed(1)} ${(y + sin * len * LEAF_LOOK.ribLong).toFixed(1)} `
}
//
// A leaf's outline (LEAF_OUTLINE: LEAF_LOOK.shape past its first point,
// its middle), stretched `len` × `w` and turned (cos, sin) from (x, y).
//
function leafPath(x, y, cos, sin, len, w) {
  return LEAF_OUTLINE.map(([u, v], i) => `${i ? 'L' : 'M'}${(x + cos * u * len - sin * v * w).toFixed(1)} ${(y + sin * u * len + cos * v * w).toFixed(1)}`).join(' ') + ' Z '
}
