import { forgetPicture, lazyPicture, pictureOf, cutPicture, cutSheetPieces } from './forest-picture.js'
import { FOREST_LAYER_GRADE, applyForestLayerGradeToCanvas, FOREST_GRAIN_BLOCK_PX } from './forest-parallax-grain.js'
import { createCanvasAtlasBuilder } from '../../../utils/helper.js'
import { insideOf } from '../../../utils/limb-inside.js'
import { FOREST_PAL } from './forest-palette.js'
import * as TurnedView from './forest-turned-view.js'
import * as Pose from './forest-apple-bug-pose.js'

//
// Parts of the apple bug — a lizard — cut from assets/forest/apple_bug.png
// (its body in one piece, its tail's tip and its neck held up; its legs and
// its tongue apart). Baked BAKE times their world size into one smooth atlas
// once per live k, graded and grained like the forest's other baked material.
// The picture loads once first asked for (lazyPicture).
//
// Its skin from the tail's tip to the neck is one strip, pulled straight along
// the painted body's middle line (SPINE) and laid along the body's line
// (forest-apple-bug-pose.js) each frame; its head is a part of its own that
// turns on the neck's joint, fading into the strip over the px of its middle
// line that HEAD_FADE says (back from the joint).
//
const URL = 'forest/compact/apple_bug.webp'
const ATLAS = 'forest0-apple-bug-v11'
const GRAIN_SEED = 6501
const BAKE = 2
const CREATURE = { x: 36, y: 20, w: 1576, h: 390 }
const SKIN_PAD = 2
const SOLID_ALPHA = 60
//
// The painted body's middle line from its tail's tip to the neck's joint, with
// half its thickness across that line (sheet px).
//
const SPINE = [
  { x: 54, y: 196, half: 11 },
  { x: 80, y: 237, half: 31.2 },
  { x: 118, y: 267, half: 37.5 },
  { x: 160, y: 290, half: 42 },
  { x: 206, y: 305, half: 46 },
  { x: 253, y: 315, half: 49 },
  { x: 301, y: 320, half: 52.5 },
  { x: 349, y: 322, half: 56.2 },
  { x: 397, y: 322, half: 62 },
  { x: 445, y: 317, half: 69.2 },
  { x: 493, y: 313, half: 78 },
  { x: 540, y: 303, half: 88.5 },
  { x: 588, y: 299, half: 101 },
  { x: 635, y: 286, half: 112 },
  { x: 682, y: 276, half: 123.2 },
  { x: 724, y: 271, half: 130.2 },
  { x: 772, y: 268, half: 135 },
  { x: 820, y: 264, half: 139.5 },
  { x: 868, y: 261, half: 142.5 },
  { x: 964, y: 258, half: 144.2 },
  { x: 1060, y: 257, half: 141.2 },
  { x: 1108, y: 255, half: 137.5 },
  { x: 1156, y: 250, half: 133.2 },
  { x: 1203, y: 240, half: 128.8 },
  { x: 1262, y: 220, half: 128 }
]
//
// The way of that line at a place is read over SPINE_SPAN px to either side.
//
const SPINE_SPAN = 24
//
// The head on the creature (sheet px): its box, the joint it turns on, its
// eye (the white's middle and radius; the pupil on it is drawn live), the
// front of its open mouth and the throat its tongue comes from.
//
const HEAD = { x: 1130, y: 20, w: 482, h: 390 }
const HEAD_FADE = { from: 80, to: 22 }
const JOINT = { x: 1262, y: 220 }
const EYE = { x: 1433, y: 125, r: 57 }
const PUPIL_R = 23
const LIPS = { x: 1580, y: 232 }
const THROAT = { x: 1490, y: 232 }
//
// Its mouth is painted shut: opened, every column of the head from the
// mouth's corner to the snout is parted along the line between its lips
// (MOUTH). The lower jaw goes down by up to GAPE px at the snout, the upper lip
// up by LIP_UP of that from LIP_UP_FROM on, past the eye's rim; the chin under
// it starts going down at CHIN.from already, by a soft bend (CHIN.bend), so it
// stays one smooth line. Between the lips shows the inside of the mouth, ending
// before the snout in a hollow edge (MOUTH_HOLLOW: how far to the front that
// comes in its middle), rimmed MOUTH_RIM px wide. JAWS: how far open each baked
// head is.
//
const MOUTH = [[1438, 219], [1466, 218], [1502, 218], [1526, 212], [1550, 206], [1574, 203], [1604, 208]]
const SNOUT_X = 1596
const GAPE = 95
const LIP_UP = 0.25
const LIP_UP_FROM = 1500
const CHIN = { from: 1370, bend: 1.6 }
const MOUTH_END = 1578
const MOUTH_HOLLOW = 0.5
const MOUTH_RIM = 5
const JAWS = [0, 0.34, 0.67, 1]
//
// How large the parts are over the drawing the pose is measured on
// (forest-apple-bug-pose.js): the head (and the skin), the legs.
//
const HEAD_SIZE = 0.595
const LEG_SIZE = 0.66
//
// Its legs' pieces (thigh, shin, foot) near and far, each with its joint a
// nearer the body and b farther off (a foot's: under its ankle, on the
// ground).
//
const LEG_PIECES = {
  near: [
    { x: 13, y: 447, w: 147, h: 143, a: { x: 118, y: 486 }, b: { x: 54, y: 552 } },
    { x: 151, y: 452, w: 104, h: 170, a: { x: 217, y: 487 }, b: { x: 223, y: 590 } },
    { x: 256, y: 527, w: 135, h: 104, a: { x: 285, y: 558 }, b: { x: 285, y: 618 } }
  ],
  far: [
    { x: 830, y: 446, w: 145, h: 144, a: { x: 935, y: 485 }, b: { x: 870, y: 551 } },
    { x: 976, y: 452, w: 100, h: 167, a: { x: 1034, y: 487 }, b: { x: 1044, y: 589 } },
    { x: 1077, y: 528, w: 130, h: 103, a: { x: 1105, y: 558 }, b: { x: 1105, y: 618 } }
  ]
}
const LEG_INSIDE = { by: 6, soft: 18 }
//
// Its four legs on the drawing: the hip, where its ankle rests, the step
// group (the legs across from each other step together) and which way its
// knee points: a lizard's hind knees ahead, its elbows back. The far ones
// stand FAR_UP px higher: farther off on the ground.
//
const LEGS = [
  { hip: [262, 612], ankle: 226, far: false, group: 0, knee: 1 },
  { hip: [506, 596], ankle: 518, far: false, group: 1, knee: -1 },
  { hip: [300, 604], ankle: 280, far: true, group: 1, knee: 1 },
  { hip: [566, 596], ankle: 584, far: true, group: 0, knee: -1 }
]
const FAR_UP = 14
//
// The tongue: its strand (it is stretched to any length) and the sticky
// bulb at its end, by its neck.
//
const STRAND = { x: 224, y: 844, w: 1290, h: 90 }
const BULB = { x: 38, y: 844, w: 186, h: 90, neck: { x: 218, y: 890 }, tip: { x: 46, y: 889 } }
const BULB_SIZE = 0.72
const STRAND_BAKE_W = 96
const STRAND_BAKE_H = 12
//
// Turning round towards the viewer: its head seen from TURN_VIEWS angles
// between its side view and its front, HEAD_DEPTH deep (half its breadth,
// drawing px). Its hips stand HIP_OUT, its feet FOOT_OUT and its eyes EYE_OUT
// off its middle line. The skin's strip is as high as the
// trunk is thick (TRUNK_HALF: half of that), SKIN_BAKE times the bake's size.
//
const TURN_VIEWS = 8
const SKIN_BAKE = 2
const TRUNK_HALF = 86
const HEAD_DEPTH = 84
const EYE_OUT = 62
const HIP_OUT = 24
const FOOT_OUT = 84
const BOX = { x1: 10, x2: 760, y1: 372 }
const COLORS = FOREST_PAL.appleBug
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
 *   mouth is open, `headTurns` its views from the side to the front;
 *   `strand`, `bulb`; the legs; the lips,
 *   throat and eye from the neck's joint; `reach` how far ahead its mouth is
 *   {low, raised}; `box` round it
 */
export async function load(k, length, lift) {
  const cached = bakedByK.get(k)
  if (cached) return cached
  const img = await pictureOf(image)
  if (!img) return null
  const unit = Pose.unitFor(length)
  const rects = [CREATURE, ...LEG_PIECES.near, ...LEG_PIECES.far, { ...STRAND, x: BULB.x, w: STRAND.x + STRAND.w - BULB.x }]
  const [creature, ...cuts] = cutSheetPieces(img, rects)
  const atlas = createCanvasAtlasBuilder(ATLAS, { filter: 'linear', singular: true })
  const pose = Pose.create(unit, lift)
  Pose.solve(pose, { raise: 1, curl: 1 })
  const along = Pose.skinPlaces(pose)
  const skin = straightSkin(creature, unit)
  const headScale = unit * HEAD_SIZE
  const heads = JAWS.map(open => headOf(creature, open))
  const joint = { x: JOINT.x - HEAD.x, y: JOINT.y - HEAD.y }
  const tongue = cuts.pop()
  const pieces = [...LEG_PIECES.near, ...LEG_PIECES.far].map((piece, i) => legPiece(atlas, cuts[i], piece, unit * LEG_SIZE, GRAIN_SEED + i))
  const legs = { near: pieces.slice(0, LEG_PIECES.near.length), far: pieces.slice(LEG_PIECES.near.length) }
  const out = {
    unit,
    along,
    skinFill: 1 - SKIN_PAD * 2 / skin.height,
    headTurns: turnsOf(atlas, heads[0], headScale, joint, HEAD_DEPTH / HEAD_SIZE, GRAIN_SEED + 21),
    heads: heads.map((canvas, i) => part(atlas, canvas, headScale, joint, GRAIN_SEED + 30 + i)),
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
    grainBlockSize: FOREST_GRAIN_BLOCK_PX * BAKE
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
// A leg's piece, and its inside to lay over the joints (limb-inside.js).
//
function legPiece(atlas, cut, piece, size, seed) {
  return { ...axisPart(atlas, cut, piece, size, seed), inside: axisPart(atlas, insideOf(cut, LEG_INSIDE), piece, size, seed) }
}
function legOf({ hip, ankle, far, group, knee }, pieces, pose) {
  return {
    hip: Pose.fromDrawing(pose, hip[0], hip[1]),
    rest: Pose.fromDrawing(pose, ankle, 0).x,
    up: far ? FAR_UP * pose.unit : 0,
    far,
    group,
    knee,
    pieces,
    insides: pieces.map(({ inside }) => inside)
  }
}
//
// The creature's skin from its tail to its neck pulled straight: every column
// of the strip is a slice of the body across its middle line, stretched over
// the strip's whole height (SKIN_PAD clear px at either edge, for a soft rim).
//
function straightSkin(creature, unit) {
  const far = spineLengths()
  const long = far[far.length - 1]
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(long * HEAD_SIZE * unit * BAKE * SKIN_BAKE)
  canvas.height = Math.round(TRUNK_HALF * 2 * unit * BAKE * SKIN_BAKE)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const step = canvas.width / long
  for (let x = 0; x < canvas.width; x++) drawSlice(ctx, creature, far, (x + 0.5) / step, x, step)
  return canvas
}
function drawSlice(ctx, creature, far, s, x, step) {
  const { height } = ctx.canvas
  const at = spineAt(far, s)
  const back = spineAt(far, s - SPINE_SPAN)
  const ahead = spineAt(far, s + SPINE_SPAN)
  const long = Math.hypot(ahead.x - back.x, ahead.y - back.y)
  const c = (ahead.x - back.x) / long
  const d = (ahead.y - back.y) / long
  const tall = (height / 2 - SKIN_PAD) / at.half
  const px = at.x - CREATURE.x
  const py = at.y - CREATURE.y
  const from = Math.max(0, Math.floor(px - at.half - SPINE_SPAN))
  const wide = Math.min(creature.width, Math.ceil(px + at.half + SPINE_SPAN)) - from
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, SKIN_PAD, 1, height - SKIN_PAD * 2)
  ctx.clip()
  ctx.setTransform(c * step, -d * tall, d * step, c * tall, x + 0.5 - (px * c + py * d) * step, height / 2 + (px * d - py * c) * tall)
  ctx.drawImage(creature, from, 0, wide, creature.height, from, 0, wide, creature.height)
  ctx.restore()
}
//
// How far along the body's middle line each point of SPINE lies.
//
function spineLengths() {
  const far = [0]
  for (let i = 1; i < SPINE.length; i++) far.push(far[i - 1] + Math.hypot(SPINE[i].x - SPINE[i - 1].x, SPINE[i].y - SPINE[i - 1].y))
  return far
}
function spineAt(far, s) {
  const next = far.findIndex(at => at >= s)
  const i = next < 0 ? SPINE.length - 1 : Math.max(1, next)
  const a = SPINE[i - 1]
  const b = SPINE[i]
  const u = Math.max(0, Math.min(1, (s - far[i - 1]) / (far[i] - far[i - 1])))
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, half: a.half + (b.half - a.half) * u }
}
function edgesOf(px, width, height, x) {
  let top = 0
  let bottom = height
  while (top < height && px[(top * width + x) * 4 + 3] < SOLID_ALPHA) top++
  while (bottom > top && px[((bottom - 1) * width + x) * 4 + 3] < SOLID_ALPHA) bottom--
  return { top, bottom }
}
//
// The head with its mouth `open` so far, its back fading out over the neck,
// straight across the neck's middle line.
//
function headOf(creature, open) {
  const canvas = document.createElement('canvas')
  canvas.width = HEAD.w
  canvas.height = HEAD.h
  const ctx = canvas.getContext('2d')
  const px = creature.getContext('2d').getImageData(0, 0, creature.width, creature.height).data
  open > 0 && paintMouth(ctx, open)
  for (let x = 0; x < HEAD.w; x++) partColumn(ctx, creature, px, x, open)
  ctx.globalCompositeOperation = 'destination-in'
  const back = SPINE[SPINE.length - 2]
  const neck = Math.hypot(JOINT.x - back.x, JOINT.y - back.y)
  const c = (JOINT.x - back.x) / neck
  const d = (JOINT.y - back.y) / neck
  const x = JOINT.x - HEAD.x
  const y = JOINT.y - HEAD.y
  const fade = ctx.createLinearGradient(x - c * HEAD_FADE.from, y - d * HEAD_FADE.from, x - c * HEAD_FADE.to, y - d * HEAD_FADE.to)
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)')
  fade.addColorStop(1, 'rgba(0, 0, 0, 1)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return canvas
}
//
// One column of the head, parted at the mouth's line (behind the mouth only
// its throat is let down a little: CHIN).
//
function partColumn(ctx, creature, px, x, open) {
  const at = HEAD.x + x
  const from = at - CREATURE.x
  const column = (y, h, to, toH) => h > 0 && toH > 0 && ctx.drawImage(creature, from, y, 1, h, x, to, 1, toH)
  if (open === 0 || at < CHIN.from || from >= creature.width) return column(0, HEAD.h, 0, HEAD.h)
  const line = Math.round(lipAt(MOUTH, Math.max(MOUTH[0][0], at)) - HEAD.y)
  const { up, down } = partedAt(at, open)
  const { bottom } = edgesOf(px, creature.width, creature.height, from)
  const chin = GAPE * open * Math.pow(Math.min(1, (at - CHIN.from) / (SNOUT_X - CHIN.from)), CHIN.bend) - up
  column(0, Math.min(line, bottom), -up, Math.min(line, bottom))
  column(line, bottom - line, line + down, bottom + chin - line - down)
}
//
// How far the upper lip has gone up and the lower one down there.
//
function partedAt(at, open) {
  const gap = GAPE * open * Math.max(0, Math.min(1, (at - MOUTH[0][0]) / (SNOUT_X - MOUTH[0][0])))
  const up = gap * LIP_UP * Math.max(0, Math.min(1, (at - LIP_UP_FROM) / (SNOUT_X - LIP_UP_FROM)))
  return { up, down: gap - up }
}
//
// The inside of the open mouth, dark at its corner.
//
function paintMouth(ctx, open) {
  const corner = MOUTH[0][0]
  const lip = (at, way) => {
    const { up, down } = partedAt(at, open)
    return lipAt(MOUTH, at) - HEAD.y + (way < 0 ? -up : down)
  }
  ctx.beginPath()
  for (let at = corner; at <= MOUTH_END; at++) ctx.lineTo(at - HEAD.x, lip(at, -1))
  const top = lip(MOUTH_END, -1)
  const bottom = lip(MOUTH_END, 1)
  ctx.quadraticCurveTo(corner + (MOUTH_END - corner) * MOUTH_HOLLOW - HEAD.x, (top + bottom) / 2, MOUTH_END - HEAD.x, bottom)
  for (let at = MOUTH_END; at >= corner; at--) ctx.lineTo(at - HEAD.x, lip(at, 1))
  ctx.closePath()
  const inside = ctx.createLinearGradient(corner - HEAD.x, 0, MOUTH_END - HEAD.x, 0)
  inside.addColorStop(0, COLORS.throat)
  inside.addColorStop(1, COLORS.mouth)
  ctx.fillStyle = inside
  ctx.fill()
  ctx.lineWidth = MOUTH_RIM
  ctx.strokeStyle = COLORS.lip
  ctx.stroke()
}
function lipAt(lip, x) {
  const i = Math.max(1, lip.findIndex(p => p[0] >= x))
  const [ax, ay] = lip[i - 1]
  const [bx, by] = lip[i]
  return ay + (by - ay) * (x - ax) / (bx - ax)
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
