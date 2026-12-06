import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as Layout from './cave-layout.js'
//
// The channels the upper lake's water seeps down through its soil to the
// chamber under it (Layout.UPPER_LAKE.outlets), each like a root turned
// upside down: from its mouth — a small hole in the ceiling's underside
// where the drops gather (laid MOUTH_UNDER px past its line: whatever of
// it hangs out under the soil is not drawn) — its trunk climbs to a fork FORK_AT of the way up to
// the lake's bed (FORK_SWAY px aside at the most), there parts in two
// branches climbing TWIG_AT of the way on up, each of those parting in two
// twigs, or three (THREE of the time), that reach BED_OVER px up into the
// lake. The pieces leaving a fork stand FORK_SPREAD px or so apart (each
// FORK_SPREAD_MIN..+RANGE of it; SPREAD_SHRINK of that at the next fork).
// Every piece wanders (bowed up to BOW px, wiggled up to WIGGLE px along
// its length; straight out of its ends, so a trunk comes out of its mouth
// right over its drops) and narrows from one fork to the next: WIDTHS are the half
// widths at the mouth, the first fork, the second and the tips. Each piece
// is a polygon round its middle line (a point every STEP px), each fork a
// round (JOINT_SIDES points) as wide as the pieces meeting there; either
// can be drawn narrower by `shrink` px a side (never under LEAST_W). Laid
// once, the same every time.
//
const SEED = 7790
const MOUTH_UNDER = 12
const FORK_AT = 0.4
const FORK_SWAY = 5
const TWIG_AT = 0.5
const BED_OVER = 6
const THREE = 0.4
const FORK_SPREAD = 34
const FORK_SPREAD_MIN = 0.7
const FORK_SPREAD_RANGE = 0.6
const SPREAD_SHRINK = 0.45
const BOW = 5
const WIGGLE = 2.5
const WIDTHS = [2.8, 2, 1.4, 1]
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
  return laid
}

/**
 * A piece's outline, `shrink` px a side narrower than it is.
 * @param {Array<{x: number, y: number, w: number}>} piece - Its middle line
 * @param {number} shrink - Px off each side
 * @returns {Array<{x: number, y: number}>} Polygon
 */
export function outlineOf(piece, shrink) {
  const left = []
  const right = []
  piece.forEach((pt, i) => {
    const a = piece[Math.max(0, i - 1)]
    const b = piece[Math.min(piece.length - 1, i + 1)]
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const w = Math.max(LEAST_W, pt.w - shrink)
    const nx = -(b.y - a.y) / len * w
    const ny = (b.x - a.x) / len * w
    left.push({ x: pt.x + nx, y: pt.y + ny })
    right.push({ x: pt.x - nx, y: pt.y - ny })
  })
  return [...left, ...right.reverse()]
}

/**
 * A fork's round, `shrink` px narrower than it is.
 * @param {{x: number, y: number, r: number}} joint - The fork
 * @param {number} shrink - Px off its radius
 * @returns {Array<{x: number, y: number}>} Polygon
 */
export function roundOf(joint, shrink) {
  const r = Math.max(LEAST_W, joint.r - shrink)
  return Array.from({ length: JOINT_SIDES }, (_, i) => ({ x: joint.x + Math.cos(TAU * i / JOINT_SIDES) * r, y: joint.y + Math.sin(TAU * i / JOINT_SIDES) * r }))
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
// One outlet's root: its trunk up from its mouth to the first fork, then
// its branches and twigs.
//
function layRoot(rng, out, x) {
  const under = Layout.ceilingBottomAt(x)
  const mouth = { x, y: under + MOUTH_UNDER }
  const fork = { x: x + (rng() * 2 - 1) * FORK_SWAY, y: under + (Layout.upperBedAt(x) - under) * FORK_AT }
  out.pieces.push(pieceOf(rng, mouth, fork, WIDTHS[0], WIDTHS[1]))
  out.joints.push({ ...fork, r: WIDTHS[1] })
  layForks(rng, out, fork, 2, FORK_SPREAD, 1)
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
    out.pieces.push(pieceOf(rng, from, to, WIDTHS[level], WIDTHS[level + 1]))
    if (last) continue
    out.joints.push({ ...to, r: WIDTHS[level + 1] })
    layForks(rng, out, to, rng() < THREE ? 3 : 2, spread * SPREAD_SHRINK, level + 1)
  }
}
//
// A piece's middle line from a to b, wandering (see BOW), its half width
// running from w1 to w2.
//
function pieceOf(rng, a, b, w1, w2) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const bow = (rng() * 2 - 1) * BOW
  const wiggle = (rng() * 2 - 1) * WIGGLE
  const phase = rng() * TAU
  const n = Math.max(2, Math.ceil(len / STEP))
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const ends = Math.sin(Math.PI * t)
    const off = ends * ends * (bow + Math.sin(TAU * t + phase) * wiggle)
    return { x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off, w: w1 + (w2 - w1) * t }
  })
}
