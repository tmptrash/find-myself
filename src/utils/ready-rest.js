import { stoneLine } from '../sections/forest/utils/forest-ant-place.js'
import * as PlantVein from '../sections/forest/utils/forest-plant-vein.js'
import * as Scenery from './ready-scenery.js'
//
// Where the fireflies of the ready screen rest (firefly-perch.js): on the bark of the two big trees and their
// boughs, on the boulders, at the tips of the plants, the flowers and the blades of grass; and the tops of the
// boulders, for its bird. Read off the painted pieces as the scenery is baked (lay) and kept with it: plain numbers.
//
// The big trees as round trunks, each on into its long bough: cuts across the painted piece from its foot on, [x, y of the left
// edge, x, y of the right one], in shares of the piece (0, 0 its top left).
//
const TRUNK_CUTS = {
  'trunk-left': [
    [0.021, 0.992, 0.67, 0.992],
    [0.07, 0.937, 0.572, 0.93],
    [0.104, 0.865, 0.469, 0.874],
    [0.071, 0.801, 0.401, 0.801],
    [0.034, 0.728, 0.316, 0.728],
    [0.01, 0.655, 0.268, 0.66],
    [0.02, 0.592, 0.271, 0.596],
    [0.046, 0.537, 0.299, 0.542],
    [0.083, 0.487, 0.319, 0.491],
    [0.088, 0.437, 0.363, 0.441],
    [0.091, 0.387, 0.393, 0.387],
    [0.166, 0.346, 0.412, 0.348],
    [0.273, 0.3, 0.497, 0.319],
    [0.381, 0.264, 0.55, 0.283],
    [0.472, 0.224, 0.58, 0.24],
    [0.523, 0.175, 0.625, 0.202],
    [0.571, 0.133, 0.673, 0.15],
    [0.612, 0.097, 0.682, 0.114]
  ],
  'trunk-right': [
    [0.286, 0.993, 0.98, 0.993],
    [0.371, 0.93, 0.905, 0.933],
    [0.424, 0.873, 0.863, 0.873],
    [0.442, 0.809, 0.836, 0.813],
    [0.491, 0.726, 0.854, 0.731],
    [0.551, 0.682, 0.918, 0.676],
    [0.592, 0.643, 0.975, 0.625],
    [0.666, 0.595, 0.988, 0.57],
    [0.701, 0.551, 0.975, 0.517],
    [0.721, 0.504, 0.97, 0.466],
    [0.714, 0.461, 0.947, 0.422],
    [0.691, 0.411, 0.929, 0.377],
    [0.676, 0.363, 0.873, 0.326],
    [0.625, 0.335, 0.785, 0.276],
    [0.565, 0.311, 0.665, 0.262],
    [0.501, 0.298, 0.57, 0.25],
    [0.481, 0.262, 0.523, 0.225],
    [0.426, 0.244, 0.472, 0.219],
    [0.388, 0.208, 0.416, 0.197],
    [0.352, 0.197, 0.354, 0.177],
    [0.299, 0.201, 0.295, 0.18],
    [0.238, 0.203, 0.243, 0.185],
    [0.189, 0.195, 0.2, 0.175],
    [0.15, 0.164, 0.156, 0.154]
  ]
}
//
// A trunk is looked over in rows so far apart (px), at so many places from one edge to the other; one covered
// by more than this share is hidden.
//
const TRUNK = { step: 7, cols: 19, covered: 0.005 }
//
// A blade shorter than this (px) has none.
//
const PLANT_LEAST = 9
const HALF = 0.5
//
// A firefly rests anywhere on a big tree's bark that shows, from `trunkLow` px over its foot on, no nearer an edge than `trunkWide` of the way there;
// on a boulder's edge but for its ends (`stoneEnds` of it); at a plant's tip. Its middle is so far over a
// boulder (up) and a tip (tip, px), and it keeps so far from the view's edges.
//
const PERCH = { trunkLow: 24, trunkWide: 0.8, stoneEnds: 0.2, up: 3, tip: 1, edge: 14 }
const FLOWER_NAME = 'flower'
const TALL_NAMES = ['plant', 'sprout']
const STONE_NAME = 'rock'

/**
 * Reads the places off the painted pieces. While the scenery's pictures are in (Scenery.load … release).
 * @param {Float32Array} ground - The walked ground's Y in each column of the view
 * @returns {{spots: Array<Array<{x: number, y: number, isFront: boolean}>>, stoneTops: Array<{x: number, y: number}>}} Plain data: the fireflies' spots by kind (the big trees, the boulders, the flowers, the other plants, the blades of grass) and the boulders' tops
 */
export function lay(ground) {
  const { trunks, plants, front } = Scenery.laidPieces()
  const cuts = new Map()
  ;[...plants, ...front].forEach(({ s }) => cuts.has(s) || cuts.set(s, Scenery.cutOf(s)))
  const stones = front.filter(isStone).map(piece => edgeOf(piece, cuts.get(piece.s), ground)).filter(Boolean)
  const grown = [...plants.map(piece => ({ piece, isFront: false })), ...front.filter(piece => !isStone(piece)).map(piece => ({ piece, isFront: true }))]
  PlantVein.read(grown.map(({ piece }) => cuts.get(piece.s)))
  const tipsOf = isKind => grown.filter(({ piece }) => isKind(piece)).flatMap(({ piece, isFront }) => tips(piece, cuts.get(piece.s), isFront))
  const coveredAt = Scenery.overTrunks()
  const spots = [
    trunks.flatMap(piece => trunkSpots(piece, coveredAt)),
    stones.flatMap(stoneSpots),
    tipsOf(isFlower),
    tipsOf(isTall),
    tipsOf(piece => !isFlower(piece) && !isTall(piece))
  ]
  return {
    spots: spots.map(kind => kind.filter(({ x, y }) => x > PERCH.edge && x < ground.length - PERCH.edge && y > PERCH.edge)),
    stoneTops: stones.map(line => line.reduce((top, point) => (point.y < top.y ? point : top)))
  }
}
function isStone({ s }) {
  return s.startsWith(STONE_NAME)
}
function isFlower({ s }) {
  return s.startsWith(FLOWER_NAME)
}
function isTall({ s }) {
  return TALL_NAMES.some(tall => s.startsWith(tall))
}
//
// The places of a trunk that show, seen from before: closer together toward its edges, as on a round thing.
//
function trunkSpots({ s, x, y, w, h }, coveredAt) {
  const cuts = TRUNK_CUTS[s].map(cut => cut.map((share, i) => (i % 2 ? y - h + share * h : x + (share - HALF) * w)))
  const across = Array.from({ length: TRUNK.cols }, (_, i) => Math.sin((i / (TRUNK.cols - 1) - HALF) * Math.PI)).filter(out => Math.abs(out) < PERCH.trunkWide)
  const rows = rowsOf(cuts)
  const [[, foot]] = rows
  return rows
    .flatMap(([midX, midY, halfX, halfY]) => across.map(out => ({ x: midX + halfX * out, y: midY + halfY * out, isFront: false })))
    .filter(spot => foot - spot.y > PERCH.trunkLow && coveredAt(spot.x, spot.y) < TRUNK.covered)
}
//
// Rows across a trunk TRUNK.step px apart, about, its edges running smoothly through its cuts: [x, y of the middle, x, y from
// there to the right edge].
//
function rowsOf(cuts) {
  const rows = []
  for (let i = 0; i < cuts.length - 1; i++) {
    const [a, b, c, d] = [cuts[i - 1] ?? cuts[i], cuts[i], cuts[i + 1], cuts[i + 2] ?? cuts[i + 1]]
    const parts = Math.max(1, Math.round(Math.hypot(c[0] + c[2] - b[0] - b[2], c[1] + c[3] - b[1] - b[3]) * HALF / TRUNK.step))
    for (let n = i ? 1 : 0; n <= parts; n++) rows.push(b.map((_, part) => curved(a[part], b[part], c[part], d[part], n / parts)))
  }
  return rows.map(([x1, y1, x2, y2]) => [(x1 + x2) * HALF, (y1 + y2) * HALF, (x2 - x1) * HALF, (y2 - y1) * HALF])
}
//
// A smooth curve from b to c, on from a and toward d (Catmull and Rom's).
//
function curved(a, b, c, d, u) {
  return b + (c - a) * HALF * u + (a - 2.5 * b + 2 * c - d * HALF) * u * u + ((d - a) * HALF + 1.5 * (b - c)) * u * u * u
}
//
// A boulder's edge, read off its piece the way it lies (a mirrored one: read and turned over).
//
function edgeOf({ x, y, w, h, flip }, picture, ground) {
  const column = Math.max(0, Math.min(ground.length - 1, Math.round(x)))
  const line = stoneLine(picture, -w * HALF, y - h, ground[column], w / picture.width)
  return line && line.map(point => ({ x: x + point.x * (flip ? -1 : 1), y: point.y }))
}
function stoneSpots(line) {
  const ends = Math.ceil(line.length * PERCH.stoneEnds)
  return line.slice(ends, -ends).map(({ x, y }) => ({ x, y: y - PERCH.up, isFront: true }))
}
//
// The tips of one plant as it stands: as big as it is and mirrored as it is.
//
function tips({ x, y, h, flip }, picture, isFront) {
  const side = flip ? -1 : 1
  return PlantVein.veinsOf(picture)
    .filter(vein => (vein[0].y - vein[vein.length - 1].y) * h > PLANT_LEAST)
    .map(vein => vein[vein.length - 1])
    .map(tip => ({ x: x + tip.x * h * side, y: y + tip.y * h - PERCH.tip, isFront }))
}
