import { focusGameCanvas } from './canvas-focus.js'
import * as Cursor from './cursor.js'
//
// The game takes no mouse: every mouse event from the browser is stopped on
// the window, before the canvas (Kaplay listens there) or any page element
// sees it, so moving, clicking and scrolling do nothing and no cursor is
// drawn (cursor.css hides the system one). A click only keeps the keyboard
// focus on the game. Touches still work: they come as touch events, which
// Kaplay turns into its own pointer, and the mouse events a browser fires
// right after a touch (taps on the touch HUD buttons) are let through. A
// scene that wants a plain click (any left press) subscribes with
// onMousePress(); the press is still stopped (the cursor: showCursor).
// A debug panel worked with the mouse is let through (allow()): every
// mouse event in it reaches it as the browser sends it, and the cursor
// shows over it. And for a while the whole page may take the mouse
// (setFree: a dialog hanging open): nothing is stopped then, and the
// game's own drawn cursor (cursor.js) shows — kept on the mouse's point
// all along (every move is seen here, stopped or not), gone while the
// mouse is off the window (a mouseout to nothing). A scene that is
// clicked on may have that cursor shown while it lasts (showCursor).
//
const MOUSE_EVENTS = ['mousedown', 'mouseup', 'mousemove', 'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel', 'mouseover', 'mouseout', 'mouseenter', 'mouseleave']
const POINTER_EVENTS = ['pointerdown', 'pointerup', 'pointermove', 'pointerover', 'pointerout', 'pointerenter', 'pointerleave', 'pointercancel']
const TOUCH_EVENTS = ['touchstart', 'touchend']
const MOUSE_POINTER = 'mouse'
const PRESS_EVENT = 'mousedown'
//
// The press the subscribers hear: pointerdown (it is cancelled here, so the
// browser never follows it with a mousedown).
//
const POINTER_PRESS_EVENT = 'pointerdown'
const LEFT_BUTTON = 0
//
// How long after a touch the browser's emulated mouse events still count
// as that touch (ms).
//
const TOUCH_GRACE_MS = 800
const MOVE_EVENTS = ['mousemove', 'pointermove']
const LEAVE_EVENT = 'mouseout'
const pressListeners = new Set()
const allowed = new Set()
let free = false
let cursor = null
let cursorAsked = null

/**
 * Stops the mouse for the whole page (call once at boot, before the engine).
 * @returns {Object} Guard instance
 */
export function create() {
  const inst = { lastTouchAt: -Infinity }
  cursor = Cursor.create()
  TOUCH_EVENTS.forEach(type => window.addEventListener(type, () => onTouch(inst), { capture: true, passive: true }))
  MOUSE_EVENTS.forEach(type => window.addEventListener(type, e => onMouse(inst, e), { capture: true, passive: false }))
  POINTER_EVENTS.forEach(type => window.addEventListener(type, e => onPointer(inst, e), { capture: true, passive: false }))
  return inst
}
/**
 * Calls fn on every left mouse press (the press itself still goes nowhere
 * else and no cursor shows).
 * @param {function({x: number, y: number}): void} fn - Called with the press point (page CSS px)
 * @returns {Function} Stops the calls
 */
export function onMousePress(fn) {
  pressListeners.add(fn)
  return () => pressListeners.delete(fn)
}
/**
 * Lets the mouse reach an element and everything in it as usual (a debug
 * panel worked with the mouse); the rest of the page still takes none.
 * @param {HTMLElement} el - The element
 * @returns {Function} Stops letting the mouse through to it
 */
export function allow(el) {
  allowed.add(el)
  return () => allowed.delete(el)
}
/**
 * Shows the game's drawn cursor on a scene that is clicked on (the mouse's
 * events are stopped as ever: presses come by onMousePress).
 * @returns {Function} Shows it no more
 */
export function showCursor() {
  const asked = {}
  cursorAsked = asked
  applyCursor()
  return () => {
    if (cursorAsked !== asked) return
    cursorAsked = null
    applyCursor()
  }
}
/**
 * Lets the mouse through to the whole page with the game's drawn cursor
 * shown (a dialog hanging open), or stops it again.
 * @param {boolean} on - Whether the mouse is let through
 */
export function setFree(on) {
  free = on
  applyCursor()
}
function applyCursor() {
  cursor && Cursor.setShown(cursor, free || !!cursorAsked)
}
function onTouch(inst) {
  inst.lastTouchAt = performance.now()
}
function onPointer(inst, e) {
  e.pointerType === MOUSE_POINTER && onMouse(inst, e)
}
//
// Whether an event's target lies in an element the mouse is let through
// to.
//
function isAllowed(target) {
  if (!(target instanceof Node)) return false
  for (const el of allowed) {
    if (el.contains(target)) return true
  }
  return false
}
//
// A real mouse event (not one emulated right after a touch, nor in an
// element it is let through to, nor while the whole page takes it: see
// setFree) goes no further; its default (focus, scroll, context menu) is dropped too, and a
// press puts the keyboard focus back on the game and, if left, reaches the
// onMousePress() subscribers.
//
function onMouse(inst, e) {
  MOVE_EVENTS.includes(e.type) && Cursor.moveTo(cursor, e.clientX, e.clientY)
  e.type === LEAVE_EVENT && !e.relatedTarget && Cursor.setInside(cursor, false)
  if (free || performance.now() - inst.lastTouchAt < TOUCH_GRACE_MS || isAllowed(e.target)) return
  e.stopImmediatePropagation()
  e.cancelable && e.preventDefault()
  if (e.type !== PRESS_EVENT && e.type !== POINTER_PRESS_EVENT) return
  focusGameCanvas()
  e.type === POINTER_PRESS_EVENT && e.button === LEFT_BUTTON && [...pressListeners].forEach(fn => fn({ x: e.clientX, y: e.clientY }))
}
