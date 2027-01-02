//
// A dead branch on the side of a backdrop tree's trunk (forest-picture-trees.js), grown out of it as its painted ones are: the trunk's
// dark contour does not run on across the branch but turns off along its foot, round the crotch over it and by a longer sweep under
// it. So the branch is laid out first (its foot, its pieces, its twigs), then painted twice: its contour behind the trunk, then its
// wood over the trunk's edge, which opens the trunk's own contour there.
//
// A branch is `parts` pieces, each a little aside of the last (`wander`, rad); a twig leaves it at a piece's end (`odds`), aside by
// `out` (rad), `len` of its length and `thin` of its thickness; at its end a branch is `tip` of its thickness.
//
const TWIG = { parts: 5, wander: 0.22, odds: 0.75, out: [0.5, 1], len: [0.35, 0.62], thin: 0.66, tip: 0.14, depth: 2 }
//
// The foot, in shares of the branch's thickness: how far from the trunk's edge the branch has its own thickness (`out`), how far
// under and over it the trunk's edge begins to turn into it (`under`, `over`), how far into the trunk its wood goes past the contour (px).
//
const FOOT = { out: 1.5, under: 2.6, over: 1.5, into: 1.5 }
//
// The contour is no wider than this on a twig (of its thickness, and px).
//
const CONTOUR = { share: 0.35, least: 0.4 }
//
// A bird sits on the middle of this piece of the branch itself: past the trunk, before the wood gets too thin.
//
const SEAT_PIECE = 2

/**
 * Lays a branch out (nothing is painted yet).
 * @param {Object} branch
 * @param {(y: number) => (number|null)} branch.edgeAt - X of the trunk's edge on the branch's side by Y (null: no plain trunk there)
 * @param {number} branch.y - Where it leaves the trunk
 * @param {number} branch.angle - Its way off straight up (rad; under 0: to the left)
 * @param {number} branch.len - Its length (px)
 * @param {number} branch.thick - Its thickness at the foot (px)
 * @param {number} branch.line - How wide the trunk's contour is (px)
 * @param {() => number} branch.rng - Random in [0, 1): how it wanders and where its twigs leave it
 * @returns {{foot: Path2D, pieces: Array<Object>, line: number, points: Array<{x: number, y: number}>, seat: {x: number, y: number}}|null} What paint() paints, the points it goes through off the trunk and where a bird may sit on it (null: no plain trunk there)
 */
export function layOut({ edgeAt, y, angle, len, thick, line, rng }) {
  const side = Math.sign(angle)
  const [under, middle, over] = [y + FOOT.under * thick, y, y - FOOT.over * thick].map(edgeAt)
  if (under === null || middle === null || over === null) return null
  const way = { x: Math.sin(angle), y: -Math.cos(angle) }
  const root = { x: middle - side * line, y }
  const start = { x: root.x + way.x * FOOT.out * thick, y: root.y + way.y * FOOT.out * thick }
  const pieces = grow([], start.x, start.y, angle, len, thick, TWIG.depth, rng)
  const foot = footOf({ x: under - side * line, y: y + FOOT.under * thick }, { x: over - side * line, y: y - FOOT.over * thick }, root, start, way, side, thick)
  const { x, y: from, to, wide } = pieces.filter(({ isTwig }) => !isTwig)[SEAT_PIECE]
  const seat = { x: (x + to.x) / 2, y: (from + to.y - wide) / 2 }
  return { foot, pieces, line, seat, points: pieces.flatMap(({ x, y: from, to }) => [{ x: (x + to.x) / 2, y: (from + to.y) / 2 }, to]) }
}

/**
 * Paints a laid out branch on a painted trunk.
 * @param {CanvasRenderingContext2D} ctx - The tree's own canvas, Y down
 * @param {Object} branch - From layOut()
 * @param {{wood: string, edge: string}} colors - The wood's and the contour's colours
 */
export function paint(ctx, { foot, pieces, line }, { wood, edge }) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.globalCompositeOperation = 'destination-over'
  ctx.strokeStyle = edge
  ctx.fillStyle = edge
  ctx.lineWidth = line * 2
  ctx.fill(foot)
  ctx.stroke(foot)
  strokePieces(ctx, pieces, wide => wide + Math.min(line, wide * CONTOUR.share + CONTOUR.least) * 2)
  ctx.globalCompositeOperation = 'source-over'
  ctx.strokeStyle = wood
  ctx.fillStyle = wood
  strokePieces(ctx, pieces, wide => wide)
  ctx.fill(foot)
  ctx.restore()
}
//
// The foot's outline: from the trunk's edge under the branch along a curve to the branch's lower side, back from its upper side to the
// trunk's edge over it. Each curve bends where the branch's side, drawn on, would meet the trunk's edge.
//
function footOf(under, over, root, start, way, side, thick) {
  const across = { x: -way.y * side * thick / 2, y: way.x * side * thick / 2 }
  const low = { x: start.x + across.x, y: start.y + across.y }
  const high = { x: start.x - across.x, y: start.y - across.y }
  const path = new Path2D()
  path.moveTo(under.x, under.y)
  path.quadraticCurveTo(root.x, low.y - (low.x - root.x) / way.x * way.y, low.x, low.y)
  path.lineTo(high.x, high.y)
  path.quadraticCurveTo(root.x, high.y - (high.x - root.x) / way.x * way.y, over.x, over.y)
  path.lineTo(root.x - side * FOOT.into, root.y)
  path.closePath()
  return path
}
//
// A bare branch's pieces from its thick end on, `angle` off straight up, with its twigs'.
//
function grow(pieces, x, y, angle, len, thick, depth, rng) {
  const step = len / TWIG.parts
  let side = rng() < 0.5 ? -1 : 1
  for (let i = 0; i < TWIG.parts; i++) {
    const left = 1 - i / TWIG.parts
    const to = { x: x + Math.sin(angle) * step, y: y - Math.cos(angle) * step }
    const wide = Math.max(1, thick * (TWIG.tip + (1 - TWIG.tip) * left))
    pieces.push({ x, y, to, wide, isTwig: depth < TWIG.depth })
    x = to.x
    y = to.y
    if (depth && i < TWIG.parts - 1 && rng() < TWIG.odds) {
      grow(pieces, x, y, angle + side * between(TWIG.out, rng), len * between(TWIG.len, rng) * left, wide * TWIG.thin, depth - 1, rng)
      side = -side
    }
    angle += (rng() - 0.5) * 2 * TWIG.wander
  }
  return pieces
}
function strokePieces(ctx, pieces, widthOf) {
  pieces.forEach(({ x, y, to, wide }) => {
    ctx.lineWidth = widthOf(wide)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  })
}
function between([least, most], rng) {
  return least + rng() * (most - least)
}
