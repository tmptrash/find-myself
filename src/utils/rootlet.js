//
// Rootlets along a root: side roots it puts out now and then along its
// line, each a hair off to one side or the other, bent a little on along
// its length and tapering to a point — and branching as a root does
// (spec.forks: each fork level puts `count` [min, max] smaller ones off
// every rootlet of the level before, somewhere in `along` [min, max] of
// its length, `long` times its length and `w` times its width there,
// leaving it `turn` [min, max] rad off its way): a fractal fringe. A
// spec's `jag` (rad) turns each piece of a rootlet a little either way at
// random — a twig, not an arc — and its `droop` (0 … 1) leans each piece
// that much of the way on toward straight down — hanging, as roots grow.
// Rounded ones (the thick old roots'): a spec's `fillet` first pieces
// turn off the root's way only by degrees (no sharp crotch where it
// leaves it), its `taper` keeps its width longer (falling as the length
// gone to that power: a blunt, rounded tip), and stroked round (stroke's
// `round`: see tracePiece) their kinks are curves.
// Laid by a seeded random — every picture shows the same ones.
//
const HALF = 0.5
const PAD_SHARE = 0.45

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
 * @param {Array<{count: number[], along: number[], long: number, w: number, turn: number[]}>} [spec.forks] - Its branching, level by level (see the module's note)
 * @param {number} [spec.jag=0] - How far each piece turns at random (rad, either way)
 * @param {number} [spec.droop=0] - How much of the way on toward straight down each piece leans
 * @param {number} [spec.fillet=0] - First pieces turning off the root's way by degrees
 * @param {number} [spec.taper=1] - Power of the length gone its width falls by
 * @returns {Array<Array<{x: number, y: number, w: number}>>} Each rootlet's points, its base first, with its width there — a fork's also its `parent` (index in this list, the one before it) and `at` (the parent's point it leaves from); -1 for one off the root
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
      const base = rootlet(rng, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, Math.atan2(b.y - a.y, b.x - a.x), widthAt(i - 1 + u) * spec.w, between(rng, spec.long), spec.turn, spec)
      base.parent = -1
      base.at = 0
      out.push(base)
      forkOff(rng, out, out.length - 1, spec, 0)
      next += between(rng, spec.every)
    }
    s += len
  }
  return out
}

/**
 * Strokes rootlets in one ink: each piece as wide as the rootlet is there
 * (times `share`, plus `pad` — a contour's pad no wider than PAD_SHARE of
 * the rootlet's own width there: so its ink shows the same all along it,
 * to its tip, never a dark hair round a thread of it), round-capped so
 * the pieces join smoothly — `lift` of its width up off its line (a lit
 * top), and none of a piece thinner than `least` px; `round`: its kinks
 * curves (tracePiece).
 * @param {CanvasRenderingContext2D} ctx - Context to paint on
 * @param {Array<Array<{x: number, y: number, w: number}>>} rootlets - From sprout
 * @param {string} ink - CSS colour
 * @param {number} share - Of each rootlet's width
 * @param {number} pad - Px added to it (a contour's)
 * @param {number} [ox=0] - Canvas origin X in the rootlets' space
 * @param {number} [oy=0] - Canvas origin Y in the rootlets' space
 * @param {number} [lift=0] - Of each piece's width it is drawn up off its line
 * @param {number} [least=0] - Px wide a piece is at the least to be drawn
 * @param {boolean} [round=false] - Its kinks curves (see tracePiece)
 */
export function stroke(ctx, rootlets, ink, share, pad, ox = 0, oy = 0, lift = 0, least = 0, round = false) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = ink
  for (const pts of rootlets) {
    for (let i = 1; i < pts.length; i++) {
      const w = pts[i - 1].w
      if (w < least) continue
      ctx.lineWidth = w * share + Math.min(pad, w * PAD_SHARE)
      ctx.beginPath()
      tracePiece(ctx, pts, i, ox, oy + w * lift, round)
      ctx.stroke()
    }
  }
}

/**
 * Traces a line's piece i (its point i - 1 to i) as a path to stroke on
 * its own: straight — or round, the line then running through its pieces'
 * middles and curving round each point between (that point the curve's
 * control): piece i from the middle of piece i (its first from the line's
 * start) round point i to the middle of the next (its last on to the
 * line's end) — as many strokes, no kink left.
 * @param {CanvasRenderingContext2D} ctx - Context to trace on
 * @param {Array<{x: number, y: number}>} pts - The line
 * @param {number} i - The piece (1 … pts.length - 1)
 * @param {number} ox - Canvas origin X in the line's space
 * @param {number} oy - Canvas origin Y in the line's space
 * @param {boolean} round - Curved round its points
 */
export function tracePiece(ctx, pts, i, ox, oy, round) {
  const a = pts[i - 1]
  const b = pts[i]
  if (!round) {
    ctx.moveTo(a.x - ox, a.y - oy)
    ctx.lineTo(b.x - ox, b.y - oy)
    return
  }
  i === 1 ? ctx.moveTo(a.x - ox, a.y - oy) : ctx.moveTo((a.x + b.x) * HALF - ox, (a.y + b.y) * HALF - oy)
  if (i === pts.length - 1) {
    ctx.lineTo(b.x - ox, b.y - oy)
    return
  }
  const c = pts[i + 1]
  ctx.quadraticCurveTo(b.x - ox, b.y - oy, (b.x + c.x) * HALF - ox, (b.y + c.y) * HALF - oy)
}
//
// The forks of the rootlet at `index` of `out` (its fork level `level`),
// and theirs on down (see spec.forks).
//
function forkOff(rng, out, index, spec, level) {
  const fork = spec.forks?.[level]
  if (!fork) return
  const parent = out[index]
  const count = Math.round(between(rng, fork.count))
  const long = pathLength(parent)
  for (let n = 0; n < count; n++) {
    const at = Math.min(parent.length - 2, Math.max(1, Math.round(between(rng, fork.along) * (parent.length - 1))))
    const a = parent[at]
    const b = parent[at + 1]
    const child = rootlet(rng, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), a.w * fork.w, long * fork.long, fork.turn, spec)
    child.parent = index
    child.at = at
    out.push(child)
    forkOff(rng, out, out.length - 1, spec, level + 1)
  }
}
function pathLength(pts) {
  let sum = 0
  for (let i = 1; i < pts.length; i++) sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
  return sum
}
//
// One rootlet `long` px off a point headed `way`: off to a side picked at
// random (`turn` [min, max] rad off that way), bending on one way along
// its pieces (and jagged, drooping, as its spec has it), its width
// falling from `w` to the spec's tip.
//
function rootlet(rng, x, y, way, w, long, turn, spec) {
  const side = rng() < HALF ? -1 : 1
  const bend = (rng() - HALF) * 2 * spec.bend / spec.steps
  const fillet = spec.fillet ?? 0
  const taper = spec.taper ?? 1
  let a = way + side * between(rng, turn)
  const pts = [{ x, y, w }]
  for (let n = 1; n <= spec.steps; n++) {
    a += bend
    spec.jag && (a += (rng() - HALF) * 2 * spec.jag)
    spec.droop && (a += Math.atan2(Math.cos(a), Math.sin(a)) * spec.droop)
    const last = pts[n - 1]
    const heads = n > fillet ? a : way + wrap(a - way) * n / (fillet + 1)
    pts.push({ x: last.x + Math.cos(heads) * long / spec.steps, y: last.y + Math.sin(heads) * long / spec.steps, w: w + (spec.tip - w) * Math.pow(n / spec.steps, taper) })
  }
  return pts
}
function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}
function between(rng, [from, to]) {
  return from + rng() * (to - from)
}
