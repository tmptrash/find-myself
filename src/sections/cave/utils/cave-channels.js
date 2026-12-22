import { createSeededRandom } from '../../../utils/seeded-random.js'
import { noise1 } from '../../../utils/value-noise.js'
import * as Layout from './cave-layout.js'
//
// The channels the upper lake's water has washed down through its soil to
// the chamber under it (Layout.UPPER_LAKE.outlets), each like a root turned
// upside down. From its mouth — a small hole in the ceiling's underside
// where the drops gather (laid MOUTH_UNDER px past its line: whatever of
// it hangs out under the soil is not drawn) — its trunk goes straight up
// to MOUTH_STRAIGHT px over that line (right over its drops), then on up in
// TRUNK_KINKS..+RANGE stretches, each up to TRUNK_SWAY px aside from the
// last, to a fork FORK_AT..+RANGE of the way up to the lake's bed; now and
// then (SIDE_CHANCE at a stretch's end) a side twig leaves it for the bed
// SIDE_REACH..+RANGE px aside (SIDE_W of the trunk's width there). At the
// fork it parts in two branches, or three (THREE of the time), climbing
// TWIG_AT of the way on up, each of those parting in two twigs or three
// that reach BED_OVER px up into the lake. The pieces leaving a fork stand
// FORK_SPREAD px or so apart (each FORK_SPREAD_MIN..+RANGE of it;
// SPREAD_SHRINK of that at the next fork). Water runs down: every piece
// leaves its fork straight up and comes into the next one straight too
// (its way aside is eased), so two streams meet in a narrow Y, with no
// corner. All of it wanders together (WANDER: waves of so many px up the
// soil, so many px aside; none at the mouth, all of it WANDER_IN px over
// it), and each piece bows up to BOW px of its own. It widens from
// one fork to the next on up — the water gathers into it from the lake's bed
// above and runs down ever thinner to its mouth: WIDTHS are the half widths
// at the mouth, the first fork, the second and the tips —, here wider,
// there narrower (UNEVEN of it, by waves UNEVEN_LEN px long) as the soil gave
// way. Each piece is a polygon round its middle line (a point every STEP
// px), each fork or kink a round (JOINT_SIDES points) as wide as the
// pieces meeting there. Laid once, the same every time.
//
const SEED = 7790
const MOUTH_UNDER = 12
const MOUTH_STRAIGHT = 8
const TRUNK_KINKS = 3
const TRUNK_KINKS_RANGE = 2
const TRUNK_SWAY = 13
const SIDE_CHANCE = 0.45
const SIDE_REACH = 16
const SIDE_REACH_RANGE = 22
const SIDE_W = 0.7
const FORK_AT = 0.35
const FORK_AT_RANGE = 0.25
const TWIG_AT = 0.5
const BED_OVER = 6
const THREE = 0.3
const FORK_SPREAD = 40
const FORK_SPREAD_MIN = 0.7
const FORK_SPREAD_RANGE = 0.6
const SPREAD_SHRINK = 0.38
const BOW = 4
const WANDER = [{ len: 46, amp: 9, seed: 7791 }, { len: 15, amp: 2.6, seed: 7792 }]
const WANDER_IN = 60
const WIDTHS = [2, 2.9, 3.7, 4.8]
const UNEVEN = 0.5
const UNEVEN_LEN = 9
const UNEVEN_SEED = 7793
const STEP = 3
const JOINT_SIDES = 10
const LEAST_W = 0.35
const TAU = Math.PI * 2
const HALF = 0.5
let laid = null

/**
 * The channels as laid (once): every piece's middle line (points with
 * their half width) and every fork's round.
 * @returns {{pieces: Array<Array<{x: number, y: number, w: number}>>, joints: Array<{x: number, y: number, r: number}>}}
 */
export function get() {
  if (laid) return laid
  const rng = createSeededRandom(SEED)
  laid = { pieces: [], joints: [] }
  Layout.UPPER_LAKE.outlets.forEach(x => layRoot(rng, laid, x))
  laid.pieces.forEach(piece => piece.forEach(wander))
  laid.joints.forEach(wander)
  return laid
}

/**
 * A piece's outline: as wide as it is, or a part of it lying in it.
 * @param {Array<{x: number, y: number, w: number}>} piece - Its middle line
 * @param {{share: number, grow: number, dx: number, dy: number}} cut - How much of its width, how many px wider a side than that, how far off its middle
 * @returns {Array<{x: number, y: number}>} Polygon
 */
export function outlineOf(piece, { share, grow, dx, dy }) {
  const left = []
  const right = []
  piece.forEach((pt, i) => {
    const a = piece[Math.max(0, i - 1)]
    const b = piece[Math.min(piece.length - 1, i + 1)]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const w = Math.max(LEAST_W, pt.w * share + grow)
    const nx = -(b.y - a.y) / len * w
    const ny = (b.x - a.x) / len * w
    left.push({ x: pt.x + dx + nx, y: pt.y + dy + ny })
    right.push({ x: pt.x + dx - nx, y: pt.y + dy - ny })
  })
  return [...left, ...right.reverse()]
}

/**
 * A fork's round, cut as the pieces are (outlineOf) and wound the way they
 * are: filled as one shape with them, neither cuts a hole in the other.
 * @param {{x: number, y: number, r: number}} joint - The fork
 * @param {{share: number, grow: number, dx: number, dy: number}} cut - See outlineOf
 * @returns {Array<{x: number, y: number}>} Polygon
 */
export function roundOf(joint, { share, grow, dx, dy }) {
  const r = Math.max(LEAST_W, joint.r * share + grow)
  return Array.from({ length: JOINT_SIDES }, (_, i) => ({ x: joint.x + dx + Math.cos(TAU * i / JOINT_SIDES) * r, y: joint.y + dy - Math.sin(TAU * i / JOINT_SIDES) * r }))
}

/**
 * The box round every channel (world px).
 * @param {number} pad - Px round it
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function boxOf(pad) {
  const all = get().pieces.flat()
  return {
    x1: Math.floor(Math.min(...all.map(pt => pt.x)) - pad),
    y1: Math.floor(Math.min(...all.map(pt => pt.y)) - pad),
    x2: Math.ceil(Math.max(...all.map(pt => pt.x)) + pad),
    y2: Math.ceil(Math.max(...all.map(pt => pt.y)) + pad)
  }
}
//
// One outlet's root: its trunk up from its mouth — straight, then in
// stretches, a side twig now and then — to the first fork, then
// its branches and twigs.
//
function layRoot(rng, out, x) {
  const under = Layout.ceilingBottomAt(x)
  const fork = under + (Layout.upperBedAt(x) - under) * (FORK_AT + rng() * FORK_AT_RANGE)
  const kinks = TRUNK_KINKS + Math.floor(rng() * (TRUNK_KINKS_RANGE + 1))
  let from = { x, y: under - MOUTH_STRAIGHT, r: WIDTHS[0] }
  out.pieces.push(pieceOf(rng, { x, y: under + MOUTH_UNDER }, from, WIDTHS[0], WIDTHS[0], 0))
  let lean = 0
  for (let i = 1; i <= kinks; i++) {
    lean += (rng() * 2 - 1) * TRUNK_SWAY
    const to = { x: x + lean, y: from.y + (fork - from.y) / (kinks - i + 1), r: WIDTHS[0] + (WIDTHS[1] - WIDTHS[0]) * i / kinks }
    out.pieces.push(pieceOf(rng, from, to, from.r, to.r, 0))
    out.joints.push(to)
    i < kinks && rng() < SIDE_CHANCE && laySide(rng, out, to)
    from = to
  }
  layForks(rng, out, from, rng() < THREE ? 3 : 2, FORK_SPREAD, 1)
}
//
// A side twig off the trunk at a kink, up to the bed beside it.
//
function laySide(rng, out, from) {
  const x = from.x + (rng() < HALF ? -1 : 1) * (SIDE_REACH + rng() * SIDE_REACH_RANGE)
  out.pieces.push(pieceOf(rng, from, { x, y: Layout.upperBedAt(x) - BED_OVER }, from.r * SIDE_W, WIDTHS[WIDTHS.length - 1], BOW))
}
//
// The pieces leaving a fork (`count` of them, `spread` px apart or so):
// branches on to forks of their own, twigs up into the lake.
//
function layForks(rng, out, from, count, spread, level) {
  const last = level === WIDTHS.length - 2
  for (let i = 0; i < count; i++) {
    const x = from.x + (i - (count - 1) * HALF) * spread * (FORK_SPREAD_MIN + rng() * FORK_SPREAD_RANGE)
    const bed = Layout.upperBedAt(x)
    const to = { x, y: last ? bed - BED_OVER : from.y + (bed - from.y) * TWIG_AT }
    out.pieces.push(pieceOf(rng, from, to, WIDTHS[level], WIDTHS[level + 1], BOW))
    if (last) continue
    out.joints.push({ ...to, r: WIDTHS[level + 1] })
    layForks(rng, out, to, rng() < THREE ? 3 : 2, spread * SPREAD_SHRINK, level + 1)
  }
}
//
// A piece's middle line from a to b, leaving the one and coming into the
// other upright, bowed up to `bowMost` px, its half width running from w1
// to w2.
//
function pieceOf(rng, a, b, w1, w2, bowMost) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const bow = (rng() * 2 - 1) * bowMost
  const n = Math.max(2, Math.ceil(Math.hypot(dx, dy) / STEP))
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const ends = Math.sin(Math.PI * t)
    return { x: a.x + dx * t * t * (3 - 2 * t) + ends * ends * bow, y: a.y + dy * t, w: w1 + (w2 - w1) * t }
  })
}
//
// A point of a middle line moved as the whole of it wanders (WANDER), its
// width uneven (UNEVEN). By its height alone: what met there still meets.
//
function wander(pt) {
  const over = Math.max(0, Math.min(1, (Layout.ceilingBottomAt(pt.x) - pt.y) / WANDER_IN))
  pt.w && (pt.w *= 1 + (noise1((pt.x + pt.y) / UNEVEN_LEN, UNEVEN_SEED) - HALF) * UNEVEN)
  WANDER.forEach(({ len, amp, seed }) => (pt.x += (noise1(pt.y / len, seed) * 2 - 1) * amp * over))
}
