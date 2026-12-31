import { CFG } from '../../../cfg.js'
import * as Hero from '../../../components/hero.js'
import * as Ants from './ants.js'
import * as AntPlace from '../utils/forest-ant-place.js'
import * as Picture from '../utils/forest-anthill-picture.js'
import * as Plan from '../utils/forest-anthill-plan.js'
//
// The ants' home: a mound of earth on the ground and the nest under it, cut open in the
// soil (utils/forest-anthill-plan.js: its passages and chambers, -picture.js: its look). The ants go in
// and out by the mound's holes, down its passages and about its chambers (antPlaces, for
// components/ants.js), some of them never leaving it. The queen lies in the deepest chamber,
// breathing, moving a little now and then.
//
const HELD_CLEAR = 6
//
// The ants there at first: on the mound, in a passage, in a chamber by what it holds — and
// how many of these never leave the nest.
//
const ANTS = {
  mound: 3,
  passage: 1,
  [Plan.HOLDS.SEEDS]: 3,
  [Plan.HOLDS.FOOD]: 3,
  [Plan.HOLDS.LEAVES]: 4,
  [Plan.HOLDS.COCOONS]: 4,
  [Plan.HOLDS.EGGS]: 3,
  [Plan.HOLDS.QUEEN]: 5,
  [Plan.HOLDS.NOTHING]: 1
}
const DWELL_SHARE = 0.7
//
// How readily they go on: off the mound, along a passage, out of a chamber.
//
const LEAD = { mound: 0.4, passage: 0.85, chamber: 0.22 }
//
// What is carried from chamber to chamber, and what is brought from outside.
//
const GIVES = { [Plan.HOLDS.EGGS]: Ants.LOAD.EGG, [Plan.HOLDS.QUEEN]: Ants.LOAD.EGG }
const TAKES = { [Plan.HOLDS.COCOONS]: [Ants.LOAD.EGG], [Plan.HOLDS.EGGS]: [Ants.LOAD.EGG], [Plan.HOLDS.SEEDS]: [Ants.LOAD.SEED, Ants.LOAD.CRUMB], [Plan.HOLDS.LEAVES]: [Ants.LOAD.LEAF, Ants.LOAD.NEEDLE] }
//
// The ants keep this far off a passage's walls and a chamber's; they walk on its floor, up to so
// far over it by its height.
//
const WALL_GAP = 2
const CHAMBER_GAP = { side: 12, floor: 1.5 }
const CHAMBER_UP = 0.3
const CHAMBER_STEP = 8
//
// A new ant starts this far down the main shaft, under the mound.
//
const BIRTH_AT = 0.06
//
// The ants' paths over the mound, one by every hole of it: from the ground on one side to
// the ground on the other, a point every TRAIL.step px, so far inside the mound's edge.
//
const TRAIL = { step: 7, inset: 4, half: 1.6 }
//
// Where the queen lies (px from her chamber's middle on its floor); she breathes by so much of
// her length and stirs by so much (rad).
//
const QUEEN_AT = { x: -16, y: -6 }
const BREATH = { by: 0.025, pace: 1.7 }
const STIR = { by: 0.045, pace: 0.43 }
const RAD_TO_DEG = 180 / Math.PI
//
// The hero climbs the mound. What he stands on is one unseen flat slab as wide as the mound, kept as high as the
// mound is under his middle, SINK px into its crumbs; its feet's own places are on the slope (raycast).
// Along the slope he goes as fast as on the flat, so less far across: that is worked out over SLOPE px either side of
// him. A move of over LEAP px a frame is a comeback, no step. He is up on it where it is over CLIMBED px high.
//
const SLAB_TALL = 24
const SINK = 2
const SLOPE = 7
const LEAP = 40
const CLIMBED = 12

/**
 * Loads and bakes its pictures (create after it; without them it is there unseen).
 * @param {Object} k - Kaplay instance
 * @returns {Promise<Object|null>} Null if the picture failed to load
 */
export function load(k) {
  return Picture.load(k)
}

/**
 * Creates the anthill.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - World X of its mound's middle
 * @param {number} cfg.groundY - World Y of the ground's line
 * @param {number} cfg.z - Draw z of the nest in the soil
 * @param {number} cfg.moundZ - Draw z of the mound
 * @param {(x: number) => number} [cfg.floorAt] - World Y of what the hero stands on by it, at a world X (none: no hero climbs it)
 * @returns {Object} Anthill inst
 */
export function create({ k, x, groundY, z, moundZ, floorAt = null }) {
  const picture = Picture.get(k)
  const inst = { k, x, groundY, z, moundZ, floorAt, slab: floorAt && addSlab(k, x, floorAt(x)), heroX: x, time: 0, isHidden: false, picture, queenAt: k.vec2(0, 0), queenScale: k.vec2(1, 1), objs: [] }
  if (!picture) return inst
  inst.objs = [
    k.add([k.z(z), { draw: () => onDrawNest(inst) }]),
    k.add([k.z(moundZ), { draw: () => drawPicture(inst, inst.picture.mound) }])
  ]
  return inst
}

/**
 * Runs the queen's breath on.
 * @param {Object} inst - Anthill inst
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, dt) {
  inst.time += dt
}

/**
 * Bears the hero on the mound; before the frame's physics.
 * @param {Object} inst - Anthill inst
 * @param {Object|null} char - Hero character (null: none to bear)
 */
export function bear(inst, char) {
  if (!inst?.slab || !char?.pos) return
  const { slab, floorAt } = inst
  const moved = char.pos.x - inst.heroX
  const isOn = heightUnder(inst, char.pos.x) > 0 && Math.abs(char.pos.y + Hero.HERO_FEET_OFFSET_Y - slab.pos.y) < SLOPE && char.isGrounded?.()
  isOn && moved !== 0 && Math.abs(moved) < LEAP && char.moveBy(moved * (slopeShare(inst, char.pos.x) - 1), 0)
  inst.heroX = char.pos.x
  const high = heightUnder(inst, char.pos.x)
  const y = floorAt(char.pos.x) - high
  slab.pos.y !== y && (slab.pos.y = y)
  //
  // Come down inside the mound (a jump into its side, a comeback in it), he is put up on it.
  //
  const deep = char.pos.y + Hero.HERO_FEET_OFFSET_Y - y
  high > 0 && deep > SLOPE && deep <= Plan.MOUND.high && char.moveBy(0, -deep)
}

/**
 * The mound's surface under a point, for the hero's feet.
 * @param {Object|null} inst - Anthill inst
 * @param {number} x - World X
 * @param {number} fromY - From here
 * @param {number} depth - So far down
 * @returns {number|null} World Y, null: no mound there
 */
export function raycast(inst, x, fromY, depth) {
  const high = inst ? heightUnder(inst, x) : 0
  const y = high > 0 ? inst.floorAt(x) - high : null
  return y === null || y < fromY || y > fromY + depth ? null : y
}

/**
 * Whether a world X is well up the mound.
 * @param {Object|null} inst - Anthill inst
 * @param {number} x - World X
 * @returns {boolean}
 */
export function isUpMound(inst, x) {
  return Boolean(inst) && !inst.isHidden && Plan.heightAt(x - inst.x) > CLIMBED
}

/**
 * Hides or shows it; hidden, it does not bear the hero, nor do its ants show.
 * @param {Object} inst - Anthill inst
 * @param {boolean} hidden
 */
export function setHidden(inst, hidden) {
  inst.isHidden = hidden
  inst.objs.forEach(obj => (obj.hidden = hidden))
}

/**
 * The ground its mound stands on: nothing else may stand there.
 * @param {number} x - World X of its mound's middle
 * @returns {{x1: number, x2: number}} World X span
 */
export function clearSpan(x) {
  return { x1: x - Plan.MOUND.half - HELD_CLEAR, x2: x + Plan.MOUND.half + HELD_CLEAR }
}

/**
 * The nest as a layer the stalk-eyes' roots keep clear of (forest-chain-buoy.js clearRoots).
 * @param {Object} inst - Anthill inst
 * @returns {{sprite: string, x: number, y: number, density: number}|null} Null: no picture
 */
export function nestLayer({ x, groundY, picture }) {
  return picture && { sprite: picture.nest.sprite, x: x + picture.nest.x, y: groundY + picture.nest.y, density: Picture.DENSITY }
}

/**
 * What of it the ants crawl over: the mound, the passages and the chambers, all joined.
 * @param {Object} inst - Anthill inst
 * @param {number} over - How far over it the ants are drawn (z)
 * @returns {Array<Object>} Places (forest-ant-place.js)
 */
export function antPlaces(inst, over) {
  const trails = Plan.HOLES.map(hole => trailPlace(inst, hole, over))
  const chambers = Plan.CHAMBERS.map(chamber => chamberPlace(inst, chamber, over))
  const passages = Plan.LINES.map(passage => passagePlace(inst, passage, over))
  passages.forEach((passage, i) => {
    const { line, to } = Plan.LINES[i]
    AntPlace.link(chambers[to], passage, 1)
    if (line[0].y < 0) AntPlace.link(trails[Plan.HOLES.findIndex(({ x }) => x === line[0].x)], passage)
    else joinPassage(passage, passages, chambers, i)
  })
  passages[0].birth = BIRTH_AT
  const places = [...trails, ...passages, ...chambers]
  const isShown = () => !inst.isHidden
  places.forEach(place => (place.isShown = isShown))
  return places
}
function addSlab(k, x, floorY) {
  const { half } = Plan.MOUND
  const slab = k.add([k.rect(half * 2, SLAB_TALL), k.pos(x - half, floorY), k.anchor('topleft'), k.area(), k.body({ isStatic: true }), k.opacity(0), CFG.game.platformName])
  slab.hidden = true
  return slab
}
function heightUnder({ x: middle, isHidden }, x) {
  return isHidden ? 0 : Math.max(0, Plan.heightAt(x - middle) - SINK)
}
//
// How far across a step on the slope goes, as a share of its length.
//
function slopeShare(inst, x) {
  const rise = heightUnder(inst, x + SLOPE) - heightUnder(inst, x - SLOPE)
  return SLOPE * 2 / Math.hypot(SLOPE * 2, rise)
}
//
// A side passage starts on the main shaft, or in the chamber its first point lies in.
//
function joinPassage(passage, passages, chambers, i) {
  const { x, y } = Plan.LINES[i].line[0]
  const from = Plan.CHAMBERS.findIndex(chamber => Math.abs(x - chamber.x) < chamber.w / 2 && y <= chamber.y && y > chamber.y - chamber.h)
  AntPlace.link(from >= 0 ? chambers[from] : passages[0], passage)
}
//
// Over the mound by a hole: as the mound's own slope runs, as much lower as the hole lies.
//
function trailPlace({ x, groundY, moundZ }, hole, over) {
  const share = -hole.y / Plan.heightAt(hole.x)
  const reach = Plan.MOUND.half - TRAIL.inset
  const slope = Array.from({ length: reach * 2 + 1 }, (_, i) => ({ x: i - reach, y: -Plan.heightAt(i - reach) * share }))
  return AntPlace.onLine({ line: AntPlace.evenly(slope, TRAIL.step), half: [TRAIL.half], from: { x, y: groundY }, z: moundZ + over, ants: ANTS.mound, isAcross: true, lead: LEAD.mound })
}
//
// A passage's ants do not show while they are inside the mound.
//
function passagePlace({ x, groundY, z }, { line, half }, over) {
  return AntPlace.onLine({ line, half: [half - WALL_GAP], from: { x, y: groundY }, z: z + over, ants: ANTS.passage, isAloft: true, isNest: true, lead: LEAD.passage, showsUnder: groundY })
}
function chamberPlace({ x, groundY, z }, { holds, x: cx, y, w, h }, over) {
  const half = w / 2 - CHAMBER_GAP.side
  const up = h * CHAMBER_UP / 2
  const floorY = groundY + y - CHAMBER_GAP.floor - up
  const line = AntPlace.evenly([{ x: x + cx - half, y: floorY }, { x: x + cx + half, y: floorY }], CHAMBER_STEP)
  const ants = ANTS[holds]
  return AntPlace.onLine({ line, half: [up], z: z + over, ants, dwellers: Math.round(ants * DWELL_SHARE), isAloft: true, isNest: true, lead: LEAD.chamber, gives: GIVES[holds], takes: TAKES[holds] })
}
function onDrawNest(inst) {
  drawPicture(inst, inst.picture.nest)
  drawQueen(inst)
}
function drawPicture({ k, x, groundY }, { sprite, x: dx, y: dy, w, h }) {
  k.drawSprite({ sprite, pos: k.vec2(x + dx, groundY + dy), width: w, height: h })
}
function drawQueen({ k, x, groundY, time, picture: { queen }, queenAt, queenScale }) {
  const chamber = Plan.CHAMBERS.find(({ holds }) => holds === Plan.HOLDS.QUEEN)
  queenAt.x = x + chamber.x + QUEEN_AT.x
  queenAt.y = groundY + chamber.y + QUEEN_AT.y
  queenScale.x = queen.w * (1 + Math.sin(time * BREATH.pace) * BREATH.by)
  k.drawSprite({ sprite: queen.sprite, pos: queenAt, width: queenScale.x, height: queen.h, anchor: 'center', angle: Math.sin(time * STIR.pace) * STIR.by * RAD_TO_DEG })
}
