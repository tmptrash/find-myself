//
// Seats the stones the hero walks behind: with a stone's underside clear of
// the ground anywhere, his feet show in the gap. Read off a stone's own
// picture once, as it is baked — never in a frame.
//
const SOLID_ALPHA = 40
const TIP = 0.03
const SEAT_MOST = 0.55
const RGBA = 4
const ALPHA = 3

/**
 * How far a stone is to be let down for none of its underside to stand over
 * the ground, but for the very tips of it (TIP of its width at either end) —
 * never more than SEAT_MOST of its height.
 * @param {HTMLCanvasElement} canvas - The stone as it will be drawn
 * @param {number} height - The stone's own height (px)
 * @param {function(number): number} groundAt - The ground's row at a column of the canvas
 * @returns {number} Px down, 0 or more
 */
export function sinkFor(canvas, height, groundAt) {
  const lows = undersideOf(canvas)
  const first = lows.findIndex(low => low >= 0)
  const last = lows.findLastIndex(low => low >= 0)
  const tip = Math.round((last - first) * TIP)
  let gap = 0
  for (let i = Math.max(0, first + tip); i <= last - tip; i++) gap = Math.max(gap, groundAt(i) - lows[i])
  return Math.min(gap, height * SEAT_MOST)
}
//
// The row under the lowest solid px of every column (-1: none).
//
function undersideOf(canvas) {
  const { width, height } = canvas
  const { data } = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, width, height)
  const lows = new Int32Array(width).fill(-1)
  for (let i = 0; i < width; i++) {
    for (let j = height - 1; j >= 0 && lows[i] < 0; j--) data[(j * width + i) * RGBA + ALPHA] > SOLID_ALPHA && (lows[i] = j + 1)
  }
  return lows
}
