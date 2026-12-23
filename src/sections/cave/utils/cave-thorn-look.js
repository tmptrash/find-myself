//
// The shapes of the thorns along a stalk and of the spikes on an eye's bulb
// (cave-creature-paint.js draws them in the level, cave-loader-eye.js in the
// loader). Data only, with no imports: the loader's eye is drawn off the page's
// thread too (loader-worker.js).
//
// A shape is one long and one wide, its root at the origin, heading +x:
// points by pairs up its two sides. A thorn is no
// straight triangle: its sides curve in (its width falls off as the
// SPIKE_TAPER power of what is left of it, so it flares at its root and
// runs out to a needle point) and it bends on toward the stalk's tip like
// a claw (its tip HOOK of its root's width aside; PTS points a side).
// A stalk's own thorns are rounder than those spikes: plump
// (their width falls off as the STALK_THORN.taper power of what is left of
// them — under 1: round-bellied, a round tip), flaring at the root into
// the stalk (STALK_THORN.fillet more of their width there, fading out over
// their first STALK_THORN.flare of their length: the stalk's edge runs
// into them in a curve, never a corner). Not all of them stand on its
// edge: STALK_THORN.front of them grow out of its near face (their root
// STALK_THORN.frontIn of its half width in from its edge toward its middle —
// the white of them starting on the stalk itself; flaring less at the root,
// STALK_THORN.frontFillet: a wide root lay over the stalk as a white wedge),
// the rest from behind it (their root STALK_THORN.sink of its half width in,
// hidden under it) — which, and how far in, as it falls for each (thornLook:
// a thorn by its place along the stalk keeps its own): a little at random, so
// the stalk looks round.
// Slimmer than the spikes (STALK_THORN.base of their length wide), their
// root rounded off (a half round under it: no straight cut across it
// where it sits on the stalk; ROOT_PTS points round it), they lean toward the
// tip STALK_THORN.lean rad. Every thorn is edged STALK_THORN.edge px all
// round in the contour's dark.
//
const SPIKE_TAPER = 1.4
const HOOK = 0.45
const PTS = 12
const ROOT_PTS = 6
export const STALK_THORN = { taper: 0.6, fillet: 0.6, flare: 0.35, sink: [0.5, 0.95], front: 0.45, frontIn: [0.15, 0.55], frontFillet: 0.25, base: 0.36, lean: 0.6, edge: 1, seed: 7.31 }
export const STALK_THORN_SHAPE = roundRooted(thornShape(STALK_THORN.taper, STALK_THORN.fillet, STALK_THORN.flare), STALK_THORN.base)
export const FRONT_THORN_SHAPE = roundRooted(thornShape(STALK_THORN.taper, STALK_THORN.frontFillet, STALK_THORN.flare), STALK_THORN.base)
//
// A bulb's spike stands in a tuft's stead: `len` of a tuft's length, `base`
// of its own length wide at the root, contoured `contour` px round.
//
export const SPIKE = { len: 0.87, base: 0.56, contour: 1.2 }
export const SPIKE_SHAPE = thornShape(SPIKE_TAPER, 0, 0)

/**
 * Where the `i`th thorn of a stalk grows (see STALK_THORN).
 * @param {number} i - Its place along the stalk
 * @returns {{front: boolean, inset: number}} Whether on the stalk's near face, and how far its root lies in from the edge (of the half width)
 */
export function thornLook(i) {
  const a = noiseOf(i, STALK_THORN.seed)
  const b = noiseOf(i, STALK_THORN.seed * 2)
  const front = a < STALK_THORN.front
  const [lo, hi] = front ? STALK_THORN.frontIn : STALK_THORN.sink
  return { front, inset: lo + (hi - lo) * b }
}
//
// Noise of a whole number (0 … 1), the same every time.
//
function noiseOf(i, seed) {
  const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453
  return v - Math.floor(v)
}
//
// A thorn's shape: its middle bent on toward the tip (HOOK).
//
function thornShape(taper, fillet, flare) {
  const pts = []
  for (let i = 0; i <= PTS; i++) {
    const u = i / PTS
    const half = thornHalf(u, taper, fillet, flare)
    const bend = HOOK * u * u
    pts.push([u, bend + half], [u, bend - half])
  }
  return pts
}
//
// The shape with a half round under its root (it is `base` of its length wide).
//
function roundRooted(shape, base) {
  const half = (shape[0][1] - shape[1][1]) / 2
  const mid = (shape[0][1] + shape[1][1]) / 2
  const cap = half * base
  const pts = []
  for (let j = ROOT_PTS; j >= 1; j--) {
    const s = j / ROOT_PTS
    const round = half * Math.sqrt(1 - s * s)
    pts.push([-cap * s, mid + round], [-cap * s, mid - round])
  }
  return [...pts, ...shape]
}
//
// A thorn's half width `u` of its length out (see thornShape).
//
function thornHalf(u, taper, fillet, flare) {
  const root = flare > 0 ? fillet * Math.pow(Math.max(0, 1 - u / flare), 2) : 0
  return (Math.pow(1 - u, taper) + root) / 2
}
