//
// A level being loaded and entered (the menu's way into a level: its
// pack, its engine, its heavy bakes) must not have its engine torn down
// under it by a reboot for a new window size — a phone turned meanwhile:
// the load would wait for frames of an engine that is gone, the loader
// stuck for good. The load holds reboots off till it is through; a reboot
// asked for meanwhile waits for it (window-resize.js). A hold kept longer
// than HOLD_MOST_MS is let go all the same (a load that never ends must
// not keep the game at the wrong size for ever).
//
const HOLD_MOST_MS = 30000
let heldAt = -Infinity

/**
 * Holds engine reboots off while a level loads, or lets them go again.
 * @param {boolean} on - Holding
 */
export function holdReboots(on) {
  heldAt = on ? performance.now() : -Infinity
}

/**
 * Whether engine reboots are held off right now.
 * @returns {boolean}
 */
export function areRebootsHeld() {
  return performance.now() - heldAt < HOLD_MOST_MS
}
