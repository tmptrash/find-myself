import { perlin2 } from '../../../utils/gradient-noise.js'
import { shuffledCopy } from '../../../utils/helper.js'
//
// How the trees of a backdrop row stand: not one like another, one by one, but as a wood does — in groups with clearings
// between them. A group (GROUPS: how far each stands from its first one, in shares of the row's step, and which kind it is) is an old
// giant with its young ones, a usual tree with one fallen half over, and so on; every group comes once in a round, in a random order.
//
export const KIND = { USUAL: 'usual', LEANING: 'leaning', YOUNG: 'young', GIANT: 'giant', DEAD: 'dead' }
const GROUPS = [
  [[0, KIND.GIANT], [0.5, KIND.YOUNG], [0.7, KIND.YOUNG]],
  [[0, KIND.USUAL], [0.42, KIND.LEANING]],
  [[0, KIND.YOUNG], [0.3, KIND.USUAL], [0.58, KIND.DEAD]],
  [[0, KIND.LEANING], [0.36, KIND.YOUNG], [0.78, KIND.USUAL]],
  [[0, KIND.USUAL], [0.27, KIND.YOUNG]]
]
const CLEARING = { least: 0.62, range: 0.75 }
const STRAY = 0.08
//
// The kinds: how tall and how wide they are drawn (of the row's usual tree), how far their tops hang over (of their height, to
// either side) and how much of that comes only near the top (`bend`), how much wider the foot is than the trunk (`flare`).
//
const SHAPES = {
  [KIND.USUAL]: { tall: [0.86, 1.16], wide: [0.86, 1.14], lean: [0, 0.07], bend: 0.4, flare: 0.12 },
  [KIND.LEANING]: { tall: [0.78, 1.02], wide: [0.78, 0.96], lean: [0.17, 0.3], bend: 0.55, flare: 0.3 },
  [KIND.YOUNG]: { tall: [0.42, 0.68], wide: [0.3, 0.44], lean: [0.02, 0.13], bend: 0.7, flare: 0 },
  [KIND.GIANT]: { tall: [1.75, 1.95], wide: [1.8, 2.15], lean: [0, 0.05], bend: 0.3, flare: 0.42 },
  [KIND.DEAD]: { tall: [0.3, 0.5], wide: [0.3, 0.5], lean: [0.02, 0.16], bend: 0.5, flare: 0 }
}
//
// The rows' own ground: up to `up` px over the level's line, in soft hills `len` px long.
//
const GROUND = { len: 420, fine: 0.28, fineLen: 130 }

/**
 * Lays out a row's trees from its one end to the other.
 * @param {number} x1 - Left end
 * @param {number} x2 - Right end
 * @param {number} every - The row's step (px): about as far apart its groups' trees stand
 * @param {(x: number) => number} [placeAt] - Where what is planned for an X really stands
 * @returns {Array<{x: number, kind: string, tall: number, wide: number, lean: number, bend: number, flare: number}>} The trees, each with its shape (lean: how far its top hangs over, of its height)
 */
export function plan(x1, x2, every, placeAt = x => x) {
  const trees = []
  let round = []
  let x = x1 + Math.random() * every * CLEARING.least
  while (x < x2) {
    round.length || (round = shuffledCopy(GROUPS))
    const group = round.pop()
    const mirror = Math.random() < 0.5
    const wide = group[group.length - 1][0]
    group.forEach(([at, kind]) => {
      const off = (mirror ? wide - at : at) + (Math.random() - 0.5) * 2 * STRAY
      trees.push({ x: placeAt(x + off * every), kind, ...shapeOf(SHAPES[kind]) })
    })
    x += (wide + CLEARING.least + Math.random() * CLEARING.range) * every
  }
  return trees.sort((a, b) => sizeOf(b) - sizeOf(a))
}

/**
 * How high a row's own ground stands over the level's line.
 * @param {number} x - X
 * @param {number} up - The most of it (px)
 * @param {number} seed - Which hills
 * @returns {number} Px up
 */
export function groundUp(x, up, seed) {
  const share = 0.5 + perlin2(x / GROUND.len, 0.5, seed) * 0.8 + perlin2(x / GROUND.fineLen, 0.5, seed + 1) * GROUND.fine
  return up * Math.max(0, Math.min(1, share))
}
function shapeOf({ tall, wide, lean, bend, flare }) {
  return { tall: between(tall), wide: between(wide), lean: between(lean) * (Math.random() < 0.5 ? -1 : 1), bend, flare }
}
function between([least, most]) {
  return least + Math.random() * (most - least)
}
function sizeOf({ tall, wide }) {
  return tall * wide
}
