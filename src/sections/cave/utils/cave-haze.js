import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { fbm2 } from '../../../utils/gradient-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Cover from './cave-cover.js'
//
// The haze drifting between the layers behind the cave (cfg `rocks.haze`):
// one small picture of soft clouds, loaded once per live k and stretched over
// the window and SPARE of it more a side, each cloud its own part of it. A
// cloud sways by two slow waves that never fall in step (WAVES) and thickens
// and thins by a third (BREATH): its drift is hardly seen, and never comes
// round to where it began. A cloud is drawn only where its layer
// shows (cave-cover.js), nothing allocated.
//
const NAME = 'cave0-haze'
const PICTURE = { w: 256, h: 144 }
const NOISE = { x: 74, y: 40, octaves: 3, seed: 733, gain: 1.7, from: 0.42 }
const GRAIN_SEED = 9450
const GRAIN = 0.3
const SPARE = 0.12
const WAVES = [1, 0.618]
const BREATH = { every: 0.73, share: 0.3 }
const PHASE = 2.4
const RGBA = 4
const BYTE_MAX = 255
const HALF = 0.5
const TAU = Math.PI * 2
const loadedFor = new WeakSet()

/**
 * The haze on this k (its picture loaded once per live k).
 * @param {Object} k - Kaplay instance
 * @returns {Object} Haze inst
 */
export function create(k) {
  loadedFor.has(k) || k.loadSprite(NAME, paint(), { singular: true, filter: 'linear' })
  loadedFor.add(k)
  const pos = k.vec2(0, 0)
  return { k, pos, draw: { sprite: NAME, pos, width: 0, height: 0, opacity: 0, flipX: false, color: k.Color.fromHex(CAVE_CFG.rocks.haze.color) } }
}

/**
 * Draws the clouds that lie over a layer.
 * @param {Object} inst - Haze inst
 * @param {{left: number, top: number, right: number, bottom: number}} view - Visible world rect
 * @param {number} after - The layer (its index)
 * @param {{amount: number, moving: number}} haze - How thick it is and how fast it goes (1: as designed)
 * @param {Object} cover - Cover inst: where the layer shows
 */
export function onDraw(inst, view, after, haze, cover) {
  const { clouds } = CAVE_CFG.rocks.haze
  for (let n = 0; n < clouds.length; n++) clouds[n].after === after && haze.amount > 0 && drawCloud(inst, view, clouds[n], n, haze, cover)
}

function drawCloud({ k, pos, draw }, view, cloud, n, haze, cover) {
  const w = view.right - view.left
  const h = view.bottom - view.top
  const t = k.time() * haze.moving / cloud.period * TAU + n * PHASE
  const far = cloud.speed * cloud.period / TAU
  pos.x = view.left - w * SPARE + (Math.sin(t) + Math.sin(t * WAVES[1] + PHASE)) * far * HALF
  pos.y = view.top - h * SPARE + Math.sin(t * WAVES[1]) * far * HALF
  draw.width = w * (1 + SPARE * 2)
  draw.height = h * (1 + SPARE * 2)
  draw.flipX = n % 2 === 1
  draw.opacity = Math.min(1, cloud.alpha * haze.amount * (1 + Math.sin(t * BREATH.every) * BREATH.share))
  Cover.onDraw(cover, cloud.after, draw)
}
//
// White clouds, their thickness in the alpha: the draw's colour tints them.
//
function paint() {
  const canvas = document.createElement('canvas')
  canvas.width = PICTURE.w
  canvas.height = PICTURE.h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const image = ctx.createImageData(PICTURE.w, PICTURE.h)
  image.data.fill(BYTE_MAX)
  for (let y = 0; y < PICTURE.h; y++) {
    for (let x = 0; x < PICTURE.w; x++) {
      const v = Math.max(0, Math.min(1, NOISE.from + fbm2(x / NOISE.x, y / NOISE.y, NOISE.seed, NOISE.octaves) * NOISE.gain))
      image.data[(y * PICTURE.w + x) * RGBA + RGBA - 1] = v * v * (3 - 2 * v) * BYTE_MAX
    }
  }
  ctx.putImageData(image, 0, 0)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED, { strengthScale: GRAIN })
  return canvas
}
