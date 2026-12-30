import { CFG } from '../cfg.js'
import * as DiscMesh from './disc-mesh.js'
import { getRGB } from './helper.js'
//
// Small mushrooms that are eyes on stalks: those on the ready screen's title (ready-title.js) and on its big watching eye
// (eye-hud.js). Each is a picture of its own, its stalk upright in it, cut out of the painting it grows on. They now and
// then writhe like two snakes, never with a jerk — bends run up each stalk from its foot to its cap (SNAKE:
// slow waves, each its lean, its pace and how many of it the stalk holds,
// out of step with each other; the second eye's `behind` the first one's),
// the cap riding on the end of it, round as it is. Each bout of it lasts
// a while (`bout`), swelling from nothing and dying away again (`ease` s
// each), then the stalk stands as painted for a longer while (`rest`);
// each eye in its own time, the other one often joining in (`together`). On each cap is a small
// pupil (PUPIL: a share of the white's radius, a glint on it), gliding to where it is to look.
//
const SNAKE = {
  waves: [{ leanDeg: 24, hz: 0.31, along: 0.6 }, { leanDeg: 13, hz: 0.47, along: 1.05 }],
  behind: 0.9,
  bout: { least: 2.6, range: 2.2 },
  rest: { least: 3.5, range: 5 },
  ease: 0.9,
  together: 0.5
}
const PUPIL = { r: 0.34, reach: 0.44, ease: 4, glint: 0.32, glintOff: 0.35 }
//
// A stalk is drawn as a strip bent along its line: SNAKE_ROWS rows of it
// from its foot to its cap, the cap in one piece over the last of them.
//
const SNAKE_ROWS = 14
const HALF = 0.5
const TAU = Math.PI * 2
const DEG = Math.PI / 180

/**
 * Creates the eyes of one painting (all px as drawn).
 * @param {Object} k - Kaplay instance
 * @param {Array<Object>} stalks - Each: `sprite`; `x`, `y`, its foot in the painting; `x1`, `x2`, its picture's sides off the foot; `neck`, how long it is up to its cap; `tall`, up to its picture's top; `ballX`, `ballY`, its white's middle off the foot (across, up); `ballR`, that white's radius; `mate`, the other one's index; `tilt`, how far it leans as painted (rad; none: upright)
 * @returns {Object} Eyes inst (`eyes`: each `toX`, `toY` is where its pupil is to be, in shares of its reach)
 */
export function create(k, stalks) {
  const { titlePupil, titleGlint } = CFG.visual.colors.ready
  return { k, eyes: stalks.map((stalk, i) => layEye(k, stalk, i)), pupil: getRGB(k, titlePupil), glint: getRGB(k, titleGlint), discs: DiscMesh.create(k), at: k.vec2(0, 0) }
}

/**
 * Moves the stalks and the pupils on by a frame.
 * @param {Object} inst - Eyes inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate({ eyes }, dt) {
  const t = 1 - Math.exp(-PUPIL.ease * dt)
  for (let i = 0; i < eyes.length; i++) {
    const eye = eyes[i]
    writhe(eyes, eye, dt)
    eye.lookX += (eye.toX - eye.lookX) * t
    eye.lookY += (eye.toY - eye.lookY) * t
  }
}

/**
 * Has all of them look at a point, from where they were drawn last.
 * @param {Object} inst - Eyes inst
 * @param {number} x - In the space they are drawn in
 * @param {number} y
 */
export function watch({ eyes, at }, x, y) {
  for (let i = 0; i < eyes.length; i++) {
    const eye = eyes[i]
    placeOff(eye.cap, eye.ballX, eye.ballY - eye.neck, at)
    const far = Math.hypot(x - at.x, y - at.y) || 1
    eye.toX = (x - at.x) / far
    eye.toY = (y - at.y) / far
  }
}

/**
 * Draws them, the painting's left top corner at (left, top).
 * @param {Object} inst - Eyes inst
 * @param {number} left - Px
 * @param {number} top - Px
 * @param {number} opacity
 * @param {boolean} fixed - Screen-fixed
 */
export function onDraw(inst, left, top, opacity, fixed) {
  const { k, eyes, discs } = inst
  for (let i = 0; i < eyes.length; i++) drawStalk(k, eyes[i], left, top, opacity, fixed)
  DiscMesh.clear(discs)
  for (let i = 0; i < eyes.length; i++) addPupil(inst, eyes[i], opacity)
  DiscMesh.onDraw(discs, fixed)
}
function layEye(k, stalk, i) {
  const { neck, tall } = stalk
  const rows = Array.from({ length: SNAKE_ROWS + 1 }, (_, r) => neck * r / SNAKE_ROWS).concat(tall)
  return {
    tilt: 0,
    ...stalk,
    rows,
    pts: rows.flatMap(() => [k.vec2(0, 0), k.vec2(0, 0)]),
    uv: rows.flatMap(() => [k.vec2(0, 0), k.vec2(0, 0)]),
    indices: rows.slice(1).flatMap((_, r) => [r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2]),
    laid: { left: NaN, top: NaN, writhing: NaN, tex: null },
    cap: { x: 0, y: 0, lean: 0 },
    age: -i * SNAKE.behind,
    bout: 0,
    boutFor: 1,
    rest: Math.random() * SNAKE.rest.least,
    lookX: 0,
    lookY: 0,
    toX: 0,
    toY: 0
  }
}
//
// A stalk's frame: its rest run down, a new bout of writhing (its mate, if
// it rests, may join in); in a bout its waves run on.
//
function writhe(list, eye, dt) {
  if (eye.bout > 0) {
    eye.bout -= dt
    eye.age += dt
    return
  }
  eye.rest -= dt
  if (eye.rest > 0) return
  startBout(eye)
  const mate = list[eye.mate]
  mate.bout <= 0 && Math.random() < SNAKE.together && startBout(mate)
}
function startBout(eye) {
  eye.boutFor = SNAKE.bout.least + Math.random() * SNAKE.bout.range
  eye.bout = eye.boutFor
  eye.rest = SNAKE.rest.least + Math.random() * SNAKE.rest.range
}
//
// How much of its writhing a stalk does now (0 … 1): swelling as a bout
// begins, dying away as it ends, none between two.
//
function boutShare(eye) {
  const t = Math.max(0, Math.min(1, eye.bout / SNAKE.ease, (eye.boutFor - eye.bout) / SNAKE.ease))
  return t * t * (3 - 2 * t)
}
function drawStalk(k, eye, left, top, opacity, fixed) {
  const frame = k.getSprite(eye.sprite)?.data?.frames?.[0]
  if (!frame) return
  const { laid } = eye
  const writhing = boutShare(eye)
  if (writhing || laid.writhing || laid.left !== left || laid.top !== top || laid.tex !== frame.tex) {
    layStrip(eye, frame.q, left, top, writhing)
    laid.left = left
    laid.top = top
    laid.writhing = writhing
    laid.tex = frame.tex
  }
  k.drawPolygon({ pts: eye.pts, uv: eye.uv, indices: eye.indices, tex: frame.tex, opacity, fixed })
}
//
// An eye's stalk laid along its line as it writhes now: walked up from
// its foot a row at a time, each row square to the way the line runs
// there; past its neck straight on, its cap in one piece (eye.cap: where
// the neck ends and its lean there).
//
function layStrip(eye, q, left, top, writhing) {
  const at = eye.cap
  at.x = left + eye.x
  at.y = top + eye.y
  let up = 0
  for (let r = 0; r < eye.rows.length; r++) {
    const row = eye.rows[r]
    const onCap = row > eye.neck
    if (!onCap) {
      at.lean = eye.tilt + (writhing && writhing * leanAt(eye, (up + row) * HALF / eye.neck))
      at.x += Math.sin(at.lean) * (row - up)
      at.y -= Math.cos(at.lean) * (row - up)
      up = row
    }
    placeOff(at, eye.x1, onCap ? row - eye.neck : 0, eye.pts[r * 2])
    placeOff(at, eye.x2, onCap ? row - eye.neck : 0, eye.pts[r * 2 + 1])
    const v = q.y + q.h * (1 - row / eye.tall)
    eye.uv[r * 2].x = q.x
    eye.uv[r * 2].y = v
    eye.uv[r * 2 + 1].x = q.x + q.w
    eye.uv[r * 2 + 1].y = v
  }
}
//
// How far a stalk's line leans off its painted one (rad) `share` of the way up it:
// its waves running up it, nothing of them at its foot.
//
function leanAt(eye, share) {
  let lean = 0
  for (const wave of SNAKE.waves) lean += wave.leanDeg * Math.sin(TAU * (wave.hz * eye.age - wave.along * share))
  return lean * DEG * Math.sin(Math.min(1, share) * Math.PI * HALF)
}
//
// The point `across` and `up` px off a place on a stalk's line (x, y, its
// lean there), written to `out`.
//
function placeOff(at, across, up, out) {
  const c = Math.cos(at.lean)
  const s = Math.sin(at.lean)
  out.x = at.x + across * c + up * s
  out.y = at.y + across * s - up * c
}
//
// An eye's pupil on its cap, where its stalk has turned the cap to, a
// glint on it.
//
function addPupil({ at, pupil, glint, discs }, eye, opacity) {
  const reach = eye.ballR * PUPIL.reach
  const r = eye.ballR * PUPIL.r
  placeOff(eye.cap, eye.ballX, eye.ballY - eye.neck, at)
  at.x += eye.lookX * reach
  at.y += eye.lookY * reach
  DiscMesh.add(discs, at.x, at.y, r, pupil, opacity)
  at.x -= r * PUPIL.glintOff
  at.y -= r * PUPIL.glintOff
  DiscMesh.add(discs, at.x, at.y, r * PUPIL.glint, glint, opacity)
}
