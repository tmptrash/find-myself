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
// the page is left alone.
//
const LARGE_PROBE = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none'
const IOS_AGENT = /iPhone|iPad|iPod/
const DESKTOP_IOS = 'MacIntel'
const TOUCH_POINTS = 1

/**
 * Stretches <html> and <body> to the full screen size where the browser
 * reports it short (call before an engine boots, and on every resize).
 */
export function fitPageSize() {
  const h = pageHeight()
  const w = pageWidth()
  const height = h > window.innerHeight ? `${h}px` : ''
  const width = w > window.innerWidth ? `${w}px` : ''
  document.documentElement.style.height = height
  document.body.style.height = height
  document.documentElement.style.width = width
  document.body.style.width = width
}

/**
 * Height the page (and the canvas in it) covers, in CSS px.
 * @returns {number}
 */
export function pageHeight() {
  if (!navigator.standalone) return isIos() ? Math.max(window.innerHeight, largeViewportHeight()) : window.innerHeight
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
  if (!navigator.standalone) return window.innerWidth
  const upright = window.innerHeight > window.innerWidth
  const full = upright ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height)
  return Math.max(window.innerWidth, full)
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
