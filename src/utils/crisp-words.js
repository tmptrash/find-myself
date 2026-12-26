//
// Words as sharp as the screen can show them. The game draws in the page's px, and a screen with
// more dots than those stretches its picture: small letters come out blurred. Such words are painted
// on a little canvas of the page's own over the game's, dot for dot, and moved with what they are written on.
//
// FINE: how many times finer than the screen's dots they are painted, for they lean and are scaled as they move; no
// more than MOST dots to a page's px.
//
const FINE = 1.5
const MOST = 5
const STYLE = 'position:fixed;left:0;top:0;transform-origin:0 0;pointer-events:none;will-change:transform;z-index:20;display:none'
const DEG = Math.PI / 180
const live = new Set()

/**
 * Paints words on a sheet of their own, not shown yet.
 * @param {Object} k - Kaplay inst
 * @param {Object} box - The room they take, in the px of what they are written on: { x, y, w, h } from its origin
 * @param {number} scale - Game px per one of those
 * @param {(ctx: CanvasRenderingContext2D) => void} paint - Paints them, in those px from that origin
 * @returns {Object} Sheet inst
 */
export function create(k, box, scale, paint) {
  const rect = k.canvas.getBoundingClientRect()
  const page = rect.width / k.width()
  const wide = box.w * scale * page
  const high = box.h * scale * page
  const dots = Math.min(MOST, Math.max(1, window.devicePixelRatio || 1) * FINE)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(wide * dots)
  canvas.height = Math.ceil(high * dots)
  canvas.style.cssText = STYLE
  canvas.style.width = `${canvas.width / dots}px`
  canvas.style.height = `${canvas.height / dots}px`
  const ctx = canvas.getContext('2d')
  ctx.scale(scale * page * dots, scale * page * dots)
  ctx.translate(-box.x, -box.y)
  paint(ctx)
  document.body.appendChild(canvas)
  const inst = { k, canvas, left: rect.left, top: rect.top, page, x: box.x * scale * page, y: box.y * scale * page, isShown: false, opacity: 1 }
  live.add(inst)
  return inst
}

/**
 * Shows the words where they are now (called as the scene is drawn, so that they go along with the camera's shake).
 * @param {Object} inst - Sheet inst
 * @param {{x: number, y: number}} at - World point of the origin
 * @param {number} angle - How it leans (degrees)
 * @param {number} scale - How much bigger it is than painted
 * @param {number} opacity - How much of it shows
 */
export function show(inst, at, angle, scale, opacity) {
  const { k, canvas, page } = inst
  const point = k.toScreen(k.vec2(at.x, at.y))
  const cos = Math.cos(angle * DEG) * scale
  const sin = Math.sin(angle * DEG) * scale
  const left = inst.left + point.x * page + inst.x * cos - inst.y * sin
  const top = inst.top + point.y * page + inst.x * sin + inst.y * cos
  canvas.style.transform = `matrix(${cos},${sin},${-sin},${cos},${left},${top})`
  if (opacity !== inst.opacity) canvas.style.opacity = opacity
  inst.opacity = opacity
  if (inst.isShown) return
  inst.isShown = true
  canvas.style.display = 'block'
}

/**
 * Hides them.
 * @param {Object} inst - Sheet inst
 */
export function hide(inst) {
  if (!inst.isShown) return
  inst.isShown = false
  inst.canvas.style.display = 'none'
}

/**
 * Takes all such words off the page: the scene they belong to, or its engine, is gone.
 */
export function release() {
  live.forEach(({ canvas }) => {
    canvas.remove()
    canvas.width = 0
  })
  live.clear()
}
