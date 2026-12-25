import * as FireflyPicture from './forest-firefly-picture.js'
import * as CavePicture from './forest-cave-picture.js'
//
// Midges of the forest level, and the band at its right end that the layout of
// its decor keeps clear of for the open cave (components/forest-cave.js).
//
const CRACK_ZONE_W = 163
const MOUTH_DECOR_PAD = 14
//
// Field midges, spread along the playfield width
//
const MIDGE_FIELD_COUNT = 74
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
// They are fireflies: each burns on steadily for BURN s, its light only breathing a little (by BREATH.depth
// of it at BREATH.speed rad/s), then for a moment its lamp goes down over DIM.down s, stays so for DIM.low
// and comes up again over DIM.up — never out: it glimmers (GLIMMER of it). Burning it rises slowly (at LIFT
// px/s) and sinks (SINK) as its lamp is down, so the light draws a little hook in the air, as the real
// ones do. It faces the way it flies (turning at TURN_RATE per s, once it goes faster
// than TURN_FROM px/s), its body hanging with the tail down, its lamp there.
//
const BURN = { least: 7, range: 11 }
const DIM = { down: 0.6, low: 0.25, up: 0.45 }
const BREATH = { depth: 0.14, speed: 1.7 }
const GLIMMER = 0.34
const HALF = 0.5
const LIFT = 1.4
const SINK = 17
const TURN_RATE = 6
const TURN_FROM = 3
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
// A small swarm past the left trampoline mushroom (where the apple bug also
// hunts): MIDGE_TRAMP_COUNT midges from MIDGE_TRAMP_FROM to MIDGE_TRAMP_TO px
// right of its foot, at the lake swarm's heights; always shown, and like
// every swarm it comes back after a catch.
//
const MIDGE_TRAMP_COUNT = 6
const MIDGE_TRAMP_FROM = 60
const MIDGE_TRAMP_TO = 190
//
// One over all the rest of the water, higher and wider, and one over the cave: its mouth
// and the rock by it, up to MIDGE_CAVE_TOP px over the ground, as far as MIDGE_CAVE_SPAN
// px from the mouth's left edge.
//
const MIDGE_WATER_COUNT = 15
const MIDGE_WATER_TOP = 120
const MIDGE_WATER_BOTTOM = 14
const MIDGE_WATER_INSET = 10
const MIDGE_CAVE_COUNT = 15
const MIDGE_CAVE_TOP = 225
const MIDGE_CAVE_BOTTOM = 16
const MIDGE_CAVE_SPAN = 340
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
const MIDGE_LEAST_DT = 0.001
const LEFT_MARGIN = 100
const RIGHT_MARGIN = 100
/**
 * Horizontal band of the crack / pit zone (right edge of the playfield).
 * @param {number} screenW - Level width
 * @returns {{ x1: number, x2: number, width: number }}
 */
export function getCrackZone(screenW) {
  const x2 = screenW - RIGHT_MARGIN
  return { x1: x2 - CRACK_ZONE_W, x2, width: CRACK_ZONE_W }
}
/**
 * True when decor (mushroom / rock) should stay clear of the cave mouth.
 * @param {number} x - World X
 * @param {number} screenW - Screen width
 * @returns {boolean}
 */
export function isCrackDecorExcluded(x, screenW) {
  return x >= screenW - RIGHT_MARGIN + CavePicture.MOUTH.x1 - MOUTH_DECOR_PAD
}
/**
 * Creates midges: spread across the playfield, a small swarm by the lake and one by a trampoline mushroom.
 * @param {Object} k - Kaplay instance
 * @param {number} floorY - Floor Y
 * @param {number} screenW - Screen width
 * @param {Object} [opts] - Options
 * @param {number} [opts.lakeX1] - Lake's left edge (a swarm hangs over all the water)
 * @param {number} [opts.caveX] - The cave mouth's left edge (a swarm hangs over the cave)
 * @param {number} [opts.lakeX2] - Lake's right edge (a small swarm hangs over that end)
 * @param {number} [opts.trampX] - Left trampoline mushroom's X (a small swarm hangs past it)
 * @param {boolean} [opts.lakeOnly=false] - Only the lake and trampoline swarms (no field midges)
 * @param {number} [opts.z=MIDGE_Z] - Draw layer
 * @returns {Object} Midges controller
 */
export function createForestMidges(k, floorY, screenW, opts = {}) {
  const minY = floorY - 70
  const maxY = floorY - 14
  const fieldMinX = LEFT_MARGIN + 16
  const fieldMaxX = getCrackZone(screenW).x1 - 16
  const fieldSpan = Math.max(40, fieldMaxX - fieldMinX)
  const midges = []
  const fieldCount = opts.lakeOnly ? 0 : MIDGE_FIELD_COUNT
  //
  // Even horizontal bands with jitter so the swarm reads across the whole
  // walkable width, not clustered on one side.
  //
  for (let i = 0; i < fieldCount; i++) {
    const slot = (i + Math.random()) / fieldCount
    midges.push(makeMidge(
      fieldMinX + slot * fieldSpan,
      minY + Math.random() * (maxY - minY),
      'field'
    ))
  }
  const lake = opts.lakeX2 == null ? null : {
    minX: opts.lakeX2 - MIDGE_LAKE_SPAN,
    maxX: opts.lakeX2 + MIDGE_LAKE_PAST_EDGE,
    minY: floorY - MIDGE_LAKE_TOP,
    maxY: floorY - MIDGE_LAKE_BOTTOM
  }
  for (let i = 0; lake && i < MIDGE_LAKE_COUNT; i++) {
    midges.push(makeMidge(
      lake.minX + Math.random() * (lake.maxX - lake.minX),
      lake.minY + Math.random() * (lake.maxY - lake.minY),
      'lake'
    ))
  }
  const tramp = opts.trampX == null ? null : {
    minX: opts.trampX + MIDGE_TRAMP_FROM,
    maxX: opts.trampX + MIDGE_TRAMP_TO,
    minY: floorY - MIDGE_LAKE_TOP,
    maxY: floorY - MIDGE_LAKE_BOTTOM
  }
  for (let i = 0; tramp && i < MIDGE_TRAMP_COUNT; i++) {
    midges.push(makeMidge(
      tramp.minX + Math.random() * (tramp.maxX - tramp.minX),
      tramp.minY + Math.random() * (tramp.maxY - tramp.minY),
      'tramp'
    ))
  }
  const water = opts.lakeX1 == null ? null : {
    minX: opts.lakeX1 + MIDGE_WATER_INSET,
    maxX: opts.lakeX2 - MIDGE_WATER_INSET,
    minY: floorY - MIDGE_WATER_TOP,
    maxY: floorY - MIDGE_WATER_BOTTOM
  }
  water && spreadMidges(midges, MIDGE_WATER_COUNT, water, 'water')
  const cave = opts.caveX == null ? null : {
    minX: opts.caveX,
    maxX: opts.caveX + MIDGE_CAVE_SPAN,
    minY: floorY - MIDGE_CAVE_TOP,
    maxY: floorY - MIDGE_CAVE_BOTTOM
  }
  cave && spreadMidges(midges, MIDGE_CAVE_COUNT, cave, 'cave')
  const ctrl = {
    midges,
    water,
    cave,
    lake,
    tramp,
    field: {
      minX: fieldMinX,
      maxX: fieldMaxX,
      minY,
      maxY
    },
    k,
    look: FireflyPicture.create(k)
  }
  k.add([
    k.z(opts.z ?? MIDGE_Z),
    {
      draw() {
        drawForestMidges(k, ctrl)
      }
    }
  ])
  return ctrl
}
/**
 * How many midges there are in all as designed.
 */
export const FOREST_MIDGE_COUNT = MIDGE_FIELD_COUNT + MIDGE_LAKE_COUNT + MIDGE_TRAMP_COUNT + MIDGE_WATER_COUNT + MIDGE_CAVE_COUNT

/**
 * Makes or takes away midges till there are n (new ones spread over the
 * whole field).
 * @param {Object} ctrl - Midges controller
 * @param {number} n - How many
 */
export function setForestMidgeCount(ctrl, n) {
  const { minX, maxX, minY, maxY } = ctrl.field
  ctrl.midges.length > n && (ctrl.midges.length = n)
  while (ctrl.midges.length < n) {
    ctrl.midges.push(makeMidge(minX + Math.random() * (maxX - minX), minY + Math.random() * (maxY - minY), 'field'))
  }
}
/**
 * Advances midge wander inside each role's bounds.
 * @param {Object} ctrl - Midges controller
 * @param {number} dt - Delta time
 * @param {number} [worldLife=1] - Post-L meditation fade (0 = frozen/hidden)
 */
export function updateForestMidges(ctrl, dt, worldLife = 0) {
  if (!ctrl?.midges) return
  ctrl.worldLife = worldLife
  if (worldLife < 0.02) return
  const t = performance.now() * 0.001
  const move = worldLife
  const ease = Math.exp(-MIDGE_DRIFT_DECAY * dt)
  for (const m of ctrl.midges) {
    const bounds = boundsForRole(ctrl, m.role)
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
    m.x += m.driftVx * dt * move + Math.sin(t * m.freqWanderX + m.phase) * sp
    m.y += m.driftVy * dt * move + Math.cos(t * m.freqWanderY + m.phaseY) * sp * 0.7
    burnMidge(m, dt, t, bounds)
    const pace = (m.x - m.lastX) / Math.max(dt, MIDGE_LEAST_DT)
    m.lastX = m.x
    Math.abs(pace) > TURN_FROM && (m.facing += (Math.sign(pace) - m.facing) * Math.min(1, dt * TURN_RATE))
    if (m.x < bounds.minX) { m.x = bounds.minX; m.driftVx = Math.abs(m.driftVx) }
    if (m.x > bounds.maxX) { m.x = bounds.maxX; m.driftVx = -Math.abs(m.driftVx) }
    if (m.y < bounds.minY) { m.y = bounds.minY; m.driftVy = Math.abs(m.driftVy) }
    if (m.y > bounds.maxY) { m.y = bounds.maxY; m.driftVy = -Math.abs(m.driftVy) }
  }
}
/**
 * The nearest grown midge in front of a point and within reach (a hunter
 * picks its prey), or null.
 * @param {Object} ctrl - Midges controller
 * @param {number} x - Hunter's mouth X
 * @param {number} y - Hunter's mouth Y
 * @param {number} reach - Farthest distance
 * @param {number} dir - Side to look at (1 = right, -1 = left)
 * @param {number} minAhead - Least distance ahead along that side
 * @returns {Object|null} Midge
 */
export function findForestMidgeNear(ctrl, x, y, reach, dir, minAhead) {
  let best = null
  let bestDist = reach
  for (const m of ctrl?.midges ?? []) {
    if (m.caught || m.grow < 1) continue
    if ((m.x - x) * dir < minAhead) continue
    const d = Math.hypot(m.x - x, m.y - y)
    d < bestDist && (bestDist = d, best = m)
  }
  return best
}

/**
 * Draws a midge somewhere else (on a hunter's tongue), its lamp going out.
 * @param {Object} ctrl - Midges controller
 * @param {Object} m - Midge
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function drawForestMidgeAt(ctrl, m, x, y) {
  FireflyPicture.drawGlow(ctrl.look, x, y, m.radius, GLIMMER)
  FireflyPicture.drawBody(ctrl.look, x, y, m.radius, m.facing, 0, GLIMMER)
}

/**
 * The colour of a chewed midge.
 * @param {Object} k - Kaplay instance
 * @returns {Object} Kaplay colour
 */
export function forestMidgeColor(k) {
  return FireflyPicture.lampColor(k)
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

//
// Midges spread evenly along a band, each at any height in it.
//
function spreadMidges(midges, count, { minX, maxX, minY, maxY }, role) {
  for (let i = 0; i < count; i++) {
    midges.push(makeMidge(minX + (i + Math.random()) / count * (maxX - minX), minY + Math.random() * (maxY - minY), role))
  }
}
function makeMidge(x, y, role) {
  const freqMul = () => 1 + (Math.random() - 0.5) * 2 * MIDGE_FREQ_VARIANCE
  return {
    x,
    y,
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
    dimIn: Math.random() * (BURN.least + BURN.range),
    lit: 1,
    facing: Math.random() < 0.5 ? -1 : 1,
    lastX: x,
    beat: Math.random(),
    caught: false,
    respawnLeft: 0
  }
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
  m.x = bounds.maxX - Math.random() * (bounds.maxX - bounds.minX) * share
  m.y = bounds.minY + Math.random() * (bounds.maxY - bounds.minY)
}
function boundsForRole(ctrl, role) {
  if (role === 'lake') return ctrl.lake
  if (role === 'tramp') return ctrl.tramp
  if (role === 'water') return ctrl.water
  if (role === 'cave') return ctrl.cave
  return ctrl.field
}
//
// Its lamp and what it does to its flight: `dimIn` runs down as it burns and on below 0
// while its lamp is down.
//
function burnMidge(m, dt, t, { minY }) {
  m.dimIn -= dt
  const past = -m.dimIn
  const rises = past - DIM.down - DIM.low
  rises > DIM.up && (m.dimIn = BURN.least + Math.random() * BURN.range)
  const lamp = past <= 0 || rises > DIM.up ? 1 : Math.max(0, 1 - past / DIM.down, rises / DIM.up)
  m.lit = lamp * (1 - BREATH.depth * HALF * (1 + Math.sin(t * BREATH.speed + m.phase)))
  m.y += ((m.y > minY ? -LIFT * lamp : 0) + SINK * (1 - lamp)) * dt
}
//
// All the glows, then all the bodies: a batch each.
//
function drawForestMidges(k, ctrl) {
  const life = ctrl.worldLife ?? 0
  if (life < 0.02 || ctrl.hidden) return
  const camX = k.getCamPos().x
  const camScale = k.getCamScale()
  const zoom = (typeof camScale === 'object' ? camScale.x : camScale) || 1
  const half = k.width() / (2 * zoom) + MIDGE_DRAW_CULL_PAD
  const time = k.time()
  for (const m of ctrl.midges) {
    isMidgeSeen(m, camX, half) && FireflyPicture.drawGlow(ctrl.look, m.x, m.y, m.radius * m.grow, (GLIMMER + (1 - GLIMMER) * m.lit) * life)
  }
  for (const m of ctrl.midges) {
    isMidgeSeen(m, camX, half) && FireflyPicture.drawBody(ctrl.look, m.x, m.y, m.radius * m.grow, m.facing, time + m.beat, GLIMMER + (1 - GLIMMER) * m.lit, life)
  }
}
function isMidgeSeen(m, camX, half) {
  return !m.caught && Math.abs(m.x - camX) < half
}
