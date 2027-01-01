import * as AnimalGaze from '../../../utils/animal-gaze.js'
import * as Fish from '../components/cave-fish.js'
import * as Lurker from '../components/cave-lurker.js'
import * as Runner from '../components/cave-runner.js'
import * as Hopper from '../components/cave-hopper.js'
import * as Eco from './cave-eco.js'
import * as Layers from './cave-layers.js'
//
// What the cave's hero looks at with nothing else to look at (animal-gaze.js): the climber, the runners, the
// grasshoppers, the newts, the woodlice, the slug, the striders, the fish and the lurker with its head out of the water.
// The flies, the fireflies, the aphids and the worms are too small. Soil hides them from him but for the last SHORT px of the
// way: whoever walks on it has its middle at its very edge.
//
const SHORT = 16

export { onUpdate, seenAhead } from '../../../utils/animal-gaze.js'

/**
 * Creates the gaze.
 * @param {Object} cfg
 * @param {Object} cfg.level - The cave level (its haggy, runners, hoppers, eco, slug, allStriders, fish, lurker, layers)
 * @param {(x1: number, y1: number, x2: number, y2: number) => boolean} cfg.isClear - Whether no soil is between two points
 * @returns {Object} Gaze inst
 */
export function create({ level, isClear }) {
  return AnimalGaze.create({
    tell: consider => tellAll(level, consider),
    isClear: (x1, y1, x2, y2) => isClearTill(isClear, x1, y1, x2, y2)
  })
}
function isClearTill(isClear, x1, y1, x2, y2) {
  const far = Math.hypot(x2 - x1, y2 - y1)
  const share = Math.max(0, far - SHORT) / Math.max(1, far)
  return isClear(x1, y1, x1 + (x2 - x1) * share, y1 + (y2 - y1) * share)
}
function tellAll(level, consider) {
  const { LAYER } = Layers
  const { layers, haggy, runners, hoppers, eco, slug, allStriders, fish, lurker } = level
  const isShown = layer => Layers.shows(layers, layer)
  isShown(LAYER.HAGGY) && consider(haggy, haggy.body.x, haggy.body.y)
  isShown(LAYER.RUNNERS) && runners.forEach(runner => Runner.isAbout(runner) && consider(runner, runner.pos.x, runner.pos.y))
  isShown(LAYER.HOPPERS) && hoppers.forEach(hopper => Hopper.isAbout(hopper) && consider(hopper, hopper.x, hopper.y))
  Eco.forEachAbout(eco, (animal, kind, x, y) => kind !== Eco.KINDS.GLOW_APHID && consider(animal, x, y))
  isShown(LAYER.SLUG) && slug && consider(slug, slug.head, slug.y)
  isShown(LAYER.STRIDERS) && allStriders.forEach(strider => consider(strider, strider.x, strider.y))
  isShown(LAYER.FISH) && fish.forEach(one => {
    const head = Fish.swimmingHead(one)
    head && consider(one, head.x, head.y)
  })
  isShown(LAYER.LURKER) && lurker && Lurker.isOut(lurker) && consider(lurker, Lurker.headOf(lurker).x, Lurker.headOf(lurker).y)
}
