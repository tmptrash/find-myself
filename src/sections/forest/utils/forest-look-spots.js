import * as LookSpots from '../../../utils/look-spots.js'
import * as ForestCave from '../components/forest-cave.js'
//
// Where the forest's hero turns side on as he stands (look-spots.js): down
// into the lake every time he comes up to it, into the cave from the lip of its
// mouth, and up at that mouth from the cave's floor under it. Anywhere else on
// the ground he looks up at the one big tree's branch he is to climb now: the
// left tree's, then, once he has been on it, the right one's — not from the
// ground past TREE_REACH px of that one —, and at neither once he has been on
// that.
//
const TREE_REACH = 170
const SHORE = { from: 10, to: 110, into: 40 }
const LIP = 110
const MOUTH_HALF = 90
const ON_GROUND = 60
const IN_CAVE = 100

/**
 * Creates the forest's places.
 * @param {Object} cfg
 * @param {Array<{at: number, isReached: () => boolean}>} cfg.branches - The big trees' branches, left to right: each one's middle X, and whether he has been on it
 * @param {number} cfg.lakeX2 - The lake's right end
 * @param {number} cfg.worldW - The level's width
 * @param {number} cfg.floorY - Its ground line's Y by the lake and by the cave
 * @param {number} cfg.hills - How high the ground's hills between them rise over that at the most (px)
 * @param {Function} cfg.next - Where the thing he needs next is (LookSpots.create)
 * @returns {Object} Look-spots inst
 */
export function create({ branches, lakeX2, worldW, floorY, hills, next }) {
  const ground = { y1: floorY - ON_GROUND, y2: floorY + ON_GROUND }
  const lipX = ForestCave.mouthLeftX(worldW)
  const mouthX = (lipX + ForestCave.rockX(worldW)) / 2
  const goalsX2 = Math.min(lipX - LIP, Math.max(...branches.map(branch => branch.at)) + TREE_REACH)
  return LookSpots.create({
    next,
    goals: branches.map(branch => ({ ...branch, ...ground, y1: ground.y1 - hills, x1: lakeX2, x2: goalsX2, up: true })),
    spots: [
      { ...ground, x1: lakeX2 - SHORE.from, x2: lakeX2 + SHORE.to, at: lakeX2 - SHORE.into },
      { ...ground, x1: lipX - LIP, x2: lipX, at: mouthX },
      { y1: floorY + IN_CAVE, x1: mouthX - MOUTH_HALF, x2: mouthX + MOUTH_HALF, at: mouthX, up: true }
    ]
  })
}
