import { createSeededRandom } from './seeded-random.js'
//
// The bark of a painted tree laid on its roots (root-growth.js paths), so
// they read as the trunk going on into the ground: the trunk's bark is taken
// off its picture and pulled straight, then wound along every root piece by
// piece, its grooves running the root's way. A root carries as much of the
// trunk's breadth as it is thick (WIDTHS: up to `upTo` px wide it takes
// `share` of it), so its grooves are as fine as the trunk's; shaded round —
// dark at both its edges (EDGE strong, over EDGE_IN of its width), as the
// trunk is. The trunk's own dark edges (MARGIN of its breadth) are left out.
//
const WIDTHS = [{ upTo: 5, share: 0.12 }, { upTo: 10, share: 0.2 }, { upTo: 17, share: 0.32 }, { upTo: Infinity, share: 0.46 }]
const MARGIN = 0.12
const EDGE = 0.62
const EDGE_IN = 0.36
const SKIN_W = 64
const SOLID_ALPHA = 128
const RGBA = 4
//
// Roots thinner than LEAST px are left as they are painted under it. Every
// piece is laid in PARTS slices, each reaching OVERLAP of its length under
// the next; a root starts anywhere along the bark. A paler root (`dim`)
// takes less of the bark: PALE of its paleness off.
//
const LEAST = 2.2
const PARTS = 3
const OVERLAP = 1.35
const PALE = 0.85
const HALF = 0.5
const SEED = 5309

/**
 * Takes the bark off a trunk's picture.
 * @param {CanvasImageSource} img - The tree's picture
 * @param {{x: number, y: number, w: number, h: number}} rect - A stretch of its trunk (px), nothing but the trunk in it
 * @param {string} dark - The ink of its shaded edges
 * @returns {Array<{upTo: number, canvas: HTMLCanvasElement}>} Its skins by the width of the root they are for
 */
export function take(img, rect, dark) {
  const straight = straightened(img, rect)
  const rng = createSeededRandom(SEED)
  const skins = WIDTHS.map(({ upTo, share }) => ({ upTo, canvas: skinOf(straight, share, rng(), dark) }))
  free(straight)
  return skins
}

/**
 * Lays the bark on roots already painted (their contours and bodies).
 * @param {CanvasRenderingContext2D} ctx - Context to paint on
 * @param {Array<Array<Object>>} paths - Roots, the nearer ones last
 * @param {Array<Object>} skins - From take()
 * @param {number} ox - Canvas origin X (world)
 * @param {number} oy - Canvas origin Y (world)
 * @param {number} strength - How much of it is seen over what is painted under it (0 … 1)
 */
export function lay(ctx, paths, skins, ox, oy, strength) {
  const rng = createSeededRandom(SEED)
  paths.forEach(pts => layOn(ctx, pts, skins, rng(), ox, oy, strength))
}

/**
 * Gives the skins' canvases back.
 * @param {Array<Object>} skins - From take()
 */
export function release(skins) {
  skins.forEach(({ canvas }) => free(canvas))
}
//
// The trunk with its edges pulled straight, every row of it over the whole
// width, without its dark margins.
//
function straightened(img, { x, y, w, h }) {
  const cut = canvasOf(w, h)
  const from = cut.getContext('2d', { willReadFrequently: true })
  from.drawImage(img, x, y, w, h, 0, 0, w, h)
  const px = from.getImageData(0, 0, w, h).data
  const out = canvasOf(w, h)
  const ctx = out.getContext('2d')
  for (let row = 0; row < h; row++) {
    let left = 0
    let right = w - 1
    while (left < right && px[(row * w + left) * RGBA + RGBA - 1] < SOLID_ALPHA) left++
    while (right > left && px[(row * w + right) * RGBA + RGBA - 1] < SOLID_ALPHA) right--
    const wide = right - left + 1
    ctx.drawImage(cut, left + wide * MARGIN, row, wide * (1 - MARGIN * 2), 1, 0, row, w, 1)
  }
  free(cut)
  return out
}
//
// One skin: `share` of the bark's breadth from `at` (0 … 1) of what room
// there is, there and back again along its length so it repeats with no
// seam, its edges in shade.
//
function skinOf(straight, share, at, dark) {
  const { width, height } = straight
  const canvas = canvasOf(SKIN_W, height * 2)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const wide = width * share
  const x = (width - wide) * at
  ctx.drawImage(straight, x, 0, wide, height, 0, 0, SKIN_W, height)
  ctx.save()
  ctx.scale(1, -1)
  ctx.drawImage(straight, x, 0, wide, height, 0, -height * 2, SKIN_W, height)
  ctx.restore()
  const shade = ctx.createLinearGradient(0, 0, SKIN_W, 0)
  shade.addColorStop(0, dark)
  shade.addColorStop(EDGE_IN, `${dark}00`)
  shade.addColorStop(1 - EDGE_IN, `${dark}00`)
  shade.addColorStop(1, dark)
  ctx.globalAlpha = EDGE
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, SKIN_W, height * 2)
  return canvas
}
function layOn(ctx, pts, skins, start, ox, oy, strength) {
  const widest = pts.reduce((w, p) => Math.max(w, p.w), 0)
  if (widest < LEAST) return
  const { canvas } = skins.find(skin => widest <= skin.upTo)
  const perPx = SKIN_W / widest
  let along = start * canvas.height
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    if (Math.min(a.w, b.w) < LEAST) continue
    const ways = [wayAt(pts, i - 1), wayAt(pts, i)]
    ctx.globalAlpha = strength * (1 - (b.dim ?? 0) * PALE)
    for (let n = 0; n < PARTS; n++) {
      const from = between(a, b, ways, n / PARTS)
      const to = between(a, b, ways, (n + 1) / PARTS)
      along = laySlice(ctx, canvas, from, to, along, perPx, ox, oy)
    }
  }
  ctx.globalAlpha = 1
}
//
// One slice from a cross-cut of the root to the next, `along` px into the
// skin; how far along it the next one starts.
//
function laySlice(ctx, skin, from, to, along, perPx, ox, oy) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const long = Math.max(1, Math.hypot(dx, dy) * perPx)
  const at = along + long * OVERLAP > skin.height ? 0 : along
  ctx.save()
  ctx.transform(from.nx * from.w / SKIN_W, from.ny * from.w / SKIN_W, dx / long, dy / long, from.x - ox - from.nx * from.w * HALF, from.y - oy - from.ny * from.w * HALF)
  ctx.drawImage(skin, 0, at, SKIN_W, long * OVERLAP, 0, 0, SKIN_W, long * OVERLAP)
  ctx.restore()
  return at + long
}
function wayAt(pts, i) {
  const a = pts[Math.max(0, i - 1)]
  const b = pts[Math.min(pts.length - 1, i + 1)]
  const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: (b.x - a.x) / long, y: (b.y - a.y) / long }
}
//
// The root's middle, width and the way across it `u` of the way from a to b,
// curved between the ways it goes at both.
//
function between(a, b, [from, to], u) {
  const long = Math.hypot(b.x - a.x, b.y - a.y)
  const v = 1 - u
  const bend = u * v * long
  const wx = from.x * v + to.x * u
  const wy = from.y * v + to.y * u
  const size = Math.hypot(wx, wy) || 1
  return {
    x: a.x * v + b.x * u + (from.x * v - to.x * u) * bend,
    y: a.y * v + b.y * u + (from.y * v - to.y * u) * bend,
    w: a.w * v + b.w * u,
    nx: -wy / size,
    ny: wx / size
  }
}
function canvasOf(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w)
  canvas.height = Math.ceil(h)
  return canvas
}
function free(canvas) {
  canvas.width = 0
  canvas.height = 0
}
