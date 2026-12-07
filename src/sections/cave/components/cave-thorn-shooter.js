import { CFG } from '../../../cfg.js'
import * as PolyBatch from '../../../utils/poly-batch.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import { creatureColors, addBulbEye, addStalk, addStalkVein, addLeaflets, addLeafInk, addSpike, makePoints, LID_POOL } from '../utils/cave-creature-paint.js'
import * as Foot from '../utils/cave-stalk-foot.js'
//
// The thorn shooters in the corridor under the lake: kin of the
// stalk-eye (cave-stalk-eye.js), drawn `scale` times their art — the same
// rose-red contoured stalk with a lit line and an ochre vein up it and
// small leaves along its lower part, its roots and broad leaves at its
// foot (cave-stalk-foot.js) —, but its stalk curves over at its top into
// a beak, two horny jaws with a thorn between them, and three small eyes
// in fleshy bulbs look out off it on short stalks of their own (EYES).
// Asleep, all three eyes shut. Anything but an aphid within WAKE_R px of
// its foot (findTarget) opens them, one after another (EYE_LAG), at
// WAKE_RATE a second; with nothing there they doze off again at
// DOZE_RATE, all three. Awake, its eyes watch the nearest of them and its
// stalk bends round to aim its beak at it (see AIM_EASE), leading it by
// its pace; wide awake, its thorn grown, with that one within SHOOT_R px
// of its foot — yet no nearer its beak than MIN_SHOT px (its thorn
// would start past it) — and nothing solid between its beak and it (isClear), it
// draws its head back over READY s — the tell — and shoots: the thorn
// flies off along its aim (THORN_SPEED px/s, falling THORN_FALL px/s²),
// its head jerks on after it and swings back. A new thorn grows in its
// beak over REGROW s. A flying thorn ends in what it hits (strike: the
// level says what it hit), or stuck in the soil (isSolid) for STUCK s,
// or past FLY_MOST px — and sinks away over SINK s. Drawn live in one
// polygon batch, just behind the hero.
//
const Z = CFG.visual.zIndex.player - 0.5
//
// The stalk: SEGMENTS joints SEG_LEN px apart, W_BASE px wide at its foot,
// W_TIP at its top (the beak's root), its contour CONTOUR_PAD px, its lit
// line LIGHT_FRAC of it; its vein (STALK_VEIN: see cave-creature-paint.js
// addStalkVein); leaflets (LEAFLETS: as the stalk-eye's) along its lower
// part.
//
const SEGMENTS = 9
const SEG_LEN = 30
const W_BASE = 15
const W_TIP = 11
const CONTOUR_PAD = 2.4
const LIGHT_FRAC = 0.35
const STALK_VEIN = { w: 1.1, wave: 0.45, apart: 1.7 }
const LEAFLETS = { step: 16, len: 11, w: 0.62, from: 0.08, to: 0.5 }
//
// Its pose: from its foot straight up, leaning LEAN rad its aim's way,
// bending over toward its top (BEND_POW: the most of the bend near it)
// until its top heads where it aims — from its beak at what it watches
// (where that will be when the thorn gets there, and as much higher as
// the thorn falls on its way), else, its beak hanging, REST_AIM rad off
// straight down to the side it last looked to; the bend
// eased there at AIM_EASE per s, never more than BEND_MOST rad. Each joint
// sways SWAY rad at SWAY_SPEED, SWAY_LAG behind the one below.
//
const LEAN = 0.18
const BEND_POW = 2.4
const REST_AIM = 0.9
const AIM_EASE = 4
const BEND_MOST = 3
const SWAY = 0.06
const SWAY_SPEED = 1.3
const SWAY_LAG = 0.5
//
// Waking and shooting (see the header). Aimed: its top heads within
// AIM_TOL rad of its aim. Drawn back: its bend DRAW_BACK rad less at the
// end of READY; the shot jerks it SNAP of that the other way, eased back
// at PULL_EASE per s.
//
const WAKE_R = 230
const WAKE_RATE = 2.5
const DOZE_RATE = 0.4
const SHOOT_R = 220
const MIN_SHOT = 60
const AIM_TOL = 0.15
const READY = 0.45
const DRAW_BACK = 0.55
const SNAP = 0.8
const PULL_EASE = 7
const REGROW = 2.4
//
// The beak: two jaws (leaf shapes in the stalk's inks) JAW_LEN px long,
// JAW_W of that wide, GAPE rad apart round a grown thorn (none round no
// thorn), GAPE_SNAP more just after a shot. The thorn between them: from
// THORN_IN px back inside the beak, THORN_LEN px long, THORN_W of that
// wide at its root (as it grows: as much of it as has grown).
//
const JAW_LEN = 32
const JAW_W = 0.46
const GAPE = 0.22
const GAPE_SNAP = 0.5
const THORN_IN = 6
const THORN_LEN = 44
const THORN_W = 0.24
//
// A flying thorn (its tip leading): THORN_SPEED px/s off the beak,
// falling THORN_FALL px/s²; stuck STUCK s, sinking away over SINK s; gone
// past FLY_MOST px.
//
const THORN_SPEED = 560
const THORN_FALL = 160
const STUCK = 3
const SINK = 0.5
const FLY_MOST = 700
//
// The eyes: each off the stalk `at` of its length up, its stalk heading
// `turn` rad off the main stalk's way there, bending `bend` over `len` px,
// in EYE_SEGS pieces, EYE_STALK_W px wide at its root, EYE_STALK_TIP at
// its tip; the eyeball EYE_R px round (its bulb: cave-bulb-eye.js), its
// contour EYE_CONTOUR, its pupil PUPIL of it, looking LOOK_FRAC of it off
// its middle (at what it watches; else about, a new way every
// WANDER..+RANGE s). Eye i opens over the awakeness from i * EYE_LAG on
// (the last all the way open when it is wide awake), and blinks every
// BLINK..+RANGE s, for BLINK_SEC.
//
const EYES = [
  { at: 0.3, turn: -1.25, len: 40, bend: 0.7 },
  { at: 0.44, turn: 1.15, len: 34, bend: -0.6 },
  { at: 0.58, turn: -1.05, len: 28, bend: 0.5 }
]
const EYE_SEGS = 3
const EYE_STALK_W = 7
const EYE_STALK_TIP = 5
const EYE_R = 12
const EYE_CONTOUR = 1.5
const PUPIL = 0.3
const LOOK_FRAC = 0.42
const EYE_LAG = 0.25
const WANDER = 1.5
const WANDER_RANGE = 3
const BLINK = 5
const BLINK_RANGE = 7
const BLINK_SEC = 0.24
const CULL_PAD = 260
const SEED = 6271
const HALF = 0.5
const UP = -Math.PI / 2
const DOWN = Math.PI / 2
const RIGHT_ANGLE = Math.PI / 2

/**
 * Creates a thorn shooter standing on the ground at a point.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - Foot X (world)
 * @param {number} cfg.y - Foot Y (ground line)
 * @param {number} [cfg.scale=1] - How big it is drawn
 * @param {number} [cfg.seed] - Its own sway, vein, blinks
 * @param {(x: number, y: number, r: number, out: {x: number, y: number, vx: number}) => boolean} cfg.findTarget - The nearest of what it shoots at (anything but an aphid) within r px of a point: its middle and pace along (written to out); false: none
 * @param {(x1: number, y1: number, x2: number, y2: number) => boolean} cfg.isClear - Whether nothing solid lies between two points
 * @param {(x: number, y: number) => boolean} cfg.isSolid - Whether a point is in the soil
 * @param {(x: number, y: number) => boolean} cfg.strike - A thorn's tip at a point: whether it hits something there (the level sees to what it does)
 * @param {(x: number, y: number) => void} [cfg.onShoot] - It has shot from its beak at a point
 * @param {(x: number, y: number) => void} [cfg.onStick] - A thorn has gone into the soil at a point
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @returns {Object} Thorn shooter inst
 */
export function create(cfg) {
  const { k, x, y } = cfg
  const scale = cfg.scale ?? 1
  const rng = createSeededRandom(cfg.seed ?? SEED)
  const inst = {
    k,
    x,
    y,
    scale,
    rng,
    seed: cfg.seed ?? SEED,
    segLen: SEG_LEN * scale,
    wBase: W_BASE * scale,
    wTip: W_TIP * scale,
    findTarget: cfg.findTarget,
    isClear: cfg.isClear,
    isSolid: cfg.isSolid,
    strike: cfg.strike,
    onShoot: cfg.onShoot ?? null,
    onStick: cfg.onStick ?? null,
    getView: cfg.getView,
    foot: Foot.create(x, y, scale, W_BASE * scale),
    leaflets: { ...LEAFLETS, step: LEAFLETS.step * scale, len: LEAFLETS.len * scale },
    target: { x: 0, y: 0, vx: 0 },
    seen: false,
    awake: 0,
    side: rng() < HALF ? -1 : 1,
    want: 0,
    bend: 0,
    pull: 0,
    readyT: -1,
    grow: 1,
    gape: 0,
    time: rng() * Math.PI * 2,
    pts: makePoints(SEGMENTS),
    veinPts: makePoints(SEGMENTS),
    eyes: EYES.map(def => makeEye(def, scale, rng)),
    thorns: [],
    tip: { x, y, a: UP },
    batch: PolyBatch.create(),
    colors: creatureColors(k),
    hidden: false
  }
  inst.want = restAim(inst)
  inst.bend = bendFor(inst, inst.want)
  pose(inst)
  k.add([
    k.z(Z),
    {
      draw() {
        onDraw(inst)
      }
    }
  ])
  return inst
}

/**
 * Wakes it, aims, draws back and shoots; flies its thorns. Call once per
 * frame.
 * @param {Object} inst - Thorn shooter inst
 * @param {number} dt - Frame time (s)
 */
export function onUpdate(inst, dt) {
  inst.time += dt
  inst.seen = !inst.hidden && inst.findTarget(inst.x, inst.y, WAKE_R, inst.target)
  inst.awake = Math.max(0, Math.min(1, inst.awake + (inst.seen ? WAKE_RATE : -DOZE_RATE) * dt))
  inst.grow = Math.min(1, inst.grow + dt / REGROW)
  inst.gape += (GAPE * inst.grow - inst.gape) * Math.min(1, dt * PULL_EASE)
  aim(inst, dt)
  drawBack(inst, dt)
  pose(inst)
  Foot.sway(inst.foot, inst.time)
  inst.eyes.forEach((eye, i) => updateEye(inst, eye, i, dt))
  inst.hidden && (inst.thorns.length = 0)
  for (let i = inst.thorns.length - 1; i >= 0; i--) {
    fly(inst, inst.thorns[i], dt)
    inst.thorns[i].sink >= 1 && inst.thorns.splice(i, 1)
  }
}

/**
 * An impulse has come up its roots to its foot: it wakes all the way at
 * once.
 * @param {Object} inst - Thorn shooter inst
 */
export function rouse(inst) {
  inst.hidden || (inst.awake = 1)
}
//
// Where it would aim now (see LEAN): from its beak at what it watches,
// led by its pace over the thorn's flight there, as much higher as the
// thorn falls on the way; else its beak hanging to its side.
//
function aim(inst, dt) {
  const watching = inst.seen && inst.awake > HALF
  if (watching) {
    const t = inst.target
    const tip = inst.tip
    const flight = Math.hypot(t.x - tip.x, t.y - tip.y) / THORN_SPEED
    const x = t.x + t.vx * flight
    const y = t.y - THORN_FALL * flight * flight * HALF
    inst.side = x >= inst.x ? 1 : -1
    inst.want = Math.atan2(y - tip.y, x - tip.x)
  } else {
    inst.want = restAim(inst)
  }
  inst.bend += (bendFor(inst, inst.want) - inst.bend) * Math.min(1, dt * AIM_EASE)
}
function restAim(inst) {
  return DOWN - inst.side * REST_AIM
}
//
// The bend that heads its top `want`: the shorter turn from its lean's
// way to there — but one more than a right angle always round toward its
// side (so an aim straight down never flips it over its top from one
// frame to the next) —, BEND_MOST at the most.
//
function bendFor(inst, want) {
  const from = UP + inst.side * LEAN
  const turn = Math.atan2(Math.sin(want - from), Math.cos(want - from))
  const round = turn * inst.side < 0 && Math.abs(turn) > RIGHT_ANGLE ? turn + inst.side * Math.PI * 2 : turn
  return Math.max(-BEND_MOST, Math.min(BEND_MOST, round))
}
//
// Drawing back to shoot (see READY): started once it is wide awake, its
// thorn grown, aimed at what it watches, that within SHOOT_R px of its
// foot and in the open; called off if that is gone; at its end the shot.
// The pull eased toward how far it is drawn back.
//
function drawBack(inst, dt) {
  if (inst.readyT >= 0) {
    inst.readyT = inst.seen ? inst.readyT + dt : -1
    inst.readyT >= READY && shoot(inst)
  } else if (mayShoot(inst)) {
    inst.readyT = 0
  }
  const drawn = inst.readyT >= 0 ? inst.readyT / READY : 0
  inst.pull += (drawn - inst.pull) * Math.min(1, dt * PULL_EASE)
}
function mayShoot(inst) {
  const t = inst.target
  if (!inst.seen || inst.awake < 1 || inst.grow < 1) return false
  if (Math.hypot(t.x - inst.x, t.y - inst.y) > SHOOT_R || Math.hypot(t.x - inst.tip.x, t.y - inst.tip.y) < MIN_SHOT) return false
  const off = Math.atan2(Math.sin(inst.tip.a - inst.want), Math.cos(inst.tip.a - inst.want))
  return Math.abs(off) <= AIM_TOL && inst.isClear(inst.tip.x, inst.tip.y, t.x, t.y)
}
//
// The shot: the thorn off its beak along its aim, the beak jerked open
// and on after it, a new thorn to grow.
//
function shoot(inst) {
  const a = inst.want
  const tip = inst.tip
  const len = THORN_LEN * inst.scale
  inst.thorns.push({ x: tip.x + Math.cos(a) * (len - THORN_IN * inst.scale), y: tip.y + Math.sin(a) * (len - THORN_IN * inst.scale), vx: Math.cos(a) * THORN_SPEED, vy: Math.sin(a) * THORN_SPEED, a, flown: 0, stuck: -1, sink: 0 })
  inst.readyT = -1
  inst.grow = 0
  inst.pull = -SNAP
  inst.gape = GAPE + GAPE_SNAP
  inst.onShoot?.(tip.x, tip.y)
}
//
// A thorn on its way: on along its flight (its tip leading) till it hits
// something, goes into the soil or has flown too far; then stuck there
// a while and sinking away.
//
function fly(inst, thorn, dt) {
  if (thorn.stuck >= 0) {
    thorn.stuck += dt
    thorn.sink = Math.max(0, thorn.stuck - STUCK) / SINK
    return
  }
  thorn.vy += THORN_FALL * dt
  thorn.x += thorn.vx * dt
  thorn.y += thorn.vy * dt
  thorn.a = Math.atan2(thorn.vy, thorn.vx)
  thorn.flown += Math.hypot(thorn.vx, thorn.vy) * dt
  if (inst.strike(thorn.x, thorn.y)) {
    thorn.stuck = STUCK
    return
  }
  if (inst.isSolid(thorn.x, thorn.y)) {
    thorn.stuck = 0
    inst.onStick?.(thorn.x, thorn.y)
    return
  }
  thorn.flown > FLY_MOST && (thorn.stuck = STUCK)
}
//
// Its stalk's joints: from its foot straight up leaning its aim's way,
// bent over toward its top (less as it is drawn back), swaying; its top
// and the way it heads (inst.tip).
//
function pose(inst) {
  const pts = inst.pts
  const bend = inst.bend - Math.sign(inst.bend) * DRAW_BACK * inst.pull
  const from = UP + inst.side * LEAN
  pts[0].x = inst.x
  pts[0].y = inst.y
  let a = from
  for (let i = 1; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS
    a = from + bend * Math.pow(u, BEND_POW) + SWAY * u * Math.sin(inst.time * SWAY_SPEED - i * SWAY_LAG)
    pts[i].x = pts[i - 1].x + Math.cos(a) * inst.segLen
    pts[i].y = pts[i - 1].y + Math.sin(a) * inst.segLen
  }
  inst.tip.x = pts[SEGMENTS].x
  inst.tip.y = pts[SEGMENTS].y
  inst.tip.a = a
}
//
// One of its eyes (see EYES): its stalk's points, its eyeball as
// addBulbEye takes it, its own wander and blink.
//
function makeEye(def, scale, rng) {
  return {
    def: { ...def, len: def.len * scale },
    pts: makePoints(EYE_SEGS),
    ball: { x: 0, y: 0, r: EYE_R * scale, lookX: 0, lookY: 0, pupilR: EYE_R * scale * PUPIL, close: 1, squint: 0, arm: 0, lit: { x: 0, y: 0, r: 0 }, way: UP, rim: { pool: makePoints(LID_POOL), run: [] } },
    at: { x: 0, y: 0, a: 0 },
    wanderIn: rng() * WANDER,
    wanderA: rng() * Math.PI * 2,
    blinkIn: BLINK + rng() * BLINK_RANGE,
    blinkT: -1
  }
}
//
// An eye on its stalk off the main stalk, looking at what it watches (or
// about), as open as it is awake (see EYE_LAG), blinking.
//
function updateEye(inst, eye, i, dt) {
  const at = pointOn(inst.pts, eye.def.at, eye.at)
  const n = EYE_SEGS
  const pts = eye.pts
  const from = at.a + eye.def.turn
  pts[0].x = at.x
  pts[0].y = at.y
  for (let j = 1; j <= n; j++) {
    const a = from + eye.def.bend * j / n
    pts[j].x = pts[j - 1].x + Math.cos(a) * eye.def.len / n
    pts[j].y = pts[j - 1].y + Math.sin(a) * eye.def.len / n
  }
  const ball = eye.ball
  ball.x = pts[n].x
  ball.y = pts[n].y
  ball.way = Math.atan2(pts[n].y - pts[n - 1].y, pts[n].x - pts[n - 1].x)
  look(inst, eye, dt)
  const open = Math.max(0, Math.min(1, (inst.awake - i * EYE_LAG) / (1 - (EYES.length - 1) * EYE_LAG)))
  ball.close = Math.max(1 - open, blinkOf(inst, eye, dt))
}
function look(inst, eye, dt) {
  const ball = eye.ball
  eye.wanderIn -= dt
  eye.wanderIn <= 0 && (eye.wanderIn = WANDER + inst.rng() * WANDER_RANGE, eye.wanderA = inst.rng() * Math.PI * 2)
  const a = inst.seen ? Math.atan2(inst.target.y - ball.y, inst.target.x - ball.x) : eye.wanderA
  ball.lookX = Math.cos(a) * ball.r * LOOK_FRAC
  ball.lookY = Math.sin(a) * ball.r * LOOK_FRAC
}
function blinkOf(inst, eye, dt) {
  if (eye.blinkT >= 0) {
    eye.blinkT += dt / BLINK_SEC
    eye.blinkT >= 1 && (eye.blinkT = -1, eye.blinkIn = BLINK + inst.rng() * BLINK_RANGE)
    return eye.blinkT >= 0 ? Math.sin(Math.PI * eye.blinkT) : 0
  }
  eye.blinkIn -= dt
  eye.blinkIn <= 0 && (eye.blinkT = 0)
  return 0
}
//
// The point `u` of the way up a stalk's joints and the way it runs there
// (written to out).
//
function pointOn(pts, u, out) {
  const at = u * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(at))
  const a = pts[i]
  const b = pts[i + 1]
  const f = at - i
  out.x = a.x + (b.x - a.x) * f
  out.y = a.y + (b.y - a.y) * f
  out.a = Math.atan2(b.y - a.y, b.x - a.x)
  return out
}
//
// Its roots; its eyes' stalks (their roots behind its own); its leaflets,
// its stalk and vein; the broad leaves at its foot; the thorn in its beak
// and the jaws round it; its eyes; then the thorns in flight — one batch.
//
function onDraw(inst) {
  if (inst.hidden) return
  isOutOfView(inst) || addPlant(inst)
  inst.thorns.forEach(thorn => addFlying(inst, thorn))
  PolyBatch.flush(inst.batch, inst.k)
}
function addPlant(inst) {
  const { batch, colors } = inst
  const eyeW = EYE_STALK_W * inst.scale
  const eyeTip = EYE_STALK_TIP * inst.scale
  Foot.addRoots(batch, inst.foot, colors, CONTOUR_PAD, LIGHT_FRAC)
  inst.eyes.forEach(eye => addStalk(batch, eye.pts, eyeW, eyeTip, colors, CONTOUR_PAD, LIGHT_FRAC))
  addLeaflets(batch, inst.pts, inst.wBase, inst.wTip, inst.leaflets, colors, 1)
  addStalk(batch, inst.pts, inst.wBase, inst.wTip, colors, CONTOUR_PAD, LIGHT_FRAC)
  addStalkVein(batch, inst.pts, inst.veinPts, inst.wBase, inst.wTip, STALK_VEIN, inst.seed, colors.stalkVein)
  Foot.addBlades(batch, inst.foot, colors)
  addBeak(inst)
  inst.eyes.forEach(eye => addBulbEye(batch, eye.ball, colors, EYE_CONTOUR))
}
//
// The beak at its top: the thorn (as much as has grown) between its jaws,
// the jaws over its root.
//
function addBeak(inst) {
  const { batch, colors, tip, scale } = inst
  const a = tip.a
  const back = THORN_IN * scale
  const len = THORN_LEN * scale * inst.grow
  len > 0 && addSpike(batch, tip.x - Math.cos(a) * back, tip.y - Math.sin(a) * back, a, len, len * THORN_W, colors)
  const jaw = JAW_LEN * scale
  addLeafInk(batch, tip.x, tip.y, a - inst.gape, jaw, jaw * JAW_W, colors.stem, colors.stemLight, colors.contour)
  addLeafInk(batch, tip.x, tip.y, a + inst.gape, jaw, jaw * JAW_W, colors.stem, colors.stemLight, colors.contour)
}
//
// A thorn in flight or stuck (its tip at x, y), shorter as it sinks away.
//
function addFlying(inst, thorn) {
  const len = THORN_LEN * inst.scale * (1 - thorn.sink)
  if (len <= 0) return
  const view = inst.getView()
  if (thorn.x < view.left - len || thorn.x > view.right + len || thorn.y < view.top - len || thorn.y > view.bottom + len) return
  const c = Math.cos(thorn.a)
  const s = Math.sin(thorn.a)
  addSpike(inst.batch, thorn.x - c * len, thorn.y - s * len, thorn.a, len, len * THORN_W, inst.colors)
}
//
// Whether all of the plant lies out of sight.
//
function isOutOfView(inst) {
  const view = inst.getView()
  return inst.x + CULL_PAD < view.left || inst.x - CULL_PAD > view.right || inst.y - CULL_PAD > view.bottom || inst.y + CULL_PAD < view.top
}
