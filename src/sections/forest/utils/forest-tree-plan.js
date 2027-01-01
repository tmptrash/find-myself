import { perlin2 } from '../../../utils/gradient-noise.js'
import { shuffledCopy } from '../../../utils/helper.js'
//
// How the trees of a backdrop row stand: not one like another, one by one, but as a wood does — in groups with clearings
// between them. A group (how far each stands from its first one, in shares of the row's step, and which kind it is) is an old
// giant with its young ones (GIANT_GROUPS), a usual tree with one fallen half over (GROUPS), and so on; every group comes once in a round, in a
// random order, but no two giants in a row: there is always another group between them.
//
export const KIND = { USUAL: 'usual', LEANING: 'leaning', YOUNG: 'young', GIANT: 'giant', DEAD: 'dead' }
const GIANT_GROUPS = [
  [[0, KIND.GIANT], [0.5, KIND.YOUNG], [0.7, KIND.YOUNG]],
  [[0, KIND.GIANT], [0.66, KIND.USUAL]],
  [[0, KIND.YOUNG], [0.55, KIND.GIANT]]
]
const GROUPS = [
  [[0, KIND.USUAL], [0.42, KIND.LEANING]],
  [[0, KIND.YOUNG], [0.3, KIND.USUAL], [0.76, KIND.DEAD]],
  [[0, KIND.LEANING], [0.36, KIND.YOUNG], [0.78, KIND.USUAL]],
  [[0, KIND.DEAD], [0.46, KIND.USUAL], [0.73, KIND.YOUNG]]
]
const CLEARING = { least: 0.62, range: 0.75 }
const STRAY = 0.08
//
// The kinds: how tall they are drawn (of the row's usual tree) and how far they are turned about the foot (rad, to
// either side). Nothing else is done to a painted tree: squeezed, slanted or bent it looks misshapen.
//
const SHAPES = {
  [KIND.USUAL]: { tall: [0.86, 1.16], turn: [0, 0.05] },
  [KIND.LEANING]: { tall: [0.78, 1.02], turn: [0.12, 0.21] },
  [KIND.YOUNG]: { tall: [0.42, 0.64], turn: [0.02, 0.09] },
  [KIND.GIANT]: { tall: [1.04, 1.4], turn: [0, 0.03] },
  [KIND.DEAD]: { tall: [0.55, 0.85], turn: [0.02, 0.1] }
}
//
// Saplings: a row of small trees by themselves, `every` px apart, each strays by a share of that.
//
const SAPLING = { tall: [0.24, 0.4], turn: [0, 0.07], stray: 0.36 }
//
// The rows' own ground: up to `up` px over the level's line, in soft hills `len` px long.
//
const GROUND = { len: 420, fine: 0.28, fineLen: 130 }

/**
 * Lays out a row's trees from its one end to the other.
 * @param {number} x1 - Left end
 * @param {number} x2 - Right end
 * @param {number} every - The row's step (px): about as far apart its groups' trees stand
 * @param {() => number} rng - Random in [0, 1)
 * @param {(x: number) => number} [placeAt] - Where what is planned for an X really stands
 * @returns {Array<{x: number, kind: string, tall: number, turn: number}>} The trees, each with its height (of the usual one) and its turn (rad, over 0: to the right)
 */
export function plan(x1, x2, every, rng, placeAt = x => x) {
  const trees = []
  let round = newRound(rng)
  round.length -= Math.floor(rng() * round.length)
  let x = x1 + rng() * every * CLEARING.least
  while (x < x2) {
    round.length || (round = newRound(rng))
    const group = round.pop()
    const mirror = rng() < 0.5
    const wide = group[group.length - 1][0]
    group.forEach(([at, kind]) => {
      const off = (mirror ? wide - at : at) + (rng() - 0.5) * 2 * STRAY
      trees.push({ x: placeAt(x + off * every), kind, ...shapeOf(SHAPES[kind], rng) })
    })
    x += (wide + CLEARING.least + rng() * CLEARING.range) * every
  }
  return trees.sort((a, b) => b.tall - a.tall)
}

/**
 * Lays out saplings from a row's one end to the other.
 * @param {number} x1 - Left end
 * @param {number} x2 - Right end
 * @param {number} every - How far apart they stand (px)
 * @param {() => number} rng - Random in [0, 1)
 * @returns {Array<Object>} The trees, as plan()'s
 */
export function saplings(x1, x2, every, rng) {
  const trees = []
  for (let x = x1; x < x2; x += every) trees.push({ x: x + (rng() - 0.5) * 2 * SAPLING.stray * every, kind: KIND.YOUNG, ...shapeOf(SAPLING, rng) })
  return trees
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
//
// Every group once, a giant's after each other one but the last: two rounds on end keep their giants apart too.
//
function newRound(rng) {
  const giants = shuffledCopy(GIANT_GROUPS, rng)
  return shuffledCopy(GROUPS, rng).flatMap((group, i) => giants[i] ? [group, giants[i]] : [group])
}
function shapeOf({ tall, turn }, rng) {
  return { tall: between(tall, rng), turn: between(turn, rng) * (rng() < 0.5 ? -1 : 1) }
}
function between([least, most], rng) {
  return least + rng() * (most - least)
}
