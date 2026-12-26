import { drawFiltered } from './canvas-filter.js'
//
// What makes a limb of several painted pieces look like one: each piece is painted with an outline or
// a darker rim round all of it, its ends too, and at a joint that end shows as a line across the limb.
// So a limb is drawn twice: all of its pieces whole, then over them the insides of all of them (insideOf), with
// no rim, thinning out softly to the edge: at a joint each inside covers the other's end and melts into it,
// and the limb keeps one outline round it all.
//
const WAYS = 16
const HALF = 0.5
const BLURS = 3

/**
 * A piece's picture without its rim, its edge soft (at bake time only).
 * @param {HTMLCanvasElement} cut - The piece's picture (left as it is)
 * @param {Object} rim - What goes, px of the picture
 * @param {number} rim.by - How wide the rim is: nothing is left of it
 * @param {number} rim.soft - Over how many px on from it the inside comes in
 * @returns {HTMLCanvasElement} A canvas of the same size
 */
export function insideOf(cut, { by, soft }) {
  const core = shrunk(cut, by + soft * HALF)
  const out = newCanvas(cut)
  const ctx = out.getContext('2d')
  drawFiltered(ctx, { blur: soft * HALF / BLURS * 2 }, core, 0, 0)
  ctx.globalCompositeOperation = 'source-in'
  ctx.drawImage(cut, 0, 0)
  core.width = 0
  return out
}
//
// Only what of it stays inside it however it is shifted by so many px.
//
function shrunk(cut, by) {
  const canvas = newCanvas(cut)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(cut, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  for (let i = 0; i < WAYS; i++) {
    const a = i / WAYS * Math.PI * 2
    ctx.drawImage(cut, Math.cos(a) * by, Math.sin(a) * by)
  }
  return canvas
}
function newCanvas({ width, height }) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}
