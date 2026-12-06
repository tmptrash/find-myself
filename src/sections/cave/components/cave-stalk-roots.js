import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Rootlet from '../../../utils/rootlet.js'
import * as Burrow from '../utils/cave-burrow.js'
import * as Layout from '../utils/cave-layout.js'
import * as Surface from '../utils/cave-surface.js'
//
// The stalk-eyes' roots in the soil — one living thing, its roots like
// pipes run into one pipe: a line (NET) through the lake hall's slab (its
// `hall` line: from under the tongue's root, under the lake, along to the
// cave's left wall, down it and round into the corridor's floor), running
// on into the line under that floor (its `passage` line, on under the
// chamber), and that on into the trunk — round and down on out of the
// world's bottom as one thick root; none runs straight: every stretch of
// its knots longer than ROAM_STEP px roams off it on the way (points every
// ROAM_STEP px or so, each ROAM px at most aside), and no line turns a
// corner: every bend of those is rounded off into an arc (ROUND_R px either side of it at
// the most, never more than ROUND_SHARE of either side, ROUND_PTS points;
// a bend gentler than ROUND_STRAIGHT, as a cosine, is left), and one line
// runs on into the next where both go the same way. Each stalk-eye's own
// root comes out of its very foot (TOP_IN px up under it) and sweeps round
// in one arc into the trunk's line its floor feeds (ROOT_LINE): leaving
// the foot down, it comes into the line the way that runs, ARC_REACH of
// its depth on past the line's point under the foot (a cubic curve, its
// handles ARC_HANDLE..+ARC_HANDLE_RANGE of the way between its ends, each
// swung ARC_SWAY of that aside its own way — a lopsided, wilful sweep —,
// grown through a point every ARC_STEP px of it); there it runs on along
// the line JOIN_RUN px
// (as one pipe runs into another: no seam, no corner — the join rounded
// off: its JOIN_ROUND points either side of it eased JOIN_PASSES times
// toward their neighbours). No root ends anywhere. All of them put
// out small rootlets along them (ROOTLETS: see utils/rootlet.js — every
// `every` px a hair `long` px, off at `turn` rad, `w` of the root's width
// at its base; ranges are [from, to]; none on an eye's root's first NECK
// px), each cut short where it would leave the soil.
// An eye's root is the stalk itself going on down into the ground: as
// thick as the stalk's foot, its inks the stalk's turning to the root's
// own over NECK px, narrowing to the trunk's own width where it meets the
// trunk. Every line is grown through the soil from point to point
// (TOWARD of the way to the next a step, wandering WOBBLE rad, STEP px a
// step; done within NEAR px of it, MOST_STEPS steps at the most) — never
// out of it: every step keeps SOIL_PAD px of soil over and under it,
// turning (STEER rad a try, STEER_TRIES tries either way) where the soil's
// edge comes near; an eye's root never back up over its foot's depth.
// Earth-dark inks (CAVE_CFG.creature root…: a CONTOUR px contour, a lit
// middle LIGHT of its width), solid, drawn just over the soil, behind all
// that lives in the cave — and behind the burrows: across their hollows
// it shows only faintly (BORE_SHOW of it). All of it is baked as one (every line's and rootlet's contour
// first, then every body, then every lit middle), so where roots meet
// their bodies run into one another inside one unbroken outline. Baked
// once per live k (film grain as on every bake): the roots are thin lines
// through a picture as big as the cave that is all but empty, so of the
// painted picture only the CELL px cells that hold any ink are kept, side
// by side on one atlas (ATLAS_W px wide at the most; each with EDGE px of
// the picture round it, so no seam shows where two meet) — a few MB of
// texture where the whole picture took 17 — and the cells in view are
// drawn from it in one batch.
//
const NET = {
  hall: { pts: grown([[2440, 1050], [2300, 1200], [2000, 1240], [1500, 1250], [1000, 1250], [600, 1220], [300, 1200], [120, 1230], [30, 1450], [30, 1835], [260, 1835]]), w: [3.5, 5.5] },
  passage: { pts: grown([[260, 1835], [900, 1830], [1500, 1835], [2100, 1830], [2700, 1840], [3300, 1840], [3500, 1840]]), w: [3.5, 6.5] },
  trunk: { pts: grown([[3500, 1840], [3700, 1840], [3700, 2050]]), w: [8, 9], toBottom: true }
}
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
const NET_SEED = 7333
const STEP = 9
const WOBBLE = 0.42
const TOWARD = 0.22
const NEAR = 14
const MOST_STEPS = 600
const TOP_IN = 4
const NECK = 70
const JOIN_RUN = 40
const JOIN_ROUND = 3
const JOIN_PASSES = 3
const ROOT_LINE = { passage: 'passage', [Layout.START_PLATFORM]: 'hall' }
const SOIL_PAD = 10
const STEER = 0.15
const STEER_TRIES = 7
const CONTOUR = 2
const LIGHT = 0.3
const BORE_SHOW = 0.3
const ROOTLETS = { every: [18, 40], long: [9, 22], turn: [0.6, 1.1], bend: 1.5, w: 0.45, tip: 0.35, steps: 5 }
const ROOTLET_SEED = 7351
const CELL = 64
const EDGE = 1
const ATLAS_W = 2048
const RGBA = 4
const PAD = 6
const GRAIN_SEED = 7301
const SPRITE = 'cave0-stalk-roots'
//
// Impulses along the roots — the eye's alarm. One sets off by itself now
// and then (every PULSE.every s while the hero is within PULSE.near px of
// the foot) at the root system's very edge, out of the ground where its
// trunk runs out of the world, and runs up the trunk's lines (FEEDS: each
// into the one it runs on from, the trunk first) and the eye's own root
// to its foot — its whole way: its feed path — at PULSE.speed px/s, or
// faster on a long way, to come there within PULSE.most s; or one sets
// off where the hero lands over its own root (its line within PULSE.feel
// px of his feet) and runs on from there at PULSE.speed px/s; not again on
// that root for PULSE.rest s. It is as faint as its root where that runs
// behind a burrow. At the foot it goes on up into the stalk (onPulse). It
// is a glowing bead with a fading tail: PULSE.beads glows over PULSE.tail px
// behind it, the bead PULSE.r px round, its hot core PULSE.core of that
// (creature rootPulse, rootPulseCore). Both glows are baked once per
// live k (GLOW_PX across, grained; CLEAR: the hex alpha of their rim).
//
const PULSE = { speed: 320, most: 5, every: [16, 30], near: 1000, feel: 130, rest: 8, tail: 110, beads: 10, r: 15, core: 0.4 }
const FEEDS = { hall: 'passage', passage: 'trunk', trunk: null }
const GLOW_PX = 64
const GLOW_SPRITE = 'cave0-root-pulse'
const CORE_SPRITE = 'cave0-root-pulse-core'
const GLOW_SEED = 7417
const CLEAR = '00'
const HALF = 0.5
const C = CAVE_CFG.creature
const bakedFor = new WeakMap()
const glowFor = new WeakSet()

/**
 * Lays a stalk-eye's roots out under its foot (once) — the trunk bakes
 * and draws them with its own (createNet) — and draws the impulses along
 * them every frame.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - The stalk's foot X (world)
 * @param {number} cfg.y - The stalk's foot Y (the ground line)
 * @param {number} cfg.width - The stalk's width at its foot (world px)
 * @param {number} cfg.seed - Its own roots
 * @param {number} cfg.z - Draw layer (just over the soil)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether its stalk-eye is shown (the layers panel)
 * @param {() => ({x: number, y: number}|null)} cfg.getHeroPos - Hero centre, null when there is none
 * @param {() => void} [cfg.onPulse] - An impulse has come to the stalk's foot
 * @param {Object} cfg.net - The root system's trunk (createNet) its root runs to (and is baked with)
 * @param {string} cfg.on - The floor it stands on (the trunk's line its root runs to: ROOT_LINE)
 * @returns {Object} Roots inst
 */
export function create(cfg) {
  const { k } = cfg
  const rng = createSeededRandom(cfg.seed)
  const line = ROOT_LINE[cfg.on]
  const root = layRoot(rng, cfg.x, cfg.y, cfg.width, cfg.net.lines[line])
  const inst = {
    k,
    x: cfg.x,
    y: cfg.y,
    seed: cfg.seed,
    rng,
    getView: cfg.getView,
    getHeroPos: cfg.getHeroPos,
    isShown: cfg.isShown ?? null,
    onPulse: cfg.onPulse ?? null,
    roots: [[root.main]],
    path: feedPath(root, cfg.net.lines, line),
    pulses: [],
    restUntil: [0],
    time: 0,
    nextIn: 0,
    at: k.vec2(0, 0)
  }
  inst.nextIn = between(rng, PULSE.every)
  cfg.net.branches.push(inst.roots[0])
  cfg.net.rootlets.push(...sproutAll(rng, inst.roots[0], NECK))
  k.add([k.z(cfg.z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * Lays the stalk-eyes' root system's trunk out (once) and draws all of
 * the root system — the trunk and every eye's root (create, its
 * `branches`) — every frame from its bakes (see NET).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.z - Draw layer (just over the soil)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether the stalk-eyes are shown (the layers panel)
 * @returns {Object} The trunk: its lines (hall, passage) for the eyes' roots to join
 */
export function createNet(cfg) {
  const rng = createSeededRandom(NET_SEED)
  const lines = Object.fromEntries(Object.entries(NET).map(([name, spec]) => [name, layLine(rng, spec)]))
  const all = Object.values(lines)
  const net = { k: cfg.k, seed: NET_SEED, lines, all, branches: [], rootlets: sproutAll(createSeededRandom(ROOTLET_SEED), all, 0), getView: cfg.getView, isShown: cfg.isShown ?? null }
  cfg.k.add([cfg.k.z(cfg.z), { draw: () => drawCells(net, bakesOf(net)) }])
  return net
}

/**
 * Runs the impulses along the roots: sets one off now and then while the
 * hero is near, moves each on and hands those come to the foot to the
 * stalk (onPulse). Call once per frame.
 * @param {Object} inst - Roots inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  inst.time += dt
  if (inst.isShown && !inst.isShown()) {
    inst.pulses.length = 0
    return
  }
  const hero = inst.getHeroPos()
  const near = hero && Math.hypot(hero.x - inst.x, hero.y - inst.y) < PULSE.near
  inst.nextIn -= near ? dt : 0
  inst.nextIn <= 0 && sendPulse(inst)
  for (let i = inst.pulses.length - 1; i >= 0; i--) {
    const pulse = inst.pulses[i]
    pulse.s -= pulse.speed * dt
    if (pulse.s > 0) continue
    inst.pulses.splice(i, 1)
    inst.onPulse?.()
  }
}

/**
 * The hero has landed at a point: a root lying within PULSE.feel px of
 * his feet feels it, and an impulse runs from there to the stalk.
 * @param {Object} inst - Roots inst
 * @param {number} x - His feet (world)
 * @param {number} y
 */
export function feel(inst, x, y) {
  if (inst.isShown && !inst.isShown()) return
  for (let r = 0; r < inst.roots.length; r++) {
    if (inst.time < inst.restUntil[r]) continue
    const s = nearestOn(inst.roots[r][0], x, y)
    s >= 0 && startPulse(inst, r, s, PULSE.speed)
  }
}

/**
 * Draws the impulses running along its roots in view (the roots
 * themselves are the trunk's to draw: createNet).
 * @param {Object} inst - Roots inst
 */
export function onDraw(inst) {
  if (inst.isShown && !inst.isShown()) return
  inst.pulses.length && drawPulses(inst, inst.getView())
}
//
// The baked cells in view drawn (none while the stalk-eyes are hidden).
//
function drawCells(owner, cells) {
  if (owner.isShown && !owner.isShown()) return
  const view = owner.getView()
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]
    if (c.at.x > view.right || c.at.x + CELL < view.left || c.at.y > view.bottom || c.at.y + CELL < view.top) continue
    owner.k.drawSprite({ sprite: SPRITE, quad: c.quad, pos: c.at, width: CELL, height: CELL })
  }
}
//
// A new impulse of its own: at the root system's edge, its whole feed path
// to go (see PULSE).
//
function sendPulse(inst) {
  inst.nextIn = between(inst.rng, PULSE.every)
  const long = inst.path[inst.path.length - 1].s
  inst.time >= inst.restUntil[0] && startPulse(inst, 0, long, Math.max(PULSE.speed, long / PULSE.most))
}
function startPulse(inst, r, s, speed) {
  inst.restUntil[r] = inst.time + PULSE.rest
  inst.pulses.push({ r, s, speed })
}
//
// How far along a root's line (px from its foot) its point nearest (x, y)
// lies, when within PULSE.feel px of it; else -1.
//
function nearestOn(pts, x, y) {
  let best = PULSE.feel
  let s = -1
  for (let i = 0; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - x, pts[i].y - y)
    if (d >= best) continue
    best = d
    s = pts[i].s
  }
  return s
}
//
// The impulses in view: each a bead of glow at its place on its root and
// a tail of fainter, smaller ones behind it, a hot core in the bead.
//
function drawPulses(inst, view) {
  glowOf(inst.k)
  for (let i = 0; i < inst.pulses.length; i++) {
    const pulse = inst.pulses[i]
    for (let b = PULSE.beads - 1; b >= 0; b--) {
      const fade = 1 - b / PULSE.beads
      drawGlow(inst, GLOW_SPRITE, inst.path, pulse.s + PULSE.tail * b / PULSE.beads, PULSE.r * (HALF + HALF * fade), fade * fade, view)
    }
    drawGlow(inst, CORE_SPRITE, inst.path, pulse.s, PULSE.r * PULSE.core, 1, view)
  }
}
function drawGlow(inst, sprite, pts, s, r, opacity, view) {
  const at = pointAt(pts, s, inst.at)
  if (!at || at.x + r < view.left || at.x - r > view.right || at.y + r < view.top || at.y - r > view.bottom) return
  inst.k.drawSprite({ sprite, pos: at, width: r * 2, height: r * 2, anchor: 'center', opacity: opacity * (pts[indexAt(pts, s)].hid ? BORE_SHOW : 1) })
}
//
// The point `s` px along a line from its first point (written to `out`;
// null past its end).
//
function pointAt(pts, s, out) {
  if (s > pts[pts.length - 1].s) return null
  const i = indexAt(pts, s)
  const u = (s - pts[i].s) / ((pts[i + 1].s - pts[i].s) || 1)
  return out.set(pts[i].x + (pts[i + 1].x - pts[i].x) * u, pts[i].y + (pts[i + 1].y - pts[i].y) * u)
}
//
// The index of a line's point at or just before `s` px along it (its last
// but one at the most).
//
function indexAt(pts, s) {
  let lo = 0
  let hi = pts.length - 2
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) * HALF)
    pts[mid].s <= s ? (lo = mid) : (hi = mid - 1)
  }
  return lo
}
//
// The impulse's glows on this live k (baked once): soft discs of its glow
// and of its core, grained.
//
function glowOf(k) {
  if (glowFor.has(k)) return
  glowFor.add(k)
  bakeGlow(k, GLOW_SPRITE, C.rootPulse, GLOW_SEED)
  bakeGlow(k, CORE_SPRITE, C.rootPulseCore, GLOW_SEED + 1)
}
function bakeGlow(k, sprite, ink, seed) {
  const canvas = document.createElement('canvas')
  canvas.width = GLOW_PX
  canvas.height = GLOW_PX
  const ctx = canvas.getContext('2d')
  const r = GLOW_PX * HALF
  const fill = ctx.createRadialGradient(r, r, 0, r, r, r)
  fill.addColorStop(0, ink)
  fill.addColorStop(1, `${ink}${CLEAR}`)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, GLOW_PX, GLOW_PX)
  applyForestFilmGrainToCanvas(canvas, seed)
  k.loadSprite(sprite, canvas)
}
//
// An eye's root: its line out of the stalk's foot to the nearest point of
// the trunk's `line` (narrowing to the trunk's width there) and on along
// it JOIN_RUN px the way it runs — a list of points with the width there,
// how far along it they lie (`s`) and whether a burrow hides them (`hid`)
// — and the index of the trunk's point it runs on along it to (last).
//
function layRoot(rng, x, y, w, line) {
  const main = [{ x, y: y - TOP_IN, s: 0, w: 0 }, { x, y: y + SOIL_PAD, s: TOP_IN + SOIL_PAD, w: 0 }]
  const j = joinOf(line, x, y)
  arcTo(rng, main, line, j, y + SOIL_PAD)
  widen(main, w, line[j].w)
  const join = main.length - 1
  joinRun(main, line, j)
  roundJoin(main, join)
  return { main, last: j + main.length - 1 - join }
}
//
// Where an eye's root comes into its trunk's line: past the line's point
// under its foot, the way the line runs, ARC_REACH of the line's depth
// under the foot along it (no farther than its last point).
//
function joinOf(line, x, y) {
  const under = nearestOf(line, x)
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
function arcTo(rng, pts, line, j, floor) {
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
  for (let i = 1; i < n; i++) growTo(rng, pts, cubicAt(a, c1, c2, b, i / n), floor)
  growTo(rng, pts, b, floor)
}
function cubicAt(a, c1, c2, b, t) {
  const u = 1 - t
  return {
    x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
    y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y
  }
}
//
// An eye's feed path (see PULSE): its own root out of its foot, on along
// its trunk's line past where its root runs on along it, and on along the
// lines that line runs on into (FEEDS) to the trunk's end out of the
// world — its points as in a line, their `s` from the foot.
//
function feedPath(root, lines, name) {
  const path = root.main.slice()
  onAlong(path, lines[name], root.last + 1)
  for (let on = FEEDS[name]; on; on = FEEDS[on]) onAlong(path, lines[on], 1)
  return path
}
//
// A path run on along a line's points from its point `from`.
//
function onAlong(path, line, from) {
  for (let i = from; i < line.length; i++) {
    const last = path[path.length - 1]
    const p = line[i]
    path.push({ x: p.x, y: p.y, s: last.s + Math.hypot(p.x - last.x, p.y - last.y), w: p.w, hid: p.hid })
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
    last = { x: p.x, y: p.y, s: last.s + Math.hypot(p.x - last.x, p.y - last.y), w: p.w, hid: p.hid }
    pts.push(last)
  }
}
//
// One of the trunk's lines (NET): grown from point to point of it, its
// width from w[0] to w[1]; the trunk on down to the world's very bottom
// edge (`toBottom`: it runs on out of the world there).
//
function layLine(rng, spec) {
  const knots = rounded(roamed(rng, spec.pts))
  const [x, y] = knots[0]
  const pts = [{ x, y, s: 0, w: 0 }]
  for (let n = 1; n < knots.length; n++) growTo(rng, pts, { x: knots[n][0], y: knots[n][1] }, -Infinity)
  if (spec.toBottom) {
    const last = pts[pts.length - 1]
    pts.push({ x: last.x, y: Layout.WORLD_H, s: last.s + Layout.WORLD_H - last.y, w: 0 })
  }
  widen(pts, spec.w[0], spec.w[1])
  return pts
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
// A line grown on from its last point to `to` through the soil, never back
// up over `floor` (see NET): its points pushed onto `pts`, `to` the last
// of them — or, stuck short of it, where it stuck.
//
function growTo(rng, pts, to, floor) {
  let p = pts[pts.length - 1]
  let a = Math.atan2(to.y - p.y, to.x - p.x)
  for (let n = 0; n < MOST_STEPS && Math.hypot(to.x - p.x, to.y - p.y) > NEAR; n++) {
    a += wrap(Math.atan2(to.y - p.y, to.x - p.x) - a) * TOWARD + (rng() - HALF) * WOBBLE
    const turn = steer(p.x, p.y, a, floor)
    if (turn === null) return
    a = turn
    p = { x: p.x + Math.cos(a) * STEP, y: p.y + Math.sin(a) * STEP, s: p.s + STEP, w: 0 }
    pts.push(p)
  }
  pts.push({ x: to.x, y: to.y, s: p.s + Math.hypot(to.x - p.x, to.y - p.y), w: 0 })
}
//
// A line's width from `from` at its first point to `to` at its last, and
// whether a burrow hides each point (hid).
//
function widen(pts, from, to) {
  const long = pts[pts.length - 1].s || 1
  for (let i = 0; i < pts.length; i++) {
    pts[i].w = from + (to - from) * pts[i].s / long
    pts[i].hid = Burrow.isDug(pts[i].x, pts[i].y)
  }
}
//
// The way on from a point that keeps the next step in the soil (with
// SOIL_PAD px of it over and under) and no higher than `floor`: the way
// it heads, else the nearest way turned either side of it; null where
// none is.
//
function steer(x, y, a, floor) {
  for (let n = 0; n <= STEER_TRIES; n++) {
    for (let sign = -1; sign <= 1; sign += 2) {
      const t = a + sign * n * STEER
      const ny = y + Math.sin(t) * STEP
      if (ny >= floor && inSoil(x + Math.cos(t) * STEP, ny)) return t
      if (n === 0) break
    }
  }
  return null
}
function inSoil(x, y) {
  const inWorld = x > SOIL_PAD && x < Layout.WORLD_W - SOIL_PAD && y > SOIL_PAD && y < Layout.WORLD_H - SOIL_PAD * 2
  return inWorld && Surface.isSoil(x, y) && Surface.isSoil(x, y - SOIL_PAD) && Surface.isSoil(x, y + SOIL_PAD)
}
function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}
function between(rng, [from, to]) {
  return from + rng() * (to - from)
}
//
// The root system's bake on this live k (made once): the trunk's lines
// and every eye's root, painted as one (nothing of them past the world's
// bottom), its inked cells kept on one atlas — each cell's place in the
// world (`at`) and its part of the atlas (`quad`) come back.
//
function bakesOf(net) {
  const own = bakedFor.get(net.k)
  if (own) return own
  const cells = bakeRoot(net)
  bakedFor.set(net.k, cells)
  return cells
}
function bakeRoot(net) {
  const k = net.k
  const box = boxOf([...net.all, ...net.branches.flat(), ...net.rootlets])
  const w = Math.ceil(box.x2 - box.x1)
  const h = Math.ceil(Math.min(box.y2, Layout.WORLD_H) - box.y1)
  const whole = document.createElement('canvas')
  whole.width = w
  whole.height = h
  const ctx = whole.getContext('2d', { willReadFrequently: true })
  paintRoots(ctx, net, box.x1, box.y1)
  ctx.translate(-box.x1, -box.y1)
  Burrow.cutBores(ctx, { x1: box.x1, y1: box.y1, x2: box.x1 + w, y2: box.y1 + h }, BORE_SHOW)
  applyForestFilmGrainToCanvas(whole, GRAIN_SEED + net.seed)
  const inked = inkedCells(ctx.getImageData(0, 0, w, h))
  const slot = CELL + EDGE * 2
  const cols = Math.floor(ATLAS_W / slot)
  const atlas = document.createElement('canvas')
  atlas.width = Math.min(cols, inked.length) * slot || slot
  atlas.height = Math.ceil(inked.length / cols) * slot || slot
  const actx = atlas.getContext('2d')
  const cells = inked.map(([cx, cy], i) => {
    const ax = i % cols * slot
    const ay = Math.floor(i / cols) * slot
    actx.drawImage(whole, cx * CELL - EDGE, cy * CELL - EDGE, slot, slot, ax, ay, slot, slot)
    return { at: k.vec2(box.x1 + cx * CELL, box.y1 + cy * CELL), quad: k.quad((ax + EDGE) / atlas.width, (ay + EDGE) / atlas.height, CELL / atlas.width, CELL / atlas.height) }
  })
  k.loadSprite(SPRITE, atlas, { singular: true })
  whole.width = 0
  whole.height = 0
  return cells
}
//
// The cells of a picture ([column, row] each, CELL px a cell) that hold
// any ink.
//
function inkedCells(image) {
  const { width: w, height: h, data: px } = image
  const cols = Math.ceil(w / CELL)
  const has = new Uint8Array(cols * Math.ceil(h / CELL))
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / CELL) * cols
    for (let x = 0; x < w; x++) px[(y * w + x) * RGBA + RGBA - 1] && (has[row + Math.floor(x / CELL)] = 1)
  }
  const cells = []
  has.forEach((on, i) => on && cells.push([i % cols, Math.floor(i / cols)]))
  return cells
}
function boxOf(lines) {
  const box = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  for (const pts of lines) {
    for (const p of pts) {
      const r = p.w * HALF + CONTOUR + PAD
      box.x1 = Math.min(box.x1, Math.floor(p.x - r))
      box.y1 = Math.min(box.y1, Math.floor(p.y - r))
      box.x2 = Math.max(box.x2, Math.ceil(p.x + r))
      box.y2 = Math.max(box.y2, Math.ceil(p.y + r))
    }
  }
  return box
}
//
// The root system on a canvas whose top left is world (ox, oy): every
// line's and rootlet's dark contour, then every body, then every lit
// middle — an eye's root in the stalk's own inks at its top, turning to
// the root's over NECK px.
//
function paintRoots(ctx, net, ox, oy) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const inks = [[C.rootContour, C.contour, CONTOUR, 1], [C.root, C.stem, 0, 1], [C.rootLight, C.stemLight, 0, LIGHT]]
  for (const [root, stalk, pad, share] of inks) {
    Rootlet.stroke(ctx, net.rootlets, root, share, pad, ox, oy)
    net.all.forEach(pts => strokeLine(ctx, pts, root, share, pad, ox, oy))
    net.branches.forEach(lines => lines.forEach(pts => strokeLine(ctx, pts, neckInk(ctx, pts[0], root, stalk, ox, oy), share, pad, ox, oy)))
  }
}
//
// The rootlets along lines (past `from` px along each), each cut short
// where it would leave the soil (dropped with fewer than two points left).
//
function sproutAll(rng, lines, from) {
  const out = []
  for (const pts of lines) {
    for (const rootlet of Rootlet.sprout(rng, pts, at => pts[Math.min(pts.length - 1, Math.round(at))].w, { ...ROOTLETS, from })) {
      const left = rootlet.findIndex(p => !Surface.isSoil(p.x, p.y) || Burrow.isDug(p.x, p.y))
      const kept = left < 0 ? rootlet : rootlet.slice(0, left)
      kept.length > 1 && out.push(kept)
    }
  }
  return out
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
function strokeLine(ctx, pts, ink, share, pad, ox, oy) {
  ctx.strokeStyle = ink
  for (let i = 1; i < pts.length; i++) {
    ctx.lineWidth = pts[i].w * share + pad
    ctx.beginPath()
    ctx.moveTo(pts[i - 1].x - ox, pts[i - 1].y - oy)
    ctx.lineTo(pts[i].x - ox, pts[i].y - oy)
    ctx.stroke()
  }
}
//
// A net's points as drawn, their Y's moved down as the slabs over them
// grew (Layout.grownY).
//
function grown(pts) {
  return pts.map(([x, y]) => [x, Layout.grownY(y)])
}
