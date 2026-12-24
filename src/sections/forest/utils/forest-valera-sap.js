import * as Body from './forest-valera-body.js'
import * as Root from './forest-valera-root.js'
import { SIZE } from './forest-valera-picture.js'
import { mix } from '../../../utils/measured-way.js'

//
// What Valera's root (forest-valera-root.js) draws out of the ground: a few faint
// grains that come out of the soil into the roots' tips, go up them into the
// root and through the tail into its body, where they are gone.
//
// COUNT of them, each FAINT at its brightest, R px in radius and never broader
// than FILL of the root it is in, going SPEED px/s, off the middle by up to ASIDE
// of the breadth there (coming over to that at EASE a second). One starts OUT px
// off a tip, in the soil, after a rest of REST s, and is gone TORSO_UP px up
// the torso, fading over the last FADE px. Where the tail is not seen (behind the
// island's stones) no grain is. They all come and go with the root in WAX_SEC s.
//
const COUNT = 14
const FAINT = 0.42
const R = { min: 1.3, max: 2.1 }
const FILL = 0.42
const SPEED = { min: 15, max: 24 }
const ASIDE = 0.22
const EASE = 4
const OUT = 9
const REST = { min: 0.2, max: 5 }
const TORSO_UP = 26
const FADE = 22
const WAX_SEC = 0.25

/**
 * Creates the grains (none on their way yet).
 * @param {Object} k - Kaplay instance
 * @param {Object} tile - A grain's atlas tile
 * @returns {Object} Sap inst
 */
export function create(k, tile) {
  return {
    k,
    tile,
    wax: 0,
    at: { x: 0, y: 0, nx: 0, ny: 0, w: 0, seen: 1 },
    pos: k.vec2(0, 0),
    grains: Array.from({ length: COUNT }, () => ({ isOn: false, rest: randomIn(REST), root: null, s: 0, up: 0, speed: 0, r: 0, aside: 0, offX: 0, offY: 0, x: 0, y: 0, size: 0, opacity: 0 }))
  }
}

/**
 * A new root is to grow: the grains of the old one are gone.
 * @param {Object} inst - Sap inst
 */
export function settle(inst) {
  inst.wax = 0
  inst.grains.forEach(stop)
}

/**
 * Moves the grains on.
 * @param {Object} inst - Sap inst
 * @param {number} dt - Frame delta (s)
 * @param {{root: Object, body: Object, isPlanted: boolean}} from - The root and the body they go through (their insts, laid out for this frame), and whether the root has grown whole
 */
export function onUpdate(inst, dt, { root, body, isPlanted }) {
  inst.wax = Math.max(0, Math.min(1, inst.wax + (isPlanted ? dt : -dt) / WAX_SEC))
  if (inst.wax <= 0) return
  inst.grains.forEach(grain => {
    if (grain.isOn) return moveGrain(inst, grain, dt, body)
    grain.rest -= dt
    grain.rest <= 0 && isPlanted && start(grain, root)
  })
}

/**
 * Draws the grains in the root, or those already in the body.
 * @param {Object} inst - Sap inst
 * @param {boolean} isInBody - Which of them (the body's are laid in its own space: Body.onDraw's drawInside)
 */
export function onDraw({ k, tile, wax, pos, grains }, isInBody) {
  if (wax <= 0) return
  grains.forEach(grain => {
    if (!grain.isOn || grain.opacity <= 0 || !grain.root !== isInBody) return
    pos.x = grain.x - grain.size
    pos.y = grain.y - grain.size
    k.drawSprite({ sprite: tile.name, quad: tile.quad, width: grain.size * 2, height: grain.size * 2, pos, opacity: grain.opacity * wax })
  })
}
function start(grain, { roots }) {
  const root = roots[Math.floor(Math.random() * roots.length)]
  grain.isOn = true
  grain.root = root
  grain.s = root.way.at(-1).s + OUT
  grain.up = 0
  grain.speed = randomIn(SPEED)
  grain.r = randomIn(R)
  grain.aside = (Math.random() * 2 - 1) * ASIDE
  grain.offX = 0
  grain.offY = 0
}
function stop(grain) {
  grain.isOn = false
  grain.root = null
  grain.rest = randomIn(REST)
}
//
// One grain a step on: up the root it is in, over into the one that root leaves,
// from the root itself (it has no parent) into the body.
//
function moveGrain({ at }, grain, dt, body) {
  const step = grain.speed * dt
  grain.root ? grain.s -= step : grain.up += step
  while (grain.root && grain.s <= 0) {
    const { parent, at: joint } = grain.root
    parent ? grain.s += joint : grain.up = -grain.s
    grain.root = parent
  }
  const isPlaced = grain.root ? placeInRoot(at, grain, body) : placeInBody(at, grain, body)
  if (!isPlaced) return stop(grain)
  const ease = Math.min(1, dt * EASE)
  grain.offX += (at.nx * grain.aside * at.w - grain.offX) * ease
  grain.offY += (at.ny * grain.aside * at.w - grain.offY) * ease
  grain.x = at.x + grain.offX
  grain.y = at.y + grain.offY
}
function placeInRoot(at, grain, { entry }) {
  const past = Math.max(0, grain.s - grain.root.way.at(-1).s) / OUT
  Root.placeOn(entry, grain.root, grain.s, at)
  grain.size = mix(Math.min(grain.r, at.w * FILL), grain.r, past)
  grain.opacity = FAINT * (1 - past)
  return true
}
function placeInBody(at, grain, body) {
  const left = Body.plantedLong(body) + TORSO_UP - grain.up / SIZE
  if (left <= 0 || !Body.placeUp(body, grain.up / SIZE, at)) return false
  grain.size = grain.r / SIZE * at.seen
  grain.opacity = FAINT * Math.min(1, left / FADE) * at.seen
  return true
}
function randomIn({ min, max }) {
  return min + Math.random() * (max - min)
}
