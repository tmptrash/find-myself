import * as Locale from './locale.js'
import { CFG } from '../cfg.js'
import { COMPACT_ASSETS } from '../compact-assets.js'
import { drawFiltered } from './canvas-filter.js'
import { focusGameCanvas } from './canvas-focus.js'
import * as LoadProgress from './load-progress.js'
import { figureOf } from './loader-hero.js'
import * as Pace from './loader-pace.js'
import * as Ring from './loader-ring.js'
import * as Stage from './loader-stage.js'
import { pause } from './page-yield.js'
import { pictureUrl } from './picture-format.js'
import { get, normalizeSceneName, set } from './progress.js'
//
// Shared DOM loader. Fatal errors may replace innerHTML —
// ensureLoaderStructure() rebuilds the eye before reuse. It has the hero in
// the middle (loader-hero.js) and grows a level's stalk-eye round him
// (loader-ring.js), his eyes on it, in the cave's look or the forest's
// (loader-stalk-eye.js). Its level is the one being loaded
// (setLoaderScene); for any other scene (ready, menu) the one played last
// (the saved lesson), the forest before any was. The hero's picture is
// loaded by whoever draws him, the page and the worker each its own
// (loadPictures); till the canvas shown has it, a still of him stands in the
// middle (updateStill). index.html holds the same still and one of the eye
// for the first paint, before any code is in.
//
// The eye is drawn on a canvas by its stage (loader-stage.js: the eye, how
// far its stalk has grown). Where the browser can, it is drawn off the
// page's thread (loader-worker.js, on a canvas of its own handed over to
// it): the page bakes a level in long tasks with no frame of its own for
// seconds, and an eye drawn by the page stood still through them — that
// one goes on swaying, looking about and growing. Till the worker has
// drawn its first frame (its code is on its way; a browser with no such
// canvas, or no frames in a worker, never gets there; a worker that fails
// is dropped for good) the page draws the eye itself, on the canvas under
// it, from its own stage — which goes on taking every order the worker's
// does (orderStage), so either can carry on from the other: the worker
// from a snapshot of the page's (syncWorker), the page from its own if
// the worker fails (dropWorker).
//
const CAVE_SECTION = 'cave'
const FOREST_SECTION = 'forest'
const KEY_LAST_LESSON = 'lastLesson'
const LOADER_PANEL_ID = 'loader-panel'
const LOADER_EYE_ID = 'loader-eye'
//
// The loader's own canvases carry LOADER_CANVAS_CLASS: every other canvas
// of the page is the game's (GAME_CANVASES: hidden under the loader, taken
// off the page with a failed engine).
//
const LOADER_CANVAS_CLASS = 'loader-eye-canvas'
export const GAME_CANVASES = `canvas:not(.${LOADER_CANVAS_CLASS})`
//
// Bumped when loader eye DOM changes so ensureLoaderStructure() rebuilds
// instead of keeping an old one from a previous bundle.
//
const LOADER_EYE_REVISION = 29
//
// The loader's picture (Ring.VIEW: a square) stands in a holder of its size,
// LOADER_SIDE a side: set in index.html (the start loader is up before any
// code), the same before the ready screen as before a level.
// The panel's side padding is no more
// than LOADER_SIDE_PAD_VW. Its canvases reach Stage.PAD units past the
// holder all round, each as many px as the screen shows of it.
//
const LOADER_SIDE = 'var(--loader-side)'
const LOADER_SIDE_PAD_VW = 5
const EYE_DENSITY_MOST = 2
const FULL = 100
const HALF = 0.5
//
// The bar's stages, shared by every loading: the engine's own boot fills it
// to ENGINE_BAR_PCT, a scene's pictures to PACKS_DONE_BAR_PCT (a level's
// build then goes on from there, see LEVEL_BUILD_FROM_PCT … FULL) — so the
// bar is never full before the scene really is up: it used to run out at
// the engine's boot and sit there through the seconds the scene took.
//
export const ENGINE_BAR_PCT = 30
export const PACKS_DONE_BAR_PCT = 85
//
// While the page is too busy to draw the loader (a level baking in one
// long task: no animation frame for seconds), the browser's compositor
// sways it on its own: the stalk-eye's canvas turning about the ring's
// middle, the hero under it staying still, STALL_SWAY.deg either way —
// as far as the stalk's own sway takes it — over STALL_SWAY.sec a round.
// That sway is armed anew every frame the loader is drawn (armStallSway) to
// start STALL_SWAY.after ms later: while frames come it never starts, the
// loader looks just as it draws itself; once they stop it starts by itself,
// off the main thread, and runs till they come again. Only the eye the page itself draws needs it: the worker's
// never stops.
//
const STALL_SWAY = { deg: 1.2, sec: 2.8, after: 150 }
const STALL_SWAY_NAME = 'loader-stall-sway'
const STALL_SWAY_CLASS = 'loader-stall'
const STALL_SWAY_STYLE_ID = 'loader-stall-style'
//
// The hero's picture (loader-hero.js): its file and the key of its crop.
//
const HERO_ASSET = 'compact/loader_hero.webp'
//
// The painted pieces of each style's stalk (loader-branch.js), likewise.
//
const KIT_ASSETS = {
  [Stage.STYLE.FOREST]: 'forest/compact/loader_kit.webp',
  [Stage.STYLE.CAVE]: 'cave0/compact/loader_kit.webp'
}

export const DEFAULT_GPU_YIELD_FRAMES = 2
//
// Told whenever the loader comes on screen or goes (onLoaderToggle).
//
let loaderToggleListener = null
//
// Told when the loader comes on screen, and whose eye is on it, or goes (onLevelLoader), and
// the section it was told of last (null: none is up).
//
let levelLoaderListener = null
let levelLoaderSection = null
let growthListener = null
//
// The page's own stage (the eye and its stalk's length: reported progress
// against the shown one) and its frames while it draws the eye itself:
// the holder the eye stands in, the page's canvas and the worker's, how
// big they are drawn (eyeSize: Stage.sizeOf). The worker, once it has
// asked for the stage (workerSynced: from then on it takes every order)
// and once its first frame is drawn (workerOn: it draws the eye, the page
// no more); a worker that failed is never started again (workerFailed).
//
const stage = Stage.create(Stage.STYLE.FOREST)
let loaderBarAnimFrame = null
let lastFrameAt = 0
let holder = null
let mainCanvas = null
let mainCtx = null
let centerCanvas = null
let centerCtx = null
let workerCanvas = null
let eyeSize = null
let worker = null
let workerSynced = false
let workerOn = false
let workerFailed = false
//
// The hero's still (see updateStill), whether the worker has drawn the hero,
// and the pictures the page has asked for.
//
let still = null
let workerHasHero = false
const picturesAsked = new Set()
//
// Following the pictures loading (followLoads): the bar is set from their
// share in (load-progress.js) every FOLLOW_EVERY_MS.
//
const FOLLOW_EVERY_MS = 200
let followTimer = null
//
// On hide the stalk first grows to its full length (Stage.finish), holds
// a beat, then the loader goes. The timeout covers a paused rAF
// (background tab).
//
const LOADER_FINISH_HOLD_SEC = 0.15
const LOADER_FINISH_TIMEOUT_SEC = 2
//
// The game's canvas, hidden under the loader, comes on this many frames before the loader goes: a browser lets go of what a
// hidden canvas held, and where its next frame was late (a weak tablet's first one) the screen stood black.
//
const SEEN_FRAMES = 3
//
// The loader's look and place.
//
const LOADER_Z_DEFAULT = '9999'
const LOADER_BG_OPAQUE = '#000000'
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
// A level whose backdrop the menu has not given on this page (opened by its
// link or by a reload of the game's own, then rebooted by a turned phone or a
// resized window) stands on a ready picture of it (BACKDROP_STILLS, by
// section: the menu's frame, darkened and softened as above — npm run
// loader-backs). Those of all levels are loaded once the page's first loader
// is gone, a level's own at once when that loader is for it. Any other scene
// (menu, ready) stands on the level played last; black is only the page's
// first loader, and a level's till its picture is in.
//
const BACKDROP_STILLS = {
  [FOREST_SECTION]: 'forest/compact/loader_back.webp',
  [CAVE_SECTION]: 'cave0/compact/loader_back.webp'
}
const backdropStills = new Map()
//
// The ready screen left for the menu (setLeaveBackdrop): its last frame,
// darkened as a level's backdrop is, behind a loader that comes
// up within LEAVE_BACKDROP_MS (the menu baked anew, the engine rebooted as
// the first tap's fullscreen resizes the page) — kept till that loader
// goes, then dropped. Its eye is the ready screen's own, the forest's.
//
const LEAVE_BACKDROP_MS = 4000
let leaveBackdrop = null
//
// The ready screen has a big eye of its own: the loader over it stands
// right on that one, as big as before a level, the hero in its place (eyeSpot:
// where the middle of its white is on the scene's canvas, shares of the canvas,
// `w` × `h` CSS px), so the one takes the other's place on the spot: leaving it
// (setLeaveBackdrop) and coming in (standEye, once the scene is laid out;
// till then the page's root carries READY_LOADER_CLASS and index.html's
// --loader-shift and --loader-lift, the same place worked out ahead). Dropped as the loader goes.
//
const READY_SCENE = 'ready'
const READY_LOADER_CLASS = 'ready-loader'
const LOADER_LIFT = 'translate(var(--loader-shift, 0px), var(--loader-lift, 0px))'
let eyeSpot = null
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
// How each way of loading goes on this device (loader-pace.js: how long it takes and how its reports lie in that time), by
// its name (wayOf), kept under KEY_LOAD_PACE as the loader goes and told to the stage as it shows; `reports`: this load's so
// far, each timed from `paceFrom` (null: it tells nothing, the page was out of view meanwhile). The page's first loader is
// up before this code: its load is timed from here on.
//
const KEY_LOAD_PACE = 'loadPace'
const FIRST_OF_PAGE = 'boot '
let loaderScene = null
let reports = []
let paceFrom = performance.now()
//
// The eye the loader shows the next time it comes up: the forest's or the
// cave's (setLoaderScene).
//
let loaderStyle = Stage.STYLE.FOREST
//
// Finish run: stalk grows to 100% before hiding; showLoader() bumps the token
// to cancel a pending hide and keep the same session going.
//
let loaderFinishWaiters = []
let loaderHideToken = 0

/**
 * Picks the loader's level for the scene about to be loaded: a level's own,
 * any other scene (ready, menu) the one played last, the forest before any
 * was. Takes effect the next time the loader shows.
 * @param {string|null} sceneName - Scene being loaded
 */
export function setLoaderScene(sceneName) {
  loaderSection = sceneName?.match(LESSON_SECTION)?.[1] ?? null
  const isOther = loaderScene !== sceneName
  loaderScene = sceneName
  isOther && isLoaderVisible() && expectWay(true)
  document.documentElement.classList.toggle(READY_LOADER_CLASS, sceneName === READY_SCENE)
  pickStyle()
  loaderSection && loadBackdropStill(loaderSection)
}

/**
 * Keeps a level's menu backdrop for its loader (see BACKDROP_BRIGHTNESS): taken
 * off the game's canvas right after a frame of the backdrop alone is drawn
 * (a WebGL canvas holds its picture only till that frame is shown). Shown
 * from the next time a loader of that section's level shows.
 * @param {string} section - The level's section ('forest', 'cave')
 * @param {HTMLCanvasElement} source - The canvas with the backdrop on it
 * @param {{w: number, h: number}} laidOut - The scene's size (see frameSizeOf)
 */
export function setLevelBackdrop(section, source, laidOut) {
  if (!source.width || !source.height || !source.clientWidth) return
  const whole = frameOf(source, laidOut)
  backdrops.set(section, darkenedOf(whole))
  sharp = whole.toDataURL(BACKDROP_TYPE, BACKDROP_QUALITY)
}

/**
 * The size a scene is laid out for: its canvas's as it starts (CSS px). A window that grows after
 * that (a tablet going fullscreen at the very tap the scene is left by) grows the
 * canvas at once, the scene drawn in a part of it, bare strips past it.
 * @param {HTMLCanvasElement} canvas - The scene's canvas
 * @returns {{w: number, h: number}}
 */
export function frameSizeOf(canvas) {
  return { w: canvas.clientWidth, h: canvas.clientHeight }
}

/**
 * Keeps the ready screen's last frame for the loader that comes up as it is
 * left for the menu (see LEAVE_BACKDROP_MS): taken off the game's canvas
 * right after that frame is drawn.
 * @param {HTMLCanvasElement} source - The canvas with the frame on it
 * @param {{x: number, y: number}} eye - Its big eye (see standEye)
 * @param {{w: number, h: number}} laidOut - The scene's size (see frameSizeOf)
 */
export function setLeaveBackdrop(source, eye, laidOut) {
  if (!source.width || !source.height || !source.clientWidth) return
  leaveBackdrop = { url: darkenedOf(frameOf(source, laidOut)), until: performance.now() + LEAVE_BACKDROP_MS }
  eyeSpot = { ...eye, ...laidOut }
  pickStyle()
}

/**
 * Stands the loader now on screen right on the ready screen's eye (see eyeSpot).
 * @param {HTMLCanvasElement} canvas - The scene's canvas
 * @param {{x: number, y: number}} eye - The middle of the white of its eye, shares of the canvas
 */
export function standEye(canvas, eye) {
  if (!isLoaderVisible() || !canvas.clientWidth) return
  eyeSpot = { ...eye, w: canvas.clientWidth, h: canvas.clientHeight }
  placeEye()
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
  const shown = document.getElementById(LOADER_EYE_ID)
  const current = shown?.dataset.revision === String(LOADER_EYE_REVISION) && shown.dataset.style === loaderStyle
  if (document.getElementById(LOADER_PANEL_ID) && current) return
  loaderEl.innerHTML = ''
  loaderEl.appendChild(buildLoaderPanel())
}
/**
 * Shows the full-screen loader and takes the mouse cursor away until it hides.
 * @param {Object} [opts]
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
  orderStage('restart', continuing)
  continuing || startNotes()
  loaderEl.style.display = 'flex'
  loaderEl.style.background = opaqueBackground()
  loaderEl.style.zIndex = LOADER_Z_DEFAULT
  placeEye()
  drawLoaderEye(0)
  startLoaderBarAnimation()
  opts.fromBackdrop && sharp && easeInOverSharp(loaderEl)
  showCanvases(false)
  loaderToggleListener?.(true)
  tellLevelLoader(true)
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
 * Asks to be told when the loader comes on screen — of which level its eye is
 * ('forest', 'cave'), whatever is being loaded — and when it goes (null).
 * @param {(section: string|null) => void} listener - The one listener (a later call replaces it)
 */
export function onLevelLoader(listener) {
  levelLoaderListener = listener
  levelLoaderSection = null
  tellLevelLoader(isLoaderVisible())
}

/**
 * Asks to be told with every frame of the loader how loud its stalk's growth
 * is to be heard (Stage.heardGrowth), by whoever draws it.
 * @param {(loud: number) => void} listener - For the frames the page draws
 * @param {MessagePort} port - For the worker's: handed over to it
 */
export function onGrowth(listener, port) {
  growthListener = listener
  worker?.postMessage({ heard: port }, [port])
}
//
// Tells levelLoaderListener what became of the loader, once for each change.
//
function tellLevelLoader(visible) {
  const section = visible ? styleSection() : null
  if (section === levelLoaderSection) return
  levelLoaderSection = section
  levelLoaderListener?.(section)
}
/**
 * Opaque loader backdrop again once the loader is done, so a later bare
 * re-show (the fatal error) does not inherit a level's backdrop.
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
 * vanishes halfway; then the game draws under it (see SEEN_FRAMES).
 */
export function hideLoader() {
  if (loaderHeld) return
  if (!isLoaderVisible()) {
    finishHideLoader()
    return
  }
  const token = ++loaderHideToken
  keepPace()
  return growStalkToEnd()
    .then(() => wait(LOADER_FINISH_HOLD_SEC))
    .then(() => token === loaderHideToken && showCanvases(true))
    .then(() => pause(SEEN_FRAMES))
    .then(() => token === loaderHideToken && finishHideLoader())
}
/**
 * Reports loading progress. The stalk never shrinks within one visible
 * session — a new phase reporting from 0 only pauses its growth.
 * @param {number} pct - Progress 0..100
 */
export function setLoaderBarPct(pct) {
  const clamped = Math.min(FULL, Math.max(0, pct))
  if (clamped === 0) {
    orderStage('report', 0)
    return
  }
  if (clamped <= stage.reported) return
  orderStage('report', clamped)
  noteReport(clamped)
  progressAt = performance.now()
  isLoaderVisible() && startLoaderBarAnimation()
}
/**
 * Moves the bar along with the pictures loading (load-progress.js): from
 * `from` % to `to` % as the share of those asked for from now on comes
 * in — till stopFollowingLoads (one follow at a time).
 * @param {number} from - Bar % with none of them in
 * @param {number} to - Bar % with all of them in
 */
export function followLoads(from, to) {
  stopFollowingLoads()
  followTimer = setInterval(followTick, FOLLOW_EVERY_MS, from, to, LoadProgress.mark())
}

/**
 * Stops the bar following the pictures loading (see followLoads).
 */
export function stopFollowingLoads() {
  followTimer && clearInterval(followTimer)
  followTimer = null
}
/**
 * Resolves after the given number of animation frames and a turn of the
 * page's queue (page-yield.js).
 * @param {number} [frames=DEFAULT_GPU_YIELD_FRAMES]
 * @returns {Promise<void>}
 */
export function yieldForGpu(frames = DEFAULT_GPU_YIELD_FRAMES) {
  return pause(frames)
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
  holder = null
  loaderEl.innerHTML = `<div dir="auto" style="color:#fff;font-family:${CFG.visual.fonts.regularFull};text-align:center;padding:24px">${message}</div>`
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
  showFatalLoaderError(Locale.text('startFailed'), { onTap: () => location.reload() })
}

//
// Resolves once the stalk is drawn at full length (or after the timeout when
// rAF is paused and the stalk cannot grow): the page's own stage shows it,
// or the worker tells (`grown`: onWorkerMessage).
//
function growStalkToEnd() {
  orderStage('finish')
  startLoaderBarAnimation()
  const grown = new Promise(resolve => {
    !workerOn && stage.shown >= FULL ? resolve() : loaderFinishWaiters.push(resolve)
  })
  return Promise.race([grown, wait(LOADER_FINISH_TIMEOUT_SEC)])
}

function resolveFinishWaiters() {
  const waiters = loaderFinishWaiters
  loaderFinishWaiters = []
  waiters.forEach(resolve => resolve())
}
//
// Shows or hides all the game draws on (hidden under the loader).
//
function showCanvases(shown) {
  document.querySelectorAll(GAME_CANVASES).forEach(canvas => (canvas.style.visibility = shown ? 'visible' : 'hidden'))
}
function finishHideLoader() {
  orderStage('complete')
  resolveFinishWaiters()
  unwatchStalls()
  //
  // A worker left running draws the loader nobody sees all through the game: no order after this one sets the frames going.
  //
  stopLoaderBarAnimation()
  const loaderEl = document.getElementById('loader')
  if (!loaderEl) return
  leaveBackdrop = null
  eyeSpot = null
  restoreLoaderDefaultBackdrop()
  loaderEl.style.display === 'flex' && (lastLoad = performance.now() - loadFrom)
  loaderEl.style.display = 'none'
  showCanvases(true)
  focusGameCanvas()
  loaderToggleListener?.(false)
  tellLevelLoader(false)
  Object.keys(BACKDROP_STILLS).forEach(loadBackdropStill)
  hideWatcher?.()
  const once = [...hideOnce]
  hideOnce.clear()
  once.forEach(fn => fn())
}
//
// Stalk-eye only.
//
function buildLoaderPanel() {
  const panel = document.createElement('div')
  panel.id = LOADER_PANEL_ID
  Object.assign(panel.style, {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: `28px min(40px, ${LOADER_SIDE_PAD_VW}vw)`,
    borderRadius: '8px',
    background: 'transparent',
    transform: LOADER_LIFT
  })
  panel.appendChild(buildEyeHolder())
  return panel
}
//
// The section of the level played last (the saved lesson's), null before any
// was (a section's completion marker is no lesson either: the forest).
//
function lastPlayedSection() {
  return normalizeSceneName(get(KEY_LAST_LESSON, null))?.match(LESSON_SECTION)?.[1] ?? null
}
//
// The holder the eye stands in (its picture's size: see LOADER_SIDE)
// with the loader's canvases in it — the same two for as long as the page
// lives (the worker draws on its own for good) —, the stage showing the
// style's eye.
//
function buildEyeHolder() {
  const view = Ring.VIEW
  orderStage('setStyle', loaderStyle)
  mainCanvas ?? buildCanvases()
  holder = document.createElement('div')
  holder.id = LOADER_EYE_ID
  holder.dataset.revision = String(LOADER_EYE_REVISION)
  holder.dataset.style = loaderStyle
  still = document.createElement('div')
  still.className = 'loader-still'
  holder.appendChild(still)
  Object.assign(holder.style, {
    position: 'relative',
    width: LOADER_SIDE,
    height: LOADER_SIDE
  })
  addStallSwayStyle()
  mainCanvas.classList.remove(STALL_SWAY_CLASS)
  for (const canvas of [centerCanvas, mainCanvas, workerCanvas]) {
    if (!canvas) continue
    Object.assign(canvas.style, {
      position: 'absolute',
      left: `${-Stage.PAD / view.w * FULL}%`,
      top: `${-Stage.PAD / view.h * FULL}%`,
      width: `${(view.w + Stage.PAD * 2) / view.w * FULL}%`,
      height: `${(view.h + Stage.PAD * 2) / view.h * FULL}%`
    })
    holder.appendChild(canvas)
  }
  updateStill()
  eyeSize = null
  return holder
}
//
// The eye keeps its place on what is under it while the window changes.
//
function onResize() {
  isLoaderVisible() && placeEye()
}
//
// The page's own canvas, and the worker with its (see the header): the
// worker's stays out of sight till its first frame is drawn (takeOver).
//
function buildCanvases() {
  mainCanvas = document.createElement('canvas')
  mainCanvas.className = LOADER_CANVAS_CLASS
  //
  // What sways while the page is busy (see STALL_SWAY).
  //
  mainCanvas.style.willChange = 'transform'
  mainCtx = mainCanvas.getContext('2d')
  window.addEventListener('resize', onResize)
  centerCanvas = document.createElement('canvas')
  centerCanvas.className = LOADER_CANVAS_CLASS
  centerCtx = centerCanvas.getContext('2d')
  if (workerFailed || !window.Worker || !mainCanvas.transferControlToOffscreen) return
  workerCanvas = document.createElement('canvas')
  workerCanvas.className = LOADER_CANVAS_CLASS
  workerCanvas.style.display = 'none'
  try {
    const offscreen = workerCanvas.transferControlToOffscreen()
    worker = new Worker(new URL('./loader-worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = onWorkerMessage
    worker.onerror = dropWorker
    worker.postMessage({ canvas: offscreen }, [offscreen])
  } catch {
    dropWorker()
  }
}
//
// The worker's word: it is in and asks for the stage (`ready`), its first
// frame of that stage is drawn (`drawn`), a finish run's stalk stands at
// its full length (`grown`), it has drawn a frame and waits for the page to
// have got to it (`frame`: in Safari's engine, see loader-worker.js).
//
function onWorkerMessage(event) {
  event.data.ready && syncWorker()
  event.data.drawn && takeOver()
  event.data.heroIn && (workerHasHero = true)
  updateStill()
  event.data.grown && resolveFinishWaiters()
  event.data.frame && worker?.postMessage({ seen: true })
}
//
// The worker is given the page's stage as it is now (its eye mid-motion),
// the canvas's size and whether the loader shows; from here on it takes
// every order the page's stage takes.
//
function syncWorker() {
  workerSynced = true
  worker.postMessage({ sync: Stage.snapshot(stage), size: eyeSize ?? undefined, run: isLoaderVisible() })
  askWorkerPictures()
}
//
// The hero's picture and the shown style's stalk's pieces, for both who may draw
// them. The page's own are loaded once; one that fails is asked for again the
// next time.
//
function loadPictures() {
  askWorkerPictures()
  loadPicture(HERO_ASSET, takeHero)
  loadPicture(KIT_ASSETS[loaderStyle], takeKit.bind(null, loaderStyle))
}
async function loadPicture(asset, take) {
  if (picturesAsked.has(asset)) return
  picturesAsked.add(asset)
  const img = new Image()
  try {
    img.src = await addressOf(asset)
    await img.decode()
    take(img, COMPACT_ASSETS[asset])
    isLoaderVisible() && drawLoaderEye(0)
    updateStill()
  } catch {
    picturesAsked.delete(asset)
  }
}
function takeHero(img, crop) {
  Stage.setHero(stage, figureOf(img, crop, newCanvas))
}
function takeKit(style, img, crop) {
  Stage.setKit(stage, style, img, crop)
}
async function addressOf(asset) {
  return new URL(await pictureUrl(`./${asset}`), document.baseURI).href
}
function newCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}
//
// The still (index.html's .loader-still, the hero in the middle) stands there
// till the canvas shown has his picture, however slow it comes in.
//
function updateStill() {
  still && (still.hidden = workerOn ? workerHasHero : Boolean(stage.figure))
}
//
// The worker's own copies of them (it loads each only once: see
// loader-worker.js).
//
async function askWorkerPictures() {
  if (!workerSynced) return
  const style = loaderStyle
  const [hero, kit] = await Promise.all([pictureJob(HERO_ASSET), pictureJob(KIT_ASSETS[style])])
  worker?.postMessage({ hero, kit: { ...kit, style } })
}
async function pictureJob(asset) {
  return { url: await addressOf(asset), compact: COMPACT_ASSETS[asset] }
}
//
// The worker draws the eye from here on: its canvas shows, the page's
// goes, with its frames and its stall sway.
//
function takeOver() {
  workerOn = true
  loaderBarAnimFrame != null && cancelAnimationFrame(loaderBarAnimFrame)
  loaderBarAnimFrame = null
  workerCanvas.style.display = 'block'
  mainCanvas.style.display = 'none'
  centerCanvas.style.display = 'none'
  mainCanvas.classList.remove(STALL_SWAY_CLASS)
  updateStill()
}
//
// The worker failed (its code did not come, it threw): gone for good, the
// page draws the eye itself again — its stage has taken every order
// since, only its stalk stood still: it carries on from the last report.
//
function dropWorker() {
  worker?.terminate()
  worker = null
  workerSynced = false
  workerOn = false
  workerFailed = true
  workerCanvas?.remove()
  workerCanvas = null
  mainCanvas.style.display = 'block'
  centerCanvas.style.display = 'block'
  stage.shown = Math.max(stage.shown, Stage.dueLength(stage))
  updateStill()
  isLoaderVisible() && startLoaderBarAnimation()
}
//
// An order to the stage (a Stage function by name, with its arguments):
// to the page's own and, once it has asked for the stage, the worker's.
//
function orderStage(call, ...args) {
  Stage[call](stage, ...args)
  workerSynced && worker.postMessage({ call, args })
}
//
// The way being loaded: its scene, apart when it is the page's first one (the engine and the code come in with it).
//
function wayOf() {
  return (lastLoad === null ? FIRST_OF_PAGE : '') + (loaderScene ?? '')
}
function expectWay(goesOn) {
  orderStage('expect', Pace.habitFor(wayOf(), get(KEY_LOAD_PACE, {})), goesOn)
}
//
// A load of its own begins.
//
function startNotes() {
  reports = []
  paceFrom = performance.now()
  expectWay(false)
}
//
// Notes a report of the load on screen, and at its end what it tells of its way.
//
function noteReport(pct) {
  document.hidden && (reports = null)
  const last = reports?.[reports.length - 1]
  isLoaderVisible() && reports && pct > (last?.pct ?? 0) && reports.push({ pct, at: performance.now() - paceFrom })
}
function keepPace() {
  const habit = reports && !document.hidden && Pace.habitOf(reports, performance.now() - paceFrom)
  reports = null
  habit && set(KEY_LOAD_PACE, { ...get(KEY_LOAD_PACE, {}), [wayOf()]: habit })
}
//
// The style of the loader's eye: its level's, or the one's played last.
//
function pickStyle() {
  const section = loaderSection ?? lastPlayedSection()
  loaderStyle = section === CAVE_SECTION ? Stage.STYLE.CAVE : Stage.STYLE.FOREST
  loadPictures()
}
function styleSection() {
  return loaderStyle === Stage.STYLE.CAVE ? CAVE_SECTION : FOREST_SECTION
}
function isLeaving() {
  return Boolean(leaveBackdrop) && performance.now() <= leaveBackdrop.until
}
//
// The loader's picture put in its place: on the ready screen's eye while
// there is one under it (eyeSpot; its frame covers the loader from the top
// down: opaqueBackground), else in the middle of the screen.
//
function placeEye() {
  const loaderEl = document.getElementById('loader')
  const panel = document.getElementById(LOADER_PANEL_ID)
  if (!panel || !holder) return
  const spot = loaderSection ? null : eyeSpot
  const cover = spot && Math.max(loaderEl.clientWidth / spot.w, loaderEl.clientHeight / spot.h)
  panel.style.transform = spot
    ? `translate(${(spot.x - HALF) * spot.w * cover}px, ${spot.y * spot.h * cover - loaderEl.clientHeight * HALF}px)`
    : LOADER_LIFT
  fitEye()
}
//
// The canvases sized to what the screen shows of the eye now (the
// holder's width, the screen's px a CSS px): each as many px as it takes
// up, so the eye is as crisp as the screen (no more than EYE_DENSITY_MOST
// to a CSS px: a phone's three made every frame of the worker's twice as
// heavy, with nothing to see for it). Looked at whenever the loader
// shows (a new window size, another style's picture).
//
function fitEye() {
  if (!holder?.clientWidth) return
  const size = Stage.sizeOf(holder.clientWidth / Ring.VIEW.w * Math.min(EYE_DENSITY_MOST, window.devicePixelRatio || 1))
  if (eyeSize && eyeSize.width === size.width && eyeSize.height === size.height) return
  eyeSize = size
  mainCanvas.width = size.width
  mainCanvas.height = size.height
  centerCanvas.width = size.width
  centerCanvas.height = size.height
  workerSynced && worker.postMessage({ size })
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
  if (!holder) return
  mainCanvas.classList.remove(STALL_SWAY_CLASS)
  void mainCanvas.getBoundingClientRect()
  mainCanvas.classList.add(STALL_SWAY_CLASS)
}
//
// The eye drawn anew where it is drawn now: by the page on its own canvas
// (its motion moved on by `dt` s), or by the worker (which draws after
// every message: nothing to ask for).
//
function drawLoaderEye(dt) {
  if (workerOn || !eyeSize) return
  Stage.onDraw(stage, mainCtx, eyeSize.scale, dt, centerCtx)
}
//
// The loader's frames while it shows: the worker's own (told to run as
// soon as it has the stage) and, till it draws the eye, one rAF loop of
// the page's — it grows the stalk and keeps the eye alive.
//
function startLoaderBarAnimation() {
  workerSynced && worker.postMessage({ run: true })
  if (workerOn || loaderBarAnimFrame != null) return
  lastFrameAt = performance.now()
  loaderBarAnimFrame = requestAnimationFrame(onLoaderFrame)
}
function onLoaderFrame(ts) {
  loaderBarAnimFrame = null
  if (workerOn || !isLoaderVisible()) return
  const dt = Stage.frameSeconds(ts - lastFrameAt)
  lastFrameAt = ts
  Stage.onUpdate(stage, dt)
  drawLoaderEye(dt)
  growthListener?.(Stage.heardGrowth(stage))
  armStallSway()
  stage.shown >= FULL && resolveFinishWaiters()
  loaderBarAnimFrame = requestAnimationFrame(onLoaderFrame)
}

function stopLoaderBarAnimation() {
  workerSynced && worker.postMessage({ run: false })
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
// The loader's own background over black: its level's backdrop, or the
// frame of the ready screen being left, or — for any other scene, once the
// page's first loader is gone — the backdrop of the level played last.
//
function opaqueBackground() {
  isLeaving() && (leaveBackdrop.until = Infinity)
  const left = leaveBackdrop?.until === Infinity ? leaveBackdrop.url : null
  if (left && !loaderSection) return `${LOADER_BG_OPAQUE} url("${left}") top / cover no-repeat`
  const section = loaderSection ?? (lastLoad === null ? null : styleSection())
  const level = backdrops.get(section) ?? backdropStills.get(section)?.src
  return level ? `${LOADER_BG_OPAQUE} url("${level}") center / cover no-repeat` : LOADER_BG_OPAQUE
}
//
// Loads a level's ready backdrop (see BACKDROP_STILLS); a loader already up
// and waiting for it takes it at once.
//
function loadBackdropStill(section) {
  BACKDROP_STILLS[section] && loadPicture(BACKDROP_STILLS[section], takeBackdropStill.bind(null, section))
}
function takeBackdropStill(section, img) {
  backdropStills.set(section, img)
  const loaderEl = document.getElementById('loader')
  isLoaderVisible() && (loaderEl.style.background = opaqueBackground())
}
//
// The part of a canvas its scene is drawn in (see frameSizeOf), at its CSS size: from the top left corner.
//
function frameOf(source, { w, h }) {
  const frame = document.createElement('canvas')
  frame.width = Math.min(w, source.clientWidth) || source.clientWidth
  frame.height = Math.min(h, source.clientHeight) || source.clientHeight
  const across = source.width / source.clientWidth
  const down = source.height / source.clientHeight
  frame.getContext('2d').drawImage(source, 0, 0, frame.width * across, frame.height * down, 0, 0, frame.width, frame.height)
  return frame
}
//
// A frame darkened and softened for a loader's backdrop (see
// BACKDROP_BRIGHTNESS), as a data URL.
//
function darkenedOf(source) {
  const canvas = document.createElement('canvas')
  canvas.width = source.width
  canvas.height = source.height
  const ctx = canvas.getContext('2d')
  drawFiltered(ctx, { brightness: BACKDROP_BRIGHTNESS, blur: BACKDROP_BLUR }, source, -BACKDROP_BLUR_PAD, -BACKDROP_BLUR_PAD, canvas.width + BACKDROP_BLUR_PAD * 2, canvas.height + BACKDROP_BLUR_PAD * 2)
  return canvas.toDataURL(BACKDROP_TYPE, BACKDROP_QUALITY)
}
