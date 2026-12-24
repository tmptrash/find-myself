import { isTouchDevice } from './touch-input.js'
//
// The game's own drawn cursor: a chubby white triangle in a thick black
// outline (ARROW_SVG), a DOM overlay over the whole page that follows the
// mouse — the system cursor stays hidden everywhere (cursor.css). It shows
// only while the page takes the mouse (no-mouse.js setFree: a dialog
// hanging open) or a scene is clicked on (showCursor: ready), the mouse is over the window — which is known only once
// it has moved there: until then no cursor is drawn (it would lie in the
// page's corner) —, and the device has one (no cursor on a touch screen).
// Its tip, HOTSPOT px in from the picture's corner, lies on the mouse's
// point.
//
const ARROW_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="36" viewBox="-4 -4 32 36">' +
  '<path d="M 3,2 Q 1,8 1,14 Q 1,20 3,24 Q 7,22 12,19 Q 16,17 20,13 Q 20,11 16,8 Q 12,5 9,4 Q 6,2 3,2 Z" fill="none" stroke="black" stroke-width="8" stroke-linejoin="round"/>' +
  '<path d="M 3,2 Q 1,8 1,14 Q 1,20 3,24 Q 7,22 12,19 Q 16,17 20,13 Q 20,11 16,8 Q 12,5 9,4 Q 6,2 3,2 Z" fill="white"/>' +
  '</svg>'
const HOTSPOT = { x: 7, y: 6 }
const Z_INDEX = '99999'
const HIDDEN = 'none'

/**
 * Creates the cursor's overlay (hidden) on the page.
 * @returns {Object} Cursor inst
 */
export function create() {
  const el = document.createElement('div')
  el.style.position = 'fixed'
  el.style.pointerEvents = HIDDEN
  el.style.zIndex = Z_INDEX
  el.style.left = '0'
  el.style.top = '0'
  el.style.willChange = 'transform'
  el.style.display = HIDDEN
  el.innerHTML = ARROW_SVG
  document.body.appendChild(el)
  return { el, shown: false, inside: false }
}

/**
 * Puts the cursor's tip on a point of the page (the mouse is over the
 * window, then).
 * @param {Object} inst - Cursor inst
 * @param {number} x - Page X (CSS px)
 * @param {number} y - Page Y (CSS px)
 */
export function moveTo(inst, x, y) {
  inst.el.style.transform = `translate(${x - HOTSPOT.x}px, ${y - HOTSPOT.y}px)`
  inst.inside || setInside(inst, true)
}

/**
 * Shows the cursor (while it is wanted: see the header) or hides it.
 * @param {Object} inst - Cursor inst
 * @param {boolean} shown - Whether it is wanted
 */
export function setShown(inst, shown) {
  inst.shown = shown
  apply(inst)
}

/**
 * The mouse has left the window (the cursor goes with it) or come back.
 * @param {Object} inst - Cursor inst
 * @param {boolean} inside - Whether the mouse is over the window
 */
export function setInside(inst, inside) {
  inst.inside = inside
  apply(inst)
}
function apply(inst) {
  inst.el.style.display = inst.shown && inst.inside && !isTouchDevice() ? '' : HIDDEN
}
