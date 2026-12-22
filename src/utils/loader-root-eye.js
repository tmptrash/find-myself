import * as Ink from './loader-ink.js'
import * as EyeMotion from './loader-eye-motion.js'
import * as Ring from './loader-ring.js'
import { createSeededRandom } from './seeded-random.js'
//
// The loader's small eye (loader-stage.js draws it while a scene loads): it
// grows on a root round the level's big eye (loader-ring.js) and is made of
// what that eye is painted with — bark in strips, clumps of moss, a dark
// contour, light from the upper left —, so the two read as one picture. A
// `look` tells the levels apart: its inks (cfg's `loader`) and what grows
// on the root (SPROUT: the forest's leaves and little white eyes on stems,
// the cave's stone claws). The root grows with the loading progress; it
// sways, the eye looks about and blinks (loader-eye-motion.js). Drawn on a
// 2D canvas, in the units of the loader's picture (Ring.VIEW) — off the
// page's thread too (loader-worker.js), so nothing of the page is used here.
//
export const SPROUT = { LEAF: 'leaf', BALL: 'ball', CLAW: 'claw' }
//
// All that lies on the root is laid once, by SEED: the same in the page's
// eye and in the worker's that takes over from it.
//
const SEED = 23
const STALK_STEP = 2
const CONTOUR = 1.7
//
// The root's body over its dark underside: each ink a share of the root's
// width, moved toward the light (units).
//
const BODY = { w: 0.74, x: -0.5, y: -0.7 }
const LIT = { w: 0.3, x: -1, y: -1.4 }
//
// The bark's strips: one of each ink every `step` units, len..+lenRange long,
// up to `off` units off the root's middle.
//
const STRIP = { step: 4.5, len: 4, lenRange: 9, off: 2.5, w: 0.7 }
//
// The moss: a clump every step..+stepRange units, `blobs` of them within
// `along` units of its middle and `off` of the root's own, r..+rRange wide;
// each a dark blob, a smaller one of the moss's own colour on it, and on
// some (`lit` of them) a light speck.
//
const MOSS = { from: 12, step: 26, stepRange: 34, blobs: 10, along: 8, off: 3.6, r: 1, rRange: 1.1, inner: 0.72, light: 0.4, lit: 0.6, move: -0.35 }
//
// What grows on the root: one every step..+stepRange units, sides taking turns,
// len..+lenRange long, leaning toward the tip by `lean` rad, swaying by
// `sway` rad; it comes out over GROW units of the root grown past it.
//
const GROWTH = { from: 22, step: 22, stepRange: 14, lean: 0.55, sway: 0.12, lag: 0.7, end: 30 }
const GROW = 26
const LEAF = { len: 11, lenRange: 4, w: 0.5, stem: 1.2, rib: 0.6, ribLong: 0.8 }
const BALL = { len: 9, lenRange: 3, r: 2.3, stem: 1.3, lit: 0.6 }
const CLAW = { len: 9, lenRange: 5, w: 5.4, hook: 0.45, line: 0.9 }
//
// Slow sway: a main wave and a weaker, slower one, so the bend never repeats
// exactly; both grow from nothing at the root's foot.
//
const WAVE = { amp: 7, freq: 0.045, speed: 2.2 }
const WAVE2 = { amp: 2.2, freq: 0.021, speed: 0.9, phase: 1.4 }
//
// The eye: its white EYE_R wide in a ring of bark RING wide, dark lines
// round both; the ring's strips are ARCS of it (its share of the ring's
// width out, from and to in rad); moss on it by CLUMPS (where round it, how
// many blobs).
//
const EYE_R = 11
const RING = 3.4
const EYE_LINE = 1.2
const ARCS = [
  { at: 0.3, from: 2.7, to: 4.1 }, { at: 0.7, from: 3.3, to: 5 }, { at: 0.35, from: 4.5, to: 5.6 },
  { at: 0.65, from: 5.4, to: 6.5 }, { at: 0.4, from: 0.3, to: 1.3 }, { at: 0.7, from: 1.6, to: 2.6 }
]
const LIT_ARCS = 4
const CLUMPS = [{ at: 4.15, blobs: 9 }, { at: 5.75, blobs: 5 }, { at: 2.3, blobs: 5 }]
const CLUMP_SPREAD = 0.62
const WHITE_LIT = { x: -0.12, y: -0.16, r: 0.8 }
const PUPIL_R = EYE_R * 0.42
const GLINT = { x: 0.32, y: -0.38, r: 0.24 }
const PUPIL_MAX_OFFSET = EYE_R - PUPIL_R - 1.4
//
// The bloodshot white's veins: from the rim (at `a` rad) `long` of the way
// to the middle, bent aside by `bend` rad.
//
const VEINS = [{ a: 0.5, long: 0.5, bend: 0.3 }, { a: 1.9, long: 0.42, bend: -0.35 }, { a: 2.9, long: 0.55, bend: 0.25 }, { a: 4.2, long: 0.4, bend: 0.3 }, { a: 5.5, long: 0.5, bend: -0.3 }]
const VEIN_W = 0.5
//
// Its lid slides down over the white, its lower edge bowed.
//
const LID_BULGE = EYE_R * 0.9
const LID_OVERHANG = 2
const HALF = 0.5
const FULL = 100
const TURN = Math.PI * 2
//
// The root's whole length: all round the circle but for the eye, which ends
// on its foot.
//
const STALK_MAX_LEN = Ring.LENGTH - EYE_R

/**
 * Creates a loader eye.
 * @param {Object} look - What it is made of
 * @param {Object} look.inks - Its colours (cfg's `loader`)
 * @param {string[]} look.sprouts - What grows on its root, in turn (SPROUT)
 * @returns {Object} Eye instance: its sway's time (s), its head's lean, its lid, its pupil's and lid's motion, what lies on its root
 */
export function create(look) {
  const rng = createSeededRandom(SEED)
  return {
    look,
    time: 0,
    lean: 0,
    lid: 0,
    motion: EyeMotion.create(PUPIL_MAX_OFFSET),
    dark: laidStrips(rng),
    light: laidStrips(rng),
    moss: laidMoss(rng),
    sprouts: laidSprouts(look.sprouts, rng),
    ringMoss: laidRingMoss(rng)
  }
}

/**
 * Runs the eye on: its sway, its look, its blink.
 * @param {Object} inst - Eye instance
 * @param {number} dt - Seconds since the last frame
 * @param {number} pct - Shown progress (0..100)
 */
export function onUpdate(inst, dt, pct) {
  inst.time += dt
  inst.lid = EyeMotion.onUpdate(inst.motion, dt)
  inst.lean = Ring.easeLean(inst.lean, inst.motion, lengthAt(pct), dt)
}

/**
 * Where its eye's middle is.
 * @param {Object} inst - Eye instance
 * @param {number} pct - Shown progress (0..100)
 * @returns {{x: number, y: number}} In the picture's units
 */
export function headAt(inst, pct) {
  const len = lengthAt(pct)
  const tip = pointAt(inst, len, len)
  return { x: tip.x + tip.tx * EYE_R, y: tip.y + tip.ty * EYE_R }
}

/**
 * Draws the eye: the root grown to the shown progress, swaying, with all
 * that grows on it, the eye at its tip looking about and blinking.
 * @param {Object} inst - Eye instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the picture's units
 * @param {number} pct - Shown progress (0..100)
 */
export function onDraw(inst, ctx, pct) {
  const len = lengthAt(pct)
  const head = headAt(inst, pct)
  drawSprouts(inst, ctx, len)
  drawRoot(inst, ctx, len)
  ctx.save()
  ctx.translate(head.x, head.y)
  drawEye(inst, ctx)
  ctx.restore()
}
function lengthAt(pct) {
  return STALK_MAX_LEN * pct / FULL
}
//
// One point of the root, `s` units along it, `off` units aside, with `len`
// of it grown (see Ring.place).
//
function pointAt(inst, s, len, off = 0) {
  const u = s / STALK_MAX_LEN
  const wave = Math.sin(s * WAVE.freq * Ring.WAVE.freq - inst.time * WAVE.speed) * WAVE.amp
  const drift = Math.sin(s * WAVE2.freq * Ring.WAVE.freq - inst.time * WAVE2.speed + WAVE2.phase) * WAVE2.amp
  const at = Ring.place(s, (wave + drift) * u * Ring.WAVE.amp + Ring.leanAt(inst.lean, s, len))
  at.x += at.nx * off
  at.y += at.ny * off
  return at
}
//
// What lies on the root, by how far along it is (`s`).
//
function laidStrips(rng) {
  const strips = []
  for (let s = 0; s < STALK_MAX_LEN; s += STRIP.step * (HALF + rng())) {
    strips.push({ s, len: STRIP.len + rng() * STRIP.lenRange, off: (rng() - HALF) * 2 * STRIP.off })
  }
  return strips
}
function laidMoss(rng) {
  const moss = []
  for (let s = MOSS.from; s < STALK_MAX_LEN; s += MOSS.step + rng() * MOSS.stepRange) {
    const side = rng() < HALF ? -1 : 1
    for (let i = 0; i < MOSS.blobs; i++) {
      moss.push({ s: Math.max(0, s + (rng() - rng()) * MOSS.along), off: side * (rng() * MOSS.off * 1.5 - MOSS.off * HALF), r: MOSS.r + rng() * MOSS.rRange, lit: rng() < MOSS.lit })
    }
  }
  return moss.sort((a, b) => a.s - b.s)
}
function laidSprouts(kinds, rng) {
  const sprouts = []
  for (let s = GROWTH.from; s < STALK_MAX_LEN - GROWTH.end; s += GROWTH.step + rng() * GROWTH.stepRange) {
    const i = sprouts.length
    sprouts.push({ s, kind: kinds[i % kinds.length], side: i % 2 ? 1 : -1, big: rng(), phase: i })
  }
  return sprouts
}
function laidRingMoss(rng) {
  return CLUMPS.flatMap(({ at, blobs }) => Array.from({ length: blobs }, () => {
    const a = at + (rng() - rng()) * CLUMP_SPREAD
    const far = EYE_R + EYE_LINE + rng() * RING
    return { x: Math.cos(a) * far, y: Math.sin(a) * far, r: MOSS.r + rng() * MOSS.rRange, lit: rng() < MOSS.lit }
  }))
}
//
// The root: its contour with the moss's own, its dark underside, its body
// and lit back, the bark's strips, the moss.
//
function drawRoot(inst, ctx, len) {
  const { inks } = inst.look
  const spine = new Path2D()
  for (let s = 0; s < len; s += STALK_STEP) lineTo(spine, pointAt(inst, s, len))
  lineTo(spine, pointAt(inst, len, len))
  const moss = inst.moss.filter(blob => blob.s <= len).map(blob => ({ ...blob, ...placeOf(pointAt(inst, blob.s, len, blob.off)) }))
  Ink.strokePath(ctx, spine, inks.contour, Ring.STALK_W + CONTOUR * 2)
  Ink.fillPath(ctx, blobPath(moss, 1, CONTOUR), inks.contour)
  Ink.strokePath(ctx, spine, inks.barkShade, Ring.STALK_W)
  strokeMoved(ctx, spine, inks.bark, BODY)
  strokeMoved(ctx, spine, inks.barkLit, LIT)
  Ink.strokePath(ctx, stripPath(inst, inst.dark, len), inks.crack, STRIP.w)
  Ink.strokePath(ctx, stripPath(inst, inst.light, len), inks.barkLight, STRIP.w)
  drawMoss(ctx, moss, inks)
}
function placeOf({ x, y }) {
  return { x, y }
}
function lineTo(path, { x, y }) {
  path.lineTo(x, y)
}
function strokeMoved(ctx, path, color, { w, x, y }) {
  ctx.save()
  ctx.translate(x, y)
  Ink.strokePath(ctx, path, color, Ring.STALK_W * w)
  ctx.restore()
}
function stripPath(inst, strips, len) {
  const path = new Path2D()
  for (const { s, len: long, off } of strips) {
    if (s + long > len) break
    const from = pointAt(inst, s, len, off)
    const mid = pointAt(inst, s + long * HALF, len, off)
    const to = pointAt(inst, s + long, len, off)
    path.moveTo(from.x, from.y)
    path.lineTo(mid.x, mid.y)
    path.lineTo(to.x, to.y)
  }
  return path
}
//
// Moss in its three inks (see MOSS); its contour is drawn under it before.
//
function drawMoss(ctx, moss, inks) {
  Ink.fillPath(ctx, blobPath(moss, 1, 0), inks.mossShade)
  Ink.fillPath(ctx, blobPath(moss, MOSS.inner, 0, MOSS.move), inks.moss)
  Ink.fillPath(ctx, blobPath(moss.filter(({ lit }) => lit), MOSS.light, 0, MOSS.move * 2), inks.mossLight)
}
//
// Blobs as one path: each `share` of its size and `more` units wider, moved
// by `move` units toward the light.
//
function blobPath(blobs, share, more, move = 0) {
  const path = new Path2D()
  for (const { x, y, r } of blobs) addDisc(path, x + move, y + move, r * share + more)
  return path
}
function addDisc(path, x, y, r) {
  path.moveTo(x + r, y)
  path.arc(x, y, r, 0, TURN)
}
//
// What grows on the root, under it: each drawn heading +x from its foot on
// the root's middle.
//
function drawSprouts(inst, ctx, len) {
  for (const sprout of inst.sprouts) {
    if (sprout.s >= len) break
    const grown = Math.min(1, (len - sprout.s) / GROW)
    const at = pointAt(inst, sprout.s, len)
    const sway = Math.sin(inst.time * WAVE.speed - GROWTH.lag - sprout.phase) * GROWTH.sway
    const out = Math.atan2(at.ny * sprout.side, at.nx * sprout.side)
    ctx.save()
    ctx.translate(at.x, at.y)
    ctx.rotate(out + sprout.side * (GROWTH.lean + sway))
    ctx.scale(grown, grown)
    drawSprout(ctx, sprout, inst.look.inks)
    ctx.restore()
  }
}
function drawSprout(ctx, { kind, big, side }, inks) {
  if (kind === SPROUT.LEAF) drawLeaf(ctx, LEAF.len + big * LEAF.lenRange, inks)
  if (kind === SPROUT.BALL) drawBall(ctx, BALL.len + big * BALL.lenRange, inks)
  if (kind === SPROUT.CLAW) drawClaw(ctx, CLAW.len + big * CLAW.lenRange, side, inks)
}
//
// A pointed leaf: one half of it in shade, a dark midrib.
//
function drawLeaf(ctx, long, inks) {
  const from = Ring.STALK_W * HALF
  const w = long * LEAF.w
  const tip = from + long
  const mid = from + long * HALF
  const whole = `M0 0 L${from} 0 Q${mid} ${-w} ${tip} 0 Q${mid} ${w} ${from} 0`
  Ink.strokePath(ctx, whole, inks.contour, LEAF.stem + CONTOUR * 2)
  Ink.strokePath(ctx, `M0 0 L${from} 0`, inks.leafShade, LEAF.stem)
  Ink.fillPath(ctx, whole, inks.leaf)
  Ink.fillPath(ctx, `M${from} 0 Q${mid} ${w} ${tip} 0 Z`, inks.leafShade)
  Ink.strokePath(ctx, `M${from} 0 L${from + long * LEAF.ribLong} 0`, inks.contour, LEAF.rib)
}
//
// A little white eye on its stem, as the big eye's two.
//
function drawBall(ctx, long, inks) {
  const at = Ring.STALK_W * HALF + long - BALL.r
  const stem = `M0 0 L${at} 0`
  Ink.strokePath(ctx, stem, inks.contour, BALL.stem + CONTOUR * 2)
  Ink.disc(ctx, at, 0, BALL.r + CONTOUR, inks.contour)
  Ink.strokePath(ctx, stem, inks.bark, BALL.stem)
  Ink.disc(ctx, at, 0, BALL.r, inks.whiteShade)
  Ink.disc(ctx, at, 0, BALL.r * BALL.lit, inks.white)
}
//
// A stone claw, hooked toward the root's tip.
//
function drawClaw(ctx, long, side, inks) {
  const tip = Ring.STALK_W * HALF + long
  const w = CLAW.w * HALF
  const hook = long * CLAW.hook * side
  const claw = `M0 ${-w} Q${tip * HALF} ${-w} ${tip} ${hook} Q${tip * HALF} ${w * 1.5} 0 ${w} Z`
  Ink.strokePath(ctx, claw, inks.contour, CONTOUR * 2)
  Ink.fillPath(ctx, claw, inks.claw)
  Ink.strokePath(ctx, `M${tip * 0.3} 0 Q${tip * 0.6} 0 ${tip * 0.85} ${hook * 0.65}`, inks.clawLit, CLAW.line)
}
//
// The eye, its middle at the origin: the ring of bark with its strips and
// moss, the white (bloodshot where the look has the ink for it), the pupil
// with its glint, the lid.
//
function drawEye(inst, ctx) {
  const { inks } = inst.look
  const rim = EYE_R + EYE_LINE + RING
  Ink.disc(ctx, 0, 0, rim + CONTOUR, inks.contour)
  Ink.fillPath(ctx, blobPath(inst.ringMoss, 1, CONTOUR), inks.contour)
  Ink.disc(ctx, 0, 0, rim, inks.barkShade)
  Ink.ring(ctx, BODY.x, BODY.y, EYE_R + EYE_LINE + RING * HALF, inks.bark, RING * BODY.w)
  ARCS.forEach((arc, i) => Ink.strokePath(ctx, arcPath(arc), i < LIT_ARCS ? inks.barkLight : inks.crack, STRIP.w))
  Ink.disc(ctx, 0, 0, EYE_R + EYE_LINE, inks.contour)
  Ink.disc(ctx, 0, 0, EYE_R, inks.whiteShade)
  Ink.disc(ctx, EYE_R * WHITE_LIT.x, EYE_R * WHITE_LIT.y, EYE_R * WHITE_LIT.r, inks.white)
  inks.vein && Ink.strokePath(ctx, veinPath(), inks.vein, VEIN_W)
  Ink.disc(ctx, inst.motion.pupilX, inst.motion.pupilY, PUPIL_R, inks.pupil)
  Ink.disc(ctx, inst.motion.pupilX + PUPIL_R * GLINT.x, inst.motion.pupilY + PUPIL_R * GLINT.y, PUPIL_R * GLINT.r, inks.white)
  inst.lid > 0 && drawLid(ctx, inst.lid, inks)
  drawMoss(ctx, inst.ringMoss, inks)
}
function arcPath({ at, from, to }) {
  const path = new Path2D()
  path.arc(0, 0, EYE_R + EYE_LINE + RING * at, from, to)
  return path
}
function veinPath() {
  const path = new Path2D()
  for (const { a, long, bend } of VEINS) {
    const mid = EYE_R * (1 - long * HALF)
    const end = EYE_R * (1 - long)
    path.moveTo(Math.cos(a) * EYE_R, Math.sin(a) * EYE_R)
    path.lineTo(Math.cos(a + bend * HALF) * mid, Math.sin(a + bend * HALF) * mid)
    path.lineTo(Math.cos(a) * end, Math.sin(a) * end)
    path.moveTo(Math.cos(a + bend * HALF) * mid, Math.sin(a + bend * HALF) * mid)
    path.lineTo(Math.cos(a + bend) * end, Math.sin(a + bend) * end)
  }
  return path
}
//
// The lid `close` of the way down: its lower edge starts just above the
// white and ends under it, so a full blink covers all of it.
//
function drawLid(ctx, close, inks) {
  const side = EYE_R + LID_OVERHANG
  const edge = -EYE_R - LID_BULGE * HALF + (EYE_R * 2 + LID_BULGE * HALF) * close
  const arc = `Q0 ${edge + LID_BULGE} ${-side} ${edge}`
  ctx.save()
  Ink.clipDisc(ctx, 0, 0, EYE_R)
  Ink.fillPath(ctx, `M${-side} ${-side} L${side} ${-side} L${side} ${edge} ${arc} Z`, inks.bark)
  Ink.strokePath(ctx, `M${side} ${edge} ${arc}`, inks.contour, EYE_LINE * 2)
  ctx.restore()
}
