import { isTouchDevice } from './touch-input.js'
//
// Look-ahead of a level camera: the camera leads the running hero by a
// share of the view's width in the way he runs, so more of the level
// shows ahead of him and he sits toward the trailing edge — on a screen
// held upright (taller than wide) by LEAD_SHARE, on a phone or a tablet
// held on its side by LEAD_SHARE_WIDE (he runs on the screen's left or
// right quarter), not at all on a wide desktop window. The lead takes a
// new way only after he has run that way for LEAD_TURN_HOLD seconds (a
// step or a turn on the spot changes nothing), and then shifts only as he
// runs: LEAD_CATCH px of lead per px he covers, easing in over LEAD_RAMP
// seconds of running (smoothstep) and slowing down within LEAD_SOFT px of
// where it is going — so he glides across the screen to the other side
// over a run instead of the view jumping. How fast he runs is read
// smoothed (PACE_EASE per second): his place moves by whole pixels, one
// or two or three a frame, and a lead stepped by those would judder; so
// on a stop the lead also eases out within a moment instead of halting.
// A move under LEAD_MOVE_EPS px a frame does not count as running; one
// over LEAD_TELEPORT px is a teleport (a respawn) and drops the lead.
// Shared by every level camera (forest-camera.js, cave-view.js); a camera
// that eases after the hero holds him tight instead while it leads
// (leads()), or he would first drift ahead, then back.
//
const LEAD_SHARE = 0.32
const LEAD_SHARE_WIDE = 0.25
const LEAD_MOVE_EPS = 0.5
const LEAD_TURN_HOLD = 0.15
const LEAD_CATCH = 1.2
const LEAD_RAMP = 0.45
const LEAD_SOFT = 110
const LEAD_SOFT_MIN = 0.08
const LEAD_TELEPORT = 200
const PACE_EASE = 20

/**
 * Creates a camera's look-ahead state (no lead yet): how far it leads is
 * settled once, by the screen as it is now (turning the screen boots the
 * engine and its cameras anew).
 * @param {Object} k - Kaplay instance
 * @returns {Object} Lead instance
 */
export function create(k) {
  const share = k.height() > k.width() ? LEAD_SHARE : isTouchDevice() ? LEAD_SHARE_WIDE : 0
  return { share, leadX: 0, leadDir: 0, target: 0, runDir: 0, runTime: 0, pace: 0, lastX: null }
}

/**
 * Whether this camera leads at all (a screen held upright, or a touch
 * device on its side).
 * @param {Object} inst - Lead instance
 * @returns {boolean}
 */
export function leads(inst) {
  return inst.share > 0
}

/**
 * Drops the lead at once (spawn, respawn, teleports): none, the hero at x.
 * @param {Object} inst - Lead instance
 * @param {number|null} x - Hero world X (null: unknown, the next update only takes it in)
 */
export function reset(inst, x) {
  inst.leadX = 0
  inst.leadDir = 0
  inst.target = 0
  inst.runDir = 0
  inst.runTime = 0
  inst.pace = 0
  inst.lastX = x
}

/**
 * The lead this frame (world px to add to the hero's X for the camera):
 * none on a wide desktop window.
 * @param {Object} inst - Lead instance
 * @param {Object} k - Kaplay instance
 * @param {number} heroX - Hero world X
 * @param {number} viewW - Width of the view onto the world (px)
 * @returns {number}
 */
export function update(inst, k, heroX, viewW) {
  const moved = inst.lastX === null ? 0 : heroX - inst.lastX
  inst.lastX = heroX
  if (!inst.share) return 0
  if (Math.abs(moved) > LEAD_TELEPORT) {
    reset(inst, heroX)
    return 0
  }
  const dt = k.dt()
  if (dt <= 0) return inst.leadX
  const running = Math.abs(moved) > LEAD_MOVE_EPS
  running && trackRun(inst, Math.sign(moved), dt)
  inst.pace += ((running ? Math.abs(moved) / dt : 0) - inst.pace) * (1 - Math.exp(-PACE_EASE * dt))
  inst.target = inst.leadDir * viewW * inst.share
  const delta = inst.target - inst.leadX
  const u = Math.min(1, Math.max(0, inst.runTime - LEAD_TURN_HOLD) / LEAD_RAMP)
  const ramp = u * u * (3 - 2 * u)
  const soft = Math.max(LEAD_SOFT_MIN, Math.min(1, Math.abs(delta) / LEAD_SOFT))
  const step = inst.pace * dt * LEAD_CATCH * ramp * soft
  inst.leadX += Math.sign(delta) * Math.min(Math.abs(delta), step)
  return inst.leadX
}
/**
 * Lets the lead take what the view already shows ahead of the hero where
 * the camera stands at the world's edge behind him (held there, it shows
 * more of his way than the lead has built up yet): the lead grew unseen
 * there, and once he ran out from the edge the view caught up with it
 * under him — he turned back on the screen. Call after clamping.
 * @param {Object} inst - Lead instance
 * @param {number} heroX - Hero world X
 * @param {number} camX - Camera centre world X as it stands (clamped)
 */
export function settle(inst, heroX, camX) {
  if (!inst.leadDir) return
  const shown = (camX - heroX) * inst.leadDir
  shown > inst.leadX * inst.leadDir && (inst.leadX = inst.leadDir * Math.min(shown, inst.target * inst.leadDir))
}
//
// How long the hero has been running his current way; the lead takes that
// way once he has kept to it LEAD_TURN_HOLD seconds.
//
function trackRun(inst, dir, dt) {
  inst.runTime = dir === inst.runDir ? inst.runTime + dt : 0
  inst.runDir = dir
  inst.runTime >= LEAD_TURN_HOLD && (inst.leadDir = dir)
}
