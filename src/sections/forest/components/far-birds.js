import { FOREST_PAL, forestRgb } from '../utils/forest-palette.js'
import { applyForestFilmGrainToCanvas } from '../utils/forest-parallax-grain.js'
import { cssRgb } from '../utils/forest-static-bake.js'
import * as BakeCache from '../../../utils/bake-cache.js'
//
// Birds soaring far away among the clouds, over the forest: small dark shapes in loose flocks,
// each flock turning in one slow ring as birds do in rising air, its wings held out, with a few
// beats now and then. They belong to the far sky: the camera moves them by FAR of its own way
// only. They are no more than a look, worked out from the time alone, and they come round from
// one end of the sky to the other with the wind.
//
// A bird is a small body in space (lengths in half-spans), looked at from under it by EYE rad:
// painted once in every of WAYS headings of a turn to the right, leaning into it by BANK rad,
// with its wings in each of BEATS places from down to up. The left turn is its mirror image.
//
const SPRITE = 'forest-far-birds'
const GRAIN_SEED = 7950
const WAYS = 24
const BEATS = 7
const CELL = { w: 40, h: 32 }
const HALF_SPAN = 17
const EYE = 0.42
const BANK = 0.38
const TAU = Math.PI * 2
//
// Its points: how far ahead along the body, out along the wing and how high (with the wings
// level, and more by `beat` as they are up).
//
const WING = [
  { ahead: 0.16, out: 0.05, high: 0, beat: 0 },
  { ahead: 0.27, out: 0.42, high: 0.1, beat: 0.26 },
  { ahead: -0.06, out: 1, high: 0.12, beat: 0.6 },
  { ahead: 0.04, out: 0.48, high: 0.08, beat: 0.26 },
  { ahead: -0.13, out: 0.05, high: 0, beat: 0 }
]
const TAIL = [{ ahead: -0.2, out: 0.03 }, { ahead: -0.5, out: 0.13 }, { ahead: -0.5, out: -0.13 }, { ahead: -0.2, out: -0.03 }]
const BODY = { beak: 0.42, tail: -0.34, thick: 0.13 }
const EDGE = 0.9
//
// The flocks: one for every FLOCK_EVERY px of the sky, of BIRDS.least..+range birds. A ring is
// RING.least..+range px to a side, a round of it takes ROUND.least..+range s; a bird keeps to the
// ring within STRAY px and rises and sinks by HEAVE px. They drift DRIFT px/s.
//
const FLOCK_EVERY = 430
const BIRDS = { least: 3, range: 3 }
const RING = { least: 34, range: 46 }
const ROUND = { least: 17, range: 12 }
const STRAY = 26
const HEAVE = { by: 5, every: 9 }
const DRIFT = 5
const SIZE = { least: 0.52, range: 0.3 }
const HEIGHT = { from: 40, range: 170 }
const FAR = 0.14
const SKY_LEAST = 1500
const SKY_PAD = 130
const FAINT = 0.8
//
// Beating: every GLIDE.least..+range s for BEAT.lasts s, BEAT.hz beats a second.
//
const GLIDE = { least: 6, range: 7 }
const BEAT = { lasts: 1.5, hz: 2.6 }
const WINGS_HELD = 0.15
const loadedFor = new WeakSet()

/**
 * Lets the birds up into the sky.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {number} cfg.width - How wide the view is (world px)
 * @returns {Object} Birds inst
 */
export function create({ k, width }) {
  bake(k)
  const sky = Math.max(SKY_LEAST, width + SKY_PAD * 2)
  const count = Math.round(sky / FLOCK_EVERY)
  const birds = Array.from({ length: count }, (_, i) => flock((i + Math.random() * 0.6) / count * sky)).flat()
  return { k, sky, birds, quads: cells(), pos: k.vec2(0, 0) }
}

/**
 * Draws the birds where they are now.
 * @param {Object} inst - Birds inst
 */
export function onDraw({ k, sky, birds, quads, pos }) {
  const time = k.time()
  const cam = k.getCamPos()
  const scale = k.getCamScale().x || 1
  const left = cam.x - sky / 2
  const top = cam.y - k.height() / 2 / scale
  for (const bird of birds) {
    const turn = bird.phase + time * bird.pace
    const across = bird.x + time * DRIFT - cam.x * FAR
    pos.x = left + across - Math.floor(across / sky) * sky + Math.cos(turn) * bird.ring * bird.side
    pos.y = top * (1 - FAR) + bird.y + Math.sin(turn) * bird.ring * Math.sin(EYE) + HEAVE.by * Math.sin(time / HEAVE.every * TAU + bird.phase)
    const way = Math.floor((turn / TAU + 0.25) * WAYS + 0.5) % WAYS
    k.drawSprite({
      sprite: SPRITE,
      quad: quads[way * BEATS + beatOf(bird, time)],
      pos,
      anchor: 'center',
      width: CELL.w * bird.size,
      height: CELL.h * bird.size,
      flipX: bird.side < 0,
      opacity: FAINT
    })
  }
}
//
// One flock: they turn the same way in about the same ring.
//
function flock(x) {
  const side = Math.random() < 0.5 ? -1 : 1
  const ring = RING.least + Math.random() * RING.range
  const pace = TAU / (ROUND.least + Math.random() * ROUND.range)
  const y = HEIGHT.from + Math.random() * HEIGHT.range
  const size = SIZE.least + Math.random() * SIZE.range
  const count = BIRDS.least + Math.floor(Math.random() * BIRDS.range)
  return Array.from({ length: count }, (_, i) => ({
    x: x + (Math.random() - 0.5) * STRAY,
    y: y + (Math.random() - 0.5) * STRAY,
    side,
    ring: ring + (Math.random() - 0.5) * STRAY,
    pace,
    phase: (i + Math.random() * 0.6) / count * TAU,
    size: size * (0.85 + Math.random() * 0.3),
    glide: GLIDE.least + Math.random() * GLIDE.range
  }))
}
//
// Which of the wings' places a bird is in: held out, or beating.
//
function beatOf({ glide, phase }, time) {
  const at = (time + phase * glide) % glide
  const swell = at < BEAT.lasts ? Math.sin(at / BEAT.lasts * Math.PI) : 0
  const up = WINGS_HELD + swell * Math.sin(at * BEAT.hz * TAU) * (1 - WINGS_HELD)
  return Math.round((up + 1) / 2 * (BEATS - 1))
}
function cells() {
  return Array.from({ length: WAYS * BEATS }, (_, i) => ({ x: Math.floor(i / BEATS) / WAYS, y: i % BEATS / BEATS, w: 1 / WAYS, h: 1 / BEATS }))
}
//
// The sheet of all of them, once per live k: a column a heading, a row a place of the wings.
//
function bake(k) {
  if (loadedFor.has(k)) return
  loadedFor.add(k)
  const canvas = document.createElement('canvas')
  canvas.width = CELL.w * WAYS
  canvas.height = CELL.h * BEATS
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const color = cssRgb(forestRgb(FOREST_PAL.farBird))
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (let way = 0; way < WAYS; way++) {
    for (let beat = 0; beat < BEATS; beat++) {
      ctx.save()
      ctx.translate((way + 0.5) * CELL.w, (beat + 0.5) * CELL.h)
      paintBird(ctx, way / WAYS * TAU, beat / (BEATS - 1) * 2 - 1)
      ctx.restore()
    }
  }
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(SPRITE, canvas, { filter: 'linear', singular: true })
  BakeCache.freeCanvas(canvas)
}
function paintBird(ctx, heading, up) {
  const wing = side => WING.map(({ ahead, out, high, beat }) => seen(heading, ahead, out * side, high + beat * up))
  fillShape(ctx, wing(1))
  fillShape(ctx, wing(-1))
  fillShape(ctx, TAIL.map(({ ahead, out }) => seen(heading, ahead, out, 0)))
  const beak = seen(heading, BODY.beak, 0, 0)
  const tail = seen(heading, BODY.tail, 0, 0)
  ctx.lineWidth = BODY.thick * HALF_SPAN
  ctx.beginPath()
  ctx.moveTo(tail.x, tail.y)
  ctx.lineTo(beak.x, beak.y)
  ctx.stroke()
}
function fillShape(ctx, points) {
  ctx.lineWidth = EDGE
  ctx.beginPath()
  points.forEach(({ x, y }) => ctx.lineTo(x, y))
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}
//
// A point of the bird on the picture. Heading 0 is to the right, a quarter of a turn on away
// from the viewer; it leans to its left, into the turn. Seen from under it, what is farther off lies lower.
//
function seen(heading, ahead, out, high) {
  const flat = out * Math.cos(BANK) - high * Math.sin(BANK)
  const rise = out * Math.sin(BANK) + high * Math.cos(BANK)
  const x = ahead * Math.cos(heading) + flat * Math.sin(heading)
  const away = ahead * Math.sin(heading) - flat * Math.cos(heading)
  return { x: x * HALF_SPAN, y: (away * Math.sin(EYE) - rise * Math.cos(EYE)) * HALF_SPAN }
}
