import { CFG } from '../cfg.js'
import { isLoaderVisible } from './boot-loader.js'
import { getActiveSceneName } from './engine-switch.js'
//
// The frames a second in a level's top left corner (`FPS:60`): the frames
// the browser drew in the last second, written once a second. A DOM element
// over the canvas — no bake, no draw call, nothing of the GPU's — shown while
// a level runs (LEVEL_PREFIX: the active scene's name) and no loader covers
// it. In play it is seen through (GHOST_ALPHA); with the layers panel open
// (LEFT_PANEL) it is solid, over the panel, at its left edge, PANEL_GAP CSS px
// over its top (the panel leaves that row free: layers-panel.js PANEL_TOP).
// With the frame readout of `?perf=1` alone (PERF_READOUT), which tells the
// same and more, it is not shown.
//
const LEVEL_PREFIX = 'lesson-'
const PANEL_GAP = 2
const EDGE_GAP = 4
const LEFT_PANEL = '[data-left-panel]'
const PERF_READOUT = '[data-perf-readout]'
const SECOND_MS = 1000
const LABEL = 'FPS:'
const FONT_PX = 20
const SHADOW_PX = 1
const GHOST_ALPHA = 0.45
const C = CFG.visual.colors.fps
const STYLE = `position:fixed;z-index:99997;pointer-events:none;user-select:none;font:${FONT_PX}px ${CFG.visual.fonts.regularFull}, monospace;color:${C.text};text-shadow:${SHADOW_PX}px ${SHADOW_PX}px 0 ${C.shadow};display:none`
const CORNER_LEFT = `calc(${EDGE_GAP}px + env(safe-area-inset-left, 0px))`
const CORNER_TOP = `calc(${EDGE_GAP}px + env(safe-area-inset-top, 0px))`

/**
 * Creates the readout (once a page) and starts counting frames.
 * @returns {Object} FPS readout inst
 */
export function create() {
  const el = document.createElement('div')
  el.style.cssText = STYLE
  document.body.appendChild(el)
  const inst = { el, frames: 0, since: 0, left: '', top: '' }
  lookIn(inst)
  return inst
}
//
// While it is not wanted no frame is counted: only looked in on once a second.
//
function lookIn(inst) {
  if (!isWanted()) {
    window.setTimeout(lookIn, SECOND_MS, inst)
    return
  }
  inst.frames = 0
  inst.since = 0
  window.requestAnimationFrame(t => onFrame(inst, t))
}
function isWanted() {
  if (!getActiveSceneName()?.startsWith(LEVEL_PREFIX) || isLoaderVisible()) return false
  return Boolean(document.querySelector(LEFT_PANEL)) || !document.querySelector(PERF_READOUT)
}
//
// One frame counted; once a second the count written, or the readout
// hidden if it is wanted no more.
//
function onFrame(inst, t) {
  inst.frames++
  inst.since || (inst.since = t)
  if (t - inst.since >= SECOND_MS) {
    if (!isWanted()) {
      inst.el.style.display = 'none'
      return lookIn(inst)
    }
    show(inst, t)
  }
  window.requestAnimationFrame(next => onFrame(inst, next))
}
function show(inst, t) {
  inst.el.textContent = `${LABEL}${Math.round(inst.frames * SECOND_MS / (t - inst.since))}`
  inst.frames = 0
  inst.since = t
  inst.el.style.display = ''
  const panel = document.querySelector(LEFT_PANEL)
  inst.el.style.opacity = panel ? 1 : GHOST_ALPHA
  panel ? placeOver(inst, panel) : place(inst, CORNER_LEFT, CORNER_TOP)
}
//
// Its place: over the layers panel, at its left edge (PANEL_GAP over its
// top, never off the screen's top).
//
function placeOver(inst, panel) {
  const box = panel.getBoundingClientRect()
  place(inst, `${box.left}px`, `${Math.max(0, box.top - PANEL_GAP - inst.el.offsetHeight)}px`)
}
function place(inst, left, top) {
  if (left === inst.left && top === inst.top) return
  inst.left = left
  inst.top = top
  inst.el.style.left = left
  inst.el.style.top = top
}
