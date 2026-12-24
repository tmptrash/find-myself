import { CFG } from '../../../cfg.js'
import { set } from '../../../utils/progress.js'
import { createLevelTransition } from '../../../utils/transition.js'
import * as Locale from '../../../utils/locale.js'
import * as TextLine from '../../../utils/text-line.js'
import { FOREST_PAL, forestRgb } from '../utils/forest-palette.js'
//
// Completion marker — shown briefly before returning to menu.
// Sets section as completed and routes back to the menu.
//
const FOREST_COMPLETE_DELAY = 2.5
const TEXT_SIZE = 36
const TEXT_SHADOW = 2
const TEXT_Z = 11
const VOID_RGB = forestRgb('void')

/**
 * Registers the forest section completion scene.
 * @param {Object} k - Kaplay instance
 */
export function sceneForestComplete(k) {
  k.scene('forest-complete', () => {
    set('forest.completed', true)
    set('lastLesson', 'forest-complete')
    const cx = CFG.visual.screen.width / 2
    const cy = CFG.visual.screen.height / 2
    k.add([
      k.rect(CFG.visual.screen.width, CFG.visual.screen.height),
      k.pos(0, 0),
      k.color(VOID_RGB.r, VOID_RGB.g, VOID_RGB.b),
      k.z(0)
    ])
    TextLine.create({ k, text: Locale.text('forestComplete'), x: cx, y: cy, size: TEXT_SIZE, font: CFG.visual.fonts.regularFull, color: FOREST_PAL.gold, shadowColor: FOREST_PAL.void, shadow: TEXT_SHADOW, z: TEXT_Z, most: CFG.visual.screen.width })
    k.wait(FOREST_COMPLETE_DELAY, () => {
      createLevelTransition(k, 'menu')
    })
  })
}
