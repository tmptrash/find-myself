import * as AntPlace from '../sections/forest/utils/forest-ant-place.js'
import * as PlantVein from '../sections/forest/utils/forest-plant-vein.js'
import * as Scenery from './ready-scenery.js'
//
// Where the ants of the ready screen go (the forest's own, components/ants.js): up the two big trees and out on
// their boughs till the leaves hide them, over the boulders, up the plants, the flowers and the blades of
// grass all along the ground. The lines are read off the painted pieces as the scenery is baked (lay)
// and kept with it: plain numbers. The fireflies rest on the same pieces (perches).
//
// The ways up a big tree, in shares of its piece (0, 0 its top left): [x, y], a third 1 where leaves lie
// over it (AntPlace.underLeaves).
//
const TRUNK_WAYS = {
  'trunk-left': [
    [[0.16, 0.985], [0.15, 0.9], [0.155, 0.8], [0.16, 0.7], [0.15, 0.6], [0.16, 0.5], [0.17, 0.44], [0.19, 0.385, 1], [0.2, 0.3, 1]],
    [[0.3, 0.985], [0.27, 0.9], [0.23, 0.8], [0.2, 0.7], [0.2, 0.6], [0.225, 0.54], [0.25, 0.505], [0.27, 0.48, 1], [0.355, 0.36, 1], [0.385, 0.335], [0.42, 0.31], [0.47, 0.285], [0.52, 0.258], [0.56, 0.225, 1], [0.62, 0.16, 1]],
    [[0.42, 0.985], [0.38, 0.88], [0.33, 0.8], [0.27, 0.72], [0.235, 0.65], [0.24, 0.58], [0.265, 0.525], [0.295, 0.492], [0.31, 0.47, 1], [0.345, 0.4, 1]]
  ],
  'trunk-right': [
    [[0.47, 0.985], [0.47, 0.88], [0.48, 0.8], [0.53, 0.72], [0.6, 0.66], [0.68, 0.6], [0.74, 0.53], [0.75, 0.45], [0.735, 0.4], [0.72, 0.35, 1], [0.64, 0.31, 1], [0.575, 0.29], [0.54, 0.275], [0.45, 0.243], [0.39, 0.213], [0.35, 0.193], [0.27, 0.197], [0.2, 0.187], [0.14, 0.17, 1], [0.09, 0.16, 1]],
    [[0.6, 0.985], [0.56, 0.87], [0.6, 0.76], [0.68, 0.69], [0.76, 0.62], [0.8, 0.54], [0.8, 0.47], [0.79, 0.42], [0.79, 0.37, 1], [0.8, 0.3, 1]],
    [[0.75, 0.985], [0.72, 0.87], [0.74, 0.78], [0.8, 0.7], [0.84, 0.62], [0.85, 0.53], [0.84, 0.45], [0.84, 0.4, 1], [0.85, 0.33, 1]]
  ]
}
const TRUNK = { step: 7, half: 3, ants: 3 }
//
// A blade shorter than this (px) has none.
//
const PLANT_LEAST = 9
const HALF = 0.5
const KIND = { TRUNK: 'trunk', PLANT: 'plant', STONE: 'stone' }
//
// A firefly rests anywhere on a big tree's bark from TRUNK_LOW px over the way's foot to where the leaves begin;
// on a boulder's edge but for its ends (STONE_ENDS of it); at a plant's tip. Its middle is so far over a
// boulder (up) and a tip (tip, px), and it keeps so far from the view's edges.
//
const PERCH = { trunkLow: 24, stoneEnds: 0.2, up: 3, tip: 1, edge: 14 }
const FLOWER_NAME = 'flower'
const TALL_NAMES = ['plant', 'sprout']

/**
 * Reads the lines off the painted pieces. While the scenery's pictures are in (Scenery.load … release).
 * @param {Float32Array} ground - The walked ground's Y in each column of the view
 * @returns {Array<{kind: string, isFront: boolean, name: string|undefined, line: Array<{x: number, y: number}>, seen: Array<number>|undefined}>} Plain data, for create() and perches()
 */
export function lay(ground) {
  const { trunks, plants, front } = Scenery.laidPieces()
  const cuts = new Map()
  ;[...plants, ...front].forEach(({ s }) => cuts.has(s) || cuts.set(s, Scenery.cutOf(s)))
  const stones = front.filter(isStone)
  const grown = [...plants.map(piece => ({ piece, isFront: false })), ...front.filter(piece => !isStone(piece)).map(piece => ({ piece, isFront: true }))]
  PlantVein.read(grown.map(({ piece }) => cuts.get(piece.s)))
  return [
    ...trunks.flatMap(trunkLines),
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
    ...laid.filter(({ kind }) => kind === KIND.TRUNK).map(({ line, seen }) => AntPlace.onLine({ line, seen, half: [TRUNK.half], z, ants: TRUNK.ants })),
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
function isFlower({ name }) {
  return name.startsWith(FLOWER_NAME)
}
function isTall({ name }) {
  return TALL_NAMES.some(tall => name.startsWith(tall))
}
function trunkSpots({ line, seen, isFront }) {
  return line.filter(({ y }, i) => seen[i] === 1 && line[0].y - y > PERCH.trunkLow).map(({ x, y }) => ({ x, y, isFront }))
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
function trunkLines({ s, x, y, w, h }) {
  return TRUNK_WAYS[s].map(way => ({
    kind: KIND.TRUNK,
    isFront: false,
    ...AntPlace.underLeaves(way.map(([across, down, isUnder]) => ({ x: x + (across - HALF) * w, y: y - h + down * h, isUnder: Boolean(isUnder) })), TRUNK.step)
  }))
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
