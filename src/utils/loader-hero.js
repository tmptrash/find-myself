import { bakePupil, IDLE_EYES, paintEye, PUPIL_SIDE } from './hero-eye.js'
//
// The hero in the middle of a level's loader: his whole figure as it is
// painted on his sheet (hero.png's last idle one, its own legs under it; a
// small picture of its own, compact/loader_hero.webp), facing the player. His
// eyes follow the stalk-eye going round him (loader-ring.js) and blink now
// and then. Nothing of the page is used: he is drawn off its thread too
// (loader-worker.js).
//
// The figure on the sheet (px): its middle across, its top and its feet. It
// is drawn HEIGHT units of the loader's picture tall, clear of the stalk-eye's
// head all the way round.
//
const FIGURE = { x: 2031.5, top: 476, bottom: 631 }
const HEIGHT = 100
const SCALE = HEIGHT / (FIGURE.bottom - FIGURE.top)
const MIDDLE_Y = (FIGURE.top + FIGURE.bottom) / 2
//
// His eyes come round to where the stalk-eye is at EYE_RATE a second. A blink
// is BLINK_SEC long, the next one BLINK_GAP (one of the times between its two
// ends) after it.
//
const EYE_RATE = 9
const BLINK_SEC = 0.26
const BLINK_GAP = [1.8, 4.2]
const PUPIL_DENSITY = 4
const SMOOTHING = 'high'

/**
 * Creates the loader's hero: his eyes open, his first blink a while off.
 * @returns {Object} Loader hero instance
 */
export function create() {
  return { look: null, lid: 0, blinkIn: blinkGap() }
}

/**
 * His picture made ready to be drawn, with a pupil for his eyes.
 * @param {CanvasImageSource} img - His figure's picture
 * @param {{x: number, y: number}} crop - Where it was cropped from his sheet (px)
 * @param {(width: number, height: number) => HTMLCanvasElement|OffscreenCanvas} newCanvas - Makes a canvas
 * @returns {{img: CanvasImageSource, x: number, y: number, pupil: CanvasImageSource}}
 */
export function figureOf(img, { x, y }, newCanvas) {
  const side = PUPIL_SIDE * PUPIL_DENSITY
  const pupil = newCanvas(side, side)
  //
  // Held in plain memory: a phone that takes the GPU's back while the game is in
  // the background empties every other canvas.
  //
  bakePupil(pupil.getContext('2d', { willReadFrequently: true }), PUPIL_DENSITY)
  return { img, x, y, pupil }
}

/**
 * Moves his eyes and his blink on.
 * @param {Object} inst - Loader hero instance
 * @param {number} dt - Seconds since the last frame
 * @param {number} dx - What he watches: how far right of him (units)
 * @param {number} dy - How far under him
 */
export function onUpdate(inst, dt, dx, dy) {
  const eyesDy = dy - (IDLE_EYES[0].y - MIDDLE_Y) * SCALE
  const far = Math.max(1, Math.hypot(dx, eyesDy))
  const share = inst.look ? 1 - Math.exp(-EYE_RATE * dt) : 1
  inst.look ??= { x: 0, y: 0 }
  inst.look.x += (dx / far - inst.look.x) * share
  inst.look.y += (eyesDy / far - inst.look.y) * share
  inst.blinkIn -= dt
  inst.lid = inst.blinkIn < 0 ? Math.sin(Math.PI * Math.min(1, -inst.blinkIn / BLINK_SEC)) : 0
  inst.blinkIn <= -BLINK_SEC && (inst.blinkIn = blinkGap())
}

/**
 * Draws him, his figure's middle at (x, y).
 * @param {Object} inst - Loader hero instance
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the loader picture's units
 * @param {Object} figure - His picture (figureOf)
 * @param {number} x - X of his middle
 * @param {number} y - Y of it
 */
export function onDraw(inst, ctx, figure, x, y) {
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = SMOOTHING
  ctx.translate(x, y)
  ctx.scale(SCALE, SCALE)
  ctx.translate(-FIGURE.x, -MIDDLE_Y)
  ctx.drawImage(figure.img, figure.x, figure.y)
  IDLE_EYES.forEach(eye => paintEye(ctx, figure.pupil, eye.x, eye.y, inst.look, inst.lid))
  ctx.restore()
}
function blinkGap() {
  return BLINK_GAP[0] + Math.random() * (BLINK_GAP[1] - BLINK_GAP[0])
}
