import * as BirdBody from './forest-bird-body.js'
import { lazyPicture, pictureOf } from './forest-picture.js'
//
// The little green bird of the forest's trees, put together from the pieces of assets/forest/bird.png: the body with
// the head, a tail, two legs, two wings, two leaves of a crest. The painting's eye is blank: the pupil is drawn on it.
// How it lives is told in components/tree-birds.js.
//
const URL = 'forest/compact/bird.webp'
const CREST = 0.52
const KIND = BirdBody.kindOf({
  sprite: 'forest0-tree-bird-v2',
  scale: 0.06,
  seed: 8800,
  body: [196, 68, 586, 524],
  outline: {
    deep: 205,
    cuts: [[74, 553, 561], [84, 505, 610], [98, 474, 640], [116, 432, 668], [140, 394, 690], [164, 372, 698], [190, 344, 698], [218, 312, 716], [256, 280, 726], [304, 254, 732], [354, 234, 734], [404, 220, 724], [452, 218, 700], [496, 240, 662], [532, 272, 624], [558, 322, 580], [574, 380, 526], [582, 440, 480]]
  },
  beak: { cuts: [[690, 166, 211, 50], [708, 163, 213, 44], [730, 164, 208, 33], [756, 168, 194, 19], [782, 175, 184, 4]] },
  axis: { x: 474, y: 676 },
  middle: { x: 470, y: 350 },
  neck: { x: 548, y: 270 },
  head: { x: 0, y: -1, from: -140, to: 140 },
  eye: { x: 628, y: 186, r: 25, pupil: 20 },
  cheek: [560, 200, 34, 34],
  mouth: {
    hole: [[699, 199.5], [712, 196], [732, 190.5], [752, 185], [783, 180.5], [783, 186], [726, 217], [717, 214], [704, 209]],
    maw: [[697, 199], [712, 194], [742, 186.5], [728, 201], [718, 213], [704, 209]]
  },
  pieces: {
    jaw: { rect: [684, 172, 98, 48], root: [0, 0], along: 0, box: [684, 172, 782, 220], clip: [[688, 199], [700, 196.5], [712, 193.5], [732, 188], [752, 182.8], [770, 179.8], [781, 179.5], [781, 184], [724, 217], [714, 215.5], [700, 209.5], [690, 202.5]] },
    wingNear: { rect: [890, 34, 490, 284], root: [1330, 110], along: 2.772, box: [-46, -132, 466, 112] },
    wingFar: { rect: [890, 320, 490, 286], root: [1330, 398], along: 2.772, box: [-46, -132, 466, 112] },
    tail: { rect: [46, 658, 272, 312], root: [290, 950], along: -2.292, box: [-24, -120, 338, 144] },
    legNear: { rect: [416, 702, 220, 266], root: [520, 935], along: 0, box: [-104, -233, 116, 33] },
    legFar: { rect: [704, 706, 226, 260], root: [802, 936], along: 0, box: [-98, -230, 128, 30] },
    crestBig: { rect: [970, 724, 304, 212], root: [1260, 928], along: -2.562, box: [-18, -50, 354, 110] },
    crestSmall: { rect: [1324, 702, 132, 236], root: [1437, 928], along: -2.017, box: [-16, -44, 260, 80] }
  }
})
//
// The wings: the shoulder, half the breadth between them (z). Folded a wing lies along the side as painted, FOLDED of its size,
// turned by `hug`. Spread it goes out sideways, up and down as it beats (rad: PI / 2 up), swept back a little; its tip comes
// after the rest by BEND rad. Seen a little from above: what is nearer lies LOOK_DOWN of that lower.
//
const SHOULDER = { x: 512, y: 288, z: 176 }
const FOLDED = { size: 0.8, hug: 0.06, along: 2.772 }
const SPREAD = { size: 1.1, back: 0.34, chord: 1.02, dip: 0.12 }
const BEND = 0.3
const CUTS = 5
const LOOK_DOWN = 0.2
//
// The tail: from the rump back and down by `down` rad.
//
const TAIL = { x: 238, y: 452, down: 0.44, size: 0.84 }
//
// The legs: where the feet stand by the axis, a leg's size; drawn up in flight a foot is TUCKED.x, .y off there and turned back by .turn.
// TOES: how far the toes spread to the sides, for a bird seen from the front.
//
const FEET = [{ name: 'legFar', x: 40, z: -58 }, { name: 'legNear', x: -16, z: 58 }]
const LEG = 0.86
const TUCKED = { x: -120, y: -128, turn: 1.15 }
const TOES = 0.35
//
// The crest's two leaves, from the top of the head: which way they lie at rest (as painted).
//
const LEAVES = [{ name: 'crestBig', x: 586, y: 104, along: -2.5 }, { name: 'crestSmall', x: 612, y: 104, along: -2.0 }]
//
// The lower half of the beak: it opens round its hinge by `open` rad at the most, laid in cuts along the beak (picture X's).
//
const JAW = { x: 696, y: 200, open: 0.95, cuts: [684, 704, 723.4, 782] }
const TIP = { x: 783, y: 184 }
const jawDepth = JAW.cuts.map(x => [0, 1].map(edge => BirdBody.beakDepth(KIND, x, KIND.pieces.jaw.box[1 + edge * 2])))
const picture = lazyPicture(URL, img => BirdBody.cutSheet(img, KIND), true)
const from = { x: 0, y: 0, z: 0 }
const right = { x: 0, y: 0, z: 0 }
const down = { x: 0, y: 0, z: 0 }
const rest = { x: 0, y: 0 }
const spread = { x: 0, y: 0, z: 0 }
const edges = [{ x: 0, y: 0 }, { x: 0, y: 0 }]
let sheet = null

/**
 * Waits for the bird's sheet (once per page: it is small, and kept).
 * @returns {Promise<void>}
 */
export async function loadTreeBird() {
  sheet ??= await pictureOf(picture)
}

/**
 * What a flock of them is drawn with.
 * @param {Object} k - Kaplay inst
 * @returns {Object|null} Body inst (forest-bird-body.js), null if the picture is not there
 */
export function create(k) {
  return sheet && BirdBody.create(k, KIND, sheet)
}

/**
 * How high a bird of size 1 is over its feet (world px).
 * @returns {number}
 */
export function height() {
  return (KIND.axis.y - KIND.body[1]) * KIND.scale
}

/**
 * Where the tip of a bird's beak is, its head held straight.
 * @param {Object} pose - As lay()'s
 * @param {{x: number, y: number}} out - Written
 */
export function beakTip({ x, y, size, yaw, pitch, lift }, out) {
  const { axis, middle, scale } = KIND
  const px = scale * size
  const ahead = TIP.x - middle.x
  const over = TIP.y - middle.y
  const cos = Math.cos(pitch)
  const sin = Math.sin(pitch)
  out.x = x + (middle.x + ahead * cos - over * sin - axis.x) * Math.cos(yaw) * px
  out.y = y + (middle.y + ahead * sin + over * cos - axis.y) * px - lift
}

/**
 * Lays one bird into the flock's mesh.
 * @param {Object} inst - Body inst
 * @param {Object} pose - As forest-bird-body.js take()'s, and
 * @param {number} pose.open - The wings: 0 folded … 1 spread
 * @param {number} pose.gape - How wide its beak is open: 0 … 1
 * @param {number} pose.beat - How far up the spread wings are (rad)
 * @param {number} pose.follow - How far their tips stay behind: -1 … 1
 * @param {number} pose.tuck - The legs: 0 standing … 1 drawn up
 * @param {number} pose.tail - The tail lower than at rest (rad)
 * @param {number} pose.crest - The crest laid back (rad)
 */
export function lay(inst, pose) {
  BirdBody.take(inst, pose)
  const near = inst.cos >= 0 ? 1 : -1
  FEET.forEach(foot => layLeg(inst, foot))
  layWing(inst, near > 0 ? 'wingFar' : 'wingNear', -near)
  layTail(inst)
  LEAVES.forEach(leaf => layLeaf(inst, leaf))
  BirdBody.layBody(inst)
  layJaw(inst, -near)
  layJaw(inst, near)
  layWing(inst, near > 0 ? 'wingNear' : 'wingFar', near)
}
function layLeg(inst, { name, x, z }) {
  const { axis } = inst.kind
  const { tuck } = inst.pose
  const turn = TUCKED.turn * tuck
  set(from, axis.x + x + TUCKED.x * tuck, axis.y + TUCKED.y * tuck, z)
  set(right, Math.cos(turn) * LEG, Math.sin(turn) * LEG, TOES * LEG)
  set(down, -Math.sin(turn) * LEG, Math.cos(turn) * LEG, 0)
  BirdBody.layPiece(inst, name, from, right, down, 0, true)
}
function layTail(inst) {
  const turn = Math.PI - TAIL.down - inst.pose.tail
  layAlong(inst, 'tail', TAIL.x, TAIL.y, turn, TAIL.size, 0)
}
function layLeaf(inst, { name, x, y, along }) {
  layAlong(inst, name, x, y, along - inst.pose.crest, CREST, 1)
}
function layJaw(inst, side) {
  const [, y1, , y2] = inst.kind.pieces.jaw.box
  const turn = inst.pose.gape * JAW.open
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  JAW.cuts.forEach((x, i) => {
    layJawPoint(inst, edges[0], x - JAW.x, y1 - JAW.y, cos, sin, jawDepth[i][0] * side)
    layJawPoint(inst, edges[1], x - JAW.x, y2 - JAW.y, cos, sin, jawDepth[i][1] * side)
    BirdBody.layCut(inst, 'jaw', x, edges[0], edges[1], i === 0)
  })
}
function layJawPoint(inst, out, ahead, under, cos, sin, z) {
  const at = BirdBody.place(inst, JAW.x + ahead * cos - under * sin, JAW.y + ahead * sin + under * cos, z, 1)
  out.x = at.x
  out.y = at.y
}
function layAlong(inst, name, x, y, turn, size, head) {
  const cos = Math.cos(turn) * size
  const sin = Math.sin(turn) * size
  set(from, x, y, 0)
  set(right, cos, sin, 0)
  set(down, -sin, cos, 0)
  BirdBody.layPiece(inst, name, from, right, down, head)
}
//
// A wing, cut by cut from the shoulder to its tip: between its folded and its spread shape as it opens.
//
function layWing(inst, name, side) {
  const { pose, kind } = inst
  const [u1, v1, u2, v2] = kind.pieces[name].box
  const turn = FOLDED.along + FOLDED.hug
  const cos = Math.cos(turn) * FOLDED.size
  const sin = Math.sin(turn) * FOLDED.size
  const { open } = pose
  const step = (u2 - u1) / CUTS
  spread.x = -u1 * SPREAD.back
  spread.y = 0
  spread.z = 0
  for (let i = 0; i <= CUTS; i++) {
    const u = u1 + step * i
    const up = pose.beat - pose.follow * BEND * i / CUTS
    if (i) {
      spread.x -= step * SPREAD.back * SPREAD.size
      spread.y -= step * Math.sin(up) * SPREAD.size
      spread.z += step * Math.cos(up) * SPREAD.size
    }
    rest.x = cos * u
    rest.y = sin * u
    layEdge(inst, edges[0], side, open, rest.x - sin * v1, rest.y + cos * v1, v1)
    layEdge(inst, edges[1], side, open, rest.x - sin * v2, rest.y + cos * v2, v2)
    BirdBody.layCut(inst, name, u, edges[0], edges[1], i === 0)
  }
}
//
// One point of a cut: folded at (x, y) from the shoulder, spread `v` across the wing from `spread`.
//
function layEdge(inst, out, side, open, x, y, v) {
  const { pose, kind } = inst
  const foldedShare = 1 - open
  const at = BirdBody.place(
    inst,
    SHOULDER.x + x * foldedShare + (spread.x + v * SPREAD.chord) * open,
    SHOULDER.y + y * foldedShare + (spread.y - v * SPREAD.dip) * open,
    side * (SHOULDER.z + spread.z * open),
    0
  )
  out.x = at.x
  out.y = at.y + at.depth * LOOK_DOWN * open * kind.scale * pose.size
}
function set(v, x, y, z) {
  v.x = x
  v.y = y
  v.z = z
}
