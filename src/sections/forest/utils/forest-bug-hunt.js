import * as Ants from '../components/ants.js'
import * as Fireflies from './forest-fireflies.js'
//
// What the apple bug goes for with its tongue, and where it stands to shoot: an ant or a fly, by turns
// (after an ant rather a fly, after a fly an ant, while there are both), any one within SIGHT px of it; and, DROP_SHARE of the times
// one hangs full within SIGHT px, the flower's drop. It never shoots at
// one right by its snout: it stands off it by STRETCH of its tongue's reach (from, to), turned to it,
// so that the tongue has to fly out; no nearer than NEAREST of its reach across, and no farther than FULL of
// it in all. An ant is taken no higher over its mouth than ANT_UP px, a fly no steeper up than STEEP (across for up).
// Flies over the stump it takes with its front feet up on the stump's side (`isUp`): its
// body's middle UP.back px off the stump then, its mouth UP.mouthUp px over the ground, UP.mouthBack px off the
// stump's side; those are UP.over px to its sides at the most.
//
export const PREY = { ANT: 'ant', MIDGE: 'midge', DROP: 'drop' }
const SIGHT = 340
const DROP_SHARE = 0.15
const STRETCH = [0.5, 0.85]
const NEAREST = 0.35
const FULL = 0.94
const STEEP = 0.45
const ANT_UP = 50
const MOUTH_UP = 30
const UP = { back: 22, mouthUp: 58, mouthBack: -4, over: 90 }
const TRIES = 10

/**
 * Picks what to go for, and where from.
 * @param {Object} look
 * @param {Object|null} look.ants - Ants inst
 * @param {Object|null} look.midges - Midges controller
 * @param {string|null} look.lastMeal - What it ate last (PREY)
 * @param {number} look.x - The bug's middle, world X
 * @param {number} look.groundY - The ground's line
 * @param {number} look.zoom - The bug's size over the level's
 * @param {number} look.reach - Its tongue's reach (px)
 * @param {number} look.ahead - How far its mouth is before its middle (px)
 * @param {{x1: number, x2: number}|null} look.stump - The stump's sides
 * @param {{x: number, y: number}|null} look.drop - The flower's full drop, while one hangs
 * @param {(x: number) => boolean} look.canStand - Whether it may stand with its middle at x
 * @returns {{prey: Object, kind: string, x: number, facing: number, isUp: boolean}|null} Null: nothing to go for from anywhere
 */
export function pick(look) {
  const { drop, x, zoom, lastMeal } = look
  const isDrop = drop && Math.abs(drop.x - x) < SIGHT * zoom && Math.random() < DROP_SHARE
  const isAntNext = lastMeal ? lastMeal !== PREY.ANT : Math.random() < 0.5
  const kinds = isAntNext ? [PREY.ANT, PREY.MIDGE] : [PREY.MIDGE, PREY.ANT]
  return (isDrop && found(look, drop, PREY.DROP)) || pickOf(look, kinds[0]) || pickOf(look, kinds[1])
}

/**
 * Where to stand for a prey.
 * @param {Object} look - As pick's
 * @param {Object} prey - Ant, midge or the drop
 * @param {string} kind - Which (PREY)
 * @returns {{x: number, facing: number, isUp: boolean}|null} Null: nowhere
 */
export function placeFor(look, prey, kind) {
  return kind === PREY.MIDGE && isOverStump(look, prey) ? byStump(look, prey) : onGround(look, prey, kind)
}

/**
 * Whether a prey is none any more: eaten, thrown off, up on the hero.
 * @param {Object} prey - Ant or midge
 * @returns {boolean}
 */
export function isGone(prey) {
  return Boolean(prey.caught || prey.isCaught || prey.isTaken || prey.isFlying)
}
function found(look, prey, kind) {
  const place = placeFor(look, prey, kind)
  return place && { prey, kind, ...place }
}
function pickOf(look, kind) {
  const { ants, midges, x } = look
  const near = kind === PREY.ANT ? Ants.freeNear(ants, x, SIGHT * look.zoom) : Fireflies.freeForestMidges(midges, x, SIGHT * look.zoom)
  for (let i = 0; i < TRIES && near.length; i++) {
    const [prey] = near.splice(Math.floor(Math.random() * near.length), 1)
    const one = found(look, prey, kind)
    if (one) return one
  }
  return null
}
//
// On the ground, on whichever side of it is nearer.
//
function onGround({ x, groundY, zoom, reach, ahead, canStand }, prey, kind) {
  const up = groundY - MOUTH_UP * zoom - prey.y
  if (kind === PREY.ANT && up > ANT_UP * zoom) return null
  const want = reach * (STRETCH[0] + Math.random() * (STRETCH[1] - STRETCH[0]))
  const off = Math.max(Math.sqrt(Math.max(0, want * want - up * up)), Math.abs(up) * STEEP, reach * NEAREST)
  if (Math.hypot(off, up) > reach * FULL) return null
  const facing = Math.sign(prey.x - x) || 1
  for (const side of [facing, -facing]) {
    const at = prey.x - side * (off + ahead)
    if (canStand(at)) return { x: at, facing: side, isUp: false }
  }
  return null
}
function isOverStump({ stump, zoom }, { x }) {
  return Boolean(stump) && x > stump.x1 - UP.over * zoom && x < stump.x2 + UP.over * zoom
}
//
// Up on the stump's left side or its right one.
//
function byStump({ x, groundY, zoom, reach, stump, canStand }, prey) {
  const facing = Math.sign((stump.x1 + stump.x2) / 2 - x) || 1
  for (const side of [facing, -facing]) {
    const edge = side > 0 ? stump.x1 : stump.x2
    const off = (prey.x - edge) * side + UP.mouthBack * zoom
    const far = Math.hypot(off, prey.y - groundY + UP.mouthUp * zoom)
    const at = edge - side * UP.back * zoom
    if (off > 0 && far > reach * NEAREST && far < reach * FULL && canStand(at)) return { x: at, facing: side, isUp: true }
  }
  return null
}
