//
// The shape of the cave stalk-eye's eye, shared by its live drawing
// (cave-creature-paint.js addBulbEye) and the loader's picture of it
// (cave-loader-eye.js): a fleshy bulb a little bigger than the eyeball
// it holds, two lids over the ball.
//
// The bulb (BULB_EYE): `bulb` times the eyeball round, set `back` of the
// ball's radius back behind it (away from where it looks), its lit top
// (`lit` of it round, `litAt` of it up and back from its middle), pale
// spots `spotR` of it round (times their size) `spot` of it out, little
// flesh leaves on its back (`tufts`: each `a` rad off straight back, `len`
// of the ball's radius long, `tuftW` of that wide, from `tuftRoot` of the
// bulb out); the ball's iris olive round amber (`irisInner` of its ring
// amber).
//
// The lids (edges measured down from the ball's middle, R its radius with
// its contour, `u` of the way across it, -1 … 1; h the ball's half height
// there). Open, the eye opens over its whole head: the upper lid only a
// rim UPPER_OPEN of h deep, the lower one LOWER_OPEN. Shutting, as a man's
// do, the upper one comes down onto the lower one (LID_MEET of R over its
// edge), which rises a little, to a seam SEAM of h down. Squinting, both
// close in onto a slit round SLIT_AT of h down, SLIT_GAP of R open either
// way at its middle and pointed at its ends.
//
const UPPER_OPEN = 0.14
const LOWER_OPEN = 0.1
const SEAM = 0.45
const LID_MEET = 0.08
const SLIT_AT = 0.1
const SLIT_GAP = 0.16
export const BULB_EYE = {
  bulb: 1.15,
  back: 0.08,
  lit: 0.55,
  litAt: 0.3,
  spotR: 0.07,
  spot: [0.3, 0.9],
  tufts: [{ a: -0.75, len: 0.7 }, { a: 0, len: 0.95 }, { a: 0.75, len: 0.65 }],
  tuftW: 0.45,
  tuftRoot: 0.85,
  irisInner: 0.62
}

/**
 * Where the upper lid's edge lies `u` of the way across the ball, down
 * from its middle (not yet kept on the ball).
 * @param {number} R - Ball radius (with its contour)
 * @param {number} u - Across it (-1 … 1)
 * @param {number} close - How far shut (0 open … 1 shut)
 * @param {number} squint - How far squinting (0 … 1)
 * @returns {number} Down from the ball's middle
 */
export function upperEdge(R, u, close, squint) {
  const h = halfHeight(R, u)
  const open = mix(-h * (1 - UPPER_OPEN), h * SLIT_AT - R * SLIT_GAP * (1 - u * u), squint)
  return mix(open, lowerEdge(R, u, close, squint) + LID_MEET * R, close)
}

/**
 * Where the lower lid's edge lies `u` of the way across the ball, down
 * from its middle (not yet kept on the ball).
 * @param {number} R - Ball radius (with its contour)
 * @param {number} u - Across it (-1 … 1)
 * @param {number} close - How far shut (0 open … 1 shut)
 * @param {number} squint - How far squinting (0 … 1)
 * @returns {number} Down from the ball's middle
 */
export function lowerEdge(R, u, close, squint) {
  const h = halfHeight(R, u)
  const open = mix(h * (1 - LOWER_OPEN), h * SLIT_AT + R * SLIT_GAP * (1 - u * u), squint)
  return mix(open, h * SEAM, close)
}

/**
 * The ball's half height `u` of the way across it.
 * @param {number} R - Ball radius (with its contour)
 * @param {number} u - Across it (-1 … 1)
 * @returns {number}
 */
export function halfHeight(R, u) {
  return R * Math.sqrt(Math.max(0, 1 - u * u))
}
function mix(a, b, t) {
  return a + (b - a) * t
}
