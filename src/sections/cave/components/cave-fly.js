import { solveTwoBone } from '../../../utils/two-bone-ik.js'
import * as Layout from '../utils/cave-layout.js'
import * as Parts from '../utils/cave-jumper-parts.js'
import * as Surface from '../utils/cave-surface.js'
//
// The fly (jumpers.png's lower insect, cave-jumper-parts.js): a domed
// orange body with its eyes, two forked feelers, a pair of wings, three
// pairs of legs (a thigh and a shin each). It flies as a fly does: never
// long on one way — every RETARGET..+RANGE s it darts for a new spot
// DART..+RANGE px off in open air (Surface.isOpenAir, AIR_PAD px clear;
// back toward home once it is HOME_R px from where it was put; TRIES
// tries), getting there fast (up to SPEED px/s, its pull ACCEL a second)
// and braking sharp, hovering there now and then (HOVER_CHANCE, for
// HOVER..+RANGE s) — and all the while it trembles in the air (JITTER px
// at JITTER_HZ). Now and then (LAND_CHANCE of its darts) it lands: on a
// crawl run's point within LAND_R px of it with open air off it (cave-
// surface.js: a top, a wall, a ceiling alike), sits LIFT sheet px off it,
// its legs on it, its wings folded back, for SIT..+RANGE s — rubbing its
// front legs together now and then (RUB_CHANCE, RUB_HZ, RUB s) — and
// flies off again. It fears everyone and everything: anything that comes
// within its reach of it (the hero, a newt, a woodlouse, a runner, the
// climber, a grasshopper — each with its own reach: onUpdate's threats)
// sends it off at once, FLEE_SPEED px/s away from it (FLEE px, off any
// soil), sitting or flying.
// In the air its body leans with its pull (PITCH rad at most) and turns
// to face the way it goes (once faster than FACE_SPEED that way); its
// legs hang under it (HANG), swinging a little; its wings buzz — each
// one's tip aimed at a point swung round its root BUZZ_HZ times a second
// up and back (WING_UP rad off its body's line, BUZZ_AMP either way),
// drawn twice half a beat apart, see-through (GHOST): a blur, as a fly's
// wings are. Its legs are solved by two-bone IK in its own frame (sheet
// px: x to its head, y toward what it stands on; UNIT world px each; all
// of it mirrored when it faces the other way); sitting, each foot rests
// where a ray from RAY_UP sheet px over its spot meets the soil. Drawn
// only near the view (VIEW_PAD px).
//
const UNIT = 0.042
const BODY = { piece: 'flyBody', origin: { x: 250, y: 228 } }
const LIFT = 75
const SPEED = 240
const ACCEL = 9
const BRAKE_R = 14
const RETARGET = 0.12
const RETARGET_RANGE = 0.45
const DART = 25
const DART_RANGE = 75
const TRIES = 10
const AIR_PAD = 14
const HOME_R = 260
const HOVER_CHANCE = 0.3
const HOVER = 0.15
const HOVER_RANGE = 0.45
const JITTER = 1.6
const JITTER_HZ = 7
const LAND_CHANCE = 0.08
const LAND_R = 150
const LAND_SAMPLES = 60
const LAND_NEAR = 3
const SIT = 1.5
const SIT_RANGE = 4
const RUB_CHANCE = 0.5
const RUB_HZ = 5
const RUB = 1.2
const FLEE = 150
const FLEE_SPEED = 420
const FLEE_TIME = 0.45
const PITCH = 0.35
const FACE_SPEED = 30
const BUZZ_HZ = 30
const BUZZ_AMP = 0.85
const WING_UP = -2.05
const GHOST = 0.5
const WING = { piece: 'flyWing', root: { x: 348, y: 40 }, tip: { x: 5, y: 130 }, scale: 0.75 }
const WING_ROOT = { x: 262, y: 24 }
const FOLD_ANGLE = Math.PI - 0.28
const FOLD_LONG = 0.62
const FOLD_ACROSS = 0.42
const FAR_WING_UP = -0.25
const FEELERS = [
  { piece: 'flyFeeler0', root: { x: 136, y: 183 }, tip: { x: 9, y: 7 }, far: true },
  { piece: 'flyFeeler1', root: { x: 12, y: 186 }, tip: { x: 141, y: 7 }, far: false }
]
const FEELER_ROOT = { x: 405, y: 92 }
const FEELER_ANGLE = -0.55
const FEELER_FAR = -0.25
const FEELER_SCALE = 0.45
//
// Legs, per pair rear to front: the hip (a point of the body's sprite),
// where its foot rests ahead of it on what it sits on, the way its knee
// bends; the thigh and the shin (pieces, their joints: p at the body's
// end, q at the far end), drawn LEG_SCALE times their size. The far
// side's legs: hips FAR_HIP off, feet FAR_LIFT over the surface, darker.
// Hanging in the air the feet hang HANG sheet px under their hips,
// HANG_BACK behind them, swinging HANG_SWING at HANG_HZ.
//
const LEGS = [
  { hip: { x: 205, y: 226 }, rest: -55, bend: 1, shin: 'flyShin0' },
  { hip: { x: 255, y: 222 }, rest: 5, bend: 1, shin: 'flyShin1' },
  { hip: { x: 305, y: 212 }, rest: 60, bend: -1, shin: 'flyShin0' }
]
const THIGH = { piece: 'flyThigh', p: { x: 103, y: 17 }, q: { x: 14, y: 140 } }
const SHIN = { p: { x: 76, y: 9 }, q: { x: 17, y: 142 } }
const LEG_SCALE = 0.6
const FAR_HIP = { x: -12, y: -14 }
const FAR_LIFT = 10
const HANG = 150
const HANG_BACK = 60
const HANG_SWING = 14
const HANG_HZ = 2.4
const RAY_UP = 50
const IK_MARGIN = 0.5
const VIEW_PAD = 60
const TAU = Math.PI * 2
const HALF = 0.5
const DEG = 180 / Math.PI
const MODE = { FLY: 'fly', LAND: 'land', SIT: 'sit' }
const HIPS = LEGS.map(leg => toFrame(leg.hip))
const WING_AT = toFrame(WING_ROOT)
const FEELER_AT = toFrame(FEELER_ROOT)

/**
 * A fly at a spot in open air (its home).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.parts - The jumpers' parts (cave-jumper-parts.js create)
 * @param {number} cfg.x - World X of its spot
 * @param {number} cfg.y - World Y of its spot
 * @returns {Object} Fly inst
 */
export function create(cfg) {
  return {
    k: cfg.k,
    parts: cfg.parts,
    home: { x: cfg.x, y: cfg.y },
    runs: Surface.crawlRuns(),
    mode: MODE.FLY,
    x: cfg.x,
    y: cfg.y,
    vx: 0,
    vy: 0,
    tx: cfg.x,
    ty: cfg.y,
    nextIn: 0,
    hoverFor: 0,
    fleeFor: 0,
    sitFor: 0,
    rubFor: 0,
    face: Math.random() < HALF ? -1 : 1,
    hx: 1,
    hy: 0,
    gx: 0,
    gy: 1,
    run: null,
    s: 0,
    t: Math.random() * TAU,
    feet: LEGS.flatMap(() => [false, true]).map(far => ({ far, x: 0, y: 0 })),
    p: { x: 0, y: 0, nx: 0, ny: -1, tx: 1, ty: 0 },
    q: { x: 0, y: 0 },
    knee: { x: 0, y: 0 }
  }
}

/**
 * Runs it on by a frame: its fear first, then its darts, hovering,
 * landing and sitting.
 * @param {Object} inst - Fly inst
 * @param {number} dt - Frame time (s)
 * @param {Array<{x: number, y: number, r: number}>} threats - What it fears now: each one's middle and how near it may come
 * @param {number} count - How many of `threats` hold now (the first ones)
 */
export function onUpdate(inst, dt, threats, count) {
  inst.t += dt
  const threat = nearestThreat(inst, threats, count)
  threat && flee(inst, threat)
  inst.mode === MODE.SIT ? sit(inst, dt) : fly(inst, dt)
}

/**
 * Draws it, near the view.
 * @param {Object} inst - Fly inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 */
export function onDraw(inst, view) {
  if (inst.x < view.left - VIEW_PAD || inst.x > view.right + VIEW_PAD || inst.y < view.top - VIEW_PAD || inst.y > view.bottom + VIEW_PAD) return
  const k = inst.k
  const mirror = inst.hx * inst.gy - inst.hy * inst.gx < 0 ? -1 : 1
  const jitter = inst.mode === MODE.SIT ? 0 : Math.sin(inst.t * JITTER_HZ * TAU) * JITTER
  k.pushTransform()
  k.pushTranslate(inst.parts.v.set(inst.x, inst.y + jitter))
  k.pushRotate(Math.atan2(inst.hy, inst.hx) * DEG)
  k.pushScale(inst.parts.s.set(UNIT, UNIT * mirror))
  drawFeeler(inst, FEELERS[0])
  drawWings(inst, true)
  for (let i = 0; i < LEGS.length; i++) drawLeg(inst, i * 2 + 1)
  Parts.drawPart(inst.parts, BODY.piece, 0, 0, BODY.origin, 0, 1)
  for (let i = 0; i < LEGS.length; i++) drawLeg(inst, i * 2)
  drawWings(inst, false)
  drawFeeler(inst, FEELERS[1])
  k.popTransform()
}
//
// The nearest thing within its reach of it (null: none).
//
function nearestThreat(inst, threats, count) {
  let best = null
  let bestD = Infinity
  for (let i = 0; i < count; i++) {
    const th = threats[i]
    const d = Math.hypot(th.x - inst.x, th.y - inst.y)
    if (d < th.r && d < bestD) {
      best = th
      bestD = d
    }
  }
  return best
}
//
// Off at once, away from what frightened it: a spot FLEE px off on the
// far side of it in open air (the most open of a few tries).
//
function flee(inst, threat) {
  if (inst.fleeFor > 0) return
  const away = Math.atan2(inst.y - threat.y, inst.x - threat.x)
  for (let n = 0; n < TRIES; n++) {
    const a = away + (Math.random() - HALF) * Math.PI * (n / TRIES)
    const x = inst.x + Math.cos(a) * FLEE
    const y = inst.y + Math.sin(a) * FLEE
    if (!Surface.isOpenAir(x, y, AIR_PAD)) continue
    takeOff(inst)
    inst.tx = x
    inst.ty = y
    inst.fleeFor = FLEE_TIME
    inst.hoverFor = 0
    inst.nextIn = FLEE_TIME
    return
  }
}
//
// In the air: on toward its spot (braking within BRAKE_R px of it), its
// next dart or its landing when its time is up.
//
function fly(inst, dt) {
  inst.fleeFor -= dt
  inst.hoverFor -= dt
  inst.nextIn -= dt
  const top = inst.fleeFor > 0 ? FLEE_SPEED : SPEED
  const dx = inst.tx - inst.x
  const dy = inst.ty - inst.y
  const d = Math.hypot(dx, dy) || 1
  const want = Math.min(top, top * d / BRAKE_R)
  const ease = Math.min(1, ACCEL * dt)
  inst.vx += (dx / d * want - inst.vx) * ease
  inst.vy += (dy / d * want - inst.vy) * ease
  const nx = inst.x + inst.vx * dt
  const ny = inst.y + inst.vy * dt
  Surface.isOpenAir(nx, ny, AIR_PAD * HALF) || inst.mode === MODE.LAND ? ((inst.x = nx), (inst.y = ny)) : (inst.nextIn = 0)
  Math.abs(inst.vx) > FACE_SPEED && (inst.face = Math.sign(inst.vx))
  const pitch = Math.max(-PITCH, Math.min(PITCH, inst.vy / SPEED * PITCH))
  inst.hx = Math.cos(pitch) * inst.face
  inst.hy = Math.sin(pitch)
  inst.gx = -inst.hy * inst.face
  inst.gy = inst.hx * inst.face
  if (inst.mode === MODE.LAND) return d < LAND_NEAR && sitDown(inst)
  hangLegs(inst)
  inst.nextIn <= 0 && inst.hoverFor <= 0 && nextDart(inst)
}
//
// A new dart: now and then a landing, now and then a hover where it is,
// else a spot DART..+RANGE px off in open air (home-ward when far).
//
function nextDart(inst) {
  inst.nextIn = RETARGET + Math.random() * RETARGET_RANGE
  if (Math.random() < LAND_CHANCE && landSpot(inst)) return
  if (Math.random() < HOVER_CHANCE) {
    inst.hoverFor = HOVER + Math.random() * HOVER_RANGE
    inst.tx = inst.x
    inst.ty = inst.y
    return
  }
  const homeward = Math.hypot(inst.x - inst.home.x, inst.y - inst.home.y) > HOME_R
  for (let n = 0; n < TRIES; n++) {
    const a = homeward ? Math.atan2(inst.home.y - inst.y, inst.home.x - inst.x) + (Math.random() - HALF) : Math.random() * TAU
    const r = DART + Math.random() * DART_RANGE
    const x = inst.x + Math.cos(a) * r
    const y = inst.y + Math.sin(a) * r
    if (!Surface.isOpenAir(x, y, AIR_PAD)) continue
    inst.tx = x
    inst.ty = y
    return
  }
}
//
// A spot to land on: a crawl run's point within LAND_R px with open air
// off it (LAND_SAMPLES looks), the fly sitting LIFT off it.
//
function landSpot(inst) {
  for (let n = 0; n < LAND_SAMPLES; n++) {
    const run = inst.runs[Math.floor(Math.random() * inst.runs.length)]
    const i = Math.floor(Math.random() * run.pts.length)
    const pt = run.pts[i]
    if (Math.hypot(pt.x - inst.x, pt.y - inst.y) > LAND_R) continue
    const ax = pt.x + pt.nx * LIFT * UNIT
    const ay = pt.y + pt.ny * LIFT * UNIT
    if (!Surface.isOpenAir(pt.x + pt.nx * AIR_PAD, pt.y + pt.ny * AIR_PAD, AIR_PAD * HALF) || Layout.isInLake(ax, ay)) continue
    inst.mode = MODE.LAND
    inst.run = run
    inst.s = run.s[i]
    inst.tx = ax
    inst.ty = ay
    return true
  }
  return false
}
//
// Down on its spot: its body along the run (facing as it came), its feet
// put on the soil, its wings folded.
//
function sitDown(inst) {
  inst.mode = MODE.SIT
  inst.vx = 0
  inst.vy = 0
  inst.sitFor = SIT + Math.random() * SIT_RANGE
  inst.rubFor = 0
  Surface.sample(inst.run, inst.s, inst.p)
  const p = inst.p
  const way = Math.sign(p.tx * inst.face + p.ty * inst.face) || 1
  inst.hx = p.tx * way
  inst.hy = p.ty * way
  inst.gx = -p.nx
  inst.gy = -p.ny
  seat(inst, p)
  for (let i = 0; i < inst.feet.length; i++) restFoot(inst, i)
}
//
// Its body LIFT off the soil itself: found by a ray in from AIR_PAD px
// off the run's point (a smoothed run lies a px or two off the soil —
// the fly's legs are hardly longer than that); the run's point when the
// ray meets none.
//
function seat(inst, p) {
  const hit = Surface.raycast(p.x + p.nx * AIR_PAD, p.y + p.ny * AIR_PAD, inst.gx, inst.gy, AIR_PAD * 2)
  const x = hit ? hit.x : p.x
  const y = hit ? hit.y : p.y
  inst.x = x - inst.gx * LIFT * UNIT
  inst.y = y - inst.gy * LIFT * UNIT
}
//
// Sitting: its time on its spot, rubbing its front legs now and then;
// off again once its time is up.
//
function sit(inst, dt) {
  inst.sitFor -= dt
  inst.rubFor -= dt
  inst.rubFor <= 0 && Math.random() < RUB_CHANCE * dt && (inst.rubFor = RUB)
  inst.sitFor <= 0 && takeOff(inst)
}
function takeOff(inst) {
  if (inst.mode === MODE.FLY) return
  inst.mode = MODE.FLY
  inst.run = null
  inst.nextIn = 0
  inst.y -= inst.gy * LIFT * UNIT * HALF
  inst.x -= inst.gx * LIFT * UNIT * HALF
}
//
// A foot sitting: where a ray from over its rest spot meets the soil.
//
function restFoot(inst, i) {
  const leg = LEGS[i >> 1]
  const hip = HIPS[i >> 1]
  const far = inst.feet[i].far
  const lx = hip.x + leg.rest + (far ? FAR_HIP.x : 0)
  const sx = toWorldX(inst, lx, LIFT - RAY_UP)
  const sy = toWorldY(inst, lx, LIFT - RAY_UP)
  const hit = Surface.raycast(sx, sy, inst.gx, inst.gy, RAY_UP * 2 * UNIT)
  const lift = far ? FAR_LIFT * UNIT : 0
  inst.feet[i].x = hit ? hit.x - inst.gx * lift : toWorldX(inst, lx, LIFT)
  inst.feet[i].y = hit ? hit.y - inst.gy * lift : toWorldY(inst, lx, LIFT)
}
//
// Its legs hanging under it in flight, swinging a little.
//
function hangLegs(inst) {
  for (let i = 0; i < inst.feet.length; i++) {
    const hip = hipOf(inst, i)
    const swing = Math.sin(inst.t * HANG_HZ * TAU + i) * HANG_SWING
    const lx = hip.x - HANG_BACK + swing
    const ly = hip.y + HANG
    inst.feet[i].x = toWorldX(inst, lx, ly)
    inst.feet[i].y = toWorldY(inst, lx, ly)
  }
}
//
// A leg in its frame: its knee solved from hip and foot; a front foot
// rubbing (its spot swung to and fro) while it rubs.
//
function drawLeg(inst, i) {
  const leg = LEGS[i >> 1]
  const hip = hipOf(inst, i)
  const rub = inst.mode === MODE.SIT && inst.rubFor > 0 && i >> 1 === LEGS.length - 1 ? Math.sin(inst.t * RUB_HZ * TAU + i) * HANG_SWING * 2 : 0
  const fx = toLocalX(inst, inst.feet[i].x, inst.feet[i].y) + rub
  const fy = toLocalY(inst, inst.feet[i].x, inst.feet[i].y) - Math.abs(rub)
  const a = boneLen(THIGH) * LEG_SCALE
  const b = boneLen(SHIN) * LEG_SCALE
  const knee = solveTwoBone(hip.x, hip.y, fx, fy, a, b, leg.bend, IK_MARGIN, inst.knee)
  const reach = Math.hypot(fx - knee.x, fy - knee.y) || 1
  const ax = knee.x + (fx - knee.x) * Math.min(1, b / reach)
  const ay = knee.y + (fy - knee.y) * Math.min(1, b / reach)
  const far = inst.feet[i].far
  Parts.drawBone(inst.parts, THIGH.piece, THIGH.p, THIGH.q, hip.x, hip.y, knee.x, knee.y, LEG_SCALE, far)
  Parts.drawBone(inst.parts, leg.shin, SHIN.p, SHIN.q, knee.x, knee.y, ax, ay, LEG_SCALE, far)
}
//
// Its wings (the near pair over its body, or the far one behind it):
// sitting, folded back along it; flying, buzzing — drawn twice half a
// beat apart, see-through.
//
function drawWings(inst, far) {
  const up = far ? FAR_WING_UP : 0
  if (inst.mode === MODE.SIT) {
    Parts.drawFolded(inst.parts, WING.piece, WING.root, WING.tip, WING_AT.x, WING_AT.y, FOLD_ANGLE + up, WING.scale * FOLD_LONG, WING.scale * FOLD_ACROSS, far)
    return
  }
  for (let ghost = 0; ghost < 2; ghost++) {
    const angle = WING_UP + up + Math.sin((inst.t * BUZZ_HZ + ghost * HALF) * TAU) * BUZZ_AMP
    Parts.drawFolded(inst.parts, WING.piece, WING.root, WING.tip, WING_AT.x, WING_AT.y, angle, WING.scale, WING.scale, far, GHOST)
  }
}
function drawFeeler(inst, feeler) {
  Parts.drawFolded(inst.parts, feeler.piece, feeler.root, feeler.tip, FEELER_AT.x, FEELER_AT.y, FEELER_ANGLE + (feeler.far ? FEELER_FAR : 0), FEELER_SCALE, FEELER_SCALE, feeler.far)
}
function hipOf(inst, i) {
  const hip = HIPS[i >> 1]
  const far = inst.feet[i].far
  inst.q.x = hip.x + (far ? FAR_HIP.x : 0)
  inst.q.y = hip.y + (far ? FAR_HIP.y : 0)
  return inst.q
}
function boneLen(bone) {
  return Math.hypot(bone.q.x - bone.p.x, bone.q.y - bone.p.y)
}
//
// Its frame and the world (see the hopper's: sheet px, UNIT world px each).
//
function toWorldX(inst, lx, ly) {
  return inst.x + (inst.hx * lx + inst.gx * ly) * UNIT
}
function toWorldY(inst, lx, ly) {
  return inst.y + (inst.hy * lx + inst.gy * ly) * UNIT
}
function toLocalX(inst, x, y) {
  return ((x - inst.x) * inst.hx + (y - inst.y) * inst.hy) / UNIT
}
function toLocalY(inst, x, y) {
  return ((x - inst.x) * inst.gx + (y - inst.y) * inst.gy) / UNIT
}
//
// A point of the body's sprite in its frame (off the body's origin).
//
function toFrame(pt) {
  return { x: pt.x - BODY.origin.x, y: pt.y - BODY.origin.y }
}
