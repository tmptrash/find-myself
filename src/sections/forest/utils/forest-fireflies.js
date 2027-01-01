import { CFG } from '../../../cfg.js'
import * as FireflyPerch from '../../../utils/firefly-perch.js'
import * as HeroSeats from '../../../utils/hero-seats.js'
import * as FireflyPicture from './forest-firefly-picture.js'
import * as FlyPicture from './forest-fly-picture.js'
//
// The forest's flies and fireflies (midges in the code): in the level they are small flies (`areFlies`), in the
// menu and on the ready screen fireflies. Swarms hanging over the lake, the stump and a
// stalk-eye (createForestMidges, gatherForestMidges), or strewn over a whole view, as on the ready
// screen (createStrewnMidges) — so nothing of a level's own is to be imported here.
//
//
// The midges: how fast they fly, how big they are.
//
const MIDGE_SPEED_MIN = 8
const MIDGE_SPEED_MAX = 22
const MIDGE_RADIUS_MIN = 1.2
const MIDGE_RADIUS_MAX = 2.4
//
// Per-midge oscillation frequencies — randomized around these bases so every
// midge traces its own wander curve instead of a shared shape offset only by
// phase (which reads as the same trajectory repeated with a time delay).
//
const MIDGE_FREQ_DRIFT_X_BASE = 2.1
const MIDGE_FREQ_DRIFT_Y_BASE = 2.7
const MIDGE_FREQ_WANDER_X_BASE = 3.2
const MIDGE_FREQ_WANDER_Y_BASE = 2.4
const MIDGE_FREQ_VARIANCE = 0.4
const MIDGE_Z = 14
//
// They are fireflies: each has a lamp that burns steadily and dims for a moment now and then (forest-firefly-picture.js). Burning
// it rises slowly (at LIFT px/s) and sinks (SINK) as its lamp is down, so the light draws a little hook in the air, as the real
// ones do. It faces the way it flies (turning at TURN_RATE per s, once it goes faster
// than TURN_FROM px/s; sitting it stays as it is, whatever it is carried by), its body hanging with the tail down, its lamp there.
//
const HALF = 0.5
const LIFT = 1.4
const SINK = 17
const TURN_RATE = 6
//
// Flies have no lamp: they wander in loops, for FLY.least..+range s bearing off by up to FLY.bend rad a second at up to
// FLY.pace px/s, or, by FLY.hover, all but hang where they are. Both the bearing off and the pace are taken up gently
// (FLY.ease a second): a new way or pace taken at once, they jerked about.
//
const FLY = { pace: 38, slow: 6, least: 0.7, range: 1.8, bend: 3.4, ease: 2.2, hover: 0.3, flat: 0.65 }
const TURN_FROM = 3
//
// The flies over the stump hang this far higher over its top than others do over their thing (px): clear of the wood and
// of who stands on it, but within the apple bug's reach from the stump's side (forest-bug-hunt.js).
//
export const STUMP_FLIES_UP = 45
//
// Skip midges that sit well outside the current camera window.
//
const MIDGE_DRAW_CULL_PAD = 48
//
// A small swarm hangs over the lake's tree-side end (the apple bug hunts
// it from the shore): its band, from the lake's right edge and the floor.
//
const MIDGE_LAKE_COUNT = 9
//
// One over all the rest of the water, higher and wider.
//
const MIDGE_WATER_COUNT = 25
const MIDGE_WATER_TOP = 120
const MIDGE_WATER_BOTTOM = 14
const MIDGE_WATER_INSET = 10
//
// One hangs over a single thing (gatherForestMidges): so many, so far to its sides, from so
// low to so high over it (px).
//
const MIDGE_OVER = { count: 11, side: 72, low: 14, high: 100 }
const MIDGE_LAKE_SPAN = 100
const MIDGE_LAKE_PAST_EDGE = 6
const MIDGE_LAKE_TOP = 62
const MIDGE_LAKE_BOTTOM = 22
//
// A caught midge comes back unseen: after a while, somewhere else in its
// role's band, swelling from nothing over MIDGE_REGROW_SEC. A lake midge
// comes back in the band's shore-side MIDGE_LAKE_RESPAWN_SHARE, where the
// bug hunting from the shore reaches, and swells slowly
// (MIDGE_LAKE_REGROW_SEC): the swarm by it fills in again bit by bit.
//
const MIDGE_RESPAWN_MIN_SEC = 2.5
const MIDGE_RESPAWN_RANGE_SEC = 3
const MIDGE_REGROW_SEC = 1.6
const MIDGE_LAKE_RESPAWN_SHARE = 0.5
const MIDGE_LAKE_REGROW_SEC = 3
//
// How fast a midge's drift dies away (1/s), the same at any frame rate.
//
const MIDGE_DRIFT_DECAY = 1.2
//
// They shy off the hero: while he moves (faster than SHY.from px/s; a leap of over SHY.leap px in a
// frame is a comeback, no move) every one whose own place lies within SHY.near px of his middle is
// afraid of him — its fear up in SHY.rise s, gone in SHY.calm s once he stands or is far — and is
// to be out of that ring: off its place by as much as that lies in it, away from him and a little
// up (SHY.lift). It has weight and gets there as on a soft spring with no swing past (SHY.out, back home
// SHY.back: 1/s), never faster than SHY.pace px/s: sent there at once, they jerked round him as he
// jumped among them. Its own place — where its
// wander has it in its swarm's band — is not changed by him: with him standing they are all back
// there, past him too, but behind his back: within ROOM px of his middle those that neither sit on him nor come to
// him nor have left him within the last LEAVES s are drawn under him (BEHIND_Z) — hanging in the air before him
// they seemed to sit on him and not to move as he bent. Once he stands a few of those within SEATS_REACH px settle on him
// (hero-seats.js), and as he runs or jumps they are flung off him back to their places.
//
const SEATS_REACH = 170
const SHY_LEAST = 0.01
const ROOM = { x: 44, y: 62 }
const LEAVES = 1.2
const BEHIND_Z = CFG.visual.zIndex.player - 0.5
const SHY = { near: 96, from: 40, leap: 120, rise: 0.28, calm: 1, out: 5.5, back: 2.8, pace: 190, lift: 0.4 }
const MIDGE_LEAST_DT = 0.001
//
// One far behind goes out of sight past what stands before it, and comes out again, softly (`open`: how much of it shows, OPEN_RATE a second).
//
const OPEN_RATE = 7
const OPEN_LEAST = 0.02
//
// Strewn ones are drawn in three layers: those flying, those sitting on what stands behind whoever walks
// by, and those at a spot in front of him.
//
const LAYER = { FLYING: 0, RESTING: 1, FRONT: 2, BEHIND: 3 }
/**
 * Creates the midges: a swarm over the lake, thicker by its shore. More
 * swarms come by gatherForestMidges.
 * @param {Object} k - Kaplay instance
 * @param {number} floorY - Floor Y
 * @param {Object} opts - Options
 * @param {number} opts.lakeX1 - Lake's left edge
 * @param {number} opts.lakeX2 - Lake's right edge
 * @param {number} [opts.z=MIDGE_Z] - Draw layer
 * @param {boolean} [opts.areFlies=false] - Small flies, not fireflies
 * @returns {Object} Midges controller (`usual`: how many there are at first)
 */
export function createForestMidges(k, floorY, { lakeX1, lakeX2, z = MIDGE_Z, areFlies = false }) {
  const ctrl = newMidges(k, areFlies)
  addSwarm(ctrl, 'lake', MIDGE_LAKE_COUNT, {
    minX: lakeX2 - MIDGE_LAKE_SPAN,
    maxX: lakeX2 + MIDGE_LAKE_PAST_EDGE,
    minY: floorY - MIDGE_LAKE_TOP,
    maxY: floorY - MIDGE_LAKE_BOTTOM
  })
  addSwarm(ctrl, 'water', MIDGE_WATER_COUNT, {
    minX: lakeX1 + MIDGE_WATER_INSET,
    maxX: lakeX2 - MIDGE_WATER_INSET,
    minY: floorY - MIDGE_WATER_TOP,
    maxY: floorY - MIDGE_WATER_BOTTOM
  })
  addMidgesLayer(ctrl, z)
  addMidgesLayer(ctrl, BEHIND_Z, LAYER.BEHIND)
  return ctrl
}

/**
 * Creates midges strewn over a whole view, all of them drawn whatever the camera.
 * @param {Object} k - Kaplay instance
 * @param {{minX: number, maxX: number, minY: number, maxY: number}} band - Where they fly
 * @param {number} count - How many
 * @param {number} z - Draw layer
 * @param {Object} rest - Where they rest
 * @param {Array<Array<Object>>} rest.spots - The spots by kind (FireflyPerch.create)
 * @param {number} rest.z - Draw layer of those resting there
 * @param {number} rest.frontZ - The same for spots in front of the hero
 * @returns {Object} Midges controller
 */
export function createStrewnMidges(k, band, count, z, { spots, z: restZ, frontZ }) {
  const ctrl = newMidges(k)
  ctrl.isWhole = true
  ctrl.perches = FireflyPerch.create(spots)
  addSwarm(ctrl, 'view', count, band)
  FireflyPerch.seat(ctrl.perches, ctrl.midges)
  addMidgesLayer(ctrl, z)
  addMidgesLayer(ctrl, restZ, LAYER.RESTING)
  addMidgesLayer(ctrl, frontZ, LAYER.FRONT)
  return ctrl
}

/**
 * Creates fireflies strewn over a view far behind: smaller, slower and fainter, the colour of the air there; what stands nearer hides them.
 * @param {Object} k - Kaplay instance
 * @param {{minX: number, maxX: number, minY: number, maxY: number}} band - Where they fly
 * @param {number} count - How many
 * @param {number} z - Draw layer
 * @param {Object} depth - Their look there (FireflyPicture.create)
 * @param {(x: number, y: number) => number} coveredAt - How much of a point is hidden by what stands before them: 0 … 1
 * @returns {Object} Midges controller
 */
export function createDeepFireflies(k, band, count, z, depth, coveredAt) {
  const ctrl = { ...newMidges(k), isWhole: true, look: FireflyPicture.create(k, depth), pace: depth.size, coveredAt }
  addSwarm(ctrl, 'view', count, band)
  ctrl.midges.forEach(m => (m.open = 1 - coveredAt(m.x, m.y)))
  addMidgesLayer(ctrl, z)
  return ctrl
}

/**
 * Whether the strewn midges may rest: when not, all that do lift off.
 * @param {Object} ctrl - Midges controller
 * @param {boolean} isCalm
 */
export function setMidgesCalm(ctrl, isCalm) {
  ctrl.perches.isCalm = isCalm
}

/**
 * Has one more swarm hang over a single thing.
 * @param {Object} ctrl - Midges controller
 * @param {string} role - The swarm's name
 * @param {{x: number, y: number}} at - The top of what it hangs over
 * @param {number} [scale=1] - The scene's size over the level's
 */
export function gatherForestMidges(ctrl, role, { x, y }, scale = 1) {
  const { count, side, low, high } = MIDGE_OVER
  addSwarm(ctrl, role, count, { minX: x - side * scale, maxX: x + side * scale, minY: y - high * scale, maxY: y - low * scale })
}
/**
 * Makes or takes away midges till there are n (new ones go to the
 * swarms in turn).
 * @param {Object} ctrl - Midges controller
 * @param {number} n - How many
 */
export function setForestMidgeCount(ctrl, n) {
  const roles = Object.keys(ctrl.bands)
  ctrl.midges.length > n && (ctrl.midges.length = n)
  while (ctrl.midges.length < n) spreadMidges(ctrl, 1, roles[ctrl.midges.length % roles.length])
}
/**
 * Advances midge wander inside each role's bounds.
 * @param {Object} ctrl - Midges controller
 * @param {number} dt - Delta time
 * @param {number} [worldLife=1] - Post-L meditation fade (0 = frozen/hidden)
 * @param {{x: number, y: number}|null} [hero=null] - The hero's middle, if he is about: they shy off him (see SHY)
 * @param {Object|null} [standing=null] - Hero instance while he stands still: they settle on him
 */
export function updateForestMidges(ctrl, dt, worldLife = 0, hero = null, standing = null) {
  if (!ctrl?.midges) return
  ctrl.worldLife = worldLife
  if (worldLife < 0.02) return
  noteScare(ctrl.scare, hero, dt)
  HeroSeats.onUpdate(ctrl.seats, standing, dt)
  ctrl.perches && FireflyPerch.onUpdate(ctrl.perches, ctrl.midges, dt)
  standing && HeroSeats.invite(ctrl.seats, ctrl.midges, SEATS_REACH, isForestMidgeFree)
  const t = performance.now() * 0.001
  const move = worldLife * ctrl.pace
  const ease = Math.exp(-MIDGE_DRIFT_DECAY * dt)
  for (const m of ctrl.midges) {
    const bounds = ctrl.bands[m.role]
    if (m.caught) {
      tickCaughtMidge(m, bounds, dt)
      continue
    }
    m.grow = Math.min(1, m.grow + dt / (m.role === 'lake' ? MIDGE_LAKE_REGROW_SEC : MIDGE_REGROW_SEC))
    m.driftVx += Math.sin(t * m.freqDriftX + m.phase) * 18 * dt * move
    m.driftVy += Math.cos(t * m.freqDriftY + m.phaseY) * 14 * dt * move
    m.driftVx *= ease
    m.driftVy *= ease
    const sp = m.speed * dt * move
    m.ownX += m.driftVx * dt * move + Math.sin(t * m.freqWanderX + m.phase) * sp
    m.ownY += m.driftVy * dt * move + Math.cos(t * m.freqWanderY + m.phaseY) * sp * 0.7
    ctrl.areFlies ? loopAbout(m, dt * move) : burnMidge(m, dt, t, bounds)
    if (m.ownX < bounds.minX) { m.ownX = bounds.minX; m.driftVx = Math.abs(m.driftVx) }
    if (m.ownX > bounds.maxX) { m.ownX = bounds.maxX; m.driftVx = -Math.abs(m.driftVx) }
    if (m.ownY < bounds.minY) { m.ownY = bounds.minY; m.driftVy = Math.abs(m.driftVy) }
    if (m.ownY > bounds.maxY) { m.ownY = bounds.maxY; m.driftVy = -Math.abs(m.driftVy) }
    if (m.seat >= 0) stepOnHero(ctrl, m, dt)
    else if (FireflyPerch.isAway(m)) stepAway(ctrl, m, dt)
    else stepFree(ctrl, m, dt)
    const pace = (m.x - m.lastX) / Math.max(dt, MIDGE_LEAST_DT)
    m.lastX = m.x
    placeByHero(ctrl.scare, m, dt)
    ctrl.coveredAt && (m.open += (1 - ctrl.coveredAt(m.x, m.y) - m.open) * Math.min(1, dt * OPEN_RATE))
    !m.sits && Math.abs(pace) > TURN_FROM && (m.facing += (Math.sign(pace) - m.facing) * Math.min(1, dt * TURN_RATE))
  }
}
/**
 * The grown midges near a world X (a hunter picks its prey).
 * @param {Object|null} ctrl - Midges controller
 * @param {number} x - World X
 * @param {number} reach - Farthest to either side
 * @returns {Array<Object>} Midges
 */
export function freeForestMidges(ctrl, x, reach) {
  if (!ctrl || ctrl.hidden) return []
  return ctrl.midges.filter(m => isForestMidgeFree(m) && Math.abs(m.x - x) < reach)
}

/**
 * Draws a midge somewhere else (on a hunter's tongue), its lamp going out.
 * @param {Object} ctrl - Midges controller
 * @param {Object} m - Midge
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function drawForestMidgeAt(ctrl, m, x, y) {
  if (ctrl.areFlies) return FlyPicture.onDraw(ctrl.look, x, y, m.radius, m.facing, 0, true)
  FireflyPicture.drawGlow(ctrl.look, x, y, m.radius, FireflyPicture.GLIMMER)
  FireflyPicture.drawBody(ctrl.look, x, y, m.radius, m.facing, 0, FireflyPicture.GLIMMER)
}

/**
 * The colour of a chewed midge.
 * @param {Object} ctrl - Midges controller
 * @returns {Object} Kaplay colour
 */
export function forestMidgeColor({ k, areFlies }) {
  return areFlies ? FlyPicture.bodyColor(k) : FireflyPicture.lampColor(k)
}

/**
 * A midge is caught: it stops drawing and flying, and comes back elsewhere
 * after a while (the swarm never thins out).
 * @param {Object} m - Midge
 */
export function catchForestMidge(m) {
  m.caught = true
  m.respawnLeft = MIDGE_RESPAWN_MIN_SEC + Math.random() * MIDGE_RESPAWN_RANGE_SEC
}

/**
 * Whether one may be hunted: neither caught, nor too small yet, nor on the hero or on its way to him.
 * @param {Object} m - Midge
 * @returns {boolean}
 */
export function isForestMidgeFree(m) {
  return !m.caught && m.grow >= 1 && m.seat < 0
}

/**
 * A midge flees who is after it: it goes on from there (and keeps to its swarm's room).
 * @param {Object} m - Midge
 * @param {number} dx - How far this frame (px)
 * @param {number} dy
 */
export function moveForestMidge(m, dx, dy) {
  m.ownX += dx
  m.ownY += dy
}

//
// No midges yet.
//
function newMidges(k, areFlies = false) {
  return { k, areFlies, midges: [], bands: {}, usual: 0, isWhole: false, pace: 1, coveredAt: null, perches: null, look: (areFlies ? FlyPicture : FireflyPicture).create(k), scare: { x: 0, y: 0, isNear: false, isMoving: false }, seats: HeroSeats.create(), flung: { x: 0, y: 0 } }
}
function addMidgesLayer(ctrl, z, layer = LAYER.FLYING) {
  ctrl.k.add([ctrl.k.z(z), { draw: () => drawForestMidges(ctrl.k, ctrl, layer) }])
}
//
// A swarm that keeps to a band.
//
//
function addSwarm(ctrl, role, count, band) {
  ctrl.bands[role] = band
  ctrl.usual += count
  spreadMidges(ctrl, count, role)
}
//
// Midges spread evenly along a swarm's band, each at any height in it.
//
function spreadMidges({ midges, bands }, count, role) {
  const { minX, maxX, minY, maxY } = bands[role]
  for (let i = 0; i < count; i++) {
    midges.push(makeMidge(minX + (i + Math.random()) / count * (maxX - minX), minY + Math.random() * (maxY - minY), role))
  }
}
function makeMidge(x, y, role) {
  const freqMul = () => 1 + (Math.random() - 0.5) * 2 * MIDGE_FREQ_VARIANCE
  return {
    x,
    y,
    ownX: x,
    ownY: y,
    offX: 0,
    offY: 0,
    offVx: 0,
    offVy: 0,
    fear: 0,
    isBehind: false,
    offHimFor: Infinity,
    role,
    radius: MIDGE_RADIUS_MIN + Math.random() * (MIDGE_RADIUS_MAX - MIDGE_RADIUS_MIN),
    speed: MIDGE_SPEED_MIN + Math.random() * (MIDGE_SPEED_MAX - MIDGE_SPEED_MIN),
    phase: Math.random() * Math.PI * 2,
    phaseY: Math.random() * Math.PI * 2,
    freqDriftX: MIDGE_FREQ_DRIFT_X_BASE * freqMul(),
    freqDriftY: MIDGE_FREQ_DRIFT_Y_BASE * freqMul(),
    freqWanderX: MIDGE_FREQ_WANDER_X_BASE * freqMul(),
    freqWanderY: MIDGE_FREQ_WANDER_Y_BASE * freqMul(),
    driftVx: (Math.random() - 0.5) * 14,
    driftVy: (Math.random() - 0.5) * 10,
    grow: 1,
    open: 1,
    ...FireflyPicture.newLamp(),
    facing: Math.random() < 0.5 ? -1 : 1,
    lastX: x,
    beat: Math.random(),
    loop: { left: 0, way: Math.random() * Math.PI * 2, bend: 0, wantBend: 0, pace: 0, wantPace: 0 },
    caught: false,
    respawnLeft: 0,
    ...HeroSeats.newSitter(),
    ...FireflyPerch.newPercher()
  }
}
function stepFree(ctrl, m, dt) {
  shyOff(m, ctrl.scare, dt)
  m.x = m.ownX + m.offX
  m.y = m.ownY + m.offY
}
//
// On the hero or on its way to him: how far off its own place that is, is kept up, so it
// comes back there from wherever he lets it go.
//
function stepOnHero(ctrl, m, dt) {
  const stays = HeroSeats.carry(ctrl.seats, m, dt, ctrl.flung)
  m.seat >= 0 && !m.sits && (m.facing += (Math.sign(Math.cos(m.seatWay)) - m.facing) * Math.min(1, dt * TURN_RATE))
  m.offX = m.x - m.ownX
  m.offY = m.y - m.ownY
  m.offVx = stays ? 0 : ctrl.flung.x
  m.offVy = stays ? 0 : ctrl.flung.y
}
//
// At a spot it rests on, on its way there or home: how far off its own place that is, is kept up here too.
//
function stepAway(ctrl, m, dt) {
  FireflyPerch.carry(ctrl.perches, m, dt)
  m.offX = m.x - m.ownX
  m.offY = m.y - m.ownY
  m.offVx = m.offVy = 0
}
//
// A caught midge waits out of sight, then turns up at a random spot of its
// band (a lake one on the band's shore side), still too small to see.
//
function tickCaughtMidge(m, bounds, dt) {
  m.respawnLeft -= dt
  if (m.respawnLeft > 0) return
  m.caught = false
  m.grow = 0
  const share = m.role === 'lake' ? MIDGE_LAKE_RESPAWN_SHARE : 1
  m.ownX = bounds.maxX - Math.random() * (bounds.maxX - bounds.minX) * share
  m.ownY = bounds.minY + Math.random() * (bounds.maxY - bounds.minY)
  m.x = m.lastX = m.ownX
  m.y = m.ownY
  m.offX = m.offY = m.offVx = m.offVy = m.fear = 0
}
//
// Where the hero is and whether he moves (see SHY), from where he was a frame ago.
//
function noteScare(scare, hero, dt) {
  const moved = hero && scare.isNear ? Math.hypot(hero.x - scare.x, hero.y - scare.y) : 0
  scare.isMoving = moved > SHY.from * dt && moved < SHY.leap
  scare.isNear = Boolean(hero)
  if (!hero) return
  scare.x = hero.x
  scare.y = hero.y
}
//
// A midge's fear of the hero and how far off its own place that has it (see SHY).
//
function shyOff(m, scare, dt) {
  const dx = m.ownX - scare.x
  const dy = m.ownY - scare.y
  const far = Math.hypot(dx, dy)
  const inRing = scare.isNear && far < SHY.near
  m.fear += ((inRing && scare.isMoving ? 1 : 0) - m.fear) * Math.min(1, dt / (inRing && scare.isMoving ? SHY.rise : SHY.calm))
  if (m.fear < SHY_LEAST && Math.abs(m.offX) + Math.abs(m.offY) + Math.abs(m.offVx) + Math.abs(m.offVy) < SHY_LEAST) {
    m.offX = m.offY = m.offVx = m.offVy = 0
    return
  }
  const push = inRing ? (SHY.near - far) * m.fear : 0
  const away = far > SHY_LEAST ? dx / far : m.facing
  const up = (far > SHY_LEAST ? dy / far : 0) - SHY.lift
  const long = Math.hypot(away, up) || 1
  const stiff = push > Math.hypot(m.offX, m.offY) ? SHY.out : SHY.back
  const lost = 1 + 2 * stiff * dt
  m.offVx = (m.offVx + (away / long * push - m.offX) * stiff * stiff * dt) / lost
  m.offVy = (m.offVy + (up / long * push - m.offY) * stiff * stiff * dt) / lost
  const over = Math.max(1, Math.hypot(m.offVx, m.offVy) / SHY.pace)
  m.offVx /= over
  m.offVy /= over
  m.offX += m.offVx * dt
  m.offY += m.offVy * dt
}
//
// Whether it flies behind him (see ROOM).
//
function placeByHero(scare, m, dt) {
  m.offHimFor = m.seat >= 0 ? 0 : m.offHimFor + dt
  m.isBehind = m.offHimFor > LEAVES && scare.isNear && Math.abs(m.x - scare.x) < ROOM.x && Math.abs(m.y - scare.y) < ROOM.y
}
//
// Its lamp and what it does to its flight.
//
function burnMidge(m, dt, t, { minY }) {
  const lamp = FireflyPicture.burnLamp(m, dt, t)
  m.ownY += ((m.ownY > minY ? -LIFT * lamp : 0) + SINK * (1 - lamp)) * dt
}
//
// A fly's loops (see FLY).
//
function loopAbout(m, dt) {
  const { loop } = m
  loop.left -= dt
  if (loop.left < 0) {
    loop.left = FLY.least + Math.random() * FLY.range
    loop.wantBend = (Math.random() - HALF) * 2 * FLY.bend
    loop.wantPace = Math.random() < FLY.hover ? FLY.slow : FLY.slow + Math.random() * (FLY.pace - FLY.slow)
  }
  const share = 1 - Math.exp(-FLY.ease * dt)
  loop.bend += (loop.wantBend - loop.bend) * share
  loop.pace += (loop.wantPace - loop.pace) * share
  loop.way += loop.bend * dt
  m.ownX += Math.cos(loop.way) * loop.pace * dt
  m.ownY += Math.sin(loop.way) * loop.pace * FLY.flat * dt
}
//
// All the glows, then all the bodies: a batch each, of one layer (LAYER).
//
function drawForestMidges(k, ctrl, layer) {
  const life = ctrl.worldLife ?? 0
  if (life < 0.02 || ctrl.hidden) return
  const camX = k.getCamPos().x
  const camScale = k.getCamScale()
  const zoom = (typeof camScale === 'object' ? camScale.x : camScale) || 1
  const half = ctrl.isWhole ? Infinity : k.width() / (2 * zoom) + MIDGE_DRAW_CULL_PAD
  const time = k.time()
  layer === LAYER.FLYING && HeroSeats.settle(ctrl.seats, ctrl.midges, k.dt())
  if (ctrl.areFlies) return drawFlies(ctrl, layer, camX, half, time, life)
  for (const m of ctrl.midges) {
    layerOf(m) === layer && isMidgeSeen(m, camX, half) && FireflyPicture.drawGlow(ctrl.look, m.x, m.y, m.radius * m.grow, FireflyPicture.shownOf(m) * life * m.seen * m.open)
  }
  for (const m of ctrl.midges) {
    layerOf(m) === layer && isMidgeSeen(m, camX, half) && FireflyPicture.drawBody(ctrl.look, m.x, m.y, m.radius * m.grow, m.facing, m.sits ? 0 : time + m.beat, FireflyPicture.shownOf(m), life * m.seen * m.open)
  }
}
function drawFlies(ctrl, layer, camX, half, time, life) {
  for (const m of ctrl.midges) {
    layerOf(m) === layer && isMidgeSeen(m, camX, half) && FlyPicture.onDraw(ctrl.look, m.x, m.y, m.radius * m.grow, m.facing, time + m.beat, Boolean(m.sits), life * m.seen)
  }
}
function layerOf({ isBehind, isFront, perch, sits }) {
  if (isBehind) return LAYER.BEHIND
  if (isFront) return LAYER.FRONT
  return perch && sits ? LAYER.RESTING : LAYER.FLYING
}
function isMidgeSeen(m, camX, half) {
  return !m.caught && m.seen > 0 && m.open > OPEN_LEAST && Math.abs(m.x - camX) < half
}
