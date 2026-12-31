import { getRGB } from '../../../utils/helper.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import * as Picture from '../utils/forest-centipede-picture.js'
import { FOREST_PAL } from '../utils/forest-palette.js'
import { DEPTH_TILT } from './predator-body.js'
import { footGround, footNow, nearness, solveLeg } from './predator-ik.js'
//
// How the centipede looks: flatline's painting of it (forest-centipede-picture.js), its parts laid on the pose anew each
// frame. Every segment bears a round shining plate with a thorn bent back on it, that lies over the front of the one behind,
// each smaller than the one before; under them the brown belly; amber legs that end in dark claws, the far ones in the shade;
// a pair of claws for a tail; a head of the plates' own colour with a long snout, a slit eye under a scowling
// brow, one curved fang for a lower jaw and two long antennae out of its crown. All of it goes into one mesh of one texture; only what an open mouth
// shows (its inside, the tongue, the teeth) is drawn in flat colours between the body and the head.
//
// The body is drawn by its runs (see drawRuns): turning round it lies in a
// bend, and the part the head leads, nearer to the viewer, is in front of the
// part still going the other way, whole — with its legs and plates —, the
// tail at the very back. Where a segment is turned to the viewer (its `yaw`,
// predator-body.js) it shows its breadth instead of its length.
//
// A leg pair hangs on every segment but the head; the near side's is the one
// drawn over the belly, its hips under the plates.
//
export const THIGH = 9
export const SHIN = 10
export const NEAR_SIDE = 1
//
// How far the tail's legs reach past the last segment and the snout past the
// head's radius: the hit test takes both in.
//
export const TAIL_REACH = 18
export const SNOUT_REACH = 8.1
export const SNOUT_DROP = 2.2
//
// The lower jaw, a fang hinged on the cheek and shut along the painted line of the mouth, swings JAW_OPEN rad down at full open.
//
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
// The dark contour of the tongue, the teeth and the head turned to the viewer (px).
//
const RIM = 0.8
//
// A back plate from the side: its rear and front end in shares of the way between two segments, its top and bottom in
// shares of the segment's radius; seen from the front it is BALL_HALF of the radius to either side. In a rage
// (inst.anger) the plates bristle: their rear edges lift by PLATE_LIFT rad. The body stretched out, a plate is no longer than for PLATE_MOST of the radius between the two.
// The first one, under the head that lies right on it (it has no neck), is as long as the one behind it.
//
const PLATE = { back: -0.92, front: 0.32, top: -0.9, bottom: 0.56 }
const BALL_HALF = 0.76
const PLATE_LIFT = 0.3
const PLATE_LIFT_REST = 0.03
const PLATE_MOST = 2.3
//
// The thorns, from segment THORN_FROM on (the neck has none), three painted ones in turn: `x`, `y` the middle of its root on
// its picture (shares), `size` the picture's px to the segment's radius. A thorn sits on its plate and goes wherever the plate
// does: its root's middle stands THORN_AT rad before the plate's top (there the plate falls forward as steeply as the painted root does)
// and THORN_SUNK of the radius under its edge, deep enough for the root's both ends to be behind the round plate. In a rage the thorns grow
// by THORN_GROW and stand up, the root staying where it is: their tips come forward by THORN_RAGE of their height.
// Seen from the front one is still THORN_THIN as wide.
//
const THORN_FROM = 2
const THORNS = [{ x: 0.65, y: 0.9, size: 99 }, { x: 0.66, y: 0.9, size: 82 }, { x: 0.64, y: 0.86, size: 84 }]
const THORN_AT = 0.14
const THORN_SUNK = 0.17
const THORN_RAGE = 0.5
const THORN_GROW = 0.25
const THORN_THIN = 0.35
//
// The belly hangs from BELLY.top of a segment's radius under its middle down to BELLY.bottom (the last segment's and the head's end
// higher: `tail`, `head`). Of a segment turned to the viewer it shows BELLY.half of the radius to either side, its lower corners rounded
// off: that much up (BELLY.round) from BELLY.straight of the half on.
//
const BELLY = { top: 0.02, bottom: 0.98, tail: 0.5, head: 0.66, half: 0.62, round: 0.3, straight: 0.55 }
//
// A leg is a painted strip from its hip over the knee and the ankle to the claw: its knee lies KNEE_AT along it, its ankle ANKLE_U,
// and it bends round the knee from KNEE_FROM of the thigh to KNEE_TO of the shin's upper half. The ankle stands ANKLE_AT down the
// shin, bowed out ANKLE_BOW px. A foot is never further from its hip than LEG_MOST_REACH of the leg's length.
//
const LEG_STATIONS = 8
const KNEE_AT = 0.47
const ANKLE_U = 0.74
const KNEE_FROM = 0.88
const KNEE_TO = 0.24
const LEG_MOST_REACH = 0.96
const ANKLE_AT = 0.5
const ANKLE_BOW = 1.3
//
// The tail's pair of claws, alike and mirrored, TAIL_SIZE as thick as painted. Both grow out of the last segment: their roots lie together under its
// plate (TAIL_ROOT of its radius behind its middle, TAIL_OVER of it over it, the plate's own middle), from there they spread TAIL_OPEN px and curl
// in over TAIL_CURL of a half wave; now and then the two snap shut (inst.tailShut).
//
const TAIL_STEPS = 9
const TAIL_SIZE = 0.72
const TAIL_OPEN = 7
const TAIL_CURL = 0.86
const TAIL_ROOT = 0.45
const TAIL_OVER = 0.12
//
// The head in its own frame (px forward, px down from its middle): its painted outline without the chin (the jaw is a part of its own), and where its picture's corner lies.
// It is drawn HEAD_SIZE as big as that frame has it, drawn in to its nape (NAPE), so that it stays on the neck.
//
const HEAD_SIZE = 0.93
const NAPE = { x: -8, y: 2 }
const HEAD = [[-6.2, -11.8], [-8.3, -10.6], [-9.8, -8.7], [-10.6, -5.9], [-10.9, -3.3], [-10.5, -0.9], [-9.6, 1.5], [-7.8, 3.6], [-5.4, 4.8], [-2.8, 5.3], [-0.6, 6.9], [2.3, 7.9], [6, 8.8], [8.1, 4.6], [10, 5.3], [12, 5.9], [15.8, 6.8], [20.7, 7.2], [23.4, 7], [24.3, 6], [24, 4.3], [22.6, 2.6], [20.7, 1.2], [17.8, -0.4], [15.2, -1.9], [13.4, -3.9], [11.2, -6.3], [8.3, -8.8], [5.2, -11.2], [2.5, -12.7], [-0.1, -13.4], [-2.5, -13.4], [-4.6, -12.9]]
const HEAD_AT = { x: -11.59, y: -14.2 }
//
// The snout is drawn shorter than painted: from SNOUT_FROM px on, right before the eye, SNOUT_LONG of its length (drawnX). HEAD, LIPS and
// BROW_LOW are in the painting's px, LIP_LINE and all that moves in the mouth in the drawn ones.
//
const SNOUT_FROM = 10
const SNOUT_LONG = 0.84
const HEAD_MIDDLE = { x: 4, y: -1 }
//
// The snout's lower lip line, from the corner of the mouth to its tip.
//
const LIPS = [[8.1, 4.1], [10, 4.9], [12, 5.5], [13.9, 6], [15.8, 6.4], [17.8, 6.7], [20.7, 6.9], [22.6, 6.8], [24, 6.5]]
const LIP_LINE = LIPS.map(([x, y]) => [drawnX(x), y])
//
// The lower jaw is one curved fang: JAW_STEPS points from JAW_ROOT px behind its hinge under the eye, where its round root covers the
// painted cheek, to the snout's tip (JAW_TIP). JAW_ROOT is also half its thickness there; it thins to JAW_TIP_HALF by the JAW_THIN power
// and sags JAW_SAG px in its middle. Turned to the viewer it shows a pair of them, one from each cheek, their roots JAW_ASIDE px off the
// head's middle plane, their tips together.
//
const HINGE = { x: 1.5, y: 3.8 }
const JAW_TIP = { x: 22.1, y: 6.7 }
const JAW_STEPS = 12
const JAW_ROOT = 4.3
const JAW_TIP_HALF = 0.2
const JAW_THIN = 0.9
const JAW_SAG = 2.6
const JAW_ASIDE = 5.5
//
// The head's picture is laid as two nets: UPPER_COLS by UPPER_ROWS over the lips and LIP_RIM px of their dark line, LOWER_COLS by
// LOWER_ROWS of the cheek under them as far as CHEEK_END: the painted chin before it is left out.
// Turned to the viewer the net keeps within the outline (EDGE px off it), a dark skull behind it.
//
const UPPER_COLS = 15
const UPPER_ROWS = 7
const LIP_RIM = 0.3
const LOWER_COLS = 8
const LOWER_ROWS = 4
const CHEEK_END = 6
const EDGE = 0.5
//
// The head turned to the viewer: its side view cut into HEAD_ROW_COUNT level
// slices, each a round one, as long as the outline is there and HEAD_BREADTH
// px to either side in the middle, less towards the crown and the chin
// (HEAD_ROUND: how far from the middle the breadth would be none). What is
// painted on its flank goes round those slices with it, on both flanks, and
// comes forward by up to FACE_FORWARD of the way to the snout, so both its
// eyes look at the viewer. Below TURNED_LEAST (the sine of its heading) only the flank to the viewer is
// drawn. An eye turned away so far that less than
// EYE_SEEN of it would show is not drawn.
//
const HEAD_ROW_COUNT = 18
const HEAD_BREADTH = 9.5
const HEAD_ROUND = 14
const FACE_FORWARD = 0.5
const TURNED_LEAST = 0.02
const EYE_SEEN = 0.3
//
// The antennae's roots stand FEELER_ASIDE px off the head's middle plane and
// their tips FEELER_SPREAD px further.
//
const FEELER_ASIDE = 3
const FEELER_SPREAD = 12
//
// The red mouth fills the gap between the snout and the jaw as far as MOUTH_FILL of them.
//
const MOUTH_FILL = 0.9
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
const TONGUE_ROOT = 9.5
const TONGUE_OVER = 1.7
const TONGUE_STEPS = 10
const TONGUE_LEN = 28
const TONGUE_W = 1.76
const TONGUE_TIP_W = 0.75
const TONGUE_WAVE = 0.42
const TONGUE_RATE = 24
const TONGUE_CURL = 0.5
const TONGUE_DROOP = 0.12
const TONGUE_LEVEL = 0.85
const TONGUE_FORK = 6
const TONGUE_SPREAD = 0.42
const TONGUE_LEAST = 0.05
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
// the jaw; GUM px of each are behind the lip.
//
const UPPER_TEETH = [{ at: 11.6, len: 2.2, w: 1.7 }, { at: 13.6, len: 3, w: 1.8 }, { at: 15.6, len: 2.6, w: 1.7 }, { at: 17.8, len: 5.6, w: 2.4 }, { at: 20, len: 3.4, w: 1.8 }]
const LOWER_TEETH = [{ at: 10.4, len: 2, w: 1.6 }, { at: 12.9, len: 3, w: 1.8 }, { at: 15.4, len: 2.4, w: 1.7 }]
const GUM = 0.6
const TEETH_BARED = 0.27
const TOOTH_TIP_W = 0.2
const TOOTH_LEAN = 0.2
//
// The brow, a net of BROW_COLS by BROW_ROWS from the head's top down to its lower edge (BROW_LOW): in a rage it comes BROW_RAGE px lower, in fright it goes
// BROW_WIDE px up, off the eye.
//
const BROW_LOW = [[-6.4, -11.7], [-4.3, -11.2], [-1.7, -10.3], [0.9, -8.6], [3.5, -7], [6.2, -5.5], [9.1, -3.9], [11.5, -2.4], [15.5, -1.6]]
const BROW_COLS = 12
const BROW_ROWS = 4
const BROW_RAGE = 0.9
const BROW_WIDE = 1.5
//
// The eye (EYE_HALF: half its picture), its pupil an upright slit PUPIL.w by PUPIL.h px whose middle stands off the eye's by PUPIL.x, PUPIL.y as it
// is painted, rolling PUPIL_X, PUPIL_Y px at the most, and the glint that stays. Frightened (inst.eyeWide) the
// eye is EYE_WIDE of itself bigger and its pupil PUPIL_SMALL smaller.
//
const EYE_HALF = 4.1
const PUPIL = { w: 1.59, h: 2.37, x: -0.2, y: 0.4 }
const PUPIL_X = 1.1
const PUPIL_Y = 0.6
const PUPIL_LOOK = 1.1
const EYE_WIDE = 0.4
const PUPIL_SMALL = 0.45
const GLINT = { w: 1.74, h: 1.16, x: -1.93, y: -1.16 }
//
// The antennae grow out of the crown (`at`), `len` px long in FEELER_STEPS
// bits. Each points up and
// forward (`up` rad over the head's axis), bends over on its way
// (`bend` rad) and sweeps about on its own (FEELER_SWEEP rad at `hz`),
// its tip later than its root (FEELER_LAG rad); going for something it lays
// them back by FEELER_RAGE rad and they quiver (FEELER_QUIVER).
//
const FEELERS = [{ at: { x: 6.3, y: -9.8 }, up: 0.92, bend: 1.75, len: 33, hz: 0.43, phase: 1.7, side: -1 }, { at: { x: 0.9, y: -11 }, up: 1.45, bend: 2.1, len: 38, hz: 0.57, phase: 0, side: 1 }]
const FEELER_STEPS = 11
const FEELER_SWEEP = 0.3
const FEELER_LAG = 1.6
const FEELER_RAGE = 0.5
const FEELER_QUIVER = 0.1
const FEELER_QUIVER_HZ = 9
const TAU = Math.PI * 2
const HALF = 0.5
const HEAD_ROWS = rowsOf(HEAD.map(([x, y]) => [drawnX(x), y]))
const SIDE_NETS = netsOf(false)
const TURNED_NETS = netsOf(true)

/**
 * Bakes its picture once per live k.
 * @param {Object} k - Kaplay instance
 * @returns {Promise<boolean>} Whether it is there
 */
export function load(k) {
  return Picture.load(k)
}

/**
 * Creates what the drawing needs: its mesh, batch, colours and scratch points.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Look inst (the predator's `look`)
 */
export function create(k) {
  return {
    k,
    mesh: MeshSink.create(k),
    batch: PolyBatch.create(),
    colors: {
      lit: getRGB(k, FOREST_PAL.predatorLit),
      far: getRGB(k, FOREST_PAL.predatorFar),
      skull: getRGB(k, FOREST_PAL.predatorSkull),
      contour: getRGB(k, FOREST_PAL.predatorContour),
      tooth: getRGB(k, FOREST_PAL.predatorTooth),
      tongue: getRGB(k, FOREST_PAL.predatorTongue),
      mouth: getRGB(k, FOREST_PAL.predatorMouth)
    },
    links: [],
    leg: newPoints(LEG_STATIONS),
    tail: newPoints(TAIL_STEPS),
    lips: newPoints(JAW_STEPS),
    jaw: newPoints(JAW_STEPS),
    tooth: newPoints(2),
    tongue: newPoints(TONGUE_STEPS),
    fork: newPoints(2),
    feeler: newPoints(FEELER_STEPS),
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
  MeshSink.clear(inst.look.mesh)
  PolyBatch.reset(inst.look.batch)
  drawRuns(inst)
  drawHead(inst)
  flushMesh(inst)
}

/**
 * Where what it has in its mouth is: between its jaws, near their tips.
 * @param {Object} inst - Predator inst
 * @param {{x: number, y: number}} out - Written: world point
 */
export function mouthAt(inst, out) {
  const { reach, shut } = jawLine(inst)
  const angle = shut + jawDrop(inst) * HALF
  headPoint(inst, HINGE.x + Math.cos(angle) * reach * MORSEL_AT, HINGE.y + Math.sin(angle) * reach * MORSEL_AT, out)
}
//
// What is laid on the mesh so far goes to the screen. Over the lake nothing of it shows under the water: its legs and belly are
// cut off at the surface there, so they never stick out over the lake's bed
// or the soil of its banks.
//
function flushMesh(inst) {
  const { mesh, k } = inst.look
  const tex = Picture.textureOf(k)
  inst.overLake && MeshSink.cutBelow(mesh, inst.water.surfaceY + WATER_CUT_SINK, inst.water.x1, inst.water.x2)
  tex && MeshSink.onDraw(mesh, tex)
  MeshSink.clear(mesh)
}
function flushBatch(inst) {
  const { batch, k } = inst.look
  inst.overLake && PolyBatch.clampBelow(batch, inst.water.surfaceY + WATER_CUT_SINK, inst.water.x1, inst.water.x2)
  PolyBatch.flush(batch, k, 1)
}
//
// A bite of what it eats is a picture: its teeth and jaw come over it.
//
function drawMorsel(inst) {
  const { at } = inst.look
  flushBatch(inst)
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
// legs, its belly, its near legs, its plates — before the next one over it. What it lies round (drawAmid) comes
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
    for (let i = from; i >= to; i--) drawBelly(inst, i)
    drawLegs(inst, to, from, true)
    for (let i = from; i >= to; i--) drawPlate(inst, i)
    from = to - 1
  }
  isAmidDrawn || drawAmid(inst)
}
//
// What it lies round is a picture: the body so far goes to the screen before it.
//
function drawAmid(inst) {
  flushMesh(inst)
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
// The belly from a segment to the one in front (see BELLY).
//
function drawBelly(inst, i) {
  const { segments } = inst
  const seg = segments[i]
  const front = segments[i - 1]
  const segLow = i === segments.length - 1 ? BELLY.tail : BELLY.bottom
  const frontLow = i === 1 ? BELLY.head : BELLY.bottom
  const isRear = seg.x <= front.x
  isRear ? bellyEnd(inst, i, -1, segLow) : bellyEnd(inst, i - 1, -1, frontLow)
  isRear ? bellyEnd(inst, i - 1, 1, frontLow) : bellyEnd(inst, i, 1, segLow)
  joinPairs(inst, 1)
}
//
// Its left (side -1) or right end at a segment: the two edges of the rounded corner there, from the left on, across the body as it lies.
//
function bellyEnd(inst, i, side, depth) {
  const { segments, look } = inst
  const seg = segments[i]
  const r = seg.radius
  const half = Math.max(0, Math.sin(seg.yaw)) * r * BELLY.half
  const tilt = bellyTilt(inst, i)
  const sin = Math.sin(tilt) * wayOf(seg)
  const cos = Math.cos(tilt)
  const { belly } = Picture.TILES
  for (let n = 0; n < 2; n++) {
    const isOuter = (n === 0) === (side < 0)
    const x = seg.x + half * side * (isOuter ? 1 : BELLY.straight)
    const low = r * depth - (isOuter ? half * BELLY.round : 0)
    const u = side < 0 ? n * BELLY.round : 1 - (1 - n) * BELLY.round
    addVertex(inst, belly, u, 0, x - sin * r * BELLY.top, seg.y + cos * r * BELLY.top, look.colors.lit)
    addVertex(inst, belly, u, 1, x - sin * low, seg.y + cos * low, look.colors.lit)
  }
  joinPairs(inst, 0)
}
//
// How steep the body lies at a segment, between the ones before and behind it.
//
function bellyTilt(inst, i) {
  const { segments } = inst
  const last = segments.length - 1
  const behind = segments[Math.min(last, i + 1)]
  const ahead = segments[Math.max(0, i - 1)]
  return pitchOf(behind, ahead) * Math.abs(Math.cos(segments[i].yaw))
}
//
// A segment's thorn and its back plate over the thorn's root, turned along the body, mirrored as the body goes, lifted in
// a rage.
//
function drawPlate(inst, i) {
  const seg = inst.segments[i]
  const front = inst.segments[i - 1]
  const [rear, fore] = i === 1 ? [inst.segments[2], seg] : [seg, front]
  const way = inst.look.links[i]
  const turned = Math.cos(seg.yaw)
  const aside = Math.sin(seg.yaw)
  const r = seg.radius
  const long = Math.min(Math.max(Math.hypot(fore.x - rear.x, heightStep(rear, fore)), 1), r * PLATE_MOST)
  const half = r * BALL_HALF
  const angle = (pitchOf(rear, front) + PLATE_LIFT_REST + PLATE_LIFT * inst.anger) * turned
  const { balls } = Picture.TILES
  const x1 = mix(PLATE.back * long, -half, aside)
  const x2 = mix(PLATE.front * long, half, aside)
  i >= THORN_FROM && drawThorn(inst, i, x1, x2, angle)
  const ball = i < THORN_FROM ? balls[0] : balls[1 + i % (balls.length - 1)]
  drawTile(inst, ball, seg.x, seg.y, x1, PLATE.top * r, x2, PLATE.bottom * r, way, angle, inst.look.colors.lit)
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
// The thorn on a segment's plate (see THORNS), that reaches from x1 to x2 along the body and is turned by `angle`; its root is
// under the plate, drawn after it.
//
function drawThorn(inst, i, x1, x2, angle) {
  const seg = inst.segments[i]
  const way = inst.look.links[i]
  const r = seg.radius
  const n = i % THORNS.length
  const { x, y, size } = THORNS[n]
  const tile = Picture.TILES.thorns[n]
  const scale = r / size * (1 + THORN_GROW * inst.anger)
  const turned = Math.max(THORN_THIN, Math.abs(Math.cos(seg.yaw)))
  const wide = tile.w * Picture.SHEET.w * scale * turned
  const high = tile.h * Picture.SHEET.h * scale
  const rootX = ((x1 + x2) * HALF + (x2 - x1) * HALF * Math.sin(THORN_AT)) * way
  const rootY = ((PLATE.top + PLATE.bottom) * HALF - (PLATE.bottom - PLATE.top) * HALF * Math.cos(THORN_AT) + THORN_SUNK) * r
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  drawTile(inst, tile, seg.x + rootX * cos - rootY * sin, seg.y + rootX * sin + rootY * cos, -wide * x, -high * y, wide * (1 - x), high * (1 - y), way, angle, inst.look.colors.lit, high * THORN_RAGE * inst.anger * turned)
}
//
// A leg from its hip to its claw (see LEG_STATIONS); under the water line it is
// hidden by the lake.
//
function drawLeg(inst, limb, near) {
  const { colors, leg, links } = inst.look
  const scale = limb.reach * inst.stretch
  const foot = reachableFoot(inst, limb, (THIGH + SHIN) * scale * LEG_MOST_REACH)
  const { kneeX, kneeY } = kneeOf(inst, limb, foot, scale)
  const clipY = waterLineY(inst, limb.hipX)
  const { hipX, hipY } = limb
  if (hipY > clipY) return
  const dx = foot.x - kneeX
  const dy = foot.y - kneeY
  const bow = ANKLE_BOW * (Math.sign(kneeX - hipX) || 1) * Math.abs(dy) / (Math.hypot(dx, dy) || 1)
  const ankleX = kneeX + dx * ANKLE_AT + bow
  const ankleY = kneeY + dy * ANKLE_AT
  const fromX = mix(hipX, kneeX, KNEE_FROM)
  const fromY = mix(hipY, kneeY, KNEE_FROM)
  const toX = mix(kneeX, ankleX, KNEE_TO)
  const toY = mix(kneeY, ankleY, KNEE_TO)
  setStation(leg[0], hipX, hipY, 0)
  setStation(leg[1], mix(hipX, kneeX, HALF), mix(hipY, kneeY, HALF), KNEE_AT * HALF)
  setStation(leg[2], fromX, fromY, KNEE_AT * KNEE_FROM)
  setStation(leg[3], (kneeX + (fromX + toX) * HALF) * HALF, (kneeY + (fromY + toY) * HALF) * HALF, KNEE_AT)
  setStation(leg[4], toX, toY, mix(KNEE_AT, ANKLE_U, KNEE_TO))
  setStation(leg[5], ankleX, ankleY, ANKLE_U)
  setStation(leg[6], mix(ankleX, foot.x, HALF), mix(ankleY, foot.y, HALF), mix(ANKLE_U, 1, HALF))
  setStation(leg[7], foot.x, foot.y, 1)
  for (let n = 0; n < LEG_STATIONS; n++) leg[n].y = Math.min(leg[n].y, clipY)
  const { legs } = Picture.TILES
  drawStrip(inst, legs[limb.seg % legs.length], leg, limb.size, links[limb.seg], near ? colors.lit : colors.far)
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
  const { colors, tail, links } = inst.look
  const last = inst.segments.length - 1
  const end = inst.segments[last]
  const pitch = pitchOf(end, inst.segments[last - 1])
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
      setStation(tail[m], end.x + tx * along + px * spread, end.y - end.radius * TAIL_OVER + ty * along + tx * spread, u)
    }
    drawStrip(inst, Picture.TILES.tails[side * tx > 0 ? 1 : 0], tail, TAIL_SIZE, links[last], colors.lit)
  }
}
//
// The head, turned with its pitch: the far antenna behind it, the open mouth with
// its tongue and teeth, the head itself, the jaw, the eye under its brow, the near
// antenna.
//
function drawHead(inst) {
  drawFeeler(inst, 0)
  if (Math.sin(inst.segments[0].yaw) > TURNED_LEAST) {
    isFarJawSeen(inst) || drawJaw(inst, -wayOf(inst.segments[0]))
    drawSkull(inst, RIM, inst.look.colors.contour)
    drawSkull(inst, 0, inst.look.colors.skull)
  }
  const isOpen = jawDrop(inst) > OPEN_LEAST
  const isTasting = inst.tongue > TONGUE_LEAST && inst.mouthful <= 0
  if (isOpen || isTasting || inst.mouthful > 0) {
    flushMesh(inst)
    isOpen && drawMouth(inst)
    isTasting && drawTongue(inst)
    inst.mouthful > 0 && drawMorsel(inst)
    isOpen && drawTeeth(inst)
    flushBatch(inst)
  }
  drawFace(inst)
  drawFeeler(inst, 1)
}
//
// The head from its side, or as it is turned to the viewer (see HEAD_ROW_COUNT): what each of its flanks shows, the one away from the viewer first.
//
function drawFace(inst) {
  const near = wayOf(inst.segments[0])
  const isTurned = Math.sin(inst.segments[0].yaw) > TURNED_LEAST
  const nets = isTurned ? TURNED_NETS : SIDE_NETS
  isTurned && drawFlank(inst, nets, -near)
  drawFlank(inst, nets, near)
  isFarJawSeen(inst) && drawJaw(inst, -near)
  drawJaw(inst, near)
  isTurned && drawGaze(inst, nets, -near)
  drawGaze(inst, nets, near)
}
function drawFlank(inst, { upper, lower }, flank) {
  drawNet(inst, lower, flank, 0)
  drawNet(inst, upper, flank, 0)
}
function drawGaze(inst, { brow }, flank) {
  inst.eyes[0] && drawEye(inst, inst.eyes[0], flank)
  drawNet(inst, brow, flank, BROW_RAGE * inst.anger - BROW_WIDE * inst.eyeWide)
}
//
// The head's slices as they show from its heading, `rim` px bigger all round; with its mouth open only those over the lips.
//
function drawSkull(inst, rim, color) {
  const { at, mesh } = inst.look
  const { yaw } = inst.segments[0]
  const low = jawDrop(inst) > OPEN_LEAST ? LIPS[LIPS.length - 1][1] : HEAD_ROWS[HEAD_ROW_COUNT - 1].y
  for (let i = 0; i < HEAD_ROW_COUNT && HEAD_ROWS[i].y <= low; i++) {
    const row = HEAD_ROWS[i]
    const wide = sliceWidth(row, yaw) + rim
    const middle = row.middle * Math.cos(yaw)
    const y = row.y + (i === 0 ? -rim : i === HEAD_ROW_COUNT - 1 ? rim : 0)
    for (let side = -1; side <= 1; side += 2) {
      tiltedPoint(inst, middle + wide * side, y, at)
      addVertex(inst, Picture.TILES.white, HALF, HALF, at.x, at.y, color)
    }
    i && joinQuad(mesh, mesh.count - 4, mesh.count - 3, mesh.count - 2, mesh.count - 1)
  }
}
//
// A net of the head's side laid on one of its flanks (1 the viewer's as it
// goes right), `raise` px lower.
//
function drawNet(inst, net, flank, raise) {
  const { at, colors, mesh } = inst.look
  const { yaw } = inst.segments[0]
  const { points, cols, rows, tile } = net
  const first = mesh.count
  for (let n = 0; n < points.length; n++) {
    const { x, y, u, v } = points[n]
    tiltedPoint(inst, flankX(x, y, flank, yaw), y + raise, at)
    addVertex(inst, tile, u, v, at.x, at.y, colors.lit)
  }
  for (let row = 1; row < rows; row++) {
    for (let col = 1; col < cols; col++) joinQuad(mesh, first + (row - 1) * cols + col - 1, first + (row - 1) * cols + col, first + row * cols + col - 1, first + row * cols + col)
  }
}
//
// Where a point of the head's side lies across the head as it is turned now:
// on its slice it stands at an angle round from the snout, the slice is
// turned with the head, and what has gone round out of sight stays at the
// slice's edge. The picture's clear margin past the outline stays past it.
// Headed straight left its sine may come out a hair under 0: taken as 0, or
// the whole side would fold into a line.
//
function flankX(x, y, flank, yaw) {
  const row = rowAt(y)
  const angle = angleOnSlice(row, x, flank, yaw)
  const past = Math.max(0, Math.abs(x - row.middle) - row.half) * Math.sign(x - row.middle) * Math.cos(yaw)
  return row.middle * Math.cos(yaw) + sliceWidth(row, yaw) * Math.cos(angle) + (angle > 0 && angle < Math.PI || Math.sin(yaw) <= TURNED_LEAST ? past : 0)
}
function angleOnSlice(row, x, flank, yaw) {
  const aside = Math.max(0, Math.sin(yaw))
  const side = Math.acos(Math.max(-1, Math.min(1, (x - row.middle) / row.half)))
  const round = side * (1 - FACE_FORWARD * aside * (1 - side / Math.PI))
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
// A point `across` and `down` px of its frame from the head's centre as it shows, drawn in to the
// nape (see HEAD_SIZE) and turned with the pitch.
//
function tiltedPoint(inst, across, down, out) {
  const head = inst.segments[0]
  const turned = Math.cos(head.yaw)
  const pitch = inst.headPitch * turned
  const c = Math.cos(pitch)
  const s = Math.sin(pitch)
  const px = mix(NAPE.x * turned, across, HEAD_SIZE)
  const py = mix(NAPE.y, down, HEAD_SIZE)
  out.x = head.x + px * c - py * s
  out.y = head.y + px * s + py * c
}
//
// How far the jaw is dropped now (rad): hissing or biting, and working it.
//
function jawDrop(inst) {
  return Math.min(JAW_OPEN, inst.mouth * JAW_OPEN + inst.gnash * GNASH_OPEN)
}
//
// Which way the jaw points now (cos and sin, under the head's axis), how far it lies under it when `shut` (rad) and how
// long it is: from the hinge to the snout's tip.
//
function jawLine(inst) {
  const x = JAW_TIP.x - HINGE.x
  const y = JAW_TIP.y - HINGE.y
  const shut = Math.atan2(y, x)
  const angle = shut + jawDrop(inst)
  return { cos: Math.cos(angle), sin: Math.sin(angle), reach: Math.hypot(x, y), shut }
}
//
// A point of the jaw's own frame in the world: `along` px from its hinge to its
// tip, `over` px up off that line.
//
function jawPoint(inst, { cos, sin }, along, over, out, aside = 0) {
  headPoint(inst, HINGE.x + cos * along + sin * over, HINGE.y + sin * along - cos * over, out, aside)
}
//
// How far the jaw's middle hangs under that line `along` px from its hinge, and how far its top edge is over it.
//
function jawSag(along, reach) {
  return JAW_SAG * Math.sin(Math.max(0, along) / reach * Math.PI)
}
function jawTop(along, reach) {
  const left = 1 - along / reach
  return JAW_ROOT * left ** JAW_THIN + JAW_TIP_HALF * (1 - left) - jawSag(along, reach)
}
//
// Whether the cheek away from the viewer has come round far enough to show its fang's root; till then that fang is behind the head.
//
function isFarJawSeen(inst) {
  const { yaw } = inst.segments[0]
  const angle = angleOnSlice(rowAt(HINGE.y), HINGE.x, -wayOf(inst.segments[0]), yaw)
  return angle > 0 && angle < Math.PI
}
//
// The jaw's fang on one flank where it is now (see JAW_STEPS).
//
function drawJaw(inst, flank) {
  const { colors, jaw } = inst.look
  const line = jawLine(inst)
  for (let m = 0; m < JAW_STEPS; m++) {
    const u = m / (JAW_STEPS - 1)
    const along = mix(-JAW_ROOT, line.reach, u)
    jawPoint(inst, line, along, -jawSag(along, line.reach), jaw[m], flank * JAW_ASIDE * (1 - u))
    jaw[m].u = u
  }
  drawStrip(inst, Picture.TILES.jaw, jaw, HEAD_SIZE, wayOf(inst.segments[0]), colors.lit)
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
// The red mouth between the snout and the jaw, both of which come over its edges.
//
function drawMouth(inst) {
  const { batch, colors, jaw, lips } = inst.look
  const line = jawLine(inst)
  for (let m = 0; m < JAW_STEPS; m++) {
    const u = m / (JAW_STEPS - 1) * MOUTH_FILL
    const x = mix(HINGE.x, JAW_TIP.x, u)
    headPoint(inst, x, heightAt(LIP_LINE, x) - GUM, lips[m])
    jawPoint(inst, line, line.reach * u, -jawSag(line.reach * u, line.reach), jaw[m])
  }
  for (let m = 1; m < JAW_STEPS; m++) PolyBatch.addQuad(batch, lips[m - 1].x, lips[m - 1].y, lips[m].x, lips[m].y, jaw[m].x, jaw[m].y, jaw[m - 1].x, jaw[m - 1].y, colors.mouth)
}
//
// Its teeth (see UPPER_TEETH): the upper ones point down from the snout, the
// lower ones up from the jaw.
//
function drawTeeth(inst) {
  const bared = Math.min(1, jawDrop(inst) / TEETH_BARED)
  const { cos, sin, reach } = jawLine(inst)
  UPPER_TEETH.forEach(({ at, len, w }) => drawTooth(inst, at, heightAt(LIP_LINE, at) - GUM, -TOOTH_LEAN * len * bared, len * bared, w))
  LOWER_TEETH.forEach(({ at, len, w }) => {
    const gum = jawTop(at, reach) - GUM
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
  PolyBatch.addTaperedRibbon(batch, tooth, w * HEAD_SIZE + RIM, TOOTH_TIP_W + RIM, colors.contour, false)
  PolyBatch.addTaperedRibbon(batch, tooth, w * HEAD_SIZE, TOOTH_TIP_W, colors.tooth, false)
}
//
// An eye on one flank of the head: narrower the further it has gone round, its slit upright.
//
function drawEye(inst, eye, flank) {
  const { at, colors } = inst.look
  const { eye: ball, pupil, glint } = Picture.TILES
  const head = inst.segments[0]
  const { yaw } = head
  const turned = Math.cos(yaw)
  const seen = Math.sin(yaw) > TURNED_LEAST ? Math.sin(angleOnSlice(rowAt(eye.oy), eye.ox, flank, yaw)) : 1
  if (seen < EYE_SEEN) return
  const way = flank
  const angle = inst.headPitch * turned
  const wide = HEAD_SIZE * (1 + EYE_WIDE * inst.eyeWide)
  const small = HEAD_SIZE * (1 - PUPIL_SMALL * inst.eyeWide)
  const x = flankX(eye.ox, eye.oy, flank, yaw)
  tiltedPoint(inst, x, eye.oy, at)
  drawTile(inst, ball, at.x, at.y, -EYE_HALF * wide * seen, -EYE_HALF * wide, EYE_HALF * wide * seen, EYE_HALF * wide, way, angle, colors.lit)
  tiltedPoint(inst, x + (PUPIL.x + clampLook(eye.px) * PUPIL_X) * turned, eye.oy + PUPIL.y + clampLook(eye.py) * PUPIL_Y, at)
  drawTile(inst, pupil, at.x, at.y, -PUPIL.w * small * seen, -PUPIL.h * small, PUPIL.w * small * seen, PUPIL.h * small, way, angle, colors.lit)
  tiltedPoint(inst, x + GLINT.x * way * seen, eye.oy + GLINT.y, at)
  drawTile(inst, glint, at.x, at.y, -GLINT.w * HEAD_SIZE * seen, -GLINT.h * HEAD_SIZE, GLINT.w * HEAD_SIZE * seen, GLINT.h * HEAD_SIZE, way, angle, colors.lit)
}
//
// One antenna (see FEELERS).
//
function drawFeeler(inst, which) {
  const { colors, feeler: pts } = inst.look
  const feeler = FEELERS[which]
  const t = inst.k.time()
  const bit = feeler.len / (FEELER_STEPS - 1)
  const rage = inst.anger
  let { x, y } = feeler.at
  for (let m = 0; m < FEELER_STEPS; m++) {
    const u = m / (FEELER_STEPS - 1)
    headPoint(inst, x, y, pts[m], feeler.side * (FEELER_ASIDE + FEELER_SPREAD * u))
    pts[m].u = u
    const sweep = FEELER_SWEEP * Math.sin(t * feeler.hz * TAU + feeler.phase - u * FEELER_LAG)
    const quiver = FEELER_QUIVER * rage * u * Math.sin(t * FEELER_QUIVER_HZ * TAU + feeler.phase)
    const angle = -feeler.up - FEELER_RAGE * rage + feeler.bend * u + sweep + quiver
    x += Math.cos(angle) * bit
    y += Math.sin(angle) * bit
  }
  drawStrip(inst, Picture.TILES.feelers[feeler.side > 0 ? 0 : 1], pts, HEAD_SIZE, wayOf(inst.segments[0]), colors.lit)
}
//
// A part of the picture in a box round a point (px forward and down from it), mirrored as its owner goes (`way`) and turned; its top
// leans `lean` px forward.
//
function drawTile(inst, tile, x, y, x1, y1, x2, y2, way, angle, color, lean = 0) {
  const { mesh } = inst.look
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const n = mesh.count
  for (let c = 0; c < 4; c++) {
    const u = c % 2
    const v = c >> 1
    const px = ((u ? x2 : x1) + (v ? 0 : lean)) * way
    const py = v ? y2 : y1
    addVertex(inst, tile, u, v, x + px * cos - py * sin, y + px * sin + py * cos, color)
  }
  joinQuad(mesh, n, n + 1, n + 2, n + 3)
}
//
// A straight strip of the picture laid along a bent line of stations ({ x, y, u: how far along the strip }), `size` times as wide as painted.
//
function drawStrip(inst, tile, line, size, way, color) {
  const half = tile.h * Picture.SHEET.h / Picture.UNIT * HALF * size * way
  const last = line.length - 1
  for (let m = 0; m <= last; m++) {
    const a = line[Math.max(0, m - 1)]
    const b = line[Math.min(last, m + 1)]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const over = half / (Math.hypot(dx, dy) || 1)
    const { x, y, u } = line[m]
    addVertex(inst, tile, u, 0, x + dy * over, y - dx * over, color)
    addVertex(inst, tile, u, 1, x - dy * over, y + dx * over, color)
    m && joinPairs(inst, 0)
  }
}
//
// The quad between the mesh's last two pairs of vertices, or two pairs `back` pairs before them.
//
function joinPairs(inst, back) {
  const { mesh } = inst.look
  const n = mesh.count - 4 - back * 2
  joinQuad(mesh, n, n + 1, n + 2, n + 3)
}
function joinQuad(mesh, a, b, c, d) {
  MeshSink.addTriangle(mesh, a, b, c)
  MeshSink.addTriangle(mesh, b, d, c)
}
function addVertex(inst, tile, u, v, x, y, color) {
  const { mesh } = inst.look
  const n = MeshSink.addBlank(mesh, color, 1)
  mesh.pts[n].x = x
  mesh.pts[n].y = y
  mesh.uv[n].x = tile.x + tile.w * u
  mesh.uv[n].y = tile.y + tile.h * v
}
function mix(a, b, share) {
  return a + (b - a) * share
}
function setStation(pt, x, y, u) {
  setPoint(pt, x, y)
  pt.u = u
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
// A side view's level slices from its top to its bottom (see
// HEAD_ROW_COUNT): each one's height, middle, half its length and breadth.
//
function rowsOf(outline) {
  const top = Math.min(...outline.map(([, y]) => y))
  const bottom = Math.max(...outline.map(([, y]) => y))
  return Array.from({ length: HEAD_ROW_COUNT }, (_, i) => {
    const y = Math.min(bottom, top + (bottom - top) * i / (HEAD_ROW_COUNT - 1))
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
// The nets the head's picture is laid by (see UPPER_COLS): over its lips, the cheek under them, and the brow's; within the outline if it is `isTurned`.
//
function netsOf(isTurned) {
  const { wide, high } = headSize()
  const x1 = isTurned ? Math.min(...HEAD.map(([x]) => x)) + EDGE : HEAD_AT.x
  const x2 = isTurned ? Math.max(...HEAD.map(([x]) => x)) - EDGE : HEAD_AT.x + wide
  const top = isTurned ? x => edgeAt(x, -1) + EDGE : () => HEAD_AT.y
  const bottom = isTurned ? x => edgeAt(x, 1) - EDGE : () => HEAD_AT.y + high
  const browEnd = BROW_LOW.length - 1
  return {
    upper: netOf(Picture.TILES.head, UPPER_COLS, UPPER_ROWS, x1, x2, top, lipAt),
    lower: netOf(Picture.TILES.head, LOWER_COLS, LOWER_ROWS, x1, CHEEK_END, lipAt, bottom),
    brow: netOf(Picture.TILES.brow, BROW_COLS, BROW_ROWS, isTurned ? BROW_LOW[0][0] : HEAD_AT.x, isTurned ? BROW_LOW[browEnd][0] : HEAD_AT.x + wide, top, isTurned ? x => heightAt(BROW_LOW, x) : bottom)
  }
}
//
// One net between two lines: each point's place in the head's frame and on the picture.
//
function netOf(tile, cols, rows, x1, x2, topAt, lowAt) {
  const { wide, high } = headSize()
  const points = []
  for (let row = 0; row < rows; row++) {
    const down = row / (rows - 1)
    for (let col = 0; col < cols; col++) {
      const x = mix(x1, x2, col / (cols - 1))
      const y = mix(topAt(x), lowAt(x), down)
      points.push({ x: drawnX(x), y, u: (x - HEAD_AT.x) / wide, v: (y - HEAD_AT.y) / high })
    }
  }
  return { points, rows, cols, tile }
}
//
// The head's outline over a place along it: its top (side -1) or its bottom (1).
//
function edgeAt(x, side) {
  const ys = HEAD.flatMap(([ax, ay], n) => crossingX([ay, ax], [HEAD[(n + 1) % HEAD.length][1], HEAD[(n + 1) % HEAD.length][0]], x))
  return side < 0 ? Math.min(...ys) : Math.max(...ys)
}
function drawnX(x) {
  return x > SNOUT_FROM ? SNOUT_FROM + (x - SNOUT_FROM) * SNOUT_LONG : x
}
function lipAt(x) {
  return heightAt(LIPS, x) + LIP_RIM
}
function headSize() {
  const { w, h } = Picture.TILES.head
  return { wide: w * Picture.SHEET.w / Picture.UNIT, high: h * Picture.SHEET.h / Picture.UNIT }
}
//
// How low a line of points, left to right, is at a place along the head (level on past its ends).
//
function heightAt(line, x) {
  const next = line.findIndex(([at]) => at >= x)
  if (next <= 0) return line[next < 0 ? line.length - 1 : 0][1]
  const [x1, y1] = line[next - 1]
  const [x2, y2] = line[next]
  return mix(y1, y2, (x - x1) / (x2 - x1))
}
