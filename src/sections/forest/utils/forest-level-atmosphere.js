import { CFG } from '../../../cfg.js'
import * as CavePicture from './forest-cave-picture.js'
//
// The band at the forest level's right end that the layout of its decor keeps
// clear of for the open cave (components/forest-cave.js).
//
const CRACK_ZONE_W = 163
const MOUTH_DECOR_PAD = 14
const RIGHT_MARGIN = CFG.visual.forest.sideMargin + CFG.visual.forest.caveRoom

/**
 * Horizontal band of the crack / pit zone (by the point the cave is laid from).
 * @param {number} screenW - Level width
 * @returns {{ x1: number, x2: number, width: number }}
 */
export function getCrackZone(screenW) {
  const x2 = screenW - RIGHT_MARGIN
  return { x1: x2 - CRACK_ZONE_W, x2, width: CRACK_ZONE_W }
}

/**
 * True when decor (mushroom / rock) should stay clear of the cave mouth.
 * @param {number} x - World X
 * @param {number} screenW - Level width
 * @returns {boolean}
 */
export function isCrackDecorExcluded(x, screenW) {
  return x >= screenW - RIGHT_MARGIN + CavePicture.MOUTH.x1 - MOUTH_DECOR_PAD
}
