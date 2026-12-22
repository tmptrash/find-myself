//
// The scene a page reloaded by the game itself opens again (a lost GPU:
// context-recovery.js), so the player comes back to where he was and not to
// the ready screen. Kept in sessionStorage under KEY: this tab only, and
// taken once — a reload by the player starts as ever.
//
const KEY = 'resumeScene'

/**
 * Keeps the scene to open after the reload about to happen.
 * @param {string|null} sceneName - Scene name (null: nothing is kept)
 */
export function keep(sceneName) {
  try {
    sceneName && sessionStorage.setItem(KEY, sceneName)
  } catch {
    //
    // No sessionStorage (private mode, blocked site data): the reload
    // opens the usual first screen
    //
  }
}

/**
 * Takes the kept scene: it is gone from the store afterwards.
 * @returns {string|null} Scene name, null when none was kept
 */
export function take() {
  try {
    const sceneName = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    return sceneName
  } catch {
    return null
  }
}
