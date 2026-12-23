//
// The shape of the lake island's ground (eye-flower.js): its slope climbs from
// the foot to the highest point at hill.x2 (hill.peakLeft mirrors that) and an
// optional flat crest (hill.plateau) keeps a walkable top. The stones seen on
// it are laid by forest-island-stones.js.
//
const HILL_SHAPE_POW = 2.1
const HILL_BASE_SINK = 3
const HILL_BOUNDS_PAD = 8

/**
 * Hill top line at world x; up is a smaller Y. Rises from the foot to the
 * peak (x2, or x1 when peakLeft) and stays flat across the plateau.
 * @param {Object} hill - { x1, x2, floorY, height, peakLeft?, plateau? }
 * @param {number} x - World X
 * @returns {number}
 */
export function hillTopY(hill, x) {
  const t = Math.max(0, Math.min(1, hillFootDistance(hill, x) / hillSlopeWidth(hill)))
  const s = 1 - Math.pow(1 - t, HILL_SHAPE_POW)
  return hill.floorY - s * hill.height
}

/**
 * Conservative world bounds of the hill plus headroom for plants on top.
 * @param {Object} hill - { x1, x2, floorY, height }
 * @param {number} plantPad - Extra height reserved above the peak
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function hillBounds(hill, plantPad) {
  return {
    x1: hill.x1 - HILL_BOUNDS_PAD,
    y1: hill.floorY - hill.height - plantPad,
    x2: hill.x2 + HILL_BOUNDS_PAD,
    y2: hill.floorY + HILL_BASE_SINK + HILL_BOUNDS_PAD
  }
}
//
// Distance from the foot along the slope, and the slope's horizontal span.
//
function hillFootDistance(hill, x) {
  return hill.peakLeft ? hill.x2 - x : x - hill.x1
}
function hillSlopeWidth(hill) {
  return (hill.x2 - hill.x1) * (1 - (hill.plateau ?? 0))
}
