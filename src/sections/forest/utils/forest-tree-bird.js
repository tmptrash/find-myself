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
  sprite: 'forest0-tree-bird-v3',
  scale: 0.056,
  seed: 8800,
  puff: 0.05,
  body: [140, 192, 718, 304],
  outline: {
    deep: 98,
    cuts: [[207, 668, 722], [214, 636, 743], [224, 619, 759], [236, 601, 773], [250, 578, 784], [264, 557, 793], [280, 520, 790], [296, 480, 790], [312, 410, 788], [328, 345, 780], [346, 312, 768], [364, 292, 754], [384, 252, 740], [404, 206, 717], [422, 168, 697], [434, 158, 680], [446, 184, 659], [460, 268, 622], [472, 340, 576], [481, 410, 500], [486, 440, 476]],
    innerY: [222, 466]
  },
  beak: { cuts: [[782, 264, 310, 32], [800, 266, 306, 27], [820, 268, 299, 19], [838, 273, 290, 10], [851, 279, 282, 3]] },
  axis: { x: 505, y: 578 },
  middle: { x: 520, y: 372 },
  neck: { x: 668, y: 312 },
  head: { x: 0.95, y: -0.31, from: 60, to: 230 },
  eye: { x: 738, y: 284, r: 25, pupil: 19 },
  cheek: [672, 276, 30, 30],
  mouth: {
    hole: [[782, 295.5], [796, 292.5], [812, 289], [830, 285], [851, 280.5], [851, 284], [812, 304], [793, 311], [786, 303]],
    maw: [[781, 295], [796, 292], [826, 286], [814, 297], [800, 305], [792, 309]]
  },
  pieces: {
    jaw: { rect: [776, 276, 80, 40], root: [0, 0], along: 0, box: [776, 276, 856, 316], clip: [[780, 294.5], [796, 291.5], [812, 288], [830, 284], [850, 279.5], [851, 282], [812, 304], [793, 311.5], [786, 303]] },
    wingNear: { rect: [888, 36, 502, 290], root: [1330, 112], along: 2.772, box: [-50, -134, 472, 116] },
    wingFar: { rect: [888, 326, 502, 290], root: [1330, 402], along: 2.772, box: [-50, -134, 472, 116] },
    tail: { rect: [44, 694, 270, 228], root: [296, 900], along: -2.58, box: [-24, -112, 292, 122] },
    legNear: { rect: [412, 696, 224, 270], root: [520, 930], along: 0, box: [-108, -234, 116, 36] },
    legFar: { rect: [688, 696, 236, 270], root: [806, 930], along: 0, box: [-118, -234, 118, 36] },
    crestBig: { rect: [958, 714, 306, 216], root: [1248, 918], along: -2.575, box: [-18, -66, 352, 100] },
    crestSmall: { rect: [1304, 704, 152, 224], root: [1437, 918], along: -2.112, box: [-16, -60, 254, 66] }
  }
})
//
// The wings: the shoulder, half the breadth between them (z). Folded a wing lies along the side as painted, FOLDED of its size,
// turned by `hug`. Spread it goes out sideways, up and down as it beats (rad: PI / 2 up), swept back a little; its tip comes
// after the rest by BEND rad. Seen a little from above: what is nearer lies LOOK_DOWN of that lower.
//
const SHOULDER = { x: 640, y: 352, z: 84 }
const FOLDED = { size: 0.84, hug: 0.02, along: 2.772 }
const SPREAD = { size: 1.1, back: 0.34, chord: 1.02, dip: 0.12 }
const BEND = 0.3
const CUTS = 5
const LOOK_DOWN = 0.2
//
// The tail: from the rump back and down by `down` rad.
//
const TAIL = { x: 262, y: 412, down: 0.22, size: 0.84 }
//
// The legs: where the feet stand by the axis, a leg's size; drawn up in flight a foot is TUCKED.x, .y off there and turned back by .turn.
// TOES: how far the toes spread to the sides, for a bird seen from the front.
//
const FEET = [{ name: 'legFar', x: 34, z: -40 }, { name: 'legNear', x: -16, z: 40 }]
const LEG = 0.86
const TUCKED = { x: -120, y: -128, turn: 1.15 }
const TOES = 0.35
//
// The crest's two leaves, from the top of the head: which way they lie at rest (as painted).
//
const LEAVES = [{ name: 'crestBig', x: 676, y: 214, along: -2.6 }, { name: 'crestSmall', x: 704, y: 212, along: -2.15 }]
//
// The lower half of the beak: it opens round its hinge by `open` rad at the most, laid in cuts along the beak (picture X's).
//
const JAW = { x: 786, y: 296, open: 0.95, cuts: [776, 796, 816, 856] }
const TIP = { x: 851, y: 281 }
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
