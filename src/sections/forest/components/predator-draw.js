import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { FOREST_PAL } from '../utils/forest-palette.js'
import { DEPTH_TILT, sizeAt } from './predator-body.js'
import { footGround, footNow, nearness, solveLeg } from './predator-ik.js'
//
// How the centipede looks: a scolopendra seen from the side. Every segment
// carries a rounded back plate with a thorn on it that lies over the front
// of the one behind it, lit along its top, over a pale flank with a
// breathing hole on every other segment, each smaller than the one before;
// slender amber legs end in dark claws, the last segment bears a pair of
// claws for a tail, two jointed antennae rise from the crown of a long
// head of the back's own colour — a scowling brow over a slit eye, a
// toothed snout and a lower jaw ending in a poison claw.
// All of it goes into one batch.
//
// The body is drawn by its runs (see drawRuns): turning round it lies in a
// bend, and the part the head leads, nearer to the viewer, is in front of the
// part still going the other way, whole — with its legs and plates —, the
// tail at the very back. Where a segment is turned to the viewer (its `yaw`,
// predator-body.js) it shows its breadth instead of its length.
//
// A leg pair hangs on every segment but the head; the near side's is the one
// drawn over the body.
//
export const THIGH = 9
export const SHIN = 10
export const NEAR_SIDE = 1
//
// How far the tail's legs reach past the last segment and the snout past the
// head's radius: the hit test takes both in.
//
export const TAIL_REACH = 18
export const SNOUT_REACH = 12.5
export const SNOUT_DROP = 2.2
//
// The lower jaw lies JAW_REST rad under the head's axis when shut and swings
// JAW_OPEN rad lower at full open.
//
export const JAW_REST = 0.04
export const JAW_OPEN = 0.78
//
// Over the lake it is drawn only down to this far under the water's surface.
//
const WATER_CUT_SINK = 1
//
// Legs this far outside the lake's span are still hidden under its water line
// (the bed's slope reaches past it).
//
const LEG_WATER_PAD = 80
const VIEW_PAD = 40
//
// Everything of it stands in a dark contour RIM px wide.
//
const RIM = 1.1
//
// The body under the plates: a pale flank FLANK_W of the radius wide, let
// down by FLANK_DOWN of it, and its shaded foot (FOOT_W, FOOT_DOWN). A
// breathing hole HOLE_R px round lies HOLE_DOWN of the radius under the
// middle on every other segment.
//
const FLANK_W = 1.5
const FLANK_DOWN = 0.12
const FOOT_W = 0.5
const FOOT_DOWN = 0.62
const HOLE_R = 0.95
const HOLE_DOWN = 0.2
//
// A back plate, in shares of the way between two segments (forward) and of
// the segment's radius (down): its outline from the front's foot over the
// top to the rear's; the light along its top. Its rear edge lies over the
// next plate and is drawn PLATE_EDGE px longer in the shade first. In a rage
// (inst.anger) the plates bristle: their rear edges lift by PLATE_LIFT rad,
// and PLATE_LIFT_REST as it is calm.
//
const PLATE = [[0.72, 0.02], [0.74, -0.5], [0.5, -0.82], [0, -0.96], [-0.5, -0.98], [-0.86, -0.86], [-0.9, -0.5], [-0.78, -0.12], [-0.4, 0.08], [0.2, 0.1]]
const PLATE_LIGHT = [[0.42, -0.66], [0.3, -0.8], [-0.1, -0.86], [-0.55, -0.84], [-0.7, -0.74], [-0.5, -0.64], [0, -0.62]]
const PLATE_EDGE = 1.3
const PLATE_LIFT = 0.3
const PLATE_LIFT_REST = 0.05
//
// Turned to the viewer a plate is PLATE_BREADTH of the radius wide (the same
// shares) and rounds off into a dome, so the bend's outer edge is no straight
// cut (PLATE_DOME, PLATE_LIGHT_DOME: every point drawn in the more the higher
// it lies), and the breathing holes go over to the flanks by HOLE_ASIDE of it.
//
const PLATE_BREADTH = 1.15
const PLATE_DOME = PLATE.map(domedPoint)
const PLATE_LIGHT_DOME = PLATE_LIGHT.map(domedPoint)
const HOLE_ASIDE = 0.7
//
// The thorn on each back plate from segment THORN_FROM on (the neck has
// none), in shares of the segment's radius: it stands
// THORN_AT behind the segment's middle, THORN_ROOT over it, THORN_H high and
// THORN_W wide at its root, swept back by THORN_SWEEP of its height and
// curved (THORN_BOW), its tip lit; no two quite alike (THORN_VARY). In a
// rage they stand up: the sweep goes down to THORN_RAGE of itself and they
// grow by THORN_GROW.
//
const THORN_FROM = 2
const THORN_AT = 0.3
const THORN_ROOT = 0.78
const THORN_H = 1.05
const THORN_W = 0.72
const THORN_SWEEP = 0.75
const THORN_RAGE = 0.35
const THORN_GROW = 0.25
const THORN_BOW = 0.16
const THORN_VARY = 0.18
const THORN_VARY_STEP = 2.4
const THORN_TIP_W = 0.3
//
// A leg is one tapering ribbon from its hip over the knee and the ankle to
// the claw: LEG_W px at the hip, LEG_TIP_W at the claw, which is dark from
// LEG_CLAW_AT of the shin on. The ankle stands ANKLE_AT down the shin, bowed
// out ANKLE_BOW px. A foot is never further from its hip than LEG_MOST_REACH
// of the leg's length.
//
const LEG_W = 3.2
const LEG_TIP_W = 0.7
const LEG_CLAW_AT = 0.62
const LEG_CLAW_W = 1.5
const LEG_MOST_REACH = 0.96
const ANKLE_AT = 0.5
const ANKLE_BOW = 1.3
//
// The tail's pair of claws, rooted in the last segment's rear end TAIL_ROOT
// of its radius behind its middle: TAIL_W px at the root down to
// TAIL_TIP_W, spread TAIL_OPEN px and curling in over TAIL_CURL of a half
// wave; now and then the two snap shut (inst.tailShut).
//
const TAIL_STEPS = 7
const TAIL_W = 3.2
const TAIL_TIP_W = 0.3
const TAIL_OPEN = 7
const TAIL_CURL = 0.8
const TAIL_ROOT = 0.55
const TAIL_CLAW_FROM = 4
//
// The head in its own frame (px forward, px down from its middle): its
// outline — the crown, the scowling dip before the eye, the long snout with
// its hooked tip —, the light along it and the shade of its cheek.
//
const HEAD = [[-10.5, -1.5], [-9, -6.4], [-4, -9.4], [2.5, -9.2], [7.5, -6.8], [12.5, -4.6], [18, -3.6], [22.4, -1.8], [24, 1.6], [23, 4.2], [18.5, 3.4], [11, 4.6], [3, 6.4], [-4, 7], [-9.5, 4.4]]
const HEAD_LIGHT = [[-7.5, -5.2], [-3.5, -7.8], [2, -7.7], [7, -5.4], [12.5, -3.2], [18, -2.3], [21.4, -0.6], [14, -1], [6, -2.4], [-2, -4.6]]
const HEAD_SHADE = [[-8.4, 1.8], [-1, 2.6], [8, 1.8], [18, 1.4], [23, 2.6], [22.4, 3.8], [18.5, 3], [11, 4], [3, 5.8], [-4, 6.4], [-8.6, 4]]
const HEAD_MIDDLE = { x: 4, y: -1 }
//
// The head turned to the viewer: its side view cut into HEAD_ROW_COUNT level
// slices, each a round one, as long as the outline is there and HEAD_BREADTH
// px to either side in the middle, less towards the crown and the chin
// (HEAD_ROUND: how far from the middle the breadth would be none). What is
// painted on its flank goes round those slices with it, on both flanks, and
// comes forward by up to FACE_FORWARD of the way to the snout, so both its
// eyes look at the viewer. Below TURNED_LEAST (the sine of its heading) it is
// drawn plainly from its side. An eye turned away so far that less than
// EYE_SEEN of it would show is not drawn.
//
const HEAD_ROW_COUNT = 18
const HEAD_BREADTH = 9.5
const HEAD_ROUND = 10
const FACE_FORWARD = 0.5
const TURNED_LEAST = 0.02
const EYE_SEEN = 0.12
const FLANKS = [-1, 1]
//
// The antennae's roots stand FEELER_ASIDE px off the head's middle plane and
// their tips FEELER_SPREAD px further.
//
const FEELER_ASIDE = 3
const FEELER_SPREAD = 12
//
// The lower jaw: a ribbon JAW_STEPS points long from its hinge, JAW_W px
// thick there and pointed, sagging JAW_SAG px in its middle, the last points
// from JAW_CLAW_FROM on the dark poison claw. The red mouth fills the gap
// between it and the snout as far as that claw's root (MOUTH_FILL of the
// snout), and its teeth stand on it: all of it moves with the jaw.
//
const HINGE = { x: 1, y: 4 }
//
// Working its jaw (inst.gnash), it drops it by GNASH_OPEN rad and shuts it
// again.
//
const GNASH_OPEN = 0.52
//
// The tongue: a thin ribbon TONGUE_STEPS points long that lies on the lower jaw
// from TONGUE_ROOT px off its hinge on (TONGUE_OVER px over its top edge) and
// goes wherever the jaw does, TONGUE_LEN px long at the most and TONGUE_W px
// thick. Past the jaw's tip it is free: it bends forward again, by TONGUE_LEVEL
// of what the jaw has dropped and the head is bent down, droops by TONGUE_DROOP rad and waves
// up and down by TONGUE_WAVE rad at TONGUE_RATE a second, curling over
// TONGUE_CURL; its last TONGUE_FORK px are forked, TONGUE_SPREAD rad to either
// side.
//
const TONGUE_ROOT = 9
const TONGUE_OVER = 1.7
const TONGUE_STEPS = 10
const TONGUE_LEN = 28
const TONGUE_W = 1.9
const TONGUE_TIP_W = 0.8
const TONGUE_WAVE = 0.42
const TONGUE_RATE = 24
const TONGUE_CURL = 0.5
const TONGUE_DROOP = 0.12
const TONGUE_LEVEL = 0.85
const TONGUE_FORK = 6
const TONGUE_SPREAD = 0.42
const TONGUE_LEAST = 0.05
const JAW_STEPS = 7
const JAW_W = 5.4
const JAW_TIP_W = 0.5
const JAW_SAG = 2.4
const JAW_CLAW_FROM = 5
const MOUTH_FILL = 0.84
//
// What it chews sits between its jaws, this share of the way from their hinge to their tips.
//
const MORSEL_AT = 1
const OPEN_LEAST = 0.02
//
// The teeth, bared as it opens its mouth (grown out once the jaw has dropped
// by TEETH_BARED rad): each `at` px forward along its jaw, `len`
// long, `w` thick, leaning back into the mouth by TOOTH_LEAN of its length.
// The upper ones stand in the snout, a fang near its tip; the lower ones on
// the jaw, their gums LOWER_GUM px over its middle line.
//
const UPPER_TEETH = [{ at: 9, len: 2.6, w: 1.8 }, { at: 12, len: 3.4, w: 1.9 }, { at: 15, len: 2.8, w: 1.8 }, { at: 18.4, len: 6.4, w: 2.5 }, { at: 21.6, len: 4, w: 1.9 }]
const LOWER_TEETH = [{ at: 8.4, len: 2.4, w: 1.7 }, { at: 11.6, len: 3.4, w: 1.8 }, { at: 14.8, len: 2.6, w: 1.7 }]
const UPPER_GUM_Y = 3.2
const LOWER_GUM = 1
const TEETH_BARED = 0.27
const TOOTH_TIP_W = 0.2
const TOOTH_LEAN = 0.2
//
// The brow: a heavy ridge of the back's shade over the eye, slanting down
// to the snout; in a rage it comes BROW_RAGE px lower, in fright it goes
// BROW_WIDE px up, off the eye.
//
const BROW = [[-7.6, -8.6], [-4, -10.4], [1.5, -9.8], [7, -7.2], [12.4, -3.6], [8, -3.9], [3, -5.8], [-1, -7.2], [-4.5, -8]]
const BROW_MIDDLE = { x: 1.5, y: -7.6 }
const BROW_RAGE = 0.9
const BROW_WIDE = 1.5
//
// The eye: a ball EYE_R px round in its lid (LID_R), its pupil an upright
// slit rolling PUPIL_X, PUPIL_Y px at the most. Frightened (inst.eyeWide) the
// eye is EYE_WIDE of itself bigger and its pupil PUPIL_SMALL smaller.
//
const EYE_R = 3.7
const LID_R = 4.9
const PUPIL_R = { x: 0.95, y: 2.7 }
const PUPIL_X = 1.2
const PUPIL_Y = 0.6
const PUPIL_LOOK = 1.1
const EYE_WIDE = 0.4
const PUPIL_SMALL = 0.45
const GLINT_R = 0.65
const GLINT = { x: 1.2, y: 0.3 }
//
// The antennae grow out of the crown (`at`), FEELER_LEN px long in FEELER_STEPS
// jointed bits, from FEELER_W px down to FEELER_TIP_W. Each points up and
// forward (`up` rad over the head's axis), bends over on its way
// (FEELER_BEND rad) and sweeps about on its own (FEELER_SWEEP rad at `hz`),
// its tip later than its root (FEELER_LAG rad); going for something it lays
// them back by FEELER_RAGE rad and they quiver (FEELER_QUIVER).
//
const FEELERS = [{ at: { x: 2.4, y: -8.4 }, up: 1.05, hz: 0.43, phase: 1.7 }, { at: { x: -1.6, y: -8.6 }, up: 1.4, hz: 0.57, phase: 0 }]
const FEELER_LEN = 32
const FEELER_STEPS = 9
const FEELER_W = 1.7
const FEELER_TIP_W = 0.35
const FEELER_BEND = 1.35
const FEELER_SWEEP = 0.38
const FEELER_LAG = 1.6
const FEELER_RAGE = 0.5
const FEELER_QUIVER = 0.1
const FEELER_QUIVER_HZ = 9
const TAU = Math.PI * 2
const HALF = 0.5
//
// A round of ROUND points: smoother than the batch's own small discs, for
// what is looked at closely (the eye).
//
const ROUND = 18
const DISC = Array.from({ length: ROUND }, (_, i) => [Math.cos(TAU * i / ROUND), Math.sin(TAU * i / ROUND)])
const DISC_FAN = fanOf(ROUND)
const PLATE_FAN = fanOf(PLATE.length)
const PLATE_LIGHT_FAN = fanOf(PLATE_LIGHT.length)
const HEAD_FAN = fanOf(HEAD.length)
const HEAD_LIGHT_FAN = fanOf(HEAD_LIGHT.length)
const HEAD_SHADE_STRIP = stripOf(HEAD_SHADE.length)
const HEAD_ROWS = rowsOf(HEAD)
const HEAD_RIM = HEAD.map(point => grownPoint(point, HEAD_MIDDLE, RIM))
const BROW_STRIP = stripOf(BROW.length)
const BROW_RIM = BROW.map(point => grownPoint(point, BROW_MIDDLE, RIM))

/**
 * Creates what the drawing needs: its batch, colours and scratch points.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Look inst (the predator's `look`)
 */
export function create(k) {
  return {
    k,
    batch: PolyBatch.create(),
    colors: {
      contour: getRGB(k, FOREST_PAL.predatorContour),
      back: getRGB(k, FOREST_PAL.predatorBack),
      backShade: getRGB(k, FOREST_PAL.predatorBackShade),
      backLight: getRGB(k, FOREST_PAL.predatorBackLight),
      flank: getRGB(k, FOREST_PAL.predatorFlank),
      flankShade: getRGB(k, FOREST_PAL.predatorFlankShade),
      leg: getRGB(k, FOREST_PAL.predatorLeg),
      legShade: getRGB(k, FOREST_PAL.predatorLegShade),
      thorn: getRGB(k, FOREST_PAL.predatorThorn),
      thornTip: getRGB(k, FOREST_PAL.predatorThornTip),
      tooth: getRGB(k, FOREST_PAL.predatorTooth),
      tongue: getRGB(k, FOREST_PAL.predatorTongue),
      claw: getRGB(k, FOREST_PAL.predatorClaw),
      eye: getRGB(k, FOREST_PAL.predatorEye),
      pupil: getRGB(k, FOREST_PAL.predatorPupil),
      mouth: getRGB(k, FOREST_PAL.predatorMouth)
    },
    links: [],
    plate: PLATE.map(([x, y]) => [x, y]),
    plateLight: PLATE_LIGHT.map(([x, y]) => [x, y]),
    leg: newPoints(4),
    claw: newPoints(2),
    tail: newPoints(TAIL_STEPS),
    tailClaw: newPoints(TAIL_STEPS - TAIL_CLAW_FROM),
    jaw: newPoints(JAW_STEPS),
    jawClaw: newPoints(JAW_STEPS - JAW_CLAW_FROM),
    spike: newPoints(3),
    tooth: newPoints(2),
    tongue: newPoints(TONGUE_STEPS),
    fork: newPoints(2),
    feeler: newPoints(FEELER_STEPS),
    face: newPoints(HEAD.length),
    skull: newPoints(HEAD_ROW_COUNT * 2),
    at: { x: 0, y: 0 },
    to: { x: 0, y: 0 }
  }
}

/**
 * Draws the centipede where it is (nothing while it is out of view).
 * @param {Object} inst - Predator inst
 */
export function onDraw(inst) {
  if (!isInView(inst)) {
    inst.drawAmid?.()
    return
  }
  const { batch, k } = inst.look
  PolyBatch.reset(batch)
  drawRuns(inst)
  drawHead(inst)
  //
  // Over the lake nothing of it shows under the water: its legs and belly are
  // cut off at the surface there, so they never stick out over the lake's bed
  // or the soil of its banks.
  //
  inst.overLake && PolyBatch.clampBelow(batch, inst.water.surfaceY + WATER_CUT_SINK, inst.water.x1, inst.water.x2)
  PolyBatch.flush(batch, k, 1)
}

/**
 * Where what it has in its mouth is: between its jaws, near their tips.
 * @param {Object} inst - Predator inst
 * @param {{x: number, y: number}} out - Written: world point
 */
export function mouthAt(inst, out) {
  const { reach } = jawLine(inst)
  const angle = Math.atan2(SNOUT_DROP - HINGE.y, inst.segments[0].radius + SNOUT_REACH - HINGE.x) + (JAW_REST + jawDrop(inst)) / 2
  headPoint(inst, HINGE.x + Math.cos(angle) * reach * MORSEL_AT, HINGE.y + Math.sin(angle) * reach * MORSEL_AT, out)
}
//
// A bite of what it eats is a picture: the body so far goes to the screen before it, its teeth and jaw come over it.
//
function drawMorsel(inst) {
  const { batch, k, at } = inst.look
  PolyBatch.flush(batch, k, 1)
  mouthAt(inst, at)
  inst.drawMorsel(at.x, at.y)
}
function isInView(inst) {
  const k = inst.k
  const scale = k.getCamScale()
  const half = k.width() * HALF / (scale.x || 1) + VIEW_PAD
  const x = k.getCamPos().x
  return inst.segments.some(seg => Math.abs(seg.x - x) < half)
}
//
// The body from its tail to its head, run by run: a run is a stretch of
// segments all going the same way, drawn whole — its far
// legs, its body, its near legs — before the next one over it. What it lies round (drawAmid) comes
// under all that goes to the left (its near side) and over the rest.
//
function drawRuns(inst) {
  const last = inst.segments.length - 1
  const links = linksOf(inst)
  let from = last
  let isAmidDrawn = !inst.drawAmid
  while (from > 0) {
    let to = from
    while (to > 1 && links[to - 1] === links[from]) to--
    links[from] < 0 && !isAmidDrawn && drawAmid(inst)
    isAmidDrawn ||= links[from] < 0
    from === last && drawTail(inst)
    drawLegs(inst, to, from, false)
    drawBody(inst, to, from)
    drawLegs(inst, to, from, true)
    from = to - 1
  }
  isAmidDrawn || drawAmid(inst)
}
//
// What it lies round is a picture: the body so far goes to the screen before it.
//
function drawAmid(inst) {
  const { batch, k } = inst.look
  PolyBatch.flush(batch, k, 1)
  inst.drawAmid()
}
//
// Which way each segment goes (1 right, -1 left).
//
function linksOf(inst) {
  const { segments, look } = inst
  for (let i = 1; i < segments.length; i++) look.links[i] = wayOf(segments[i])
  return look.links
}
function wayOf(seg) {
  return Math.cos(seg.yaw) < 0 ? -1 : 1
}
function drawLegs(inst, to, from, near) {
  const legs = inst.legs
  for (let i = 0; i < legs.length; i++) {
    const limb = legs[i]
    limb.seg >= to && limb.seg <= from && (nearness(inst, limb) > 0) === near && drawLeg(inst, limb, near)
  }
}
//
// The segments to..from of the body, the tail's end first: its contour,
// flank and foot joined up to the segment in front, then its plates.
//
function drawBody(inst, to, from) {
  const { batch, colors } = inst.look
  const { segments } = inst
  for (let i = from; i >= to; i--) addTube(batch, segments[i], segments[i - 1], 0, FLANK_W, RIM * 2, colors.contour)
  for (let i = from; i >= to; i--) addTube(batch, segments[i], segments[i - 1], FLANK_DOWN, FLANK_W - FLANK_DOWN, 0, colors.flank)
  for (let i = from; i >= to; i--) addTube(batch, segments[i], segments[i - 1], FOOT_DOWN, FOOT_W, 0, colors.flankShade)
  for (let i = from; i >= to; i--) {
    const seg = segments[i]
    i % 2 && PolyBatch.addDisc(batch, seg.x - Math.sin(seg.yaw) * inst.look.links[i] * seg.radius * HOLE_ASIDE, seg.y + seg.radius * HOLE_DOWN, HOLE_R * sizeAt(i), colors.flankShade)
    i >= THORN_FROM && drawThorn(inst, i)
    drawPlate(inst, i)
  }
}
//
// A round-ended bit of the body from a segment to the one in front: `wide`
// of its radius (and `pad` px more) across, let down by `down` of it.
//
function addTube(batch, seg, front, down, wide, pad, color) {
  const w = seg.radius * wide + pad
  const y = seg.y + seg.radius * down
  PolyBatch.addLine(batch, seg.x, y, front.x, front.y + front.radius * down * seg.radius / front.radius, w, color)
  PolyBatch.addDisc(batch, seg.x, y, w * HALF, color)
}
//
// A segment's back plate: its contour, its shaded rear edge, the plate, the
// light on it — turned along the body, mirrored as the body goes, lifted in
// a rage.
//
function drawPlate(inst, i) {
  const { batch, colors, links, plate, plateLight } = inst.look
  const seg = inst.segments[i]
  const front = inst.segments[i - 1]
  const way = links[i]
  const turned = Math.cos(seg.yaw)
  const aside = Math.sin(seg.yaw)
  const long = Math.max(Math.hypot(front.x - seg.x, heightStep(seg, front)), seg.radius * PLATE_BREADTH * aside, 1)
  const angle = (pitchOf(seg, front) + PLATE_LIFT_REST + PLATE_LIFT * inst.anger) * turned
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const sx = long * way
  const sy = seg.radius
  const rimX = sx + RIM * way
  blendShape(PLATE, PLATE_DOME, aside, plate)
  blendShape(PLATE_LIGHT, PLATE_LIGHT_DOME, aside, plateLight)
  const shiftX = -PLATE_EDGE * way * cos
  const shiftY = -PLATE_EDGE * way * sin
  PolyBatch.addShape(batch, plate, PLATE_FAN, seg.x + shiftX, seg.y + shiftY, rimX, sy + RIM, cos, sin, colors.contour)
  PolyBatch.addShape(batch, plate, PLATE_FAN, seg.x + shiftX, seg.y + shiftY, sx, sy, cos, sin, colors.backShade)
  PolyBatch.addShape(batch, plate, PLATE_FAN, seg.x, seg.y, sx, sy, cos, sin, colors.back)
  PolyBatch.addShape(batch, plateLight, PLATE_LIGHT_FAN, seg.x, seg.y, sx, sy, cos, sin, colors.backLight)
}
//
// A shape `share` of the way from one outline to another with as many points.
//
function blendShape(from, to, share, out) {
  for (let n = 0; n < out.length; n++) {
    out[n][0] = from[n][0] + (to[n][0] - from[n][0]) * share
    out[n][1] = from[n][1] + (to[n][1] - from[n][1]) * share
  }
}
//
// How much lower the segment in front lies, and by what angle the body goes
// down to it: its lane on the way to the viewer left out.
//
function heightStep(seg, front) {
  return front.y - front.lane - seg.y + seg.lane
}
function pitchOf(seg, front) {
  return Math.atan2(heightStep(seg, front), Math.max(Math.abs(front.x - seg.x), Math.sin(seg.yaw) * seg.link))
}
//
// The thorn on a segment's back (see THORN_AT), leaning back against the way
// the segment goes; its root is under the plate, drawn after it.
//
function drawThorn(inst, i) {
  const { batch, colors, spike } = inst.look
  const seg = inst.segments[i]
  const front = inst.segments[i - 1]
  const pitch = pitchOf(seg, front)
  const turned = Math.cos(seg.yaw)
  const fx = Math.cos(pitch) * turned
  const fy = Math.sin(pitch) * Math.abs(turned)
  const ux = Math.sin(pitch) * turned
  const uy = -Math.cos(pitch)
  const r = seg.radius
  const high = r * THORN_H * (1 + THORN_VARY * Math.sin(i * THORN_VARY_STEP)) * (1 + THORN_GROW * inst.anger)
  const sweep = high * THORN_SWEEP * (1 - (1 - THORN_RAGE) * inst.anger)
  const x = seg.x - fx * r * THORN_AT + ux * r * THORN_ROOT
  const y = seg.y - fy * r * THORN_AT + uy * r * THORN_ROOT
  setPoint(spike[0], x, y)
  setPoint(spike[1], x - fx * sweep * (HALF - THORN_BOW) + ux * high * HALF, y - fy * sweep * (HALF - THORN_BOW) + uy * high * HALF)
  setPoint(spike[2], x - fx * sweep + ux * high, y - fy * sweep + uy * high)
  PolyBatch.addTaperedRibbon(batch, spike, r * THORN_W + RIM * 2, THORN_TIP_W + RIM, colors.contour, false)
  PolyBatch.addTaperedRibbon(batch, spike, r * THORN_W, THORN_TIP_W, colors.thorn, false)
  setPoint(spike[0], (spike[0].x + spike[1].x) * HALF, (spike[0].y + spike[1].y) * HALF)
  PolyBatch.addTaperedRibbon(batch, spike, r * THORN_W * HALF, THORN_TIP_W, colors.thornTip, false)
}
//
// A leg from its hip to its claw (see LEG_W); under the water line it is
// hidden by the lake.
//
function drawLeg(inst, limb, near) {
  const { batch, colors, leg, claw } = inst.look
  const scale = limb.reach * inst.stretch
  const foot = reachableFoot(inst, limb, (THIGH + SHIN) * scale * LEG_MOST_REACH)
  const knee = kneeOf(inst, limb, foot, scale)
  const clipY = waterLineY(inst, limb.hipX)
  if (limb.hipY > clipY) return
  const dx = foot.x - knee.kneeX
  const dy = foot.y - knee.kneeY
  const long = Math.hypot(dx, dy) || 1
  const bow = ANKLE_BOW * (Math.sign(knee.kneeX - limb.hipX) || 1)
  setPoint(leg[0], limb.hipX, limb.hipY)
  setPoint(leg[1], knee.kneeX, Math.min(knee.kneeY, clipY))
  setPoint(leg[2], knee.kneeX + dx * ANKLE_AT + bow * Math.abs(dy) / long, Math.min(knee.kneeY + dy * ANKLE_AT, clipY))
  setPoint(leg[3], foot.x, Math.min(foot.y, clipY))
  const wide = LEG_W * limb.size
  PolyBatch.addTaperedRibbon(batch, leg, wide + RIM * 2, LEG_TIP_W + RIM, colors.contour, false)
  PolyBatch.addDisc(batch, leg[1].x, leg[1].y, wide * HALF + RIM * HALF, colors.contour)
  PolyBatch.addTaperedRibbon(batch, leg, wide, LEG_TIP_W, near ? colors.leg : colors.legShade, false)
  setPoint(claw[0], leg[2].x + (leg[3].x - leg[2].x) * LEG_CLAW_AT, leg[2].y + (leg[3].y - leg[2].y) * LEG_CLAW_AT)
  setPoint(claw[1], leg[3].x, leg[3].y)
  PolyBatch.addTaperedRibbon(batch, claw, LEG_CLAW_W * limb.size, LEG_TIP_W, colors.claw, false)
}
//
// The knee, bent to the leg's own side unless that puts it into the ground;
// a folded shin can still cross the ground line: the joint is kept on it.
//
function kneeOf(inst, limb, foot, scale) {
  let knee = solveLeg(limb.hipX, limb.hipY, foot.x, foot.y, THIGH * scale, SHIN * scale, limb.side)
  const ground = footGround(inst, knee.kneeX) + inst.segments[limb.seg].lane
  knee.kneeY > ground - 1 && (knee = solveLeg(limb.hipX, limb.hipY, foot.x, foot.y, THIGH * scale, SHIN * scale, -limb.side))
  knee.kneeY > ground && (knee.kneeY = ground)
  return knee
}
//
// Y below which a leg at hipX is under water (Infinity away from the lake).
//
function waterLineY(inst, hipX) {
  const water = inst.water
  if (!water || hipX < water.x1 - LEG_WATER_PAD || hipX > water.x2 + LEG_WATER_PAD) return Infinity
  return water.surfaceY
}
//
// The foot where the leg can really put it: the planted or swinging foot, but
// never further from the hip than `most`, so a leg is never drawn stretched
// (it steps instead).
//
function reachableFoot(inst, limb, most) {
  const foot = footNow(inst, limb)
  const dx = foot.x - limb.hipX
  const dy = foot.y - limb.hipY
  const dist = Math.hypot(dx, dy)
  if (dist <= most) return foot
  return { x: limb.hipX + dx * most / dist, y: limb.hipY + dy * most / dist }
}
//
// The tail's two claws (see TAIL_STEPS), grown out of the last segment's
// rear end, behind all the rest of it: each spreads out and hooks in towards
// the other one.
//
function drawTail(inst) {
  const { batch, colors, tail, tailClaw } = inst.look
  const end = inst.segments[inst.segments.length - 1]
  const front = inst.segments[inst.segments.length - 2]
  const pitch = pitchOf(end, front)
  const aside = Math.sin(end.yaw)
  const tx = -Math.cos(pitch) * Math.cos(end.yaw)
  const ty = -Math.sin(pitch) - aside * DEPTH_TILT
  const px = aside + Math.sin(pitch) * Math.abs(Math.cos(end.yaw))
  const open = TAIL_OPEN * (1 - inst.tailShut)
  for (let side = -1; side <= 1; side += 2) {
    for (let m = 0; m < TAIL_STEPS; m++) {
      const u = m / (TAIL_STEPS - 1)
      const along = end.radius * TAIL_ROOT + TAIL_REACH * u
      const spread = open * Math.sin(u * Math.PI * TAIL_CURL) * side
      setPoint(tail[m], end.x + tx * along + px * spread, end.y + ty * along + tx * spread)
      m >= TAIL_CLAW_FROM && setPoint(tailClaw[m - TAIL_CLAW_FROM], tail[m].x, tail[m].y)
    }
    PolyBatch.addTaperedRibbon(batch, tail, TAIL_W + RIM * 2, TAIL_TIP_W + RIM * 2, colors.contour, false)
    PolyBatch.addTaperedRibbon(batch, tail, TAIL_W, TAIL_TIP_W, side * tx > 0 ? colors.leg : colors.legShade, false)
    PolyBatch.addTaperedRibbon(batch, tailClaw, TAIL_W * (1 - TAIL_CLAW_FROM / (TAIL_STEPS - 1)), TAIL_TIP_W, colors.claw, false)
  }
}
//
// The head, turned with its pitch: the far antenna behind it, the mouth with
// its tongue and teeth, the head itself, the jaw, the eye under its brow, the near
// antenna.
//
function drawHead(inst) {
  const { colors } = inst.look
  const isOpen = jawDrop(inst) > OPEN_LEAST
  placeJaw(inst)
  drawFeeler(inst, FEELERS[0], colors.legShade)
  isOpen && drawMouth(inst)
  inst.tongue > TONGUE_LEAST && inst.mouthful <= 0 && drawTongue(inst)
  inst.mouthful > 0 && drawMorsel(inst)
  isOpen && drawTeeth(inst)
  Math.sin(inst.segments[0].yaw) > TURNED_LEAST ? drawTurnedFace(inst) : drawSideFace(inst)
  drawFeeler(inst, FEELERS[1], colors.leg)
}
//
// The head from its side, its jaw, eye and brow.
//
function drawSideFace(inst) {
  const { batch, colors } = inst.look
  const head = inst.segments[0]
  const way = wayOf(head)
  const cos = Math.cos(inst.headPitch)
  const sin = Math.sin(inst.headPitch) * way
  PolyBatch.addShape(batch, HEAD_RIM, HEAD_FAN, head.x, head.y, way, 1, cos, sin, colors.contour)
  PolyBatch.addShape(batch, HEAD, HEAD_FAN, head.x, head.y, way, 1, cos, sin, colors.back)
  PolyBatch.addShape(batch, HEAD_SHADE, HEAD_SHADE_STRIP, head.x, head.y, way, 1, cos, sin, colors.backShade)
  PolyBatch.addShape(batch, HEAD_LIGHT, HEAD_LIGHT_FAN, head.x, head.y, way, 1, cos, sin, colors.backLight)
  drawJaw(inst)
  inst.eyes[0] && drawEye(inst, inst.eyes[0], cos, sin)
  drawBrow(inst, cos, sin)
}
//
// The head turned to the viewer (see HEAD_ROW_COUNT): the skull, its jaw and
// what each of its flanks bears.
//
function drawTurnedFace(inst) {
  const { colors } = inst.look
  drawSkull(inst, RIM, colors.contour)
  drawSkull(inst, 0, colors.back)
  FLANKS.forEach(flank => {
    drawOnFlank(inst, HEAD_SHADE, HEAD_SHADE_STRIP, flank, 0, colors.backShade)
    drawOnFlank(inst, HEAD_LIGHT, HEAD_LIGHT_FAN, flank, 0, colors.backLight)
  })
  drawJaw(inst)
  const raise = BROW_RAGE * inst.anger - BROW_WIDE * inst.eyeWide
  FLANKS.forEach(flank => {
    inst.eyes[0] && drawTurnedEye(inst, inst.eyes[0], flank)
    drawOnFlank(inst, BROW_RIM, BROW_STRIP, flank, raise, colors.contour)
    drawOnFlank(inst, BROW, BROW_STRIP, flank, raise, colors.backShade)
  })
}
//
// The head's slices as they show from its heading, `rim` px bigger all round.
//
function drawSkull(inst, rim, color) {
  const { batch, skull } = inst.look
  const { yaw } = inst.segments[0]
  const last = HEAD_ROW_COUNT - 1
  HEAD_ROWS.forEach((row, i) => {
    const wide = sliceWidth(row, yaw) + rim
    const middle = row.middle * Math.cos(yaw)
    const y = row.y + (i === 0 ? -rim : i === last ? rim : 0)
    tiltedPoint(inst, middle - wide, y, skull[i * 2])
    tiltedPoint(inst, middle + wide, y, skull[i * 2 + 1])
  })
  for (let i = 0; i < last; i++) {
    const a = skull[i * 2]
    const b = skull[i * 2 + 1]
    const c = skull[i * 2 + 3]
    const d = skull[i * 2 + 2]
    PolyBatch.addQuad(batch, a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y, color)
  }
}
//
// A shape of the head's side laid on one of its flanks (1 the viewer's as it
// goes right), `raise` px lower.
//
function drawOnFlank(inst, shape, indices, flank, raise, color) {
  const { batch, face } = inst.look
  const { yaw } = inst.segments[0]
  shape.forEach(([x, y], i) => tiltedPoint(inst, flankX(x, y, flank, yaw), y + raise, face[i]))
  for (let i = 0; i < indices.length; i += 3) {
    const a = face[indices[i]]
    const b = face[indices[i + 1]]
    const c = face[indices[i + 2]]
    PolyBatch.addTriangle(batch, a.x, a.y, b.x, b.y, c.x, c.y, color)
  }
}
//
// Where a point of the head's side lies across the head as it is turned now:
// on its slice it stands at an angle round from the snout, the slice is
// turned with the head, and what has gone round out of sight stays at the
// slice's edge.
//
function flankX(x, y, flank, yaw) {
  const row = rowAt(y)
  return row.middle * Math.cos(yaw) + sliceWidth(row, yaw) * Math.cos(angleOnSlice(row, x, flank, yaw))
}
function angleOnSlice(row, x, flank, yaw) {
  const aside = Math.sin(yaw)
  const round = Math.acos(Math.max(-1, Math.min(1, (x - row.middle) / row.half))) * (1 - FACE_FORWARD * aside)
  const lean = Math.atan2(row.breadth * aside, row.half * Math.cos(yaw))
  return Math.max(0, Math.min(Math.PI, round * flank + lean))
}
//
// Half of what a slice shows across, seen from a heading.
//
function sliceWidth(row, yaw) {
  return Math.hypot(row.half * Math.cos(yaw), row.breadth * Math.sin(yaw))
}
function rowAt(y) {
  const top = HEAD_ROWS[0].y
  const step = HEAD_ROWS[1].y - top
  return HEAD_ROWS[Math.max(0, Math.min(HEAD_ROW_COUNT - 1, Math.round((y - top) / step)))]
}
//
// A point of the head's own frame (forward, down from its centre, `aside` px
// off its middle plane to the viewer of its right side) in the world, turned
// with the head's heading and pitch.
//
function headPoint(inst, forward, down, out, aside = 0) {
  const { yaw } = inst.segments[0]
  tiltedPoint(inst, forward * Math.cos(yaw) - aside * Math.sin(yaw), down, out)
}
//
// A point `across` and `down` px from the head's centre as it shows, turned
// with the pitch.
//
function tiltedPoint(inst, across, down, out) {
  const head = inst.segments[0]
  const pitch = inst.headPitch * Math.cos(head.yaw)
  const c = Math.cos(pitch)
  const s = Math.sin(pitch)
  out.x = head.x + across * c - down * s
  out.y = head.y + across * s + down * c
}
//
// The jaw's middle line where it is now, hinged under the head: along the
// chin when shut, swung down as the mouth opens.
//
function placeJaw(inst) {
  const { jaw, jawClaw } = inst.look
  const line = jawLine(inst)
  for (let m = 0; m < JAW_STEPS; m++) {
    const along = line.reach * m / (JAW_STEPS - 1)
    jawPoint(inst, line, along, -jawSag(along, line.reach), jaw[m])
    m >= JAW_CLAW_FROM && setPoint(jawClaw[m - JAW_CLAW_FROM], jaw[m].x, jaw[m].y)
  }
}
//
// The jaw as placed, in the back's colour, its end a dark claw.
//
function drawJaw(inst) {
  const { batch, colors, jaw, jawClaw } = inst.look
  PolyBatch.addTaperedRibbon(batch, jaw, JAW_W + RIM * 2, JAW_TIP_W + RIM * 2, colors.contour, false)
  PolyBatch.addDisc(batch, jaw[0].x, jaw[0].y, JAW_W * HALF + RIM, colors.contour)
  PolyBatch.addDisc(batch, jaw[0].x, jaw[0].y, JAW_W * HALF, colors.back)
  PolyBatch.addTaperedRibbon(batch, jaw, JAW_W, JAW_TIP_W, colors.back, false)
  PolyBatch.addTaperedRibbon(batch, jawClaw, JAW_W * (1 - JAW_CLAW_FROM / (JAW_STEPS - 1)), JAW_TIP_W, colors.claw, false)
}
//
// How far the jaw is dropped now (rad): hissing or biting, and working it.
//
function jawDrop(inst) {
  return Math.min(JAW_OPEN, inst.mouth * JAW_OPEN + inst.gnash * GNASH_OPEN)
}
//
// Which way the jaw points now (cos and sin, under the head's axis) and how
// long it is: from the hinge to the snout's tip.
//
function jawLine(inst) {
  const x = inst.segments[0].radius + SNOUT_REACH - HINGE.x
  const y = SNOUT_DROP - HINGE.y
  const angle = Math.atan2(y, x) + JAW_REST + jawDrop(inst)
  return { cos: Math.cos(angle), sin: Math.sin(angle), reach: Math.hypot(x, y) }
}
//
// A point of the jaw's own frame in the world: `along` px from its hinge to its
// tip, `over` px up off that line.
//
function jawPoint(inst, { cos, sin }, along, over, out) {
  headPoint(inst, HINGE.x + cos * along + sin * over, HINGE.y + sin * along - cos * over, out)
}
//
// How far the jaw's top edge is over that line `along` px from its hinge.
//
function jawTop(along, reach) {
  return (JAW_W + (JAW_TIP_W - JAW_W) * along / reach) * HALF - jawSag(along, reach)
}
//
// How far the jaw sags `along` px from its hinge.
//
function jawSag(along, reach) {
  return JAW_SAG * Math.sin(along / reach * Math.PI)
}
//
// The forked tongue (see TONGUE_ROOT), as far out as inst.tongue says.
//
function drawTongue(inst) {
  const { batch, colors, tongue, fork } = inst.look
  const line = jawLine(inst)
  const wave = Math.sin(inst.k.time() * TONGUE_RATE) * TONGUE_WAVE
  const step = TONGUE_LEN * inst.tongue / (TONGUE_STEPS - 1)
  const bend = TONGUE_DROOP - (jawDrop(inst) + Math.max(0, inst.headPitch)) * TONGUE_LEVEL
  let along = TONGUE_ROOT
  let over = 0
  let angle = 0
  for (let m = 0; m < TONGUE_STEPS; m++) {
    const isOnJaw = along <= line.reach
    isOnJaw && (over = jawTop(along, line.reach) + TONGUE_OVER)
    jawPoint(inst, line, along, over, tongue[m])
    if (m === TONGUE_STEPS - 1) break
    angle = isOnJaw ? 0 : bend + wave * (1 + TONGUE_CURL * m) / (1 + TONGUE_CURL * TONGUE_STEPS)
    along += Math.cos(angle) * step
    over -= Math.sin(angle) * step
  }
  const last = tongue[TONGUE_STEPS - 1]
  setPoint(fork[0], last.x, last.y)
  PolyBatch.addTaperedRibbon(batch, tongue, TONGUE_W + RIM, TONGUE_TIP_W + RIM, colors.contour, false)
  for (let side = -1; side <= 1; side += 2) {
    const way = angle + side * TONGUE_SPREAD
    jawPoint(inst, line, along + Math.cos(way) * TONGUE_FORK * inst.tongue, over - Math.sin(way) * TONGUE_FORK * inst.tongue, fork[1])
    PolyBatch.addTaperedRibbon(batch, fork, TONGUE_TIP_W + RIM, TOOTH_TIP_W + RIM, colors.contour, false)
    PolyBatch.addTaperedRibbon(batch, fork, TONGUE_TIP_W + RIM * HALF, TOOTH_TIP_W, colors.tongue, false)
  }
  PolyBatch.addTaperedRibbon(batch, tongue, TONGUE_W, TONGUE_TIP_W, colors.tongue, false)
}
//
// The red mouth between the snout and the jaw as placed.
//
function drawMouth(inst) {
  const { batch, colors, jaw, at, to } = inst.look
  const tip = inst.segments[0].radius + SNOUT_REACH
  headPoint(inst, HINGE.x + (tip - HINGE.x) * MOUTH_FILL, HINGE.y + (SNOUT_DROP - HINGE.y) * MOUTH_FILL, at)
  headPoint(inst, HINGE.x, HINGE.y, to)
  for (let m = 1; m < JAW_CLAW_FROM; m++) PolyBatch.addTriangle(batch, to.x, to.y, jaw[m].x, jaw[m].y, jaw[m + 1].x, jaw[m + 1].y, colors.mouth)
  const root = jaw[JAW_CLAW_FROM]
  PolyBatch.addTriangle(batch, to.x, to.y, at.x, at.y, root.x, root.y, colors.mouth)
}
//
// Its teeth (see UPPER_TEETH): the upper ones point down from the snout, the
// lower ones up from the jaw.
//
function drawTeeth(inst) {
  const bared = Math.min(1, jawDrop(inst) / TEETH_BARED)
  const { cos, sin, reach } = jawLine(inst)
  UPPER_TEETH.forEach(({ at, len, w }) => drawTooth(inst, at, UPPER_GUM_Y, -TOOTH_LEAN * len * bared, len * bared, w))
  LOWER_TEETH.forEach(({ at, len, w }) => {
    const gum = LOWER_GUM - jawSag(at, reach)
    const x = HINGE.x + cos * at + sin * gum
    const y = HINGE.y + sin * at - cos * gum
    drawTooth(inst, x, y, (sin - cos * TOOTH_LEAN) * len * bared, (-cos - sin * TOOTH_LEAN) * len * bared, w)
  })
}
//
// One tooth from its gum (head's frame) on by dx, dy.
//
function drawTooth(inst, x, y, dx, dy, w) {
  const { batch, colors, at, to, tooth } = inst.look
  headPoint(inst, x, y, at)
  headPoint(inst, x + dx, y + dy, to)
  setPoint(tooth[0], at.x, at.y)
  setPoint(tooth[1], to.x, to.y)
  PolyBatch.addTaperedRibbon(batch, tooth, w + RIM, TOOTH_TIP_W + RIM, colors.contour, false)
  PolyBatch.addTaperedRibbon(batch, tooth, w, TOOTH_TIP_W, colors.tooth, false)
}
//
// The ridge over the eye (see BROW).
//
function drawBrow(inst, cos, sin) {
  const { batch, colors, at } = inst.look
  headPoint(inst, 0, BROW_RAGE * inst.anger - BROW_WIDE * inst.eyeWide, at)
  PolyBatch.addShape(batch, BROW_RIM, BROW_STRIP, at.x, at.y, wayOf(inst.segments[0]), 1, cos, sin, colors.contour)
  PolyBatch.addShape(batch, BROW, BROW_STRIP, at.x, at.y, wayOf(inst.segments[0]), 1, cos, sin, colors.backShade)
}
function drawEye(inst, eye, cos, sin) {
  const { batch, colors, at } = inst.look
  headPoint(inst, eye.ox, eye.oy, at)
  const wide = 1 + EYE_WIDE * inst.eyeWide
  const small = 1 - PUPIL_SMALL * inst.eyeWide
  addRound(batch, at.x, at.y, LID_R * wide, LID_R * wide, 1, 0, colors.contour)
  addRound(batch, at.x, at.y, EYE_R * wide, EYE_R * wide, 1, 0, colors.eye)
  headPoint(inst, eye.ox + clampLook(eye.px) * PUPIL_X, eye.oy + clampLook(eye.py) * PUPIL_Y, at)
  addRound(batch, at.x, at.y, PUPIL_R.x * small, PUPIL_R.y * small, cos, sin, colors.pupil)
  headPoint(inst, eye.ox + GLINT.x, eye.oy + GLINT.y, at)
  PolyBatch.addDisc(batch, at.x, at.y, GLINT_R, colors.eye)
}
//
// An eye of the turned head: narrower the further it has gone round, its
// slit upright.
//
function drawTurnedEye(inst, eye, flank) {
  const { batch, colors, at } = inst.look
  const { yaw } = inst.segments[0]
  const row = rowAt(eye.oy)
  const seen = Math.sin(angleOnSlice(row, eye.ox, flank, yaw))
  if (seen < EYE_SEEN) return
  const wide = 1 + EYE_WIDE * inst.eyeWide
  const small = 1 - PUPIL_SMALL * inst.eyeWide
  const x = flankX(eye.ox, eye.oy, flank, yaw)
  tiltedPoint(inst, x, eye.oy, at)
  addRound(batch, at.x, at.y, EYE_R * wide * seen + LID_R - EYE_R, LID_R * wide, 1, 0, colors.contour)
  addRound(batch, at.x, at.y, EYE_R * wide * seen, EYE_R * wide, 1, 0, colors.eye)
  tiltedPoint(inst, x + clampLook(eye.px) * PUPIL_X * Math.cos(yaw), eye.oy + clampLook(eye.py) * PUPIL_Y, at)
  addRound(batch, at.x, at.y, PUPIL_R.x * small * seen, PUPIL_R.y * small, 1, 0, colors.pupil)
}
//
// One antenna (see FEELERS), a joint dark at every other step.
//
function drawFeeler(inst, feeler, color) {
  const { batch, colors, at, feeler: pts } = inst.look
  const t = inst.k.time()
  const bit = FEELER_LEN / (FEELER_STEPS - 1)
  const rage = inst.anger
  const side = feeler === FEELERS[0] ? -1 : 1
  let { x, y } = feeler.at
  for (let m = 0; m < FEELER_STEPS; m++) {
    const u = m / (FEELER_STEPS - 1)
    headPoint(inst, x, y, pts[m], side * (FEELER_ASIDE + FEELER_SPREAD * u))
    const sweep = FEELER_SWEEP * Math.sin(t * feeler.hz * TAU + feeler.phase - u * FEELER_LAG)
    const quiver = FEELER_QUIVER * rage * u * Math.sin(t * FEELER_QUIVER_HZ * TAU + feeler.phase)
    const angle = -feeler.up - FEELER_RAGE * rage + FEELER_BEND * u + sweep + quiver
    x += Math.cos(angle) * bit
    y += Math.sin(angle) * bit
  }
  PolyBatch.addTaperedRibbon(batch, pts, FEELER_W + RIM * 2, FEELER_TIP_W + RIM, colors.contour, false)
  PolyBatch.addTaperedRibbon(batch, pts, FEELER_W, FEELER_TIP_W, color, false)
  for (let m = 2; m < FEELER_STEPS - 1; m += 2) {
    at.x = pts[m].x
    at.y = pts[m].y
    PolyBatch.addDisc(batch, at.x, at.y, FEELER_TIP_W, colors.claw)
  }
}
function addRound(batch, x, y, rx, ry, cos, sin, color) {
  PolyBatch.addShape(batch, DISC, DISC_FAN, x, y, rx, ry, cos, sin, color)
}
function clampLook(v) {
  return Math.max(-PUPIL_LOOK, Math.min(PUPIL_LOOK, v))
}
function setPoint(pt, x, y) {
  pt.x = x
  pt.y = y
}
function newPoints(count) {
  return Array.from({ length: count }, () => ({ x: 0, y: 0 }))
}
//
// The triangles of a rounded shape of n points, fanned out from its first.
//
function fanOf(n) {
  return Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]).flat()
}
//
// The triangles of a long shape of n points, laced across from side to side.
//
function stripOf(n) {
  const out = []
  for (let a = 0, b = n - 1; b - a > 1; a++, b--) {
    out.push(a, a + 1, b)
    b - a > 2 && out.push(a + 1, b - 1, b)
  }
  return out
}
//
// A side view's level slices from its top to its bottom (see
// HEAD_ROW_COUNT): each one's height, middle, half its length and breadth.
//
function rowsOf(outline) {
  const top = Math.min(...outline.map(([, y]) => y))
  const bottom = Math.max(...outline.map(([, y]) => y))
  return Array.from({ length: HEAD_ROW_COUNT }, (_, i) => {
    const y = top + (bottom - top) * i / (HEAD_ROW_COUNT - 1)
    const xs = outline.flatMap((point, n) => crossingX(point, outline[(n + 1) % outline.length], y))
    const x1 = Math.min(...xs)
    const x2 = Math.max(...xs)
    const off = (y - HEAD_MIDDLE.y) / HEAD_ROUND
    return { y, middle: (x1 + x2) * HALF, half: Math.max((x2 - x1) * HALF, 1), breadth: HEAD_BREADTH * Math.sqrt(1 - off * off) }
  })
}
//
// Where an outline's edge crosses a height (none or one place).
//
function crossingX([ax, ay], [bx, by], y) {
  if (y < Math.min(ay, by) || y > Math.max(ay, by)) return []
  return [ay === by ? ax : ax + (bx - ax) * (y - ay) / (by - ay)]
}
//
// A plate's point on the dome the plate is seen from the front.
//
function domedPoint([x, y]) {
  return [x * Math.sqrt(1 - Math.min(1, y * y)), y]
}
//
// A point of an outline `by` px further out from its middle.
//
function grownPoint([x, y], middle, by) {
  const dx = x - middle.x
  const dy = y - middle.y
  const grow = 1 + by / Math.hypot(dx, dy)
  return [middle.x + dx * grow, middle.y + dy * grow]
}
