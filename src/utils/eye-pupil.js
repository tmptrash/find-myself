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
//
// A watching eye's blink: its picture's frames in turn (open, half shut,
// shut, and back), each `step` s.
//
export const EYE_BLINK = { frames: [0, 1, 2, 1, 0], step: 0.09 }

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
 */
export function drawEyePupil(k, eye) {
  const { opacity = 1 } = eye
  if (opacity <= FAINT) return
  const at = pupilOf(eye)
  if (!at) return
  drawDiscUnderLid(k, at.x, at.y, at.r, at.lidY, k.rgb(...PUPIL_RGB), opacity)
  drawDiscUnderLid(k, at.x + GLINT_AT[0] * at.r, at.y + GLINT_AT[1] * at.r, GLINT_R * at.r, at.lidY, k.rgb(...GLINT_RGB), opacity * GLINT_ALPHA)
}
//
// Where the pupil lies: its middle and radius, and the lid's edge (a level
// line) — null when the lid hides it.
//
function pupilOf({ x, y, rx, ry, cover, targetX, targetY }) {
  if (cover >= SHUT) return null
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
  if (y + oy + r <= lidY) return null
  return { x: x + ox, y: y + oy, r, lidY }
}
//
// A disc, what of it lies under the lid's edge (a level line at lidY):
// whole, or the arc under that line closed straight along it.
//
function drawDiscUnderLid(k, cx, cy, r, lidY, color, opacity) {
  if (cy + r <= lidY) return
  if (cy - r >= lidY) return k.drawCircle({ pos: k.vec2(cx, cy), radius: r, color, opacity })
  const beta = lidAngle(cy, r, lidY)
  const pts = []
  for (let i = 0; i <= ARC_STEPS; i++) {
    const a = beta + (Math.PI - 2 * beta) * i / ARC_STEPS
    pts.push(k.vec2(cx + r * Math.cos(a), cy + r * Math.sin(a)))
  }
  k.drawPolygon({ pts, color, opacity })
}
//
// The angle at which the lid's edge crosses a disc.
//
function lidAngle(cy, r, lidY) {
  return Math.asin(Math.max(-1, Math.min(1, (lidY - cy) / r)))
}
