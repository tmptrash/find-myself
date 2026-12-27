import { noise1 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Channels from './cave-channels.js'
import * as Surface from './cave-surface.js'
//
// How a channel of water in the soil looks (cave-channels.js lays them: the
// upper lake's, the seeps'): a groove washed into the soil, lit from the
// upper left as the rest is. Painted in COATS, one over another, each a part
// of the channel's width (`share`, `grow` px a side over it), laid off its
// middle (dx, dy): the soil round it soaked dark, softer outwards; the lip
// that catches the light; the hollow, its left wall in shade; its right wall
// lit; the water at the bottom, dark along the wall that shades it, then in
// the lake's own colour (CAVE_CFG.water.channel); and the light on the water,
// a thread broken where GLINT_LIT of a noise (GLINT_LEN px a wave) leaves it.
// Another water's own colours (paint `inks`) take the place of these.
//
const INKS = { ...CAVE_CFG.water.groove, water: CAVE_CFG.water.channel }
const COATS = [
  { ink: 'wet', alpha: 0.08, share: 1, grow: 7, dx: 0, dy: 0.6 },
  { ink: 'wet', alpha: 0.1, share: 1, grow: 4.5, dx: 0, dy: 0.6 },
  { ink: 'wet', alpha: 0.14, share: 1, grow: 2.4, dx: 0, dy: 0.3 },
  { ink: 'lip', alpha: 0.35, share: 1, grow: 0.7, dx: 0.3, dy: 0.3 },
  { ink: 'shade', alpha: 0.9, share: 1, grow: 0.2, dx: 0, dy: 0 },
  { ink: 'wall', alpha: 1, share: 0.76, grow: 0, dx: 0.7, dy: 0.3 },
  { ink: 'waterShade', alpha: 1, share: 0.68, grow: 0, dx: 0.2, dy: 0 },
  { ink: 'water', alpha: 1, share: 0.5, grow: 0, dx: 0.45, dy: 0.2 }
]
const GLINT = { share: 0.12, grow: 0, dx: 0.1, dy: 0 }
const GLINT_ALPHA = 0.22
const GLINT_LEN = 11
const GLINT_LIT = 0.62
const GLINT_SEED = 7731
const RGBA = 4
const ALPHA = 3

/**
 * Paints channels as grooves in the soil, the light on their water over them.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {{pieces: Array, joints: Array}} laid - Channels (cave-channels.js)
 * @param {{wet: string, lip: string, shade: string, wall: string, waterShade: string, water: string, glint: string}} [inks] - The colours of their soil and water (the lake's by default)
 */
export function paint(ctx, laid, inks = INKS) {
  COATS.forEach(coat => fillCoat(ctx, laid, coat, inks))
  paintGlints(ctx, laid, inks)
}

/**
 * Clears a picture wherever it lies outside the soil.
 * @param {CanvasRenderingContext2D} ctx - Its context
 * @param {{x1: number, y1: number, x2: number, y2: number}} box - World rect it covers
 * @param {number} bake - Its px a world px
 * @param {number} from - World Y the clearing starts at (all over it is soil)
 * @param {(x: number, y: number) => boolean} [isKept] - What more has to hold for a point to be kept
 */
export function keepInSoil(ctx, box, bake, from, isKept = null) {
  const { width, height } = ctx.canvas
  const row = Math.max(0, Math.floor((from - box.y1) * bake))
  const image = ctx.getImageData(0, row, width, height - row)
  for (let y = 0; y < image.height; y++) {
    const worldY = box.y1 + (y + row) / bake
    for (let x = 0; x < width; x++) {
      const worldX = box.x1 + x / bake
      Surface.isSoil(worldX, worldY) && (!isKept || isKept(worldX, worldY)) || (image.data[(y * width + x) * RGBA + ALPHA] = 0)
    }
  }
  ctx.putImageData(image, 0, row)
}
//
// One coat of every channel (see COATS): one shape, so nothing shows where
// its pieces lie over each other.
//
function fillCoat(ctx, { pieces, joints }, coat, inks) {
  ctx.fillStyle = inks[coat.ink]
  ctx.globalAlpha = coat.alpha
  ctx.beginPath()
  pieces.forEach(piece => addPoly(ctx, Channels.outlineOf(piece, coat)))
  joints.forEach(joint => addPoly(ctx, Channels.roundOf(joint, coat)))
  ctx.fill()
  ctx.globalAlpha = 1
}
//
// The light on the water in them (see GLINT_LIT): the stretches of each
// piece's middle line it lies on.
//
function paintGlints(ctx, { pieces }, inks) {
  ctx.fillStyle = inks.glint
  ctx.globalAlpha = GLINT_ALPHA
  ctx.beginPath()
  pieces.forEach(piece => {
    let run = []
    piece.forEach((pt, i) => {
      const isLit = noise1((pt.x + pt.y) / GLINT_LEN, GLINT_SEED) > GLINT_LIT
      isLit && run.push(pt)
      if (isLit && i < piece.length - 1) return
      run.length > 1 && addPoly(ctx, Channels.outlineOf(run, GLINT))
      run = []
    })
  })
  ctx.fill()
  ctx.globalAlpha = 1
}
function addPoly(ctx, pts) {
  pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)))
  ctx.closePath()
}
