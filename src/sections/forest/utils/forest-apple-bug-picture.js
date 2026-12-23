import { forgetPicture, lazyPicture, pictureOf, cutPicture, cutSheetPieces } from './forest-picture.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas } from './forest-parallax-grain.js'
import { forestFilmGrainBlockPxForTier } from './forest-pixel-density.js'
import { FOREST_PAL } from './forest-palette.js'
import { createCanvasAtlasBuilder } from '../../../utils/helper.js'
import * as TurnedView from './forest-turned-view.js'
import * as Pose from './forest-apple-bug-pose.js'

//
// Parts of the apple bug — a lizard with a row of golden-tipped spikes on its
// tail — cut from assets/forest/apple_bug.png (it lies there stretched out
// straight, its legs, its head's golden leaves and its tongue apart). Baked
// BAKE times their world size into one smooth atlas once per live k, graded
// and grained like the forest's other baked material. The picture loads once
// first asked for (lazyPicture).
//
// Its skin from the tail to the neck is one strip (SKIN: where on the
// creature's box) with its edges pulled straight, laid along the body's line
// (forest-apple-bug-pose.js) each frame; its head is a part of its own that
// turns on the neck's joint, `skin` fading into the strip over HEAD_FADE px.
// The spikes along the sheet's tail are parts of their own: they stand on the
// tail's line whatever way it bends.
//
const URL = 'forest/compact/apple_bug.webp'
const ATLAS = 'forest0-apple-bug-v9'
const GRAIN_SEED = 6501
const BAKE = 2
const CREATURE = { x: 34, y: 130, w: 1568, h: 180 }
const SKIN = { x1: 318, x2: 1395 }
const SKIN_PAD = 2
const SOLID_ALPHA = 60
//
// The head on the creature (sheet px): its box, the joint it turns on, its
// eye (the white's middle and radius, the painted pupil that is painted
// over: the live one moves), the lips' front and the throat its tongue comes
// from.
//
const HEAD = { x: 1360, y: 130, w: 242, h: 180 }
const HEAD_FADE = 34
const JOINT = { x: 1395, y: 239 }
const EYE = { x: 1511, y: 191, r: 36 }
const PAINTED_PUPIL = { x: 1529, y: 172, r: 15 }
const PUPIL_R = 14
const LIPS = { x: 1578, y: 248 }
const THROAT = { x: 1532, y: 262 }
//
// The sheet's neck is thinner than the body the head is put on: the head's
// back is widened to it, all of it up to `from`, less and less up to `to`
// (the eye's rim). `y`, `half`: the painted neck's middle and half its
// thickness; `room`: clear px under the head for its wider throat.
//
const NAPE = { from: 1395, to: 1468, y: 247.5, half: 57.5, room: 32 }
//
// Its mouth is painted open: shut, every column of its lower jaw is pushed
// up to the upper lip and the front of that a little down (LIP_DOWN of the
// gap, past the eye's rim); the chin itself rises by CHIN_UP of the gap only,
// the jaw over it stretched, so it stays one smooth line. The lips' inner edges, from the mouth's corner
// to the snout; JAWS: how far open each baked head is.
//
const UPPER_LIP = [[1515, 261], [1532, 243], [1560, 225], [1586, 210], [1602, 204]]
const LOWER_LIP = [[1515, 262], [1537, 281], [1565, 285], [1586, 277], [1602, 279]]
const LIP_DOWN = { from: 1552, to: 1590, share: 0.4 }
const CHIN_UP = 0.3
const JAWS = [0, 0.34, 0.67, 1]
//
// How large the parts are over the drawing the pose is measured on
// (forest-apple-bug-pose.js): the head, the legs, the head's leaves.
//
const HEAD_SIZE = 0.86
const LEG_SIZE = 0.66
const GILL_SIZE = 0.5
//
// Its legs' pieces (thigh, shin, foot) near and far, each with its joint a
// nearer the body and b farther off (a foot's: under its ankle, on the
// ground).
//
const LEG_PIECES = {
  near: [
    { x: 22, y: 457, w: 139, h: 131, a: { x: 122, y: 490 }, b: { x: 58, y: 556 } },
    { x: 172, y: 464, w: 87, h: 151, a: { x: 226, y: 488 }, b: { x: 236, y: 594 } },
    { x: 272, y: 532, w: 116, h: 80, a: { x: 296, y: 556 }, b: { x: 296, y: 608 } }
  ],
  far: [
    { x: 848, y: 458, w: 126, h: 121, a: { x: 940, y: 488 }, b: { x: 880, y: 549 } },
    { x: 988, y: 462, w: 85, h: 146, a: { x: 1042, y: 486 }, b: { x: 1050, y: 587 } },
    { x: 1089, y: 532, w: 114, h: 82, a: { x: 1113, y: 556 }, b: { x: 1113, y: 610 } }
  ]
}
//
// Its four legs on the drawing: the hip, where its ankle rests, and the step
// group (the legs across from each other step in turn). The far ones stand
// FAR_UP px higher: farther off on the ground.
//
const LEGS = [
  { hip: [262, 612], ankle: 186, far: false, group: 0 },
  { hip: [506, 596], ankle: 506, far: false, group: 1 },
  { hip: [300, 604], ankle: 272, far: true, group: 1 },
  { hip: [566, 596], ankle: 588, far: true, group: 0 }
]
const FAR_UP = 14
//
// The golden leaves on either side of its head: their piece (its stem's end
// a, its tip b), and each one's stem right behind the eye, from the neck's
// joint, and the way it points on the drawing with the head held level.
//
const GILL = { x: 340, y: 687, w: 191, h: 84, a: { x: 527, y: 692 }, b: { x: 343, y: 762 } }
const GILLS = [{ x: 64, y: -60, a: 3.3 }, { x: 57, y: -38, a: 3.02 }, { x: 60, y: -15, a: 2.72 }]
//
// The tail's spikes, tip to root: each one's stalk on the sheet (its middle,
// and the tail's top edge under it), cut SPIKE_W px wide from SPIKE_TOP down
// to SPIKE_ROOT px into the tail; where each stands along the tail (share of
// it from its tip).
//
const SPIKES = [{ x: 56, y: 235 }, { x: 111, y: 233 }, { x: 166, y: 230 }, { x: 223, y: 226 }, { x: 285, y: 220 }]
const SPIKE_W = 34
const SPIKE_TOP = 174
const SPIKE_ROOT = 6
const SPIKE_SIZE = 1.05
const SPIKE_FROM = 0.04
const SPIKE_STEP = 0.19
//
// The tongue: its strand (it is stretched to any length) and the sticky
// bulb at its end, by its neck.
//
const STRAND = { x: 236, y: 849, w: 1270, h: 73 }
const BULB = { x: 58, y: 849, w: 178, h: 73, neck: { x: 230, y: 885 }, tip: { x: 62, y: 885 } }
const BULB_SIZE = 0.72
const STRAND_BAKE_W = 96
const STRAND_BAKE_H = 12
//
// Turning round towards the viewer: the trunk (with its neck low and
// raised) and the head seen from TURN_VIEWS angles between their side view
// and their front, each this deep (half its breadth, drawing px), worked out
// from side pictures TURN_BAKE times the bake's size. Its hips stand HIP_OUT,
// its feet FOOT_OUT, its eyes EYE_OUT and its leaves GILL_OUT off its middle
// line. The trunk is laid of slices, each SLICE_OVERLAP times its length: a
// thick neck held up opens them wide at the throat.
//
const TURN_VIEWS = 8
const TURN_BAKE = 2
const TRUNK_DEPTH = 84
const HEAD_DEPTH = 66
const EYE_OUT = 49
const GILL_OUT = 64
const HIP_OUT = 24
const FOOT_OUT = 84
const SLICE_OVERLAP = 2.2
const BOX = { x1: 10, x2: 760, y1: 372 }
const image = lazyPicture(URL)
const bakedByK = new WeakMap()

/**
 * Bakes the bug's parts once per live k into one atlas (waits for the
 * picture to load). Every part comes with the anchor ({ x, y } in -1..1
 * across its tile) of the point it is drawn round; lengths are world px.
 * @param {Object} k - Kaplay instance
 * @param {number} length - World px from its tail's bend to its snout
 * @param {number} lift - How high its origin is over the ground at rest
 * @returns {Promise<Object|null>} The parts (null if the picture failed to
 *   load): `skin` its strip and `along` the stations' places on it, `skinFill`
 *   the share of the strip's height that is body; `heads` by how far their
 *   mouth is open, `headTurns` and `trunkTurns` ([low, raised]) their views
 *   to the front; `spikes` [{part, at}] by their place along the tail (stations
 *   from its tip); `gill`, `strand`, `bulb`; the legs; the lips,
 *   throat and eye from the neck's joint; `reach` how far ahead its mouth is
 *   {low, raised}; `box` round it
 */
export async function load(k, length, lift) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  const unit = Pose.unitFor(length)
  const rects = [CREATURE, ...LEG_PIECES.near, ...LEG_PIECES.far, GILL, { ...STRAND, x: BULB.x, w: STRAND.x + STRAND.w - BULB.x }]
  const [creature, ...cuts] = cutSheetPieces(img, rects)
  const atlas = createCanvasAtlasBuilder(ATLAS, { filter: 'linear' })
  const pose = Pose.create(unit, lift)
  Pose.solve(pose, { raise: 1, curl: 1 })
  const along = Pose.skinPlaces(pose)
  const skin = straightSkin(creature, unit)
  const headScale = unit * HEAD_SIZE
  const neckHalf = pose.line[Pose.STATIONS - 1].half / headScale
  const heads = JAWS.map(open => headOf(creature, open, neckHalf))
  const joint = { x: JOINT.x - HEAD.x, y: JOINT.y - HEAD.y }
  const [low, raised] = [0, 1].map(raise => trunkTurns(atlas, skin, pose, along, raise))
  const tongue = cuts.pop()
  const gill = cuts.pop()
  const pieces = [...LEG_PIECES.near, ...LEG_PIECES.far].map((piece, i) => legPiece(atlas, cuts[i], piece, unit * LEG_SIZE, GRAIN_SEED + i))
  const legs = { near: pieces.slice(0, LEG_PIECES.near.length), far: pieces.slice(LEG_PIECES.near.length) }
  const out = {
    unit,
    along,
    skinFill: 1 - SKIN_PAD * 2 / skin.height,
    headTurns: turnsOf(atlas, heads[0], headScale, joint, HEAD_DEPTH / HEAD_SIZE, GRAIN_SEED + 21),
    trunkTurns: [low, raised],
    heads: heads.map((canvas, i) => part(atlas, canvas, headScale, joint, GRAIN_SEED + 30 + i)),
    spikes: SPIKES.map((spike, i) => spikeOf(atlas, creature, spike, i, unit * SPIKE_SIZE)),
    gill: axisPart(atlas, gill, GILL, unit * GILL_SIZE, GRAIN_SEED + 41),
    gills: GILLS.map(({ x, y, a }) => ({ x: x * unit, y: y * unit, a })),
    gillOut: GILL_OUT * unit,
    bulb: bulbOf(atlas, tongue, unit),
    strand: strandOf(atlas, tongue),
    skin: { tile: atlas.register(graded(skin, GRAIN_SEED + 20)) },
    legs: LEGS.map(leg => legOf(leg, leg.far ? legs.far : legs.near, pose)),
    hipOut: HIP_OUT * unit,
    footOut: FOOT_OUT * unit,
    lips: fromJoint(LIPS, headScale),
    throat: fromJoint(THROAT, headScale),
    eye: { ...fromJoint(EYE, headScale), pupilR: PUPIL_R * headScale, travel: (EYE.r - PUPIL_R) * headScale, out: EYE_OUT * unit },
    reach: reachOf(pose, headScale),
    box: { x1: Pose.fromDrawing(pose, BOX.x1, 0).x, x2: Pose.fromDrawing(pose, BOX.x2, 0).x, y1: Pose.fromDrawing(pose, 0, BOX.y1).y }
  }
  atlas.build(k)
  bakedByK.set(k, out)
  creature.width = 0
  tongue.width = 0
  return out
}

/**
 * Gives the picture back (a level that never draws it is running): what is
 * baked of them stays; load takes them anew for a k it has not baked for.
 */
export function release() {
  forgetPicture(image)
}
//
// A canvas graded and grained like the forest's baked material (the grain's
// blocks as large on the screen as everyone's).
//
function graded(canvas, seed) {
  applyForestLayerGradeToCanvas(canvas, {
    ...FOREST_LAYER_GRADE.material,
    grainBlockSize: forestFilmGrainBlockPxForTier('gameplay') * BAKE
  }, seed)
  return canvas
}
function resized(src, scale) {
  return cutPicture(src, { x: 0, y: 0, w: src.width, h: src.height }, scale)
}
//
// A part `size` world px per px of its cut, drawn round a point on that.
//
function part(atlas, cut, size, pivot, seed) {
  const anchor = { x: pivot.x / cut.width * 2 - 1, y: pivot.y / cut.height * 2 - 1 }
  return { tile: atlas.register(graded(resized(cut, size * BAKE), seed)), anchor, shrink: 1 / BAKE }
}
//
// A part drawn round its joint a: the way from a to b on it, and how long
// that is.
//
function axisPart(atlas, cut, piece, size, seed) {
  const { a, b } = piece
  return {
    ...part(atlas, cut, size, { x: a.x - piece.x, y: a.y - piece.y }, seed),
    axis: Math.atan2(b.y - a.y, b.x - a.x),
    len: Math.hypot(b.x - a.x, b.y - a.y) * size
  }
}
//
// A spike of the tail, cut off the creature, drawn round its stalk's root.
//
function spikeOf(atlas, creature, { x, y }, i, size) {
  const cut = cutPicture(creature, { x: x - SPIKE_W / 2 - CREATURE.x, y: SPIKE_TOP - CREATURE.y, w: SPIKE_W, h: y + SPIKE_ROOT - SPIKE_TOP }, 1)
  return {
    part: part(atlas, cut, size, { x: SPIKE_W / 2, y: y - SPIKE_TOP }, GRAIN_SEED + 50 + i),
    at: (SPIKE_FROM + SPIKE_STEP * i) * (Pose.TAIL_STATIONS - 1)
  }
}
function legPiece(atlas, cut, piece, size, seed) {
  return axisPart(atlas, cut, piece, size, seed)
}
function legOf({ hip, ankle, far, group }, pieces, pose) {
  return {
    hip: Pose.fromDrawing(pose, hip[0], hip[1]),
    rest: Pose.fromDrawing(pose, ankle, 0).x,
    up: far ? FAR_UP * pose.unit : 0,
    far,
    group,
    pieces
  }
}
//
// The creature's skin from its tail to its neck with its edges pulled
// straight: every column of it stretched over the strip's whole height
// (SKIN_PAD clear px at either edge, for a soft rim).
//
function straightSkin(creature, unit) {
  const { width, height } = creature
  const px = creature.getContext('2d').getImageData(0, 0, width, height).data
  const canvas = document.createElement('canvas')
  canvas.width = Math.round((SKIN.x2 - SKIN.x1) * HEAD_SIZE * unit * BAKE * TURN_BAKE)
  canvas.height = Math.round(TRUNK_DEPTH * 2 * unit * BAKE * TURN_BAKE)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const step = (SKIN.x2 - SKIN.x1) / canvas.width
  for (let x = 0; x < canvas.width; x++) {
    const from = SKIN.x1 - CREATURE.x + x * step
    const { top, bottom } = edgesOf(px, width, height, Math.floor(from))
    ctx.drawImage(creature, from, top, step, bottom - top, x, SKIN_PAD, 1, canvas.height - SKIN_PAD * 2)
  }
  return canvas
}
function edgesOf(px, width, height, x) {
  let top = 0
  let bottom = height
  while (top < height && px[(top * width + x) * 4 + 3] < SOLID_ALPHA) top++
  while (bottom > top && px[((bottom - 1) * width + x) * 4 + 3] < SOLID_ALPHA) bottom--
  return { top, bottom }
}
//
// The head with its mouth `open` so far, its painted pupil gone, its back
// widened to a neck of `neckHalf` px and its edge fading out over that.
//
function headOf(creature, open, neckHalf) {
  const canvas = document.createElement('canvas')
  canvas.width = HEAD.w
  canvas.height = HEAD.h + NAPE.room
  const ctx = canvas.getContext('2d')
  for (let x = 0; x < HEAD.w; x++) shutColumn(ctx, creature, x, 1 - open, neckHalf)
  const { x, y, r } = PAINTED_PUPIL
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = FOREST_PAL.appleBug.eyeWhite
  ctx.beginPath()
  ctx.arc(x - HEAD.x, y - HEAD.y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalCompositeOperation = 'destination-in'
  const fade = ctx.createLinearGradient(0, 0, HEAD_FADE, 0)
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
  fade.addColorStop(1, 'rgba(0, 0, 0, 1)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return canvas
}
//
// One column of the head, its lips brought together by `shut` of the gap
// between them; behind the mouth it is widened to the neck (NAPE).
//
function shutColumn(ctx, creature, x, shut, neckHalf) {
  const from = HEAD.x - CREATURE.x + x
  const at = HEAD.x + x
  const column = (y, h, to, toH) => h > 0 && toH > 0 && ctx.drawImage(creature, from, y, 1, h, x, to, 1, toH)
  if (at < UPPER_LIP[0][0]) {
    const wide = napeShare(at)
    const size = 1 + (neckHalf / NAPE.half - 1) * wide
    const middle = NAPE.y - HEAD.y
    column(0, HEAD.h, middle + (JOINT.y - NAPE.y) * wide - middle * size, HEAD.h * size)
    return
  }
  const upper = lipAt(UPPER_LIP, at) - HEAD.y
  const lower = lipAt(LOWER_LIP, at) - HEAD.y
  const gap = (lower - upper) * shut
  const down = gap * LIP_DOWN.share * Math.max(0, Math.min(1, (at - LIP_DOWN.from) / (LIP_DOWN.to - LIP_DOWN.from)))
  column(upper, lower - upper, upper + down, lower - upper - gap)
  column(0, upper, down, upper)
  column(lower, HEAD.h - lower, lower - gap + down, HEAD.h - lower + gap * (1 - CHIN_UP) - down)
}
//
// How much of the neck's width a column of the head takes: 1 at the joint,
// easing to 0 at the eye.
//
function napeShare(x) {
  const u = Math.max(0, Math.min(1, (NAPE.to - x) / (NAPE.to - NAPE.from)))
  return u * u * (3 - 2 * u)
}
function lipAt(lip, x) {
  const i = Math.max(1, lip.findIndex(p => p[0] >= x))
  const [ax, ay] = lip[i - 1]
  const [bx, by] = lip[i]
  return ay + (by - ay) * (x - ax) / (bx - ax)
}
//
// The trunk and neck in one pose painted off the strip, from the side and
// on round to the front.
//
function trunkTurns(atlas, skin, pose, along, raise) {
  Pose.solve(pose, { raise, curl: 1 })
  const line = pose.line.slice(Pose.TAIL_STATIONS - 1)
  const places = along.slice(Pose.TAIL_STATIONS - 1)
  const size = BAKE * TURN_BAKE
  const x1 = Math.min(...line.map(p => p.x - p.half))
  const y1 = Math.min(...line.map(p => p.y - p.half))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((Math.max(...line.map(p => p.x + p.half)) - x1) * size)
  canvas.height = Math.ceil((Math.max(...line.map(p => p.y + p.half)) - y1) * size)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const b = line[i]
    const from = places[i - 1] * skin.width
    const wide = (places[i] - places[i - 1]) * skin.width
    ctx.setTransform((b.x - a.x) * size / wide, (b.y - a.y) * size / wide, -a.nx * a.half * 2 * size / skin.height, -a.ny * a.half * 2 * size / skin.height, (a.x + a.nx * a.half - x1) * size, (a.y + a.ny * a.half - y1) * size)
    ctx.drawImage(skin, from, 0, wide * SLICE_OVERLAP, skin.height, 0, 0, wide * SLICE_OVERLAP, skin.height)
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const pivot = { x: -x1 * size, y: -y1 * size }
  const views = turnsOf(atlas, canvas, 1 / size, pivot, TRUNK_DEPTH * pose.unit * size, GRAIN_SEED + 22 + raise)
  canvas.width = 0
  return views
}
//
// A side view (`size` world px per px of it) turned from its first step off
// the side on to its front, each view drawn round the pivot.
//
function turnsOf(atlas, side, size, pivot, depth, seed) {
  const yaws = Array.from({ length: TURN_VIEWS }, (_, i) => (i + 1) / TURN_VIEWS * Math.PI / 2)
  return TurnedView.create(side, { pivotX: pivot.x, depth, yaws })
    .map(view => part(atlas, view, size, { x: view.width / 2, y: pivot.y }, seed))
}
function fromJoint(p, scale) {
  return { x: (p.x - JOINT.x) * scale, y: (p.y - JOINT.y) * scale }
}
//
// How far ahead of its origin its lips are with its neck low and raised.
//
function reachOf(pose, headScale) {
  const lips = fromJoint(LIPS, headScale)
  const [low, raised] = [0, 1].map(raise => {
    Pose.solve(pose, { raise, curl: 1 })
    const { x, a } = pose.joint
    return x + lips.x * Math.cos(a) - lips.y * Math.sin(a)
  })
  return { low, raised }
}
function bulbOf(atlas, tongue, unit) {
  const cut = cutPicture(tongue, { x: 0, y: 0, w: BULB.w, h: BULB.h }, 1)
  return axisPart(atlas, cut, { ...BULB, a: BULB.neck, b: BULB.tip }, unit * BULB_SIZE, GRAIN_SEED + 42)
}
//
// The strand, small and even all along: it is stretched over the screen.
//
function strandOf(atlas, tongue) {
  const canvas = document.createElement('canvas')
  canvas.width = STRAND_BAKE_W
  canvas.height = STRAND_BAKE_H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  const px = tongue.getContext('2d').getImageData(0, 0, tongue.width, tongue.height).data
  const { top, bottom } = edgesOf(px, tongue.width, tongue.height, STRAND.x - BULB.x + Math.round(STRAND.w / 2))
  ctx.drawImage(tongue, STRAND.x - BULB.x, top, STRAND.w, bottom - top, 0, 1, canvas.width, canvas.height - 2)
  return { tile: atlas.register(canvas) }
}
