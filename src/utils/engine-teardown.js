//
// Cleanup owned by the currently active scene before a direct engine swap.
//
let engineTeardown = null

/**
 * Registers cleanup for resources that survive ordinary scene destruction.
 * @param {Function|null} fn
 */
export function registerEngineTeardown(fn) {
  engineTeardown = fn
}

/**
 * Drops a registered cleanup whose scene was left the ordinary way (its
 * own scene-leave cleanup has run): kept on, it held that scene's whole
 * state in memory till the next registration. A cleanup registered since
 * by another scene is left be.
 * @param {Function} fn - The cleanup that scene registered
 */
export function unregisterEngineTeardown(fn) {
  engineTeardown === fn && (engineTeardown = null)
}

/**
 * Runs and clears the current engine-swap cleanup callback.
 */
export function runEngineTeardown() {
  engineTeardown?.()
  engineTeardown = null
}
