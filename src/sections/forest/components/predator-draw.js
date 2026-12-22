import { getRGB } from '../../../utils/helper.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { FOREST_PAL } from '../utils/forest-palette.js'
import { footGround, footNow, solveLeg } from './predator-ik.js'
//
// How the centipede looks: a scolopendra seen from the side. Every segment
// carries a rounded back plate that lies over the front of the one behind
// it, lit along its top, over a pale flank with a breathing hole on every
// other segment; slender amber legs end in dark claws, the last pair
// trails behind as the tail, two jointed antennae feel about in front of a
// red-brown head with one big eye and a pair of poison claws under it.
// All of it goes into one batch.
//
// The body is drawn by its runs (see drawRuns): turning round it lies
// folded over itself, and the part the head leads is in front of the part
// still going the other way, whole — with its legs and plates —, the tail
// at the very back.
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
export const SNOUT_REACH = 7
export const SNOUT_DROP = 2.4
//
// The poison claws are the lower jaw: they lie JAW_REST rad under the head's
// axis when shut and swing JAW_OPEN rad lower at full open.
//
export const JAW_REST = 0.04
export const JAW_OPEN = 0.95
//
// A link between two segments counts as going one way or the other only past
// this many px of X: an upright one goes with the run it hangs on.
//
const RUN_LEAST = 1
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
// The tail: the last pair of legs trailing back, TAIL_W px at the root down
// to TAIL_TIP_W, spread TAIL_OPEN px and curling in over TAIL_CURL of a half
// wave; now and then the two snap shut (inst.tailShut).
//
const TAIL_STEPS = 7
const TAIL_W = 3.8
const TAIL_TIP_W = 0.3
const TAIL_OPEN = 8
const TAIL_CURL = 0.72
const TAIL_ROOT = 0.35
const TAIL_CLAW_FROM = 4
//
// The head in its own frame (px forward, px down from its middle): the
// shield's outline and the light on it.
//
const HEAD = [[-10.5, -2], [-8, -7], [-2, -9.4], [5, -8.6], [11, -5.4], [16, -1], [18.2, 2.6], [15.6, 5], [8, 6.2], [0, 7.2], [-7, 6.4], [-10.5, 3]]
const HEAD_LIGHT = [[-7, -5.4], [-1.5, -7.8], [5, -7], [10.5, -4], [13.5, -1], [8, -2.6], [0, -4]]
const HEAD_MIDDLE = { x: 3, y: -1 }
//
// A poison claw: a ribbon JAW_STEPS points long from its hinge, JAW_W px
// thick there and pointed, sagging JAW_SAG px in its middle, the last points
// from JAW_CLAW_FROM on dark. The far one is set off by JAW_FAR and
// JAW_FAR_LONG as long. The red mouth fills MOUTH_FILL of the gap over it.
//
const HINGE = { x: 2, y: 4.4 }
const JAW_STEPS = 6
const JAW_W = 4.6
const JAW_TIP_W = 0.4
const JAW_SAG = 2.6
const JAW_CLAW_FROM = 3
const JAW_FAR = { x: 2.6, y: -0.8 }
const JAW_FAR_LONG = 0.86
const MOUTH_FILL = 0.76
const OPEN_LEAST = 0.02
//
// Two fangs of the upper jaw, seen only as the mouth is open (length,
// thickness, how far back from the snout's tip).
//
const FANGS = [{ len: 3.8, w: 1.5, back: 5.4 }, { len: 5.6, w: 2, back: 2.4 }]
const FANG_TIP_W = 0.3
const FANG_SLANT = 0.25
//
// The eye: a ball EYE_R px round in its lid (LID_R), its pupil an upright
// slit rolling PUPIL_X, PUPIL_Y px at the most.
//
const EYE_R = 4.4
const LID_R = 5.7
const PUPIL_R = { x: 1.15, y: 3 }
const PUPIL_X = 1.4
const PUPIL_Y = 0.8
const PUPIL_LOOK = 1.1
const GLINT_R = 0.8
const GLINT = { x: 1.3, y: -1.5 }
//
// The antennae grow out of FEELER_AT, FEELER_LEN px long in FEELER_STEPS
// jointed bits, from FEELER_W px down to FEELER_TIP_W. Each points up and
// forward (`up` rad over the head's axis), bends over on its way
// (FEELER_BEND rad) and sweeps about on its own (FEELER_SWEEP rad at `hz`),
// its tip later than its root (FEELER_LAG rad); going for something it lays
// them back by FEELER_RAGE rad and they quiver (FEELER_QUIVER).
//
const FEELERS = [{ up: 0.35, hz: 0.43, phase: 1.7 }, { up: 0.75, hz: 0.57, phase: 0 }]
const FEELER_AT = { x: 14, y: -3.4 }
const FEELER_LEN = 27
const FEELER_STEPS = 9
const FEELER_W = 2.3
const FEELER_TIP_W = 0.6
const FEELER_BEND = 0.85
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
const HEAD_RIM = HEAD.map(grownHeadPoint)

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
      head: getRGB(k, FOREST_PAL.predatorHead),
      headLight: getRGB(k, FOREST_PAL.predatorHeadLight),
      claw: getRGB(k, FOREST_PAL.predatorClaw),
      eye: getRGB(k, FOREST_PAL.predatorEye),
      pupil: getRGB(k, FOREST_PAL.predatorPupil),
      mouth: getRGB(k, FOREST_PAL.predatorMouth)
    },
    links: [],
    leg: newPoints(4),
    claw: newPoints(2),
    tail: newPoints(TAIL_STEPS),
    tailClaw: newPoints(TAIL_STEPS - TAIL_CLAW_FROM),
    jaw: newPoints(JAW_STEPS),
    jawClaw: newPoints(JAW_STEPS - JAW_CLAW_FROM),
    fang: newPoints(2),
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
  if (!isInView(inst)) return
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
function isInView(inst) {
  const k = inst.k
  const scale = k.getCamScale()
  const half = k.width() * HALF / (scale.x || 1) + VIEW_PAD
  const x = k.getCamPos().x
  return inst.segments.some(seg => Math.abs(seg.x - x) < half)
}
//
// The body from its tail to its head, run by run: a run is a stretch of
// segments all going the same way (see RUN_LEAST), drawn whole — its far
// legs, its body, its near legs — before the next one over it.
//
function drawRuns(inst) {
  const last = inst.segments.length - 1
  const links = linksOf(inst)
  let from = last
  while (from > 0) {
    let to = from
    while (to > 1 && links[to - 1] === links[from]) to--
    from === last && drawTail(inst)
    drawLegs(inst, to, from, false)
    drawBody(inst, to, from)
    drawLegs(inst, to, from, true)
    from = to - 1
  }
}
//
// Which way each segment goes to the one in front of it (1 right, -1 left);
// an upright link goes as the one before it does.
//
function linksOf(inst) {
  const { segments, look } = inst
  let way = inst.dir
  for (let i = 1; i < segments.length; i++) {
    const dx = segments[i - 1].x - segments[i].x
    Math.abs(dx) > RUN_LEAST && (way = Math.sign(dx))
    look.links[i] = way
  }
  return look.links
}
function drawLegs(inst, to, from, near) {
  const legs = inst.legs
  for (let i = 0; i < legs.length; i++) {
    const limb = legs[i]
    limb.seg >= to && limb.seg <= from && (limb.side === NEAR_SIDE) === near && drawLeg(inst, limb, near)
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
    i % 2 && PolyBatch.addDisc(batch, seg.x, seg.y + seg.radius * HOLE_DOWN, HOLE_R, colors.flankShade)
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
  const { batch, colors, links } = inst.look
  const seg = inst.segments[i]
  const front = inst.segments[i - 1]
  const way = links[i]
  const dx = front.x - seg.x
  const dy = front.y - seg.y
  const long = Math.max(Math.hypot(dx, dy), 1)
  const lift = (PLATE_LIFT_REST + PLATE_LIFT * inst.anger) * way
  const angle = Math.atan2(dy, dx * way) * way + lift
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const sx = long * way
  const sy = seg.radius
  const rimX = sx + RIM * way
  const shiftX = -PLATE_EDGE * way * cos
  const shiftY = -PLATE_EDGE * way * sin
  PolyBatch.addShape(batch, PLATE, PLATE_FAN, seg.x + shiftX, seg.y + shiftY, rimX, sy + RIM, cos, sin, colors.contour)
  PolyBatch.addShape(batch, PLATE, PLATE_FAN, seg.x + shiftX, seg.y + shiftY, sx, sy, cos, sin, colors.backShade)
  PolyBatch.addShape(batch, PLATE, PLATE_FAN, seg.x, seg.y, sx, sy, cos, sin, colors.back)
  PolyBatch.addShape(batch, PLATE_LIGHT, PLATE_LIGHT_FAN, seg.x, seg.y, sx, sy, cos, sin, colors.backLight)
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
  PolyBatch.addTaperedRibbon(batch, leg, LEG_W + RIM * 2, LEG_TIP_W + RIM, colors.contour, false)
  PolyBatch.addDisc(batch, leg[1].x, leg[1].y, LEG_W * HALF + RIM * HALF, colors.contour)
  PolyBatch.addTaperedRibbon(batch, leg, LEG_W, LEG_TIP_W, near ? colors.leg : colors.legShade, false)
  setPoint(claw[0], leg[2].x + (leg[3].x - leg[2].x) * LEG_CLAW_AT, leg[2].y + (leg[3].y - leg[2].y) * LEG_CLAW_AT)
  setPoint(claw[1], leg[3].x, leg[3].y)
  PolyBatch.addTaperedRibbon(batch, claw, LEG_CLAW_W, LEG_TIP_W, colors.claw, false)
}
//
// The knee, bent to the leg's own side unless that puts it into the ground;
// a folded shin can still cross the ground line: the joint is kept on it.
//
function kneeOf(inst, limb, foot, scale) {
  let knee = solveLeg(limb.hipX, limb.hipY, foot.x, foot.y, THIGH * scale, SHIN * scale, limb.side)
  const ground = footGround(inst, knee.kneeX)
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
// The tail's two legs (see TAIL_STEPS), behind all the rest of it: each
// spreads out and hooks in towards the other one.
//
function drawTail(inst) {
  const { batch, colors, tail, tailClaw } = inst.look
  const end = inst.segments[inst.segments.length - 1]
  const front = inst.segments[inst.segments.length - 2]
  const dx = end.x - front.x
  const dy = end.y - front.y
  const len = Math.hypot(dx, dy) || 1
  const tx = dx / len
  const ty = dy / len
  const open = TAIL_OPEN * (1 - inst.tailShut)
  for (let side = -1; side <= 1; side += 2) {
    for (let m = 0; m < TAIL_STEPS; m++) {
      const u = m / (TAIL_STEPS - 1)
      const along = end.radius * TAIL_ROOT + TAIL_REACH * u
      const spread = open * Math.sin(u * Math.PI * TAIL_CURL) * side
      setPoint(tail[m], end.x + tx * along - ty * spread, end.y + ty * along + tx * spread)
      m >= TAIL_CLAW_FROM && setPoint(tailClaw[m - TAIL_CLAW_FROM], tail[m].x, tail[m].y)
    }
    PolyBatch.addTaperedRibbon(batch, tail, TAIL_W + RIM * 2, TAIL_TIP_W + RIM * 2, colors.contour, false)
    PolyBatch.addTaperedRibbon(batch, tail, TAIL_W, TAIL_TIP_W, side * tx > 0 ? colors.leg : colors.legShade, false)
    PolyBatch.addTaperedRibbon(batch, tailClaw, TAIL_W * (1 - TAIL_CLAW_FROM / (TAIL_STEPS - 1)), TAIL_TIP_W, colors.claw, false)
  }
}
//
// The head, turned with its pitch: the far antenna and claw behind it, the
// shield, the mouth, the near claw, the eye, the near antenna.
//
function drawHead(inst) {
  const { batch, colors } = inst.look
  const head = inst.segments[0]
  const cos = Math.cos(inst.headPitch)
  const sin = Math.sin(inst.headPitch) * inst.dir
  const open = inst.mouth
  drawFeeler(inst, FEELERS[0], colors.legShade)
  drawJaw(inst, JAW_FAR, JAW_FAR_LONG, colors.head)
  open > OPEN_LEAST && drawMouth(inst)
  PolyBatch.addShape(batch, HEAD_RIM, HEAD_FAN, head.x, head.y, inst.dir, 1, cos, sin, colors.contour)
  PolyBatch.addShape(batch, HEAD, HEAD_FAN, head.x, head.y, inst.dir, 1, cos, sin, colors.head)
  PolyBatch.addShape(batch, HEAD_LIGHT, HEAD_LIGHT_FAN, head.x, head.y, inst.dir, 1, cos, sin, colors.headLight)
  drawJaw(inst, null, 1, colors.headLight)
  inst.eyes[0] && drawEye(inst, inst.eyes[0], cos, sin)
  drawFeeler(inst, FEELERS[1], colors.leg)
}
//
// A point of the head's own frame (forward, down from its centre) in the
// world, turned with the head's pitch.
//
function headPoint(inst, forward, down, out) {
  const head = inst.segments[0]
  const c = Math.cos(inst.headPitch)
  const s = Math.sin(inst.headPitch)
  out.x = head.x + inst.dir * (forward * c - down * s)
  out.y = head.y + forward * s + down * c
}
//
// A poison claw, hinged under the head: along the chin when shut, swung down
// as the mouth opens.
//
function drawJaw(inst, off, long, color) {
  const { batch, colors, jaw, jawClaw } = inst.look
  const x = HINGE.x + (off?.x ?? 0)
  const y = HINGE.y + (off?.y ?? 0)
  const { angle, reach } = jawReach(inst)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  for (let m = 0; m < JAW_STEPS; m++) {
    const u = m / (JAW_STEPS - 1)
    const along = reach * long * u
    const sag = JAW_SAG * Math.sin(u * Math.PI)
    headPoint(inst, x + cos * along - sin * sag, y + sin * along + cos * sag, jaw[m])
    m >= JAW_CLAW_FROM && setPoint(jawClaw[m - JAW_CLAW_FROM], jaw[m].x, jaw[m].y)
  }
  PolyBatch.addTaperedRibbon(batch, jaw, JAW_W + RIM * 2, JAW_TIP_W + RIM * 2, colors.contour, false)
  PolyBatch.addDisc(batch, jaw[0].x, jaw[0].y, JAW_W * HALF + RIM, colors.contour)
  PolyBatch.addDisc(batch, jaw[0].x, jaw[0].y, JAW_W * HALF, color)
  PolyBatch.addTaperedRibbon(batch, jaw, JAW_W, JAW_TIP_W, color, false)
  PolyBatch.addTaperedRibbon(batch, jawClaw, JAW_W * (1 - JAW_CLAW_FROM / (JAW_STEPS - 1)), JAW_TIP_W, colors.claw, false)
}
//
// Where the claws point now (rad under the head's axis) and how long they
// are: from the hinge to the snout's tip.
//
function jawReach(inst) {
  const x = inst.segments[0].radius + SNOUT_REACH - HINGE.x
  const y = SNOUT_DROP - HINGE.y
  return { angle: Math.atan2(y, x) + JAW_REST + inst.mouth * JAW_OPEN, reach: Math.hypot(x, y) }
}
//
// The red mouth between the snout and the claws, and the two fangs over it.
//
function drawMouth(inst) {
  const { batch, colors, at, to, fang } = inst.look
  const tip = inst.segments[0].radius + SNOUT_REACH
  const { angle, reach } = jawReach(inst)
  headPoint(inst, HINGE.x + (tip - HINGE.x) * MOUTH_FILL, HINGE.y + (SNOUT_DROP - HINGE.y) * MOUTH_FILL, at)
  headPoint(inst, HINGE.x + Math.cos(angle) * reach * MOUTH_FILL, HINGE.y + Math.sin(angle) * reach * MOUTH_FILL, to)
  headPoint(inst, HINGE.x, HINGE.y, fang[0])
  PolyBatch.addTriangle(batch, fang[0].x, fang[0].y, at.x, at.y, to.x, to.y, colors.mouth)
  FANGS.forEach(({ len, w, back }) => {
    headPoint(inst, tip - back, SNOUT_DROP + 1, fang[0])
    headPoint(inst, tip - back - len * FANG_SLANT, SNOUT_DROP + 1 + len, fang[1])
    PolyBatch.addTaperedRibbon(batch, fang, w + RIM * 2, FANG_TIP_W + RIM * 2, colors.contour, false)
    PolyBatch.addTaperedRibbon(batch, fang, w, FANG_TIP_W, colors.eye, false)
  })
}
function drawEye(inst, eye, cos, sin) {
  const { batch, colors, at } = inst.look
  headPoint(inst, eye.ox, eye.oy, at)
  addRound(batch, at.x, at.y, LID_R, LID_R, 1, 0, colors.contour)
  addRound(batch, at.x, at.y, EYE_R, EYE_R, 1, 0, colors.eye)
  headPoint(inst, eye.ox + clampLook(eye.px) * PUPIL_X, eye.oy + clampLook(eye.py) * PUPIL_Y, at)
  addRound(batch, at.x, at.y, PUPIL_R.x, PUPIL_R.y, cos, sin, colors.pupil)
  headPoint(inst, eye.ox + GLINT.x, eye.oy + GLINT.y, at)
  PolyBatch.addDisc(batch, at.x, at.y, GLINT_R, colors.eye)
}
//
// One antenna (see FEELERS), a joint dark at every other step.
//
function drawFeeler(inst, feeler, color) {
  const { batch, colors, at, feeler: pts } = inst.look
  const t = inst.k.time()
  const bit = FEELER_LEN / (FEELER_STEPS - 1)
  const rage = inst.anger
  let x = FEELER_AT.x
  let y = FEELER_AT.y
  for (let m = 0; m < FEELER_STEPS; m++) {
    const u = m / (FEELER_STEPS - 1)
    headPoint(inst, x, y, pts[m])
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
// A point of the head's outline RIM px further out from its middle.
//
function grownHeadPoint([x, y]) {
  const dx = x - HEAD_MIDDLE.x
  const dy = y - HEAD_MIDDLE.y
  const grow = 1 + RIM / Math.hypot(dx, dy)
  return [HEAD_MIDDLE.x + dx * grow, HEAD_MIDDLE.y + dy * grow]
}
