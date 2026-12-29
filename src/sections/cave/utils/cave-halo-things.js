import * as BakeCache from '../../../utils/bake-cache.js'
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
import * as Habitat from './cave-habitat.js'
import * as Pool from './cave-pool.js'
import * as Layers from './cave-layers.js'
import * as Layout from './cave-layout.js'
//
// What winks at the hero in the cave (halo.js), each once, in the order he comes to it, as
// flatline has laid it down: the runners by the way in, on its walls and on the ground left of the lake, all together, which may run up to the lurker's jaws; the pad
// plant's leaves on the lake; the striders, all together; the trumpeter, while he stands on those leaves (or already rides a strider); the muddy
// pool; the slug on its prong, while the flies carry him in sight of it; the woodlice between the thorn
// shooters all together, once he has had those shoot each other; those at the corridor's left end all together, before the way down; the whole
// burrow right of the red eye (its hollow as painted: a mask of its outline, baked once a live k). What he is past already is done with: WAY is how far he has ever come (kept with
// the game's progress, gone as the level is started over). It may wink but once he has come NEAR px to it and sees it.
//
// The animals are drawn of many parts, each with its own turn: as one winks, its picture is kept in a
// layer (FadeLayer.keep, PAD px round it) and that is laid as its outline and its warmth.
// Those that wink together are a pack: at most PACK of a name, the ones nearest the hero as they
// began to wink, each with a light of its own.
//
export const WAY = { START: 0, SHORE: 1, PADS: 2, STRIDERS: 3, BANK: 4, CORRIDOR: 5, DEPTHS: 6, PIT: 7 }
export const NAME = { RUNNER: 'runner', PADS: 'pads', STRIDERS: 'striders', TRUMPET: 'trumpeter', POOL: 'pool', SLUG: 'slug', HERD: 'herd', LOUSE: 'louse', BURROW: 'burrow' }
const NEAR = { runner: 330, pads: 460, striders: 420, trumpeter: 620, pool: 280, slug: 420, herd: 760, louse: 300, burrow: 260 }
const R = { runner: 17, pads: 34, striders: 24, trumpeter: 62, pool: 58, slug: 30, herd: 17, louse: 17, burrow: 56 }
const NOT_IN = -1
const PAD = 24
const GAP = 0.004
const SHORE_X = 600
const LOUSE_XS = { from: 456, to: 760 }
const CORRIDOR_LOW = 2100
const PACK = { runner: 10, striders: 3, herd: 10, louse: 10 }
const POOL_IN = 78
const POOL_LINE = 1.5
const TRUMPET_UP = 30
const MOUTH_DOWN = 16
const HOLLOW = 'cave0-pit-hollow-v1'
const HOLLOW_STEP = 2
const hollowFor = new WeakSet()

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
  const inst = { level, k: level.k, on, picked: {}, mouth: null, hollow: null, moves: {}, spots: {}, packs: {}, box: { x: 0, y: 0, w: 0, h: 0 } }
  inst.hollow = bakeHollow(inst.k, pitMouth(inst))
  const until = way => () => on.way() >= way
  const { LAYER } = Layers
  inst.list = [
    ...pack(inst, NAME.RUNNER, z.runner, until(WAY.SHORE), { list: () => on.shows(LAYER.RUNNERS) && level.runners, isFit: isRunnerIn, at: runnerSpot, draw: runner => Runner.onDraw(runner, level.drawView) }),
    { ...base(inst, NAME.PADS, z.pads, until(WAY.PADS)), under: z.padsUnder - GAP, at: () => on.shows(LAYER.PADS) ? padsAt(level.pads) : null, stir: move => Pads.stir(level.pads, move), draw: paint => Pads.onDrawCrownLight(level.pads, paint) },
    ...pack(inst, NAME.STRIDERS, z.strider, until(WAY.STRIDERS), { list: () => on.shows(LAYER.STRIDERS) && level.striders, isFit: isStriderUp, at: inPlace, draw: strider => Strider.onDraw(strider, level.drawView) }),
    { ...thing(inst, NAME.TRUMPET, z.trumpet, until(WAY.BANK), { at: () => on.shows(LAYER.TRUMPET) && !level.inTrumpet && (on.isOnLake() || isPicked(inst, NAME.TRUMPET)) && spotOf(level.trumpet, NAME.TRUMPET, trumpetSpot), draw: trumpet => Trumpet.onDraw(trumpet, level.drawView, level.trumpetDraw) }), where: () => trumpetSpot(level.trumpet) },
    { ...thing(inst, NAME.POOL, z.pool, until(WAY.CORRIDOR), { at: () => spotOf(level.pool, NAME.POOL, poolSpot) }), prepare: slot => keepShape(inst, Pool.outlineOf(level.pool), slot), draw: drawNothing, isHollow: true, drawLine: paint => drawPoolLine(level, paint) },
    thing(inst, NAME.SLUG, z.slug, () => on.way() >= WAY.CORRIDOR || on.isGuardBlind(), { at: () => on.shows(LAYER.SLUG) && (isPicked(inst, NAME.SLUG) || on.fliesInSightOf(slugSpot(level.slug))) && spotOf(level.slug, NAME.SLUG, slugSpot), draw: slug => Slug.onDraw(slug, level.drawView) }),
    ...pack(inst, NAME.HERD, z.louse, () => on.way() >= WAY.DEPTHS || !level.eco.lice.some(isHerdLouse), { list: () => on.areShootersDry() && on.shows(LAYER.LOUSE) && level.eco.lice, isFit: isHerdLouse, at: inPlace, draw: louse => Eco.drawLouse(level.eco, louse, level.drawView) }),
    ...pack(inst, NAME.LOUSE, z.louse, until(WAY.DEPTHS), { list: () => on.shows(LAYER.LOUSE) && level.eco.lice, isFit: isLouseByShaft, at: inPlace, draw: louse => Eco.drawLouse(level.eco, louse, level.drawView) }),
    { ...thing(inst, NAME.BURROW, z.burrow, until(WAY.PIT), { at: () => spotOf(pitMouth(inst), NAME.BURROW, burrowSpot) }), prepare: slot => keepHollow(inst, slot), draw: drawNothing, isHollow: true }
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
  return beginMove(inst, keyOf(inst, name, body), body)
}

/**
 * The same for a woodlouse: one at the corridor's left end, or one of the herd.
 * @param {Object|null} inst - Things inst
 * @param {Object} louse - The one about to be drawn
 * @returns {boolean} Whether it does: the transform is to be popped after
 */
export function beginLouseStir(inst, louse) {
  return beginStir(inst, NAME.LOUSE, louse) || beginStir(inst, NAME.HERD, louse)
}
function beginMove(inst, key, body) {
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
//
// What one goes by here: its name, one of a pack with its place in it.
//
function keyOf(inst, name, body) {
  const place = inst?.packs[name]?.indexOf(body) ?? NOT_IN
  return place === NOT_IN ? name : name + place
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
    prepare: slot => keepPicture(inst, key, draw, slot),
    draw: (paint, slot) => FadeLayer.layKept(inst.k, paint, slot)
  }
}
//
// Several of a kind that wink together (`list`: all of them now, or false; `isFit`: whether one may).
//
function pack(inst, name, z, isDone, { list, isFit, at, draw }) {
  return Array.from({ length: PACK[name] }, (_, i) => thing(inst, name, z, isDone, { key: name + i, at: () => spotOf(packed(inst, name, i, list(), isFit), name, at), draw }))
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
function keepPicture(inst, key, draw, slot) {
  const { x, y, r, body, half = r } = inst.spots[key]
  Object.assign(inst.box, { x: x - half - PAD, y: y - r - PAD, w: (half + PAD) * 2, h: (r + PAD) * 2 })
  FadeLayer.keep(inst.k, inst.box, () => drawStirred(inst, key, body, draw), slot)
}
//
// The picture of a hollow in the soil: its outline (world points: one side of it on, the other back)
// filled by a strip between its sides (the engine's own triangulate now and then gives none).
//
function keepShape({ k, box }, pts, slot) {
  const xs = pts.map(({ x }) => x)
  const ys = pts.map(({ y }) => y)
  const x = Math.min(...xs) - PAD
  const y = Math.min(...ys) - PAD
  Object.assign(box, { x, y, w: Math.max(...xs) + PAD - x, h: Math.max(...ys) + PAD - y })
  FadeLayer.keep(k, box, () => k.drawPolygon({ pts, indices: stripOf(pts.length) }), slot)
}
function stripOf(count) {
  return Array.from({ length: Math.floor(count / 2) - 1 }, (_, i) => [i, i + 1, count - 1 - i, i + 1, count - 2 - i, count - 1 - i]).flat()
}
function drawStirred(inst, key, body, draw) {
  const stirs = beginMove(inst, key, body)
  draw(body)
  stirs && inst.k.popTransform()
}
//
// The one of a pack at a place in it: chosen anew till they wink.
//
function packed(inst, name, i, list, isFit) {
  if (!list) return null
  i === 0 && !isPicked(inst, name) && gather(inst, name, list, isFit)
  const one = inst.packs[name]?.[i]
  return one && list.includes(one) && isFit(one) ? one : null
}
function gather(inst, name, list, isFit) {
  const { level, packs } = inst
  const hero = level.heroInst?.character?.pos
  packs[name] = hero ? list.filter(isFit).sort((a, b) => farFrom(hero, a) - farFrom(hero, b)).slice(0, PACK[name]) : []
}
function farFrom(hero, one) {
  const { x, y } = one.pos ?? one
  return Math.hypot(x - hero.x, y - hero.y)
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
  return Runner.isAbout(runner) && Runner.isOfHall(runner) && !runner.coiled && runner.pos.x < Layout.LAKE_X1 && runner.pos.y < Layout.LAKE_SURFACE_Y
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
  return y === null ? null : { x, y, r: R.pads, half: (x2 - x1) / 2 }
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
function burrowSpot({ x, y }) {
  return { x, y: y + MOUTH_DOWN, foot: { x, y } }
}
function pitMouth(inst) {
  return (inst.mouth ??= Burrow.get().holes.find(hole => hole.x === Layout.PIT.mouth))
}
//
// The picture of the whole burrow: its hollow's mask, where it lies.
//
function keepHollow({ k, box, hollow }, slot) {
  Object.assign(box, { x: hollow.x - PAD, y: hollow.y - PAD, w: hollow.w + PAD * 2, h: hollow.h + PAD * 2 })
  FadeLayer.keep(k, box, () => k.drawSprite({ sprite: HOLLOW, pos: hollow.pos }), slot)
}
//
// The burrow's hollow as a mask: its painted outline (world points, closed: all its ways and its
// chamber) filled (only its alpha is looked at: the canvas's own ink does) and cut off at its floor's
// top (the outline stands a little over the ground at the mouth: its light came up as a notch in the
// air), a sprite of its own, once a live k. Where it lies is given back.
//
function bakeHollow(k, { art, floor }) {
  const xs = art.ring.map(({ x }) => x)
  const ys = art.ring.map(({ y }) => y)
  const x = Math.floor(Math.min(...xs))
  const y = Math.floor(Math.min(...ys))
  const at = { x, y, w: Math.ceil(Math.max(...xs)) - x, h: Math.ceil(Math.max(...ys)) - y, pos: k.vec2(x, y) }
  if (hollowFor.has(k)) return at
  const canvas = document.createElement('canvas')
  canvas.width = at.w
  canvas.height = at.h
  const ctx = canvas.getContext('2d')
  ctx.translate(-x, -y)
  ctx.beginPath()
  art.ring.forEach(point => ctx.lineTo(point.x, point.y))
  ctx.closePath()
  ctx.fill()
  const ground = Habitat.get()[floor]
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.moveTo(x, y)
  for (let px = x; px <= x + at.w + HOLLOW_STEP; px += HOLLOW_STEP) ctx.lineTo(px, Habitat.topY(ground, px))
  ctx.lineTo(x + at.w + HOLLOW_STEP, y)
  ctx.closePath()
  ctx.fill()
  k.loadSprite(HOLLOW, canvas, { singular: true })
  BakeCache.freeCanvas(canvas)
  hollowFor.add(k)
  return at
}
//
// The burrow is painted in the soil: only the light comes up round it.
//
function drawNothing() {}
//
// The pool lies in the soil, its water seen through: its outline alone, a thin line.
//
function drawPoolLine({ k, pool }, paint) {
  k.drawLines({ pts: Pool.outlineOf(pool), width: POOL_LINE, join: 'round', ...paint })
}
