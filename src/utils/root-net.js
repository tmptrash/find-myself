import * as Rootlet from './rootlet.js'
//
// A stalk-eye's root system in the soil, one living thing — its roots
// like pipes run into one pipe (the cave's stalk-eyes, the forest's). Its
// lines (the trunk's) are grown through the soil from knot to knot; none
// runs straight: every stretch of its knots longer than ROAM_STEP px roams
// off it on the way (points every ROAM_STEP px or so, each ROAM px at most
// aside), and no line turns a corner: every bend of those is rounded off
// into an arc (ROUND_R px either side of it at the most, never more than
// ROUND_SHARE of either side, ROUND_PTS points; a bend gentler than
// ROUND_STRAIGHT, as a cosine, is left). Each stalk-eye's own root comes
// out of its very foot (TOP_IN px up under it, then ROOT_DIP px down) and
// sweeps round in one arc into a trunk's line (grown first down through
// points of its own, `via`, where it has them): leaving the foot down, it
// comes into the line the way that runs, ARC_REACH of its depth on past
// the line's point under the foot (a cubic curve, its handles
// ARC_HANDLE..+ARC_HANDLE_RANGE of the way between its ends, each swung
// ARC_SWAY of that aside its own way — a lopsided, wilful sweep —, grown
// through a point every ARC_STEP px of it); there it runs on along the
// line JOIN_RUN px (as one pipe runs into another: no seam, no corner —
// the join rounded off: its JOIN_ROUND points either side of it eased
// JOIN_PASSES times toward their neighbours). All of them put out
// rootlets that fork on twice over (ROOTLETS: see rootlet.js; none on an
// eye's root's first NECK px) — a fork whose parent was cut short before
// it is dropped with it. An eye's root is the stalk itself going on down into the ground:
// as thick as the stalk's foot, its inks the stalk's turning to the
// root's own over NECK px, narrowing to the trunk's width where it meets
// it. Every line grows from point to point (TOWARD of the way to the next
// a step, wandering WOBBLE rad, STEP px a step; done within NEAR px of
// it, MOST_STEPS steps at the most) only where its soil lets it, turning
// (STEER rad a try, STEER_TRIES tries either way) where it would leave
// it; an eye's root never back up over its foot's depth. Painted as one —
// every line's and rootlet's CONTOUR px contour first, then every body,
// then every lit middle (LIGHT of its width) — so where roots meet their
// bodies run into one another inside one unbroken outline. A caller may
// lay its own rootlets (sproutAll's `spec`) and paint them its own way
// (paint's `look`: the contour's px, the lit middle's share of the width,
// how far up off the middle it lies — a lit top — and how thin a piece is
// left without it); PLAIN is the way above.
//
const ROUND_R = 110
const ROUND_SHARE = 0.45
const ROUND_PTS = 8
const ROUND_STRAIGHT = 0.995
const ARC_REACH = 0.9
const ARC_HANDLE = 0.38
const ARC_HANDLE_RANGE = 0.3
const ARC_SWAY = 0.45
const ARC_STEP = 30
const ROAM_STEP = 220
const ROAM = 55
const STEP = 9
const WOBBLE = 0.42
const TOWARD = 0.22
const NEAR = 14
const MOST_STEPS = 600
export const TOP_IN = 4
const ROOT_DIP = 10
const JOIN_RUN = 40
const START_NEAR = 80
const JOIN_ROUND = 3
const JOIN_PASSES = 3
const STEER = 0.15
const STEER_TRIES = 7
export const CONTOUR = 2
const LIGHT = 0.3
const ROOTLETS = {
  every: [16, 34],
  long: [18, 42],
  turn: [0.55, 1.1],
  bend: 1.5,
  w: 0.5,
  tip: 0.9,
  steps: 7,
  forks: [
    { count: [1, 3], along: [0.3, 0.85], long: 0.55, w: 0.7, turn: [0.45, 0.95] },
    { count: [0, 2], along: [0.35, 0.85], long: 0.5, w: 0.7, turn: [0.45, 0.95] }
  ]
}
const HALF = 0.5
const PLAIN = { contour: CONTOUR, light: LIGHT, lift: 0, least: 0 }
//
// Thick old roots (the stalk-eyes' in the cave and the forest): a body of
// their own — no dark line round them, only a darker rim (look.contour
// px), their lit top (look.light of their width, look.lift of it up off
// the middle; none on a rootlet thinner than look.least px) — and out of
// them rootlets hanging into the soil (rootlets: one every `every` px,
// `long` px long, `turn` rad off the root's way, jagged `jag` rad a piece
// and drooping `droop` of the way down a piece, `w` of the root's width
// at their base down to `tip` px), forking on three times over into
// hair-thin twigs (`forks`: see rootlet.js) — rounded: leaving the root
// by degrees over `fillet` pieces, their width falling as the length gone
// to the power `taper` (blunt tips); the roots' lines and rootlets alike
// painted with their kinks curved (look.round, Rootlet.tracePiece).
//
export const THICK = {
  look: { contour: 1, light: 0.42, lift: 0.18, least: 1.4, round: true },
  rootlets: {
    every: [18, 44],
    long: [30, 90],
    turn: [0.3, 1.15],
    bend: 0.5,
    jag: 0.14,
    droop: 0.05,
    w: 0.45,
    tip: 0.6,
    steps: 9,
    fillet: 2,
    taper: 1.5,
    forks: [
      { count: [1, 3], along: [0.15, 0.9], long: 0.55, w: 0.62, turn: [0.3, 0.85] },
      { count: [1, 2], along: [0.2, 0.9], long: 0.5, w: 0.62, turn: [0.3, 0.85] },
      { count: [0, 2], along: [0.3, 0.9], long: 0.42, w: 0.62, turn: [0.3, 0.85] }
    ]
  }
}
//
// An eye's root's first NECK px (stalk inks turning to the root's, no
// rootlets).
//
export const NECK = 70

/**
 * Grows one of the trunk's lines through its knots (roamed and rounded
 * off, see the module's note); its widths are left 0 (widen).
 * @param {() => number} rng - Seeded random
 * @param {Array<[number, number]>} knots - Its knots (world)
 * @param {(x: number, y: number) => boolean} soil - Whether a line may step to a point
 * @returns {Array<{x: number, y: number, s: number, w: number}>} Its points, `s` px along it
 */
export function growLine(rng, knots, soil) {
  const pts = rounded(roamed(rng, knots))
  const out = [{ x: pts[0][0], y: pts[0][1], s: 0, w: 0 }]
  for (let n = 1; n < pts.length; n++) growTo(rng, out, { x: pts[n][0], y: pts[n][1] }, -Infinity, soil)
  return out
}

/**
 * Gives a line its width: `from` at its first point to `to` at its last.
 * @param {Array<{s: number, w: number}>} pts - The line
 * @param {number} from - Width at its first point
 * @param {number} to - Width at its last
 */
export function widen(pts, from, to) {
  const long = pts[pts.length - 1].s || 1
  for (let i = 0; i < pts.length; i++) pts[i].w = from + (to - from) * pts[i].s / long
}

/**
 * Lays an eye's root: out of the stalk's foot, round into a trunk's line
 * and on along it JOIN_RUN px (see the module's note).
 * @param {() => number} rng - Seeded random
 * @param {number} x - The stalk's foot X (world)
 * @param {number} y - The stalk's foot Y (the ground line)
 * @param {number} w - The stalk's width at its foot
 * @param {Array<{x: number, y: number, s: number, w: number}>} line - The trunk's line it runs into
 * @param {(x: number, y: number) => boolean} soil - Whether a root may step to a point
 * @param {Array<{x: number, y: number}>|null} [via=null] - Points it grows down through first, in turn (its sweep into the line starts at the last)
 * @returns {{main: Array<Object>, last: number}} Its points (as a line's), the index of the trunk's point it runs on along it to
 */
export function layRoot(rng, x, y, w, line, soil, via = null) {
  const main = [{ x, y: y - TOP_IN, s: 0, w: 0 }, { x, y: y + ROOT_DIP, s: TOP_IN + ROOT_DIP, w: 0 }]
  via && via.forEach(p => growTo(rng, main, p, y + ROOT_DIP, soil))
  const last = via ? via[via.length - 1] : { x, y }
  const j = joinOf(line, last.x, last.y)
  arcTo(rng, main, line, j, y + ROOT_DIP, soil)
  widen(main, w, line[j].w)
  const join = main.length - 1
  joinRun(main, line, j)
  roundJoin(main, join)
  return { main, last: j + main.length - 1 - join }
}

/**
 * Lays the rootlets along lines (past `from` px along each), each cut
 * short where it would leave its soil (dropped with fewer than two points
 * left).
 * @param {() => number} rng - Seeded random
 * @param {Array<Array<{x: number, y: number, w: number}>>} lines - The lines
 * @param {number} from - Px along each before its first rootlet
 * @param {(x: number, y: number) => boolean} keep - Whether a rootlet's point lies in its soil
 * @param {Object} [spec=ROOTLETS] - How they are laid (Rootlet.sprout's spec, but `from`)
 * @returns {Array<Array<{x: number, y: number, w: number}>>} The rootlets
 */
export function sproutAll(rng, lines, from, keep, spec = ROOTLETS) {
  const out = []
  for (const pts of lines) {
    const rootlets = Rootlet.sprout(rng, pts, at => pts[Math.min(pts.length - 1, Math.round(at))].w, { ...spec, from })
    const lengths = []
    rootlets.forEach(rootlet => {
      const left = rootlet.findIndex(p => !keep(p.x, p.y))
      const kept = left < 0 ? rootlet : rootlet.slice(0, left)
      const alive = rootlet.parent < 0 || lengths[rootlet.parent] > rootlet.at
      lengths.push(alive ? kept.length : 0)
      alive && kept.length > 1 && out.push(kept)
    })
  }
  return out
}

/**
 * The box round lines and rootlets as painted (their contour and `pad` px
 * more round them).
 * @param {Array<Array<{x: number, y: number, w: number}>>} lines - Lines and rootlets
 * @param {number} pad - Px more round them
 * @returns {{x1: number, y1: number, x2: number, y2: number}}
 */
export function boxOf(lines, pad) {
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  for (const pts of lines) {
    for (const p of pts) {
      const r = p.w * HALF + CONTOUR + pad
      box.x1 = Math.min(box.x1, Math.floor(p.x - r))
      box.y1 = Math.min(box.y1, Math.floor(p.y - r))
      box.x2 = Math.max(box.x2, Math.ceil(p.x + r))
      box.y2 = Math.max(box.y2, Math.ceil(p.y + r))
    }
  }
  return box
}

/**
 * Paints a root system on a canvas whose top left is world (ox, oy):
 * every line's and rootlet's dark contour, then every body, then every lit
 * middle — an eye's root in the stalk's own inks at its top, turning to
 * the root's over NECK px.
 * @param {CanvasRenderingContext2D} ctx - Context to paint on
 * @param {{lines: Array<Array<Object>>, roots: Array<Array<Object>>, rootlets: Array<Array<Object>>}} net - The trunk's lines, the eyes' roots, the rootlets
 * @param {{rootContour: string, root: string, rootLight: string, contour: string, stem: string, stemLight: string}} inks - The roots' and the stalks' inks
 * @param {number} ox - Canvas origin X (world)
 * @param {number} oy - Canvas origin Y (world)
 * @param {{contour: number, light: number, lift: number, least: number, round?: boolean}} [look=PLAIN] - How it is painted (see the module's note)
 */
export function paint(ctx, net, inks, ox, oy, look = PLAIN) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const round = Boolean(look.round)
  const passes = [[inks.rootContour, inks.contour, look.contour, 1, 0, 0], [inks.root, inks.stem, 0, 1, 0, 0], [inks.rootLight, inks.stemLight, 0, look.light, look.lift, look.least]]
  for (const [root, stalk, pad, share, lift, least] of passes) {
    Rootlet.stroke(ctx, net.rootlets, root, share, pad, ox, oy, lift, least, round)
    net.lines.forEach(pts => strokeLine(ctx, pts, root, share, pad, ox, oy, lift, round))
    net.roots.forEach(pts => strokeLine(ctx, pts, neckInk(ctx, pts[0], root, stalk, ox, oy), share, pad, ox, oy, lift, round))
  }
  net.roots.forEach(pts => trimTop(ctx, pts, ox, oy))
}
//
// An eye's root ends flat at its top point, nothing of its round end left
// over it (cut away after it is painted): the stalk stands on it from that
// very line on up (TOP_IN px over its foot), and its foot covers the cut.
//
function trimTop(ctx, pts, ox, oy) {
  const half = pts[1].w * HALF + CONTOUR
  ctx.clearRect(pts[0].x - ox - half, pts[0].y - oy - half, half * 2, half)
}
//
// Where an eye's root comes into its trunk's line: past the line's point
// under its foot, the way the line runs, ARC_REACH of the line's depth
// under the foot along it (no farther than its last point) — but into
// the line's very start where the foot stands over that (the line's point
// under it no more than START_NEAR px along it, or past its start): the
// line then begins in the eye, no end of it left lying loose in the soil.
//
function joinOf(line, x, y) {
  const under = nearestOf(line, x)
  if (line[under].s <= START_NEAR) return 0
  const reach = Math.abs(line[under].y - y) * ARC_REACH
  let j = under
  while (j < line.length - 1 && line[j].s - line[under].s < reach) j++
  return j
}
//
// An eye's root grown on from its last point round into the trunk's line
// at its point j (see ARC_REACH): along a cubic leaving straight down and
// coming in the way the line runs there.
//
function arcTo(rng, pts, line, j, floor, soil) {
  const a = pts[pts.length - 1]
  const b = line[j]
  const prev = line[Math.max(0, j - 1)]
  const next = line[Math.min(line.length - 1, j + 1)]
  const run = Math.hypot(next.x - prev.x, next.y - prev.y) || 1
  const far = Math.hypot(b.x - a.x, b.y - a.y)
  const h1 = far * (ARC_HANDLE + rng() * ARC_HANDLE_RANGE)
  const h2 = far * (ARC_HANDLE + rng() * ARC_HANDLE_RANGE)
  const tx = (next.x - prev.x) / run
  const ty = (next.y - prev.y) / run
  const sway1 = (rng() * 2 - 1) * ARC_SWAY * h1
  const sway2 = (rng() * 2 - 1) * ARC_SWAY * h2
  const c1 = { x: a.x + sway1, y: a.y + h1 }
  const c2 = { x: b.x - tx * h2 - ty * sway2, y: b.y - ty * h2 + tx * sway2 }
  const long = (Math.hypot(c1.x - a.x, c1.y - a.y) + Math.hypot(c2.x - c1.x, c2.y - c1.y) + Math.hypot(b.x - c2.x, b.y - c2.y) + Math.hypot(b.x - a.x, b.y - a.y)) * HALF
  const n = Math.max(1, Math.ceil(long / ARC_STEP))
  for (let i = 1; i < n; i++) growTo(rng, pts, cubicAt(a, c1, c2, b, i / n), floor, soil)
  growTo(rng, pts, b, floor, soil)
}
function cubicAt(a, c1, c2, b, t) {
  const u = 1 - t
  return {
    x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
    y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y
  }
}
//
// A root's turn into the trunk (at its point `at`) rounded off: the
// points round it eased toward their neighbours (see JOIN_ROUND), its last
// point left on the trunk.
//
function roundJoin(pts, at) {
  const from = Math.max(1, at - JOIN_ROUND)
  const to = Math.min(pts.length - 2, at + JOIN_ROUND)
  for (let pass = 0; pass < JOIN_PASSES; pass++) {
    for (let i = from; i <= to; i++) {
      pts[i].x = (pts[i - 1].x + pts[i].x * 2 + pts[i + 1].x) * HALF * HALF
      pts[i].y = (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) * HALF * HALF
    }
  }
}
//
// The index of a line's point nearest a world X.
//
function nearestOf(pts, x) {
  let best = 0
  for (let i = 1; i < pts.length; i++) Math.abs(pts[i].x - x) < Math.abs(pts[best].x - x) && (best = i)
  return best
}
//
// A root come to the trunk's line at its point j runs on along it the way
// it runs, JOIN_RUN px (its points the line's own, as wide as it is).
//
function joinRun(pts, line, j) {
  let last = pts[pts.length - 1]
  for (let i = j + 1; i < line.length && line[i].s - line[j].s <= JOIN_RUN; i++) {
    const p = line[i]
    last = { ...p, s: last.s + Math.hypot(p.x - last.x, p.y - last.y) }
    pts.push(last)
  }
}
//
// A line's knots with every stretch longer than ROAM_STEP px roaming off
// it (see ROAM): points along it about ROAM_STEP px apart, each pushed
// aside its own way.
//
function roamed(rng, knots) {
  const out = [knots[0]]
  for (let i = 1; i < knots.length; i++) {
    const [ax, ay] = knots[i - 1]
    const [bx, by] = knots[i]
    const long = Math.hypot(bx - ax, by - ay)
    const n = Math.floor(long / ROAM_STEP)
    for (let j = 1; j < n; j++) {
      const off = (rng() * 2 - 1) * ROAM
      out.push([ax + (bx - ax) * j / n - (by - ay) / long * off, ay + (by - ay) * j / n + (bx - ax) / long * off])
    }
    out.push(knots[i])
  }
  return out
}
//
// A line's knots with every bend rounded off into an arc (see ROUND_R):
// the knot cut off, a curve in its place from the point ROUND_R before it
// to the point ROUND_R past it, the knot its control point.
//
function rounded(knots) {
  const out = [knots[0]]
  for (let i = 1; i < knots.length - 1; i++) {
    const [px, py] = knots[i]
    const inX = px - knots[i - 1][0]
    const inY = py - knots[i - 1][1]
    const outX = knots[i + 1][0] - px
    const outY = knots[i + 1][1] - py
    const inLen = Math.hypot(inX, inY) || 1
    const outLen = Math.hypot(outX, outY) || 1
    const r = Math.min(ROUND_R, inLen * ROUND_SHARE, outLen * ROUND_SHARE)
    if ((inX * outX + inY * outY) / (inLen * outLen) > ROUND_STRAIGHT) {
      out.push(knots[i])
      continue
    }
    const ax = px - inX / inLen * r
    const ay = py - inY / inLen * r
    const bx = px + outX / outLen * r
    const by = py + outY / outLen * r
    for (let n = 0; n <= ROUND_PTS; n++) {
      const t = n / ROUND_PTS
      const u = 1 - t
      out.push([u * u * ax + 2 * u * t * px + t * t * bx, u * u * ay + 2 * u * t * py + t * t * by])
    }
  }
  out.push(knots[knots.length - 1])
  return out
}
//
// A line grown on from its last point to `to` through its soil, never back
// up over `floor`: its points pushed onto `pts`, `to` the last of them —
// or, stuck short of it, where it stuck.
//
function growTo(rng, pts, to, floor, soil) {
  let p = pts[pts.length - 1]
  let a = Math.atan2(to.y - p.y, to.x - p.x)
  for (let n = 0; n < MOST_STEPS && Math.hypot(to.x - p.x, to.y - p.y) > NEAR; n++) {
    a += wrap(Math.atan2(to.y - p.y, to.x - p.x) - a) * TOWARD + (rng() - HALF) * WOBBLE
    const turn = steer(p.x, p.y, a, floor, soil)
    if (turn === null) return
    a = turn
    p = { x: p.x + Math.cos(a) * STEP, y: p.y + Math.sin(a) * STEP, s: p.s + STEP, w: 0 }
    pts.push(p)
  }
  pts.push({ x: to.x, y: to.y, s: p.s + Math.hypot(to.x - p.x, to.y - p.y), w: 0 })
}
//
// The way on from a point that keeps the next step in its soil and no
// higher than `floor`: the way it heads, else the nearest way turned
// either side of it; null where none is.
//
function steer(x, y, a, floor, soil) {
  for (let n = 0; n <= STEER_TRIES; n++) {
    for (let sign = -1; sign <= 1; sign += 2) {
      const t = a + sign * n * STEER
      const ny = y + Math.sin(t) * STEP
      if (ny >= floor && soil(x + Math.cos(t) * STEP, ny)) return t
      if (n === 0) break
    }
  }
  return null
}
function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}
//
// A line in one ink, each piece as wide as the line is there (times
// `share`, plus `pad`), `lift` of that width up off its middle — its kinks
// curves where `round` (Rootlet.tracePiece).
//
function strokeLine(ctx, pts, ink, share, pad, ox, oy, lift = 0, round = false) {
  ctx.strokeStyle = ink
  for (let i = 1; i < pts.length; i++) {
    ctx.lineWidth = pts[i].w * share + pad
    ctx.beginPath()
    Rootlet.tracePiece(ctx, pts, i, ox, oy + pts[i].w * lift, round)
    ctx.stroke()
  }
}
//
// An eye's root's ink: the stalk's at its top, turning to the root's over
// NECK px down from there.
//
function neckInk(ctx, top, root, stalk, ox, oy) {
  const turn = ctx.createLinearGradient(top.x - ox, top.y - oy, top.x - ox, top.y + NECK - oy)
  turn.addColorStop(0, stalk)
  turn.addColorStop(1, root)
  return turn
}
