import { sceneMenu } from './menu.js'
import { sceneForestLevel0 } from '../sections/forest/scenes/level0.js'
import { sceneForestComplete } from '../sections/forest/scenes/forest-complete.js'
import { sceneCaveLevel0 } from '../sections/cave/scenes/level0.js'
//
// Everything after the ready screen — the menu and the levels — as one part
// of the game's code, brought in apart from the first screen's
// (utils/play-code.js). Nothing the first screen needs may import this
// file, or any scene in it, other than through play-code.js: the whole of
// it would go into the code the first screen waits for.
//
export { prewarmMenuAssets, loadMenuArt, isMenuPrewarmed, releaseMenuAssets } from './menu.js'
export { waitForForestLevel0Bootstrap } from '../sections/forest/scenes/level0.js'
export { whenBuilt as waitForCaveLevel0 } from '../sections/cave/utils/cave-level.js'

/**
 * Registers the menu's and the levels' scenes on an engine.
 * @param {Object} k - Kaplay instance
 */
export function registerPlayScenes(k) {
  sceneMenu(k)
  sceneForestLevel0(k)
  sceneForestComplete(k)
  sceneCaveLevel0(k)
}
