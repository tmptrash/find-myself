import { createSeededRandom } from '../../../utils/seeded-random.js'
import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Burrow from '../utils/cave-burrow.js'
import * as Layout from '../utils/cave-layout.js'
import * as Surface from '../utils/cave-surface.js'
//
// A stalk-eye's roots in the soil under it (as the forest's stalk-eyes run
// on down under the ground): ROOTS roots out of its foot, each first down
// into the slab (DOWN px, leaning off to its side) and then away sideways
// through it — never out of the soil (nor out of the world: below its
// bottom the soil runs on unseen): every step keeps SOIL_PAD px of soil
// over and under it, turning (STEER rad a try, STEER_TRIES tries either
// way) where the slab's top or underside comes near — and on and on, far
// past the edge of the screen (LONG px, or till the soil gives out). A root
// wanders (WOBBLE rad a step) about the way it heads (HEAD rad below
// level, eased in at TURN of the way a step), thins from ROOT_W of the
// stalk's foot to TIP_W, and puts out a rootlet now and then (every
// ROOTLET.every px: ROOTLET.long px, off at ROOTLET.turn rad, ROOTLET.w of
// the root's width there; ranges are [from, to]). Earth-dark inks
// (CAVE_CFG.creature root…: a CONTOUR px contour, a lit middle LIGHT of
// its width), a faint trace (OPACITY) in the soil, drawn just over it, behind
// all that lives in the cave — and behind the burrows: cut out of their
// hollows. Baked once per live k, each root on canvases
// no wider or taller than TILE px (film grain as on every bake), drawn as
// sprites.
//
const ROOTS = [{ side: -1, lean: 0.5 }, { side: 1, lean: 0.45 }, { side: 1, lean: 0.9 }]
const STEP = 9
const DOWN = 34
const HEAD = 0.14
const TURN = 0.08
const WOBBLE = 0.22
const LONG = [1300, 2000]
const SOIL_PAD = 10
const STEER = 0.15
const STEER_TRIES = 7
const ROOT_W = 0.75
const TIP_W = 1.4
const CONTOUR = 2
const LIGHT = 0.3
const ROOTLET = { every: [220, 380], long: [40, 100], turn: [0.4, 0.8], w: 0.45 }
const OPACITY = 0.45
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
    roots: ROOTS.map(spec => layRoot(rng, cfg.x, cfg.y, cfg.width * ROOT_W, spec)),
    pulses: [],
    restUntil: ROOTS.map(() => 0),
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
    inst.k.drawSprite({ sprite: t.sprite, pos: t.at, opacity: OPACITY })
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
  if (pts[Math.min(pts.length - 1, Math.max(0, Math.round(s / STEP)))].hid) return
  const at = pointAt(pts, s, inst.at)
  if (!at || at.x + r < view.left || at.x - r > view.right || at.y + r < view.top || at.y - r > view.bottom) return
  inst.k.drawSprite({ sprite, pos: at, width: r * 2, height: r * 2, anchor: 'center', opacity })
}
//
// The point `s` px along a line from its first point (written to `out`;
// null past its end).
//
function pointAt(pts, s, out) {
  const i = Math.max(0, Math.floor(s / STEP))
  if (i + 1 >= pts.length) return null
  const u = (s - pts[i].s) / ((pts[i + 1].s - pts[i].s) || 1)
  return out.set(pts[i].x + (pts[i + 1].x - pts[i].x) * u, pts[i].y + (pts[i + 1].y - pts[i].y) * u)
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
// One root: its main line out of the foot and its rootlets, each a list
// of points with the width there and whether a burrow hides it (`hid`).
//
function layRoot(rng, x, y, w, spec) {
  const main = grow(rng, x, y + SOIL_PAD, Math.PI * HALF - spec.side * spec.lean, spec.side, w, between(rng, LONG), true)
  const lines = [main]
  let next = between(rng, ROOTLET.every)
  for (let i = 1; i < main.length; i++) {
    if (main[i].s < next) continue
    next += between(rng, ROOTLET.every)
    const side = rng() < HALF ? -1 : 1
    const p = main[i]
    lines.push(grow(rng, p.x, p.y, p.a + side * between(rng, ROOTLET.turn), spec.side, p.w * ROOTLET.w, between(rng, ROOTLET.long), false))
  }
  return lines
}
//
// A line grown through the soil from a point: heading `angle`, eased
// toward heading off sideways (`side`, HEAD below level) once DOWN px into
// it (a main root; a rootlet keeps its own way), wandering, kept in the
// soil; `long` px at most. Its width falls from `w` to TIP_W.
//
function grow(rng, x, y, angle, side, w, long, main) {
  const pts = [{ x, y, a: angle, s: 0, w }]
  const head = side > 0 ? HEAD : Math.PI - HEAD
  let a = angle
  let s = 0
  while (s < long) {
    main && s > DOWN && (a += wrap(head - a) * TURN)
    a += (rng() - HALF) * WOBBLE
    const turn = steer(x, y, a)
    if (turn === null) break
    a = turn
    x += Math.cos(a) * STEP
    y += Math.sin(a) * STEP
    s += STEP
    pts.push({ x, y, a, s, w: 0 })
  }
  for (let i = 0; i < pts.length; i++) {
    pts[i].w = w + (TIP_W - w) * (pts[i].s / (s || 1))
    pts[i].hid = Burrow.isDug(pts[i].x, pts[i].y)
  }
  return pts
}
//
// The way on from a point that keeps the next step in the soil (with
// SOIL_PAD px of it over and under): the way it heads, else the nearest
// way turned either side of it; null where none is.
//
function steer(x, y, a) {
  for (let n = 0; n <= STEER_TRIES; n++) {
    for (let sign = -1; sign <= 1; sign += 2) {
      const t = a + sign * n * STEER
      if (inSoil(x + Math.cos(t) * STEP, y + Math.sin(t) * STEP)) return t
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
// contour, its body, its lit middle.
//
function paintRoot(ctx, lines, ox, oy) {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const inks = [[C.rootContour, CONTOUR, 1], [C.root, 0, 1], [C.rootLight, 0, LIGHT]]
  for (const [color, pad, share] of inks) {
    ctx.strokeStyle = color
    for (const pts of lines) {
      for (let i = 1; i < pts.length; i++) {
        ctx.lineWidth = pts[i].w * share + pad
        ctx.beginPath()
        ctx.moveTo(pts[i - 1].x - ox, pts[i - 1].y - oy)
        ctx.lineTo(pts[i].x - ox, pts[i].y - oy)
        ctx.stroke()
      }
    }
  }
}
