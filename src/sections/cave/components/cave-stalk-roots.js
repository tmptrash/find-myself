import * as Rootlet from '../../../utils/rootlet.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Burrow from '../utils/cave-burrow.js'
import * as Layout from '../utils/cave-layout.js'
import * as Surface from '../utils/cave-surface.js'
//
// A stalk-eye's root in the soil under it (as the forest's stalk-eyes run
// on down under the ground): one root, the stalk itself going on down
// into the ground — out of its very foot (TOP_IN px up under it), as thick
// as it is there, its inks the stalk's turning to the root's own over
// NECK px (and as solid as the stalk, fading to the root's faint trace,
// OPACITY, over that). Where the soil under it runs down to the world's
// bottom it goes on down (DEEP rad below level), out of the world there;
// on a slab with a hollow under it, down into it (DOWN px, leaning
// ROOT_LEAN) and then away sideways to the side whose soil runs on to the
// world's edge (the slab grown into the cave's wall), out of the world
// there — never out of the soil: every step keeps SOIL_PAD px of soil
// over and under it, turning (STEER rad a try, STEER_TRIES tries either
// way) where the slab's top or underside comes near. One that can go no
// farther short of the world's edge stops EDGE_KEEP px back from where
// it could not go on (its tip never at a slab's end). A root
// wanders (WOBBLE rad a step) about the way it heads (HEAD rad below
// level, eased in at TURN of the way a step), thins from the stalk's foot
// width to TIP_W, and puts out small rootlets all along it past
// DOWN px (ROOTLETS: see utils/rootlet.js — every `every` px a hair
// `long` px, off at `turn` rad, `w` of the root's width at its base;
// ranges are [from, to]). Earth-dark inks
// (CAVE_CFG.creature root…: a CONTOUR px contour, a lit middle LIGHT of
// its width), a faint trace in the soil, drawn just over it, behind
// all that lives in the cave — and behind the burrows: cut out of their
// hollows. Baked once per live k, each root on canvases
// no wider or taller than TILE px (film grain as on every bake), drawn as
// sprites.
//
const ROOT_LEAN = 0.5
const STEP = 9
const DOWN = 34
const HEAD = 0.14
const TURN = 0.08
const WOBBLE = 0.22
const LONG = Layout.WORLD_W
const DEEP = 1.25
const TOP_IN = 4
const NECK = 70
const EDGE_KEEP = 90
const EDGE_REACH = 2
const DEEP_PROBE = 4
const SIDES = 2
const TRIES = 4
const INNER = 520
const DEEP_IN = 30
const SOIL_PAD = 10
const STEER = 0.15
const STEER_TRIES = 7
const TIP_W = 1.4
const CONTOUR = 2
const LIGHT = 0.3
const ROOTLETS = { every: [20, 50], long: [8, 26], turn: [0.4, 1], bend: 1.1, w: 0.55, tip: 0.4, steps: 4 }
const OPACITY = 0.45
const BYTE = 255
const HEX = 16
const TILE = 2048
const PAD = 6
const GRAIN_SEED = 7301
const SPRITE = 'cave0-stalk-roots'
//
// Impulses along the roots — the eye's alarm: one runs along a root's main
// line to its foot at PULSE.speed px/s, set off by itself now and then
// (every PULSE.every s, PULSE.from px out along a root, while the hero is
// within PULSE.near px of the foot) or where the hero lands over a root
// (its line within PULSE.feel px of his feet; not again on that root for
// PULSE.rest s), unseen where its root runs behind a burrow. At the foot
// it goes on up into the stalk (onPulse). It is
// a glowing bead with a fading tail: PULSE.beads glows over PULSE.tail px
// behind it, the bead PULSE.r px round, its hot core PULSE.core of that
// (creature rootPulse, rootPulseCore). Both glows are baked once per
// live k (GLOW_PX across, grained; CLEAR: the hex alpha of their rim).
//
const PULSE = { speed: 320, every: [6, 13], from: [500, 1000], near: 1000, feel: 130, rest: 2, tail: 110, beads: 10, r: 15, core: 0.4 }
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
 * Lays a stalk-eye's roots out under its foot (once) and draws them every
 * frame from their bakes.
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
 * @returns {Object} Roots inst
 */
export function create(cfg) {
  const { k } = cfg
  const rng = createSeededRandom(cfg.seed)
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
    roots: [layRoot(rng, cfg.seed, cfg.x, cfg.y, cfg.width)],
    pulses: [],
    restUntil: [0],
    time: 0,
    nextIn: 0,
    at: k.vec2(0, 0)
  }
  inst.nextIn = between(rng, PULSE.every)
  k.add([k.z(cfg.z), { draw: () => onDraw(inst) }])
  return inst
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
    pulse.s -= PULSE.speed * dt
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
    s >= 0 && startPulse(inst, r, s)
  }
}

/**
 * Draws the roots in view (their bakes made on the first draw on a live k).
 * @param {Object} inst - Roots inst
 */
export function onDraw(inst) {
  if (inst.isShown && !inst.isShown()) return
  const tiles = bakesOf(inst)
  const view = inst.getView()
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i]
    if (t.x > view.right || t.x + t.w < view.left || t.y > view.bottom || t.y + t.h < view.top) continue
    inst.k.drawSprite({ sprite: t.sprite, pos: t.at })
  }
  inst.pulses.length && drawPulses(inst, view)
}
//
// A new impulse of its own: on a root picked at random, PULSE.from px out
// (or its end, nearer).
//
function sendPulse(inst) {
  inst.nextIn = between(inst.rng, PULSE.every)
  const r = Math.floor(inst.rng() * inst.roots.length)
  const main = inst.roots[r][0]
  inst.time >= inst.restUntil[r] && startPulse(inst, r, Math.min(main[main.length - 1].s, between(inst.rng, PULSE.from)))
}
function startPulse(inst, r, s) {
  inst.restUntil[r] = inst.time + PULSE.rest
  inst.pulses.push({ r, s })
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
    const main = inst.roots[pulse.r][0]
    for (let b = PULSE.beads - 1; b >= 0; b--) {
      const fade = 1 - b / PULSE.beads
      drawGlow(inst, GLOW_SPRITE, main, pulse.s + PULSE.tail * b / PULSE.beads, PULSE.r * (HALF + HALF * fade), fade * fade, view)
    }
    drawGlow(inst, CORE_SPRITE, main, pulse.s, PULSE.r * PULSE.core, 1, view)
  }
}
function drawGlow(inst, sprite, pts, s, r, opacity, view) {
  if (s > pts[pts.length - 1].s || pts[indexAt(pts, s)].hid) return
  const at = pointAt(pts, s, inst.at)
  if (!at || at.x + r < view.left || at.x - r > view.right || at.y + r < view.top || at.y - r > view.bottom) return
  inst.k.drawSprite({ sprite, pos: at, width: r * 2, height: r * 2, anchor: 'center', opacity })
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
// The index of a root's main line's point at or just before `s` px along
// it (its first piece, out of the stalk's foot, is its own length; the
// rest STEP px each).
//
function indexAt(pts, s) {
  return s < pts[1].s ? 0 : Math.min(pts.length - 2, 1 + Math.floor((s - pts[1].s) / STEP))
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
// The root: its main line out of the stalk's foot and its rootlets, each a
// list of points with the width there (the main line's points also how
// far along it they lie, `s`, and whether a burrow hides them, `hid`).
// Over deep soil it goes down (to a side by its seed); under a slab it is
// grown both ways, TRIES times each (each by a seed of its own), and the
// first that gets out to the world's edge is kept — else the longest,
// ending in the soil's depth: no longer than INNER px (a root's own tip,
// not cut at a slab's end), EDGE_KEEP px back from where it stopped, and
// back on till its tip has DEEP_IN px of soil all round it.
//
function layRoot(rng, seed, x, y, w) {
  const deep = Surface.isSoil(x, Layout.WORLD_H - SOIL_PAD * DEEP_PROBE)
  const sides = deep ? [seed % SIDES ? 1 : -1] : [1, -1]
  const tries = sides.flatMap(side => Array.from({ length: TRIES }, (_, n) => grow(createSeededRandom(seed + side + n * SIDES), x, y, side, deep)))
  const best = tries.find(tryOut => tryOut.out) ?? tries.reduce((a, b) => (b.pts.length > a.pts.length ? b : a))
  const main = best.pts
  best.out || trimBack(main, Math.min(INNER, main[main.length - 1].s - EDGE_KEEP))
  const long = main[main.length - 1].s
  for (let i = 0; i < main.length; i++) {
    main[i].w = w + (TIP_W - w) * (main[i].s / (long || 1))
    main[i].hid = Burrow.isDug(main[i].x, main[i].y)
  }
  return [main, ...Rootlet.sprout(rng, main, at => main[Math.min(main.length - 1, Math.round(at))].w, { ...ROOTLETS, from: DOWN })]
}
//
// The root's main line grown through the soil from the stalk's foot (from
// TOP_IN px up under it, straight down out of the foot first): eased
// toward heading off to `side` (HEAD below level; deep soil under it: DEEP
// below level) once DOWN px into it, wandering, kept in the soil and never
// back up over the foot's own depth — out to the world's edge (`out`) or
// till it can go no farther.
//
function grow(rng, x, y, side, deep) {
  const pts = [{ x, y: y - TOP_IN, a: Math.PI * HALF, s: 0, w: 0 }, { x, y: y + SOIL_PAD, a: Math.PI * HALF, s: TOP_IN + SOIL_PAD, w: 0 }]
  const tilt = deep ? DEEP : HEAD
  const head = side > 0 ? tilt : Math.PI - tilt
  const floor = y + SOIL_PAD
  let a = Math.PI * HALF - side * ROOT_LEAN
  let s = TOP_IN + SOIL_PAD
  let cx = x
  let cy = floor
  while (s < LONG && !atEdge(cx, cy)) {
    s > DOWN && (a += wrap(head - a) * TURN)
    a += (rng() - HALF) * WOBBLE
    const turn = steer(cx, cy, a, floor)
    if (turn === null) break
    a = turn
    cx += Math.cos(a) * STEP
    cy += Math.sin(a) * STEP
    s += STEP
    pts.push({ x: cx, y: cy, a, s, w: 0 })
  }
  return { pts, out: atEdge(cx, cy) }
}
//
// Whether a root's tip lies at the world's edge (it runs on out of it).
//
function atEdge(x, y) {
  const pad = SOIL_PAD * EDGE_REACH * EDGE_REACH
  return x < pad || x > Layout.WORLD_W - pad || y > Layout.WORLD_H - pad
}
function trimBack(pts, keep) {
  while (pts.length > 2 && pts[pts.length - 1].s > keep) pts.pop()
  while (pts.length > 2 && !deepIn(pts[pts.length - 1])) pts.pop()
}
function deepIn(p) {
  return inSoil(p.x - DEEP_IN, p.y) && inSoil(p.x + DEEP_IN, p.y) && inSoil(p.x, p.y - DEEP_IN) && inSoil(p.x, p.y + DEEP_IN)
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
// The roots' bakes on this live k (made once): each root cut into tiles
// no bigger than TILE px.
//
function bakesOf(inst) {
  const own = bakedFor.get(inst.k) ?? new Map()
  bakedFor.set(inst.k, own)
  if (own.has(inst.seed)) return own.get(inst.seed)
  const tiles = []
  inst.roots.forEach((lines, r) => bakeRoot(inst, lines, r, tiles))
  own.set(inst.seed, tiles)
  return tiles
}
function bakeRoot(inst, lines, r, tiles) {
  const box = boxOf(lines)
  for (let tx = box.x1; tx < box.x2; tx += TILE) {
    for (let ty = box.y1; ty < box.y2; ty += TILE) {
      const w = Math.ceil(Math.min(TILE, box.x2 - tx))
      const h = Math.ceil(Math.min(TILE, box.y2 - ty))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      paintRoot(ctx, lines, tx, ty)
      ctx.translate(-tx, -ty)
      Burrow.cutBores(ctx, { x1: tx, y1: ty, x2: tx + w, y2: ty + h })
      applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + inst.seed + r * TILE + tx + ty)
      const sprite = `${SPRITE}-${inst.seed}-${r}-${Math.round(tx)}-${Math.round(ty)}`
      inst.k.loadSprite(sprite, canvas)
      tiles.push({ sprite, x: tx, y: ty, w, h, at: inst.k.vec2(tx, ty) })
    }
  }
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
// A root's lines on a canvas whose top left is world (ox, oy): its dark
// contour, its body, its lit middle — the main line in the stalk's own
// inks at its top, turning to the root's over NECK px; then all of it
// faded to the root's faint trace (OPACITY) past NECK px from the foot,
// solid at the foot as the stalk it goes on from.
//
function paintRoot(ctx, lines, ox, oy) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const top = lines[0][0]
  const inks = [[C.rootContour, C.contour, CONTOUR, 1], [C.root, C.stem, 0, 1], [C.rootLight, C.stemLight, 0, LIGHT]]
  for (const [root, stalk, pad, share] of inks) {
    const turn = ctx.createLinearGradient(top.x - ox, top.y - oy, top.x - ox, top.y + NECK - oy)
    turn.addColorStop(0, stalk)
    turn.addColorStop(1, root)
    lines.forEach((pts, n) => strokeLine(ctx, pts, n ? root : turn, share, pad, ox, oy))
  }
  const fade = ctx.createRadialGradient(top.x - ox, top.y - oy, 0, top.x - ox, top.y - oy, NECK)
  fade.addColorStop(0, C.root)
  fade.addColorStop(1, `${C.root}${alphaHex(OPACITY)}`)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.globalCompositeOperation = 'source-over'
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
// An opacity (0 … 1) as a colour's two hex alpha digits.
//
function alphaHex(opacity) {
  return Math.round(opacity * BYTE).toString(HEX).padStart(2, '0')
}
