import { isTouchDevice } from './touch-input.js'
//
// On a phone or a tablet a level's camera shows more of what lies over the
// hero: it stands DEVICE_RAISE of the view's height higher than on a
// desktop (he is that much lower on the screen, under its middle) — on a
// short screen the levels' upper parts (the cave's ledges and ceiling, the
// forest's branches) were cut off over his head. Read once per camera
// (engine boot), never per frame.
//
const DEVICE_RAISE = 0.2

/**
 * How much higher (world px) a level's camera stands on this device.
 * @param {number} viewH - The view's height (world px)
 * @returns {number}
 */
export function raiseOf(viewH) {
  return isTouchDevice() ? viewH * DEVICE_RAISE : 0
}
