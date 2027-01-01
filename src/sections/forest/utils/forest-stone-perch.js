//
// Where a bird of the forest's ground can stand on a stone: on the highest place of its top that is level enough (no more than
// LEVEL px of rise or fall within HALF px either side of it), that no nearer stone covers and that is HIGH px over the ground.
//
const HALF = 9
const LEVEL = 6
const HIGH = { least: 18, most: 80 }
const SEEN = 0.5

/**
 * Finds the place on a stone.
 * @param {{line: Array<{x: number, y: number}>, seen: Array<number>}|null} edge - The stone's edge, from the ground over its top to the ground (forest-ant-place.js)
 * @param {(x: number) => number} groundAt - The ground's top at an X
 * @returns {{x: number, y: number, x1: number, x2: number, line: Array<{x: number, y: number}>}|null} The place, the stone's sides and its edge; null: none
 */
export function find(edge, groundAt) {
  if (!edge) return null
  const { line, seen } = edge
  const isGood = ({ x, y }, i) => {
    const over = groundAt(x) - y
    const near = line.filter(p => Math.abs(p.x - x) <= HALF)
    const isWide = near.some(p => p.x < x - HALF / 2) && near.some(p => p.x > x + HALF / 2)
    return seen[i] > SEEN && over >= HIGH.least && over <= HIGH.most && isWide && near.every(p => Math.abs(p.y - y) <= LEVEL)
  }
  const spots = line.filter(isGood)
  if (!spots.length) return null
  const { x, y } = spots.reduce((best, p) => (p.y < best.y ? p : best))
  const xs = line.map(p => p.x)
  return { x, y, x1: Math.min(...xs), x2: Math.max(...xs), line }
}

/**
 * The stone's top at an X.
 * @param {{line: Array<{x: number, y: number}>, y: number}} place - As found
 * @param {number} x - World X by it
 * @returns {number} World Y
 */
export function topAt({ line, y }, x) {
  const i = line.findIndex((p, n) => n > 0 && line[n - 1].x <= x && p.x >= x && Math.abs(p.y - y) <= LEVEL * 2)
  if (i < 0) return y
  const a = line[i - 1]
  const b = line[i]
  return b.x === a.x ? Math.min(a.y, b.y) : a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x)
}
