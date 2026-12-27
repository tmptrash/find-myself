import * as AntPlace from '../sections/forest/utils/forest-ant-place.js'
import * as AntBark from '../sections/forest/utils/forest-ant-bark.js'
import * as PlantVein from '../sections/forest/utils/forest-plant-vein.js'
import * as Scenery from './ready-scenery.js'
//
// Where the ants of the ready screen go (the forest's own, components/ants.js): all over the bark of the two big
// trees and out on their boughs (forest-ant-bark.js), over the boulders, up the plants, the flowers and the blades of
// grass all along the ground. The lines are read off the painted pieces as the scenery is baked (lay)
// and kept with it: plain numbers. The fireflies rest on the same pieces (perches).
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
// How far apart its rows are (px), how many ants a tree has, where round its foot they come onto it.
//
const TRUNK = { step: 7, ants: 12, sides: [-0.45, -0.15, 0.15, 0.45] }
//
// A blade shorter than this (px) has none.
//
const PLANT_LEAST = 9
const HALF = 0.5
const KIND = { TRUNK: 'trunk', PLANT: 'plant', STONE: 'stone' }
//
// A firefly rests anywhere on a big tree's bark that shows, from `trunkLow` px over its foot on, no nearer an edge than `trunkWide` of the way there;
// on a boulder's edge but for its ends (STONE_ENDS of it); at a plant's tip. Its middle is so far over a
// boulder (up) and a tip (tip, px), and it keeps so far from the view's edges.
//
const PERCH = { trunkLow: 24, trunkWide: 0.8, stoneEnds: 0.2, up: 3, tip: 1, edge: 14 }
const FLOWER_NAME = 'flower'
const TALL_NAMES = ['plant', 'sprout']

/**
 * Reads the lines off the painted pieces. While the scenery's pictures are in (Scenery.load … release).
 * @param {Float32Array} ground - The walked ground's Y in each column of the view
 * @returns {Array<{kind: string, isFront: boolean, name: string|undefined, line: Array<{x: number, y: number}>|undefined, bark: {rows: Array, cover: Array}|undefined}>} Plain data, for create() and perches()
 */
export function lay(ground) {
  const { trunks, plants, front } = Scenery.laidPieces()
  const cuts = new Map()
  ;[...plants, ...front].forEach(({ s }) => cuts.has(s) || cuts.set(s, Scenery.cutOf(s)))
  const stones = front.filter(isStone)
  const grown = [...plants.map(piece => ({ piece, isFront: false })), ...front.filter(piece => !isStone(piece)).map(piece => ({ piece, isFront: true }))]
  PlantVein.read(grown.map(({ piece }) => cuts.get(piece.s)))
  const coveredAt = Scenery.overTrunks()
  return [
    ...trunks.map(piece => trunkBark(piece, coveredAt)),
    ...grown.flatMap(({ piece, isFront }) => veinLines(piece, cuts.get(piece.s)).map(line => ({ kind: KIND.PLANT, isFront, name: piece.s, line }))),
    ...stones.map(piece => ({ kind: KIND.STONE, isFront: true, line: stoneLine(piece, cuts.get(piece.s), ground) })).filter(({ line }) => line)
  ]
}

/**
 * The places for the ants (forest-ant-place.js).
 * @param {Array<Object>} laid - What lay() read
 * @param {number} z - The draw z over the scenery
 * @param {number} frontZ - The draw z over the boulders before it
 * @returns {Array<Object>}
 */
export function create(laid, z, frontZ) {
  const stones = laid.filter(({ kind }) => kind === KIND.STONE).map(({ line }) => line)
  return [
    ...laid.filter(({ kind }) => kind === KIND.TRUNK).map(({ bark }) => AntBark.create({ ...bark, z, ants: TRUNK.ants, sides: TRUNK.sides })),
    ...laid.filter(({ kind }) => kind === KIND.PLANT).map(({ line, isFront }) => AntPlace.onPlant({ line, z: isFront ? frontZ : z })),
    ...AntPlace.onStones(stones, frontZ)
  ]
}

/**
 * The spots fireflies rest on (firefly-perch.js), by kind: the big trees, the boulders, the flowers, the
 * other plants, the blades of grass.
 * @param {Array<Object>} laid - What lay() read
 * @param {number} w - The view's width
 * @returns {Array<Array<{x: number, y: number, isFront: boolean}>>}
 */
export function perches(laid, w) {
  const plants = laid.filter(({ kind }) => kind === KIND.PLANT)
  return [
    laid.filter(({ kind }) => kind === KIND.TRUNK).flatMap(trunkSpots),
    laid.filter(({ kind }) => kind === KIND.STONE).flatMap(stoneSpots),
    plants.filter(isFlower).map(tipSpot),
    plants.filter(isTall).map(tipSpot),
    plants.filter(plant => !isFlower(plant) && !isTall(plant)).map(tipSpot)
  ].map(spots => spots.filter(({ x, y }) => x > PERCH.edge && x < w - PERCH.edge && y > PERCH.edge))
}
/**
 * The tops of the boulders.
 * @param {Array<Object>} laid - What lay() read
 * @returns {Array<{x: number, y: number}>}
 */
export function stoneTops(laid) {
  return laid.filter(({ kind }) => kind === KIND.STONE).map(({ line }) => line.reduce((top, point) => (point.y < top.y ? point : top)))
}
function isFlower({ name }) {
  return name.startsWith(FLOWER_NAME)
}
function isTall({ name }) {
  return TALL_NAMES.some(tall => name.startsWith(tall))
}
function trunkSpots({ bark, isFront }) {
  const [[, foot]] = bark.rows
  return AntBark.openSpots(bark, PERCH.trunkWide).filter(({ y }) => foot - y > PERCH.trunkLow).map(({ x, y }) => ({ x, y, isFront }))
}
function stoneSpots({ line, isFront }) {
  const ends = Math.ceil(line.length * PERCH.stoneEnds)
  return line.slice(ends, -ends).map(({ x, y }) => ({ x, y: y - PERCH.up, isFront }))
}
function tipSpot({ line, isFront }) {
  const { x, y } = line[line.length - 1]
  return { x, y: y - PERCH.tip, isFront }
}
function isStone({ s }) {
  return s.startsWith('rock')
}
function trunkBark({ s, x, y, w, h }, coveredAt) {
  const cuts = TRUNK_CUTS[s].map(cut => cut.map((share, i) => (i % 2 ? y - h + share * h : x + (share - HALF) * w)))
  const rows = AntBark.rowsOf(cuts, TRUNK.step)
  return { kind: KIND.TRUNK, isFront: false, bark: { rows, cover: AntBark.coverOf(rows, coveredAt) } }
}
//
// The ways up one plant as it stands: as big as it is and mirrored as it is.
//
function veinLines({ x, y, h, flip }, picture) {
  const side = flip ? -1 : 1
  return PlantVein.veinsOf(picture)
    .map(vein => vein.map(point => ({ x: x + point.x * h * side, y: y + point.y * h })))
    .filter(line => line[0].y - line[line.length - 1].y > PLANT_LEAST)
}
//
// A boulder's edge, read off its piece the way it lies (a mirrored one: read and turned over).
//
function stoneLine({ x, y, w, h, flip }, picture, ground) {
  const column = Math.max(0, Math.min(ground.length - 1, Math.round(x)))
  const line = AntPlace.stoneLine(picture, -w * HALF, y - h, ground[column], w / picture.width)
  return line && line.map(point => ({ x: x + point.x * (flip ? -1 : 1), y: point.y }))
}
