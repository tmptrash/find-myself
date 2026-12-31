import * as BootLoader from './boot-loader.js'
import { normalizeSceneName } from './progress.js'
import { ensureEngineForScene, getActiveResolutionMode, getActiveSceneName, resolutionModeForScene, setActiveSceneName } from './engine-switch.js'
import { RESOLUTION_MODE } from './game-engine.js'
import { ensurePlayScenes, playCode } from './play-code.js'

const READY_SCENE = 'ready'
const MENU_SCENE = 'menu'
const FOREST_LEVEL0_SCENE = 'lesson-forest.0'
const CAVE_LEVEL0_SCENE = 'lesson-cave.0'
const FOREST_SCENE_PREFIX = 'lesson-forest'
const LEVEL_SCENE_PREFIX = 'lesson-'
//
// Asset packs: the forest level bakes its own heavy art; every other scene
// (ready, menu, cave, forest-complete) builds its sprites inside the scene.
//
const PACK = {
  HUB: 'hub',
  FOREST: 'forest'
}
//
// Loader bar share reached once a hub pack is "loaded".
//
const HUB_LOADER_BAR_PCT = 45
const LOADER_START_BAR_PCT = 5
const LOADER_DONE_BAR_PCT = BootLoader.PACKS_DONE_BAR_PCT
//
// On the way to the menu, the bar follows its pictures still coming in
// (BootLoader.followLoads) up to MENU_LOADS_BAR_PCT; its bakes take it on.
//
const MENU_LOADS_BAR_PCT = 90
const LOADER_YIELD_FRAMES = 2
//
// Pack key active when the last prepareSceneAssets completed.
//
let activePackKey = null
//
// When the player aborts a transition (Esc), in-flight prepareSceneAssets must not
// commit activePackKey — bump cancels any snapshot taken at async entry.
//
let prepareCancelNonce = 0
//
// The way back to the menu under way (goToMenuAfterAssets), if any: the
// Back key reaches the game twice (its window listener and Kaplay's own,
// bindBackToMenuKeys), and every call went to the menu once more — the
// menu scene built two or three times over in one frame.
//
let menuTrip = null
//
// After this many ms with no completion, reveal the DOM loader.
// Short hub packs finish well under this threshold.
//
const LOADER_REVEAL_DELAY_MS = 2000

/**
 * Invalidate async asset preparation started for a level transition (e.g. Esc to menu).
 */
export function bumpPrepareCancelNonce() {
  prepareCancelNonce++
}

/**
 * Ensures assets for the target scene are loaded.
 * @param {string} sceneName
 * @param {Object} [opts]
 * @param {boolean} [opts.retainLoader] - Keep the DOM loader visible after prepare (Forest pre-level)
 * @param {boolean} [opts.deferLoaderReveal] - Skip this function's own show/hide/delay logic
 *   entirely because the caller already owns a single loader-reveal timer spanning this
 *   pack-prep step plus additional work of its own (see native-prelevel handling in transition.js)
 */
export async function prepareSceneAssets(sceneName, opts = {}) {
  BootLoader.setLoaderScene(sceneName)
  const retainLoader = opts.retainLoader === true
  const deferLoaderReveal = opts.deferLoaderReveal === true
  const packKey = sceneToPackKey(sceneName)
  //
  // Same pack still active — nothing to load; the existing sprites are valid.
  //
  if (packKey === activePackKey) return
  const nonceAtStart = prepareCancelNonce
  //
  // First hub attach after boot: loader is already visible at 100% from the boot sequence —
  // hide it quickly without a progress flash.
  //
  const quietFirstHub = activePackKey === null && packKey === PACK.HUB
  let loaderShown = false
  let loaderTimer = null
  if (!quietFirstHub && !deferLoaderReveal) {
    BootLoader.setLoaderBarPct(LOADER_START_BAR_PCT)
    if (packKey === PACK.FOREST) {
      BootLoader.showLoader()
      loaderShown = true
      await BootLoader.yieldForGpu(LOADER_YIELD_FRAMES)
      if (nonceAtStart !== prepareCancelNonce) return
    } else {
      loaderTimer = setTimeout(() => {
        if (nonceAtStart !== prepareCancelNonce) return
        BootLoader.showLoader()
        loaderShown = true
      }, LOADER_REVEAL_DELAY_MS)
    }
  }
  try {
    await applyPack(packKey)
    if (nonceAtStart !== prepareCancelNonce) return
    loaderShown && !retainLoader && BootLoader.setLoaderBarPct(LOADER_DONE_BAR_PCT)
    activePackKey = packKey
  } finally {
    loaderTimer && clearTimeout(loaderTimer)
    loaderShown && !retainLoader && BootLoader.hideLoader()
    quietFirstHub && !retainLoader && BootLoader.hideLoader()
  }
}

/**
 * Clears pack bookkeeping after a resolution-mode engine swap.
 */
export function onEngineResolutionSwapped() {
  activePackKey = null
}

/**
 * Enter the scene. A scene on the other resolution mode (forest-complete runs
 * on the fixed engine) needs a differently sized engine than the one passed
 * in — ensureEngineForScene transparently swaps to it first, tearing down and
 * rebooting the whole Kaplay instance when needed (see engine-switch.js).
 * afterGo (where callers drop the loader) runs only once the scene has
 * really started (Kaplay switches at the frame's end), the level is ready
 * to be seen (the forest's init, the cave's pictures loaded and its level
 * built) and its first frames are drawn — never over an empty screen.
 * An engine torn down on the way (a phone turned over while the menu's
 * pictures came in) ends the way when it led to the scene the reboot enters by
 * itself, once the new engine has all it draws.
 * @param {Object} k
 * @param {string} sceneName
 * @param {Function} [afterGo]
 */
export async function enterPreparedScene(k, sceneName, afterGo) {
  if (!k.canvas.isConnected && sceneName === getActiveSceneName()) return
  const nativeTarget = resolutionModeForScene(sceneName) === RESOLUTION_MODE.NATIVE
  const { k: liveK, switched } = await ensureEngineForScene(sceneName, {
    loaderDuringBoot: nativeTarget
  })
  //
  // A swapped-in engine starts with nothing beyond its core boot assets
  // loaded — any pack bookkeeping from the previous engine no longer
  // describes what is actually resident on the GPU.
  //
  switched && onEngineResolutionSwapped()
  switched && await prepareSceneAssets(sceneName, { deferLoaderReveal: true })
  setActiveSceneName(sceneName)
  sceneName === READY_SCENE || await ensurePlayScenes(liveK)
  if (!liveK.canvas.isConnected) return
  sceneName.startsWith(LEVEL_SCENE_PREFIX) && releaseMenuOnLeave(liveK, sceneName.startsWith(FOREST_SCENE_PREFIX))
  //
  // The cave's pictures — seconds of loading, decoding and drawing on a slow
  // tablet — move the bar on from the packs' share to LOADER_DONE_BAR_PCT as
  // they come in; its build then takes it on (cave-level.js BUILD_BAR).
  //
  const followsPictures = sceneName === CAVE_LEVEL0_SCENE
  followsPictures && BootLoader.followLoads(HUB_LOADER_BAR_PCT, LOADER_DONE_BAR_PCT)
  const entered = sceneEntered(liveK)
  liveK.go(sceneName)
  await entered
  await levelReady(sceneName)
  followsPictures && BootLoader.stopFollowingLoads()
  await BootLoader.yieldForGpu(LOADER_YIELD_FRAMES)
  afterGo?.(liveK)
}

/**
 * Runs asset preparation then enters the scene.
 * @param {Object} k
 * @param {string} sceneName
 * @param {Function} [afterGo]
 * @param {Object} [opts] - Forwarded to prepareSceneAssets
 */
export async function prepareSceneAssetsThenEnterScene(k, sceneName, afterGo, opts = {}) {
  await prepareSceneAssets(sceneName, opts)
  await enterPreparedScene(k, sceneName, afterGo)
}

/**
 * Prepare assets and navigate to scene.
 * @param {Object} k
 * @param {string} sceneName
 */
export function goAfterPreparingAssets(k, sceneName) {
  return prepareSceneAssetsThenEnterScene(k, normalizeSceneName(sceneName))
}

/**
 * Navigate to the menu scene, releasing current pack. Asked again while
 * on its way, the same way is given back (see menuTrip).
 * @param {Object} k
 * @returns {Promise<void>} Resolves once the menu is entered (or the way given up)
 */
export function goToMenuAfterAssets(k) {
  menuTrip ??= goToMenu(k).finally(endMenuTrip)
  return menuTrip
}
//
// A level is about to run: the menu's backdrops go off the GPU (they are
// baked again under the loader on the way back to the menu) — at the scene
// change itself (k.go switches at the frame's end), once the scene that may
// still draw them is gone, and only that once (the forest's pictures too
// when the level is not the forest: releaseMenuAssets).
//
function releaseMenuOnLeave(k, forestRuns) {
  const ev = k.onSceneLeave(() => {
    ev.cancel()
    playCode().releaseMenuAssets(k, forestRuns)
  })
}
//
// Resolves once the scene change asked for next has run: Kaplay leaves the
// old scene and calls the new one's callback in the same step at the
// frame's end, so by the time this resumes the new scene is set up.
//
function sceneEntered(k) {
  return new Promise(resolve => {
    const ev = k.onSceneLeave(() => {
      ev.cancel()
      resolve()
    })
  })
}
//
// Resolves once a just-entered level can be seen: the forest's scene init
// through, the cave's pictures in and its level built — or the engine's
// error screen up, if that failed (other scenes are set up in their
// callback).
//
function levelReady(sceneName) {
  if (sceneName === FOREST_LEVEL0_SCENE) return playCode().waitForForestLevel0Bootstrap()
  if (sceneName === CAVE_LEVEL0_SCENE) return playCode().waitForCaveLevel0()
  return Promise.resolve()
}
//
// Lets the loader paint, then bakes the menu for the current size — the
// bar following its code and pictures as they come in (the ready screen
// began loading them: on a slow line some may still be on their way).
//
async function rebakeMenu(k) {
  BootLoader.followLoads(LOADER_START_BAR_PCT, MENU_LOADS_BAR_PCT)
  try {
    await BootLoader.yieldForGpu(LOADER_YIELD_FRAMES)
    const play = await ensurePlayScenes(k)
    if (k.canvas.isConnected) await play.prewarmMenuAssets(k)
  } finally {
    BootLoader.stopFollowingLoads()
  }
}
//
// Hides the loader once the entered scene has drawn its first frames.
//
async function hideLoaderOnceShown(k) {
  await BootLoader.yieldForGpu(LOADER_YIELD_FRAMES)
  if (k.canvas.isConnected) BootLoader.hideLoader()
}
//
// The way back to the menu (see goToMenuAfterAssets).
//
async function goToMenu(k) {
  //
  // Only pre-show the loader when an actual engine swap is coming — menu
  // shares the native engine with Forest and Cave, so leaving one of those
  // straight into menu needs no swap at all. Checking the CURRENT mode alone
  // (rather than whether it differs from menu's target mode) used to retain
  // a loader that ensureEngineForScene's same-mode early return would then
  // never hide, freezing the screen.
  //
  const modeChanging = resolutionModeForScene(MENU_SCENE) !== getActiveResolutionMode()
  //
  // On the same engine, a menu not baked for the current screen size (the
  // window changed since boot) is baked again under the loader first — else
  // its bakes run inside the scene change and the screen freezes for seconds.
  //
  const rebake = !modeChanging && !playCode()?.isMenuPrewarmed(k)
  if (modeChanging || rebake) {
    BootLoader.setLoaderScene(MENU_SCENE)
    BootLoader.showLoader()
    BootLoader.setLoaderBarPct(0)
  }
  //
  // The first tap on ready also requests fullscreen. If the viewport
  // changes during the bake, the resize must start in menu. The old
  // canvas is then gone and only the reboot may enter the scene.
  //
  if (rebake) {
    setActiveSceneName(MENU_SCENE)
    await rebakeMenu(k)
    if (!k.canvas.isConnected) return
    BootLoader.setLoaderBarPct(LOADER_DONE_BAR_PCT)
  }
  return prepareSceneAssetsThenEnterScene(k, MENU_SCENE, rebake ? hideLoaderOnceShown : undefined, {
    retainLoader: modeChanging
  })
}
function endMenuTrip() {
  menuTrip = null
}
//
// Scene name → asset pack id.
//
function sceneToPackKey(sceneName) {
  return sceneName?.startsWith(FOREST_SCENE_PREFIX) ? PACK.FOREST : PACK.HUB
}
//
// Loads the GPU-heavy assets of a pack. Forest GPU work runs in
// prewarmForestLevel0HeavyAssets, so only the hub moves the loader bar.
//
async function applyPack(packKey) {
  if (packKey === PACK.FOREST) return
  BootLoader.setLoaderBarPct(HUB_LOADER_BAR_PCT)
  await BootLoader.yieldForGpu(LOADER_YIELD_FRAMES)
}
