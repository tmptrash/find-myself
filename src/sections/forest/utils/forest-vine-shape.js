//
// The shape of the eye flower's vines (components/eye-flower.js), round
// everywhere: a vine is one arc as long as it is, ending right where its tip
// is, a loose end curling on from it with no corner between them, and whatever
// has moved its links about (the lag of the soft ones, the hole's walls), no
// place of it is bent more tightly than a circle of LEAST_R px.
//
// How close half the arc's bend comes to a half circle (rad): a tip right by
// the root.
//
const MOST_HALF = 2.9
const HALVINGS = 18
//
// The loose end takes over the arc's own bend and comes to its curl over
// EASE_LINKS links.
//
const EASE_LINKS = 6
//
// Tight bends are opened pass after pass, first over far links, then over near
// ones, each pass by GIVE of what is too much.
//
const LEAST_R = 22
const STRIDES = [8, 8, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 1]
const GIVE = 0.6
const HALF = 0.5
const TINY = 1e-6
const TAU = Math.PI * 2

/**
 * Lays a vine from its root to its tip in one arc.
 * @param {Array<{x: number, y: number}>} out - Its links' ends, the first `links` + 1 of them filled
 * @param {number} links - How many links the arc has
 * @param {Object} cfg
 * @param {{x: number, y: number}} cfg.root - Where it grows
 * @param {{x: number, y: number}} cfg.tip - Where it ends
 * @param {number} cfg.long - How long it is (px): what it has over the straight way bows it
 * @param {number} cfg.side - The side it bows to: 1 or -1
 * @param {number} cfg.ripple - A wave along it, px to either side
 * @returns {{dir: number, turn: number}} Which way it goes at its tip (rad), how much it turns there a link
 */
export function layArc(out, links, { root, tip, long, side, ripple }) {
  const dx = tip.x - root.x
  const dy = tip.y - root.y
  const dist = Math.max(TINY, Math.hypot(dx, dy))
  const chord = Math.atan2(dy, dx)
  const half = halfBend(dist / Math.max(dist, long))
  const turn = side * half * 2 / links
  let x = 0
  let y = 0
  for (let i = 0; i <= links; i++) {
    out[i].x = x
    out[i].y = y
    const a = chord - side * half + turn * (i + HALF)
    x += Math.cos(a)
    y += Math.sin(a)
  }
  const size = dist / Math.max(TINY, Math.hypot(out[links].x, out[links].y))
  for (let i = 0; i <= links; i++) {
    const off = Math.sin(i / links * TAU) * ripple
    out[i].x = root.x + out[i].x * size - dy / dist * off
    out[i].y = root.y + out[i].y * size + dx / dist * off
  }
  return { dir: Math.atan2(out[links].y - out[links - 1].y, out[links].x - out[links - 1].x), turn }
}

/**
 * The way of a loose end's link that goes on from the arc.
 * @param {number} j - The link, from 1 on
 * @param {number} dir - The way of the link before it (rad)
 * @param {number} turn - The arc's turn a link (layArc)
 * @param {number} curl - The loose end's own turn a link
 * @returns {number} Its way (rad)
 */
export function tailWay(j, dir, turn, curl) {
  const u = Math.min(1, j / EASE_LINKS)
  return dir + turn + (curl - turn) * u
}

/**
 * Opens every bend tighter than LEAST_R.
 * @param {Array<{x: number, y: number}>} pts - The vine's links' ends, moved in place; the first one stays
 * @param {(i: number) => number} looseAt - How freely a point may move: 0 (held where it is) … 1
 */
export function roundBends(pts, looseAt) {
  for (const stride of STRIDES) {
    for (let i = 1; i < pts.length - 1; i++) {
      const loose = looseAt(i)
      loose > 0 && openBend(pts[Math.max(0, i - stride)], pts[i], pts[Math.min(pts.length - 1, i + stride)], loose * GIVE)
    }
  }
}
//
// Half the bend of an arc whose ends are `share` of its length apart: the
// angle whose sine is that share of it.
//
function halfBend(share) {
  let low = 0
  let high = MOST_HALF
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) * HALF
    Math.sin(mid) > share * mid ? low = mid : high = mid
  }
  return low
}
//
// A point drawn in toward the line between two others as far as the bend there
// is too tight.
//
function openBend(a, p, b, share) {
  const inX = p.x - a.x
  const inY = p.y - a.y
  const outX = b.x - p.x
  const outY = b.y - p.y
  const turn = Math.abs(Math.atan2(inX * outY - inY * outX, inX * outX + inY * outY))
  const most = (Math.hypot(inX, inY) + Math.hypot(outX, outY)) * HALF / LEAST_R
  if (turn <= most) return
  const give = share * (1 - most / turn)
  p.x += ((a.x + b.x) * HALF - p.x) * give
  p.y += ((a.y + b.y) * HALF - p.y) * give
}
