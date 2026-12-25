import * as FadeLayer from '../../../utils/fade-layer.js'
import * as Halo from '../../../utils/halo.js'
import * as Pads from '../components/cave-pads.js'
import * as Slug from '../components/cave-slug.js'
import * as Trumpet from '../components/cave-trumpet.js'
import * as Runner from '../components/cave-runner.js'
import * as Strider from '../components/cave-strider.js'
import * as Woodlouse from '../components/cave-woodlouse.js'
import * as Eco from './cave-eco.js'
import * as Burrow from './cave-burrow.js'
import * as Layers from './cave-layers.js'
import * as Layout from './cave-layout.js'
//
// What winks at the hero in the cave (halo.js), each once, in the order he comes to it, as
// flatline has laid it down: a runner by the way in, which may run up to the lurker's jaws; the pad
// plant's leaves on the lake; the striders; the trumpeter, while he stands on those leaves (or already rides a strider); the muddy
// pool; the slug on its prong; the woodlouse at the corridor's left end, before the way down; the mouth of the
// burrow right of the red eye. What he is past already is done with: WAY is how far he has ever come (kept with
// the game's progress, gone as the level is started over). It may wink but once he has come NEAR px to it and sees it.
//
// The animals are drawn of many parts, each with its own turn: as one winks, its picture is kept in a
// layer (FadeLayer.keep, PAD px round it) and that is laid as its outline and its warmth.
//
export const WAY = { START: 0, SHORE: 1, PADS: 2, STRIDERS: 3, BANK: 4, CORRIDOR: 5, DEPTHS: 6, PIT: 7 }
export const NAME = { RUNNER: 'runner', PADS: 'pads', STRIDERS: 'striders', TRUMPET: 'trumpeter', POOL: 'pool', SLUG: 'slug', LOUSE: 'louse', BURROW: 'burrow' }
const NEAR = { runner: 330, pads: 460, striders: 420, trumpeter: 620, pool: 280, slug: 300, louse: 300, burrow: 260 }
const R = { runner: 17, pads: 34, striders: 24, trumpeter: 62, pool: 58, slug: 30, louse: 17, burrow: 56 }
const PAD = 14
const GAP = 0.004
const SHORE_X = 600
const LOUSE_XS = { from: 456, to: 760 }
const CORRIDOR_LOW = 2100
const POOL_IN = 78
const POOL_BAND = 9
const POOL_BANK = 14
const TRUMPET_UP = 30
const MOUTH_DOWN = 16

/**
 * Creates the things.
 * @param {Object} level - Cave level inst
 * @param {Object} z - Their layers: runner, padsUnder, pads, strider, trumpet, pool, slug, louse, burrow
 * @param {Object} on
 * @param {(key: string) => boolean} on.shows - Whether a layer of the layers panel is shown
 * @param {() => number} on.way - How far he has come (WAY)
 * @param {() => boolean} on.isOnLake - Whether he stands on the pad plant's leaves or a strider
 * @param {() => boolean} on.isGuardBlind - Whether the slug has blinded the guarding stalk-eye
 * @returns {Object} Things inst: `list` for Halo.create
 */
export function create(level, z, on) {
  const inst = { level, k: level.k, on, picked: {}, moves: {}, spots: {}, box: { x: 0, y: 0, w: 0, h: 0 }, white: level.k.rgb(255, 255, 255) }
  const until = way => () => on.way() >= way
  const { LAYER } = Layers
  inst.list = [
    thing(inst, NAME.RUNNER, z.runner, until(WAY.SHORE), { at: () => on.shows(LAYER.RUNNERS) && spotOf(pick(inst, NAME.RUNNER, level.runners, isRunnerIn), NAME.RUNNER, runnerSpot), draw: runner => Runner.onDraw(runner, level.drawView) }),
    { ...base(inst, NAME.PADS, z.pads, until(WAY.PADS)), under: z.padsUnder - GAP, at: () => on.shows(LAYER.PADS) ? padsAt(level.pads) : null, stir: move => Pads.stir(level.pads, move), draw: paint => Pads.onDrawCrownLight(level.pads, paint) },
    thing(inst, NAME.STRIDERS, z.strider, until(WAY.STRIDERS), { at: () => on.shows(LAYER.STRIDERS) && spotOf(pick(inst, NAME.STRIDERS, level.striders, isStriderUp), NAME.STRIDERS, inPlace), draw: strider => Strider.onDraw(strider, level.drawView) }),
    { ...thing(inst, NAME.TRUMPET, z.trumpet, until(WAY.BANK), { at: () => on.shows(LAYER.TRUMPET) && !level.inTrumpet && (on.isOnLake() || isPicked(inst, NAME.TRUMPET)) && spotOf(level.trumpet, NAME.TRUMPET, trumpetSpot), draw: trumpet => Trumpet.onDraw(trumpet, level.drawView, level.trumpetDraw) }), where: () => trumpetSpot(level.trumpet) },
    thing(inst, NAME.POOL, z.pool, until(WAY.CORRIDOR), { at: () => spotOf(level.pool, NAME.POOL, poolSpot), draw: pool => drawSurface(inst, pool) }),
    thing(inst, NAME.SLUG, z.slug, () => on.way() >= WAY.CORRIDOR || on.isGuardBlind(), { at: () => on.shows(LAYER.SLUG) && spotOf(level.slug, NAME.SLUG, slugSpot), draw: slug => Slug.onDraw(slug, level.drawView) }),
    thing(inst, NAME.LOUSE, z.louse, until(WAY.DEPTHS), { at: () => on.shows(LAYER.LOUSE) && spotOf(pick(inst, NAME.LOUSE, level.eco.lice, isLouseByShaft), NAME.LOUSE, inPlace), draw: louse => Eco.drawLouse(level.eco, louse, level.drawView) }),
    { ...thing(inst, NAME.BURROW, z.burrow, until(WAY.PIT), { at: () => spotOf(pitMouth(inst), NAME.BURROW, burrowSpot) }), prepare: null, draw: drawNothing }
  ]
  return inst
}

/**
 * How far along the cave a spot on the ground lies.
 * @param {string} floor - The platform's id under him
 * @param {number} x - World X
 * @returns {number} One of WAY
 */
export function wayAt(floor, x) {
  if (floor === Layout.PIT.on) return x > Layout.PIT.x2 ? WAY.PIT : WAY.DEPTHS
  if (floor === Layout.POCKET_POOL.on && x < Layout.GUARD_EYE_X) return WAY.CORRIDOR
  if (x > Layout.LAKE_X2) return WAY.BANK
  return x > SHORE_X ? WAY.SHORE : WAY.START
}

/**
 * Before a thing's own draw in its layer: as it winks it stirs, standing on its foot.
 * @param {Object|null} inst - Things inst
 * @param {string} name - Which (NAME)
 * @param {Object} body - The one about to be drawn
 * @returns {boolean} Whether it does: the transform is to be popped after
 */
export function beginStir(inst, name, body) {
  const move = inst?.moves[name]
  if (!move || inst.picked[name] !== body || (move.wide === 1 && move.tall === 1)) return false
  const { k } = inst
  const { x, y } = move.foot
  k.pushTransform()
  k.pushTranslate(k.vec2(x, y))
  k.pushScale(k.vec2(move.wide, move.tall))
  k.pushTranslate(k.vec2(-x, -y))
  return true
}
function base(inst, name, z, isDone) {
  return { name, under: z - GAP, over: z + GAP, isDone, way: Halo.WAY.STANDS, near: NEAR[name] }
}
//
// One whose picture is kept in a layer: `at` gives its spot ({x, y, r, foot, body: which one it is, half: its half width, reach: its whole box, where they are not r}).
//
function thing(inst, name, z, isDone, { at, draw }) {
  return {
    ...base(inst, name, z, isDone),
    at: () => keepSpot(inst, name, at()),
    stir: move => (inst.moves[name] = move),
    prepare: () => keepPicture(inst, name, draw),
    draw: paint => FadeLayer.layKept(inst.k, paint)
  }
}
function keepSpot(inst, name, spot) {
  if (!spot || !isInView(inst.level.drawView, spot)) return null
  inst.picked[name] = spot.body
  inst.spots[name] = spot
  inst.moves[name] && (inst.moves[name].foot = spot.foot)
  return spot
}
function isInView({ left, right, top, bottom }, { x, y }) {
  return x > left && x < right && y > top && y < bottom
}
function keepPicture(inst, name, draw) {
  const { x, y, r, body, half = r, reach } = inst.spots[name]
  const { x1, x2, y1, y2 } = reach ?? { x1: x - half, x2: x + half, y1: y - r, y2: y + r }
  Object.assign(inst.box, { x: x1 - PAD, y: y1 - PAD, w: x2 - x1 + PAD * 2, h: y2 - y1 + PAD * 2 })
  FadeLayer.keep(inst.k, inst.box, () => drawStirred(inst, name, body, draw))
}
function drawStirred(inst, name, body, draw) {
  const stirs = beginStir(inst, name, body)
  draw(body)
  stirs && inst.k.popTransform()
}
//
// Of several the one that winks now, as long as it is there; else the one nearest the hero.
//
function pick(inst, name, list, isFit) {
  const { level } = inst
  const winking = isPicked(inst, name) ? inst.picked[name] : null
  if (winking && list.includes(winking) && isFit(winking)) return winking
  const hero = level.heroInst?.character?.pos
  if (!hero) return null
  let best = null
  let least = Infinity
  for (let i = 0; i < list.length; i++) {
    if (!isFit(list[i])) continue
    const { x, y } = list[i].pos ?? list[i]
    const d = Math.hypot(x - hero.x, y - hero.y)
    if (d >= least) continue
    least = d
    best = list[i]
  }
  return best
}
function isPicked({ level }, name) {
  return Halo.isWinking(level.halo, name)
}
function spotOf(body, name, at) {
  if (!body) return null
  const { x, y, foot, half, reach } = at(body)
  return { x, y, r: R[name], half, reach, foot: foot ?? { x, y: y + R[name] / 2 }, body }
}
function inPlace({ x, y }) {
  return { x, y }
}
function runnerSpot({ pos }) {
  return { x: pos.x, y: pos.y, foot: pos }
}
function isRunnerIn(runner) {
  return Runner.isAbout(runner) && !runner.below && !runner.coiled && !runner.jump && runner.pos.x < SHORE_X && runner.pos.y < Layout.LAKE_SURFACE_Y
}
function isStriderUp(strider) {
  return !Strider.isUnder(strider) && !Strider.isSunk(strider)
}
function isLouseByShaft(louse) {
  return Woodlouse.isAbout(louse) && !louse.coiled && louse.x > LOUSE_XS.from && louse.x < LOUSE_XS.to && louse.y < CORRIDOR_LOW
}
function padsAt(pads) {
  const { x1, x2 } = Pads.crownSpan(pads)
  const x = (x1 + x2) / 2
  const y = Pads.crownLine(pads).at(x)
  return y === null ? null : { x, y, r: R.pads }
}
function trumpetSpot({ x, bodyTop }) {
  return { x, y: bodyTop - TRUMPET_UP, foot: { x, y: bodyTop } }
}
function slugSpot({ head, len, dir, y }) {
  const x = head - dir * len / 2
  return { x, y: y - R.slug / 3, half: len, foot: { x, y } }
}
function poolSpot({ x1, x2, level }) {
  return { x: x1 + POOL_IN, y: level, reach: { x1, x2, y1: level, y2: level + POOL_BAND } }
}
function burrowSpot({ x, y }) {
  return { x, y: y + MOUTH_DOWN, foot: { x, y } }
}
function pitMouth(inst) {
  return (inst.mouth ??= Burrow.get().holes.find(hole => hole.x === Layout.PIT.mouth))
}
//
// The burrow's mouth is painted in the soil: only the light comes up in it.
//
function drawNothing() {}
//
// Of the pool its surface alone: its water goes on under its banks, unseen.
//
function drawSurface({ k, white }, { x1, x2, level }) {
  k.drawRect({ pos: k.vec2(x1 + POOL_BANK, level), width: x2 - x1 - POOL_BANK * 2, height: POOL_BAND, radius: POOL_BAND / 2, color: white })
}
