//
// The hero wading into the lake off its right bank: the bank's bed bears him down till the water is up to his waist
// (WAIST px over his feet); there he slips and drowns (level0.js startDrowning). In the water he goes the slower the
// deeper he is in it, down to PACE.deep of his run, and breaks its surface as he comes in and every STEP px he goes
// (WAVE: how hard, Lake.disturb). The bed goes on bearing him PAST px into the deep: ending right where he slips, it threw
// him up to the ground's level as he did.
//
const WAIST = 32
const PAST = 40
const LOOK_STEP = 1
const PACE = { shallow: 1, deep: 0.5 }
const STEP = 26
const WET_FROM = 3
const WAVE = { enter: 0.5, land: 1, step: 0.28 }

/**
 * Finds how far into the lake he can wade.
 * @param {Object} cfg
 * @param {number} cfg.x1 - World X of the lake's left end
 * @param {number} cfg.x2 - World X of the water's edge at the bank
 * @param {number} cfg.surfaceY - The water's Y at rest
 * @param {(x: number) => number} cfg.bedAt - World Y his feet stand at on the bed under a world X
 * @returns {{x2: number, deepX: number, surfaceY: number, bedAt: Function, isWet: boolean, x: number, gone: number}} Wade inst (deepX: where the water is up to his waist)
 */
export function create({ x1, x2, surfaceY, bedAt }) {
  let deepX = x2
  while (deepX > x1 && bedAt(deepX) - surfaceY < WAIST) deepX -= LOOK_STEP
  return { x2, deepX, surfaceY, bedAt, isWet: false, x: 0, gone: 0 }
}

/**
 * The bed bearing him in the shallows.
 * @param {Object} inst - Wade inst
 * @param {number} x - World X
 * @returns {number|null} World Y of it; null: on the land or over the deep
 */
export function bedY(inst, x) {
  return x < inst.deepX - PAST || x > inst.x2 ? null : inst.bedAt(x)
}

/**
 * Whether feet are under the water in the shallows.
 * @param {Object} inst - Wade inst
 * @param {number} x - World X
 * @param {number} footY - Their world Y
 * @returns {boolean}
 */
export function isWading(inst, x, footY) {
  return x >= inst.deepX && x <= inst.x2 && footY > inst.surfaceY + WET_FROM
}

/**
 * How much of his pace the water leaves him.
 * @param {Object} inst - Wade inst
 * @param {number} footY - His feet's world Y
 * @returns {number} 0 … 1
 */
export function paceAt(inst, footY) {
  if (!inst.isWet) return PACE.shallow
  return PACE.shallow + (PACE.deep - PACE.shallow) * Math.min(1, (footY - inst.surfaceY) / WAIST)
}

/**
 * Follows him through the water, every frame he is his own master.
 * @param {Object} inst - Wade inst
 * @param {number} x - His world X
 * @param {number} footY - His feet's world Y
 * @param {boolean} isFalling - He comes down from a jump
 * @returns {number} How hard he breaks the surface this frame (0: he does not)
 */
export function onUpdate(inst, x, footY, isFalling) {
  const wasWet = inst.isWet
  inst.isWet = isWading(inst, x, footY)
  if (!inst.isWet) return 0
  inst.gone = wasWet ? inst.gone + Math.abs(x - inst.x) : 0
  inst.x = x
  if (!wasWet) return isFalling ? WAVE.land : WAVE.enter
  if (inst.gone < STEP) return 0
  inst.gone = 0
  return WAVE.step
}
