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
import * as Pool from './cave-pool.js'
import * as Layers from './cave-layers.js'
import * as Layout from './cave-layout.js'
//
// What winks at the hero in the cave (halo.js), each once, in the order he comes to it, as
// flatline has laid it down: a runner by the way in, which may run up to the lurker's jaws; the pad
// plant's leaves on the lake; the striders; the trumpeter, while he stands on those leaves (or already rides a strider); the muddy
// pool; the slug on its prong, while the flies carry him in sight of it; a few of the woodlice between the thorn
// shooters (HERD) together, once he has had those shoot each other; the woodlouse at the corridor's left end, before the way down; the mouth of the
// burrow right of the red eye. What he is past already is done with: WAY is how far he has ever come (kept with
// the game's progress, gone as the level is started over). It may wink but once he has come NEAR px to it and sees it.
//
// The animals are drawn of many parts, each with its own turn: as one winks, its picture is kept in a
// layer (FadeLayer.keep, PAD px round it) and that is laid as its outline and its warmth.
//
export const WAY = { START: 0, SHORE: 1, PADS: 2, STRIDERS: 3, BANK: 4, CORRIDOR: 5, DEPTHS: 6, PIT: 7 }
export const NAME = { RUNNER: 'runner', PADS: 'pads', STRIDERS: 'striders', TRUMPET: 'trumpeter', POOL: 'pool', SLUG: 'slug', HERD: 'herd', LOUSE: 'louse', BURROW: 'burrow' }
const NEAR = { runner: 330, pads: 460, striders: 420, trumpeter: 620, pool: 280, slug: 420, herd: 760, louse: 300, burrow: 260 }
const R = { runner: 17, pads: 34, striders: 24, trumpeter: 62, pool: 58, slug: 30, herd: 17, louse: 17, burrow: 56 }
const PAD = 14
const GAP = 0.004
const SHORE_X = 600
const LOUSE_XS = { from: 456, to: 760 }
const CORRIDOR_LOW = 2100
const HERD = [0, 1, 2]
const POOL_IN = 78
const POOL_LINE = 1.5
const POOL_GLOW = { wide: 1.25, tall: 190 }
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
 * @param {() => boolean} on.areShootersDry - Whether the thorn shooters have shot each other dry
 * @param {(spot: {x: number, y: number}) => boolean} on.fliesInSightOf - Whether the flies carry him with nothing solid between him and a spot
 * @returns {Object} Things inst: `list` for Halo.create
 */
export function create(level, z, on) {
  const inst = { level, k: level.k, on, picked: {}, moves: {}, spots: {}, herd: [], box: { x: 0, y: 0, w: 0, h: 0 } }
  const until = way => () => on.way() >= way
  const { LAYER } = Layers
  inst.list = [
    thing(inst, NAME.RUNNER, z.runner, until(WAY.SHORE), { at: () => on.shows(LAYER.RUNNERS) && spotOf(pick(inst, NAME.RUNNER, level.runners, isRunnerIn), NAME.RUNNER, runnerSpot), draw: runner => Runner.onDraw(runner, level.drawView) }),
    { ...base(inst, NAME.PADS, z.pads, until(WAY.PADS)), under: z.padsUnder - GAP, at: () => on.shows(LAYER.PADS) ? padsAt(level.pads) : null, stir: move => Pads.stir(level.pads, move), draw: paint => Pads.onDrawCrownLight(level.pads, paint) },
    thing(inst, NAME.STRIDERS, z.strider, until(WAY.STRIDERS), { at: () => on.shows(LAYER.STRIDERS) && spotOf(pick(inst, NAME.STRIDERS, level.striders, isStriderUp), NAME.STRIDERS, inPlace), draw: strider => Strider.onDraw(strider, level.drawView) }),
    { ...thing(inst, NAME.TRUMPET, z.trumpet, until(WAY.BANK), { at: () => on.shows(LAYER.TRUMPET) && !level.inTrumpet && (on.isOnLake() || isPicked(inst, NAME.TRUMPET)) && spotOf(level.trumpet, NAME.TRUMPET, trumpetSpot), draw: trumpet => Trumpet.onDraw(trumpet, level.drawView, level.trumpetDraw) }), where: () => trumpetSpot(level.trumpet) },
    { ...thing(inst, NAME.POOL, z.pool, until(WAY.CORRIDOR), { at: () => spotOf(level.pool, NAME.POOL, poolSpot) }), prepare: null, draw: drawNothing, glow: poolGlow(level.pool), drawLine: paint => drawPoolLine(level, paint) },
    thing(inst, NAME.SLUG, z.slug, () => on.way() >= WAY.CORRIDOR || on.isGuardBlind(), { at: () => on.shows(LAYER.SLUG) && (isPicked(inst, NAME.SLUG) || on.fliesInSightOf(slugSpot(level.slug))) && spotOf(level.slug, NAME.SLUG, slugSpot), draw: slug => Slug.onDraw(slug, level.drawView) }),
    ...HERD.map(i => thing(inst, NAME.HERD, z.louse, () => on.way() >= WAY.DEPTHS || !level.eco.lice.some(isHerdLouse), { key: NAME.HERD + i, at: () => spotOf(herdLouse(inst, i), NAME.HERD, inPlace), draw: louse => Eco.drawLouse(level.eco, louse, level.drawView) })),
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
 * @param {string} key - Which (NAME; of several winking together: with its place among them)
 * @param {Object} body - The one about to be drawn
 * @returns {boolean} Whether it does: the transform is to be popped after
 */
export function beginStir(inst, key, body) {
  const move = inst?.moves[key]
  if (!move || inst.picked[key] !== body || (move.wide === 1 && move.tall === 1)) return false
  const { k } = inst
  const { x, y } = move.foot
  k.pushTransform()
  k.pushTranslate(k.vec2(x, y))
  k.pushScale(k.vec2(move.wide, move.tall))
  k.pushTranslate(k.vec2(-x, -y))
  return true
}

/**
 * The same for a woodlouse: the one at the corridor's left end, or one of the herd.
 * @param {Object|null} inst - Things inst
 * @param {Object} louse - The one about to be drawn
 * @returns {boolean} Whether it does: the transform is to be popped after
 */
export function beginLouseStir(inst, louse) {
  return beginStir(inst, NAME.LOUSE, louse) || HERD.some(i => beginStir(inst, NAME.HERD + i, louse))
}
function base(inst, name, z, isDone) {
  return { name, under: z - GAP, over: z + GAP, isDone, way: Halo.WAY.STANDS, near: NEAR[name] }
}
//
// One whose picture is kept in a layer: `at` gives its spot ({x, y, r, foot, body: which one it is, half: its half width, where it is not r}); `key`: its own among
// several of its name.
//
function thing(inst, name, z, isDone, { at, draw, key = name }) {
  return {
    ...base(inst, name, z, isDone),
    at: () => keepSpot(inst, key, at()),
    stir: move => (inst.moves[key] = move),
    prepare: () => keepPicture(inst, key, draw),
    draw: paint => FadeLayer.layKept(inst.k, paint)
  }
}
function keepSpot(inst, key, spot) {
  if (!spot || !isInView(inst.level.drawView, spot)) return null
  inst.picked[key] = spot.body
  inst.spots[key] = spot
  inst.moves[key] && (inst.moves[key].foot = spot.foot)
  return spot
}
function isInView({ left, right, top, bottom }, { x, y }) {
  return x > left && x < right && y > top && y < bottom
}
function keepPicture(inst, key, draw) {
  const { x, y, r, body, half = r } = inst.spots[key]
  Object.assign(inst.box, { x: x - half - PAD, y: y - r - PAD, w: (half + PAD) * 2, h: (r + PAD) * 2 })
  FadeLayer.keep(inst.k, inst.box, () => drawStirred(inst, key, body, draw))
}
function drawStirred(inst, key, body, draw) {
  const stirs = beginStir(inst, key, body)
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
//
// The herd's woodlouse of a place: those in view nearest the hero as they began to wink.
//
function herdLouse(inst, i) {
  const { on, level } = inst
  if (!on.areShootersDry() || !on.shows(Layers.LAYER.LOUSE)) return null
  i === 0 && !isPicked(inst, NAME.HERD) && gatherHerd(inst, level.heroInst?.character?.pos)
  return inst.herd[i] && isHerdLouse(inst.herd[i]) ? inst.herd[i] : null
}
function gatherHerd(inst, hero) {
  const { eco, drawView } = inst.level
  const away = louse => Math.abs(louse.x - hero.x)
  inst.herd = hero ? eco.lice.filter(louse => isHerdLouse(louse) && isInView(drawView, louse)).sort((a, b) => away(a) - away(b)).slice(0, HERD.length) : []
}
function isHerdLouse(louse) {
  const [left, right] = Layout.THORN_SHOOTERS
  return Woodlouse.isAbout(louse) && !louse.coiled && louse.x > left.x && louse.x < right.x && louse.y < CORRIDOR_LOW
}
function isPicked({ level }, name) {
  return Halo.isWinking(level.halo, name)
}
function spotOf(body, name, at) {
  if (!body) return null
  const { x, y, foot, half } = at(body)
  return { x, y, r: R[name], half, foot: foot ?? { x, y: y + R[name] / 2 }, body }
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
  return { x: x1 + POOL_IN, y: level }
}
function poolGlow({ x1, x2, level }) {
  return { x: (x1 + x2) / 2, y: level, w: (x2 - x1) * POOL_GLOW.wide, h: POOL_GLOW.tall }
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
// The pool lies in the soil, its water seen through: its outline alone, a thin line.
//
function drawPoolLine({ k, pool }, paint) {
  k.drawLines({ pts: Pool.outlineOf(pool), width: POOL_LINE, join: 'round', ...paint })
}
