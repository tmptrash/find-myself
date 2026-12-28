import { CAVE_CFG } from '../cfg.js'
import { parseHex } from '../../../utils/helper.js'
//
// The underground colours of the cave's decorative plants — and of
// the painted burrows — (cfg.js: plantTones): their sheets are painted a forest's green, so each piece is
// repainted in a tone — the tone's hue and saturation over the piece's own
// light and shade (the 'color' blend; a little of its own paint left, so a
// flower or a berry still tells apart), then pulled down by the tone's
// `dim` so no pale leaf shines out of the dark.
//
const TONES = CAVE_CFG.plantTones
const NAMES = Object.keys(TONES)
//
// How far a piece's own colour gives way to its tone's (a tone may have a
// `strength` of its own).
//
const TONE_STRENGTH = 0.88
const LUM = [0.3, 0.59, 0.11]
const BYTE_MAX = 255
const RGBA = 4
const ALPHA_AT = 3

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
 * Draws a piece repainted in a tone onto a blank canvas of its size: the
 * tone's hue and saturation at the piece's own lightness, `strength` of it,
 * then darkened by the tone's `dim` — worked out on the pixels (the
 * canvas's own blending of a whole piece took several times as long).
 * @param {CanvasRenderingContext2D} ctx - The blank canvas's context
 * @param {HTMLCanvasElement} src - The piece
 * @param {string} tone - Tone name
 */
export function paint(ctx, src, tone) {
  const { color, dim, strength = TONE_STRENGTH } = TONES[tone]
  const image = src.getContext('2d').getImageData(0, 0, src.width, src.height)
  const { data } = image
  const own = parseHex(color)
  const dark = parseHex(dim).map(v => v / BYTE_MAX)
  const lit = litTones(own)
  for (let i = 0; i < data.length; i += RGBA) {
    if (data[i + ALPHA_AT] === 0) continue
    const a = data[i + ALPHA_AT] / BYTE_MAX
    const at = Math.round(LUM[0] * data[i] + LUM[1] * data[i + 1] + LUM[2] * data[i + 2]) * RGBA
    //
    // A soft edge takes the tone as it is for as much of it as is clear.
    //
    const clear = (1 - strength) * (1 - a) * BYTE_MAX
    for (let c = 0; c < dark.length; c++) {
      data[i + c] = dark[c] * (clear + strength * (1 - a) * own[c] + a * ((1 - strength) * data[i + c] + strength * lit[at + c]))
    }
  }
  ctx.putImageData(image, 0, 0)
}
//
// A colour at every lightness 0 … 255 (its own hue, its saturation as far as
// the lightness lets it): four numbers each, the last unused.
//
function litTones(color) {
  const out = new Float32Array((BYTE_MAX + 1) * RGBA)
  const own = lumOf(color)
  for (let l = 0; l <= BYTE_MAX; l++) {
    const moved = color.map(v => v + l - own)
    const least = Math.min(...moved)
    const most = Math.max(...moved)
    moved.forEach((v, c) => {
      let kept = least < 0 ? l + (v - l) * l / (l - least) : v
      most > BYTE_MAX && (kept = l + (kept - l) * (BYTE_MAX - l) / (most - l))
      out[l * RGBA + c] = kept
    })
  }
  return out
}
function lumOf(color) {
  return LUM.reduce((sum, share, c) => sum + share * color[c], 0)
}
