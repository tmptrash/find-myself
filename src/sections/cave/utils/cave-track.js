import * as Layout from './cave-layout.js'
//
// The level's track: its way from the start to its far end as the hero
// goes it — from under the roots' hole (Layout.ENTRY_X) along the hall's
// floor, straight across the lake from bank tip to bank tip
// (Layout.BANK_TIP_X … BANK_TIP_X2: over the water, not down its bed), up
// the tongue to its tip (the hall floor's topClip), straight down off it
// onto the corridor's floor (PASSAGE) and along that floor to its left
// end — past the guarding stalk-eye, under the lake —, straight down the
// shaft there onto the depths' floor (SHAFT_IN px left of the corridor's
// end: where he comes down) and along that floor to its end, past the
// stalk-eye over the pit (Layout.PIT). `drop` is how far along it lies
// where that fall off the tongue lands on the corridor's floor: a hero
// killed on that floor comes back no farther back than there, never up on
// the tongue (cave-level.js). How far along it a
// point lies (along: its nearest point on the track, px from the start)
// says how far into the level it is; pointAt gives the track's point that
// far along.
//
export const PASSAGE = 'passage'
const SHAFT_IN = 60

/**
 * Lays the level's track out (from the platforms' top lines).
 * @returns {{pts: Array<{x: number, y: number, s: number}>, length: number, drop: number}} Track inst
 */
export function create() {
  const hall = Layout.PLATFORMS.find(p => p.id === Layout.START_PLATFORM)
  const floor = Layout.PLATFORMS.find(p => p.id === PASSAGE)
  const depths = Layout.PLATFORMS.find(p => p.id === Layout.PIT.on)
  const tip = hall.topClip.from
  const drop = floor.x1 - SHAFT_IN
  const knots = [[Layout.ENTRY_X, Layout.topAt(hall, Layout.ENTRY_X)]]
  hall.top.forEach(([x, y]) => x > Layout.ENTRY_X && x < tip && !overLake(x) && knots.push([x, y]))
  knots.push([tip, Layout.topAt(hall, tip)], [tip, Layout.topAt(floor, tip)])
  const landing = knots.length - 1
  floor.top.slice().reverse().forEach(([x, y]) => x < tip && x > floor.x1 && knots.push([x, y]))
  knots.push([floor.x1, Layout.topAt(floor, floor.x1)], [drop, Layout.topAt(depths, drop)])
  depths.top.forEach(([x, y]) => x > drop && knots.push([x, y]))
  const pts = []
  knots.forEach(([x, y]) => {
    const last = pts[pts.length - 1]
    pts.push({ x, y, s: last ? last.s + Math.hypot(x - last.x, y - last.y) : 0 })
  })
  return { pts, length: pts[pts.length - 1].s, drop: pts[landing].s }
}

/**
 * How far along the track a point lies: px from the start to the track's
 * point nearest it.
 * @param {Object} inst - Track inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {number}
 */
export function along(inst, x, y) {
  const pts = inst.pts
  let best = Infinity
  let s = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / ((dx * dx + dy * dy) || 1)))
    const d = Math.hypot(x - a.x - dx * u, y - a.y - dy * u)
    if (d >= best) continue
    best = d
    s = a.s + (b.s - a.s) * u
  }
  return s
}

/**
 * The track's point `s` px along it (its ends past either end; written
 * to out).
 * @param {Object} inst - Track inst
 * @param {number} s - px from the start
 * @param {{x: number, y: number}} out - Written
 * @returns {{x: number, y: number}} out
 */
export function pointAt(inst, s, out) {
  const pts = inst.pts
  const at = Math.max(0, Math.min(inst.length, s))
  let i = 1
  while (i < pts.length - 1 && pts[i].s < at) i++
  const a = pts[i - 1]
  const b = pts[i]
  const u = (at - a.s) / ((b.s - a.s) || 1)
  out.x = a.x + (b.x - a.x) * u
  out.y = a.y + (b.y - a.y) * u
  return out
}
//
// Whether a knot of the hall's floor lies down in the lake's bed (the
// track goes over the water there).
//
function overLake(x) {
  return x > Layout.BANK_TIP_X && x < Layout.BANK_TIP_X2
}
