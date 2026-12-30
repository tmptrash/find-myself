import { getRGB } from '../../../utils/helper.js'
import * as HeroSeats from '../../../utils/hero-seats.js'
import * as Glow from '../utils/cave-glow.js'
import * as FireflyPicture from '../../forest/utils/forest-firefly-picture.js'
import { CAVE_CFG } from '../cfg.js'
//
// Cave fireflies: slow wandering sparks across the shaft, plus bursts of
// sparks where the hero comes back (they drift apart, flicker and fade).
// The wandering ones shy away from the hero when he comes near (SHY_*).
// Given a nest (the dry mushroom's big holes, setNest), a few of them are
// always at it: one flies to a hole and goes in, stays a while, comes out
// of a hole and flies off; as soon as one is off (or eaten on its way),
// the free one nearest the nest heads for it — so as many as ever wander
// the cave. On a hero standing still they settle (hero-seats.js: from
// HERO_REACH px off, over open air). The lights are drawn additively, the wanderers'
// all first, then their bodies.
//
const HERO_REACH = 260
const AMBIENT_SPEED = 22
const AMBIENT_TURN_RATE = 0.9
const FLICKER_SPEED_MIN = 1.2
const FLICKER_SPEED_RANGE = 2.4
const SPARK_FLICKER_DEPTH = 0.55
const CULL_PAD = 24
const CULL_PAD_X = 48
//
// Each looks as the forest's fireflies do (forest-firefly-picture.js): a small lamp hanging under a barely seen beetle, burning
// steadily, dimming for a moment now and then. Its size is SIZE.least..+range of that picture's; it turns to the way it goes at
// TURN_RATE a second once that is over TURN_FROM px/s, however it is carried there.
//
const SIZE = { least: 1.2, range: 1.2 }
const TURN_RATE = 6
const TURN_FROM = 5
const HALF = 0.5
//
// Burst sparks: launch speed, drag, lifetime and size.
//
const BURST_SPEED_MIN = 50
const BURST_SPEED_RANGE = 190
const BURST_UP_BIAS = 60
const BURST_DRAG = 1.6
const BURST_FLOAT = 14
const BURST_LIFE_MIN = 1.5
const BURST_LIFE_RANGE = 0.9
const BURST_GLOW_R_MIN = 6
const BURST_GLOW_R_RANGE = 7
const BURST_SPREAD_PX = 14
const CORE_GLOW_SCALE = 0.32
const SPARK_FLICKER_MULT = 3
const FULL_TURN = Math.PI * 2
//
// An ambient firefly eaten (by a fish, a runner) lights up again at once
// elsewhere — in the box it is given (over the lake, so the lake never
// runs out of them) or anywhere in the bounds — fading in over
// RELIGHT_FADE s, so there are always as many of them.
//
const RELIGHT_FADE = 1.5
//
// Given where the air is open (isOpen), they keep to it: each is placed
// at an open spot (OPEN_TRIES picks at most) and turns about where its
// next step would take it out of the open (one that is not in the open —
// just out of the nest — flies on freely till it is).
//
const OPEN_TRIES = 40
//
// They shy away from the hero coming at them through the air: within
// SHY_R px of him in a jump each is shoved off him at up to SHY_ACC px/s²
// (more the nearer), the shove dying away at SHY_DRAG per s, and heads on
// away — one standing on the ground they fly on through as they will.
//
const SHY_R = 70
const SHY_ACC = 900
const SHY_DRAG = 2.5
//
// The hero moving through the air sways them off his way: within WAKE_R
// px of him each is pushed away from him at WAKE_ACC px/s² per px/s of his
// speed (more the nearer, and the more he moves toward it: from
// WAKE_SIDE of that when he passes it by to all of it when he comes
// straight at it). His speed is read off his moves, eased at WAKE_EASE per
// s, and never taken past WAKE_MAX px/s (a respawn is no move).
//
const WAKE_R = 150
const WAKE_ACC = 2.5
const WAKE_SIDE = 0.35
const WAKE_EASE = 10
const WAKE_MAX = 900
//
// The nest: how many are at it, flying at NEST_SPEED px/s, turning toward
// their hole at up to NEST_TURN rad/s (within ARRIVE_R px of it straight
// at it, slowing to ARRIVE_SPEED), going in within ENTER_R px of it — they
// dim only over the last ENTER_FADE_R px, so each is seen to fly into its
// very hole; inside STAY..+RANGE s (the
// first ones a share of that, so they do not all come out at once); out
// of a hole headed away from the nest's middle (give or take LEAVE_SPREAD
// rad, LEAVE_UP rad up), lighting up over LEAVE_FADE s, free after
// LEAVE_TIME s. The one sent home is the nearest of PICK_SAMPLES free ones.
//
const NEST_COUNT = 4
const NEST_SPEED = 34
const NEST_TURN = 3
const ENTER_R = 1
const ENTER_FADE_R = 5
const ARRIVE_R = 20
const ARRIVE_SPEED = 12
const STAY = 6
const STAY_RANGE = 10
const LEAVE_SPREAD = 0.7
const LEAVE_UP = 0.5
const LEAVE_FADE = 0.6
const LEAVE_TIME = 2.2
const PICK_SAMPLES = 6
//
// Settling on a stalk-eye (setPerch): every PERCH_GAP_MIN..+RANGE s (no
// sooner than PERCH_RETRY s after none was near) one of a few picked free
// ones that has an eye within PERCH_REACH px flies to a spot on it
// (PERCH_SPEED px/s, turning at NEST_TURN — and, near the spot, fast
// enough to turn in within half the way left: at a fixed rate it circled
// the spot for good), sits there PERCH_STAY_MIN..+RANGE
// s, its light dimmed to PERCH_DIM of itself (eased at PERCH_EASE per s)
// and a faint glow PERCH_HALO_R px round it lighting the eye. A lone one
// then leaves as it came — or, PERCH_ALONE_SHAKE of the time, the eye
// shakes it off and it is flung off startled, STARTLE_SPEED px/s in a
// random way (the shove dies away as any: SHY_DRAG). PERCH_FLOCK_SHARE of
// the times the one that settles first draws more after it (a flock:
// `flock`): every PERCH_JOIN_MIN..+RANGE s another free one within
// PERCH_JOIN_REACH px of that eye settles on it, till PERCH_FLOCK sit
// there (the first waits PERCH_FLOCK_STAY s for them) — and PERCH_SHAKE_DELAY
// s after the last has landed the eye shakes them all off at once, hard,
// and they are flung off startled.
//
const PERCH_GAP_MIN = 10
const PERCH_GAP_RANGE = 15
const PERCH_RETRY = 1.5
const PERCH_ALONE_SHAKE = 0.3
const PERCH_FLOCK_SHARE = 0.5
const PERCH_FLOCK = 3
const PERCH_FLOCK_STAY = 14
const PERCH_JOIN_MIN = 1
const PERCH_JOIN_RANGE = 1.5
const PERCH_JOIN_REACH = 480
const PERCH_SHAKE_DELAY = 0.7
const PERCH_REACH = 360
const PERCH_SPEED = 55
const PERCH_SAMPLES = 8
const PERCH_STAY_MIN = 3
const PERCH_STAY_RANGE = 2.5
const PERCH_DIM = 0.55
const PERCH_EASE = 4
const PERCH_HALO_R = 26
const PERCH_HALO_OPACITY = 0.3
const PERCH_LAND_R = 2
const PERCH_BULB_SHARE = 0.6
const PERCH_ARC = Math.PI * 0.8
const PERCH_STALK_FROM = 0.45
const PERCH_STALK_RANGE = 0.5
const STARTLE_SPEED = 190
const STATE = { FREE: 'free', HOMING: 'homing', INSIDE: 'inside', LEAVING: 'leaving', PERCHING: 'perching', PERCHED: 'perched', ON_HERO: 'onHero' }

/**
 * Creates the ambient firefly swarm.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {{x1: number, y1: number, x2: number, y2: number}} cfg.bounds - World box they wander in
 * @param {number} cfg.count - Ambient firefly count
 * @param {(x: number, y: number) => boolean} [cfg.isOpen] - Open air at a point (else anywhere is)
 * @param {Array<{x: number, y: number}>|null} [cfg.kept] - Where they were kept (keep): each starts there (if it is open air in the box)
 * @returns {Object} Fireflies instance
 */
export function create(cfg) {
  const { k, bounds, count } = cfg
  Glow.create(k)
  const inst = {
    k,
    bounds,
    isOpen: cfg.isOpen ?? null,
    nest: null,
    ambient: [],
    sparks: [],
    look: FireflyPicture.create(k),
    glowRgb: getRGB(k, CAVE_CFG.colors.firefly),
    coreRgb: getRGB(k, CAVE_CFG.colors.fireflyCore),
    sparkRgbs: CAVE_CFG.colors.heroSpark.map(hex => getRGB(k, hex)),
    hero: { x: 0, y: 0, vx: 0, vy: 0, known: false },
    seats: HeroSeats.create(),
    flung: { x: 0, y: 0 },
    perch: null,
    perchIn: PERCH_GAP_MIN + Math.random() * PERCH_GAP_RANGE,
    flock: { eye: -1, want: 1, perching: 0, perched: 0, full: 0 },
    at: { x: 0, y: 0 }
  }
  for (let i = 0; i < count; i++) inst.ambient.push(newFirefly(keptSpot(inst, bounds, cfg.kept?.[i]) ?? openSpot(inst, bounds), 1))
  return inst
}

/**
 * How many ambient fireflies there are.
 * @param {Object} inst - Fireflies instance
 * @returns {number}
 */
export function count(inst) {
  return inst.ambient.length
}

/**
 * Sets how many ambient fireflies there are: new ones lit up in the open
 * air of the bounds (fading in), else the last ones put out.
 * @param {Object} inst - Fireflies instance
 * @param {number} n - How many
 */
export function setCount(inst, n) {
  inst.ambient.length = Math.min(inst.ambient.length, Math.max(0, n))
  while (inst.ambient.length < n) inst.ambient.push(newFirefly(openSpot(inst, inst.bounds), 0))
}

/**
 * Where the ambient fireflies are, to be kept (create puts them back
 * there).
 * @param {Object} inst - Fireflies instance
 * @returns {Array<{x: number, y: number}>}
 */
export function keep(inst) {
  return inst.ambient.map(f => ({ x: Math.round(f.x), y: Math.round(f.y) }))
}

/**
 * Gives the fireflies a nest to go in and out of (from then on NEST_COUNT
 * of them are always at it; they start inside).
 * @param {Object} inst - Fireflies instance
 * @param {{holes: Array<{x: number, y: number}>, x: number, top: number, foot: number}} nest - The holes (and the nest's middle line, top and foot)
 */
export function setNest(inst, nest) {
  inst.nest = { holes: nest.holes, x: nest.x, y: (nest.top + nest.foot) * HALF }
  inst.ambient.slice(0, NEST_COUNT).forEach((f, i) => goInside(f, STAY * i / NEST_COUNT + Math.random() * STAY_RANGE * HALF))
}

/**
 * Lets them settle on the stalk-eyes now and again (see PERCH_GAP_MIN).
 * @param {Object} inst - Fireflies instance
 * @param {Object} perch
 * @param {(x: number, y: number, r: number) => number} perch.pick - The eye nearest a point within r px that may be sat on (its index; -1: none)
 * @param {(eye: number, spot: Object, out: {x: number, y: number}) => boolean} perch.at - Where a spot on that eye is now (written to out; false: it may not be sat on any more)
 * @param {(eye: number, hard: boolean) => void} perch.shake - The eye shakes what sits on it off (hard: a flock)
 */
export function setPerch(inst, perch) {
  inst.perch = perch
}

/**
 * Bursts the hero into fireflies at a point.
 * @param {Object} inst - Fireflies instance
 * @param {number} x - Burst centre X
 * @param {number} y - Burst centre Y
 * @param {number} count - Spark count
 */
export function burst(inst, x, y, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * FULL_TURN
    const speed = BURST_SPEED_MIN + Math.random() * BURST_SPEED_RANGE
    const life = BURST_LIFE_MIN + Math.random() * BURST_LIFE_RANGE
    inst.sparks.push({
      x: x + (Math.random() - 0.5) * BURST_SPREAD_PX,
      y: y + (Math.random() - 0.5) * BURST_SPREAD_PX * 2,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - BURST_UP_BIAS,
      life,
      maxLife: life,
      r: BURST_GLOW_R_MIN + Math.random() * BURST_GLOW_R_RANGE,
      color: inst.sparkRgbs[i % inst.sparkRgbs.length],
      flickerSpeed: (FLICKER_SPEED_MIN + Math.random() * FLICKER_SPEED_RANGE) * SPARK_FLICKER_MULT,
      phase: Math.random() * FULL_TURN
    })
  }
}

/**
 * Calls fn with every ambient firefly a hunter may take (none in the nest or on the hero).
 * @param {Object} inst - Fireflies instance
 * @param {(f: {x: number, y: number}) => void} fn - Called per firefly
 */
export function forEachLit(inst, fn) {
  inst.ambient.forEach(f => f.state !== STATE.INSIDE && f.state !== STATE.ON_HERO && fn(f))
}

/**
 * An ambient firefly is eaten: it lights up again at once at a new spot in
 * a box (or anywhere in the bounds), fading in.
 * @param {Object} inst - Fireflies instance
 * @param {Object} f - The firefly (from forEachLit)
 * @param {{x1: number, y1: number, x2: number, y2: number}|null} [box=null] - Where it lights up again
 */
export function eat(inst, f, box = null) {
  const spot = openSpot(inst, box ?? inst.bounds)
  f.x = spot.x
  f.y = spot.y
  f.fade = 0
  f.vis = 1
  f.state = STATE.FREE
}

/**
 * Moves ambient fireflies (shying away from the hero in a jump) and ages
 * burst sparks.
 * @param {Object} inst - Fireflies instance
 * @param {{x: number, y: number}|null} [heroPos=null] - The hero's centre (null: none)
 * @param {boolean} [airborne=false] - Whether he is off the ground
 * @param {Object|null} [standing=null] - Hero instance while he stands still: they settle on him (null: they scatter)
 */
export function onUpdate(inst, heroPos = null, airborne = false, standing = null) {
  const dt = inst.k.dt()
  const { bounds } = inst
  const drag = Math.exp(-SHY_DRAG * dt)
  trackHero(inst, heroPos, dt)
  inst.perch && startPerch(inst, dt)
  callToHero(inst, standing, dt)
  inst.ambient.forEach(f => {
    if (f.state === STATE.ON_HERO) {
      stepOnHero(inst, f, dt)
      return
    }
    if (f.state === STATE.PERCHING || f.state === STATE.PERCHED) {
      stepPerch(inst, f, dt)
      return
    }
    if (f.state !== STATE.FREE) {
      stepNest(inst, f, dt)
      return
    }
    f.fade = Math.min(1, f.fade + dt / RELIGHT_FADE)
    f.heading += (Math.random() - 0.5) * AMBIENT_TURN_RATE * FULL_TURN * dt
    heroPos && airborne && shy(f, heroPos, dt)
    heroPos && sway(f, inst.hero, dt)
    f.vx *= drag
    f.vy *= drag
    const nx = f.x + (Math.cos(f.heading) * AMBIENT_SPEED + f.vx) * dt
    const ny = f.y + (Math.sin(f.heading) * AMBIENT_SPEED + f.vy) * dt
    if (inst.isOpen && !inst.isOpen(nx, ny) && inst.isOpen(f.x, f.y)) {
      f.heading += Math.PI
      f.vx = 0
      f.vy = 0
      return
    }
    f.x = nx
    f.y = ny
    const outX = f.x < bounds.x1 || f.x > bounds.x2
    const outY = f.y < bounds.y1 || f.y > bounds.y2
    outX && (f.heading = Math.PI - f.heading)
    outY && (f.heading = -f.heading)
    f.x = Math.max(bounds.x1, Math.min(bounds.x2, f.x))
    f.y = Math.max(bounds.y1, Math.min(bounds.y2, f.y))
  })
  inst.nest && sendHome(inst)
  for (let i = 0; i < inst.ambient.length; i++) burnOn(inst.ambient[i], dt, inst.k.time())
  const sparkDrag = Math.exp(-BURST_DRAG * dt)
  inst.sparks.forEach(s => {
    s.vx *= sparkDrag
    s.vy = s.vy * sparkDrag - BURST_FLOAT * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.life -= dt
  })
  inst.sparks = inst.sparks.filter(s => s.life > 0)
}

/**
 * Additive draw of every visible firefly and spark.
 * @param {Object} inst - Fireflies instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDraw(inst, view) {
  const k = inst.k
  const t = k.time()
  HeroSeats.settle(inst.seats, inst.ambient, k.dt())
  drawAmbient(inst, isAbroad, t, view)
  inst.sparks.forEach(s => {
    const fade = s.life / s.maxLife
    const flicker = flickerAt(t, s, SPARK_FLICKER_DEPTH)
    Glow.drawGlow(k, s.x, s.y, s.r, s.color, fade * flicker)
    Glow.drawGlow(k, s.x, s.y, s.r * CORE_GLOW_SCALE, inst.coreRgb, fade)
  })
}
/**
 * Additive draw of the ones flying to the nest or away from it, in front
 * of the nest (so each is seen going into a hole and coming out of one).
 * @param {Object} inst - Fireflies instance
 * @param {{left: number, top: number, right: number, bottom: number}} view - World rect in sight
 */
export function onDrawNest(inst, view) {
  const t = inst.k.time()
  drawAmbient(inst, isByNest, t, view)
}
//
// Its lamp burning on, and the way it is turned (sitting it stays as it is, whatever it is carried by).
//
function burnOn(f, dt, t) {
  FireflyPicture.burnLamp(f, dt, t)
  const pace = dt > 0 ? (f.x - f.lastX) / dt : 0
  f.lastX = f.x
  !f.sits && Math.abs(pace) > TURN_FROM && (f.facing += (Math.sign(pace) - f.facing) * Math.min(1, dt * TURN_RATE))
}
function isAbroad({ state }) {
  return state === STATE.FREE || state === STATE.PERCHING || state === STATE.PERCHED || state === STATE.ON_HERO
}
function isByNest({ state }) {
  return state === STATE.HOMING || state === STATE.LEAVING
}
//
// The wandering ones of a kind (`isOf`): all their glows, then all their bodies.
//
function drawAmbient(inst, isOf, t, view) {
  const { k, ambient, look } = inst
  for (let i = 0; i < ambient.length; i++) {
    const f = ambient[i]
    if (!isOf(f) || isOutOfView(f, view)) continue
    const seen = FireflyPicture.shownOf(f) * f.fade * f.vis * f.seen
    FireflyPicture.drawGlow(look, f.x, f.y, f.size, seen)
    f.state === STATE.PERCHED && Glow.drawGlow(k, f.x, f.y, PERCH_HALO_R, inst.glowRgb, PERCH_HALO_OPACITY * seen)
  }
  for (let i = 0; i < ambient.length; i++) {
    const f = ambient[i]
    if (!isOf(f) || isOutOfView(f, view)) continue
    const rests = f.sits || f.state === STATE.PERCHED
    FireflyPicture.drawBody(look, f.x, f.y, f.size, f.facing, rests ? 0 : t + f.phase, FireflyPicture.shownOf(f), f.fade * f.vis * f.seen)
  }
}
function isOutOfView(f, view) {
  return f.y < view.top - CULL_PAD || f.y > view.bottom + CULL_PAD || f.x < view.left - CULL_PAD_X || f.x > view.right + CULL_PAD_X
}
//
// One at the nest: flying to its hole (dimming as it gets there), inside
// till its stay is over, then out of a hole and away until it is free.
//
function stepNest(inst, f, dt) {
  if (f.state === STATE.INSIDE) {
    f.stay -= dt
    f.stay <= 0 && comeOut(inst, f)
    return
  }
  if (f.state === STATE.LEAVING) {
    f.fade = Math.min(1, f.fade + dt / LEAVE_FADE)
    f.leaveT -= dt
    f.leaveT <= 0 && (f.state = STATE.FREE)
    fly(f, NEST_SPEED, dt)
    return
  }
  f.fade = Math.min(1, f.fade + dt / RELIGHT_FADE)
  const dx = f.hole.x - f.x
  const dy = f.hole.y - f.y
  const d = Math.hypot(dx, dy)
  if (d <= ENTER_R) {
    goInside(f, STAY + Math.random() * STAY_RANGE)
    return
  }
  f.vis = Math.min(1, d / ENTER_FADE_R)
  const want = Math.atan2(dy, dx)
  const turn = Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading))
  f.heading = d < ARRIVE_R ? want : f.heading + Math.max(-NEST_TURN * dt, Math.min(NEST_TURN * dt, turn))
  const speed = d < ARRIVE_R ? ARRIVE_SPEED + (NEST_SPEED - ARRIVE_SPEED) * d / ARRIVE_R : NEST_SPEED
  fly(f, Math.min(speed, d / Math.max(dt, Number.EPSILON)), dt)
}
function fly(f, speed, dt) {
  f.x += Math.cos(f.heading) * speed * dt
  f.y += Math.sin(f.heading) * speed * dt
}
function goInside(f, stay) {
  f.state = STATE.INSIDE
  f.stay = stay
  f.vx = 0
  f.vy = 0
}
//
// Out of a hole, headed away from the nest's middle (and a little up),
// lighting up.
//
function comeOut(inst, f) {
  const hole = inst.nest.holes[Math.floor(Math.random() * inst.nest.holes.length)]
  f.x = hole.x
  f.y = hole.y
  f.heading = Math.atan2(hole.y - inst.nest.y, hole.x - inst.nest.x) + (Math.random() * 2 - 1) * LEAVE_SPREAD
  f.heading -= Math.cos(f.heading) > 0 ? LEAVE_UP : -LEAVE_UP
  f.fade = 0
  f.vis = 1
  f.leaveT = LEAVE_TIME
  f.state = STATE.LEAVING
}
//
// Keeps NEST_COUNT at the nest: the free one nearest it (of a few picked)
// heads for a hole.
//
function sendHome(inst) {
  const atNest = inst.ambient.filter(isAtNest).length
  if (atNest >= NEST_COUNT) return
  const free = inst.ambient.filter(f => f.state === STATE.FREE)
  if (!free.length) return
  let best = null
  for (let i = 0; i < PICK_SAMPLES; i++) {
    const f = free[Math.floor(Math.random() * free.length)]
    const d = Math.hypot(f.x - inst.nest.x, f.y - inst.nest.y)
    if (!best || d < best.d) best = { f, d }
  }
  best.f.hole = inst.nest.holes[Math.floor(Math.random() * inst.nest.holes.length)]
  best.f.state = STATE.HOMING
}
//
// Whether one is at the nest (flying to it, in it or out of it).
//
function isAtNest(f) {
  return f.state === STATE.HOMING || f.state === STATE.INSIDE || f.state === STATE.LEAVING
}
//
// Time to settle: once the gap is over (and no flock is on an eye now) one
// of a few free ones with a stalk-eye in reach sets off for a spot on it;
// a flock on an eye is looked after (see gatherFlock).
//
function startPerch(inst, dt) {
  inst.perchIn -= dt
  if (inst.flock.eye >= 0) return gatherFlock(inst, dt)
  if (inst.perchIn > 0) return
  const free = inst.ambient.filter(f => f.state === STATE.FREE)
  inst.perchIn = PERCH_RETRY
  for (let i = 0; i < PERCH_SAMPLES && free.length; i++) {
    const f = free[Math.floor(Math.random() * free.length)]
    const eye = inst.perch.pick(f.x, f.y, PERCH_REACH)
    if (eye < 0) continue
    const flock = inst.flock
    flock.eye = eye
    flock.want = Math.random() < PERCH_FLOCK_SHARE ? PERCH_FLOCK : 1
    flock.full = 0
    sendToEye(f, eye, flock.want > 1)
    inst.perchIn = flock.want > 1 ? PERCH_JOIN_MIN + Math.random() * PERCH_JOIN_RANGE : PERCH_GAP_MIN + Math.random() * PERCH_GAP_RANGE
    return
  }
}
//
// A free one set off for a random spot on an eye (`crowd`: it is one of a
// flock, so it waits there longer).
//
function sendToEye(f, eye, crowd) {
  f.eye = eye
  f.crowd = crowd
  f.spot = { bulb: Math.random() < PERCH_BULB_SHARE, a: -Math.PI * HALF + (Math.random() - HALF) * PERCH_ARC, u: PERCH_STALK_FROM + Math.random() * PERCH_STALK_RANGE, side: Math.random() < HALF ? -1 : 1 }
  f.state = STATE.PERCHING
}
//
// A flock's eye looked after every frame: the flock is over once none of it
// is on its way or sits there (the gap before the next one then runs from
// that); PERCH_FLOCK sitting there, the eye shakes them off after
// PERCH_SHAKE_DELAY s; fewer, and a free one within PERCH_JOIN_REACH px of
// the eye is called every PERCH_JOIN_MIN..+RANGE s. A lone one's is not
// looked after: it comes and goes as it likes.
//
function gatherFlock(inst, dt) {
  const flock = inst.flock
  countSeated(inst, flock)
  if (flock.perching + flock.perched === 0) {
    flock.eye = -1
    inst.perchIn = Math.max(inst.perchIn, PERCH_RETRY)
    return
  }
  if (flock.perched >= PERCH_FLOCK) {
    flock.full += dt
    flock.full >= PERCH_SHAKE_DELAY && shakeFlock(inst, flock)
    return
  }
  flock.full = 0
  if (flock.want <= 1 || inst.perchIn > 0 || flock.perching + flock.perched >= flock.want) return
  inst.perchIn = PERCH_RETRY
  const free = inst.ambient.filter(f => f.state === STATE.FREE)
  for (let i = 0; i < PERCH_SAMPLES && free.length; i++) {
    const f = free[Math.floor(Math.random() * free.length)]
    if (inst.perch.pick(f.x, f.y, PERCH_JOIN_REACH) !== flock.eye) continue
    sendToEye(f, flock.eye, true)
    inst.perchIn = PERCH_JOIN_MIN + Math.random() * PERCH_JOIN_RANGE
    return
  }
}
//
// How many are on their way to the flock's eye and how many sit on it
// (written to the flock).
//
function countSeated(inst, flock) {
  flock.perching = 0
  flock.perched = 0
  for (let i = 0; i < inst.ambient.length; i++) {
    const f = inst.ambient[i]
    if (f.eye !== flock.eye) continue
    f.state === STATE.PERCHING && flock.perching++
    f.state === STATE.PERCHED && flock.perched++
  }
}
//
// The flock's eye shakes them all off, hard: those sitting are flung off
// startled, those still on their way turn off as they were; the flock is
// over and the next settles after a gap.
//
function shakeFlock(inst, flock) {
  inst.perch.shake(flock.eye, true)
  for (let i = 0; i < inst.ambient.length; i++) {
    const f = inst.ambient[i]
    if (f.eye !== flock.eye) continue
    f.state === STATE.PERCHED && leaveEye(f, true)
    f.state === STATE.PERCHING && leaveEye(f, false)
  }
  flock.eye = -1
  inst.perchIn = PERCH_GAP_MIN + Math.random() * PERCH_GAP_RANGE
}
//
// One flying to its eye or sitting on it: it follows its spot as the eye
// sways; the eye no longer to be sat on (it has caught something, dried,
// is dying) and it flies off as it was; its time up, it leaves (leaveByItself).
//
function stepPerch(inst, f, dt) {
  const spot = inst.at
  if (!inst.perch.at(f.eye, f.spot, spot)) return leaveEye(f, false)
  f.vis += ((f.state === STATE.PERCHED ? PERCH_DIM : 1) - f.vis) * Math.min(1, PERCH_EASE * dt)
  if (f.state === STATE.PERCHED) {
    f.x = spot.x
    f.y = spot.y
    f.stay -= dt
    f.stay <= 0 && leaveByItself(inst, f)
    return
  }
  const dx = spot.x - f.x
  const dy = spot.y - f.y
  const d = Math.hypot(dx, dy)
  if (d <= PERCH_LAND_R) {
    f.state = STATE.PERCHED
    f.stay = f.crowd ? PERCH_FLOCK_STAY : PERCH_STAY_MIN + Math.random() * PERCH_STAY_RANGE
    return
  }
  const want = Math.atan2(dy, dx)
  const turn = Math.atan2(Math.sin(want - f.heading), Math.cos(want - f.heading))
  const most = Math.max(NEST_TURN, 2 * PERCH_SPEED / d) * dt
  f.heading += Math.max(-most, Math.min(most, turn))
  fly(f, Math.min(PERCH_SPEED, d / Math.max(dt, Number.EPSILON)), dt)
}
//
// A sitter's time is up: it flies off as it was — a lone one the eye
// shakes off now and again (PERCH_ALONE_SHAKE) and flings away startled.
//
function leaveByItself(inst, f) {
  const shaken = !f.crowd && Math.random() < PERCH_ALONE_SHAKE
  shaken && inst.perch.shake(f.eye, false)
  leaveEye(f, shaken)
}
//
// Off its eye, free again (startled: shoved off in a random way, its light
// up at once).
//
function leaveEye(f, startled) {
  f.state = STATE.FREE
  f.vis = 1
  if (!startled) return
  f.heading = Math.random() * FULL_TURN
  f.vx = Math.cos(f.heading) * STARTLE_SPEED
  f.vy = Math.sin(f.heading) * STARTLE_SPEED
}
//
// The hero standing still: now and then one more of those free near him sets off to sit on him.
//
function callToHero(inst, standing, dt) {
  HeroSeats.onUpdate(inst.seats, standing, dt)
  if (!standing) return
  const called = HeroSeats.invite(inst.seats, inst.ambient, HERO_REACH, f => f.state === STATE.FREE && isClearToHero(inst, f))
  called && (called.state = STATE.ON_HERO)
}
function isClearToHero({ isOpen, seats: { shape } }, f) {
  return !isOpen || isOpen((f.x + shape.x) * HALF, (f.y + shape.y) * HALF)
}
function stepOnHero(inst, f, dt) {
  f.fade = Math.min(1, f.fade + dt / RELIGHT_FADE)
  f.vis += ((f.sits ? PERCH_DIM : 1) - f.vis) * Math.min(1, PERCH_EASE * dt)
  if (HeroSeats.carry(inst.seats, f, dt, inst.flung)) return
  f.state = STATE.FREE
  f.vis = 1
  f.vx = inst.flung.x
  f.vy = inst.flung.y
  f.heading = Math.atan2(f.vy, f.vx)
}
//
// The hero's place and speed (read off how far he moved since the last
// frame, eased; none while he is gone).
//
function trackHero(inst, heroPos, dt) {
  const h = inst.hero
  if (!heroPos || dt <= 0) {
    h.known = false
    return
  }
  const vx = h.known ? (heroPos.x - h.x) / dt : 0
  const vy = h.known ? (heroPos.y - h.y) / dt : 0
  const real = Math.hypot(vx, vy) < WAKE_MAX
  const k = Math.min(1, WAKE_EASE * dt)
  h.vx += ((real ? vx : 0) - h.vx) * k
  h.vy += ((real ? vy : 0) - h.vy) * k
  h.x = heroPos.x
  h.y = heroPos.y
  h.known = true
}
//
// Swayed off the moving hero's way: pushed away from him, the harder the
// faster and nearer he is and the more he comes at it.
//
function sway(f, hero, dt) {
  const dx = f.x - hero.x
  const dy = f.y - hero.y
  const d = Math.hypot(dx, dy)
  const speed = Math.hypot(hero.vx, hero.vy)
  if (d >= WAKE_R || d <= 0 || speed <= 0) return
  const toward = Math.max(0, (hero.vx * dx + hero.vy * dy) / (speed * d))
  const acc = WAKE_ACC * speed * (1 - d / WAKE_R) * (WAKE_SIDE + (1 - WAKE_SIDE) * toward) * dt
  f.vx += dx / d * acc
  f.vy += dy / d * acc
}
//
// Near the hero: shoved off him (the nearer the harder), heading away.
//
function shy(f, heroPos, dt) {
  const dx = f.x - heroPos.x
  const dy = f.y - heroPos.y
  const d = Math.hypot(dx, dy)
  if (d >= SHY_R || d <= 0) return
  const acc = SHY_ACC * (1 - d / SHY_R) * dt
  f.vx += dx / d * acc
  f.vy += dy / d * acc
  f.heading = Math.atan2(dy, dx)
}
//
// A spot in a box, in the open air when that is known (the last pick if
// none was open).
//
//
// A kept spot, if it is still in the box and in open air (null: not).
//
function keptSpot(inst, box, was) {
  if (!was || !Number.isFinite(was.x) || !Number.isFinite(was.y)) return null
  const inside = was.x >= box.x1 && was.x <= box.x2 && was.y >= box.y1 && was.y <= box.y2
  return inside && (!inst.isOpen || inst.isOpen(was.x, was.y)) ? { x: was.x, y: was.y } : null
}
//
// A free ambient firefly at a spot, lit `fade` of the way.
//
function newFirefly(spot, fade) {
  return {
    x: spot.x,
    y: spot.y,
    heading: Math.random() * FULL_TURN,
    lastX: spot.x,
    size: SIZE.least + Math.random() * SIZE.range,
    facing: Math.random() < HALF ? -1 : 1,
    phase: Math.random() * FULL_TURN,
    ...FireflyPicture.newLamp(),
    fade,
    vis: 1,
    vx: 0,
    vy: 0,
    state: STATE.FREE,
    hole: null,
    eye: -1,
    crowd: false,
    spot: null,
    stay: 0,
    leaveT: 0,
    ...HeroSeats.newSitter()
  }
}
function openSpot(inst, box) {
  let spot = null
  for (let i = 0; i < OPEN_TRIES; i++) {
    spot = { x: box.x1 + Math.random() * (box.x2 - box.x1), y: box.y1 + Math.random() * (box.y2 - box.y1) }
    if (!inst.isOpen || inst.isOpen(spot.x, spot.y)) return spot
  }
  return spot
}
//
// Brightness 1 → (1 - depth) following a spark's own sine.
//
function flickerAt(t, light, depth) {
  const wave = (1 + Math.sin(t * light.flickerSpeed + light.phase)) / 2
  return 1 - depth * wave
}
