import { createSeededRandom } from '../../../utils/seeded-random.js'
import { noise1 } from '../../../utils/value-noise.js'
import * as Layout from './cave-layout.js'
import * as Platform from './cave-platform.js'
import * as Surface from './cave-surface.js'
//
// The channels the upper lake's water has washed down through its soil to
// the chamber under it (Layout.UPPER_LAKE.outlets), each like a root turned
// upside down. From its mouth — a small hole in the ceiling's underside
// where the drops gather (laid MOUTH_UNDER px past the soil's own end there,
// Surface.soilEndAt: whatever of
// it hangs out under the soil is not drawn) — its trunk goes straight up
// to MOUTH_STRAIGHT px over that end (right over its drops), then on up in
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
// above and runs down ever thinner to its mouth, a mere thread at the soil's end: WIDTHS are the half widths
// at the mouth, the first fork, the second and the tips —, here wider,
// there narrower (UNEVEN of it, by waves UNEVEN_LEN px long) as the soil gave
// way. Each piece is a polygon round its middle line (a point every STEP
// px), each fork or kink a round (JOINT_SIDES points) as wide as the
// pieces meeting there. Laid once, the same every time.
//
// The seeps (Layout.SOIL_SEEPS) are laid the same way, each on its own, with
// no lake over them: they come from beyond the screen (SEEP_WIDTHS,
// SEEP_SPREAD px apart), their twigs all run on SEEP_PAST px over the
// world's top; a fork of theirs parts in three only SEEP_THREE of the time,
// so those side by side make no fence.
//
// Near its mouth one parts, now and then (DELTA_CHANCE), as a river does at
// its end: DELTA_UP..+RANGE px over the soil's end it starts to let thinner
// ways off (DELTA_WAYS, or one more; DELTA_W of its width, thinning to
// DELTA_TIP), each DELTA_NEXT lower than the last and to the other side, every
// one to the soil's end of its own, DELTA_REACH..+RANGE px aside (DELTA_WIDER
// times that for the third) — none where the soil ends over DELTA_STEP px
// higher or lower than at its own mouth. Its own way goes on down,
// DELTA_MAIN as wide, to its drops. None of them is straight: each is bowed
// up to DELTA_BOW px.
//
// The muddy pool's (Layout.MUD_SEEPS) run through far more soil and aside:
// laid straight up as the others, by MUD_SEED on, with MUD_WIDTHS and forks
// MUD_SPREAD px apart, then leaned over, eased at both ends, from each one's
// hole to under the spot of the pool's bed it comes from, each wandering on
// its own (MUD_WANDER, by heights MUD_APART px apart).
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
const WIDTHS = [0.8, 2.4, 3.7, 4.8]
const UNEVEN = 0.5
const UNEVEN_LEN = 9
const UNEVEN_SEED = 7793
const STEP = 3
const JOINT_SIDES = 10
const LEAST_W = 0.35
const TAU = Math.PI * 2
const HALF = 0.5
const SEEP_SEED = 7796
const SEEP_WIDTHS = [0.7, 2.5, 3, 2.7]
const SEEP_SPREAD = 58
const SEEP_PAST = 30
const SEEP_THREE = 0.06
const MUD_SEED = 7811
const MUD_WIDTHS = [0.8, 1.9, 2.8]
const MUD_SPREAD = 40
const MUD_WANDER = [{ len: 170, amp: 34, seed: 7812 }, ...WANDER]
const MUD_APART = 911
const DELTA_SEED = 7801
const DELTA_CHANCE = 0.6
const DELTA_UP = 30
const DELTA_UP_RANGE = 18
const DELTA_WAYS = 2
const DELTA_W = 0.6
const DELTA_TIP = 0.45
const DELTA_MAIN = 0.8
const DELTA_NEXT = 0.24
const DELTA_REACH = 9
const DELTA_REACH_RANGE = 8
const DELTA_WIDER = 1.9
const DELTA_STEP = 18
const DELTA_BOW = 7
let laid = null
let seepsLaid = null
let mudsLaid = null

/**
 * The channels as laid (once): every piece's middle line (points with
 * their half width) and every fork's round.
 * @returns {{pieces: Array<Array<{x: number, y: number, w: number}>>, joints: Array<{x: number, y: number, r: number}>}}
 */
export function get() {
  if (laid) return laid
  const rng = createSeededRandom(SEED)
  laid = { pieces: [], joints: [], end: Infinity }
  const plan = { bedAt: Layout.upperBedAt, over: BED_OVER, widths: WIDTHS, spread: FORK_SPREAD, three: THREE }
  Layout.UPPER_LAKE.outlets.forEach(x => layRoot(rng, laid, x, plan))
  return wandered(laid)
}

/**
 * The seeps as laid (once), one for each of Layout.SOIL_SEEPS.
 * @returns {Array<{pieces: Array<Array<{x: number, y: number, w: number}>>, joints: Array<{x: number, y: number, r: number}>, end: number}>} `end`: the highest the soil ends at one of its mouths (world Y)
 */
export function seeps() {
  seepsLaid ??= Layout.SOIL_SEEPS.map(laySeep)
  return seepsLaid
}

/**
 * The muddy pool's channels as laid (once), all in one: each from the
 * pool's bed down to its hole over one of the rocks (Layout.MUD_SEEPS).
 * @returns {{pieces: Array<Array<{x: number, y: number, w: number}>>, joints: Array<{x: number, y: number, r: number}>, end: number}}
 */
export function muds() {
  if (mudsLaid) return mudsLaid
  mudsLaid = { pieces: [], joints: [], end: Infinity }
  Layout.MUD_SEEPS.forEach((spot, i) => layMud(mudsLaid, spot, i))
  return mudsLaid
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
 * The box round channels as laid (world px).
 * @param {{pieces: Array}} set - From get or seeps
 * @param {number} pad - Px round it
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function boxOf(set, pad) {
  const all = set.pieces.flat()
  return {
    x1: Math.floor(Math.min(...all.map(pt => pt.x)) - pad),
    y1: Math.floor(Math.min(...all.map(pt => pt.y)) - pad),
    x2: Math.ceil(Math.max(...all.map(pt => pt.x)) + pad),
    y2: Math.ceil(Math.max(...all.map(pt => pt.y)) + pad)
  }
}
//
// One seep, by a plan of its own (see SEEP_WIDTHS).
//
function laySeep(x, i) {
  const out = { pieces: [], joints: [], end: Infinity }
  layRoot(createSeededRandom(SEEP_SEED + i), out, x, { bedAt: () => -SEEP_PAST, over: 0, widths: SEEP_WIDTHS, spread: SEEP_SPREAD, three: SEEP_THREE })
  return wandered(out)
}
//
// One of the muddy pool's channels added to the rest (see MUD_WIDTHS).
//
function layMud(all, spot, i) {
  const slab = Layout.PLATFORMS.find(p => p.id === Layout.POCKET_POOL.on)
  const endAt = x => Surface.slabEndAt(slab, x)
  const off = spot.from - spot.x
  const out = { pieces: [], joints: [], end: Infinity }
  layRoot(createSeededRandom(MUD_SEED + i), out, spot.x, { bedAt: x => Platform.surfaceAt(slab, x + off), over: BED_OVER, widths: MUD_WIDTHS, spread: MUD_SPREAD, three: SEEP_THREE, endAt })
  const under = endAt(spot.x)
  const deep = under - Platform.surfaceAt(slab, spot.from)
  out.pieces.forEach(piece => piece.forEach(pt => leanOver(pt, under, deep, off)))
  out.joints.forEach(pt => leanOver(pt, under, deep, off))
  wandered(out, () => under, MUD_WANDER, i * MUD_APART)
  all.pieces.push(...out.pieces)
  all.joints.push(...out.joints)
  all.end = Math.min(all.end, out.end)
}
//
// A point moved aside by as much of `off` as it is up from the channel's
// hole (`under`) to the bed `deep` px over it.
//
function leanOver(pt, under, deep, off) {
  const u = Math.max(0, Math.min(1, (under - pt.y) / deep))
  pt.x += off * u * u * (3 - 2 * u)
}
function wandered(set, endAt = Layout.ceilingBottomAt, waves = WANDER, off = 0) {
  set.pieces.forEach(piece => piece.forEach(pt => wander(pt, endAt, waves, off)))
  set.joints.forEach(pt => wander(pt, endAt, waves, off))
  return set
}
//
// One outlet's root (its `plan`: where the bed over it lies, how far past it
// the twigs reach, its widths, how far apart its forks stand and how often
// one parts in three): its trunk up
// from its mouth — straight, then in stretches, a side twig now and then —
// to the first fork, then its branches and twigs.
//
function layRoot(rng, out, x, plan) {
  const { widths, endAt = Surface.soilEndAt } = plan
  const under = endAt(x)
  const own = createSeededRandom(DELTA_SEED + x)
  const parts = own() < DELTA_CHANCE
  const straight = parts ? DELTA_UP + own() * DELTA_UP_RANGE : MOUTH_STRAIGHT
  const fork = under + (plan.bedAt(x) - under) * (FORK_AT + rng() * FORK_AT_RANGE)
  const kinks = TRUNK_KINKS + Math.floor(rng() * (TRUNK_KINKS_RANGE + 1))
  let from = { x, y: under - straight, r: widths[0] }
  out.end = Math.min(out.end, under)
  out.pieces.push(pieceOf(rng, { x, y: under + MOUTH_UNDER }, from, widths[0] * (parts ? DELTA_MAIN : 1), widths[0], parts ? DELTA_BOW : 0))
  parts && layDelta(own, out, x, under, straight, widths[0], endAt)
  let lean = 0
  for (let i = 1; i <= kinks; i++) {
    lean += (rng() * 2 - 1) * TRUNK_SWAY
    const to = { x: x + lean, y: from.y + (fork - from.y) / (kinks - i + 1), r: widths[0] + (widths[1] - widths[0]) * i / kinks }
    out.pieces.push(pieceOf(rng, from, to, from.r, to.r, 0))
    out.joints.push(to)
    i < kinks && rng() < SIDE_CHANCE && laySide(rng, out, to, plan)
    from = to
  }
  layForks(rng, out, from, rng() < plan.three ? 3 : 2, plan.spread, 1, plan)
}
//
// The thinner ways it parts in over its mouth (see DELTA_CHANCE), off its
// straight last stretch.
//
function layDelta(rng, out, x, under, up, w, endAt) {
  const ways = DELTA_WAYS + (rng() < HALF ? 1 : 0)
  const first = rng() < HALF ? -1 : 1
  for (let i = 0; i < ways; i++) {
    const side = i % 2 ? -first : first
    const toX = x + side * (DELTA_REACH + rng() * DELTA_REACH_RANGE) * (i > 1 ? DELTA_WIDER : 1)
    const end = endAt(toX)
    if (Math.abs(end - under) > DELTA_STEP) continue
    out.end = Math.min(out.end, end)
    out.pieces.push(pieceOf(rng, { x: toX, y: end + MOUTH_UNDER }, { x, y: under - up * (1 - (ways - 1 - i) * DELTA_NEXT) }, w * DELTA_TIP, w * DELTA_W, DELTA_BOW))
  }
}
//
// A side twig off the trunk at a kink, up to the bed beside it.
//
function laySide(rng, out, from, plan) {
  const x = from.x + (rng() < HALF ? -1 : 1) * (SIDE_REACH + rng() * SIDE_REACH_RANGE)
  out.pieces.push(pieceOf(rng, from, { x, y: plan.bedAt(x) - plan.over }, from.r * SIDE_W, plan.widths[plan.widths.length - 1], BOW))
}
//
// The pieces leaving a fork (`count` of them, `spread` px apart or so):
// branches on to forks of their own, twigs up into the lake.
//
function layForks(rng, out, from, count, spread, level, plan) {
  const { widths } = plan
  const last = level === widths.length - 2
  for (let i = 0; i < count; i++) {
    const x = from.x + (i - (count - 1) * HALF) * spread * (FORK_SPREAD_MIN + rng() * FORK_SPREAD_RANGE)
    const bed = plan.bedAt(x)
    const to = { x, y: last ? bed - plan.over : from.y + (bed - from.y) * TWIG_AT }
    out.pieces.push(pieceOf(rng, from, to, widths[level], widths[level + 1], BOW))
    if (last) continue
    out.joints.push({ ...to, r: widths[level + 1] })
    layForks(rng, out, to, rng() < plan.three ? 3 : 2, spread * SPREAD_SHRINK, level + 1, plan)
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
function wander(pt, endAt, waves, off) {
  const over = Math.max(0, Math.min(1, (endAt(pt.x) - pt.y) / WANDER_IN))
  pt.w && (pt.w *= 1 + (noise1((pt.x + pt.y) / UNEVEN_LEN, UNEVEN_SEED) - HALF) * UNEVEN)
  waves.forEach(({ len, amp, seed }) => (pt.x += (noise1((pt.y + off) / len, seed) * 2 - 1) * amp * over))
}
