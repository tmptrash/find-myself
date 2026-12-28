import * as AppleBug from '../components/apple-bug.js'
import * as DenCentipede from '../components/den-centipede.js'
import * as SpikyTomato from '../components/spiky-tomato.js'
import * as Valera from '../components/valera.js'
//
// All that the forest's birds (tree-birds.js, runner-birds.js) are afraid of, as world points: the hero, the centipede
// from end to end (every CENTIPEDE_EVERY-th joint of it), the apple bug out of its burrow (its middle BUG_UP px over the
// ground), Valera while it is awake (asleep it does not stir), the cave's centipede while it is out, a falling bomb and where one has just burst (for BURST_SEC s).
//
const CENTIPEDE_EVERY = 4
const BUG_UP = 20
const BURST_SEC = 3

/**
 * Creates the list, filled anew by gather().
 * @returns {Object} Dangers inst (`list`: the points; `comers`, `runners`: those of gatherComers)
 */
export function create() {
  return { list: [], bug: { x: 0, y: 0 }, burst: { x: 0, y: 0, until: 0 }, comers: [], runners: [] }
}

/**
 * Lists what is there now; whoever is not there (or not shown) is null.
 * @param {Object} inst - Dangers inst
 * @param {{x: number, y: number}|null} hero - The hero's place
 * @param {Object|null} predator - Centipede inst
 * @param {Object|null} appleBug - Apple bug inst
 * @param {Object|null} valera - Valera inst
 * @param {Object|null} den - Inst of the cave's centipede
 * @param {Object|null} bombs - Bombs inst (spiky-tomato.js)
 * @param {number} now - The time (s)
 * @returns {Array<{x: number, y: number}>} The same list at every call
 */
export function gather(inst, hero, predator, appleBug, valera, den, bombs, now) {
  const { list, bug, burst } = inst
  list.length = 0
  hero && list.push(hero)
  for (let i = 0; predator && i < predator.segments.length; i += CENTIPEDE_EVERY) list.push(predator.segments[i])
  if (appleBug && AppleBug.isOnSurface(appleBug)) {
    bug.x = appleBug.x
    bug.y = appleBug.surfaceY - BUG_UP
    list.push(bug)
  }
  valera && Valera.isNoticed(valera) && list.push(valera)
  den && DenCentipede.addDangers(den, list, CENTIPEDE_EVERY)
  bombs && SpikyTomato.addFalling(bombs, list)
  now < burst.until && list.push(burst)
  return list
}

/**
 * Lists the animals that may run up to Valera: the runner birds and the apple bug out of its burrow.
 * @param {Object} inst - Dangers inst
 * @param {Object|null} runners - Runner birds inst
 * @param {Object|null} appleBug - Apple bug inst
 * @returns {Array<{x: number, y: number}>} The same list at every call
 */
export function gatherComers(inst, runners, appleBug) {
  const { comers, bug } = inst
  comers.length = 0
  const birds = runners && !runners.hidden ? runners.birds : []
  birds.forEach((bird, i) => {
    const place = inst.runners[i] ??= { x: 0, y: 0 }
    place.x = bird.x
    place.y = bird.ground
    comers.push(place)
  })
  if (!appleBug || !AppleBug.isOnSurface(appleBug)) return comers
  bug.x = appleBug.x
  bug.y = appleBug.surfaceY - BUG_UP
  comers.push(bug)
  return comers
}

/**
 * A bomb has burst.
 * @param {Object} inst - Dangers inst
 * @param {number} x - Where
 * @param {number} y
 * @param {number} now - The time (s)
 */
export function onBurst({ burst }, x, y, now) {
  burst.x = x
  burst.y = y
  burst.until = now + BURST_SEC
}
