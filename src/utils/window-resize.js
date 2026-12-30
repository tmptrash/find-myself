import * as BootLoader from './boot-loader.js'
import { getActiveSceneName, isCanvasResized } from './engine-switch.js'
import { rebootIntoActiveScene } from './scene-reboot.js'
import { fitPageSize } from './page-size.js'
import { areRebootsHeld } from './reboot-hold.js'
import { isTouchDevice } from './touch-input.js'

//
// Debounce so dragging a window edge does not reboot on every pixel.
//
const RESIZE_DEBOUNCE_MS = 280
//
// After a fullscreen change, and when the page comes back into view (an
// iPhone home-screen app brought back from the background), the page is
// sized again and the window's size looked at at once and SETTLE_MS later:
// some phones tell the new size late or never by a resize, and the game
// stayed laid out for the old one.
//
const SETTLE_MS = 700
const VISIBLE = 'visible'
//
// A level loading holds reboots off (reboot-hold.js): a resize meanwhile is
// looked at again every HELD_RETRY_MS, under the cover, till it is through.
//
const HELD_RETRY_MS = 250
const MIN_SIZE_DELTA = 4
//
// A window that keeps changing size (some phone web-app modes do) must not
// reboot the engine over and over: on a touch device, after RESIZE_LOOP_MAX
// reboots within RESIZE_LOOP_WINDOW_MS a further resize waits (`stale`: the
// engine stays as it is, laid out for the size before) till the oldest of
// those reboots is that long past, and is looked at again then — never
// dropped: left for good, the scene stood in the corner of a canvas of the
// new size (the menu and its backdrop laid out for the smaller window) —
// but never a turn of the phone (the window's long side swapped): the
// player turns it, it is no loop, and the scene must be laid out anew
// however often it comes. A desktop window is rebooted for every size it
// comes to rest at: dragged out step by step, its last size was the one
// dropped. A turn also starts the count over: the sizes a phone goes through
// right after it (its bars coming back) are laid out for at once too.
//
const RESIZE_LOOP_MAX = 3
const RESIZE_LOOP_WINDOW_MS = 20000
//
// A phone's keyboard, up while a number is typed (the layers panel), leaves
// the window lower but just as wide: that is no new size to lay the game out
// for. Such a resize is passed over while the field is being typed in and
// KEYBOARD_GONE_MS after it is left (the keyboard slides away), and the size
// is looked at then.
//
const KEYBOARD_FIELD = 'input[type="number"]'
const KEYBOARD_GONE_MS = 800
const rebootTimes = []

let lastW = 0
let lastH = 0
let resizeTimer = null
let resizeBusy = false
let stale = false
let installed = false
let rebootCount = 0
//
// While a resize is pending the loader covers the canvas: a phone's rotation
// passes through in-between sizes (and WebKit can fail a frame there), so the
// old engine is never seen stretched or on Kaplay's error screen before the
// reboot. A size that changes again while rebooting is caught right after.
//
let coverShown = false
let keyboardLeaving = false
let keyboardTimer = null

/**
 * @returns {number} Engine reboots caused by window resizes in this page's life
 */
export function getResizeRebootCount() {
  return rebootCount
}

/**
 * Notes the window's size as the one the game is laid out for (call right
 * before the first engine boots: its canvas is made for that size).
 */
export function noteLaidOutSize() {
  lastW = window.innerWidth
  lastH = window.innerHeight
}

/**
 * Reboots the live engine on window resize so native-resolution scenes
 * (and letterboxed ones) match a fresh page load at the new size.
 */
export function installWindowResizeReboot() {
  if (installed) return
  installed = true
  window.addEventListener('resize', onWindowResize)
  window.addEventListener('orientationchange', onWindowResize)
  document.addEventListener('fullscreenchange', onLayoutChange)
  document.addEventListener('webkitfullscreenchange', onLayoutChange)
  document.addEventListener('visibilitychange', onVisibilityChange)
  document.addEventListener('focusout', onFieldLeft)
  //
  // A window that grows back from the background without a 'resize' (an
  // Android tablet's home-screen app) still grows the visual viewport and
  // the page's root: either is looked at as a resize. So is the page's body, which
  // holds the canvas.
  //
  window.visualViewport?.addEventListener('resize', onWindowResize)
  const observer = new ResizeObserver(onWindowResize)
  observer.observe(document.documentElement)
  observer.observe(document.body)
  onWindowResize()
}
function onVisibilityChange() {
  document.visibilityState === VISIBLE && onLayoutChange()
}
function onLayoutChange() {
  settleLayout()
  setTimeout(settleLayout, SETTLE_MS)
}
function settleLayout() {
  fitPageSize()
  onWindowResize()
}

function onFieldLeft(event) {
  if (!event.target.matches?.(KEYBOARD_FIELD)) return
  keyboardLeaving = true
  clearTimeout(keyboardTimer)
  keyboardTimer = setTimeout(onKeyboardGone, KEYBOARD_GONE_MS)
}
function onKeyboardGone() {
  keyboardLeaving = false
  onWindowResize()
}
//
// Whether the window is only made lower by a phone's keyboard (turned
// meanwhile, it is another width).
//
function isKeyboardOver() {
  if (!isTouchDevice() || Math.abs(window.innerWidth - lastW) >= MIN_SIZE_DELTA) return false
  return keyboardLeaving || Boolean(document.activeElement?.matches(KEYBOARD_FIELD))
}

function onWindowResize() {
  if (isKeyboardOver()) return
  if (isLaidOut()) return
  coverCanvas()
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => applyWindowResize(), RESIZE_DEBOUNCE_MS)
}
//
// Whether the game is laid out for the size it has: the window's as noted, the canvas's as its engine took over.
//
function isLaidOut() {
  return Math.abs(window.innerWidth - lastW) < MIN_SIZE_DELTA && Math.abs(window.innerHeight - lastH) < MIN_SIZE_DELTA && !isCanvasResized(MIN_SIZE_DELTA)
}
//
// A loader already up (a level loading, a scene change) is not this one's
// to take: it covers the canvas anyway, and a resize that comes to nothing
// must not hide it (uncoverCanvas).
//
function coverCanvas() {
  if (coverShown || resizeBusy || BootLoader.isLoaderVisible()) return
  coverShown = true
  BootLoader.setLoaderScene(getActiveSceneName())
  BootLoader.showLoader()
  BootLoader.setLoaderBarPct(0)
}
function uncoverCanvas() {
  coverShown && BootLoader.hideLoader()
  coverShown = false
}

async function applyWindowResize() {
  if (resizeBusy) return
  if (areRebootsHeld()) {
    resizeTimer = setTimeout(applyWindowResize, HELD_RETRY_MS)
    return
  }
  if (!stale && isLaidOut()) {
    uncoverCanvas()
    return
  }
  const w = window.innerWidth
  const h = window.innerHeight
  const turned = w > h !== lastW > lastH
  turned && (rebootTimes.length = 0)
  lastW = w
  lastH = h
  fitPageSize()
  const now = performance.now()
  while (rebootTimes.length && now - rebootTimes[0] > RESIZE_LOOP_WINDOW_MS) rebootTimes.shift()
  if (isTouchDevice() && !turned && rebootTimes.length >= RESIZE_LOOP_MAX) {
    stale = true
    uncoverCanvas()
    resizeTimer = setTimeout(applyWindowResize, RESIZE_LOOP_WINDOW_MS - (now - rebootTimes[0]))
    return
  }
  stale = false
  coverShown = false
  rebootTimes.push(now)
  rebootCount++
  resizeBusy = true
  try {
    await rebootIntoActiveScene()
  } finally {
    resizeBusy = false
  }
  onWindowResize()
}
