import { parseHex } from './helper.js'
import { createSeededRandom } from './seeded-random.js'
import * as Path from './root-path.js'
//
// The living shape of big roots in the soil (the cave's root system, the
// forest's trees), over the lines root-net.js grows: a line wanders off its way (meander) and swells
// and thins along its length (thicken); side roots of three orders come
// out of it (sprout) at uneven gaps, on either side, each leaving it the way
// it grows, at a sharp angle and by degrees, from a flared base (and the
// parent swelling round there), then bending away, winding on, drooping and
// tapering to a hair, with smaller ones out of it in turn; and faint ones
// (faint) run off into the soil and get lost in it. No root turns a corner,
// and none crosses another: it bends away from what lies ahead of it, or
// ends there. A lesser root is paler — nearer the soil's colour
// (`dim`, 0 … 1) and with less of a lit top (`lit`, 0 … 1) — so the main
// system stays the thing seen. Everything is painted as one (paint): every
// contour first, then every body, then every lit top, so no piece shows a
// seam where it leaves another. Every path is a list of points {x, y, s,
// w, dim, lit} from its base on (dim 0 and lit 1 where a point has none).
//
// The orders of side roots: how long (`long` [min, max] px), their width at
// the base of the parent's there (`w`, `most` px at the most), how far off
// the parent's way they leave it (`turn` [min, max] rad) and bend on away
// from it by their tip (`away` [min, max] rad), how pale and lit, what grows
// out of them (`kids` [order, fewest, most]), how far they swing either side
// of their way (`wind`: the slow and the quick swing, rad) and how much of
// the way toward straight down they have drooped by their tip (`droop`). 4
// and 5 are the faint ones.
//
const ORDERS = {
  1: { long: [90, 230], w: 0.82, most: 12, turn: [0.45, 1], away: [0, 0.6], dim: 0.05, lit: 0.8, kids: [[2, 2, 4], [3, 1, 3]], wind: [0.6, 0.55], droop: 0.12 },
  2: { long: [40, 105], w: 0.72, most: 7, turn: [0.5, 1.05], away: [0, 0.6], dim: 0.14, lit: 0.6, kids: [[3, 2, 4]], wind: [0.6, 0.65], droop: 0.15 },
  3: { long: [20, 46], w: 0.66, most: 3.4, turn: [0.5, 1.05], away: [0, 0.6], dim: 0.26, lit: 0.4, kids: [], wind: [0.6, 0.7], droop: 0.15 },
  4: { long: [130, 320], w: 0.45, most: 5, turn: [0.35, 0.85], away: [0, 0.8], dim: 0.5, lit: 0, kids: [[5, 1, 3]], wind: [0.55, 0.25], droop: 0.25 },
  5: { long: [30, 90], w: 0.6, most: 2.2, turn: [0.4, 0.85], away: [0, 0.8], dim: 0.62, lit: 0, kids: [], wind: [0.55, 0.3], droop: 0.35 }
}
const FAINT_ORDER = 4
//
// Side roots along a line (sprout): the gap from one to the next is GAP_MIN
// px plus a long-tailed random share (spec.gap on the average: now two side
// by side, now a long bare stretch), GAP_MOST px at the most.
//
const GAP_MIN = 16
const GAP_MOST = 420
//
// A side root grown STEP px a step: off the parent's way by degrees over
// its first FILLET px (FILLET_SHARE of its length at most), swinging by
// waves WINDS px long, never turning more than TURN_MOST rad a step. It
// looks LOOKS px ahead: where soil's edge or another root lies there it
// bends to the side that is open (trying DODGE rad a try, DODGE_TRIES of
// them either way) and keeps to that; at one it cannot get round it ends.
// The root it grows out of does not count for its first PART px, nor any
// other for its first BASE px. None is shorter than
// SHORTEST px. Its width falls to TIP px by the power TAPER_POWER of what is
// left of it, flared FLARE more at its very base (over FLARE_LONG px),
// knotty by KNOT_W (waves KNOT_CELL px); its paleness goes from its
// parent's to its own over DIM_RUN px, its lit top comes in from its
// parent's edge over LIT_RUN px. The parent swells by SWELL of its base's
// width round where it leaves (SWELL_LONG px, no farther than SWELL_REACH
// of those). None is wider than PARENT_MOST of its parent there.
//
const STEP = 6
const FILLET = 26
const FILLET_SHARE = 0.4
const WINDS = [66, 21]
const TURN_MOST = 0.24
const LOOKS = [18, 36]
const DODGE = 0.35
const DODGE_TRIES = 4
const PART = 80
const BASE = 14
const DOWN = Math.PI / 2
const SHORTEST = 18
const TIP = 1
const TAPER_POWER = 0.62
const FLARE = 0.5
const FLARE_LONG = 13
const KNOT_W = 0.2
const KNOT_CELL = 23
const DIM_RUN = 40
const LIT_RUN = 18
const SWELL = 0.34
const SWELL_LONG = 15
const SWELL_REACH = 2.5
const PARENT_MOST = 0.92
const KID_ALONG = [0.3, 0.95]
//
// A loop in a grown line (unloop): a point come back within LOOP.near px of
// one at least LOOP.apart points before it — all between them is cut out.
//
const LOOP = { near: 10, apart: 6 }
//
// A line wandering (meander): the jitter smoothed out of it (SMOOTH passes),
// then pushed aside along its normal (taken NORMAL points either way) by
// three waves of value noise (WAVES: their px; the amounts are the caller's,
// the last QUICK of the second), in some stretches more than in others (CALM
// of it at the least, by a wave CALM_WAVE px long), eased in over EASE px at
// either end (EASE_SHARE of its length at the most), so lines that run into
// one another still meet; what corners are left are worked out
// (Path.soften).
//
const SMOOTH = 50
const NORMAL = 5
const WAVES = [230, 88, 37]
const QUICK = 0.75
const CALM = 0.45
const CALM_WAVE = 310
const EASE = 110
const EASE_SHARE = 0.3
//
// A line's width swelling and thinning along it (thicken): waves
// THICK_CELLS px long, each THICK_SHARE as strong as the one before; never
// under THICK_LEAST of it.
//
const THICK_CELLS = [190, 71, 26]
const THICK_SHARE = 0.55
const THICK_LEAST = 0.5
//
// Faint roots are lost in patches (their `holes`: one every HOLE.every px or
// so, in HOLE.odds of those places, HOLE.r px round, HOLE.a of it gone).
//
const HOLE = { every: 46, odds: 0.45, r: [18, 40], a: [0.65, 1] }
//
// Painting: a root's contour is CONTOUR px wider than it (no more than
// CONTOUR_SHARE of its width), none round one thinner than CONTOUR_LEAST or
// paler than CONTOUR_DIM; its lit top LIGHT of its width, LIFT of it up off
// its middle, none on one narrower than LIGHT_LEAST, swelling and thinning
// by LIGHT_SWELL of itself (waves LIGHT_WAVES px); its underside in shade
// (UNDER.w of its width, UNDER.drop of it down off its middle, UNDER.alpha of
// the contour's ink, from UNDER.least px wide on). The bark is
// fibres twisted round it like a rope's strands (from FIBRE.least px wide on, one a FIBRE.every px of its
// width), each winding from one edge (FIBRE.edge of the width off the middle)
// to the other over some FIBRE.twist px, FIBRE.w px thick, in broken
// stretches — where two waves FIBRE.runs px long rise over FIBRE.over —,
// every other one dark (FIBRE.dark strong), the rest lit (FIBRE.lit).
// Paleness goes in SHADES steps.
//
const CONTOUR = 2
const CONTOUR_SHARE = 0.4
const CONTOUR_LEAST = 1.2
const CONTOUR_DIM = 0.45
const LIGHT = 0.3
const LIFT = 0.2
const LIGHT_LEAST = 2.3
const LIGHT_SWELL = 0.55
const LIGHT_WAVES = [23, 61]
const UNDER = { least: 3, w: 0.42, drop: -0.27, alpha: 0.42 }
const FIBRE = { least: 3.4, every: 1.15, edge: 0.44, twist: [70, 150], w: [0.7, 1.3], runs: [37, 15.3], over: -0.5, dark: 0.55, lit: 0.6 }
const BARK_SEED = 7601
const SHADES = 16
const SOLID = 'rgba(0, 0, 0, 1)'
const NONE = 'rgba(0, 0, 0, 0)'
const HALF = 0.5

/**
 * Sends a grown line wandering off its way: smoothed, then pushed aside by
 * slow and quick waves where its soil lets it, its ends left where they are.
 * Lays its points anew in the same array, in even steps.
 * @param {() => number} rng - Seeded random
 * @param {Array<{x: number, y: number, s: number, w: number}>} pts - The line
 * @param {(x: number, y: number) => boolean} soil - Whether a root may lie at a point
 * @param {number[]} sway - How far aside the slow and the quick wave push it (px)
 */
export function meander(rng, pts, soil, sway) {
  unloop(pts)
  const way = Path.even(pts)
  Path.smooth(way, soil, SMOOTH)
  Path.measure(way)
  const waves = WAVES.map(cell => noise(rng, cell))
  const calm = noise(rng, CALM_WAVE)
  const total = way[way.length - 1].s
  const eased = Math.min(EASE, total * EASE_SHARE)
  const moved = way.map((p, i) => {
    const a = way[Math.max(0, i - NORMAL)]
    const b = way[Math.min(way.length - 1, i + NORMAL)]
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = (a.y - b.y) / long
    const ny = (b.x - a.x) / long
    const ease = Math.min(1, p.s / eased, (total - p.s) / eased) * (CALM + (1 - CALM) * Math.abs(noiseAt(calm, p.s)) * 2)
    let off = (noiseAt(waves[0], p.s) * sway[0] + (noiseAt(waves[1], p.s) + noiseAt(waves[2], p.s) * QUICK) * sway[1]) * ease
    while (Math.abs(off) >= 1 && !soil(p.x + nx * off, p.y + ny * off)) off *= HALF
    return Math.abs(off) >= 1 ? { ...p, x: p.x + nx * off, y: p.y + ny * off } : p
  })
  Path.soften(moved, soil)
  pts.splice(0, pts.length, ...moved)
}

/**
 * Swells and thins a line along its length (its widths already laid), past
 * `from` px along it.
 * @param {() => number} rng - Seeded random
 * @param {Array<{s: number, w: number}>} pts - The line
 * @param {number} amount - Share of its width it swells or thins by
 * @param {number} [from=0] - Px along it before it starts to
 */
export function thicken(rng, pts, amount, from = 0) {
  const waves = THICK_CELLS.map(cell => noise(rng, cell))
  pts.forEach(p => {
    const share = Math.min(1, Math.max(0, p.s - from) / EASE)
    p.w *= Math.max(THICK_LEAST, 1 + waves.reduceRight((sum, wave) => sum * THICK_SHARE + noiseAt(wave, p.s), 0) * amount * share)
  })
}

/**
 * Lays side roots out of a line (see the module's note) and swells it where
 * they leave it.
 * @param {() => number} rng - Seeded random
 * @param {Array<{x: number, y: number, s: number, w: number}>} pts - The line
 * @param {(x: number, y: number) => boolean} soil - Whether a root may lie at a point
 * @param {Object} spec
 * @param {number} spec.from - Px along the line before the first one
 * @param {number} spec.gap - The random share of the gap between them (px, on the average)
 * @param {number[]} spec.odds - Shares of them that are of order 1 and 2 (the rest 3)
 * @param {number} [spec.reach=1] - Times their lengths
 * @param {number} [spec.droop=0] - How much more of the way down they droop (hanging in the air)
 * @param {Map<number, Array<Object>>} taken - The places roots lie at (Path.crowd): kept clear of, and the new ones put among them
 * @returns {Array<Array<Object>>} The side roots and theirs, each with its `order`
 */
export function sprout(rng, pts, soil, spec, taken) {
  const out = []
  const total = pts[pts.length - 1].s
  let s = spec.from + rng() * spec.gap
  let i = 0
  while (s < total) {
    while (i < pts.length - 2 && pts[i + 1].s < s) i++
    const roll = rng()
    const order = roll < spec.odds[0] ? 1 : roll < spec.odds[0] + spec.odds[1] ? 2 : 3
    grow(rng, out, pts, i, order, soil, { reach: spec.reach ?? 1, droop: spec.droop ?? 0 }, taken)
    s += Math.min(GAP_MOST, GAP_MIN - Math.log(1 - rng()) * spec.gap)
  }
  return out
}

/**
 * Lays faint roots running off lines into the soil, to be lost in it (see
 * the module's note): `count` of them off places picked all along the lines.
 * @param {() => number} rng - Seeded random
 * @param {Array<Array<Object>>} lines - The lines
 * @param {(x: number, y: number) => boolean} soil - Whether a root may lie at a point
 * @param {number} count - How many
 * @param {Map<number, Array<Object>>} taken - The places roots lie at (Path.crowd)
 * @returns {Array<Array<Object>>} The faint roots and theirs, each with its `holes`
 */
export function faint(rng, lines, soil, count, taken) {
  const out = []
  const total = lines.reduce((sum, pts) => sum + pts[pts.length - 1].s, 0)
  for (let n = 0; n < count; n++) {
    let s = (n + rng()) / count * total
    let l = 0
    while (l < lines.length - 1 && s > lines[l][lines[l].length - 1].s) s -= lines[l++][lines[l - 1].length - 1].s
    let i = 0
    while (i < lines[l].length - 2 && lines[l][i + 1].s < s) i++
    grow(rng, out, lines[l], i, FAINT_ORDER, soil, { reach: 1, droop: 0 }, taken)
  }
  out.forEach(pts => (pts.holes = holesOf(rng, pts)))
  return out
}

/**
 * Paints roots on a canvas whose top left is world (ox, oy), as one (see
 * the module's note): the faint ones first, lost in their patches, then
 * every contour, every body and every lit top. An eye's root (`necks`) goes
 * from its stalk's inks at its top to the root's over `inks.neck` px.
 * @param {CanvasRenderingContext2D} ctx - Context to paint on
 * @param {Object} parts
 * @param {Array<Array<Object>>} [parts.faint] - Faint roots (faint)
 * @param {Array<Array<Object>>} parts.limbs - Side roots and rootlets
 * @param {Array<Array<Object>>} parts.lines - The lines
 * @param {Array<Array<Object>>} parts.necks - The stalk-eyes' own roots
 * @param {{contour: string, root: string, rootLight: string, rootContour: string, stem: string, stemLight: string, soil: string, neck: number}} inks
 * @param {number} ox - Canvas origin X (world)
 * @param {number} oy - Canvas origin Y (world)
 */
export function paint(ctx, parts, inks, ox, oy) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const at = { ctx, ox, oy, inks }
  const soil = rgbOf(ctx, inks.soil)
  const rim = shades(ctx, inks.rootContour, soil)
  const body = shades(ctx, inks.root, soil)
  const light = shades(ctx, inks.rootLight, soil)
  parts.faint && paintFaint(at, parts.faint, body)
  const limbs = [...parts.limbs].sort((a, b) => (b.order ?? 0) - (a.order ?? 0))
  const all = [...limbs, ...parts.lines]
  const { necks } = parts
  all.forEach(pts => strokePath(at, pts, rim, contourWidth, 0))
  necks.forEach(pts => strokePath(at, pts, neckInk(at, pts[0], inks.rootContour, inks.contour), contourWidth, 0))
  all.forEach(pts => strokePath(at, pts, body, bodyWidth, 0))
  necks.forEach(pts => strokePath(at, pts, neckInk(at, pts[0], inks.root, inks.stem), bodyWidth, 0))
  ctx.globalAlpha = UNDER.alpha
  all.forEach(pts => strokePath(at, pts, rim, underWidth, UNDER.drop))
  necks.forEach(pts => strokePath(at, pts, neckInk(at, pts[0], inks.rootContour, inks.contour), underWidth, UNDER.drop))
  ctx.globalAlpha = 1
  all.forEach(pts => strokePath(at, pts, light, lightWidth, LIFT))
  necks.forEach(pts => strokePath(at, pts, neckInk(at, pts[0], inks.rootLight, inks.stemLight), lightWidth, LIFT))
  all.forEach(pts => paintBark(at, pts, inks.rootContour, inks.rootLight))
  necks.forEach(pts => paintBark(at, pts, neckInk(at, pts[0], inks.rootContour, inks.contour), neckInk(at, pts[0], inks.rootLight, inks.stemLight)))
  necks.forEach(pts => trimTop(at, pts))
}

/**
 * Paints roots' bodies alone, solid — to be cut out of another picture.
 * @param {CanvasRenderingContext2D} ctx - Context to paint on
 * @param {Array<Array<Object>>} paths - Lines and eyes' own roots
 * @param {number} ox - Canvas origin X (world)
 * @param {number} oy - Canvas origin Y (world)
 */
export function paintSolid(ctx, paths, ox, oy) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  paths.forEach(pts => strokePath({ ctx, ox, oy }, pts, SOLID, bodyWidth, 0))
}
//
// The faint roots' bodies, then patches of them taken out again.
//
function paintFaint(at, paths, inks) {
  paths.forEach(pts => strokePath(at, pts, inks, bodyWidth, 0))
  const ctx = at.ctx
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  for (const pts of paths) {
    for (const hole of pts.holes) {
      const x = hole.x - at.ox
      const y = hole.y - at.oy
      const fill = ctx.createRadialGradient(x, y, 0, x, y, hole.r)
      fill.addColorStop(0, `rgba(0, 0, 0, ${hole.a})`)
      fill.addColorStop(1, NONE)
      ctx.fillStyle = fill
      ctx.fillRect(x - hole.r, y - hole.r, hole.r * 2, hole.r * 2)
    }
  }
  ctx.restore()
}
//
// One side root of an order off point i of a parent, and its own out of it,
// pushed onto `out`; the parent swells round there.
//
function grow(rng, out, parent, i, order, soil, how, taken) {
  const spec = { ...ORDERS[order], droop: ORDERS[order].droop + how.droop }
  const from = parent[i]
  const pts = walk(rng, parent, i, between(rng, spec.long) * how.reach, spec, soil, taken)
  if (pts[pts.length - 1].s < SHORTEST) return
  const base = Math.min(spec.most, from.w * spec.w) * (1 - rng() * KNOT_W * 2)
  taper(rng, pts, base, from, spec)
  pts.order = order
  out.push(pts)
  Path.take(taken, pts)
  order < FAINT_ORDER && swell(parent, from.s, base)
  for (const [kid, fewest, most] of spec.kids) {
    const count = Math.round(fewest + rng() * (most - fewest))
    for (let n = 0; n < count; n++) grow(rng, out, pts, Math.round(between(rng, KID_ALONG) * (pts.length - 1)), kid, soil, how, taken)
  }
}
//
// The way a side root goes from its parent's point i (see FILLET): its
// heading follows the way it is meant to go — off the parent's, bending on
// away, swinging, drooping — no faster than a root bends, `aside` of it
// where it had to bend round something.
//
function walk(rng, parent, i, long, spec, soil, taken) {
  const run = Path.wayAt(parent, i)
  const way = Math.atan2(run.y, run.x)
  const side = rng() < HALF ? -1 : 1
  const turn = between(rng, spec.turn)
  const away = between(rng, spec.away)
  const waves = WINDS.map(cell => noise(rng, cell))
  const fillet = Math.min(FILLET, long * FILLET_SHARE)
  const open = (x, y, s) => soil(x, y) && (s < BASE || Path.isFree(taken, x, y, s < PART ? parent : null))
  const pts = [{ x: parent[i].x, y: parent[i].y, s: 0 }]
  let heading = way
  let aside = 0
  for (let s = STEP; s <= long; s += STEP) {
    const last = pts[pts.length - 1]
    const u = Math.min(1, s / fillet)
    const swing = (noiseAt(waves[0], s) * spec.wind[0] + noiseAt(waves[1], s) * spec.wind[1]) * u
    const meant = way + side * (turn * u * u * (3 - 2 * u) + away * s / long) + swing + aside
    const off = wrap(meant + wrap(DOWN - meant) * spec.droop * s / long - heading)
    const dodge = dodgeOf(last, heading, s, open)
    heading += dodge ? dodge * TURN_MOST : Math.max(-TURN_MOST, Math.min(TURN_MOST, off))
    aside += dodge * TURN_MOST
    const next = { x: last.x + Math.cos(heading) * STEP, y: last.y + Math.sin(heading) * STEP, s }
    if (!open(next.x, next.y, s)) break
    pts.push(next)
  }
  return pts
}
//
// The side a side root bends to round what lies ahead of it (-1, 1; 0: the
// way is open, or shut all round).
//
function dodgeOf(p, heading, s, open) {
  const clear = a => LOOKS.every(d => open(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, s + d))
  if (clear(heading)) return 0
  for (let n = 1; n <= DODGE_TRIES; n++) {
    if (clear(heading + n * DODGE)) return 1
    if (clear(heading - n * DODGE)) return -1
  }
  return 0
}
//
// A side root's widths, paleness and lit top along it, off `from` on its
// parent.
//
function taper(rng, pts, base, from, spec) {
  const knots = noise(rng, KNOT_CELL)
  const total = pts[pts.length - 1].s
  const edge = from.w * HALF
  const pale = from.dim ?? 0
  pts.forEach(p => {
    const left = Math.max(0, 1 - p.s / total)
    const flare = 1 + FLARE * Math.exp(-p.s / FLARE_LONG)
    const w = TIP + Math.max(0, base - TIP) * Math.pow(left, TAPER_POWER) * flare * (1 + noiseAt(knots, p.s) * KNOT_W)
    p.w = Math.min(w, from.w * PARENT_MOST)
    p.dim = Math.max(pale, pale + (spec.dim - pale) * Math.min(1, p.s / DIM_RUN))
    p.lit = spec.lit * Math.min(1, Math.max(0, p.s - edge) / LIT_RUN)
  })
}
function swell(pts, s, base) {
  for (const p of pts) {
    const d = (p.s - s) / SWELL_LONG
    Math.abs(d) < SWELL_REACH && (p.w += base * SWELL * Math.exp(-d * d))
  }
}
function holesOf(rng, pts) {
  const holes = []
  let next = rng() * HOLE.every
  for (const p of pts) {
    if (p.s < next) continue
    next = p.s + HOLE.every * (HALF + rng())
    rng() < HOLE.odds && holes.push({ x: p.x, y: p.y, r: between(rng, HOLE.r), a: between(rng, HOLE.a) })
  }
  return holes
}
//
// A path's pieces in one ink (its shades by paleness, or one paint), each as
// wide as `widthOf` makes it there (none where that is null), `lift` of the
// root's width up off its line, its kinks curved.
//
function strokePath(at, pts, ink, widthOf, lift) {
  const { ctx, ox, oy } = at
  const shaded = Array.isArray(ink)
  !shaded && (ctx.strokeStyle = ink)
  for (let i = 1; i < pts.length; i++) {
    const w = (pts[i - 1].w + pts[i].w) * HALF
    const width = widthOf(w, pts[i])
    if (width === null) continue
    shaded && (ctx.strokeStyle = ink[Math.round((pts[i].dim ?? 0) * SHADES)])
    ctx.lineWidth = width
    ctx.beginPath()
    tracePiece(ctx, pts, i, ox, oy + w * lift)
    ctx.stroke()
  }
}
//
// Piece i of a path (point i - 1 to i) curved round the points: from the
// middle of its piece round point i to the middle of the next.
//
function tracePiece(ctx, pts, i, ox, oy) {
  const a = pts[i - 1]
  const b = pts[i]
  i === 1 ? ctx.moveTo(a.x - ox, a.y - oy) : ctx.moveTo((a.x + b.x) * HALF - ox, (a.y + b.y) * HALF - oy)
  if (i === pts.length - 1) {
    ctx.lineTo(b.x - ox, b.y - oy)
    return
  }
  const c = pts[i + 1]
  ctx.quadraticCurveTo(b.x - ox, b.y - oy, (b.x + c.x) * HALF - ox, (b.y + c.y) * HALF - oy)
}
function contourWidth(w, p) {
  return w < CONTOUR_LEAST || (p.dim ?? 0) > CONTOUR_DIM ? null : w + Math.min(CONTOUR, w * CONTOUR_SHARE)
}
function bodyWidth(w) {
  return w
}
function underWidth(w) {
  return w < UNDER.least ? null : w * UNDER.w
}
function lightWidth(w, p) {
  const s = p.s ?? 0
  const width = w * LIGHT * (p.lit ?? 1) * (1 + LIGHT_SWELL * Math.sin(s / LIGHT_WAVES[0]) * Math.sin(s / LIGHT_WAVES[1]))
  return w < LIGHT_LEAST || width < HALF ? null : width
}
//
// The bark of one root (see FIBRE), dark fibres first, the paler the root
// the fainter.
//
function paintBark(at, pts, dark, lit) {
  const { ctx } = at
  const widest = pts.reduce((w, p) => Math.max(w, p.w), 0)
  if (widest < FIBRE.least) return
  const rng = createSeededRandom(BARK_SEED + Math.round(pts[0].x + pts[0].y))
  const count = Math.max(2, Math.round(widest / FIBRE.every))
  const strong = 1 - (pts[pts.length >> 1].dim ?? 0)
  for (let n = 0; n < count; n++) {
    const isLit = n % 2 === 1
    ctx.strokeStyle = isLit ? lit : dark
    ctx.globalAlpha = (isLit ? FIBRE.lit : FIBRE.dark) * strong
    ctx.lineWidth = between(rng, FIBRE.w)
    traceFibre(at, pts, rng() * Math.PI * 2, between(rng, FIBRE.twist), rng() * FIBRE.runs[0])
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}
//
// One fibre's way along a root: starting `turn` rad round it, half round it
// again every `twist` px, broken up by waves shifted `shift` px.
//
function traceFibre({ ctx, ox, oy }, pts, turn, twist, shift) {
  ctx.beginPath()
  let drawing = false
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]
    const s = (p.s ?? i * STEP) + shift
    if (p.w < FIBRE.least || Math.sin(s / FIBRE.runs[0] + turn) + Math.sin(s / FIBRE.runs[1]) < FIBRE.over) {
      drawing = false
      continue
    }
    const a = pts[i - 1]
    const b = pts[i + 1]
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const off = p.w * FIBRE.edge * Math.sin(turn + s / twist * Math.PI)
    const x = p.x + (a.y - b.y) / long * off - ox
    const y = p.y + (b.x - a.x) / long * off - oy
    drawing ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
    drawing = true
  }
}
//
// An eye's root's ink: the stalk's at its top, turning to the root's over
// inks.neck px down from there.
//
function neckInk(at, top, root, stalk) {
  const turn = at.ctx.createLinearGradient(top.x - at.ox, top.y - at.oy, top.x - at.ox, top.y + at.inks.neck - at.oy)
  turn.addColorStop(0, stalk)
  turn.addColorStop(1, root)
  return turn
}
//
// An eye's root ends flat at its top point, nothing of its round end left
// over it: the stalk stands on it from that very line on up.
//
function trimTop(at, pts) {
  const half = pts[1].w * HALF + CONTOUR
  at.ctx.clearRect(pts[0].x - at.ox - half, pts[0].y - at.oy - half, half * 2, half)
}
//
// An ink's shades by paleness: itself, then SHADES steps on to the soil.
//
function shades(ctx, ink, soil) {
  const from = rgbOf(ctx, ink)
  return Array.from({ length: SHADES + 1 }, (_, i) => mixed(from, soil, i / SHADES))
}
//
// An ink's parts, as the canvas reads any CSS colour back (opaque: hex).
//
function rgbOf(ctx, ink) {
  ctx.fillStyle = ink
  return parseHex(ctx.fillStyle)
}
function mixed(from, to, share) {
  return `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * share)).join(', ')})`
}
//
// Cuts a grown line's loops out of it (see LOOP): where its growth circled a
// knot it could not reach.
//
function unloop(pts) {
  for (let i = 0; i < pts.length; i++) {
    let j = pts.length - 1
    while (j > i + LOOP.apart && Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y) > LOOP.near) j--
    j > i + LOOP.apart && pts.splice(i + 1, j - i - 1)
  }
}
//
// Value noise along a length: a random value every `cell` px (-1 … 1), eased
// from one to the next; its values drawn as they are asked for.
//
function noise(rng, cell) {
  return { rng, cell, values: [] }
}
function noiseAt(wave, s) {
  const i = Math.floor(s / wave.cell)
  while (wave.values.length <= i + 1) wave.values.push(wave.rng() * 2 - 1)
  const u = s / wave.cell - i
  return wave.values[i] + (wave.values[i + 1] - wave.values[i]) * u * u * (3 - 2 * u)
}
function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}
function between(rng, [from, to]) {
  return from + rng() * (to - from)
}
