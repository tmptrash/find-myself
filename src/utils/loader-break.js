import * as Ink from './loader-ink.js'
//
// The torn end the loader's stalk begins with (loader-branch.js): it was broken off, not
// cut. Its pale wood sticks out of the bark in splinters, each as long as it tore, and the bark
// ends in a ragged edge short of them. Nothing of the page is used: it is drawn off its
// thread too (loader-worker.js).
//
// A plan's `broken`, in px of its sheet from where the stalk begins (x along it: under 0 is
// out of it; y across it), each from the stalk's outer side to its inner one:
//   wood: the outline of the torn wood; its splinters' tips are what sticks out farther than its neighbours
//   bark: the edge the bark is torn by
//
const RIM = 1
const EDGE = 1.3
//
// The wood darkens toward the bark, which casts a shadow CAST px wide on it.
//
const LIT = 0.35
const CAST = 9
//
// A splinter's grain: a lit line FIBRE px wide from its tip in, and a dark one GRAIN_OFF px under it.
//
const FIBRE = 1.3
const GRAIN_OFF = 3.4
const GRAIN_IN = 0.7

/**
 * How far into the stalk its torn end goes.
 * @param {Object} broken - The plan's torn end
 * @returns {number} Px of the sheet
 */
export function depthOf({ wood }) {
  return wood[0][0]
}

/**
 * Draws the torn wood, under the bark.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the stalk's beginning
 * @param {Object} broken - The plan's torn end
 * @param {{contour: string, wood: string, woodLight: string, woodShade: string}} ink - The level's colours
 */
export function drawWood(ctx, { wood, bark }, ink) {
  const tips = wood.filter(([x], i) => i > 0 && i < wood.length - 1 && x < wood[i - 1][0] && x < wood[i + 1][0])
  const far = Math.min(...tips.map(([x]) => x))
  const shade = ctx.createLinearGradient(far, 0, wood[0][0], 0)
  shade.addColorStop(LIT, ink.wood)
  shade.addColorStop(1, ink.woodShade)
  trace(ctx, wood)
  Ink.stroke(ctx, ink.contour, RIM * 2)
  ctx.fillStyle = shade
  ctx.fill()
  ctx.save()
  ctx.clip()
  tips.forEach(tip => drawGrain(ctx, tip, wood[0][0], ink))
  trace(ctx, bark)
  Ink.stroke(ctx, ink.woodShade, CAST)
  ctx.restore()
}

/**
 * Keeps what is drawn from now on to the bark's side of its torn edge.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the stalk's beginning
 * @param {Object} broken - The plan's torn end
 * @param {number} tall - How high the strip of bark is
 */
export function clipBark(ctx, { bark, wood }, tall) {
  const past = wood[0][0] + tall
  trace(ctx, [[past, -tall], [bark[0][0], -tall], ...bark, [bark.at(-1)[0], tall], [past, tall]])
  ctx.clip()
}

/**
 * Draws the bark's torn edge over it.
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, set to the stalk's beginning, kept to the bark
 * @param {Object} broken - The plan's torn end
 * @param {Object} ink - The level's colours
 */
export function drawEdge(ctx, { bark }, ink) {
  trace(ctx, bark.slice(1, -1))
  Ink.stroke(ctx, ink.contour, EDGE)
}
function trace(ctx, points) {
  ctx.beginPath()
  points.forEach(([x, y]) => ctx.lineTo(x, y))
}
function drawGrain(ctx, [x, y], deep, ink) {
  Ink.line(ctx, x, y, deep, y * GRAIN_IN, ink.woodLight, FIBRE)
  Ink.line(ctx, x, y + GRAIN_OFF, deep, y * GRAIN_IN + GRAIN_OFF, ink.woodShade, FIBRE)
}
