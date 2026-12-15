//
// Page size that really covers the screen. An iPhone home-screen app
// (standalone, black-translucent status bar, viewport-fit=cover) lays the
// page out from the screen's very edge, under the status bar (or beside
// the notch), yet its 100% / innerHeight / innerWidth may leave those
// insets out — so a canvas sized from <body> stops short and a strip of
// page colour shows past it. There the page is stretched to the screen's
// full size in its current orientation. In an iPhone's or iPad's browser
// the page runs on down under the browser's own bar at the bottom (its
// height the large viewport's, LARGE_PROBE: what the bar does not cover
// is innerHeight) — no strip of the bar's tint under the game; what must
// be reached by touch keeps above the bar (hiddenBottom). Everywhere else
// the page is the window. Either way <html> and <body> are at least that
// size in px (their min-height / min-width) and follow the window past it
// (100%): an iPhone home-screen app brought back from the background
// (iOS 26) has a shorter 100% than before, the canvas's lower part was cut
// off by <body> and the page's colour showed in its place, over the touch
// buttons; held at a fixed size, an Android tablet's page grown back from
// the background (no resize told yet) showed that colour under the canvas
// instead. A home-screen app is told by
// navigator.standalone or, opened from its manifest, by its display mode
// (STANDALONE).
//
const STANDALONE = '(display-mode: standalone)'
//
// The screen's top inset (the status bar, the notch) read off a probe's
// padding: env(safe-area-inset-top).
//
const TOP_INSET_PROBE = 'position:fixed;top:0;left:0;width:0;height:0;padding-top:env(safe-area-inset-top);visibility:hidden;pointer-events:none'
const LARGE_PROBE = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'
const IOS_AGENT = /iPhone|iPad|iPod/
const DESKTOP_IOS = 'MacIntel'
const TOUCH_POINTS = 1

/**
 * Keeps <html> and <body> at least the page's size in px — the full screen
 * where the browser reports it short — and growing with the window past it
 * (call before an engine boots, on every resize and when the page comes
 * back into view).
 */
export function fitPageSize() {
  const height = `${pageHeight()}px`
  const width = `${pageWidth()}px`
  document.documentElement.style.minHeight = height
  document.body.style.minHeight = height
  document.documentElement.style.minWidth = width
  document.body.style.minWidth = width
}

/**
 * How much of the page's top the screen's status bar or notch covers
 * (CSS px; 0 where none does). Read it at a scene's layout, not per frame.
 * @returns {number}
 */
export function topInset() {
  const probe = document.createElement('div')
  probe.style.cssText = TOP_INSET_PROBE
  document.documentElement.appendChild(probe)
  const inset = parseFloat(getComputedStyle(probe).paddingTop) || 0
  probe.remove()
  return inset
}

/**
 * Height the page (and the canvas in it) covers, in CSS px.
 * @returns {number}
 */
export function pageHeight() {
  if (!isHomeScreenApp()) return isIos() ? Math.max(window.innerHeight, largeViewportHeight()) : window.innerHeight
  const upright = window.innerHeight > window.innerWidth
  const full = upright ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)
  return Math.max(window.innerHeight, full)
}

/**
 * How much of the page lies under the bottom of what is seen (CSS px): the
 * browser's own bar or the screen's lower inset — 0 where the page is the
 * window.
 * @returns {number}
 */
export function hiddenBottom() {
  return Math.max(0, pageHeight() - window.innerHeight)
}

/**
 * Width the page (and the canvas in it) covers, in CSS px.
 * @returns {number}
 */
export function pageWidth() {
  if (!isHomeScreenApp()) return window.innerWidth
  const upright = window.innerHeight > window.innerWidth
  const full = upright ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height)
  return Math.max(window.innerWidth, full)
}
//
// An iPhone's or an iPad's home-screen app (see STANDALONE).
//
function isHomeScreenApp() {
  return Boolean(navigator.standalone) || (isIos() && window.matchMedia(STANDALONE).matches)
}
//
// An iPhone, an iPod or an iPad (one that says it is a Mac, but takes
// touches).
//
function isIos() {
  return IOS_AGENT.test(navigator.userAgent) || (navigator.platform === DESKTOP_IOS && navigator.maxTouchPoints > TOUCH_POINTS)
}
//
// The large viewport's height (the page's with the browser's bars all
// tucked away), measured on a probe; 0 where the browser has none.
//
function largeViewportHeight() {
  const probe = document.createElement('div')
  probe.style.cssText = LARGE_PROBE
  document.documentElement.appendChild(probe)
  const h = probe.getBoundingClientRect().height
  probe.remove()
  return h
}
