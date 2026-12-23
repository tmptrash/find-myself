//
// A picture laid along a round body seen from its side: rings of `rows`
// points at stations along it, from its back's edge to its belly's, each
// point shaded on its own. For a body coming round towards the viewer, whose
// breadth shows as it does (the apple bug's turn); a body seen flat from the
// side needs only a strip (strip-mesh.js).
//

/**
 * Creates a tube's side.
 * @param {Object} k - Kaplay instance
 * @param {Array<number>} along - Every station's place on the picture (0 its left edge, 1 its right)
 * @param {number} rows - Points across it at every station
 * @returns {Object} Tube inst
 */
export function create(k, along, rows) {
  const inst = {
    k,
    along,
    rows,
    pts: [],
    uv: [],
    colors: [],
    indices: [],
    perStation: (rows - 1) * 6,
    frame: null
  }
  along.forEach((_, i) => {
    for (let row = 0; row < rows; row++) {
      inst.pts.push(k.vec2(0, 0))
      inst.uv.push(k.vec2(0, 0))
      inst.colors.push(k.rgb(0, 0, 0))
      if (i === 0 || row === 0) continue
      const b = i * rows + row
      const a = b - rows
      inst.indices.push(a - 1, a, b - 1, a, b, b - 1)
    }
  })
  return inst
}

/**
 * Sets one point (world).
 * @param {Object} inst - Tube inst
 * @param {number} i - Station
 * @param {number} row - Across it, 0 at the picture's top edge
 * @param {{x: number, y: number}} at
 */
export function setPoint(inst, i, row, at) {
  const p = inst.pts[i * inst.rows + row]
  p.x = at.x
  p.y = at.y
}

/**
 * Tints one point.
 * @param {Object} inst - Tube inst
 * @param {number} i - Station
 * @param {number} row - Across it, 0 at the picture's top edge
 * @param {{r: number, g: number, b: number}} tint
 * @param {number} light - Share of that tint's light it is drawn with
 */
export function setTint(inst, i, row, tint, light) {
  const color = inst.colors[i * inst.rows + row]
  color.r = tint.r * light
  color.g = tint.g * light
  color.b = tint.b * light
}

/**
 * Draws it between two of its stations.
 * @param {Object} inst - Tube inst
 * @param {{name: string, quad: {x: number, y: number, w: number, h: number}}} tile - The picture's tile in an atlas (createCanvasAtlasBuilder)
 * @param {number} from - First station
 * @param {number} to - Last station
 */
export function onDraw(inst, tile, from, to) {
  const frame = inst.k.getSprite(tile.name)?.data?.frames?.[0]
  if (!frame || to <= from) return
  frame !== inst.frame && layPicture(inst, frame, tile)
  inst.k.drawPolygon({
    pts: inst.pts,
    uv: inst.uv,
    colors: inst.colors,
    indices: inst.indices.slice(from * inst.perStation, to * inst.perStation),
    tex: frame.tex
  })
}
//
// Where on the texture every point's picture lies.
//
function layPicture(inst, frame, { quad }) {
  inst.frame = frame
  const { q } = frame
  inst.along.forEach((u, i) => {
    const x = q.x + (quad.x + u * quad.w) * q.w
    for (let row = 0; row < inst.rows; row++) {
      inst.uv[i * inst.rows + row].set(x, q.y + (quad.y + row / (inst.rows - 1) * quad.h) * q.h)
    }
  })
}
