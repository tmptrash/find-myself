import * as PolyBatch from '../../../utils/poly-batch.js'
import { forestRgb } from './forest-palette.js'
import * as CavePicture from './forest-cave-picture.js'
//
// Midges of the forest level, and the band at its right end that the layout of
// its decor keeps clear of for the open cave (components/forest-cave.js).
//
const CRACK_ZONE_W = 163
const MOUTH_DECOR_PAD = 14
//
// 2/3 field midges spread along the playfield width, 1/3 at the cave mouth
//
const MIDGE_TOTAL = 60
const MIDGE_PIT_COUNT = Math.round(MIDGE_TOTAL / 3)
const MIDGE_FIELD_COUNT = MIDGE_TOTAL - MIDGE_PIT_COUNT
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
// Skip midge circles that sit well outside the current camera window.
//
const MIDGE_DRAW_CULL_PAD = 48
const MIDGE_PIT_SPREAD_X = 36
const MIDGE_PIT_SPREAD_Y = 26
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
 * Creates midges: 1/3 at the cave mouth, 2/3 spread across the playfield.
 * @param {Object} k - Kaplay instance
 * @param {number} floorY - Floor Y
 * @param {number} screenW - Screen width
 * @param {Object} [opts] - Options
 * @param {number} [opts.treeX] - Trunk centre (splits left/right field)
 * @param {number} [opts.lakeX2] - Lake's right edge (a small swarm hangs over that end)
 * @param {number} [opts.trampX] - Left trampoline mushroom's X (a small swarm hangs past it)
 * @param {boolean} [opts.lakeOnly=false] - Only the lake and trampoline swarms (no cave mouth or field midges)
 * @param {number} [opts.z=MIDGE_Z] - Draw layer
 * @returns {Object} Midges controller
 */
export function createForestMidges(k, floorY, screenW, opts = {}) {
  const treeX = opts.treeX ?? screenW * 0.5
  const zone = getCrackZone(screenW)
  const pitCx = zone.x1 + zone.width * 0.4
  const pitCy = floorY - 32
  const minY = floorY - 70
  const maxY = floorY - 14
  const fieldMinX = LEFT_MARGIN + 16
  const fieldMaxX = zone.x1 - 16
  const fieldSpan = Math.max(40, fieldMaxX - fieldMinX)
  const midges = []
  const pitCount = opts.lakeOnly ? 0 : MIDGE_PIT_COUNT
  const fieldCount = opts.lakeOnly ? 0 : MIDGE_FIELD_COUNT
  for (let i = 0; i < pitCount; i++) {
    midges.push(makeMidge(
      pitCx + (Math.random() - 0.5) * MIDGE_PIT_SPREAD_X * 2,
      pitCy + (Math.random() - 0.5) * MIDGE_PIT_SPREAD_Y * 2,
      'pit'
    ))
  }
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
  const ctrl = {
    midges,
    lake,
    tramp,
    treeX,
    floorY,
    screenW,
    showPit: true,
    showLeft: true,
    showRight: true,
    spreadAfterPit: false,
    pit: {
      minX: pitCx - MIDGE_PIT_SPREAD_X,
      maxX: pitCx + MIDGE_PIT_SPREAD_X,
      minY: pitCy - MIDGE_PIT_SPREAD_Y,
      maxY: Math.min(maxY, pitCy + MIDGE_PIT_SPREAD_Y)
    },
    fieldLeft: {
      minX: LEFT_MARGIN + 16,
      maxX: treeX - 30,
      minY,
      maxY
    },
    fieldRight: {
      minX: treeX + 30,
      maxX: zone.x1 - 16,
      minY,
      maxY
    },
    fieldAll: {
      minX: LEFT_MARGIN + 16,
      maxX: zone.x1 - 16,
      minY,
      maxY
    },
    midgeBatch: PolyBatch.create()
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
export const FOREST_MIDGE_COUNT = MIDGE_TOTAL + MIDGE_LAKE_COUNT + MIDGE_TRAMP_COUNT

/**
 * Makes or takes away midges till there are n (new ones spread over the
 * whole field).
 * @param {Object} ctrl - Midges controller
 * @param {number} n - How many
 */
export function setForestMidgeCount(ctrl, n) {
  const { minX, maxX, minY, maxY } = ctrl.fieldAll
  ctrl.midges.length > n && (ctrl.midges.length = n)
  while (ctrl.midges.length < n) {
    ctrl.midges.push(makeMidge(minX + Math.random() * (maxX - minX), minY + Math.random() * (maxY - minY), 'field'))
  }
}
/**
 * Syncs midge visibility to explored ground sides / open cave.
 * @param {Object} ctrl - Midges controller
 * @param {boolean} pitCollapsed - Whether the cave is open
 */
export function syncForestMidgesZones(ctrl, pitCollapsed) {
  if (!ctrl) return
  //
  // Midges stay on for the whole level — only pit midges migrate after collapse.
  //
  ctrl.showLeft = true
  ctrl.showRight = true
  ctrl.showPit = true
  const spread = Boolean(pitCollapsed && !ctrl.spreadAfterPit)
  spread && spreadMidgesAfterPit(ctrl)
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
    if (!midgeRoleVisible(ctrl, m.role)) continue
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
    if (m.caught || m.grow < 1 || !midgeRoleVisible(ctrl, m.role)) continue
    if ((m.x - x) * dir < minAhead) continue
    const d = Math.hypot(m.x - x, m.y - y)
    d < bestDist && (bestDist = d, best = m)
  }
  return best
}

/**
 * The midges' fill, for a midge drawn elsewhere (one on a hunter's tongue).
 * @param {Object} k - Kaplay instance
 * @param {Object} ctrl - Midges controller
 * @returns {Object} Kaplay colour
 */
export function forestMidgeColor(k, ctrl) {
  return midgeDrawColor(k, ctrl, ctrl.midgeRgb || forestRgb('void'))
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
function midgeRoleVisible(ctrl, role) {
  if (role === 'lake' || role === 'tramp') return true
  if (role === 'pit') return ctrl.showPit
  if (role === 'fieldLeft') return ctrl.showLeft
  if (role === 'fieldRight') return ctrl.showRight || ctrl.spreadAfterPit
  if (role === 'field') return ctrl.showLeft || ctrl.showRight
  return false
}
function boundsForRole(ctrl, role) {
  if (role === 'lake') return ctrl.lake
  if (role === 'tramp') return ctrl.tramp
  if (role === 'pit') return ctrl.spreadAfterPit ? ctrl.fieldAll : ctrl.pit
  if (role === 'fieldLeft') return ctrl.fieldLeft
  if (role === 'fieldRight') return ctrl.fieldRight
  return ctrl.fieldAll
}
//
// After the cave opens, pit midges drift left and join the ground band
//
function spreadMidgesAfterPit(ctrl) {
  ctrl.spreadAfterPit = true
  const b = ctrl.fieldAll
  for (const m of ctrl.midges) {
    if (m.role !== 'pit') continue
    m.role = 'field'
    m.x = b.minX + Math.random() * (b.maxX - b.minX)
    m.y = b.minY + Math.random() * (b.maxY - b.minY)
  }
}
function drawForestMidges(k, ctrl) {
  const life = ctrl.worldLife ?? 0
  if (life < 0.02 || ctrl.hidden) return
  const voidRgb = forestRgb('void')
  const base = ctrl.midgeRgb || voidRgb
  const camX = k.getCamPos().x
  const camScale = k.getCamScale()
  const zoom = (typeof camScale === 'object' ? camScale.x : camScale) || 1
  const half = k.width() / (2 * zoom) + MIDGE_DRAW_CULL_PAD
  const minX = camX - half
  const maxX = camX + half
  const batch = ctrl.midgeBatch
  if (!batch) return
  PolyBatch.reset(batch)
  const color = midgeDrawColor(k, ctrl, base)
  for (const m of ctrl.midges) {
    if (m.caught || !midgeRoleVisible(ctrl, m.role)) continue
    if (m.x < minX || m.x > maxX) continue
    PolyBatch.addDisc(batch, m.x, m.y, m.radius * m.grow, color)
  }
  PolyBatch.flush(batch, k, life)
}
//
// One saturated fill per midge — no per-frame pulse or shade ladder.
//
function midgeDrawColor(k, ctrl, base) {
  if (ctrl._midgeColorKey !== base) {
    ctrl._midgeColorKey = base
    ctrl._midgeColor = k.rgb(base.r, base.g, base.b)
  }
  return ctrl._midgeColor
}
