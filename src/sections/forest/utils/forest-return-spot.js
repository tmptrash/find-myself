//
// Where the hero comes back after a death in the forest: as near as can be to where he died, but not where the same
// would be the end of him again. The ground is looked over every STEP px, leaving out what is shut (the lake, the anthill,
// the centipede's cave, the mushrooms); nowhere nearer to the centipede than FOE.far px if there is such a place, else as far from it
// as there is, yet no nearer than FOE.least before its head and FOE.behind behind its tail, for it goes its way: rather the next stretch then. A place before its head is taken only where it saves him FOE.ahead px of the way.
//
const STEP = 8
const FOE = { far: 240, least: 110, behind: 30, ahead: 220 }

/**
 * Finds the place.
 * @param {Object} cfg
 * @param {number} cfg.x - World X where he died
 * @param {Array<{x1: number, x2: number}>} cfg.runs - The stretches of ground he may come back on, the best first
 * @param {Array<{x1: number, x2: number}>} cfg.shut - Where he may not
 * @param {{x1: number, x2: number, dir: number}|null} cfg.foe - The centipede out on the ground: from end to end, the way it looks (-1 left, 1 right)
 * @returns {number|null} World X, null if all of it is shut
 */
export function find({ x, runs, shut, foe }) {
  let best = null
  for (const run of runs) {
    const spot = bestOf(placesOn(run, x, shut), x, foe)
    if (spot === null) continue
    if (!isTaken(foe, spot)) return spot
    if (best === null || gapTo(foe, spot) > gapTo(foe, best)) best = spot
  }
  return best
}

/**
 * Whether the centipede is too near to a place.
 * @param {{x1: number, x2: number, dir: number}|null} foe - As find()'s
 * @param {number} x - World X
 * @returns {boolean}
 */
export function isTaken(foe, x) {
  return gapTo(foe, x) < (isAhead(foe, x) ? FOE.least : FOE.behind)
}
//
// The free places of a stretch: where he died, its ends, every STEP px between them.
//
function placesOn({ x1, x2 }, x, shut) {
  const places = [Math.max(x1, Math.min(x2, x)), x2]
  for (let at = x1; at < x2; at += STEP) places.push(at)
  return x1 > x2 ? [] : places.filter(at => !shut.some(span => at > span.x1 && at < span.x2))
}
function bestOf(places, x, foe) {
  if (!places.length) return null
  const clear = places.filter(at => gapTo(foe, at) >= FOE.far)
  if (clear.length) return clear.reduce((best, at) => (costOf(at, x, foe) < costOf(best, x, foe) ? at : best))
  return places.reduce((best, at) => (gapTo(foe, at) > gapTo(foe, best) ? at : best))
}
function costOf(at, x, foe) {
  return Math.abs(at - x) + (isAhead(foe, at) ? FOE.ahead : 0)
}
function isAhead(foe, x) {
  return foe !== null && (x - (foe.x1 + foe.x2) / 2) * foe.dir > 0
}
function gapTo(foe, x) {
  return foe === null ? Infinity : Math.max(0, foe.x1 - x, x - foe.x2)
}
