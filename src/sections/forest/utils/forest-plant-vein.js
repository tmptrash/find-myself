//
// The ways up a pictured plant or mushroom, for the forest's ants: from its foot along a
// stem out to the tip of a leaf, read off the picture itself, once each. The picture is shrunk
// to GRID px high; from its foot the shortest ways through what is painted are laid, one near
// an edge being dearer than one down the middle (EDGE), so that they keep to the middles of
// stems and leaves. The farthest tip gives the first way, then the farthest one at least APART
// px off the ways there are, MOST of them at the most, none shorter than LEAST of the plant's
// height. Each is evened out and ends SHORT of its length before the tip.
//
const GRID = 36
const EDGE = 3
const APART = 5
const MOST = 3
const LEAST = 0.5
const SHORT = 0.93
const SMOOTH = 2
const POINTS = 8
const FOOT_ROWS = 5
const SOLID_ALPHA = 110
const RGBA = 4
const LEAST_GAIN = 0.01
const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]
const veinsByPicture = new WeakMap()

/**
 * Reads the ways up many plants at once (all their pictures go on one canvas, read back once:
 * one by one the reading took most of the time).
 * @param {Array<HTMLCanvasElement>} pictures - Each plant alone, its foot on its picture's bottom row
 */
export function read(pictures) {
  const fresh = [...new Set(pictures)].filter(picture => !veinsByPicture.has(picture))
  if (!fresh.length) return
  const widths = fresh.map(({ width, height }) => Math.max(1, Math.round(width / height * GRID)))
  const canvas = document.createElement('canvas')
  canvas.width = widths.reduce((sum, wide) => sum + wide, 0)
  canvas.height = GRID
  const ctx = canvas.getContext('2d')
  let x = 0
  fresh.forEach((picture, i) => {
    ctx.drawImage(picture, x, 0, widths[i], GRID)
    x += widths[i]
  })
  const image = ctx.getImageData(0, 0, canvas.width, GRID)
  canvas.width = 0
  x = 0
  fresh.forEach((picture, i) => {
    veinsByPicture.set(picture, veinsIn(solidGrid(image, x, widths[i])))
    x += widths[i]
  })
}

/**
 * The ways up a plant that has been read (read).
 * @param {HTMLCanvasElement} picture - Its picture
 * @returns {Array<Array<{x: number, y: number}>>} Each from the foot to a tip, its points evenly
 *   spaced: from the middle of the picture's bottom, in the picture's heights (up is minus)
 */
export function veinsOf(picture) {
  return veinsByPicture.get(picture)
}

/**
 * Plants with their ways up in place of their pictures: plain numbers, which the bake store
 * keeps between visits (a picture came back from it as an empty object).
 * @param {Array<Object>} plants - Plants as they stand, each with its `picture`
 * @returns {Array<Object>} The same ones with `veins` (veinsOf's) and no `picture`
 */
export function withVeins(plants) {
  read(plants.map(({ picture }) => picture))
  return plants.map(({ picture, ...plant }) => ({ ...plant, veins: veinsOf(picture) }))
}
//
// The ways up one plant of a grid (solidGrid).
//
function veinsIn(grid) {
  const foot = footOf(grid)
  if (foot < 0) return []
  const { far, from } = laid(grid, foot)
  const ways = []
  const cells = Array.from(far.keys()).filter(i => far[i] < Infinity).sort((a, b) => far[b] - far[a])
  for (const tip of cells) {
    if (ways.length === MOST) break
    if (far[tip] < GRID * LEAST) break
    ways.some(way => way.some(i => apart(grid, i, tip) < APART)) || ways.push(wayTo(from, tip))
  }
  return ways.map(way => evened(way.map(i => ({ x: ((i % grid.w) + 0.5 - grid.w / 2) / GRID, y: (Math.floor(i / grid.w) - 0.5) / GRID - 1 }))))
}
//
// What is painted on `wide` px of the canvas from `left` on, and how far each px of it is from
// the nearest edge (0: nothing there), with an empty px all round (`w`: its width with that).
//
function solidGrid({ data, width }, left, wide) {
  const w = wide + 2
  const depth = new Float32Array(w * (GRID + 2))
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < wide; x++) {
      if (data[(y * width + left + x) * RGBA + 3] < SOLID_ALPHA) continue
      const i = (y + 1) * w + x + 1
      depth[i] = 1 + Math.min(depth[i - 1], depth[i - w])
    }
  }
  for (let i = depth.length - w - 1; i > w; i--) depth[i] = depth[i] && Math.min(depth[i], 1 + Math.min(depth[i + 1], depth[i + w]))
  return { w, depth }
}
//
// Where it stands: the thickest spot of its lowest rows, the nearest to the middle.
//
function footOf({ w, depth }) {
  let best = -1
  let most = -Infinity
  for (let i = (GRID + 1 - FOOT_ROWS) * w; i < depth.length; i++) {
    if (!depth[i]) continue
    const worth = depth[i] - Math.abs(i % w - w / 2) / GRID * FOOT_ROWS
    worth > most && (most = worth, best = i)
  }
  return best
}
//
// The shortest way from the foot to every px of it (`from`: the px before).
//
function laid({ w, depth }, foot) {
  const far = new Float32Array(depth.length).fill(Infinity)
  const from = new Int32Array(depth.length).fill(-1)
  const sides = SIDES.map(([dx, dy]) => ({ off: dy * w + dx, step: Math.hypot(dx, dy) }))
  let edge = [foot]
  far[foot] = 0
  while (edge.length) {
    const next = []
    for (const i of edge) {
      for (const { off, step } of sides) {
        const to = i + off
        if (!depth[to]) continue
        const long = far[i] + step * (1 + EDGE / (depth[to] * depth[to]))
        if (long >= far[to] - LEAST_GAIN) continue
        far[to] = long
        from[to] = i
        next.push(to)
      }
    }
    edge = next
  }
  return { far, from }
}
function wayTo(from, tip) {
  const way = []
  for (let i = tip; i >= 0; i = from[i]) way.push(i)
  return way.reverse()
}
function apart({ w }, a, b) {
  return Math.hypot(a % w - b % w, Math.floor(a / w) - Math.floor(b / w))
}
//
// POINTS points of it, evenly along it, its steps from px to px rounded off.
//
function evened(way) {
  const smooth = way.map((_, i) => meanOf(way.slice(Math.max(0, i - SMOOTH), i + SMOOTH + 1)))
  return Array.from({ length: POINTS }, (_, i) => smooth[Math.round(i / (POINTS - 1) * SHORT * (smooth.length - 1))])
}
function meanOf(points) {
  const sum = points.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 })
  return { x: sum.x / points.length, y: sum.y / points.length }
}
