import * as PolyBatch from '../../../utils/poly-batch.js'
//
// The strokes a comic draws round whoever is scared stiff, here round a stalk-eye in fear (forest-chain-buoy.js): COUNT short light strokes with a dark rim,
// standing off the eye by GAP px all round it but at its stalk (within SPREAD rad of straight up), a long one and a short one by turns (LONG px). They
// shoot out as the fear comes, from FROM of it on, and draw in as it goes. HZ times a second each is drawn anew, a little longer or shorter (JITTER.long of its
// length) and aside (JITTER.aside rad), as by a shaking hand. A stroke is WIDE px at its thickest (THICK of the way out), pointed at both ends, its rim RIM px.
//
const COUNT = 9
const SPREAD = 1.72
const GAP = 6
const LONG = [14, 8.5]
const FROM = 0.45
const HZ = 11
const JITTER = { long: 0.28, aside: 0.055 }
const WIDE = 2.2
const THICK = 0.55
const RIM = 0.8
//
// The dice of it: the fraction of a big sine.
//
const DICE = { stroke: 12.9898, step: 78.233, size: 43758.5453 }

/**
 * Adds the strokes round one eye to a batch.
 * @param {Object} batch - PolyBatch inst
 * @param {number} x - Middle of the eye
 * @param {number} y
 * @param {number} r - Its radius
 * @param {number} fear - How afraid it is (0 … 1)
 * @param {number} time - Seconds
 * @param {number} seed - Its own number: no two shake alike
 * @param {{berry: Object, stalkContour: Object}} colors - forestEyeBerryColors()
 */
export function lay(batch, x, y, r, fear, time, seed, colors) {
  const out = (fear - FROM) / (1 - FROM)
  if (out <= 0) return
  const step = Math.floor(time * HZ + seed)
  for (let i = 0; i < COUNT; i++) {
    const dice = roll(i, step + seed)
    const angle = -Math.PI / 2 + SPREAD * (i / (COUNT - 1) * 2 - 1) + (dice - 0.5) * 2 * JITTER.aside
    const long = LONG[i % LONG.length] * out * (1 + (roll(i + COUNT, step + seed) - 0.5) * 2 * JITTER.long)
    addStroke(batch, x, y, angle, r + GAP - RIM, long + RIM * 2, WIDE / 2 + RIM, colors.stalkContour)
    addStroke(batch, x, y, angle, r + GAP, long, WIDE / 2, colors.berry)
  }
}
//
// One stroke, a long kite away from the eye.
//
function addStroke(batch, x, y, angle, from, long, half, color) {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const mid = from + long * THICK
  const end = from + long
  const midX = x + cos * mid
  const midY = y + sin * mid
  PolyBatch.addQuad(batch, x + cos * from, y + sin * from, midX - sin * half, midY + cos * half, x + cos * end, y + sin * end, midX + sin * half, midY - cos * half, color)
}
function roll(stroke, step) {
  const wave = Math.sin(stroke * DICE.stroke + step * DICE.step) * DICE.size
  return wave - Math.floor(wave)
}
