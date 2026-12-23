import * as LookSpots from '../../../utils/look-spots.js'
import * as ForestCave from '../components/forest-cave.js'
//
// Where the forest's hero turns side on as he stands (look-spots.js): down
// into the lake every time he comes up to it, into the cave from the lip of its
// mouth, and up at that mouth from the cave's floor under it. Anywhere else on
// the ground he looks up at the big trees' branches he has not been on yet:
// the left tree's first, then the right one's — not from the ground past
// TREE_REACH px of that one. Once he has been on both he looks down into the
// apple bug's burrow from its far side.
//
const TREE_REACH = 170
const SHORE = { from: 10, to: 110, into: 40 }
const BURROW = { from: 28, to: 90 }
const LIP = 110
const MOUTH_HALF = 90
const ON_GROUND = 60
const IN_CAVE = 100

/**
 * Creates the forest's places.
 * @param {Object} cfg
 * @param {Array<{at: number, isReached: () => boolean}>} cfg.branches - The big trees' branches, left to right: each one's middle X, and whether he has been on it
 * @param {number} cfg.lakeX2 - The lake's right end
 * @param {number} cfg.burrowX - The apple bug's burrow's X
 * @param {number} cfg.worldW - The level's width
 * @param {number} cfg.floorY - Its ground line's Y
 * @returns {Object} Look-spots inst
 */
export function create({ branches, lakeX2, burrowX, worldW, floorY }) {
  const ground = { y1: floorY - ON_GROUND, y2: floorY + ON_GROUND }
  const lipX = ForestCave.mouthLeftX(worldW)
  const mouthX = (lipX + ForestCave.rockX(worldW)) / 2
  const goalsX2 = Math.min(lipX - LIP, Math.max(...branches.map(branch => branch.at)) + TREE_REACH)
  const isDone = () => branches.every(branch => branch.isReached())
  return LookSpots.create({
    goals: branches.map(branch => ({ ...branch, ...ground, x1: lakeX2, x2: goalsX2, up: true })),
    spots: [
      { ...ground, x1: lakeX2 - SHORE.from, x2: lakeX2 + SHORE.to, at: lakeX2 - SHORE.into },
      { ...ground, x1: burrowX + BURROW.from, x2: burrowX + BURROW.to, at: burrowX, isOn: isDone },
      { ...ground, x1: lipX - LIP, x2: lipX, at: mouthX },
      { y1: floorY + IN_CAVE, x1: mouthX - MOUTH_HALF, x2: mouthX + MOUTH_HALF, at: mouthX, up: true }
    ]
  })
}
