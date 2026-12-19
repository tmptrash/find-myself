//
// Pure Canvas2D drawing primitives for procedurally-generated rocks
// (irregular quadratic-Bezier silhouettes with vertical gradient body,
// scattered mottling blotches, crack lines and a sheen highlight) for the
// buried rocks of the forest's earth band.
//
const VERT_COUNT_MIN = 14
const VERT_COUNT_RANGE = 9
const VERT_RADIUS_BASE = 0.82
const VERT_RADIUS_RANGE = 0.28
const VERT_HEAVY_SIDE = 1.05
const VERT_LIGHT_SIDE = 0.92
const VERT_ANGLE_JITTER = 0.18
const VERT_FLATTEN_Y = 0.62
const BLOTCH_COUNT_MIN = 6
const BLOTCH_COUNT_RANGE = 6
const CRACK_COUNT_RANGE = 3
const SHEEN_ALPHA = 0.12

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

/**
 * Draws a single buried rock onto a 2D canvas context centered at
 * `(cx, cy)`: gradient body, mottle, cracks and sheen, with no outline and
 * no shadow (a rock inside the earth rests in it and casts none). The shape
 * and palette are caller-supplied so the same drawing pipeline can serve
 * the big background composite (rocks drawn into a shared canvas at world
 * coordinates).
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} opts
 * @param {number} opts.cx - Rock silhouette centre X (canvas px)
 * @param {number} opts.cy - Rock silhouette centre Y (canvas px)
 * @param {number} opts.radius - Rock base radius (px) — drives texture scale
 * @param {Array<{ x: number, y: number }>} opts.verts - Pre-built rock outline
 * @param {{ fillR: number, fillG: number, fillB: number,
 *           lightR: number, lightG: number, lightB: number,
 *           darkR: number, darkG: number, darkB: number }} opts.palette
 */
export function drawRockToCanvas(ctx, opts) {
  const { cx, cy, radius, verts, palette } = opts
  const { fillR, fillG, fillB, lightR, lightG, lightB, darkR, darkG, darkB } = palette
  //
  // Quadratic-Bezier outline: each segment uses the current vertex as the
  // control point and the midpoint to the next vertex as the endpoint,
  // which smooths out the polygon while preserving its asymmetry.
  //
  const traceOutline = () => {
    ctx.beginPath()
    const v0 = verts[0]
    ctx.moveTo(cx + v0.x, cy + v0.y)
    for (let v = 0; v < verts.length; v++) {
      const cur = verts[v]
      const next = verts[(v + 1) % verts.length]
      const midX = cx + (cur.x + next.x) / 2
      const midY = cy + (cur.y + next.y) / 2
      ctx.quadraticCurveTo(cx + cur.x, cy + cur.y, midX, midY)
    }
    ctx.closePath()
  }
  //
  // Body fill: vertical gradient, then mottling clipped to the silhouette.
  //
  const grad = ctx.createLinearGradient(0, cy - radius * 0.7, 0, cy + radius * 0.7)
  grad.addColorStop(0, `rgb(${lightR}, ${lightG}, ${lightB})`)
  grad.addColorStop(0.55, `rgb(${fillR}, ${fillG}, ${fillB})`)
  grad.addColorStop(1, `rgb(${darkR}, ${darkG}, ${darkB})`)
  ctx.fillStyle = grad
  traceOutline()
  ctx.fill()
  ctx.save()
  traceOutline()
  ctx.clip()
  const blotchCount = BLOTCH_COUNT_MIN + Math.floor(Math.random() * BLOTCH_COUNT_RANGE)
  for (let b = 0; b < blotchCount; b++) {
    const bx = cx + (Math.random() - 0.5) * radius * 1.4
    const by = cy + (Math.random() - 0.5) * radius * 0.9
    const br = radius * (0.08 + Math.random() * 0.18)
    const lighter = Math.random() < 0.5
    const a = 0.06 + Math.random() * 0.08
    ctx.fillStyle = lighter
      ? `rgba(255, 255, 255, ${a})`
      : `rgba(0, 0, 0, ${a + 0.02})`
    ctx.beginPath()
    ctx.ellipse(bx, by, br, br * (0.6 + Math.random() * 0.4), Math.random() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  const crackCount = 1 + Math.floor(Math.random() * CRACK_COUNT_RANGE)
  for (let c = 0; c < crackCount; c++) {
    const startA = Math.random() * Math.PI * 2
    const startR = radius * (0.1 + Math.random() * 0.5)
    let cxp = cx + Math.cos(startA) * startR
    let cyp = cy + Math.sin(startA) * startR * 0.5
    ctx.strokeStyle = `rgba(0, 0, 0, ${0.18 + Math.random() * 0.18})`
    ctx.lineWidth = 0.8 + Math.random() * 0.7
    ctx.beginPath()
    ctx.moveTo(cxp, cyp)
    const segs = 2 + Math.floor(Math.random() * 3)
    let ang = Math.random() * Math.PI * 2
    for (let s = 0; s < segs; s++) {
      ang += (Math.random() - 0.5) * 1.2
      cxp += Math.cos(ang) * radius * (0.18 + Math.random() * 0.18)
      cyp += Math.sin(ang) * radius * 0.12
      ctx.lineTo(cxp, cyp)
    }
    ctx.stroke()
  }
  ctx.restore()
  ctx.fillStyle = `rgba(255, 255, 255, ${SHEEN_ALPHA})`
  ctx.beginPath()
  ctx.ellipse(cx - radius * 0.32, cy - radius * 0.28, radius * 0.55, radius * 0.18, -0.45, 0, Math.PI * 2)
  ctx.fill()
}
