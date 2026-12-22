//
// The irregular silhouettes of the rocks round the forest's open cave.
//
const VERT_COUNT_MIN = 14
const VERT_COUNT_RANGE = 9
const VERT_RADIUS_BASE = 0.82
const VERT_RADIUS_RANGE = 0.28
const VERT_HEAVY_SIDE = 1.05
const VERT_LIGHT_SIDE = 0.92
const VERT_ANGLE_JITTER = 0.18
const VERT_FLATTEN_Y = 0.62

/**
 * Generates an irregular polygon (vertices around an ellipse with random
 * radius / angle jitter) used as the rock silhouette. The bottom half is
 * stretched to suggest weight resting on the ground.
 *
 * @returns {Array<{ x: number, y: number }>}
 */
export function buildRockVertices(radius) {
  const vertCount = VERT_COUNT_MIN + Math.floor(Math.random() * VERT_COUNT_RANGE)
  const verts = []
  for (let v = 0; v < vertCount; v++) {
    const t = v / vertCount
    const a = t * Math.PI * 2 + (Math.random() - 0.5) * VERT_ANGLE_JITTER
    //
    // Vertices on the lower half of the ring get pushed slightly outward
    // (heavySide) so the rock's base looks wider/heavier; upper-half
    // vertices get pulled in slightly (lightSide).
    //
    const heavySide = Math.sin(a) > 0 ? VERT_HEAVY_SIDE : VERT_LIGHT_SIDE
    const r = radius * (VERT_RADIUS_BASE + Math.random() * VERT_RADIUS_RANGE) * heavySide
    verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * VERT_FLATTEN_Y })
  }
  return verts
}
