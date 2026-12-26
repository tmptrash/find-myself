import { CFG } from '../cfg.js'
import { isLoaderVisible } from './boot-loader.js'
import { getActiveSceneName } from './engine-switch.js'
//
// The frames a second over a level's top left corner (`FPS:60`, as the
// levels showed them before): the frames the browser drew in the last
// second, written once a second. A DOM element over the canvas — no bake,
// no draw call, nothing of the GPU's — shown only with the cave's layers
// panel open (LEFT_PANEL: a debug readout, as the panel is), while a level
// runs (LEVEL_PREFIX: the active scene's name) and no loader covers it;
// over the panel, at its left edge, PANEL_GAP CSS px over its top (the
// panel leaves that row free: layers-panel.js PANEL_TOP).
//
const LEVEL_PREFIX = 'lesson-'
const PANEL_GAP = 2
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
  const inst = { el, frames: 0, since: 0, shown: false, left: -1, top: -1 }
  lookIn(inst)
  return inst
}
//
// With no panel open no frame is counted: only looked in on once a second.
//
function lookIn(inst) {
  if (!document.querySelector(LEFT_PANEL)) {
    window.setTimeout(lookIn, SECOND_MS, inst)
    return
  }
  inst.frames = 0
  inst.since = 0
  window.requestAnimationFrame(t => onFrame(inst, t))
}
//
// One frame counted; once a second the count written (or the readout
// hidden off a level, under a loader) and its place set.
//
function onFrame(inst, t) {
  inst.frames++
  inst.since || (inst.since = t)
  const isSecond = t - inst.since >= SECOND_MS
  if (isSecond && !show(inst, t)) return lookIn(inst)
  window.requestAnimationFrame(next => onFrame(inst, next))
}
//
// Whether the panel is open still.
//
function show(inst, t) {
  const fps = Math.round(inst.frames * SECOND_MS / (t - inst.since))
  inst.frames = 0
  inst.since = t
  const panel = document.querySelector(LEFT_PANEL)
  const on = Boolean(panel) && Boolean(getActiveSceneName()?.startsWith(LEVEL_PREFIX)) && !isLoaderVisible()
  on !== inst.shown && (inst.el.style.display = on ? '' : 'none')
  inst.shown = on
  if (!on) return Boolean(panel)
  inst.el.textContent = `${LABEL}${fps}`
  place(inst, panel)
  return true
}
//
// Its place: over the layers panel, at its left edge (PANEL_GAP over its
// top, never off the screen's top).
//
function place(inst, panel) {
  const box = panel.getBoundingClientRect()
  const left = box.left
  const top = Math.max(0, box.top - PANEL_GAP - inst.el.offsetHeight)
  if (left === inst.left && top === inst.top) return
  inst.left = left
  inst.top = top
  inst.el.style.left = `${left}px`
  inst.el.style.top = `${top}px`
}
