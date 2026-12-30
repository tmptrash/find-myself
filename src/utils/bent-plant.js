import { CFG } from '../cfg.js'
//
// A plant giving way to whoever goes through it and springing back after
// them: what grows in front of the hero, in the rock, on the lake's bed and
// its shores (cave-front.js), the glowing mushrooms (cave-glow-shroom.js), the
// lakes' algae (lake.js, by its spring alone). Its root stays where it is and its far end goes
// aside: up off a top, down off a ceiling, out of a wall (`dir`).
//
// A body in its box leans it the way it goes, by up to `push` (px aside a px
// of its length) at the body's full pace, the lighter the body the less (its
// `force`; a fish only FISH_FORCE: it slips through the weeds), with a flick of
// `kick` (the same a second) at the first touch. A body staying in it holds it
// off itself, HELD as hard: it does not swing back through whoever stands
// there. Let go, it springs back (`stiff`, `damp`: a few ebbing wobbles in the
// AIR, one slow wide swing in the WATER), at rest again under REST. One going
// more past it than against it pushes it away from himself, ACROSS as hard.
// Several push it together: against each other they hold it still.
//
// A long stem swings slower than a short one, as many times till it is still:
// `stiff` is that of one `tall` px long, and goes down as the length goes up
// (LONG: within these times); a short light one also gives way more, a long
// heavy one less. No two plants sway alike: each its own share of
// every one of them (VARY).
//
export const SWAY_IN = { AIR: { push: 0.16, kick: 1, stiff: 120, damp: 5, tall: 30 }, WATER: { push: 0.42, kick: 0.9, stiff: 22, damp: 3.4, tall: 60 } }
export const FISH_FORCE = 0.35
const VARY = { push: [0.5, 1.3], kick: [0.3, 1.6], stiff: [0.55, 1.6], damp: [0.6, 1.7] }
const REST = 0.002
const ACROSS = 0.6
const HELD = 0.45
const LONG = [0.45, 2]
const DT_MOST = 1 / 30
//
// Its picture is drawn as a strip of BENDS pieces from its far end to its
// root and one more past it, which stays still; the bend grows along it as
// the power CURVE of the way, so a stem bends and does not slant.
//
const BENDS = 4
const CURVE = 1.5
const LINES = BENDS + 2
const INDICES = Array.from({ length: LINES - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat()

/**
 * How one plant sways: its own shares of the common sway.
 * @param {() => number} rng - Seeded random
 * @param {Object} sway - One of SWAY_IN
 * @param {number} tall - Its length, from its root to its far end (px)
 * @returns {{push: number, kick: number, stiff: number, damp: number}}
 */
export function varied(rng, sway, tall) {
  const own = Object.fromEntries(Object.entries(VARY).map(([key, [least, most]]) => [key, sway[key] * (least + rng() * (most - least))]))
  const quick = Math.sqrt(Math.max(LONG[0], Math.min(LONG[1], sway.tall / tall)))
  return { push: own.push * Math.sqrt(quick), kick: own.kick * quick, stiff: own.stiff * quick * quick, damp: own.damp * quick }
}

/**
 * A plant's spring, at rest.
 * @returns {{bend: number, speed: number, moving: boolean}}
 */
export function createSpring() {
  return { bend: 0, speed: 0, moving: false }
}

/**
 * How hard the bodies in a plant's box push it now.
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - The plant's world box
 * @param {Array<{x1: number, x2: number, y1: number, y2: number, vx: number, vy: number, full: number, force: number}>} bodies - Those about: world box, pace (px/s), the pace that pushes hardest (the hero's run when it has none), how hard it pushes then (1 when it has none)
 * @param {boolean} [upright=true] - It grows up or down (else out of a wall: it gives way up and down)
 * @returns {number} -1 … 1, over 0: to the right (down, out of a wall); all of them together
 */
export function pushOn(box, bodies, upright = true) {
  let push = 0
  for (let i = 0; i < bodies.length; i++) {
    const body = bodies[i]
    if (box.x1 >= body.x2 || box.x2 <= body.x1 || box.y1 >= body.y2 || box.y2 <= body.y1) continue
    push += upright
      ? shareOf(body.vx, body.vy, box.x1 + box.x2 - body.x1 - body.x2, body.x2 - body.x1, body)
      : shareOf(body.vy, body.vx, box.y1 + box.y2 - body.y1 - body.y2, body.y2 - body.y1, body)
  }
  return Math.max(-1, Math.min(1, push))
}

/**
 * How far aside a point of a bent plant is, a share of how far its far end is.
 * @param {number} u - Where along it: 0 its root … 1 its far end
 * @returns {number} 0 … 1
 */
export function shareAt(u) {
  return u ** CURVE
}

/**
 * Sets a plant swinging by a flick.
 * @param {Object} spring - From createSpring
 * @param {number} speed - How hard: px a px of its length a second, over 0 to the right
 */
export function kick(spring, speed) {
  spring.speed += speed
  spring.moving = true
}

/**
 * Runs a plant's spring on by a frame.
 * @param {Object} spring - From createSpring
 * @param {Object} sway - From varied
 * @param {number} push - From pushOn
 * @param {number} dt - Frame time (s)
 * @returns {boolean} Whether it moves still
 */
export function onUpdate(spring, sway, push, dt) {
  if (!push && !spring.moving) return false
  const step = Math.min(dt, DT_MOST)
  spring.moving || (spring.speed += push * sway.kick)
  spring.moving = true
  spring.speed += (sway.stiff * (push * sway.push - spring.bend) - sway.damp * spring.speed) * step
  spring.bend += spring.speed * step
  if (push || Math.abs(spring.bend) > REST || Math.abs(spring.speed) > REST) return true
  spring.bend = 0
  spring.speed = 0
  spring.moving = false
  return false
}

/**
 * The strip the bent pictures of one sprite are drawn by.
 * @param {Object} k - Kaplay instance
 * @param {string} sprite - The sprite they lie on
 * @returns {Object} Mesh
 */
export function createMesh(k, sprite) {
  return { k, sprite, frame: null, pts: Array.from({ length: LINES * 2 }, () => k.vec2(0, 0)), uv: Array.from({ length: LINES * 2 }, () => k.vec2(0, 0)) }
}

/**
 * Draws a picture bent.
 * @param {Object} mesh - From createMesh
 * @param {Object} pic - The picture
 * @param {number} pic.x - World X of its left
 * @param {number} pic.y - World Y of its top
 * @param {number} pic.w - Its width (px)
 * @param {number} pic.h - Its height (px)
 * @param {{x: number, y: number, w: number, h: number}} [pic.ink=pic] - The part of it that holds anything, where the rest is not on the sprite: it bends as the whole does
 * @param {{x: number, y: number, w: number, h: number}} pic.quad - Its place on the sprite (0 … 1), of its ink alone
 * @param {{x: number, y: number}} pic.root - World point it is held by
 * @param {{x: number, y: number}} pic.dir - The way it grows: one of the two is 0, the other -1 or 1
 * @param {number} bend - How far aside its far end is, px a px of its length
 * @returns {boolean} Whether it was drawn (the sprite is there)
 */
export function draw(mesh, pic, bend) {
  mesh.frame ??= mesh.k.getSprite(mesh.sprite)?.data?.frames?.[0] ?? null
  if (!mesh.frame) return false
  const upright = pic.dir.y !== 0
  const start = upright ? pic.y : pic.x
  const long = upright ? pic.h : pic.w
  const way = upright ? pic.dir.y : pic.dir.x
  const root = Math.max(start, Math.min(start + long, upright ? pic.root.y : pic.root.x))
  const far = way < 0 ? start : start + long
  const reach = Math.abs(far - root)
  const ink = pic.ink ?? pic
  const inkStart = upright ? ink.y : ink.x
  const inkEnd = inkStart + (upright ? ink.h : ink.w)
  for (let i = 0; i < LINES; i++) {
    const u = Math.max(0, 1 - i / BENDS)
    const at = i > BENDS ? (way < 0 ? start + long : start) : root + (far - root) * u
    const near = Math.max(inkStart, Math.min(inkEnd, at))
    setLine(mesh, i, ink, pic.quad, upright, near, bend * reach * (near === at ? shareAt(u) : chordAt((near - root) / (far - root))))
  }
  mesh.k.drawPolygon({ pts: mesh.pts, uv: mesh.uv, indices: INDICES, tex: mesh.frame.tex })
  return true
}
//
// How far aside the strip is between two of its lines, `u` of its length from the root: straight from the one to the other.
//
function chordAt(u) {
  const up = Math.max(0, u) * BENDS
  const from = Math.floor(up)
  const low = shareAt(from / BENDS)
  return low + (shareAt((from + 1) / BENDS) - low) * (up - from)
}
//
// One line across the picture (a row of an upright one, a column of one
// growing out of a wall) at `at` along it, `off` px aside.
//
function setLine(mesh, i, pic, quad, upright, at, off) {
  const { q } = mesh.frame
  const share = upright ? (at - pic.y) / pic.h : (at - pic.x) / pic.w
  const a = mesh.pts[i * 2]
  const b = mesh.pts[i * 2 + 1]
  const ua = mesh.uv[i * 2]
  const ub = mesh.uv[i * 2 + 1]
  a.x = upright ? pic.x + off : at
  a.y = upright ? at : pic.y + off
  b.x = upright ? pic.x + pic.w + off : at
  b.y = upright ? at : pic.y + pic.h + off
  ua.x = q.x + q.w * (quad.x + (upright ? 0 : quad.w * share))
  ua.y = q.y + q.h * (quad.y + (upright ? quad.h * share : 0))
  ub.x = q.x + q.w * (quad.x + quad.w * (upright ? 1 : share))
  ub.y = q.y + q.h * (quad.y + quad.h * (upright ? share : 1))
}
//
// How hard one body pushes the plant it is in: its pace against the plant
// (`against`) and past it (`past`, see ACROSS), how far the plant's middle is
// off its own (`off`, twice that) and its width (`size`). The slower it goes,
// the more it only holds the plant off itself (HELD), the less the nearer the
// plant's middle is to its own.
//
function shareOf(against, past, off, size, body) {
  const full = body.full ?? CFG.game.moveSpeed
  const side = Math.max(-1, Math.min(1, off / size))
  const pace = Math.abs(against) >= Math.abs(past) ? against : Math.abs(past) * (Math.sign(off) || 1) * ACROSS
  const share = Math.max(-1, Math.min(1, pace / full))
  return (share + side * HELD * (1 - Math.abs(share))) * (body.force ?? 1)
}
