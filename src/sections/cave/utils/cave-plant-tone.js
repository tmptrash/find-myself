import { CAVE_CFG } from '../cfg.js'
//
// The underground colours of the cave's decorative plants — and of
// the painted burrows — (cfg.js: plantTones): their sheets are painted a forest's green, so each piece is
// repainted in a tone — the tone's hue and saturation over the piece's own
// light and shade (the 'color' blend; a little of its own paint left, so a
// flower or a berry still tells apart), then pulled down by the tone's
// `dim` so no pale leaf shines out of the dark. Blends of the canvas, no
// pixel read back: hundreds of pieces are repainted in a bake.
//
const TONES = CAVE_CFG.plantTones
const NAMES = Object.keys(TONES)
//
// How far a piece's own colour gives way to its tone's (a tone may have a
// `strength` of its own).
//
const TONE_STRENGTH = 0.88

/**
 * A tone picked at random, each as often as its weight says.
 * @param {function(): number} rng - Random source
 * @returns {string} Tone name (a key of cfg plantTones)
 */
export function pick(rng) {
  let roll = rng() * NAMES.reduce((sum, name) => sum + TONES[name].weight, 0)
  return NAMES.find(name => (roll -= TONES[name].weight) < 0) ?? NAMES[0]
}

/**
 * Draws a piece repainted in a tone onto a blank canvas of its size.
 * @param {CanvasRenderingContext2D} ctx - The blank canvas's context
 * @param {HTMLCanvasElement} src - The piece
 * @param {string} tone - Tone name
 */
export function paint(ctx, src, tone) {
  const { width, height } = ctx.canvas
  const { color, dim, strength = TONE_STRENGTH } = TONES[tone]
  ctx.drawImage(src, 0, 0)
  ctx.globalCompositeOperation = 'color'
  ctx.globalAlpha = strength
  ctx.fillStyle = color
  ctx.fillRect(0, 0, width, height)
  ctx.globalCompositeOperation = 'multiply'
  ctx.globalAlpha = 1
  ctx.fillStyle = dim
  ctx.fillRect(0, 0, width, height)
  //
  // The blends filled the clear pixels too: the piece's own alpha back.
  //
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(src, 0, 0)
  ctx.globalCompositeOperation = 'source-over'
}
