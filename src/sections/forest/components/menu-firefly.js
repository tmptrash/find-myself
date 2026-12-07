import { FOREST_PAL } from '../utils/forest-palette.js'
import { applyForestFilmGrainToCanvas } from '../utils/forest-parallax-grain.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
//
// Fireflies over the menu's forest card, in front of its cloud: COUNT of
// them wander the card's box (INSET design px in from its edges), each at
// SPEED..+RANGE design px/s, its heading drifting by up to TURN turns a
// second and turned back off the box's edges; each bobs BOB px up and down
// at BOB_HZ and glows and dims by FLICKER of its light at
// FLICKER_HZ..+RANGE. The cloud is light, so an additive glow would vanish
// in it: they are drawn in normal blend, a soft honey halo with a pale
// warm-yellow core in a muted gold rim (FOREST_PAL.menuPanelFirefly) — one
// sprite HALO_R design px in radius (CORE_R, RIM inside it), baked once per
// live k and menu scale, film grain included. Seeded (SEED), so the card
// opens on the same swarm.
//
const COUNT = 9
const INSET = 16
const SPEED = 9
const SPEED_RANGE = 8
const TURN = 0.22
const BOB = 2
const BOB_HZ = 0.6
const FLICKER = 0.35
const FLICKER_HZ = 0.5
const FLICKER_HZ_RANGE = 0.9
const HALO_R = 17
const HALO_MID = 0.4
const HALO_ALPHA = 0.8
const HALO_MID_ALPHA = 0.42
const CORE_R = 3.4
const RIM = 1.4
const SEED = 4471
const GRAIN_SEED = 4479
const SPRITE = 'menu-firefly-v4-'
const SCALE_DIGITS = 2
const BYTE_MAX = 255
const HEX_RADIX = 16
const TAU = Math.PI * 2
const HALF = 0.5

/**
 * Creates the forest card's fireflies.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {{x1: number, y1: number, w: number, h: number}} cfg.box - The card (screen px)
 * @param {number} cfg.s - The menu layout's scale (screen px per design px)
 * @returns {Object} Fireflies instance
 */
export function create(cfg) {
  const { k, box, s } = cfg
  const rng = createSeededRandom(SEED)
  const inset = INSET * s
  const area = { x1: box.x1 + inset, y1: box.y1 + inset, x2: box.x1 + box.w - inset, y2: box.y1 + box.h - inset }
  return {
    k,
    s,
    area,
    sprite: bake(k, s),
    pos: k.vec2(0, 0),
    flies: Array.from({ length: COUNT }, () => ({
      x: area.x1 + rng() * (area.x2 - area.x1),
      y: area.y1 + rng() * (area.y2 - area.y1),
      heading: rng() * TAU,
      speed: (SPEED + rng() * SPEED_RANGE) * s,
      bob: rng() * TAU,
      phase: rng() * TAU,
      hz: FLICKER_HZ + rng() * FLICKER_HZ_RANGE
    }))
  }
}

/**
 * Moves them on.
 * @param {Object} inst - Fireflies instance
 * @param {number} dt - Seconds since the last frame
 */
export function onUpdate(inst, dt) {
  inst.flies.forEach(f => fly(inst, f, dt))
}

/**
 * Draws them (one sprite pass), faded with the card.
 * @param {Object} inst - Fireflies instance
 * @param {number} opacity - The card's opacity
 */
export function onDraw(inst, opacity) {
  const t = inst.k.time()
  inst.flies.forEach(f => drawFly(inst, f, t, opacity))
}
//
// One firefly's step: its heading wanders, the box's edges turn it back.
//
function fly(inst, f, dt) {
  const a = inst.area
  f.heading += (Math.random() * 2 - 1) * TURN * TAU * dt
  f.x += Math.cos(f.heading) * f.speed * dt
  f.y += Math.sin(f.heading) * f.speed * dt
  const outX = f.x < a.x1 || f.x > a.x2
  const outY = f.y < a.y1 || f.y > a.y2
  outX && (f.heading = Math.PI - f.heading)
  outY && (f.heading = -f.heading)
  f.x = Math.max(a.x1, Math.min(a.x2, f.x))
  f.y = Math.max(a.y1, Math.min(a.y2, f.y))
}
//
// One firefly, bobbing and flickering, on whole screen px (its sprite is
// baked at the screen's own size).
//
function drawFly(inst, f, t, opacity) {
  const light = 1 - FLICKER * (HALF + HALF * Math.sin(t * f.hz * TAU + f.phase))
  inst.pos.x = Math.round(f.x)
  inst.pos.y = Math.round(f.y + Math.sin(t * BOB_HZ * TAU + f.bob) * BOB * inst.s)
  inst.k.drawSprite({ sprite: inst.sprite, pos: inst.pos, anchor: 'center', opacity: opacity * light })
}
//
// The firefly's picture at the menu's scale (once per live k and scale):
// the amber halo fading out, the yellow core in its dark gold rim, grain.
//
function bake(k, s) {
  const name = `${SPRITE}${s.toFixed(SCALE_DIGITS)}`
  if (k.getSprite(name)) return name
  const look = FOREST_PAL.menuPanelFirefly
  const r = Math.max(2, Math.round(HALO_R * s))
  const c = r + HALF
  const canvas = document.createElement('canvas')
  canvas.width = r * 2 + 1
  canvas.height = r * 2 + 1
  const ctx = canvas.getContext('2d')
  const halo = ctx.createRadialGradient(c, c, 0, c, c, r)
  halo.addColorStop(0, hexAlpha(look.halo, HALO_ALPHA))
  halo.addColorStop(HALO_MID, hexAlpha(look.halo, HALO_MID_ALPHA))
  halo.addColorStop(1, hexAlpha(look.halo, 0))
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.beginPath()
  ctx.arc(c, c, Math.max(1, CORE_R * s), 0, TAU)
  ctx.fillStyle = look.core
  ctx.fill()
  ctx.lineWidth = Math.max(1, RIM * s)
  ctx.strokeStyle = look.rim
  ctx.stroke()
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(name, canvas)
  return name
}
//
// '#rrggbb' with an alpha byte, for gradient stops.
//
function hexAlpha(hex, alpha) {
  return hex + Math.round(alpha * BYTE_MAX).toString(HEX_RADIX).padStart(2, '0')
}
