import * as Burrow from './cave-burrow.js'
import * as Ground from './cave-ground.js'
import * as HaggyNav from './cave-haggy-nav.js'
import * as HaggySolid from './cave-haggy-solid.js'
import * as Platform from './cave-platform.js'
import * as Plants from './cave-plants.js'
import * as Surface from './cave-surface.js'

/**
 * Keeps what of the cave's world was worked out anew for the next visit
 * (bake-cache.js) — the platforms' data, the soil's mask, the walking
 * lines and the lake's water, the plants, the climber's mask and ways,
 * the painted burrows' outlines —,
 * whoever worked it out: the level, or the menu's picture of it. Call it
 * while the soil's layers are still in memory: lines not scanned yet are
 * scanned then.
 * @param {string} scope - The bake store's folder (Layout.BAKE_SCOPE)
 */
export function keepWorld(scope) {
  Platform.keepBakes(scope)
  Surface.keepBakes(scope)
  Ground.keepBakes(scope)
  Plants.keepBakes(scope)
  HaggySolid.keepBakes(scope)
  HaggyNav.keepBakes(scope)
  Burrow.keepBakes(scope)
}
