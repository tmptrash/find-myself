import { FOREST_SUN_LIT_FRAC, FOREST_SUN_LIT_OFFSET_X, FOREST_SUN_LIT_OFFSET_Y } from '../sections/forest/utils/forest-eye-berry.js'
import * as CaveLoaderEye from '../sections/cave/utils/cave-loader-eye.js'
import { CFG } from '../cfg.js'
import { focusGameCanvas } from './canvas-focus.js'
import * as EyeMotion from './loader-eye-motion.js'
import * as LoadProgress from './load-progress.js'
//
// Shared DOM loader. Fatal errors may replace innerHTML —
// ensureLoaderStructure() rebuilds the eye before reuse. Its eye follows
// the scene being loaded (setLoaderScene): the cave's stalk-eye
// (cave-loader-eye.js) for a cave level (CAVE_SCENE_PREFIX), the forest's
// chain-buoy stalk-eye for everything else.
//
const LOADER_STYLE = { FOREST: 'forest', CAVE: 'cave' }
const CAVE_SCENE_PREFIX = 'lesson-cave'
const LOADER_PANEL_ID = 'loader-panel'
const LOADER_EYE_ID = 'loader-eye'
//
// Bumped when loader eye DOM changes so ensureLoaderStructure() rebuilds
// instead of keeping an old SVG from a previous bundle.
//
const LOADER_EYE_REVISION = 20
const SVG_NS = 'http://www.w3.org/2000/svg'
//
// Panel chrome over CRT snow: near-opaque plate so the eye never drowns.
//
const LOADER_PANEL_BG_OVER_CRT = 'rgba(14, 20, 26, 0.97)'
const LOADER_PANEL_SHADOW_OVER_CRT = '0 0 0 1px rgba(216, 228, 236, 0.18), 0 10px 60px rgba(0, 0, 0, 0.95)'
//
// Stalk-eye geometry (SVG user units = CSS px): the Forest chain-buoy
// stalk-eye lying on its side, drawn as the forest draws it
// (forest-chain-buoy.js): a red stalk STALK_SEGMENT_W thick at its root
// tapering to STALK_TIP_FRAC of that at the eye, a lit line along its
// middle STALK_LIGHT_FRAC as thick, a side stem with a round tip on each
// joint — sized by ARM_BASE_W, the forest stalk's segment width (the stalk
// itself is 1.6 times that) — the green-black contour round all of it, and
// the white eye-berry with its shaded underside and dark pupil.
//
const EYE_VIEW_W = 360
//
// On a small screen the stalk-eye never takes more than LOADER_MAX_VMIN of
// the screen's short side — a phone held upright or on its side shows it
// the same size (by its width alone, on its side it came out half as big
// again) —, nor the panel's side padding more than LOADER_SIDE_PAD_VW (the
// SVG keeps its proportions).
//
const LOADER_MAX_VMIN = 62
const LOADER_SIDE_PAD_VW = 5
const EYE_VIEW_H = 96
const STALK_ROOT_X = 14
const STALK_Y = EYE_VIEW_H / 2
const STALK_SEGMENT_LEN = 30
const STALK_SEGMENT_W = 10
const STALK_TIP_FRAC = 0.6
const STALK_LIGHT_FRAC = 0.35
const ARM_BASE_W = 4.4
//
// The stalk itself is drawn through a point every STALK_PATH_STEP px (the spike
// joints stay every STALK_SEGMENT_LEN px), so the wave bends it smoothly
// instead of as a chain of straight, angled strips.
//
const STALK_PATH_STEP = 2
//
// One contour width per side for the stalk, spikes, balls and eye.
//
const LOADER_OUTLINE_W = 1
const SPIKE_LEN = ARM_BASE_W * 2.6
const SPIKE_LEN_WOBBLE = ARM_BASE_W * 0.35
const SPIKE_LEAN_BACK = ARM_BASE_W * 0.35
const SPIKE_W = ARM_BASE_W * 0.72
const SPIKE_BALL_R = ARM_BASE_W * 0.95
//
// Slow sway: a main wave plus a weaker, slower one so the bend never repeats
// exactly. Spike tips trail the stalk by a phase lag (follow-through).
//
const STALK_WAVE_AMP = 7
const STALK_WAVE_FREQ = 0.045
const STALK_WAVE_SPEED = 2.2
const STALK_WAVE2_AMP = 2.2
const STALK_WAVE2_FREQ = 0.021
const STALK_WAVE2_SPEED = 0.9
const STALK_WAVE2_PHASE = 1.4
const SPIKE_SWAY_AMP = 1.4
const SPIKE_SWAY_LAG = 0.7
const SPIKE_SWAY_JOINT_PHASE = 0.9
const EYE_R = 12
const EYE_CONTOUR_W = LOADER_OUTLINE_W * 1.5
const EYE_PUPIL_FRAC = 0.4
const EYE_PUPIL_R = EYE_R * EYE_PUPIL_FRAC
const STALK_MAX_LEN = EYE_VIEW_W - STALK_ROOT_X - EYE_R * 2 - EYE_CONTOUR_W * 2
//
// How far the pupil looks off the middle (its darts and the blinks:
// loader-eye-motion.js).
//
const PUPIL_MAX_OFFSET = EYE_R - EYE_PUPIL_R - 1
//
// Blink: a stem-coloured lid slides down over the berry with its lower
// edge bowed into an arc, reaches the bottom, then lifts back.
//
const EYE_LID_BULGE = EYE_R * 0.9
const EYE_LID_OVERHANG = 2
const EYE_LID_CLIP_ID = 'loader-eye-lid-clip'
//
// Extra lid reach past the contour ring so anti-aliased sclera pixels at the
// berry's edge never show through a closed lid.
//
const EYE_LID_AA_PAD = 0.5
const MAX_FRAME_DT = 0.05
const HALF = 0.5
const FULL = 100
//
// While the page is too busy to draw the loader (a level baking in one
// long task: no animation frame for seconds), the browser's compositor
// sways it on its own: the whole stalk-eye turning about its root (the
// forest's STALK_ROOT_X, the cave's CaveLoaderEye.ROOT_ORIGIN) STALL_SWAY.deg
// either way — its tip as far as the stalk's own sway takes it — over
// STALL_SWAY.sec a round. That sway is armed anew every frame the loader
// is drawn (armStallSway) to start STALL_SWAY.after ms later: while frames
// come it never starts, the loader looks just as it draws itself; once
// they stop it starts by itself, off the main thread, and runs till they
// come again.
//
const STALL_SWAY = { deg: 1.2, sec: 2.8, after: 150 }
const STALL_SWAY_NAME = 'loader-stall-sway'
const STALL_SWAY_CLASS = 'loader-stall'
const STALL_SWAY_STYLE_ID = 'loader-stall-style'
const FOREST_ROOT_ORIGIN = `${STALK_ROOT_X / EYE_VIEW_W * FULL}% ${HALF * FULL}%`
//
// Optional owner of the hide sequence (CRT intro keeps snow running after the bar finishes).
//
let loaderHideHandler = null

export const DEFAULT_GPU_YIELD_FRAMES = 2
//
// Told whenever the loader comes on screen or goes (onLoaderToggle).
//
let loaderToggleListener = null
//
// Reported progress (truth) vs displayed stalk length (smooth creep between reports).
//
let loaderBarReportedPct = 0
let loaderBarDisplayPct = 0
let loaderBarAnimFrame = null
let loaderSvg = null
let loaderBarCreepPerSec = 22
let loaderBarCreepHeadroom = 12
const LOADER_BAR_CREEP_PER_SEC_DEFAULT = 22
const LOADER_BAR_CREEP_HEADROOM_DEFAULT = 12
//
// Following the pictures loading (followLoads): the bar is set from their
// share in (load-progress.js) every FOLLOW_EVERY_MS.
//
const FOLLOW_EVERY_MS = 200
let followTimer = null
//
// Displayed length may creep slightly ahead of the last reported value (headroom)
// so short gaps between yields still show motion — never past reported + headroom.
//
const LOADER_BAR_CREEP_HEADROOM_BOOST = 16
const LOADER_BAR_CREEP_PER_SEC_BOOST = 20
//
// The stalk never jumps to a report: it catches up at a speed proportional to
// the gap (bounded), so bursts of progress still read as steady growth.
//
const LOADER_BAR_CATCHUP_GAIN = 1.6
const LOADER_BAR_CATCHUP_MAX_PER_SEC = 45
//
// On hide the stalk first grows to its full length — what is left of it
// within LOADER_FINISH_SEC, never slower than LOADER_FINISH_PER_SEC (a load
// that was quick ended with a long grow: most of the wait) —, holds a beat,
// then the loader goes. The timeout covers a paused rAF (background tab).
//
const LOADER_FINISH_PER_SEC = 140
const LOADER_FINISH_SEC = 0.25
const LOADER_FINISH_HOLD_SEC = 0.15
const LOADER_FINISH_TIMEOUT_SEC = 2
const LOADER_Z_DEFAULT = '9999'
const LOADER_Z_OVER_CRT = '10001'
const LOADER_BG_OPAQUE = '#000000'
const LOADER_BG_TRANSPARENT = 'transparent'
//
// A level's loader stands on its menu backdrop, still, a little darkened
// and softened (setLevelBackdrop: the menu's last frame of it): kept at
// the screen's CSS size, BACKDROP_BRIGHTNESS as bright, blurred
// BACKDROP_BLUR px (drawn BACKDROP_BLUR_PAD px past its edges, so no dark
// rim shows), as a BACKDROP_TYPE picture. A level's section is read off its scene's
// name (LESSON_SECTION). Whoever asks (setHideWatcher) is told whenever
// the loader goes; any number of others once, the next time it goes
// (onceHidden: a later ask never drops an earlier one). Shown right over the frame it was taken from
// (showLoader's `fromBackdrop`), the loader comes in over that frame kept
// as bright as it was (`sharp`): it fades out into the darkened one, the
// stalk-eye in, over BACKDROP_EASE_SEC — the level never goes
// from the screen. A way in held under the loader (holdLoader) keeps it up
// till the level shows: no hide on the way.
//
const BACKDROP_BRIGHTNESS = 0.7
const BACKDROP_BLUR = 2
const BACKDROP_BLUR_PAD = 6
const BACKDROP_TYPE = 'image/jpeg'
const BACKDROP_QUALITY = 0.85
const BACKDROP_EASE_SEC = 0.45
const LOADER_SHARP_ID = 'loader-sharp'
const LESSON_SECTION = /^lesson-([a-z]+)\./
const backdrops = new Map()
let loaderSection = null
//
// The ready screen left for the menu (setLeaveBackdrop): its last frame,
// darkened as a level's backdrop is, behind a loader that comes
// up within LEAVE_BACKDROP_MS (the menu baked anew, the engine rebooted as
// the first tap's fullscreen resizes the page) — kept till that loader
// goes, then dropped.
//
const LEAVE_BACKDROP_MS = 4000
let leaveBackdrop = null
let hideWatcher = null
const hideOnce = new Set()
let sharp = null
let loaderHeld = false
//
// The loader's watch (setStallHandler): while it shows on a page in view
// and its stalk has not grown for STALL_MS, the handler is told (how many
// times now in this loader's run) — a load hung under it (a phone brought
// back from the background) is never left on the screen for good. Looked
// at every STALL_CHECK_MS; a page out of view counts as no stall, and so
// does a look come BUSY_LATE_MS or more late: the page is busy (a level
// baking under the loader, its stalk standing still a while on a slow
// phone), not hung — a hung one waits idle, its looks come on time.
//
const STALL_MS = 30000
const STALL_CHECK_MS = 1000
const BUSY_LATE_MS = 400
let stallHandler = null
let stallTimer = null
let progressAt = 0
let checkAt = 0
let stalls = 0
//
// How long the last load took (lastLoadMs): from the loader coming on
// screen — the page's start for the first, its loader there from the
// first paint — till it went.
//
let loadFrom = 0
let lastLoad = null
//
// Live SVG nodes and animation state of the loader eye: the forest's
// (`eye`) or the cave's (`caveEye`), whichever the style asks for.
//
let eye = null
let caveEye = null
let loaderStyle = LOADER_STYLE.FOREST
//
// Finish run: stalk grows to 100% before hiding; showLoader() bumps the token
// to cancel a pending hide and keep the same session going.
//
let loaderFinishing = false
let finishRate = LOADER_FINISH_PER_SEC
let loaderFinishWaiters = []
let loaderHideToken = 0

/**
 * Forest bootstrap reports truth in bursts — creep keeps the stalk growing
 * between those reports so the screen reads as loading, not frozen.
 * @param {boolean} boosted - Faster creep with more headroom
 */
export function setLoaderBarCreepBoost(boosted) {
  if (boosted) {
    loaderBarCreepPerSec = LOADER_BAR_CREEP_PER_SEC_BOOST
    loaderBarCreepHeadroom = LOADER_BAR_CREEP_HEADROOM_BOOST
  } else {
    loaderBarCreepPerSec = LOADER_BAR_CREEP_PER_SEC_DEFAULT
    loaderBarCreepHeadroom = LOADER_BAR_CREEP_HEADROOM_DEFAULT
  }
  isLoaderVisible() && startLoaderBarAnimation()
}
/**
 * Picks the loader's eye for the scene about to be loaded: the cave's for a
 * cave level, the forest's otherwise. Takes effect the next time the
 * loader shows.
 * @param {string|null} sceneName - Scene being loaded
 */
export function setLoaderScene(sceneName) {
  loaderStyle = sceneName?.startsWith(CAVE_SCENE_PREFIX) ? LOADER_STYLE.CAVE : LOADER_STYLE.FOREST
  loaderSection = sceneName?.match(LESSON_SECTION)?.[1] ?? null
}

/**
 * Keeps a level's menu backdrop for its loader (see BACKDROP_BRIGHTNESS): taken
 * off the game's canvas right after a frame of the backdrop alone is drawn
 * (a WebGL canvas holds its picture only till that frame is shown). Shown
 * from the next time a loader of that section's level shows.
 * @param {string} section - The level's section ('forest', 'cave')
 * @param {HTMLCanvasElement} source - The canvas with the backdrop on it
 */
export function setLevelBackdrop(section, source) {
  if (!source.width || !source.height || !source.clientWidth) return
  backdrops.set(section, darkenedOf(source))
  const whole = document.createElement('canvas')
  whole.width = source.clientWidth
  whole.height = source.clientHeight
  whole.getContext('2d').drawImage(source, 0, 0, whole.width, whole.height)
  sharp = whole.toDataURL(BACKDROP_TYPE, BACKDROP_QUALITY)
}

/**
 * Keeps the ready screen's last frame for the loader that comes up as it is
 * left for the menu (see LEAVE_BACKDROP_MS): taken off the game's canvas
 * right after that frame is drawn.
 * @param {HTMLCanvasElement} source - The canvas with the frame on it
 */
export function setLeaveBackdrop(source) {
  if (!source.width || !source.height || !source.clientWidth) return
  leaveBackdrop = { url: darkenedOf(source), until: performance.now() + LEAVE_BACKDROP_MS }
}

/**
 * How long the last load took (ms: the loader on screen till it went;
 * the first, from the page's start), null before the first one is over.
 * @returns {number|null}
 */
export function lastLoadMs() {
  return lastLoad
}

/**
 * Holds the loader up (hideLoader does nothing) till let go: a way into
 * a level under it, from the menu, shows it once and drops it once the
 * level shows.
 * @param {boolean} held - Hold it (true) or let it go
 */
export function holdLoader(held) {
  loaderHeld = held
}

/**
 * Asks to be told when the loader stands still on screen too long (see
 * STALL_MS): the handler gets how many times it has in this loader's run.
 * @param {Function|null} handler - (stalls: number) => void
 */
export function setStallHandler(handler) {
  stallHandler = handler
}

/**
 * Asks to be told whenever the loader goes (beside onLoaderToggle's
 * listener: the menu's sounds heard on under it stop once the level shows).
 * @param {Function|null} watcher - The one watcher (a later call replaces it, null drops it)
 */
export function setHideWatcher(watcher) {
  hideWatcher = watcher
}

/**
 * Asks to be told once, the next time the loader goes — beside the one
 * hide watcher (setHideWatcher) and every other such ask: the ready
 * scene's night heard on under it stops then, whatever the menu asks.
 * @param {Function} fn - Called as the loader goes
 * @returns {Function} Drops the ask
 */
export function onceHidden(fn) {
  hideOnce.add(fn)
  return () => hideOnce.delete(fn)
}
/**
 * Builds the loader panel (caption + eye on a stalk) if it is missing or
 * shows the other style's eye.
 */
function ensureLoaderStructure() {
  const loaderEl = document.getElementById('loader')
  if (!loaderEl) return
  const svg = document.getElementById(LOADER_EYE_ID)
  const current = svg?.dataset.revision === String(LOADER_EYE_REVISION) && svg.dataset.style === loaderStyle
  if (document.getElementById(LOADER_PANEL_ID) && current) return
  loaderEl.innerHTML = ''
  loaderEl.appendChild(buildLoaderPanel())
}
/**
 * Lets a caller take over hideLoader() (e.g. CRT snow outro). The handler
 * receives `finish`, which performs the normal hide.
 * @param {Function|null} handler
 */
export function setLoaderHideHandler(handler) {
  loaderHideHandler = handler
}
/**
 * Shows the full-screen loader and takes the mouse cursor away until it hides.
 * @param {Object} [opts]
 * @param {boolean} [opts.transparentBackdrop] - Let a CRT/snow layer show through
 * @param {boolean} [opts.elevatedZ] - Draw above the TV intro canvas
 * @param {string[]} [opts.keepCanvasIds] - Do not hide these canvases (TV overlay)
 * @param {boolean} [opts.preserveBar] - Keep current stalk length (re-show only)
 * @param {boolean} [opts.fromBackdrop] - Come in over the frame the level's backdrop was just taken from (see BACKDROP_EASE_SEC)
 */
export function showLoader(opts = {}) {
  ensureLoaderStructure()
  const loaderEl = document.getElementById('loader')
  if (!loaderEl) return
  //
  // Re-showing a loader still on screen (or finishing) continues the same
  // session: the pending hide is dropped and the stalk keeps its length.
  //
  const continuing = isLoaderVisible()
  continuing || (loadFrom = performance.now())
  continuing || (stalls = 0)
  progressAt = performance.now()
  watchStalls()
  loaderHideToken++
  loaderFinishing = false
  loaderEl.style.display = 'flex'
  loaderEl.style.background = opts.transparentBackdrop ? LOADER_BG_TRANSPARENT : opaqueBackground()
  loaderEl.style.zIndex = opts.elevatedZ ? LOADER_Z_OVER_CRT : LOADER_Z_DEFAULT
  setLoaderPanelOverCrt(opts.transparentBackdrop === true)
  if (!opts.preserveBar && !continuing) {
    loaderBarReportedPct = 0
    loaderBarDisplayPct = 0
  }
  drawLoaderEye(0)
  startLoaderBarAnimation()
  opts.fromBackdrop && sharp && easeInOverSharp(loaderEl)
  const keepIds = opts.keepCanvasIds ?? []
  document.querySelectorAll('canvas').forEach(canvas => {
    keepIds.includes(canvas.id) || (canvas.style.visibility = 'hidden')
  })
  loaderToggleListener?.(true)
}

/**
 * Asks to be told whenever the loader comes on screen (true) or goes
 * (false) — the HUD's back button hides under it.
 * @param {(visible: boolean) => void} listener - The one listener (a later call replaces it)
 */
export function onLoaderToggle(listener) {
  loaderToggleListener = listener
}
/**
 * Opaque loader backdrop again after the CRT intro canvas is removed.
 */
function restoreLoaderDefaultBackdrop() {
  const loaderEl = document.getElementById('loader')
  if (!loaderEl || loaderEl.style.display !== 'flex') return
  loaderEl.style.background = opaqueBackground()
  loaderEl.style.zIndex = LOADER_Z_DEFAULT
}
/**
 * @returns {boolean} True while the loader overlay is on screen
 */
export function isLoaderVisible() {
  const loaderEl = document.getElementById('loader')
  return Boolean(loaderEl && loaderEl.style.display === 'flex')
}
/**
 * Hides the loader, or hands the hide over to a registered outro handler.
 * The stalk always grows to its full length first, so the loader never
 * vanishes halfway.
 */
export function hideLoader() {
  if (loaderHeld) return
  if (loaderHideHandler) {
    const handler = loaderHideHandler
    loaderHideHandler = null
    handler()
    return
  }
  if (!isLoaderVisible()) {
    finishHideLoader()
    return
  }
  const token = ++loaderHideToken
  return growStalkToEnd()
    .then(() => wait(LOADER_FINISH_HOLD_SEC))
    .then(() => token === loaderHideToken && finishHideLoader())
}
/**
 * Reports loading progress. The stalk never shrinks within one visible
 * session — a new phase reporting from 0 only pauses its growth.
 * @param {number} pct - Progress 0..100
 */
export function setLoaderBarPct(pct) {
  const clamped = Math.min(100, Math.max(0, pct))
  if (clamped === 0) {
    loaderBarReportedPct = 0
    return
  }
  if (clamped <= loaderBarReportedPct) return
  loaderBarReportedPct = clamped
  progressAt = performance.now()
  isLoaderVisible() && startLoaderBarAnimation()
}
/**
 * Moves the bar along with the pictures loading (load-progress.js): from
 * `from` % to `to` % as the share of those asked for since `mark` comes
 * in — till stopFollowingLoads (one follow at a time).
 * @param {number} from - Bar % with none of them in
 * @param {number} to - Bar % with all of them in
 * @param {{done: number}} [mark=LoadProgress.mark()] - Where to count from
 */
export function followLoads(from, to, mark = LoadProgress.mark()) {
  stopFollowingLoads()
  followTimer = setInterval(followTick, FOLLOW_EVERY_MS, from, to, mark)
}

/**
 * Stops the bar following the pictures loading (see followLoads).
 */
export function stopFollowingLoads() {
  followTimer && clearInterval(followTimer)
  followTimer = null
}
/**
 * Resolves after the given number of animation frames.
 * @param {number} [frames=DEFAULT_GPU_YIELD_FRAMES]
 * @returns {Promise<void>}
 */
export function yieldForGpu(frames = DEFAULT_GPU_YIELD_FRAMES) {
  return new Promise(resolve => {
    function waitFrames(framesLeft) {
      if (framesLeft <= 0) {
        resolve()
        return
      }
      requestAnimationFrame(() => waitFrames(framesLeft - 1))
    }
    waitFrames(frames)
  })
}
/**
 * Replaces the loader with an error message and gives the cursor back.
 * @param {string} message
 * @param {Object} [opts]
 * @param {Function} [opts.onTap] - Called on a tap / click anywhere on the message screen
 */
export function showFatalLoaderError(message, opts = {}) {
  const loaderEl = document.getElementById('loader')
  if (!loaderEl) return
  loaderHideToken++
  unwatchStalls()
  stopFollowingLoads()
  stopLoaderBarAnimation()
  eye = null
  caveEye = null
  loaderSvg = null
  loaderEl.innerHTML = `<div style="color:#fff;font-family:${CFG.visual.fonts.regularFull};text-align:center;padding:24px">${message}</div>`
  loaderEl.style.display = 'flex'
  opts.onTap && loaderEl.addEventListener('click', opts.onTap, { once: true })
}

/**
 * A failed boot or ready-scene build cannot finish the loader. Keep a
 * more specific error (e.g. WebGL unavailable) if it already replaced it.
 * @param {Error} error
 */
export function showStartupError(error) {
  console.error(error)
  if (!document.getElementById(LOADER_PANEL_ID)) return
  showFatalLoaderError('The game could not start. Tap to reload.', { onTap: () => location.reload() })
}

//
// Resolves once the stalk is drawn at full length (or after the timeout when
// rAF is paused and the stalk cannot grow).
//
function growStalkToEnd() {
  loaderFinishing = true
  finishRate = Math.max(LOADER_FINISH_PER_SEC, (100 - loaderBarDisplayPct) / LOADER_FINISH_SEC)
  loaderBarReportedPct = 100
  startLoaderBarAnimation()
  const grown = new Promise(resolve => {
    loaderBarDisplayPct >= 100 ? resolve() : loaderFinishWaiters.push(resolve)
  })
  return Promise.race([grown, wait(LOADER_FINISH_TIMEOUT_SEC)])
}

function resolveFinishWaiters() {
  const waiters = loaderFinishWaiters
  loaderFinishWaiters = []
  waiters.forEach(resolve => resolve())
}

function finishHideLoader() {
  loaderBarDisplayPct = 100
  loaderBarReportedPct = Math.max(loaderBarReportedPct, 100)
  loaderFinishing = false
  resolveFinishWaiters()
  unwatchStalls()
  stopLoaderBarAnimation()
  setLoaderBarCreepBoost(false)
  const loaderEl = document.getElementById('loader')
  if (!loaderEl) return
  setLoaderPanelOverCrt(false)
  leaveBackdrop = null
  restoreLoaderDefaultBackdrop()
  loaderEl.style.display === 'flex' && (lastLoad = performance.now() - loadFrom)
  loaderEl.style.display = 'none'
  document.querySelectorAll('canvas').forEach(canvas => {
    canvas.style.visibility = 'visible'
  })
  focusGameCanvas()
  loaderToggleListener?.(false)
  hideWatcher?.()
  const once = [...hideOnce]
  hideOnce.clear()
  once.forEach(fn => fn())
}
//
// Stalk-eye only; the panel turns into a plate over CRT snow.
//
function buildLoaderPanel() {
  const colors = CFG.visual.colors.loader
  const panel = document.createElement('div')
  panel.id = LOADER_PANEL_ID
  Object.assign(panel.style, {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: `28px min(40px, ${LOADER_SIDE_PAD_VW}vw)`,
    borderRadius: '8px',
    background: 'transparent'
  })
  eye = null
  caveEye = loaderStyle === LOADER_STYLE.CAVE ? CaveLoaderEye.create(LOADER_EYE_ID) : null
  const svg = caveEye ? caveEye.svg : buildLoaderEyeSvg(colors)
  svg.dataset.revision = String(LOADER_EYE_REVISION)
  svg.dataset.style = loaderStyle
  svg.style.transformOrigin = caveEye ? CaveLoaderEye.ROOT_ORIGIN : FOREST_ROOT_ORIGIN
  svg.style.willChange = 'transform'
  addStallSwayStyle()
  loaderSvg = svg
  panel.appendChild(svg)
  return panel
}
//
// The stall sway's keyframes and its class (see STALL_SWAY), once a page.
//
function addStallSwayStyle() {
  if (document.getElementById(STALL_SWAY_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STALL_SWAY_STYLE_ID
  const d = STALL_SWAY.deg
  style.textContent = `@keyframes ${STALL_SWAY_NAME} { 0% { transform: rotate(0deg) } 25% { transform: rotate(${d}deg) } 75% { transform: rotate(${-d}deg) } 100% { transform: rotate(0deg) } }
.${STALL_SWAY_CLASS} { animation: ${STALL_SWAY_NAME} ${STALL_SWAY.sec}s ease-in-out ${STALL_SWAY.after}ms infinite }`
  document.head.appendChild(style)
}
//
// The stall sway armed anew (see STALL_SWAY): taken off and put back on,
// its wait starting over from this frame.
//
function armStallSway() {
  if (!loaderSvg) return
  loaderSvg.classList.remove(STALL_SWAY_CLASS)
  void loaderSvg.getBoundingClientRect()
  loaderSvg.classList.add(STALL_SWAY_CLASS)
}
//
// SVG scene in three passes, as the forest's: every outline, then every
// red fill, then the stalk's lit line — the outline survives only on the
// outer silhouette and never crosses the stalk where a spike joins it.
//
function buildLoaderEyeSvg(colors) {
  const svg = svgEl('svg', {
    id: LOADER_EYE_ID,
    width: EYE_VIEW_W,
    height: EYE_VIEW_H,
    viewBox: `0 0 ${EYE_VIEW_W} ${EYE_VIEW_H}`
  })
  svg.style.overflow = 'visible'
  svg.style.width = `min(${EYE_VIEW_W}px, ${LOADER_MAX_VMIN}vmin)`
  svg.style.height = 'auto'
  const stalkContour = svgEl('path', { fill: colors.contour })
  const stalkBody = svgEl('path', { fill: colors.stem })
  const stalkLight = svgEl('path', { fill: colors.stemLight })
  const spikesContour = svgEl('path', strokeAttrs(colors.contour, SPIKE_W + LOADER_OUTLINE_W * 2))
  const spikes = svgEl('path', strokeAttrs(colors.stem, SPIKE_W))
  const knotsContour = svgEl('path', { fill: colors.contour })
  const knots = svgEl('path', { fill: colors.stem })
  const eyeGroup = svgEl('g', {})
  const openEye = svgEl('g', {})
  appendLoaderBerryBall(openEye, colors, 0, 0)
  const pupil = svgEl('circle', { r: EYE_PUPIL_R, fill: colors.pupil })
  openEye.appendChild(pupil)
  const lidClip = svgEl('clipPath', { id: EYE_LID_CLIP_ID })
  lidClip.appendChild(svgEl('circle', { cx: 0, cy: 0, r: EYE_R + EYE_CONTOUR_W + EYE_LID_AA_PAD }))
  const lid = svgEl('g', { 'clip-path': `url(#${EYE_LID_CLIP_ID})`, display: 'none' })
  const lidFill = svgEl('path', { fill: colors.stem })
  const lidEdge = svgEl('path', strokeAttrs(colors.contour, EYE_CONTOUR_W))
  lid.appendChild(lidFill)
  lid.appendChild(lidEdge)
  //
  // The lid covers the berry's contour ring too (so no sclera rim peeks out),
  // so the ring is redrawn on top of it.
  //
  lid.appendChild(svgEl('circle', {
    cx: 0,
    cy: 0,
    r: EYE_R + (EYE_CONTOUR_W + EYE_LID_AA_PAD) * 0.5,
    fill: 'none',
    stroke: colors.contour,
    'stroke-width': EYE_CONTOUR_W + EYE_LID_AA_PAD
  }))
  openEye.appendChild(lid)
  eyeGroup.appendChild(lidClip)
  eyeGroup.appendChild(openEye)
  svg.appendChild(stalkContour)
  svg.appendChild(spikesContour)
  svg.appendChild(knotsContour)
  svg.appendChild(spikes)
  svg.appendChild(knots)
  svg.appendChild(stalkBody)
  svg.appendChild(stalkLight)
  svg.appendChild(eyeGroup)
  eye = {
    stalkContour,
    stalkBody,
    stalkLight,
    spikesContour,
    spikes,
    knotsContour,
    knots,
    eyeGroup,
    openEye,
    lid,
    lidFill,
    lidEdge,
    pupil,
    time: 0,
    motion: EyeMotion.create(PUPIL_MAX_OFFSET)
  }
  return svg
}

function strokeAttrs(color, width) {
  return {
    fill: 'none',
    stroke: color,
    'stroke-width': width,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  }
}

//
// Eye-berry stack matching the in-level chain-buoy (contour, shade, lit face).
//
function appendLoaderBerryBall(parent, colors, cx, cy) {
  parent.appendChild(svgEl('circle', {
    cx,
    cy,
    r: EYE_R + EYE_CONTOUR_W,
    fill: colors.contour
  }))
  parent.appendChild(svgEl('circle', {
    cx,
    cy,
    r: EYE_R,
    fill: colors.berryShade
  }))
  parent.appendChild(svgEl('circle', {
    cx: cx + EYE_R * FOREST_SUN_LIT_OFFSET_X,
    cy: cy + EYE_R * FOREST_SUN_LIT_OFFSET_Y,
    r: EYE_R * FOREST_SUN_LIT_FRAC,
    fill: colors.berry
  }))
}

function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag)
  Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, String(value)))
  return el
}
//
// Advances the pupil / blink state and redraws the stalk at the shown
// progress (the cave's eye draws itself).
//
function drawLoaderEye(dt) {
  if (caveEye) {
    CaveLoaderEye.onDraw(caveEye, dt, loaderBarDisplayPct)
    return
  }
  if (!eye) return
  eye.time += dt
  const lidClose = EyeMotion.onUpdate(eye.motion, dt)
  const len = STALK_MAX_LEN * loaderBarDisplayPct / 100
  const points = buildStalkPoints(STALK_ROOT_X + len)
  const joints = points.slice(1, -1)
  const tip = points[points.length - 1]
  const spikeTips = joints.map((p, i) => spikeTipFor(p, i))
  const spikePaths = joints.map((p, i) => linePath(p, spikeTips[i])).join(' ')
  const stalk = buildSmoothStalkPoints(STALK_ROOT_X + len)
  eye.stalkContour.setAttribute('d', taperedPath(stalk, STALK_SEGMENT_W + LOADER_OUTLINE_W * 2, STALK_SEGMENT_W * STALK_TIP_FRAC + LOADER_OUTLINE_W * 2))
  eye.spikesContour.setAttribute('d', spikePaths)
  eye.knotsContour.setAttribute('d', loaderSpikeBallPath(spikeTips, SPIKE_BALL_R + LOADER_OUTLINE_W))
  eye.spikes.setAttribute('d', spikePaths)
  eye.knots.setAttribute('d', loaderSpikeBallPath(spikeTips, SPIKE_BALL_R))
  eye.stalkBody.setAttribute('d', taperedPath(stalk, STALK_SEGMENT_W, STALK_SEGMENT_W * STALK_TIP_FRAC))
  eye.stalkLight.setAttribute('d', taperedPath(stalk, STALK_SEGMENT_W * STALK_LIGHT_FRAC, STALK_SEGMENT_W * STALK_TIP_FRAC * STALK_LIGHT_FRAC))
  eye.eyeGroup.setAttribute('transform', `translate(${tip.x + EYE_R} ${tip.y})`)
  drawLoaderLid(lidClose)
  eye.pupil.setAttribute('cx', eye.motion.pupilX.toFixed(2))
  eye.pupil.setAttribute('cy', eye.motion.pupilY.toFixed(2))
}
//
// Joints every segment length plus the partial tip; the wave grows from zero
// at the root, so the knot stays planted while the tip (and the eye) sways.
//
function buildStalkPoints(tipX) {
  const points = []
  for (let x = STALK_ROOT_X; x < tipX; x += STALK_SEGMENT_LEN) {
    points.push({ x, y: stalkYAt(x) })
  }
  points.push({ x: tipX, y: stalkYAt(tipX) })
  return points
}
//
// The stalk's own path: a point every STALK_PATH_STEP px, plus the tip.
//
function buildSmoothStalkPoints(tipX) {
  const points = []
  for (let x = STALK_ROOT_X; x < tipX; x += STALK_PATH_STEP) {
    points.push({ x, y: stalkYAt(x) })
  }
  points.push({ x: tipX, y: stalkYAt(tipX) })
  return points
}
//
// Spikes alternate up / down per joint with a fixed per-joint length wobble,
// leaning back toward the root like the buoy arms droop toward the ground.
//
function spikeTipFor(joint, index) {
  const side = index % 2 === 0 ? -1 : 1
  const len = SPIKE_LEN + Math.sin(index * 1.17) * SPIKE_LEN_WOBBLE
  const sway = Math.sin(eye.time * STALK_WAVE_SPEED - SPIKE_SWAY_LAG - index * SPIKE_SWAY_JOINT_PHASE) * SPIKE_SWAY_AMP
  return { x: joint.x - SPIKE_LEAN_BACK + sway, y: joint.y + side * len }
}

function linePath(a, b) {
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`
}

function circlePath(cx, cy, r) {
  return `M${(cx - r).toFixed(1)} ${cy.toFixed(1)} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`
}
//
// Discs on the spike ends (contour ring or fill, by radius).
//
function loaderSpikeBallPath(spikeTips, r) {
  return spikeTips.map(p => circlePath(p.x, p.y, r)).join(' ')
}

//
// A line through points as a band `w0` thick at the stalk's root tapering
// to `w1` at its full length (STALK_MAX_LEN): every point as thick as it
// will stay while the stalk grows on — both its ends rounded (half rounds
// about them).
//
function taperedPath(points, w0, w1) {
  const n = points.length
  const left = []
  const right = []
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(n - 1, i + 1)]
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const half = widthAt(points[i], w0, w1) * HALF
    const nx = -(b.y - a.y) / long * half
    const ny = (b.x - a.x) / long * half
    left.push(`${(points[i].x + nx).toFixed(1)} ${(points[i].y + ny).toFixed(1)}`)
    right.unshift(`${(points[i].x - nx).toFixed(1)} ${(points[i].y - ny).toFixed(1)}`)
  }
  const r0 = (widthAt(points[0], w0, w1) * HALF).toFixed(2)
  const r1 = (widthAt(points[n - 1], w0, w1) * HALF).toFixed(2)
  return `M${left.join(' L')} A${r1} ${r1} 0 0 0 ${right[0]} L${right.join(' L')} A${r0} ${r0} 0 0 0 ${left[0]} Z`
}
function widthAt(p, w0, w1) {
  return w0 + (w1 - w0) * Math.max(0, Math.min(1, (p.x - STALK_ROOT_X) / STALK_MAX_LEN))
}

function stalkYAt(x) {
  const along = (x - STALK_ROOT_X) / STALK_MAX_LEN
  const wave = Math.sin(x * STALK_WAVE_FREQ - eye.time * STALK_WAVE_SPEED) * STALK_WAVE_AMP
  const drift = Math.sin(x * STALK_WAVE2_FREQ - eye.time * STALK_WAVE2_SPEED + STALK_WAVE2_PHASE) * STALK_WAVE2_AMP
  return STALK_Y + (wave + drift) * along
}

//
// Lid lower edge is a downward-bowed arc; its ends start just above the berry
// (arc middle on the top rim) and end at the bottom rim, so a full blink
// covers the whole eye.
//
function drawLoaderLid(close) {
  if (close <= 0) {
    eye.lid.setAttribute('display', 'none')
    return
  }
  const side = EYE_R + EYE_LID_OVERHANG
  const edgeY = -EYE_R - EYE_LID_BULGE * 0.5 + (EYE_R * 2 + EYE_LID_BULGE * 0.5) * close
  const arc = `Q0 ${(edgeY + EYE_LID_BULGE).toFixed(2)} ${-side} ${edgeY.toFixed(2)}`
  eye.lid.setAttribute('display', 'inline')
  eye.lidFill.setAttribute('d', `M${-side} ${-side} L${side} ${-side} L${side} ${edgeY.toFixed(2)} ${arc} Z`)
  eye.lidEdge.setAttribute('d', `M${side} ${edgeY.toFixed(2)} ${arc}`)
}

//
// Over CRT snow the panel turns into a solid plate so the caption and the eye
// never drown in the static.
//
function setLoaderPanelOverCrt(overCrt) {
  const panel = document.getElementById(LOADER_PANEL_ID)
  if (!panel) return
  panel.style.background = overCrt ? LOADER_PANEL_BG_OVER_CRT : 'transparent'
  panel.style.boxShadow = overCrt ? LOADER_PANEL_SHADOW_OVER_CRT : 'none'
}

function loaderBarCreepCeilingPct() {
  if (loaderFinishing || loaderBarReportedPct >= 100) return 100
  return Math.min(99, loaderBarReportedPct + loaderBarCreepHeadroom)
}
//
// Behind the last report the stalk catches up (bounded speed); past it, it
// creeps toward the headroom ceiling and slows as it nears it, so it never
// stops dead. A finish run grows it to the end fast (finishRate).
//
function stalkGrowthPerSec() {
  if (loaderFinishing) return finishRate
  const gap = loaderBarReportedPct - loaderBarDisplayPct
  if (gap > 0) {
    return Math.min(LOADER_BAR_CATCHUP_MAX_PER_SEC,
      Math.max(loaderBarCreepPerSec, gap * LOADER_BAR_CATCHUP_GAIN))
  }
  const room = loaderBarCreepCeilingPct() - loaderBarDisplayPct
  return loaderBarCreepPerSec * Math.max(0, room / loaderBarCreepHeadroom)
}
//
// One rAF loop per visible loader: grows the stalk and keeps the eye alive.
//
function startLoaderBarAnimation() {
  if (loaderBarAnimFrame != null) return
  let lastTs = performance.now()
  const step = (ts) => {
    if (!isLoaderVisible()) {
      loaderBarAnimFrame = null
      return
    }
    const dt = Math.min(MAX_FRAME_DT, Math.max(0, (ts - lastTs) / 1000))
    lastTs = ts
    const ceiling = loaderBarCreepCeilingPct()
    loaderBarDisplayPct < ceiling &&
      (loaderBarDisplayPct = Math.min(ceiling, loaderBarDisplayPct + stalkGrowthPerSec() * dt))
    drawLoaderEye(dt)
    armStallSway()
    loaderBarDisplayPct >= 100 && resolveFinishWaiters()
    loaderBarAnimFrame = requestAnimationFrame(step)
  }
  loaderBarAnimFrame = requestAnimationFrame(step)
}

function stopLoaderBarAnimation() {
  loaderBarAnimFrame != null && cancelAnimationFrame(loaderBarAnimFrame)
  loaderBarAnimFrame = null
}

//
// The loader coming in over the backdrop's frame kept sharp (see
// BACKDROP_EASE_SEC): that frame laid over its darkened one, under the
// stalk-eye, then eased out as the stalk-eye eases in, and gone.
//
function easeInOverSharp(loaderEl) {
  const panel = document.getElementById(LOADER_PANEL_ID)
  const layer = document.getElementById(LOADER_SHARP_ID) ?? document.createElement('div')
  layer.id = LOADER_SHARP_ID
  Object.assign(layer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', background: `url("${sharp}") center / cover no-repeat`, opacity: '1', transition: '' })
  loaderEl.prepend(layer)
  sharp = null
  panel && Object.assign(panel.style, { position: 'relative', opacity: '0', transition: '' })
  requestAnimationFrame(() => requestAnimationFrame(() => easeSharpOut(layer, panel)))
  setTimeout(() => layer.remove(), BACKDROP_EASE_SEC * 1000 * 2)
}
function easeSharpOut(layer, panel) {
  const ease = `opacity ${BACKDROP_EASE_SEC}s`
  Object.assign(layer.style, { transition: ease, opacity: '0' })
  panel && Object.assign(panel.style, { transition: ease, opacity: '1' })
}
//
// The loader's watch on and off (see STALL_MS).
//
function watchStalls() {
  stallTimer ?? (checkAt = performance.now())
  stallTimer ??= setInterval(checkStall, STALL_CHECK_MS)
}
function unwatchStalls() {
  clearInterval(stallTimer)
  stallTimer = null
}
function checkStall() {
  const now = performance.now()
  const busy = now - checkAt >= STALL_CHECK_MS + BUSY_LATE_MS
  checkAt = now
  if (!isLoaderVisible()) return unwatchStalls()
  if (document.hidden || busy) {
    progressAt = now
    return
  }
  if (now - progressAt < STALL_MS) return
  progressAt = now
  stallHandler?.(++stalls)
}
function wait(sec) {
  return new Promise(resolve => setTimeout(resolve, sec * 1000))
}
//
// One step of following the pictures loading (see followLoads).
//
function followTick(from, to, mark) {
  setLoaderBarPct(from + (to - from) * LoadProgress.shareSince(mark))
}
//
// The loader's own background: the level's backdrop over black, when one
// is kept for it (setLevelBackdrop), else black.
//
function opaqueBackground() {
  leaveBackdrop && performance.now() <= leaveBackdrop.until && (leaveBackdrop.until = Infinity)
  const left = leaveBackdrop?.until === Infinity ? leaveBackdrop.url : null
  const url = (loaderSection && backdrops.get(loaderSection)) || left
  return url ? `${LOADER_BG_OPAQUE} url("${url}") center / cover no-repeat` : LOADER_BG_OPAQUE
}
//
// A frame darkened and softened for a loader's backdrop (see
// BACKDROP_BRIGHTNESS), as a data URL.
//
function darkenedOf(source) {
  const canvas = document.createElement('canvas')
  canvas.width = source.clientWidth
  canvas.height = Math.ceil(canvas.width * source.height / source.width)
  const ctx = canvas.getContext('2d')
  ctx.filter = `brightness(${BACKDROP_BRIGHTNESS}) blur(${BACKDROP_BLUR}px)`
  ctx.drawImage(source, -BACKDROP_BLUR_PAD, -BACKDROP_BLUR_PAD, canvas.width + BACKDROP_BLUR_PAD * 2, canvas.height + BACKDROP_BLUR_PAD * 2)
  return canvas.toDataURL(BACKDROP_TYPE, BACKDROP_QUALITY)
}
