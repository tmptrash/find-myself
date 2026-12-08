//
// A wait that never holds the game up for good: a load settled within a
// given time at the latest, else gone on without — a font, a sound or a
// picture whose request stalls on a slow line (a phone on Wi-Fi) must not
// leave the loader up forever. FONT_WAIT_MS: how long a scene waits for
// its fonts.
//
export const FONT_WAIT_MS = 4000

/**
 * A load's promise, settled within `ms` at the latest (else let go of).
 * @param {*} load - A promise (or a plain value)
 * @param {number} ms - The longest to wait (ms)
 * @returns {Promise<*>} The load's value; undefined when let go of
 */
export function settledWithin(load, ms) {
  return Promise.race([Promise.resolve(load), new Promise(resolve => setTimeout(resolve, ms))])
}
