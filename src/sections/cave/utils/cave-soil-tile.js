import { createSeededRandom } from '../../../utils/seeded-random.js'
import { CAVE_CFG } from '../cfg.js'
import * as GroundDarkening from '../../../utils/ground-darkening.js'
//
// The cave's soil as one seamless tile: an even, fine, warm earth. Only the
// fine texture of the painted block (ground_block.png) is used: what is
// broad in it — its light top, its dark bottom, its pale smears — read as
// dirty patches all over the ground, so it is measured on a copy LOW px
// across and taken out. What is left is laid on the soil's own colour
// (cfg earth.soil: `color` as it is to look once the ground's light is
// taken off, `texture` the texture's spread, `grain` a fine grain's, both
// as shares of the colour), its spread the same whatever the picture's.
// Seamless: within BLEND of an edge the texture goes over to itself moved
// half a tile on, which runs on across that edge.
//
const SOIL = CAVE_CFG.earth.soil
const LOW = 52
const BLEND = 0.2
const SPREAD_MOST = 3
const GRAIN_SEED = 5120
const RGBA = 4
const LUM = [0.3, 0.59, 0.11]

/**
 * Makes the tile.
 * @param {HTMLCanvasElement|HTMLImageElement} block - The painted soil block
 * @param {number} size - The tile's side (px)
 * @returns {HTMLCanvasElement} The tile, seamless across and down
 */
export function create(block, size) {
  const fine = seamless(fineTexture(block, size), size)
  const spread = Math.sqrt(fine.reduce((sum, v) => sum + v * v, 0) / fine.length) || 1
  const color = GroundDarkening.undarkened(SOIL.color)
  const rng = createSeededRandom(GRAIN_SEED)
  const canvas = canvasOf(size, size)
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(size, size)
  for (let i = 0; i < fine.length; i++) {
    const texture = Math.max(-SPREAD_MOST, Math.min(SPREAD_MOST, fine[i] / spread)) * SOIL.texture
    const light = 1 + texture + (rng() + rng() - 1) * SOIL.grain
    color.forEach((v, c) => (image.data[i * RGBA + c] = v * light))
    image.data[i * RGBA + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

//
// The block's lightness over its broad light and shade, a value a pixel.
//
function fineTexture(block, size) {
  const whole = lightnessOf(drawn(block, size, size))
  const small = drawn(block, LOW, LOW)
  const broad = lightnessOf(drawn(small, size, size))
  return whole.map((v, i) => v / Math.max(1, broad[i]) - 1)
}
//
// The texture blended near its edges with itself half a tile on (see BLEND).
//
function seamless(values, size) {
  const across = blended(values, size, (x, y) => [x, y * size + (x + (size >> 1)) % size])
  return blended(across, size, (x, y) => [y, (y + (size >> 1)) % size * size + x])
}
function blended(values, size, placeOf) {
  const out = new Float32Array(values.length)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [along, other] = placeOf(x, y)
      const t = Math.min(1, Math.min(along, size - 1 - along) / (size * BLEND))
      //
      // Square roots: two unlike textures mixed evenly keep their spread.
      //
      out[y * size + x] = values[y * size + x] * Math.sqrt(t) + values[other] * Math.sqrt(1 - t)
    }
  }
  return out
}
function lightnessOf(canvas) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
  return Float32Array.from({ length: data.length / RGBA }, (_, i) => LUM.reduce((sum, share, c) => sum + data[i * RGBA + c] * share, 0))
}
function drawn(src, w, h) {
  const canvas = canvasOf(w, h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, w, h)
  return canvas
}
function canvasOf(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}
