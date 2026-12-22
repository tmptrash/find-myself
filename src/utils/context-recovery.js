import { reloadForLostContext, reloadIntoScene, setContextLossHandler } from './game-engine.js'
import { rebootIntoActiveScene } from './scene-reboot.js'
import { getActiveSceneName } from './engine-switch.js'
import * as BootLoader from './boot-loader.js'
//
// A phone drops the game's WebGL context now and then on its own: the app
// went to the background (a screenshot, another app, the screen locked) and
// the system took the GPU memory back, or the GPU process restarted. The
// page itself is fine, so instead of reloading it with an error message the
// engine is rebooted into the scene that was running, under the usual loader
// — and only once the page shows again (a hidden page cannot get a new
// context). RECOVER_DELAY_MS lets the GPU settle first.
//
// The fresh engine can lose its context too while it is still booting (the
// GPU has not settled): that loss is remembered and, once the reboot is
// through, recovered from in turn — it used to be swallowed, leaving a dead
// canvas under the loader.
//
// From the loss on, the loader covers the canvas: the dead engine goes on
// running with no context for RECOVER_DELAY_MS (and, if the page was hidden,
// till it is shown again), and a lost-or-restored context draws nothing it
// had — the hero and the backdrop were gone and the frame was a bare
// fill until the reboot's own loader came up.
//
// More than RECOVER_MAX losses within RECOVER_WINDOW_MS mean something keeps
// killing the context: the engine's own capped reload (game-engine.js
// reloadForLostContext) takes over then — as it does when a reboot fails.
// Nothing here reloads the page past that cap: a reload loop gets the site's
// WebGL blocked by the browser.
//
// When it is the GPU process that went (a phone takes it back from a game
// in the background), every 2D canvas of the page is emptied with it — the
// cut pictures the modules keep for the next engine too: a reboot baked the
// menu and the forest out of blank sheets, with no trees and no ground.
// WITNESS_SIZE px of paint kept on a canvas of its own (WITNESS_INK) tell:
// gone with the rest, the page is loaded anew into the same scene
// (reloadIntoScene), as nothing else brings those pictures back.
//
const RECOVER_DELAY_MS = 600
const RECOVER_MAX = 3
const RECOVER_WINDOW_MS = 60000
const WITNESS_SIZE = 256
const WITNESS_INK = '#ffffff'
const VISIBILITY_EVENT = 'visibilitychange'
const recoverTimes = []

/**
 * Installs the in-place recovery from a lost WebGL context (call once at boot).
 * @returns {Object} Recovery inst
 */
export function create() {
  const inst = { pending: false, lostAgain: false, onVisible: null, witness: createWitness() }
  inst.onVisible = () => onPageVisible(inst)
  setContextLossHandler(() => onContextLost(inst))
  return inst
}

//
// The live engine lost its context; true when the recovery takes it over
// (a loss during a recovery is taken over too: see lostAgain).
//
function onContextLost(inst) {
  if (inst.pending) {
    inst.lostAgain = true
    return true
  }
  const now = performance.now()
  while (recoverTimes.length && now - recoverTimes[0] > RECOVER_WINDOW_MS) recoverTimes.shift()
  if (recoverTimes.length >= RECOVER_MAX) return false
  recoverTimes.push(now)
  inst.pending = true
  coverCanvas()
  document.hidden ? document.addEventListener(VISIBILITY_EVENT, inst.onVisible) : scheduleRecover(inst)
  return true
}
//
// The loader over the dead canvas (the reboot's own showLoader goes on with
// the same session).
//
function coverCanvas() {
  BootLoader.setLoaderScene(getActiveSceneName())
  BootLoader.showLoader()
  BootLoader.setLoaderBarPct(0)
}
function onPageVisible(inst) {
  if (document.hidden) return
  document.removeEventListener(VISIBILITY_EVENT, inst.onVisible)
  scheduleRecover(inst)
}
function scheduleRecover(inst) {
  setTimeout(() => recover(inst), RECOVER_DELAY_MS)
}
//
// Reboots into the running scene. A reboot that fails (no context to be
// had), or a context lost again too often, goes to the capped reload; a
// context lost again while rebooting is recovered from once more.
//
async function recover(inst) {
  inst.lostAgain = false
  if (arePicturesLost(inst)) return reloadIntoScene(getActiveSceneName())
  let failed = false
  try {
    await rebootIntoActiveScene()
  } catch (_) {
    failed = true
  }
  inst.pending = false
  if (failed) return reloadForLostContext()
  inst.lostAgain && !onContextLost(inst) && reloadForLostContext()
}
//
// The canvas that tells whether the page's 2D canvases outlived a loss (see
// WITNESS_SIZE): painted once, read back only after one.
//
function createWitness() {
  const canvas = document.createElement('canvas')
  canvas.width = WITNESS_SIZE
  canvas.height = WITNESS_SIZE
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = WITNESS_INK
  ctx.fillRect(0, 0, WITNESS_SIZE, WITNESS_SIZE)
  return ctx
}
function arePicturesLost(inst) {
  const [red] = inst.witness.getImageData(0, 0, 1, 1).data
  return red === 0
}
