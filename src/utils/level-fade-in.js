import { CFG } from '../cfg.js'
import { focusGameCanvas } from './canvas-focus.js'
//
// The short fade every level comes in with. Apart from transition.js: the
// engine installs it at boot, and that one brings the levels' code along.
//
const SCENE_FADE_IN_DURATION = 0.5   // Duration of fade-in overlay when entering new scene
const MS_PER_SEC = 1000

/**
 * Wraps k.go so every level entry (transitions, death reloads, menu picks)
 * starts with a short fade-in. Safe to call once after Kaplay init.
 * @param {Object} k - Kaplay instance
 */
export function installLevelFadeIn(k) {
  if (!k || k._levelFadeInInstalled) return
  k._levelFadeInInstalled = true
  const originalGo = k.go.bind(k)
  k.go = (name, ...args) => {
    originalGo(name, ...args)
    focusGameCanvas()
    isLevelSceneName(name) && createSceneFadeIn(k, name, 0, 0, 0)
  }
}
/**
 * Creates an opaque overlay for the scene being entered that fades out,
 * hiding its first, half-built frames. Kaplay switches scenes only at the
 * frame's end and takes every object of the old scene away then: an
 * overlay added at k.go() itself was gone with the old scene (no fade at
 * all, a black frame of the old scene instead). This one stays into the
 * scene `sceneName` (k.stay), hidden till that scene is entered, and only
 * then fades.
 * @param {Object} k - Kaplay instance
 * @param {string} sceneName - The scene being entered
 * @param {number} [r=0] - Red component of overlay color
 * @param {number} [g=0] - Green component of overlay color
 * @param {number} [b=0] - Blue component of overlay color
 */
function createSceneFadeIn(k, sceneName, r = 0, g = 0, b = 0) {
  const fade = { k, from: 0, entered: false, overlay: null }
  fade.overlay = k.add([
    k.rect(k.width(), k.height()),
    k.pos(0, 0),
    k.color(r, g, b),
    k.opacity(1),
    k.z(CFG.visual.zIndex.ui + 100),
    k.fixed(),
    k.stay([sceneName]),
    {
      update() {
        updateSceneFadeIn(fade)
      }
    }
  ])
  fade.overlay.hidden = true
  fade.overlay.on('sceneEnter', () => onSceneFadeEntered(fade))
}
//
// The scene the fade was made for has been entered: it shows from now on.
//
function onSceneFadeEntered(fade) {
  fade.entered = true
  fade.from = performance.now()
  fade.overlay.hidden = false
}
//
// Fades the overlay out once its scene is entered, then removes it: by the
// clock, not by the game's time — a device that gives a frame a second, its
// time cut to a tenth of that, stood dark for long after the loader had gone.
//
function updateSceneFadeIn(fade) {
  if (!fade.entered) return
  const progress = Math.min((performance.now() - fade.from) / MS_PER_SEC / SCENE_FADE_IN_DURATION, 1)
  fade.overlay.opacity = 1 - progress
  progress >= 1 && fade.overlay.exists() && fade.k.destroy(fade.overlay)
}
//
// True for playable section levels (and section-complete screens).
//
function isLevelSceneName(name) {
  return typeof name === 'string' && (
    name.startsWith('lesson-') ||
    name.startsWith('level-') ||
    name.endsWith('-complete')
  )
}
