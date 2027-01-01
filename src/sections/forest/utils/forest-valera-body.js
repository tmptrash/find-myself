import * as StripBundle from '../../../utils/strip-bundle.js'
import * as Coil from './forest-valera-coil.js'
import * as Rope from './forest-valera-rope.js'
import * as Turn from './forest-valera-turn.js'
import { DENSE, PLANT, SIZE, TAIL_STATIONS } from './forest-valera-picture.js'
import { along, flowing, measured, mix, pointAt, through } from '../../../utils/measured-way.js'

//
// Valera's body (components/valera.js): a small lizard with a dragonfly's four
// wings, its painted parts (forest-valera-picture.js) laid out anew each frame.
//
// Everything is worked out as if it faced right, in px from the spot it stands
// on (x forward, y down), then seen from the way it is turned and drawn SIZE
// times as large about that spot. In the air the body trails behind the neck as a
// rope does; on a perch it stands up on its hind legs. It goes over from one to the
// other by `stand` (0 … 1), and by `sleep` from standing to its sleeping slouch.
//
// It turns round by way of facing the viewer, in space: what goes forward is
// seen shorter by the cosine of its yaw, never thinner; its body and its head
// show the side then turned to the viewer (forest-valera-turn.js); its near and
// its far legs and wings, off the middle by ASIDE px (the feet and the wings'
// ends further yet: SPREAD of the wings' length as they beat, or folded), come
// out on either side of it and change places. A leg is before the body unless it
// is LEG_BEHIND into its far side, a wing behind it once it is WING_BEHIND out of
// the near one.
//
//
// HIPS: how high the hips are. The torso is a line from them to the neck, its
// slope (degrees up from forward) read off a row from the hips to the neck; on
// a branch, where the tail goes straight down, it rises straight from it.
// The torso and the tail lap over each other by LAP px at the hips.
//
const DEG = Math.PI / 180
const HALF = 0.5
const TAU = Math.PI * 2
const ASIDE = { hip: 3.5, knee: 6.5, foot: 6, shoulder: 3, elbow: 6, hand: 4, wing: 1.5 }
const SPREAD = { beat: 0.8, folded: 0.1, toes: 0.35 }
const LEG_BEHIND = 0.9
const WING_BEHIND = 1.2
const BONE_LEAST = 0.35
const HIPS = { stand: -17.5, sleep: -15 }
const TORSO = { stand: [58, 84, 92, 72], sleep: [56, 74, 58, 22], woodStand: [90, 92, 92, 72], woodSleep: [92, 84, 58, 22] }
const LAP = 2.5
const TORSO_STATIONS = 12
const BREATH_LIFT = 3
//
// The head's middle from the neck's end, and how the head is turned (rad): in
// the air it keeps HEAD_LEVEL of the body's pitch, asleep it nods.
//
const HEAD = { fly: [8, -3], stand: [5, -5], sleep: [8, 2] }
const HEAD_LEVEL = 0.4
const HEAD_NOD = 0.42
//
// The loose tail's slope (degrees down from backward), from the hips to the
// tip: standing on the ground (it lies along it), on a branch (it hangs). Round
// a branch it is laid by forest-valera-coil.js.
//
const TAIL = { ground: [58, 26, 4, -4, -14], wood: [70, 96, 88, 66, 30] }
const TAIL_LIFT = 3
//
// On a stone, which it cannot pierce, the tail lies along the stone by a way given for it, whichever way the body faces:
// a smooth line from the hips through its points, worked out in DRAPE.steps of it. Only its end stirs there, by DRAPE.stir px at the tip.
//
const DRAPE = { steps: 40, stir: 1.6 }
//
// In the air it is a rope drawn along by its neck (forest-valera-rope.js): the
// neck is NECK px before and over the spot (z: toward the viewer as it turns
// round), and it points up as steeply as the pose's `rise`. Over that a wave runs
// down it, as down a swimming snake, LONG px from crest to crest, PX px to either
// side from the neck to the tail's tip; lying or hanging on a perch, the tail
// stirs with it by BY degrees. Which way each place of it is turned follows the
// rope at EASE a second; where the rope hangs straight down it is the way the
// head is turned, with UPRIGHT to its weight. Standing, the hips turn round after
// the head, the tail's tip TURN_LATE s after it.
//
const NECK = { x: 14, y: -64, z: 26 }
const EASE = 14
const UPRIGHT = 0.75
const WAVE = { long: 125, by: 12, px: [0, 2.4, 4.8, 6.6, 8] }
const TURN_LATE = 0.24
const PAST = 64
const PAST_STEP = 1 / 120
//
// Standing, its torso sways the same way by SWAY degrees (asleep SWAY_ASLEEP),
// bends back or forward after its eyes (LEAN, degrees from the hips to the neck,
// for a look right up) and folds as it crouches (CROUCH, degrees, the hips down
// by CROUCH_LOW px). In the air its feet paddle PADDLE px in time with the wave.
//
const SWAY = 6
const SWAY_ASLEEP = 1.5
const SWAY_ALONG = 3.2
const LEAN = [0, 5, 15, 18]
const CROUCH = [-26, -4, 14, 6]
const CROUCH_LOW = 6
const PADDLE = 2
//
// On the ground the tail is thrown up over the back, its sharp end pointing
// straight down at the ground behind (RAISED: its slope, as TAIL's), and is run into the
// soil as a spear, over the first DIVE of the hold's growth. In the soil it goes
// in one round bend from the hips down: ENTRY is its
// slope (degrees down from backward) from the hips, where it goes on from the
// torso's, to where it is in, `long` px on, straight down there; always the same place of its picture (PLANT.cut)
// comes to lie there, and what is past it stands straight down in the ground. From
// then on its root grows on from it: as long and as straight as that spear at first
// (forest-valera-root.js), in its place.
//
// Where something stands before the soil (the island's stones), the tail
// is seen only SUNK px down: its root, behind them, goes on from there. Out of
// the ground it is seen whole again, however low it hangs.
//
const SUNK = 22
const ENTRY = { long: 56, slopes: [56, 38, 27, 25, 33, 46, 60, 75, 90] }
const ENTRY_WAY = entryWay()
export const DIVE = 0.45
const RAISED = [-78, -79, -64, -8, 61, 97, 90, 90]
//
// Come off a branch, the tail goes over from how it left the wood to how it trails in
// the air in FREED_SEC s.
//
const FREED_SEC = 0.35
//
// The legs, in the picture's order (near hind, near fore, far hind, far fore).
// A hind one hangs by the hips and reaches for a foot (px from the spot as it
// stands, from the hip as it flies), a fore one by the chest (CHEST of the torso
// from the hips) and reaches for a hand (px from there): standing, crying out,
// asleep, flying. `paw` is the way the paw points (degrees down from forward).
//
const CHEST = { at: 0.74, belly: 3 }
const LEGS = [
  { hind: true, hang: [2, 1], stand: [1, -2], fly: [-10, 6], paw: { ground: 10, wood: 34, fly: 150 } },
  { hind: false, hang: [0, 0], stand: [7, 8], cry: [10, -6], sleep: [5, 10], fly: [-2, 8], paw: { stand: 62, cry: -50, sleep: 84, fly: 130 } },
  { hind: true, hang: [5, 0], stand: [7, -3], fly: [-7, 8], paw: { ground: 10, wood: 34, fly: 142 } },
  { hind: false, hang: [3, -1], stand: [9, 5], cry: [11, -9], sleep: [7, 9], fly: [2, 8], paw: { stand: 52, cry: -62, sleep: 78, fly: 122 } }
]
const LEG_TILES = ['tile', 'fill']
const LEG_ORDER = [2, 3, 0, 1]
//
// The wings, in the picture's order (near fore, near hind, far fore, far hind):
// where on the torso each grows (`at` from the hips, `off` px from there), how
// far it stands off the back once folded (degrees; `sleep`: asleep), and the
// middle of its beat (degrees up from backward). Folded, all four are pressed to
// the back, one over another, seen narrower (FOLD.thin), their ends FOLD.over px
// clear of what it stands on, and shorter (FOLD.short), as they lie aslant. Beating it swings BEAT.by degrees either way of that,
// BEAT.hz times a second, the hind pair BEAT.lag of a beat after the fore one;
// swinging toward the viewer it is seen shorter (BEAT.least of its length).
// It is too fast for the eye: each is drawn GHOSTS times, BEAT.trail of a
// beat apart, each fainter.
//
const WINGS = [
  { at: 0.7, off: [0, 0], rest: 9, sleep: 5, beat: 62, lag: 0 },
  { at: 0.52, off: [0, 0], rest: 3, sleep: 1, beat: 40, lag: 1 },
  { at: 0.7, off: [3, -1], rest: 15, sleep: 10, beat: 74, lag: 0.12 },
  { at: 0.52, off: [3, -1], rest: 8, sleep: 5, beat: 50, lag: 1.12 }
]
const WING_ORDER = [3, 2, 1, 0]
const PAIR = 2
const BEAT = { hz: 13, by: 58, lag: 0.3, least: 0.62, trail: 0.13, lean: 0.55 }
const FOLD = { thin: 0.72, short: 0.76, over: -3 }
const GHOSTS = [0.62, 0.42, 0.26]
const FAR_WING_FAINT = 0.75
const FLICK_BY = 75
const WING_OUT = 0.34

/**
 * Creates the body.
 * @param {Object} k - Kaplay instance
 * @param {Object} look - Its baked parts (forest-valera-picture.js load)
 * @returns {Object} Body inst: `head` {x, y} the head's middle, `entry` where the tail goes into the soil (world, set by onUpdate): x, y, `lap` the points of the tail before it, each with its breadth `w`, `over` 1, or -1 with the tail turned over (it lies to the right)
 */
export function create(k, look) {
  const { tiles, hips, torso, tail } = look.body
  const strips = [
    { tiles, count: TAIL_STATIONS, from: hips, to: 0, isBackward: true },
    { tiles, count: TORSO_STATIONS, from: hips, to: 1 }
  ]
  return {
    k,
    look,
    strips: StripBundle.create(k, strips),
    coil: Coil.create(k, look.body),
    line: Array.from({ length: TAIL_STATIONS }, () => ({ x: 0, y: 0, w: 0, view: 0, flip: 1 })),
    torso: Array.from({ length: TORSO_STATIONS }, () => ({ x: 0, y: 0, slope: 0, yaw: 0, airYaw: 0 })),
    loose: Array.from({ length: TAIL_STATIONS }, () => ({ x: 0, y: 0, slope: 0, yaw: 0, airYaw: 0 })),
    rope: Rope.create(torso + tail),
    isRoped: false,
    floor: Infinity,
    at: { x: 0, y: 0, dx: 0, dy: 0, dz: 0 },
    wood: null,
    leaving: { isOn: false, x: 0, y: 0, side: 1, freed: 1, last: Array.from({ length: TAIL_STATIONS }, () => ({ x: 0, y: 0 })) },
    hang: null,
    drape: null,
    sunk: Infinity,
    pose: null,
    yaw: 0,
    tailYaw: 0,
    head: { x: 0, y: 0 },
    face: { x: 0, y: 0 },
    shift: k.vec2(0, 0),
    size: k.vec2(SIZE, SIZE),
    headTurn: 0,
    frame: null,
    entry: { x: 0, y: 0, over: 1, lap: Array.from({ length: PLANT.lap }, (_, i) => ({ x: 0, y: 0, w: SIZE * along(look.body.taper, 1 - (PLANT.cut - PLANT.lap + i) / (TAIL_STATIONS - 1)) })) },
    past: { yaw: new Float32Array(PAST), tailYaw: new Float32Array(PAST), at: 0, left: 0 },
    pos: k.vec2(0, 0),
    tile: { pts: [0, 1, 2, 3].map(() => k.vec2(0, 0)), uv: [0, 1, 2, 3].map(() => k.vec2(0, 0)), indices: [0, 1, 2, 1, 3, 2] }
  }
}

/**
 * It is about to hold on to a place: the wood or the ground its tail takes.
 * @param {Object} inst - Body inst
 * @param {Object|null} wood - The branch under it (the part of it behind it: forest-valera-coil.js behind; null: the ground)
 * @param {Array<[number, number]>|null} [drape=null] - It stands on a stone: the way its tail lies over that, world px from the spot
 * @param {boolean} [isBehind=false] - Its root goes down behind what it stands on
 */
export function settle(inst, wood, drape = null, isBehind = false) {
  inst.wood = wood
  inst.sunk = isBehind ? SUNK : Infinity
  inst.hang = wood ? TAIL.wood : null
  inst.drape = drape && drape.map(([x, y]) => ({ x: x / SIZE, y: y / SIZE }))
  Coil.settle(inst.coil, wood, HIPS.stand)
  inst.leaving.isOn = false
  inst.leaving.freed = 1
}

/**
 * Its tail begins to let go of the branch it sits on; flying up it draws the tail off
 * the wood after it.
 * @param {Object} inst - Body inst
 */
export function letGo(inst) {
  const { leaving, pose, torso } = inst
  leaving.isOn = true
  leaving.x = pose.x
  leaving.y = pose.y
  leaving.side = -flipOf(torso[0].yaw)
  Coil.letGo(inst.coil)
}

/**
 * It takes off: the ground its tail does not go under on the way.
 * @param {Object} inst - Body inst
 * @param {number} y - World Y (Infinity: there is none)
 */
export function setFloor(inst, y) {
  inst.floor = y
}

/**
 * Lays the whole body out for this frame.
 * @param {Object} inst - Body inst
 * @param {Object} pose - x, y (world, the spot it stands on or would), turn and tailTurn (-1 facing left … 1 right: the body, the tail), stand, sleep, cry, beat, flick, hold (each 0 … 1: standing up, asleep, crying out, wings beating, wings thrown up, the tail's hold on the place), slack (0 … 1, how far its tail has let go of the branch), aim (0 … 1, how far the tail is raised to stab), quiver (px, how far it trembles aside in the ground now), crouch (0 standing … 1 folded; a little under 0: stretched), pitch (rad, the head's nose up), rise (rad, how steeply the neck points up in the air), look (rad, the head's turn on a perch), lean (-1 bent forward … 1 back), breath (-1 … 1), wave (rad, where the wave down its body is), time (s)
 * @param {number} [dt=0] - Frame delta (s)
 */
export function onUpdate(inst, pose, dt = 0) {
  const isFirst = !inst.pose
  inst.pose = pose
  inst.yaw = Turn.yawOf(pose.turn)
  inst.tailYaw = Turn.yawOf(pose.tailTurn)
  isFirst ? fillPast(inst) : keepPast(inst, dt)
  layTorso(inst)
  layLoose(inst)
  layRope(inst, dt)
  drawTorso(inst)
  layTail(inst, dt)
  layHead(inst)
}

/**
 * How far the root has grown out of the tail's end in the soil.
 * @param {number} hold - 0 … 1 (see onUpdate)
 * @returns {number} 0 … 1
 */
export function rootGrown(hold) {
  return smooth((hold - DIVE) / (1 - DIVE))
}

/**
 * How much of the tail stands in the ground as it has just been run in.
 * @param {Object} inst - Body inst
 * @returns {number} World px
 */
export function spearLong({ look: { body } }) {
  return body.tail * (1 - PLANT.cut / (TAIL_STATIONS - 1)) * SIZE
}

/**
 * A place inside it on the way up from the soil through the planted tail and the
 * torso.
 * @param {Object} inst - Body inst
 * @param {number} up - Px of the body from the soil
 * @param {{x: number, y: number, nx: number, ny: number, w: number, seen: number}} out - Filled with the point (in the body's own space, that of onDraw's drawInside), the way across the body there, its breadth and how much of that is seen (0 … 1: none of a tail gone down behind the island's stones)
 * @returns {boolean} False past the neck
 */
export function placeUp(inst, up, out) {
  const { line, torso, pose, look: { body } } = inst
  const step = body.tail / (TAIL_STATIONS - 1)
  const at = PLANT.cut - up / step
  if (at > 0) {
    const i = Math.min(PLANT.cut - 1, Math.floor(at))
    out.w = along(body.taper, 1 - at / (TAIL_STATIONS - 1))
    out.seen = mix(line[i].w, line[i + 1].w, at - i) / body.thick
    placeBetween(out, line[i], line[i + 1], at - i, 0, 0)
    return true
  }
  const high = -at * step / body.torso * (TORSO_STATIONS - 1)
  if (high >= TORSO_STATIONS - 1) return false
  const i = Math.floor(high)
  out.w = body.taper.at(-1)
  out.seen = 1
  placeBetween(out, torso[i + 1], torso[i], 1 - high + i, pose.x, pose.y)
  return true
}

/**
 * How far it is from the soil up through the planted tail to the hips.
 * @param {Object} inst - Body inst
 * @returns {number} Px of the body
 */
export function plantedLong({ look: { body } }) {
  return body.tail * PLANT.cut / (TAIL_STATIONS - 1)
}

/**
 * Draws it: the wings and legs behind it, the tail and the torso, the wings and
 * legs before them, the head.
 * @param {Object} inst - Body inst
 * @param {{open: number, x: number, y: number}} eye - How far the eyes are open (0 … 1) and where the pupils are turned (-1 … 1 each way)
 * @param {Function} [drawInside] - Draws what shows through its skin, over the tail and the torso
 */
export function onDraw(inst, eye, drawInside) {
  const { k, pose, shift } = inst
  const frame = k.getSprite(inst.look.wings[0].tile.name)?.data?.frames?.[0]
  if (!frame) return
  inst.frame = frame
  shift.x = pose.x * (1 - SIZE)
  shift.y = pose.y * (1 - SIZE)
  k.pushTransform()
  k.pushTranslate(shift)
  k.pushScale(inst.size)
  WING_ORDER.forEach(i => isWingBehind(inst, i) && drawWing(inst, i))
  LEG_ORDER.forEach(i => isLegBehind(inst, i) && drawLeg(inst, i))
  const isWound = isOnWood(inst)
  isWound && Coil.onDrawBehind(inst.coil)
  isWound && Coil.onDraw(inst.coil)
  StripBundle.onDraw(inst.strips)
  drawInside?.()
  WING_ORDER.forEach(i => isWingBehind(inst, i) || drawWing(inst, i))
  LEG_ORDER.forEach(i => isLegBehind(inst, i) || drawLeg(inst, i))
  drawHead(inst, eye)
  k.popTransform()
}
//
// The yaw the head and the tail had, step after step of PAST_STEP s, the last
// PAST of them.
//
function keepPast(inst, dt) {
  const { past } = inst
  past.left += dt
  while (past.left >= PAST_STEP) {
    past.left -= PAST_STEP
    past.at = (past.at + 1) % PAST
    past.yaw[past.at] = inst.yaw
    past.tailYaw[past.at] = inst.tailYaw
  }
}
function fillPast({ past, yaw, tailYaw }) {
  past.yaw.fill(yaw)
  past.tailYaw.fill(tailYaw)
}
function earlier({ at }, row, sec) {
  return row[(at - Math.round(sec / PAST_STEP) + PAST) % PAST]
}
//
// How the tail stirs on a perch (rad); `share` 0 the neck … 1 the tail's tip.
//
function waveAt({ body }, { wave }, share) {
  return Math.sin(wave - share * (body.torso + body.tail) / WAVE.long * TAU) * WAVE.by * share * DEG
}
//
// The torso as it stands, from the hips to the neck.
//
function layTorso(inst) {
  const { pose, torso, look, wood, past } = inst
  const { sleep, breath, lean, crouch, wave } = pose
  const sway = mix(SWAY, SWAY_ASLEEP, sleep)
  const upright = wood ? TORSO.woodStand : TORSO.stand
  const slouch = wood ? TORSO.woodSleep : TORSO.sleep
  const step = look.body.torso / (TORSO_STATIONS - 1)
  let x = 0
  let y = mix(HIPS.stand, HIPS.sleep, sleep) + crouch * CROUCH_LOW
  torso.forEach((p, i) => {
    const u = i / (TORSO_STATIONS - 1)
    const up = mix(along(upright, u), along(slouch, u), sleep) + breath * BREATH_LIFT * u + Math.sin(wave + u * SWAY_ALONG) * sway * u + along(LEAN, u) * lean + along(CROUCH, u) * crouch
    p.x = x
    p.y = y
    p.slope = up * DEG
    p.yaw = earlier(past, past.yaw, (1 - u) * TURN_LATE * HALF)
    x += Math.cos(p.slope) * Math.cos(p.yaw) * step
    y -= Math.sin(p.slope) * step
  })
}
function drawTorso(inst) {
  const { torso, line, look } = inst
  torso.forEach((p, i) => put(line[i], inst, p.x, p.y, p, look.body.thick))
  lap(line, look.body.torso / (TORSO_STATIONS - 1))
  StripBundle.lay(inst.strips, 1, line, 1)
}
//
// In the air the body goes over into the rope, which begins as it stood.
//
function layRope(inst, dt) {
  const { pose, rope, torso, loose, look, yaw } = inst
  if (pose.stand >= 1) {
    inst.isRoped = false
    return
  }
  const ownX = pose.x / SIZE
  const ownY = pose.y / SIZE
  if (!inst.isRoped) {
    inst.isRoped = true
    const row = [...torso].reverse().concat(loose.slice(1))
    const way = measured(row)
    Rope.rest(rope, s => {
      const p = pointAt(way, s)
      return { x: ownX + p.x, y: ownY + p.y }
    })
    row.forEach(p => { p.airYaw = p.yaw })
    loose[0].airYaw = loose[0].yaw
  }
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)
  const neck = torso.at(-1)
  const level = Math.cos(pose.rise)
  Rope.onUpdate(rope, dt, {
    x: ownX + mix(NECK.x * cos, neck.x, pose.stand),
    y: ownY + mix(NECK.y, neck.y, pose.stand),
    z: NECK.z * sin
  }, { x: level * cos, y: -Math.sin(pose.rise), z: level * sin }, inst.floor / SIZE - TAIL_LIFT)
  const { torso: long, tail } = look.body
  torso.forEach((p, i) => hangOn(inst, p, (1 - i / (TORSO_STATIONS - 1)) * long, dt))
  loose.forEach((p, i) => hangOn(inst, p, long + i / (TAIL_STATIONS - 1) * tail, dt))
}
//
// One station of the body, `s` px from the neck, between the rope and where it
// is as the body stands.
//
function hangOn(inst, p, s, dt) {
  const { pose, rope, at, yaw } = inst
  Rope.pointAt(rope, s, at)
  const to = Math.atan2(at.dz + Math.sin(yaw) * UPRIGHT, at.dx + Math.cos(yaw) * UPRIGHT)
  const turned = to < -Math.PI * HALF ? to + TAU : to
  p.airYaw += (turned - p.airYaw) * Math.min(1, dt * EASE)
  const slope = Math.atan2(-at.dy, at.dx * Math.cos(p.airYaw) + at.dz * Math.sin(p.airYaw))
  const off = Math.sin(pose.wave - s / WAVE.long * TAU) * along(WAVE.px, s / rope.long)
  p.x = mix(at.x - pose.x / SIZE - at.dy * off, p.x, pose.stand)
  p.y = mix(at.y - pose.y / SIZE + at.dx * off, p.y, pose.stand)
  p.slope = mix(slope, p.slope, pose.stand)
  p.yaw = mix(p.airYaw, p.yaw, pose.stand)
}
//
// The tail: loose in the air and on the way down, then into the soil or round
// the wood as far as `hold` has it, then coming off the wood.
//
function layTail(inst, dt) {
  const { pose, coil, loose, torso, line, leaving } = inst
  leaving.isOn && drawOff(inst, dt)
  if (!isOnWood(inst)) {
    leaving.freed < 1 && trail(inst, dt)
    return layPlanted(inst)
  }
  line.forEach(p => { p.w = 0 })
  StripBundle.lay(inst.strips, 0, line, 1)
  leaving.isOn || Coil.lay(coil, pose, torso[0], loose, -flipOf(torso[0].yaw))
}
function isOnWood({ wood, pose, leaving }) {
  return !!wood && (pose.hold > 0 || leaving.isOn)
}
//
// The tail coming off the wood; the moment it is off, how it lay from the hips is kept.
//
function drawOff(inst, dt) {
  const { pose, coil, torso: [hips, next], leaving } = inst
  const offX = (leaving.x - pose.x) / SIZE
  const offY = (leaving.y - pose.y) / SIZE
  const long = Math.hypot(hips.x - next.x, hips.y - next.y) || 1
  leaving.isOn = Coil.leave(coil, {
    spot: { x: pose.x + offX, y: pose.y + offY },
    hips: { x: hips.x - offX, y: hips.y - offY },
    back: { x: (hips.x - next.x) / long, y: (hips.y - next.y) / long },
    air: 1 - pose.stand,
    slack: pose.slack,
    time: pose.time,
    dt,
    side: leaving.side
  })
  if (leaving.isOn) return
  leaving.freed = 0
  const [first] = coil.line
  leaving.last.forEach((p, i) => {
    const from = coil.line[Math.round(i / (TAIL_STATIONS - 1) * (coil.line.length - 1))]
    p.x = from.x - first.x
    p.y = from.y - first.y
  })
}
//
// Just off the wood: from how it left it to how the rope has it.
//
function trail({ loose, leaving, torso: [hips] }, dt) {
  const u = smooth(leaving.freed)
  loose.forEach((p, i) => {
    p.x = mix(hips.x + leaving.last[i].x, p.x, u)
    p.y = mix(hips.y + leaving.last[i].y, p.y, u)
  })
  leaving.freed = Math.min(1, leaving.freed + dt / FREED_SEC)
}
function layLoose(inst) {
  if (inst.drape) return layDraped(inst)
  const { pose, loose, torso, look, hang, past } = inst
  const step = look.body.tail / (TAIL_STATIONS - 1)
  const row = hang ?? TAIL.ground
  const { torso: before, tail } = look.body
  let { x, y } = torso[0]
  loose.forEach((p, i) => {
    const u = i / (TAIL_STATIONS - 1)
    p.x = x
    p.y = hang ? y : Math.min(y, -TAIL_LIFT)
    const share = (before + u * tail) / (before + tail)
    const lying = along(row, u) * DEG + waveAt(look, pose, share) * u
    const slope = hang ? lying : mix(lying, along(RAISED, u) * DEG, pose.aim)
    p.slope = slope
    p.yaw = earlier(past, past.tailYaw, u * TURN_LATE)
    x -= Math.cos(slope) * Math.cos(p.yaw) * step
    y += Math.sin(slope) * step
  })
}
//
// Along the stone (see DRAPE).
//
function layDraped(inst) {
  const { pose, loose, torso, look, drape, past } = inst
  const step = look.body.tail / (TAIL_STATIONS - 1)
  const points = [torso[0], ...drape]
  const way = measured(Array.from({ length: DRAPE.steps }, (_, i) => flowing(points, i / (DRAPE.steps - 1) * (points.length - 1))))
  loose.forEach((p, i) => {
    const u = i / (TAIL_STATIONS - 1)
    const here = pointAt(way, i * step)
    const next = pointAt(way, (i + 1) * step)
    const aside = Math.sin(pose.wave - u * TAU * HALF) * DRAPE.stir * u ** 3
    const long = Math.hypot(next.x - here.x, next.y - here.y) || 1
    p.yaw = earlier(past, past.tailYaw, u * TURN_LATE)
    p.slope = Math.atan2(next.y - here.y, (here.x - next.x) * flipOf(p.yaw))
    p.x = here.x - (next.y - here.y) / long * aside
    p.y = here.y + (next.x - here.x) / long * aside
  })
}
//
// Going into the soil: what is past the way in stands straight down in it, till
// the root is there in its place.
//
function layPlanted(inst) {
  const { pose, loose, line, look, torso } = inst
  const { tail, thick } = look.body
  const dive = smooth(pose.hold / DIVE)
  const hips = torso[0]
  const forward = Math.cos(inst.tailYaw)
  const points = [hips, ...ENTRY_WAY.map(({ x, y }) => ({ x: x * forward, y }))]
  const inAt = ENTRY_WAY.length - 1
  const way = measured(Array.from({ length: TAIL_STATIONS }, (_, i) => through(points, i / (TAIL_STATIONS - 1) * inAt)))
  const step = tail / (TAIL_STATIONS - 1)
  const { cut } = PLANT
  const isRooted = rootGrown(pose.hold) > 0
  const sunk = pose.hold > 0 ? inst.sunk : Infinity
  loose.forEach((p, i) => {
    const q = pointAt(way, i / cut * way.at(-1).s)
    const past = Math.max(0, i - cut) * step
    const y = mix(p.y, q.y + past, dive) + pose.quiver * Math.sin(Math.PI * Math.min(1, i / cut))
    put(line[i], inst, mix(p.x, q.x, dive), y, p, y > sunk || (isRooted && i > cut) ? 0 : thick)
  })
  lap(line, step)
  layEntry(inst)
  line.forEach((p, i) => i > 0 && p.w === 0 && endAt(p, line[i - 1]))
  StripBundle.lay(inst.strips, 0, line, -1)
}
//
// What does not show ends right where the last of what does.
//
function endAt(p, last) {
  p.x = last.x
  p.y = last.y
}
//
// The points of ENTRY after the hips, and one more past where it is in, for the
// line to come there straight down.
//
function entryWay() {
  const { long, slopes } = ENTRY
  const step = long / (slopes.length - 1)
  let x = 0
  let y = HIPS.stand
  return slopes.map((slope, i) => {
    const mean = (slope + (slopes[i + 1] ?? slope)) * HALF * DEG
    x -= Math.cos(mean) * step
    y += Math.sin(mean) * step
    return { x, y }
  })
}
//
// Where the root takes over from the tail, and the tail's last points before it.
//
function layEntry({ entry, line, pose, tailYaw }) {
  const toWorld = (out, p) => {
    out.x = mix(pose.x, p.x, SIZE)
    out.y = mix(pose.y, p.y, SIZE)
  }
  toWorld(entry, line[PLANT.cut])
  entry.lap.forEach((p, i) => toWorld(p, line[PLANT.cut - PLANT.lap + i]))
  entry.over = flipOf(tailYaw)
}
function placeBetween(out, a, b, u, x, y) {
  const long = Math.max(Number.EPSILON, Math.hypot(b.x - a.x, b.y - a.y))
  out.x = x + mix(a.x, b.x, u)
  out.y = y + mix(a.y, b.y, u)
  out.nx = (b.y - a.y) / long
  out.ny = (a.x - b.x) / long
}
//
// The head over the neck's end.
//
function layHead(inst) {
  const { pose, torso } = inst
  const { stand, sleep, pitch, look } = pose
  const neck = torso.at(-1)
  const spot = [0, 1].map(i => mix(HEAD.fly[i], mix(HEAD.stand[i], HEAD.sleep[i], sleep), stand))
  inst.headTurn = mix(-pitch * HEAD_LEVEL, mix(look, HEAD_NOD, sleep), stand)
  inst.face.x = pose.x + neck.x + spot[0] * Math.cos(inst.yaw)
  inst.face.y = pose.y + neck.y + spot[1]
  inst.head.x = mix(pose.x, inst.face.x, SIZE)
  inst.head.y = mix(pose.y, inst.face.y, SIZE)
}
//
// The head, its eyelids over it as far as they are shut, and in each open eye a
// light pupil.
//
function drawHead(inst, eye) {
  const { look, face, headTurn, yaw } = inst
  const { tile, shut, eyes } = look.heads[Turn.faceView(yaw)]
  const over = flipOf(yaw)
  const tilt = headTurn * Math.cos(yaw)
  const cos = Math.cos(tilt)
  const sin = Math.sin(tilt)
  const lay = [cos * over, sin * over, -sin, cos]
  drawTile(inst, tile, look.headAnchor, face, lay, 1)
  eye.open < 1 && drawTile(inst, shut, look.headAnchor, face, lay, 1 - eye.open)
  eye.open > 0 && eyes.forEach((spot, i) => {
    const x = spot.x * over + eye.x * spot.rx
    const y = spot.y + eye.y * spot.ry
    drawPupil(inst, look.pupils[i], face.x + x * cos - y * sin, face.y + x * sin + y * cos, eye.open)
  })
}
function drawPupil({ k, pos }, tile, x, y, opacity) {
  const width = tile.tileW / DENSE
  const height = tile.tileH / DENSE
  pos.x = x - width * HALF
  pos.y = y - height * HALF
  k.drawSprite({ sprite: tile.name, quad: tile.quad, width, height, pos, opacity })
}
//
// Which side of it a wing or a leg grows on (1 the one near the viewer as it
// faces right, -1 the far one), and how far off the viewer that side is now
// (0 the near one … 1 the far one).
//
function sideOf(i) {
  return i < PAIR ? 1 : -1
}
function farness(i, yaw) {
  return (1 - sideOf(i) * Math.cos(yaw)) * HALF
}
function isWingBehind({ torso }, i) {
  const { yaw } = torso[wingStation(i)]
  return sideOf(i) * Math.cos(yaw) < Math.sin(yaw) * WING_BEHIND
}
function wingStation(i) {
  return Math.round(WINGS[i].at * (TORSO_STATIONS - 1))
}
//
// One wing: folded along the back, or beating, or on its way between the two.
// The back's own slope is in the fold; a beat has BEAT.lean of it, in the air.
//
function drawWing(inst, i) {
  const { pose, look, torso, pos } = inst
  const { tile, anchor, long: size } = look.wings[i]
  const root = torso[wingStation(i)]
  const far = farness(i, root.yaw)
  const near = WINGS[i % PAIR]
  const other = WINGS[i % PAIR + PAIR]
  const cosYaw = Math.cos(root.yaw)
  const aside = sideOf(i) * Math.sin(root.yaw)
  const out = look.body.thick * WING_OUT
  const y = root.y - Math.cos(root.slope) * out + mix(near.off[1], other.off[1], far)
  pos.x = pose.x + root.x + (mix(near.off[0], other.off[0], far) - Math.sin(root.slope) * out) * cosYaw - aside * ASIDE.wing
  pos.y = pose.y + y
  const open = Math.max(pose.beat, pose.flick)
  const lean = root.slope * (1 - pose.stand) * BEAT.lean
  const pressed = root.slope - mix(mix(near.rest, other.rest, far), mix(near.sleep, other.sleep, far), pose.sleep) * DEG
  const lowest = Math.asin(Math.max(0, Math.min(1, (-y - FOLD.over) / (size * FOLD.short))))
  const rest = mix(pressed, Math.min(pressed, lowest), pose.stand) - pose.flick * FLICK_BY * DEG
  const spread = aside * mix(SPREAD.folded, SPREAD.beat, open)
  const thin = mix(FOLD.thin, 1, open)
  const ghosts = pose.beat > 0 ? GHOSTS.length : 1
  for (let g = 0; g < ghosts; g++) {
    const phase = (pose.time * BEAT.hz - mix(near.lag, other.lag, far) * BEAT.lag - g * BEAT.trail) * TAU
    const angle = mix(rest, (Math.sin(phase) * BEAT.by - mix(near.beat, other.beat, far)) * DEG + lean, pose.beat)
    const long = mix(mix(FOLD.short, 1, pose.flick), mix(BEAT.least, 1, Math.abs(Math.sin(phase))), pose.beat)
    const seen = mix(g === 0 ? 1 : 0, GHOSTS[g], pose.beat) * mix(1, FAR_WING_FAINT, far)
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    drawTile(inst, tile, anchor, pos, [long * (cos * cosYaw + spread), -long * sin, thin * sin * cosYaw, thin * cos], seen)
  }
}
//
// One leg: a thigh and a shin bent at the knee (an elbow bends back) to reach
// its foot or hand, and the paw from there: all three with their outlines, then
// their insides over them, so that no outline runs across a joint. Its joints are
// worked out side on, off the station of the body it hangs by, and then seen.
//
function isLegBehind({ torso }, i) {
  const { yaw } = legRoot(torso, i)
  return sideOf(i) * Math.cos(yaw) + Math.sin(yaw) * LEG_BEHIND < 0
}
function legRoot(torso, i) {
  return LEGS[i].hind ? torso[0] : torso[Math.round(CHEST.at * (TORSO_STATIONS - 1))]
}
function drawLeg(inst, i) {
  const { pose, look, torso, wood } = inst
  const { stand, sleep, cry } = pose
  const root = legRoot(torso, i)
  const near = LEGS[i % PAIR]
  const other = LEGS[i % PAIR + PAIR]
  const { hind } = near
  const far = farness(i, root.yaw)
  const to = (part, n) => mix(near[part][n], other[part][n], far)
  const paws = way => mix(near.paw[way], other.paw[way], far)
  const [thigh, shin, paw] = look.legs[i]
  const x = to('hang', 0) + (hind ? 0 : Math.sin(root.slope) * CHEST.belly)
  const y = root.y + to('hang', 1) + (hind ? 0 : Math.cos(root.slope) * CHEST.belly)
  const paddle = Math.sin(pose.wave * 2 + i * TAU * HALF * HALF) * PADDLE
  const flyX = to('fly', 0) + paddle
  const flyY = to('fly', 1) + paddle * HALF
  const cos = Math.cos(root.slope)
  const sin = Math.sin(root.slope)
  const fly = [flyX * cos + flyY * sin, flyY * cos - flyX * sin]
  const foot = [x, y].map((from, n) => hind
    ? mix(from + fly[n], to('stand', n) + (n && wood ? Coil.topAt(wood, 0) : 0), stand)
    : from + mix(fly[n], mix(mix(to('stand', n), to('sleep', n), sleep), to('cry', n), cry), stand))
  const flyDown = paws('fly') - root.slope / DEG
  const down = DEG * (hind
    ? mix(flyDown, paws(wood ? 'wood' : 'ground'), stand)
    : mix(flyDown, mix(mix(paws('stand'), paws('sleep'), sleep), paws('cry'), cry), stand))
  const most = thigh.long + shin.long
  const dx = foot[0] - x
  const dy = foot[1] - y
  const reach = Math.max(Math.abs(thigh.long - shin.long) + 1, Math.min(most - HALF, Math.hypot(dx, dy)))
  const way = Math.atan2(dy, dx)
  const bend = Math.acos((thigh.long ** 2 + reach ** 2 - shin.long ** 2) / (2 * thigh.long * reach)) * (hind ? -1 : 1)
  const end = { x: x + Math.cos(way) * reach, y: y + Math.sin(way) * reach }
  const side = sideOf(i)
  const hip = seenAt(inst, root, x, y, side * (hind ? ASIDE.hip : ASIDE.shoulder))
  const knee = seenAt(inst, root, x + Math.cos(way + bend) * thigh.long, y + Math.sin(way + bend) * thigh.long, side * (hind ? ASIDE.knee : ASIDE.elbow))
  const palm = seenAt(inst, root, end.x, end.y, side * (hind ? ASIDE.foot : ASIDE.hand))
  const toes = seenAt(inst, root, end.x + Math.cos(down) * paw.long, end.y + Math.sin(down) * paw.long, side * ((hind ? ASIDE.foot : ASIDE.hand) + SPREAD.toes * paw.long))
  LEG_TILES.forEach(tile => {
    drawBone(inst, paw, tile, palm, toes, root.yaw)
    drawBone(inst, shin, tile, knee, palm, root.yaw)
    drawBone(inst, thigh, tile, hip, knee, root.yaw)
  })
}
//
// Where a point is seen: `x` px before the station of the body it goes with, `y`
// down from the spot, `aside` px toward the side near the viewer.
//
function seenAt({ pose }, root, x, y, aside) {
  return { x: pose.x + root.x + x * Math.cos(root.yaw) - aside * Math.sin(root.yaw), y: pose.y + y }
}
//
// A bone from one joint to the next: as thick as ever, as long as it is seen.
//
function drawBone(inst, part, tile, from, to, yaw) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const seen = Math.hypot(dx, dy)
  const cos = seen > 0 ? dx / seen : 1
  const sin = seen > 0 ? dy / seen : 0
  const long = Math.max(BONE_LEAST, seen / part.long)
  const over = flipOf(yaw)
  const c = Math.cos(part.turn)
  const s = Math.sin(part.turn)
  drawTile(inst, part[tile], part.anchor, from, [cos * long * c + sin * over * s, sin * long * c - cos * over * s, cos * long * s - sin * over * c, sin * long * s + cos * over * c], 1)
}
//
// A tile laid down by its anchor (-1 … 1 across it) at a point: `xx`, `xy` are
// where a px to the right on it goes, `yx`, `yy` a px down.
//
function drawTile({ k, tile: { pts, uv, indices }, frame }, { tileW, tileH, quad }, anchor, at, [xx, xy, yx, yy], opacity) {
  const { q, tex } = frame
  for (let c = 0; c < pts.length; c++) {
    const right = c & 1
    const low = c >> 1
    const x = (right - (anchor.x + 1) * HALF) * tileW / DENSE
    const y = (low - (anchor.y + 1) * HALF) * tileH / DENSE
    pts[c].set(at.x + x * xx + y * yx, at.y + x * xy + y * yy)
    uv[c].set(q.x + (quad.x + right * quad.w) * q.w, q.y + (quad.y + low * quad.h) * q.h)
  }
  k.drawPolygon({ pts, uv, indices, tex, opacity })
}
//
// A line's first point drawn back by LAP px, against the way to its second one
// `step` px on.
//
function lap(line, step) {
  const [a, b] = line
  a.x -= (b.x - a.x) / step * LAP
  a.y -= (b.y - a.y) / step * LAP
}
//
// A station of a strip: its point, its breadth, what of the body shows there.
//
function put(out, { pose }, x, y, { slope, yaw }, w) {
  out.x = pose.x + x
  out.y = pose.y + y
  out.w = w
  out.view = Turn.rollView(slope, yaw)
  out.flip = flipOf(yaw)
}
function flipOf(yaw) {
  return Math.cos(yaw) < 0 ? -1 : 1
}
function smooth(u) {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}
