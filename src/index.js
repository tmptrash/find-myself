import * as BootLoader from "./utils/boot-loader.js"
import { prepareSceneAssetsThenEnterScene } from "./utils/lesson-assets.js"
import { bootEngine, RESOLUTION_MODE } from "./utils/game-engine.js"
import { disposeActiveEngineForHotReload, setActiveEngine } from "./utils/engine-switch.js"
import { installWindowResizeReboot } from "./utils/window-resize.js"
import { prewarmMenuAssets } from "./scenes/menu.js"
import * as NoMouse from "./utils/no-mouse.js"
import * as SoftwareCanvas from "./utils/software-canvas.js"
import * as PerfReadout from "./utils/perf-readout.js"
import * as ContextRecovery from "./utils/context-recovery.js"
import { fitPageSize } from "./utils/page-size.js"
//
// Level scenes' names begin with this.
//
const LEVEL_SCENE_PREFIX = 'lesson-'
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
// Vite HMR re-runs this module but must not reboot into "ready" or replay TV snow.
//
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    BootLoader.setLoaderHideHandler(null)
    BootLoader.hideLoader()
    disposeActiveEngineForHotReload()
  })
}
if (!import.meta.hot?.data.gameBooted) {
  import.meta.hot && (import.meta.hot.data.gameBooted = true)
  boot()
}
/**
 * Top-level boot sequence: boots the native-resolution engine that "ready",
 * "menu", Forest and Cave all share (see game-engine.js and
 * engine-switch.js), bakes the menu's heavy assets under the same first
 * loader (so the first menu visit has no pause), then enters "ready" directly
 * with no engine swap.
 */
async function boot() {
  SoftwareCanvas.create()
  NoMouse.create()
  PerfReadout.create()
  ContextRecovery.create()
  const startScene = new URLSearchParams(location.search).get('scene') || 'ready'
  BootLoader.setLoaderScene(startScene)
  BootLoader.showLoader()
  BootLoader.setLoaderBarPct(0)
  let k
  try {
    k = await bootEngine(RESOLUTION_MODE.NATIVE)
  } catch (err) {
    throw err
  }
  setActiveEngine(k, RESOLUTION_MODE.NATIVE)
  installWindowResizeReboot()
  //
  // Started straight at a level (?scene=lesson-…), the menu is not baked
  // here: its pictures would be freed again as the level starts, after
  // seconds of baking under the loader — the way back to the menu bakes
  // them then (goToMenuAfterAssets).
  //
  startScene.startsWith(LEVEL_SCENE_PREFIX) || await prewarmMenuAssets(k)
  await prepareSceneAssetsThenEnterScene(k, startScene)
}
