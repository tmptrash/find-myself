import * as LoadProgress from './load-progress.js'
import { sleep } from './page-yield.js'
//
// The code of the menu and the levels (scenes/play.js) — two thirds of the
// game's — is no part of what the first screen waits for: it comes in while
// that screen shows, or under the loader when a level is asked for at once.
// A download that failed is tried again TRIES times in all, RETRY_MS apart.
//
const TRIES = 4
const RETRY_MS = 1500
const registered = new WeakSet()
let code = null
let loading = null

/**
 * Brings the menu's and the levels' code in (once: asked again, the same).
 * @returns {Promise<Object>} scenes/play.js
 */
export function loadPlayCode() {
  loading ??= LoadProgress.track(download())
  return loading
}

/**
 * The menu's and the levels' code if it is in already.
 * @returns {Object|null} scenes/play.js
 */
export function playCode() {
  return code
}

/**
 * Makes sure an engine knows the menu's and the levels' scenes, their code
 * brought in first if it is not.
 * @param {Object} k - Kaplay instance
 * @returns {Promise<Object>} scenes/play.js
 */
export async function ensurePlayScenes(k) {
  const play = await loadPlayCode()
  if (registered.has(k)) return play
  registered.add(k)
  play.registerPlayScenes(k)
  return play
}
async function download() {
  for (let tries = 1; ; tries++) {
    try {
      code = await import('../scenes/play.js')
      return code
    } catch (error) {
      if (tries < TRIES) {
        await sleep(RETRY_MS)
        continue
      }
      loading = null
      throw error
    }
  }
}
