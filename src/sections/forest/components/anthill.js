import * as Ants from './ants.js'
import * as AntPlace from '../utils/forest-ant-place.js'
import * as Picture from '../utils/forest-anthill-picture.js'
import * as Mound from '../utils/forest-anthill-mound.js'
import * as Plan from '../utils/forest-anthill-plan.js'
//
// The ants' home: a mound of dry needles on the ground and the nest under it, cut open in the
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
  mound: 6,
  passage: 1,
  [Plan.HOLDS.SEEDS]: 3,
  [Plan.HOLDS.REST]: 3,
  [Plan.HOLDS.COCOONS]: 3,
  [Plan.HOLDS.GRUBS]: 4,
  [Plan.HOLDS.EGGS]: 3,
  [Plan.HOLDS.QUEEN]: 5,
  [Plan.HOLDS.RUBBISH]: 1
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
const TAKES = { [Plan.HOLDS.GRUBS]: Ants.LOAD.EGG, [Plan.HOLDS.EGGS]: Ants.LOAD.EGG, [Plan.HOLDS.SEEDS]: Ants.LOAD.SEED }
//
// The ants keep this far off a passage's walls, a chamber's walls and floor (px).
//
const WALL_GAP = 2
const CHAMBER_GAP = { side: 12, floor: 1.5 }
const CHAMBER_UP = 0.5
//
// A new ant starts this far down the main shaft, under the mound.
//
const BIRTH_AT = 0.06
//
// The mound's rows, at these heights (px over the ground's line), inside its edge.
//
const MOUND_ROWS = [44, 32, 21, 11, 2]
const MOUND_INSET = 5
//
// Where the queen lies (px from her chamber's middle on its floor); she breathes by so much of
// her length and stirs by so much (rad).
//
const QUEEN_AT = { x: -9, y: -7 }
const BREATH = { by: 0.025, pace: 1.7 }
const STIR = { by: 0.045, pace: 0.43 }
const RAD_TO_DEG = 180 / Math.PI

/**
 * Creates the anthill.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - World X of its mound's middle
 * @param {number} cfg.groundY - World Y of the ground's line
 * @param {number} cfg.z - Draw z of the nest in the soil
 * @param {number} cfg.moundZ - Draw z of the mound
 * @returns {Object} Anthill inst
 */
export function create({ k, x, groundY, z, moundZ }) {
  const inst = { k, x, groundY, z, moundZ, time: 0, picture: Picture.load(k), queenAt: k.vec2(0, 0), queenScale: k.vec2(1, 1), objs: [] }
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
 * Hides or shows it.
 * @param {Object} inst - Anthill inst
 * @param {boolean} hidden
 */
export function setHidden(inst, hidden) {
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
 * @returns {{sprite: string, x: number, y: number, density: number}}
 */
export function nestLayer({ x, groundY, picture: { nest } }) {
  return { sprite: nest.sprite, x: x + nest.x, y: groundY + nest.y, density: Picture.DENSITY }
}

/**
 * What of it the ants crawl over: the mound, the passages and the chambers, all joined.
 * @param {Object} inst - Anthill inst
 * @param {number} over - How far over it the ants are drawn (z)
 * @returns {Array<Object>} Places (forest-ant-place.js)
 */
export function antPlaces(inst, over) {
  const mound = moundPlace(inst, over)
  const chambers = Plan.CHAMBERS.map(chamber => chamberPlace(inst, chamber, over))
  const passages = Plan.LINES.map(passage => passagePlace(inst, passage, over))
  passages.forEach((passage, i) => {
    const { line, to } = Plan.LINES[i]
    AntPlace.link(passage, 1, chambers[to], 0)
    if (line[0].y < 0) AntPlace.link(passage, 0, mound, 0)
    else joinPassage(passage, passages, chambers, i)
  })
  passages[0].birth = BIRTH_AT
  return [mound, ...passages, ...chambers]
}
//
// A side passage starts on the main shaft, or in the chamber its first point lies in.
//
function joinPassage(passage, passages, chambers, i) {
  const { x, y } = Plan.LINES[i].line[0]
  const from = Plan.CHAMBERS.findIndex(chamber => Math.abs(x - chamber.x) < chamber.w / 2 && y <= chamber.y && y > chamber.y - chamber.h)
  if (from >= 0) AntPlace.link(passage, 0, chambers[from], 0)
  else AntPlace.graft(passages[0], passage)
}
function moundPlace({ x, groundY, moundZ }, over) {
  const rows = MOUND_ROWS.map(up => ({ y: groundY - up, ...moundSpan(x, up) }))
  return AntPlace.create({ rows, z: moundZ + over, ants: ANTS.mound, lead: LEAD.mound, takes: Ants.LOAD.NEEDLE })
}
//
// How far the mound reaches either way at a height.
//
function moundSpan(x, up) {
  let x1 = -Plan.MOUND.half
  let x2 = Plan.MOUND.half
  while (x1 < 0 && Mound.heightAt(x1) < up) x1++
  while (x2 > x1 && Mound.heightAt(x2) < up) x2--
  const inset = Math.min(MOUND_INSET, (x2 - x1) / 4)
  return { x1: x + x1 + inset, x2: x + x2 - inset }
}
//
// A passage's ants do not show while they are inside the mound.
//
function passagePlace({ x, groundY, z }, { line, half }, over) {
  return AntPlace.onLine({ line, half: [half - WALL_GAP], from: { x, y: groundY }, z: z + over, ants: ANTS.passage, isAloft: true, isNest: true, lead: LEAD.passage, showsUnder: groundY })
}
function chamberPlace({ x, groundY, z }, { holds, x: cx, y, w, h }, over) {
  const half = w / 2 - CHAMBER_GAP.side
  const rows = [
    { y: groundY + y - h * CHAMBER_UP, x1: x + cx - half * 0.8, x2: x + cx + half * 0.8 },
    { y: groundY + y - CHAMBER_GAP.floor, x1: x + cx - half, x2: x + cx + half }
  ]
  const ants = ANTS[holds]
  return AntPlace.create({ rows, z: z + over, ants, dwellers: Math.round(ants * DWELL_SHARE), isAloft: true, isNest: true, lead: LEAD.chamber, gives: GIVES[holds], takes: TAKES[holds] })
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
