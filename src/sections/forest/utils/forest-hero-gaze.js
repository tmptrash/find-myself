import * as AnimalGaze from '../../../utils/animal-gaze.js'
import * as ChainBuoy from './forest-chain-buoy.js'
import * as ForestCave from '../components/forest-cave.js'
import * as AppleBug from '../components/apple-bug.js'
import * as DenCentipede from '../components/den-centipede.js'
import * as RunnerBirds from '../components/runner-birds.js'
import * as TreeBirds from '../components/tree-birds.js'
import * as Valera from '../components/valera.js'
//
// What the forest's hero looks at with nothing else to look at (animal-gaze.js): the centipede, the apple bug out of its
// burrow, the runner birds, the trees' little birds, Valera awake, and a stalk-eye within the reach it
// looks back at him from, away from which he looks now and then. The ants and the flies are too small and too many. From
// the ground he does not see who is down in the centipede's cave, nor the other way round.
//
const headSpot = { x: 0, y: 0 }

export { onUpdate, seenAhead } from '../../../utils/animal-gaze.js'

/**
 * Creates the gaze.
 * @param {Object} cfg
 * @param {() => {centipede: Object|null, den: Object|null, appleBug: Object|null, runners: Object|null, treeBirds: Object|null, valera: Object|null, buoys: Object|null}} cfg.getAnimals - Who is there and shown now
 * @param {number} cfg.worldW - The level's width
 * @param {number} cfg.floorY - Its ground line's Y
 * @returns {Object} Gaze inst
 */
export function create({ getAnimals, worldW, floorY }) {
  const isDown = (x, y) => ForestCave.isInside(worldW, floorY, x, y)
  return AnimalGaze.create({
    tell: consider => tellAll(getAnimals(), consider),
    isClear: (x1, y1, x2, y2) => isDown(x1, y1) === isDown(x2, y2),
    isTiring: animal => Boolean(getAnimals().buoys?.buoys.includes(animal))
  })
}
function tellAll({ centipede, den, appleBug, runners, treeBirds, valera, buoys }, consider) {
  centipede && !(den && DenCentipede.isAsleep(den)) && consider(centipede, centipede.segments[0].x, centipede.segments[0].y)
  if (AppleBug.isOnSurface(appleBug)) {
    const { x, y } = AppleBug.headPos(appleBug)
    consider(appleBug, x, y)
  }
  RunnerBirds.tellHeads(runners, consider)
  TreeBirds.tellSeen(treeBirds, consider)
  valera && Valera.isNoticed(valera) && Valera.headPos(valera, headSpot) && consider(valera, headSpot.x, headSpot.y)
  for (const buoy of buoys?.buoys ?? []) {
    const { x, y } = ChainBuoy.getChainBuoyEyePos(buoy, buoys.time)
    consider(buoy, x, y, ChainBuoy.HERO_LOOK_REACH)
  }
}
