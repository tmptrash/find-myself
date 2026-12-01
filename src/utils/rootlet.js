//
// Rootlets along a root: small side roots it puts out now and then along
// its line, each a short hair off to one side or the other, bent a little
// on along its length and tapering to a point. Laid by a seeded random —
// every picture shows the same ones.
//
const HALF = 0.5

/**
 * Lays the rootlets along a root's line.
 * @param {() => number} rng - Seeded random
 * @param {Array<{x: number, y: number}>} pts - The root's line, from its foot on
 * @param {(at: number) => number} widthAt - The root's width at a point of its line (its index, fractional between two)
 * @param {Object} spec
 * @param {number} spec.from - Px along the root before the first one
 * @param {number[]} spec.every - Px along the root from one to the next ([min, max])
 * @param {number[]} spec.long - How long each is ([min, max] px)
 * @param {number[]} spec.turn - How far off the root's way each leaves it ([min, max] rad)
 * @param {number} spec.bend - How far each bends on along its length (rad at most, either way)
 * @param {number} spec.w - A rootlet's width at its base, of the root's there
 * @param {number} spec.tip - A rootlet's width at its tip (px)
 * @param {number} spec.steps - Pieces a rootlet is laid in
 * @returns {Array<Array<{x: number, y: number, w: number}>>} Each rootlet's points, its base first, with its width there
 */
export function sprout(rng, pts, widthAt, spec) {
  const out = []
  let s = 0
  let next = spec.from + between(rng, spec.every)
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    while (len > 0 && next <= s + len) {
      const u = (next - s) / len
      out.push(rootlet(rng, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, Math.atan2(b.y - a.y, b.x - a.x), widthAt(i - 1 + u) * spec.w, spec))
      next += between(rng, spec.every)
    }
    s += len
  }
  return out
}

/**
 * Strokes rootlets in one ink: each piece as wide as the rootlet is there
 * (times `share`, plus `pad`), round-capped so the pieces join smoothly.
 * @param {CanvasRenderingContext2D} ctx - Context to paint on
 * @param {Array<Array<{x: number, y: number, w: number}>>} rootlets - From sprout
 * @param {string} ink - CSS colour
 * @param {number} share - Of each rootlet's width
 * @param {number} pad - Px added to it (a contour's)
 * @param {number} [ox=0] - Canvas origin X in the rootlets' space
 * @param {number} [oy=0] - Canvas origin Y in the rootlets' space
 */
export function stroke(ctx, rootlets, ink, share, pad, ox = 0, oy = 0) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = ink
  for (const pts of rootlets) {
    for (let i = 1; i < pts.length; i++) {
      ctx.lineWidth = pts[i - 1].w * share + pad
      ctx.beginPath()
      ctx.moveTo(pts[i - 1].x - ox, pts[i - 1].y - oy)
      ctx.lineTo(pts[i].x - ox, pts[i].y - oy)
      ctx.stroke()
    }
  }
}
//
// One rootlet off a point of the root headed `way`: off to a side picked
// at random, bending on one way along its pieces, its width falling from
// `w` to the spec's tip.
//
function rootlet(rng, x, y, way, w, spec) {
  const side = rng() < HALF ? -1 : 1
  const long = between(rng, spec.long)
  const bend = (rng() - HALF) * 2 * spec.bend / spec.steps
  let a = way + side * between(rng, spec.turn)
  const pts = [{ x, y, w }]
  for (let n = 1; n <= spec.steps; n++) {
    a += bend
    const last = pts[n - 1]
    pts.push({ x: last.x + Math.cos(a) * long / spec.steps, y: last.y + Math.sin(a) * long / spec.steps, w: w + (spec.tip - w) * n / spec.steps })
  }
  return pts
}
function between(rng, [from, to]) {
  return from + rng() * (to - from)
}
