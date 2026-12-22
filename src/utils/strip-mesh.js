//
// A picture laid along a bending strip: `count` stations along it, each a
// pair of points on its upper and lower edge, two triangles between every
// two of them. The caller sets the pairs anew each frame (setPair); what of
// the picture lies at each station is fixed when it is made. For soft bodies
// drawn from one long piece — a lizard's trunk and tail, a tongue.
//
const STATION_PTS = 2

/**
 * Creates a strip.
 * @param {Object} k - Kaplay instance
 * @param {Array<number>} along - Every station's place on the picture (0 its left edge, 1 its right)
 * @returns {Object} Strip inst
 */
export function create(k, along) {
  const inst = {
    k,
    along,
    pts: [],
    uv: [],
    indices: [],
    frame: null
  }
  along.forEach((_, i) => {
    inst.pts.push(k.vec2(0, 0), k.vec2(0, 0))
    inst.uv.push(k.vec2(0, 0), k.vec2(0, 0))
    if (i === 0) return
    const a = (i - 1) * STATION_PTS
    inst.indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  })
  return inst
}

/**
 * Sets one station's points on the upper and the lower edge (world).
 * @param {Object} inst - Strip inst
 * @param {number} i - Station
 * @param {{x: number, y: number}} top - On the picture's top edge
 * @param {{x: number, y: number}} bottom - On its bottom edge
 */
export function setPair(inst, i, top, bottom) {
  const a = inst.pts[i * STATION_PTS]
  const b = inst.pts[i * STATION_PTS + 1]
  a.x = top.x
  a.y = top.y
  b.x = bottom.x
  b.y = bottom.y
}

/**
 * Draws the strip, or its first `stations` stations only.
 * @param {Object} inst - Strip inst
 * @param {{name: string, quad: {x: number, y: number, w: number, h: number}}} tile - The picture's tile in an atlas (createCanvasAtlasBuilder)
 * @param {Object|null} [color=null] - Tint
 * @param {number} [stations] - How many of its stations (all)
 */
export function onDraw(inst, tile, color = null, stations = inst.along.length) {
  const frame = inst.k.getSprite(tile.name)?.data?.frames?.[0]
  if (!frame) return
  frame !== inst.frame && layPicture(inst, frame, tile)
  const cut = stations < inst.along.length
  inst.k.drawPolygon({
    pts: inst.pts,
    uv: inst.uv,
    indices: cut ? inst.indices.slice(0, (stations - 1) * STATION_PTS * (STATION_PTS + 1)) : inst.indices,
    tex: frame.tex,
    ...(color ? { color } : {})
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
    inst.uv[i * STATION_PTS].set(x, q.y + quad.y * q.h)
    inst.uv[i * STATION_PTS + 1].set(x, q.y + (quad.y + quad.h) * q.h)
  })
}
