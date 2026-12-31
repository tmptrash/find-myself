import { getRGB } from '../../../utils/helper.js'
import * as MeshSink from '../../../utils/mesh-sink.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import * as Picture from '../utils/forest-centipede-picture.js'
import { FOREST_PAL } from '../utils/forest-palette.js'
import { DEPTH_TILT, segmentOffsets } from './predator-body.js'
import { footGround, footNow, nearness, solveLeg } from './predator-ik.js'
//
// How the centipede looks: flatline's painting of it (forest-centipede-picture.js), laid on the pose anew each
// frame. Its whole body, thorns and belly and all, is one skin drawn along the spine as a ribbon; over it amber legs that end in
// dark claws, the far ones behind it in the shade; a pair of claws for a tail; the painted head on the skin's front end, its chin
// dropping as it opens its mouth, an eye under a scowling brow and two long antennae out of its crown. All of it goes into one mesh of one texture; only what an open mouth
// shows (its inside, the tongue, the teeth) is drawn in flat colours between the body and the head.
//
// The body is drawn by its runs (see drawRuns): turning round it lies in a
// bend, and the part the head leads, nearer to the viewer, is in front of the
// part still going the other way, whole — with its legs and plates —, the
// tail at the very back. Where a segment is turned to the viewer (its `yaw`,
// predator-body.js) it shows its breadth instead of its length.
//
// A leg pair hangs on every segment but the head; the near side's is the one
// drawn over the belly.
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
// The lower jaw, the painted chin hinged at the corner of the mouth, swings JAW_OPEN rad down at full open.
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
// The dark contour of the tongue and the teeth (px).
//
const RIM = 0.8
//
// Places on the painting (px) are told as they are there. The head's middle is at ORIGIN on it; the spine runs SPINE_PX of them to a px
// of the body behind it.
//
const ORIGIN = { x: 1915, y: 498 }
const SPINE_PX = 10
//
// The skin: its back's edge between the thorns, its belly's edge and how high the thorns stand over the back, each at some places along
// the painting. The back lies SKIN.top of a segment's radius over its middle, the belly's edge SKIN.bottom under it.
// A section between two segments is laid in SKIN_STEPS steps, from SKIN_PAST of the last one on (the tail's end) to SKIN_END px of the painting, where the head covers it.
// From NECK.from to NECK.to it goes over from the body to the head, whatever way that points: there is no neck to be seen.
// Of a section turned to the viewer, as a whole, by more than SKIN_TURNED (the sine of its `yaw`, predator-body.js) SKIN_HALF of the radius shows to either side, rounded off by SKIN_ROUND at the ends, with no less than SKIN_SPAN px of the painting on it.
//
const BACK = [[180, 450], [300, 442], [400, 436], [560, 426], [700, 415], [900, 406], [1100, 402], [1300, 397], [1500, 390], [1680, 391], [1745, 385], [1810, 369], [1872, 379]]
const LOW = [[180, 529], [230, 533], [300, 540], [500, 545], [900, 550], [1300, 556], [1600, 562], [1800, 563], [1872, 561]]
const THORNS_UP = [[180, 36], [480, 48], [830, 68], [1050, 76], [1390, 84], [1600, 80], [1680, 44], [1745, 20], [1872, 6]]
const SKIN = { x: 180, y: 300, w: 1692, h: 272 }
const SKIN_BODY = { top: -0.9, bottom: 0.98 }
const SKIN_STEPS = 4
const SKIN_PAST = -0.4
const SKIN_END = 1872
const NECK = { from: 1560, to: 1786 }
const SKIN_HALF = 0.68
const SKIN_TURNED = 0.55
const SKIN_ROUND = 0.5
const SKIN_SPAN = 150
//
// In a rage (inst.anger) the thorns bristle: they grow by THORN_GROW and their tips come forward by THORN_RAGE of their height.
//
const THORN_GROW = 0.25
const THORN_RAGE = 0.5
//
// A leg is a painted strip from its hip over the knee and the ankle to the claw: its knee lies KNEE_AT along it, its ankle ANKLE_U,
// and it bends round the knee from KNEE_FROM of the thigh to KNEE_TO of the shin's upper half. The ankle stands ANKLE_AT down the
// shin, bowed out ANKLE_BOW px. It is LEG_SIZE as thick as painted; a near one's root is drawn HIP_LOW of the radius under its hip, on the belly, and every one at least HIP_IN px over the belly's edge. A foot is never further from its hip than LEG_MOST_REACH of the leg's length.
//
const LEG_STATIONS = 8
const LEG_SIZE = 0.75
const HIP_LOW = 0.3
const HIP_IN = 2.5
const KNEE_AT = 0.47
const ANKLE_U = 0.74
const KNEE_FROM = 0.88
const KNEE_TO = 0.24
const LEG_MOST_REACH = 0.96
const ANKLE_AT = 0.5
const ANKLE_BOW = 1.3
//
// The tail's pair of claws, alike and mirrored, TAIL_SIZE as thick as painted. Both grow out of the last segment: their roots lie together under its
// skin (TAIL_ROOT of its radius behind its middle, TAIL_LOW of it under it), from there they spread TAIL_OPEN px and curl
// in over TAIL_CURL of a half wave; now and then the two snap shut (inst.tailShut).
//
const TAIL_STEPS = 9
const TAIL_SIZE = 0.86
const TAIL_OPEN = 7
const TAIL_CURL = 0.86
const TAIL_ROOT = 0.1
const TAIL_LOW = 0.04
//
// The head in its own frame (px forward, px down from its middle): its painted outline, round at the nape, which from the side is faded and goes over into the skin; HEAD_BOX, BROW_BOX: what its pictures show of the painting.
// It is drawn HEAD_SIZE as big as painted, drawn in to its nape (NAPE), so that it stays on the body.
//
const HEAD_SIZE = 0.93
const NAPE = { x: -8, y: 2 }
const HEAD = [[1850, 555], [1828, 538], [1813, 510], [1806, 475], [1807, 440], [1815, 410], [1830, 387], [1850, 376], [1900, 383], [1940, 393], [1970, 404], [2000, 422], [2020, 440], [2045, 460], [2080, 476], [2100, 487], [2110, 502], [2114, 515], [2111, 528], [2103, 536], [2095, 545], [2078, 553], [2040, 560], [2000, 562], [1960, 561], [1920, 558], [1880, 557]].map(inHead)
const HEAD_BOX = { x: 1780, y: 355, w: 346, h: 220 }
const BROW_BOX = { x: 1868, y: 372, w: 182, h: 120 }
const HEAD_MIDDLE = { x: 4, y: -3.3 }
//
// Bent up or down (its pitch), the head takes its nape along less and less: whole from BEND.to px of its frame on, not at all behind BEND.from, where the body's skin goes on.
//
const BEND = { from: -25, to: -1 }
//
// The line of the mouth, from its corner to the snout's tip.
//
const LIPS = [[1905, 500], [1925, 505], [1950, 516], [1975, 525], [2000, 531], [2030, 537], [2060, 539], [2085, 537.5], [2103, 534]].map(inHead)
//
// The lower jaw is the painted chin: it turns about its hinge, the corner of the mouth, whole from JAW_SOFT px before it on, the cheek
// behind that stretching after it. Its top edge hangs JAW_SAG px under the line from the hinge to its tip in the middle.
// From the side the red of the mouth reaches MOUTH_FILL of the way to the tip; turned to the viewer the jaw shows its edge, JAW_EDGE px thick.
//
const HINGE = { x: LIPS[0][0], y: LIPS[0][1] }
const JAW_TIP = { x: LIPS[LIPS.length - 1][0], y: LIPS[LIPS.length - 1][1] }
const JAW_SOFT = 10
const JAW_STEPS = 12
const MOUTH_FILL = 0.78
const JAW_SAG = 1.7
const JAW_EDGE = 0.9
//
// The head's picture is laid as two nets: UPPER_COLS by UPPER_ROWS over the lips and LIP_RIM px of their dark line, LOWER_COLS by
// LOWER_ROWS of the cheek and the chin under them.
// Turned to the viewer the net keeps to the outline (EDGE px off its ends), a skull of its colour behind it.
//
const UPPER_COLS = 17
const UPPER_ROWS = 7
const LIP_RIM = 0.35
const LOWER_COLS = 17
const LOWER_ROWS = 4
const EDGE = 0.05
//
// The head turned to the viewer: its side view cut into HEAD_ROW_COUNT level
// slices, each a round one, as long as the outline is there and HEAD_BREADTH
// px to either side in the middle, less towards the crown and the chin
// (HEAD_ROUND: how far from the middle the breadth would be none). What is
// painted on its flank goes round those slices with it, on both flanks, and
// comes forward by up to FACE_FORWARD of the way to the snout, so both its
// eyes look at the viewer. Below TURNED_LEAST (the sine of its heading) only the flank to the viewer is
// drawn, and below NAPE_FROM its nape still goes over into the skin, with no skull behind it. An eye turned away so far that less than
// EYE_SEEN of it would show is not drawn. The skull behind it all is SKULL_IN px smaller.
//
const HEAD_ROW_COUNT = 18
const HEAD_BREADTH = 9.5
const HEAD_ROUND = 11.6
const FACE_FORWARD = 0.5
const TURNED_LEAST = 0.02
const NAPE_FROM = 0.5
const EYE_SEEN = 0.5
const SKULL_IN = 0.8
//
// The antennae's roots stand FEELER_ASIDE px off the head's middle plane and
// their tips FEELER_SPREAD px further.
//
const FEELER_ASIDE = 3
const FEELER_SPREAD = 12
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
const TONGUE_OVER = 0.9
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
const TOOTH_SEEN = 0.25
//
// The brow, a net of BROW_COLS by BROW_ROWS: in a rage it comes BROW_RAGE px lower, in fright it goes
// BROW_WIDE px up, off the eye.
//
const BROW_COLS = 12
const BROW_ROWS = 4
const BROW_RAGE = 0.9
const BROW_WIDE = 1.5
//
// The eye (EYE_HALF: half its picture), its pupil an upright slit PUPIL.w by PUPIL.h px whose middle stands off the eye's by PUPIL.x, PUPIL.y as it
// is painted, rolling PUPIL_X, PUPIL_Y px at the most, and the glint that stays. Frightened (inst.eyeWide) the
// eye is EYE_WIDE of itself bigger and its pupil PUPIL_SMALL smaller.
//
const EYE_HALF = 4.6
const PUPIL = { w: 1.59, h: 2.37, x: 0, y: 1.1 }
const PUPIL_X = 1.1
const PUPIL_Y = 0.6
const PUPIL_LOOK = 1.1
const EYE_WIDE = 0.4
const PUPIL_SMALL = 0.45
const GLINT = { w: 1.5, h: 1.08, x: -1.6, y: 0.5 }
//
// The antennae grow out of the crown (`at`), `len` px long in FEELER_STEPS
// bits. They are FEELER_SIZE as thick as painted, pointing at the viewer they thin out over what is past FEELER_END of them. Calm, they hang
// towards the back: off the crown up and backwards (`hang.root` rad, from the head's axis), over and down on their way (`hang.bend`), each
// sweeping about on its own (FEELER_SWEEP rad at `hz`), its tip later than its root (FEELER_LAG rad). Going for something (inst.anger) it
// turns them up and forward (`out`) and they quiver (FEELER_QUIVER). Afraid (inst.fear) it presses them to its back: they lie down along it
// (FEELER_LAID), sweeping about FEELER_LAID.sweep as far.
//
const FEELERS = [{ at: { x: 6.3, y: -9.8 }, hang: { root: -1.85, bend: -1.9 }, out: { root: -1.42, bend: 1.75 }, len: 33, hz: 0.43, phase: 1.7, side: -1 }, { at: { x: 0.9, y: -11 }, hang: { root: -2.1, bend: -1.75 }, out: { root: -1.95, bend: 2.1 }, len: 38, hz: 0.57, phase: 0, side: 1 }]
const FEELER_STEPS = 11
const FEELER_SIZE = 0.78
const FEELER_END = 0.3
const FEELER_SWEEP = 0.3
const FEELER_LAG = 1.6
const FEELER_QUIVER = 0.1
const FEELER_QUIVER_HZ = 9
const FEELER_LAID = { root: -2.92, bend: -0.5, sweep: 0.15 }
const TAU = Math.PI * 2
const HALF = 0.5
const HEAD_ROWS = rowsOf(HEAD)
const ROW = { middle: 0, half: 1, breadth: 1 }
const SKIN_AT = skinPlaces()
const SKIN_ROWS = 3
const SIDE_NETS = netsOf(false, false)
const SOFT_NETS = netsOf(true, false)
const TURNED_NETS = netsOf(true, true)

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
    tilts: [],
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
  if (inst.drawAmid) {
    drawSide(inst, true)
    drawAmid(inst)
    drawSide(inst, false)
  } else drawSide(inst, null)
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
// The body from its tail to its head, run by run, and the head: a run is a stretch of
// segments all going the same way, drawn whole — its far
// legs, its skin, its near legs — before the next one over it. Of what lies round a thing (drawAmid) only what is behind that
// (`isBehind`: its owner tells it of every segment) or what is before it; null: all.
//
function drawSide(inst, isBehind) {
  const { segments } = inst
  const last = segments.length - 1
  const links = linksOf(inst)
  let from = last
  while (from > 0) {
    let to = from
    while (to > 1 && links[to - 1] === links[from] && segments[to - 1].isBehind === segments[from].isBehind) to--
    isOnSide(segments[from], isBehind) && drawRun(inst, from, to)
    from = to - 1
  }
  isOnSide(segments[0], isBehind) && drawHead(inst)
}
function isOnSide(seg, isBehind) {
  return isBehind === null || seg.isBehind === isBehind
}
function drawRun(inst, from, to) {
  from === inst.segments.length - 1 && drawTail(inst)
  drawLegs(inst, to, from, false)
  for (let i = from; i >= to; i--) drawSkin(inst, i)
  drawLegs(inst, to, from, true)
}
//
// What it lies round is a picture: the body so far goes to the screen before it.
//
function drawAmid(inst) {
  flushMesh(inst)
  inst.drawAmid()
}
//
// Which way each segment goes (1 right, -1 left), and how steep the body lies there.
//
function linksOf(inst) {
  const { segments, look } = inst
  for (let i = 1; i < segments.length; i++) look.links[i] = wayOf(segments[i])
  for (let i = 0; i < segments.length; i++) look.tilts[i] = tiltAt(segments, i)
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
// The skin from a segment to the one in front (see SKIN), whole columns of it from its rear on.
//
function drawSkin(inst, i) {
  const { mesh } = inst.look
  const from = i === inst.segments.length - 1 ? SKIN_PAST : 0
  const to = i === 1 ? (SKIN_END - SKIN_AT[1]) / (SKIN_AT[0] - SKIN_AT[1]) : 1
  for (let n = 0; n <= SKIN_STEPS; n++) {
    skinColumn(inst, i, mix(from, to, n / SKIN_STEPS), n / SKIN_STEPS * 2 - 1)
    n && MeshSink.joinRows(mesh, SKIN_ROWS)
  }
}
//
// One column of it, `t` of the way to the segment in front, `off` (-1 … 1) from the section's middle: the thorns' tips, the back, the belly's edge.
//
function skinColumn(inst, i, t, off) {
  const { segments, look } = inst
  const { links, tilts } = look
  const seg = segments[i]
  const front = segments[i - 1]
  const way = links[i]
  const r = mix(seg.radius, front.radius, t)
  const aside = Math.max(0, Math.sin(mix(seg.yaw, front.yaw, HALF)))
  const breadth = smoothstep((aside - SKIN_TURNED) / (1 - SKIN_TURNED))
  const ahead = Math.min(SKIN_AT[i - 1], SKIN_END)
  const plain = mix(SKIN_AT[i], SKIN_AT[i - 1], t)
  const px = plain - Math.max(0, SKIN_SPAN - ahead + SKIN_AT[i]) * breadth * (1 - off) * HALF
  const angle = mix(tilts[i], tilts[i - 1], t) * way
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const x = mix(seg.x, front.x, t) + off * way * breadth * r * SKIN_HALF
  const y = smoothY(segments, i, t)
  const back = heightAt(BACK, px)
  const low = heightAt(LOW, px)
  const round = 1 - breadth * SKIN_ROUND * off * off
  const scale = r * (SKIN_BODY.bottom - SKIN_BODY.top) / (low - back)
  const thorn = heightAt(THORNS_UP, px)
  const high = thorn * scale * (1 + THORN_GROW * inst.anger)
  const lean = high * THORN_RAGE * inst.anger * way * (1 - aside)
  const top = SKIN_BODY.top * r * round
  const bottom = SKIN_BODY.bottom * r * round
  const neck = neckShare(inst, px, way)
  skinPoint(inst, px, back - thorn, x + lean * cos - (top - high) * sin, y + lean * sin + (top - high) * cos, neck)
  skinPoint(inst, px, back, x - top * sin, y + top * cos, neck)
  skinPoint(inst, px, low, x - bottom * sin, y + bottom * cos, neck)
}
//
// How low the skin hangs at a segment.
//
function skinLow(inst, i) {
  const { at, links } = inst.look
  const seg = inst.segments[i]
  const px = SKIN_AT[i]
  const low = seg.y + SKIN_BODY.bottom * seg.radius
  const neck = neckShare(inst, px, links[i])
  neck > 0 && headPoint(inst, (px - ORIGIN.x) / Picture.UNIT, (heightAt(LOW, px) - ORIGIN.y) / Picture.UNIT, at)
  return neck > 0 ? mix(low, at.y, neck) : low
}
//
// How much of the skin at a place of the painting goes with the head (see NECK).
//
function neckShare(inst, px, way) {
  return smoothstep((px - NECK.from) / (NECK.to - NECK.from)) * Math.max(0, Math.cos(inst.segments[0].yaw) * way) ** 2
}
function skinPoint(inst, px, py, x, y, neck) {
  const { at, colors } = inst.look
  if (neck > 0) {
    headPoint(inst, (px - ORIGIN.x) / Picture.UNIT, (py - ORIGIN.y) / Picture.UNIT, at)
    x = mix(x, at.x, neck)
    y = mix(y, at.y, neck)
  }
  addVertex(inst, Picture.TILES.skin, (px - SKIN.x) / SKIN.w, (py - SKIN.y) / SKIN.h, x, y, colors.lit)
}
//
// The spine's height between two segments, bent evenly through the ones beyond them.
//
function smoothY(segments, i, t) {
  const b = segments[i].y
  const c = segments[i - 1].y
  const a = segments[Math.min(segments.length - 1, i + 1)].y
  const d = segments[Math.max(0, i - 2)].y
  return b + HALF * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}
//
// How steep the body lies at a segment, between the ones before and behind it.
//
function tiltAt(segments, i) {
  const last = segments.length - 1
  return pitchOf(segments[Math.min(last, i + 1)], segments[Math.max(0, i - 1)]) * Math.abs(Math.cos(segments[i].yaw))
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
// A leg from its hip to its claw (see LEG_STATIONS); under the water line it is
// hidden by the lake.
//
function drawLeg(inst, limb, near) {
  const { colors, leg, links } = inst.look
  const scale = limb.reach * inst.stretch
  const { hipX } = limb
  const hipY = Math.min(limb.hipY + (near ? HIP_LOW * inst.segments[limb.seg].radius : 0), skinLow(inst, limb.seg) - HIP_IN)
  const foot = reachableFoot(inst, limb, hipY, (THIGH + SHIN) * scale * LEG_MOST_REACH)
  const { kneeX, kneeY } = kneeOf(inst, limb, hipY, foot, scale)
  const clipY = waterLineY(inst, hipX)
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
  drawStrip(inst, legs[limb.seg % legs.length], leg, limb.size * LEG_SIZE, links[limb.seg], near ? colors.lit : colors.far)
}
//
// The knee, bent to the leg's own side unless that puts it into the ground;
// a folded shin can still cross the ground line: the joint is kept on it.
//
function kneeOf(inst, limb, hipY, foot, scale) {
  let knee = solveLeg(limb.hipX, hipY, foot.x, foot.y, THIGH * scale, SHIN * scale, limb.side)
  const ground = footGround(inst, knee.kneeX) + inst.segments[limb.seg].lane
  knee.kneeY > ground - 1 && (knee = solveLeg(limb.hipX, hipY, foot.x, foot.y, THIGH * scale, SHIN * scale, -limb.side))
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
function reachableFoot(inst, limb, hipY, most) {
  const foot = footNow(inst, limb)
  const dx = foot.x - limb.hipX
  const dy = foot.y - hipY
  const dist = Math.hypot(dx, dy)
  if (dist <= most) return foot
  return { x: limb.hipX + dx * most / dist, y: hipY + dy * most / dist }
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
      setStation(tail[m], end.x + tx * along + px * spread, end.y + end.radius * TAIL_LOW + ty * along + tx * spread, u)
    }
    drawStrip(inst, Picture.TILES.tails[side * tx > 0 ? 1 : 0], tail, TAIL_SIZE, links[last], colors.lit)
  }
}
//
// The head, turned with its pitch: the far antenna behind it, the open mouth with
// its tongue and teeth, the head itself, the eye under its brow, the near
// antenna.
//
function drawHead(inst) {
  drawFeeler(inst, 0)
  const aside = Math.sin(inst.segments[0].yaw)
  aside > NAPE_FROM && drawSkull(inst)
  aside > TURNED_LEAST && drawNet(inst, TURNED_NETS.lower, -wayOf(inst.segments[0]), 0)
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
  const nets = netsNow(inst)
  isTurned && drawNet(inst, TURNED_NETS.upper, -near, 0)
  drawNet(inst, nets.lower, near, 0)
  drawNet(inst, nets.upper, near, 0)
  isTurned && drawGaze(inst, nets, -near)
  drawGaze(inst, nets, near)
}
//
// The nets of the flank to the viewer, its nape faded or whole by how far the head is turned (see NAPE_FROM).
//
function netsNow({ segments }) {
  const aside = Math.sin(segments[0].yaw)
  if (aside <= TURNED_LEAST) return SIDE_NETS
  return aside > NAPE_FROM ? TURNED_NETS : SOFT_NETS
}
function drawGaze(inst, { brow }, flank) {
  inst.eyes[0] && drawEye(inst, inst.eyes[0], flank)
  drawNet(inst, brow, flank, BROW_RAGE * inst.anger - BROW_WIDE * inst.eyeWide)
}
//
// The head's slices as they show from its heading, a little within its skin; with its mouth open only those over the lips.
//
function drawSkull(inst) {
  const { at, colors, mesh } = inst.look
  const { yaw } = inst.segments[0]
  const low = jawDrop(inst) > OPEN_LEAST ? LIPS[LIPS.length - 1][1] : HEAD_ROWS[HEAD_ROW_COUNT - 1].y
  for (let i = 0; i < HEAD_ROW_COUNT && HEAD_ROWS[i].y <= low; i++) {
    const row = HEAD_ROWS[i]
    const wide = Math.max(0, sliceWidth(row, yaw) - SKULL_IN)
    const middle = row.middle * Math.cos(yaw)
    for (let side = -1; side <= 1; side += 2) {
      tiltedPoint(inst, middle + wide * side, row.y, at, row.middle + row.half * side * wayOf(inst.segments[0]))
      addVertex(inst, Picture.TILES.white, HALF, HALF, at.x, at.y, colors.skull)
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
  const { points, cols, rows, tile, isJaw, isWhole } = net
  const drop = isJaw ? jawDrop(inst) : 0
  const first = mesh.count
  for (let n = 0; n < points.length; n++) {
    const { x, y, u, v } = points[n]
    drop ? jawSkinPoint(inst, x, y, flank, drop, at) : tiltedPoint(inst, flankX(x, y, flank, yaw), y + raise, at, x)
    addVertex(inst, tile, isWhole ? shownU(u, x, y, flank, yaw) : u, v, at.x, at.y, colors.lit)
  }
  for (let row = 1; row < rows; row++) {
    for (let col = 1; col < cols; col++) joinQuad(mesh, first + (row - 1) * cols + col - 1, first + (row - 1) * cols + col, first + row * cols + col - 1, first + row * cols + col)
  }
}
//
// What has gone round out of sight stays at its slice's edge and has the paint of that edge, the snout's or the nape's.
//
function shownU(u, x, y, flank, yaw) {
  const row = rowAt(y)
  const angle = angleOnSlice(row, x, flank, yaw)
  const edge = angle <= 0 ? row.middle + row.half : angle >= Math.PI ? row.middle - row.half : x
  return u + (edge - x) * Picture.UNIT / HEAD_BOX.w
}
//
// A point of the chin's side on a flank, or what stands `dx`, `dy` px off it on the jaw, the jaw dropped by `drop` rad (see JAW_SOFT).
//
function jawSkinPoint(inst, x, y, flank, drop, out, dx = 0, dy = 0) {
  const { yaw } = inst.segments[0]
  const angle = drop * smoothstep((x - HINGE.x) / JAW_SOFT)
  const forward = x + dx - HINGE.x
  const down = y + dy - HINGE.y
  const gone = dx + forward * (Math.cos(angle) - 1) - down * Math.sin(angle)
  tiltedPoint(inst, flankX(x, y, flank, yaw) + gone * Math.cos(yaw), HINGE.y + forward * Math.sin(angle) + down * Math.cos(angle), out, x)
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
//
// The slice at a height, between two of them (the same object each time: read it before the next call).
//
function rowAt(y) {
  const at = Math.max(0, Math.min(HEAD_ROW_COUNT - 1, (y - HEAD_ROWS[0].y) / (HEAD_ROWS[1].y - HEAD_ROWS[0].y)))
  const n = Math.min(HEAD_ROW_COUNT - 2, Math.floor(at))
  const from = HEAD_ROWS[n]
  const to = HEAD_ROWS[n + 1]
  ROW.middle = mix(from.middle, to.middle, at - n)
  ROW.half = mix(from.half, to.half, at - n)
  ROW.breadth = mix(from.breadth, to.breadth, at - n)
  return ROW
}
//
// A point of the head's own frame (forward, down from its centre, `aside` px
// off its middle plane to the viewer of its right side) in the world, turned
// with the head's heading and pitch.
//
function headPoint(inst, forward, down, out, aside = 0) {
  const { yaw } = inst.segments[0]
  tiltedPoint(inst, forward * Math.cos(yaw) - aside * Math.sin(yaw), down, out, forward)
}
//
// A point `across` and `down` px of its frame from the head's centre as it shows, drawn in to the
// nape (see HEAD_SIZE) and turned with the pitch, the less the farther back it is (`forward`: see BEND).
//
function tiltedPoint(inst, across, down, out, forward = BEND.to) {
  const head = inst.segments[0]
  const turned = Math.cos(head.yaw)
  const pitch = inst.headPitch * turned * smoothstep((forward - BEND.from) / (BEND.to - BEND.from))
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
// How far the jaw's top edge hangs under that line `along` px from its hinge.
//
function jawSag(along, reach) {
  return JAW_SAG * Math.sin(Math.min(1, along / reach) * Math.PI)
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
    isOnJaw && (over = TONGUE_OVER - jawSag(along, line.reach))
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
// The red mouth between the snout and the jaw, both of which come over its edges: on each flank that shows.
//
function drawMouth(inst) {
  const near = wayOf(inst.segments[0])
  Math.sin(inst.segments[0].yaw) > TURNED_LEAST && drawMouthSide(inst, -near)
  drawMouthSide(inst, near)
}
function drawMouthSide(inst, flank) {
  const { batch, colors, jaw, lips } = inst.look
  const { yaw } = inst.segments[0]
  const drop = jawDrop(inst)
  const end = mix(mix(HINGE.x, JAW_TIP.x, MOUTH_FILL), JAW_TIP.x + 1, Math.max(0, Math.min(1, Math.sin(yaw) * 2)))
  for (let m = 0; m < JAW_STEPS; m++) {
    const x = mix(HINGE.x, end, m / (JAW_STEPS - 1))
    const y = heightAt(LIPS, x)
    tiltedPoint(inst, flankX(x, y, flank, yaw), y - GUM, lips[m])
    jawSkinPoint(inst, x, y + LIP_RIM, flank, drop, jaw[m])
  }
  for (let m = 1; m < JAW_STEPS; m++) PolyBatch.addQuad(batch, lips[m - 1].x, lips[m - 1].y, lips[m].x, lips[m].y, jaw[m].x, jaw[m].y, jaw[m - 1].x, jaw[m - 1].y, colors.mouth)
  if (Math.sin(yaw) <= NAPE_FROM) return
  PolyBatch.addTaperedRibbon(batch, jaw, JAW_EDGE + RIM * HALF, JAW_EDGE + RIM * HALF, colors.contour, false)
  PolyBatch.addTaperedRibbon(batch, jaw, JAW_EDGE, JAW_EDGE, colors.skull, false)
}
//
// Its teeth (see UPPER_TEETH): the upper ones point down from the snout, the
// lower ones up from the jaw, on each flank that shows.
//
function drawTeeth(inst) {
  const near = wayOf(inst.segments[0])
  Math.sin(inst.segments[0].yaw) > TURNED_LEAST && drawTeethSide(inst, -near)
  drawTeethSide(inst, near)
}
function drawTeethSide(inst, flank) {
  const { at, to } = inst.look
  const { yaw } = inst.segments[0]
  const drop = jawDrop(inst)
  const bared = Math.min(1, drop / TEETH_BARED)
  UPPER_TEETH.forEach(({ at: x, len, w }) => {
    const y = heightAt(LIPS, x) - GUM
    if (!isOnFlank(x, y, flank, yaw)) return
    const across = flankX(x, y, flank, yaw)
    tiltedPoint(inst, across, y, at)
    tiltedPoint(inst, across - TOOTH_LEAN * len * bared * Math.cos(yaw), y + len * bared, to)
    drawTooth(inst, w)
  })
  LOWER_TEETH.forEach(({ at: along, len, w }) => {
    const x = HINGE.x + along
    const y = heightAt(LIPS, x) + GUM
    if (!isOnFlank(x, y, flank, yaw)) return
    jawSkinPoint(inst, x, y, flank, drop, at)
    jawSkinPoint(inst, x, y, flank, drop, to, -TOOTH_LEAN * len * bared, -len * bared)
    drawTooth(inst, w)
  })
}
//
// Whether a tooth there can be seen: not gone round out of sight or up to the very edge (TOOTH_SEEN).
//
function isOnFlank(x, y, flank, yaw) {
  if (Math.sin(yaw) <= TURNED_LEAST) return true
  return Math.sin(angleOnSlice(rowAt(y), x, flank, yaw)) > TOOTH_SEEN
}
//
// One tooth from its gum (look.at) to its tip (look.to).
//
function drawTooth(inst, w) {
  const { batch, colors, at, to, tooth } = inst.look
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
  const { anger: rage, fear } = inst
  const { hang, out } = feeler
  let { x, y } = feeler.at
  for (let m = 0; m < FEELER_STEPS; m++) {
    const u = m / (FEELER_STEPS - 1)
    headPoint(inst, x, y, pts[m], feeler.side * (FEELER_ASIDE + FEELER_SPREAD * u))
    pts[m].u = u
    const sweep = FEELER_SWEEP * mix(1, FEELER_LAID.sweep, fear) * Math.sin(t * feeler.hz * TAU + feeler.phase - u * FEELER_LAG)
    const quiver = FEELER_QUIVER * rage * u * Math.sin(t * FEELER_QUIVER_HZ * TAU + feeler.phase)
    const awake = mix(hang.root + hang.bend * u, out.root + out.bend * u, rage)
    const angle = mix(awake, FEELER_LAID.root + FEELER_LAID.bend * u, fear) + sweep + quiver
    x += Math.cos(angle) * bit
    y += Math.sin(angle) * bit
  }
  drawStrip(inst, Picture.TILES.feelers[feeler.side > 0 ? 0 : 1], pts, FEELER_SIZE, wayOf(inst.segments[0]), colors.lit, FEELER_END, bit * 2)
}
//
// A part of the picture in a box round a point (px forward and down from it), mirrored as its owner goes (`way`) and turned.
//
function drawTile(inst, tile, x, y, x1, y1, x2, y2, way, angle, color) {
  const { mesh } = inst.look
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const n = mesh.count
  for (let c = 0; c < 4; c++) {
    const u = c % 2
    const v = c >> 1
    const px = (u ? x2 : x1) * way
    const py = v ? y2 : y1
    addVertex(inst, tile, u, v, x + px * cos - py * sin, y + px * sin + py * cos, color)
  }
  joinQuad(mesh, n, n + 1, n + 2, n + 3)
}
//
// A straight strip of the picture laid along a bent line of stations ({ x, y, u: how far along the strip }), `size` times as wide as painted. Past `endFrom` of
// it a bit shorter than `endBit` px, seen end on, is as much thinner.
//
function drawStrip(inst, tile, line, size, way, color, endFrom = 0, endBit = 0) {
  const half = tile.h * Picture.SHEET.h / Picture.UNIT * HALF * size * way
  const last = line.length - 1
  for (let m = 0; m <= last; m++) {
    const a = line[Math.max(0, m - 1)]
    const b = line[Math.min(last, m + 1)]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const long = Math.hypot(dx, dy) || 1
    const { x, y, u } = line[m]
    const seen = m === last ? long * 2 : long
    const thin = !endBit ? 1 : 1 - smoothstep((u - endFrom) / (1 - endFrom)) * Math.max(0, 1 - seen / endBit)
    const over = half * thin / long
    addVertex(inst, tile, u, 0, x + dy * over, y - dx * over, color)
    addVertex(inst, tile, u, 1, x - dy * over, y + dx * over, color)
    m && MeshSink.joinRows(inst.look.mesh, 2)
  }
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
function smoothstep(u) {
  const t = Math.max(0, Math.min(1, u))
  return t * t * (3 - 2 * t)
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
// The nets the head's picture is laid by (see UPPER_COLS): over its lips, the cheek and the chin under them, and the brow's; the first two within the outline if it is `isTurned`, with the nape whole if it `hasNape`.
//
function netsOf(isTurned, hasNape) {
  const [left, top] = inHead([HEAD_BOX.x, HEAD_BOX.y])
  const [right, bottom] = inHead([HEAD_BOX.x + HEAD_BOX.w, HEAD_BOX.y + HEAD_BOX.h])
  const [browLeft, browTop] = inHead([BROW_BOX.x, BROW_BOX.y])
  const [browRight, browBottom] = inHead([BROW_BOX.x + BROW_BOX.w, BROW_BOX.y + BROW_BOX.h])
  const x1 = isTurned ? Math.min(...HEAD.map(([x]) => x)) + EDGE : left
  const x2 = isTurned ? Math.max(...HEAD.map(([x]) => x)) - EDGE : right
  const topAt = isTurned ? x => edgeAt(x, -1) : () => top
  const lowAt = isTurned ? x => edgeAt(x, 1) : () => bottom
  const { head, whole, brow } = Picture.TILES
  const face = hasNape ? whole : head
  return {
    upper: { ...netOf(face, HEAD_BOX, UPPER_COLS, UPPER_ROWS, x1, x2, topAt, lipAt), isWhole: isTurned },
    lower: { ...netOf(face, HEAD_BOX, LOWER_COLS, LOWER_ROWS, x1, x2, lipAt, lowAt), isJaw: true, isWhole: isTurned },
    brow: netOf(brow, BROW_BOX, BROW_COLS, BROW_ROWS, browLeft, browRight, () => browTop, () => browBottom)
  }
}
//
// One net between two lines: each point's place in the head's frame and on the picture, which shows `box` of the painting.
//
function netOf(tile, box, cols, rows, x1, x2, topAt, lowAt) {
  const [left, top] = inHead([box.x, box.y])
  const points = []
  for (let row = 0; row < rows; row++) {
    const down = row / (rows - 1)
    for (let col = 0; col < cols; col++) {
      const x = mix(x1, x2, col / (cols - 1))
      const y = mix(topAt(x), Math.max(topAt(x), lowAt(x)), down)
      points.push({ x, y, u: (x - left) * Picture.UNIT / box.w, v: (y - top) * Picture.UNIT / box.h })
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
function lipAt(x) {
  return heightAt(LIPS, x) + LIP_RIM
}
//
// A place on the painting in the head's own frame.
//
function inHead([x, y]) {
  return [(x - ORIGIN.x) / Picture.UNIT, (y - ORIGIN.y) / Picture.UNIT]
}
//
// Where each segment lies along the painting.
//
function skinPlaces() {
  return segmentOffsets().map(gone => ORIGIN.x - gone * SPINE_PX)
}
//
// How low a line of points, left to right, is at a place along it (level on past its ends).
//
function heightAt(line, x) {
  let next = 0
  while (next < line.length && line[next][0] < x) next++
  if (next === 0 || next === line.length) return line[Math.min(next, line.length - 1)][1]
  const from = line[next - 1]
  const to = line[next]
  return from[1] + (to[1] - from[1]) * (x - from[0]) / (to[0] - from[0])
}
