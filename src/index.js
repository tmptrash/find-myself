import * as BootLoader from "./utils/boot-loader.js"
import { prepareSceneAssetsThenEnterScene } from "./utils/lesson-assets.js"
import { bootEngine, RESOLUTION_MODE } from "./utils/game-engine.js"
import { disposeActiveEngineForHotReload, setActiveEngine, setActiveSceneName } from "./utils/engine-switch.js"
import { installWindowResizeReboot, noteLaidOutSize } from "./utils/window-resize.js"
import { ensurePlayScenes, loadPlayCode } from "./utils/play-code.js"
import * as NoMouse from "./utils/no-mouse.js"
import * as SoftwareCanvas from "./utils/software-canvas.js"
import * as PerfReadout from "./utils/perf-readout.js"
import * as FpsReadout from "./utils/fps-readout.js"
import * as ContextRecovery from "./utils/context-recovery.js"
import * as FreshBuild from "./utils/fresh-build.js"
import * as LoaderSound from "./utils/loader-sound.js"
import * as Locale from "./utils/locale.js"
import * as LoaderWatchdog from "./utils/loader-watchdog.js"
import { fitPageSize } from "./utils/page-size.js"
import * as ResumeScene from "./utils/resume-scene.js"
//
// Level scenes' names begin with this.
//
const LEVEL_SCENE_PREFIX = 'lesson-'
//
// The first screen. Booting into it, the loader's bar follows the pictures
// coming in (BootLoader.followLoads, from BOOT_BAR_FROM % to BOOT_BAR_TO %)
// and stays up till the screen has been built and drawn (ready.js hides
// it); the menu's and the levels' code and pictures load while it shows.
//
const READY_SCENE = 'ready'
const BOOT_BAR_FROM = BootLoader.ENGINE_BAR_PCT
const BOOT_BAR_TO = 95
//
// Force dark background for all elements
//
document.documentElement.style.backgroundColor = '#000000'
document.body.style.backgroundColor = '#000000'
//
// The canvas takes <body>'s size: on an iPhone home-screen app the page
// must first be stretched over the status bar's share of the screen.
//
fitPageSize()
//
// Vite HMR re-runs this module but must not reboot into "ready".
//
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    BootLoader.hideLoader()
    disposeActiveEngineForHotReload()
  })
}
if (!import.meta.hot?.data.gameBooted) {
  import.meta.hot && (import.meta.hot.data.gameBooted = true)
  boot().catch(BootLoader.showStartupError)
}
/**
 * Top-level boot sequence: boots the native-resolution engine that "ready",
 * "menu", Forest and Cave all share (see game-engine.js and
 * engine-switch.js), then enters the first scene directly with no engine
 * swap: "ready" under the loader, its bar moving as its pictures come in
 * (the menu's load while it shows — on a slow line the first screen came
 * only after minutes of a still bar, all of the menu's pictures loaded
 * first); "menu" with its heavy assets baked first.
 */
async function boot() {
  const words = Locale.create()
  SoftwareCanvas.create()
  NoMouse.create()
  PerfReadout.create()
  FpsReadout.create()
  ContextRecovery.create()
  FreshBuild.create()
  LoaderWatchdog.create()
  const startScene = ResumeScene.take() || new URLSearchParams(location.search).get('scene') || READY_SCENE
  BootLoader.setLoaderScene(startScene)
  BootLoader.showLoader()
  LoaderSound.create()
  BootLoader.setLoaderBarPct(0)
  //
  // The size the canvas is made for is noted before the engine boots: a
  // phone turned while it does (seconds on a slow line) is then seen as
  // turned once the resize watch is on.
  //
  noteLaidOutSize()
  startScene === READY_SCENE || loadPlayCode()
  const [k] = await Promise.all([bootEngine(RESOLUTION_MODE.NATIVE), words])
  setActiveEngine(k, RESOLUTION_MODE.NATIVE)
  setActiveSceneName(startScene)
  installWindowResizeReboot()
  if (startScene === READY_SCENE) {
    // Kaplay just reported 100% for its own assets. Keep the stalk's
    // displayed length, then follow the ready scene's sheets separately.
    BootLoader.setLoaderBarPct(0)
    BootLoader.followLoads(BOOT_BAR_FROM, BOOT_BAR_TO)
    return prepareSceneAssetsThenEnterScene(k, READY_SCENE, undefined, { retainLoader: true })
  }
  //
  // Started straight at a level (?scene=lesson-…), the menu is not baked
  // here: its pictures would be freed again as the level starts, after
  // seconds of baking under the loader — the way back to the menu bakes
  // them then (goToMenuAfterAssets). The loader stays up till the scene is
  // ready to be seen (a level's pictures in and its level built), then
  // goes.
  //
  const play = await ensurePlayScenes(k)
  startScene.startsWith(LEVEL_SCENE_PREFIX) || await play.prewarmMenuAssets(k)
  if (!k.canvas.isConnected) return
  await prepareSceneAssetsThenEnterScene(k, startScene, BootLoader.hideLoader, { retainLoader: true })
}
