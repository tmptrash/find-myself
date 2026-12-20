import * as BootLoader from './boot-loader.js'
import { bootEngine, teardownEngine, RESOLUTION_MODE } from './game-engine.js'
import { runEngineTeardown } from './engine-teardown.js'
import { CFG } from '../cfg.js'
import { isTouchDevice } from './touch-input.js'

//
// Scene name prefixes that run on the native-resolution engine. `ready` and
// `menu` join the Forest and Cave levels here so the whole flow (ready → menu →
// forest → cave) never needs an engine swap — their background/layout code
// recomputes itself from the live k.width()/k.height() instead of assuming a
// fixed 1920x1080 canvas (see menu-bg-generator.js's recomputeMenuBgLayout and
// each scene's own recomputeLayout()). Only forest-complete still runs on the
// fixed 1920x1080 engine.
//
const NATIVE_RESOLUTION_SCENE_PREFIXES = ['lesson-forest', 'lesson-cave', 'ready', 'menu']
//
// Avoid flashing the DOM loader on fast engine swaps (e.g. right after the
// yellow pre-Forest subtitle when boot finishes within this window).
//
const ENGINE_SWAP_LOADER_DELAY_MS = 200
//
// Currently live Kaplay instance and which resolution mode it was booted in.
//
let activeEngine = null
let activeResolutionMode = null
//
// The world zoom it was booted with (CFG.visual.worldZoom; null: none).
//
let activeZoom = null
let activeSceneName = null
//
// Native-resolution scenes register audio teardown here — Kaplay onSceneLeave
// does not run when the native engine is destroyed during a resolution swap
// (menu / other levels).
//
let nativeTeardown = null

/**
 * The currently active Kaplay instance, or null before the first boot.
 * @returns {Object|null}
 */
export function getActiveEngine() {
  return activeEngine
}

/**
 * The resolution mode the active engine was booted with.
 * @returns {string|null}
 */
export function getActiveResolutionMode() {
  return activeResolutionMode
}

/**
 * Registers the currently live engine. Called once right after the initial
 * boot in index.js, and again internally after every engine swap.
 * @param {Object} k - Kaplay instance
 * @param {string} mode - One of RESOLUTION_MODE
 * @param {Object|null} [zoom=null] - Its world zoom (worldZoomForScene)
 */
export function setActiveEngine(k, mode, zoom = null) {
  activeEngine = k
  activeResolutionMode = mode
  activeZoom = zoom
}

/**
 * The world zoom a scene is played at (see CFG.visual.worldZoom): none on a
 * phone or a tablet, whose world is scaled to the screen already
 * (nativeWorldScale).
 * @param {string} sceneName
 * @returns {{wide: number, upright: number}|null} null: none
 */
export function worldZoomForScene(sceneName) {
  if (typeof sceneName !== 'string' || isTouchDevice()) return null
  return Object.entries(CFG.visual.worldZoom).find(([prefix]) => sceneName.startsWith(prefix))?.[1] ?? null
}

/**
 * Whether the live engine is the one a scene needs: its resolution mode and
 * its world zoom.
 * @param {string} sceneName
 * @returns {boolean}
 */
export function isEngineFor(sceneName) {
  return Boolean(activeEngine) && resolutionModeForScene(sceneName) === activeResolutionMode && worldZoomForScene(sceneName) === activeZoom
}

/**
 * Stops native loop audio and tears down the live Kaplay instance (Vite HMR
 * dispose — avoids a second boot stacking the ready scene's sound over the old one).
 */
export function disposeActiveEngineForHotReload() {
  runEngineTeardown()
  activeResolutionMode === RESOLUTION_MODE.NATIVE && runNativeTeardown()
  const stale = activeEngine
  stale && teardownEngine(stale)
  activeEngine = null
  activeResolutionMode = null
  activeSceneName = null
}

/**
 * Scene to resume after a reboot, including a menu still loading.
 * @returns {string|null}
 */
export function getActiveSceneName() {
  return activeSceneName
}

/**
 * Records the scene about to be entered so a mid-run resize can reboot into it.
 * @param {string|null} sceneName
 */
export function setActiveSceneName(sceneName) {
  activeSceneName = sceneName || null
}
/**
 * Registers a one-shot callback that stops native-scene loop audio (music, rain)
 * before the engine is torn down for a resolution swap.
 * @param {Function|null} fn
 */
export function registerNativeTeardown(fn) {
  nativeTeardown = fn
}
/**
 * Forest-level alias — same registry as registerNativeTeardown.
 * @param {Function|null} fn
 */
export function registerForestNativeTeardown(fn) {
  registerNativeTeardown(fn)
}
/**
 * Drops a registered teardown callback whose scene was left the ordinary
 * way: kept on, it held that scene's whole state in memory till the next
 * registration. A callback registered since by another scene is left be.
 * @param {Function} fn - The callback that scene registered
 */
export function unregisterNativeTeardown(fn) {
  nativeTeardown === fn && (nativeTeardown = null)
}
//
// Stops native-scene loop audio when leaving the native-resolution engine.
//
function runNativeTeardown() {
  nativeTeardown?.()
  nativeTeardown = null
}

/**
 * Which resolution mode a given scene name needs to run in.
 * @param {string} sceneName
 * @returns {string} One of RESOLUTION_MODE
 */
export function resolutionModeForScene(sceneName) {
  if (typeof sceneName !== 'string') return RESOLUTION_MODE.FIXED
  return NATIVE_RESOLUTION_SCENE_PREFIXES.some(prefix => sceneName.startsWith(prefix))
    ? RESOLUTION_MODE.NATIVE
    : RESOLUTION_MODE.FIXED
}

/**
 * Makes sure the live engine matches the resolution mode the target scene
 * needs, swapping it if not: tears down the current engine, boots a fresh
 * one (reloading every core asset from scratch — a DOM loader is shown for
 * the duration) and registers it as active. A no-op when already in the
 * right mode.
 * @param {string} sceneName - Scene about to be entered
 * @param {Object} [opts]
 * @param {boolean} [opts.loaderDuringBoot] - Keep the DOM loader up for the full swap + boot
 * @returns {Promise<{ k: Object, switched: boolean }>}
 */
export async function ensureEngineForScene(sceneName, opts = {}) {
  BootLoader.setLoaderScene(sceneName)
  const neededMode = resolutionModeForScene(sceneName)
  if (isEngineFor(sceneName)) return { k: activeEngine, switched: false }
  const loaderDuringBoot = opts.loaderDuringBoot === true
  //
  // Any resolution swap (into native, out of native, or full reboot) covers
  // the canvas with our DOM loader so Kaplay's default bar never flashes.
  //
  const leavingNative = activeResolutionMode === RESOLUTION_MODE.NATIVE &&
    neededMode !== RESOLUTION_MODE.NATIVE
  const staleEngine = activeEngine
  let loaderShown = false
  let loaderTimer = null
  if (loaderDuringBoot || leavingNative || neededMode === RESOLUTION_MODE.NATIVE) {
    BootLoader.showLoader()
    BootLoader.setLoaderBarPct(0)
    loaderShown = true
  } else {
    loaderTimer = setTimeout(() => {
      BootLoader.showLoader()
      BootLoader.setLoaderBarPct(0)
      loaderShown = true
    }, ENGINE_SWAP_LOADER_DELAY_MS)
  }
  runEngineTeardown()
  activeResolutionMode === RESOLUTION_MODE.NATIVE && runNativeTeardown()
  staleEngine && teardownEngine(staleEngine)
  const zoom = worldZoomForScene(sceneName)
  const freshEngine = await bootEngine(neededMode, zoom)
  if (!loaderDuringBoot) {
    loaderTimer && clearTimeout(loaderTimer)
    loaderShown && BootLoader.hideLoader()
  }
  setActiveEngine(freshEngine, neededMode, zoom)
  return { k: freshEngine, switched: true }
}

/**
 * Tears down the live engine and boots a fresh one in the mode the scene
 * needs — even when the mode is unchanged. Used on browser resize so native
 * canvases (and letterboxed ones) match a page reload at the new size.
 * Caller owns the DOM loader.
 * @param {string} sceneName
 * @returns {Promise<Object>} Fresh Kaplay instance
 */
export async function rebootEngineForScene(sceneName) {
  const neededMode = resolutionModeForScene(sceneName)
  runEngineTeardown()
  activeResolutionMode === RESOLUTION_MODE.NATIVE && runNativeTeardown()
  const staleEngine = activeEngine
  staleEngine && teardownEngine(staleEngine)
  activeEngine = null
  activeResolutionMode = null
  const zoom = worldZoomForScene(sceneName)
  const freshEngine = await bootEngine(neededMode, zoom)
  BootLoader.setLoaderBarPct(100)
  setActiveEngine(freshEngine, neededMode, zoom)
  return freshEngine
}
