//
// The pupil of a watching eye, drawn over the eye's picture: a dark disc
// with a small glint up and to its right, on the eye's white — an ellipse
// given by its middle and its radii on the screen. Every size is a share
// of the white's own radii, so one drawing serves every eye picture at
// any size:
// - the disc is PUPIL_R of the white's smaller radius;
// - it turns toward what the eye watches, PUPIL_REACH of the radii off the
//   white's middle at the most, and never out of the ellipse BOUNDS of the
//   radii round that middle (tighter up and down, so it stays inside the
//   dark ring round the white);
// - its glint sits GLINT_AT of the disc's radius off its middle, GLINT_R
//   of it round;
// - the upper lid covers the white from its top down (`cover`: 0 open … 1
//   shut): the disc and the glint are cut off straight along the lid's
//   edge (an arc of ARC_STEPS steps), and nothing is drawn once the lid
//   covers SHUT of the white.
//
const PUPIL_R = 0.46
const PUPIL_REACH = 0.3
const BOUNDS = [0.48, 0.4]
const GLINT_AT = [0.27, -0.35]
const GLINT_R = 0.21
const GLINT_ALPHA = 0.95
const GLINT_RGB = [255, 255, 255]
const PUPIL_RGB = [0, 0, 0]
const SHUT = 0.995
const FAINT = 0.01
const ARC_STEPS = 18

/**
 * Draws the pupil of an eye turned toward a target.
 * @param {Object} k - Kaplay instance
 * @param {Object} eye
 * @param {number} eye.x - X of the middle of the eye's white (in the space it is drawn in)
 * @param {number} eye.y - Y of it
 * @param {number} eye.rx - The white's radius across
 * @param {number} eye.ry - The white's radius up and down
 * @param {number} eye.cover - How far the upper lid covers the white, 0 … 1
 * @param {number} eye.targetX - X of what it watches
 * @param {number} eye.targetY - Y of it
 * @param {number} [eye.opacity=1]
 * @param {boolean} [eye.fixed=false] - Drawn in screen space
 */
export function drawEyePupil(k, eye) {
  const { x, y, rx, ry, cover, targetX, targetY, opacity = 1, fixed = false } = eye
  if (cover >= SHUT || opacity <= FAINT) return
  const lidY = y - ry + cover * 2 * ry
  const r = Math.min(rx, ry) * PUPIL_R
  const dx = targetX - x
  const dy = targetY - y
  const far = Math.hypot(dx, dy) || 1
  let ox = dx / far * rx * PUPIL_REACH
  let oy = dy / far * ry * PUPIL_REACH
  const out = Math.hypot(ox / (rx * BOUNDS[0]), oy / (ry * BOUNDS[1]))
  if (out > 1) {
    ox /= out
    oy /= out
  }
  const px = x + ox
  const py = y + oy
  if (py + r <= lidY) return
  drawDiscUnderLid(k, px, py, r, lidY, k.rgb(...PUPIL_RGB), opacity, fixed)
  drawDiscUnderLid(k, px + GLINT_AT[0] * r, py + GLINT_AT[1] * r, GLINT_R * r, lidY, k.rgb(...GLINT_RGB), opacity * GLINT_ALPHA, fixed)
}
//
// A disc, what of it lies under the lid's edge (a level line at lidY):
// whole, or the arc under that line closed straight along it.
//
function drawDiscUnderLid(k, cx, cy, r, lidY, color, opacity, fixed) {
  if (cy + r <= lidY) return
  if (cy - r >= lidY) return k.drawCircle({ pos: k.vec2(cx, cy), radius: r, color, opacity, fixed })
  const beta = Math.asin(Math.max(-1, Math.min(1, (lidY - cy) / r)))
  const pts = []
  for (let i = 0; i <= ARC_STEPS; i++) {
    const a = beta + (Math.PI - 2 * beta) * i / ARC_STEPS
    pts.push(k.vec2(cx + r * Math.cos(a), cy + r * Math.sin(a)))
  }
  k.drawPolygon({ pts, color, opacity, fixed })
}
