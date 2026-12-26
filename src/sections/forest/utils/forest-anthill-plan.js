import * as MeasuredWay from '../../../utils/measured-way.js'
//
// The anthill's plan, traced off its picture (assets/forest/refs/anthill.png; the pieces cut from it:
// forest-anthill-picture.js) in that picture's px, given out in world px from the middle of its mound on the
// ground's line (y down).
// A shaft winds down from the mound's top, passages slope down off it on both sides into chambers, a way in at each
// of the mound's sides. Seeds, food and leaves are kept high up, the cocoons and the eggs under them, the
// queen lies in the deepest chamber.
//
export const SCALE = 0.34
export const MIDDLE = { x: 497, y: 553 }
export const HOLDS = { SEEDS: 'seeds', FOOD: 'food', LEAVES: 'leaves', COCOONS: 'cocoons', EGGS: 'eggs', QUEEN: 'queen', NOTHING: 'nothing' }
//
// The mound's surface: how high it is over the ground's line, from one foot to the other every RISE_STEP px.
//
const RISE_FROM = -235
const RISE_STEP = 16
const RISE = [0, 22, 34, 43, 53, 65, 76, 91, 106, 120, 136, 150, 165, 180, 188, 188, 184, 172, 160, 150, 138, 123, 108, 92, 72, 57, 46, 36, 24, 0]
export const MOUND = { half: -RISE_FROM * SCALE, high: Math.max(...RISE) * SCALE }
const [TOP, LEFT, RIGHT] = [[497, 377], [367, 524], [628, 524]]
export const HOLES = [TOP, LEFT, RIGHT].map(placed)
//
// A chamber's `y` is its floor's, `x` its middle.
//
export const CHAMBERS = [
  { holds: HOLDS.SEEDS, x: 285, y: 712, w: 220, h: 90 },
  { holds: HOLDS.FOOD, x: 710, y: 693, w: 200, h: 80 },
  { holds: HOLDS.LEAVES, x: 215, y: 904, w: 250, h: 95 },
  { holds: HOLDS.SEEDS, x: 795, y: 871, w: 220, h: 95 },
  { holds: HOLDS.COCOONS, x: 308, y: 1105, w: 220, h: 85 },
  { holds: HOLDS.NOTHING, x: 909, y: 1021, w: 104, h: 50 },
  { holds: HOLDS.EGGS, x: 722, y: 1106, w: 200, h: 85 },
  { holds: HOLDS.QUEEN, x: 492, y: 1312, w: 320, h: 120 }
].map(({ holds, x, y, w, h }) => ({ holds, ...placed([x, y]), w: w * SCALE, h: h * SCALE }))
//
// A passage runs smoothly through its points; the ones after the first three start on one
// of those, the last point of each lies in the chamber it leads to.
//
const PASSAGES = [
  { half: 13, through: [TOP, [497, 470], [500, 560], [499, 620], [500, 660], [506, 695], [522, 740], [536, 785], [539, 835], [530, 880], [518, 922], [497, 965], [486, 1010], [487, 1050], [505, 1090], [526, 1130], [535, 1175], [530, 1235]], to: 7 },
  { half: 11, through: [LEFT, [352, 562], [338, 600], [318, 660]], to: 0 },
  { half: 11, through: [RIGHT, [646, 562], [664, 600], [690, 650]], to: 1 },
  { half: 12, through: [[499, 620], [455, 646], [410, 672], [365, 698]], to: 0 },
  { half: 12, through: [[499, 620], [550, 648], [595, 672], [640, 688]], to: 1 },
  { half: 12, through: [[536, 785], [575, 804], [630, 836], [710, 860]], to: 3 },
  { half: 12, through: [[539, 815], [480, 832], [415, 850], [345, 874], [300, 892]], to: 2 },
  { half: 10, through: [[156, 900], [152, 950], [168, 1000], [198, 1055], [235, 1096]], to: 4 },
  { half: 12, through: [[505, 948], [455, 985], [418, 1030], [385, 1090]], to: 4 },
  { half: 9, through: [[886, 868], [907, 915], [906, 965], [909, 1012]], to: 5 },
  { half: 12, through: [[518, 922], [566, 968], [598, 1025], [645, 1090]], to: 6 },
  { half: 10, through: [[696, 1104], [690, 1150], [672, 1205], [640, 1285]], to: 7 }
]
const STEP = 5

/**
 * The passages as rows of points, evenly spaced.
 */
export const LINES = PASSAGES.map(({ half, through, to }) => ({ half: half * SCALE, to, line: evenLine(through.map(placed)) }))

/**
 * How high the mound is over the ground's line.
 * @param {number} x - World px from its middle
 * @returns {number} World px, 0 past its foot
 */
export function heightAt(x) {
  const at = (x / SCALE - RISE_FROM) / RISE_STEP
  if (at <= 0 || at >= RISE.length - 1) return 0
  const i = Math.floor(at)
  return (RISE[i] + (RISE[i + 1] - RISE[i]) * (at - i)) * SCALE
}
function placed([x, y]) {
  return { x: (x - MIDDLE.x) * SCALE, y: (y - MIDDLE.y) * SCALE }
}
function evenLine(points) {
  const fine = Array.from({ length: (points.length - 1) * STEP * 2 + 1 }, (_, i) => MeasuredWay.flowing(points, i / STEP / 2))
  const way = MeasuredWay.measured(fine)
  const long = way.at(-1).s
  const count = Math.max(2, Math.round(long / STEP))
  return Array.from({ length: count + 1 }, (_, i) => {
    const { x, y } = MeasuredWay.pointAt(way, long * i / count)
    return { x, y }
  })
}
