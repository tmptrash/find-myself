import { CFG } from '../cfg.js'
import { isLoaderVisible } from './boot-loader.js'
import { getActiveSceneName } from './engine-switch.js'
import { hudRightCss } from './fullscreen.js'
import { isTouchDevice } from './touch-input.js'
//
// The frames a second over a level's top left corner (`FPS:60`, as the
// levels showed them before): the frames the browser drew in the last
// second, written once a second. A DOM element over the canvas — no bake,
// no draw call, nothing of the GPU's — shown only while a level runs
// (LEVEL_PREFIX: the active scene's name) and no loader covers it. At
// LEFT, TOP CSS px from the corner; on a phone or tablet right of the
// fullscreen and back buttons (TOUCH_GAP past them); while the cave's
// layers panel is open (LEFT_PANEL), right of it (PANEL_GAP).
//
const LEVEL_PREFIX = 'lesson-'
const LEFT = 24
const TOP = 44
const TOUCH_GAP = 8
const PANEL_GAP = 8
const LEFT_PANEL = '[data-left-panel]'
const SECOND_MS = 1000
const LABEL = 'FPS:'
const FONT_PX = 20
const SHADOW_PX = 1
const C = CFG.visual.colors.fps
const STYLE = `position:fixed;z-index:99997;pointer-events:none;user-select:none;font:${FONT_PX}px ${CFG.visual.fonts.regularFull}, monospace;color:${C.text};text-shadow:${SHADOW_PX}px ${SHADOW_PX}px 0 ${C.shadow};display:none`

/**
 * Creates the readout (once a page) and starts counting frames.
 * @returns {Object} FPS readout inst
 */
export function create() {
  const el = document.createElement('div')
  el.style.cssText = STYLE
  document.body.appendChild(el)
  const inst = { el, frames: 0, since: 0, shown: false, left: -1 }
  window.requestAnimationFrame(t => onFrame(inst, t))
  return inst
}
//
// One frame counted; once a second the count written (or the readout
// hidden off a level, under a loader) and its place set.
//
function onFrame(inst, t) {
  inst.frames++
  inst.since || (inst.since = t)
  t - inst.since >= SECOND_MS && show(inst, t)
  window.requestAnimationFrame(next => onFrame(inst, next))
}
function show(inst, t) {
  const fps = Math.round(inst.frames * SECOND_MS / (t - inst.since))
  inst.frames = 0
  inst.since = t
  const on = Boolean(getActiveSceneName()?.startsWith(LEVEL_PREFIX)) && !isLoaderVisible()
  on !== inst.shown && (inst.el.style.display = on ? '' : 'none')
  inst.shown = on
  if (!on) return
  inst.el.textContent = `${LABEL}${fps}`
  place(inst)
}
//
// Its left edge: past the layers panel while it is open, else past the
// touch buttons on a phone or tablet, else LEFT.
//
function place(inst) {
  const panel = document.querySelector(LEFT_PANEL)
  const left = panel ? panel.getBoundingClientRect().right + PANEL_GAP : isTouchDevice() ? hudRightCss() + TOUCH_GAP : LEFT
  if (left === inst.left) return
  inst.left = left
  inst.el.style.left = `${left}px`
  inst.el.style.top = `${TOP}px`
}
