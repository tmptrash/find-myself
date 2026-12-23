import * as LookSpots from '../../../utils/look-spots.js'
import * as ForestCave from '../components/forest-cave.js'
//
// Where the forest's hero turns side on as he stands (look-spots.js): up at
// the crown of the big tree he is by — the nearer of the two —, within
// TREE_REACH px of its trunk; down into the lake from its shore, into the
// apple bug's burrow from its far side, into the cave from the lip of its
// mouth; and up at that mouth from the cave's floor under it.
//
const TREE_REACH = 170
const SHORE = { from: 10, to: 60, into: 40 }
const BURROW = { from: 28, to: 90 }
const LIP = 80
const MOUTH_HALF = 90
const ON_GROUND = 60
const IN_CAVE = 100

/**
 * Creates the forest's places.
 * @param {Object} cfg
 * @param {Array<number>} cfg.trees - The big trees' X
 * @param {number} cfg.lakeX2 - The lake's right end
 * @param {number} cfg.burrowX - The apple bug's burrow's X
 * @param {number} cfg.worldW - The level's width
 * @param {number} cfg.floorY - Its ground line's Y
 * @returns {Object} Look-spots inst
 */
export function create({ trees, lakeX2, burrowX, worldW, floorY }) {
  const ground = { y1: floorY - ON_GROUND, y2: floorY + ON_GROUND }
  const lipX = ForestCave.mouthLeftX(worldW)
  const mouthX = (lipX + ForestCave.rockX(worldW)) / 2
  return LookSpots.create({
    spots: [
      ...trees.map(x => ({ ...ground, x1: x - TREE_REACH, x2: x + TREE_REACH, at: x, up: true })),
      { ...ground, x1: lakeX2 - SHORE.from, x2: lakeX2 + SHORE.to, at: lakeX2 - SHORE.into },
      { ...ground, x1: burrowX + BURROW.from, x2: burrowX + BURROW.to, at: burrowX },
      { ...ground, x1: lipX - LIP, x2: lipX, at: mouthX },
      { y1: floorY + IN_CAVE, x1: mouthX - MOUTH_HALF, x2: mouthX + MOUTH_HALF, at: mouthX, up: true }
    ]
  })
}
