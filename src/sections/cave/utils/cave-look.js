import { CAVE_CFG } from '../cfg.js'
import * as Backdrop from './cave-backdrop.js'
import * as Moss from './cave-moss.js'
import * as Terrain from './cave-terrain.js'
//
// Other looks of the soil and the background while the level runs, for the
// layers panel only (cave-soil-panel.js, cave-rock-panel.js): the soil is
// baked anew with other numbers — those of cfg `earth` are changed in their
// place, where its painters read them, and put back from a copy of the
// design taken before the first change — or with the look it had before
// (cfg-before.js, read in only when it is asked for).
//
const PARTS = ['detail', 'moss', 'roots', 'stones', 'soil']
const TONES = ['soilRoot', 'burrow']
const DEPTHS = ['near', 'middle', 'far']
const EDGE = ['strataAlpha', 'topsoilAlpha', 'crumbAlpha', 'pitAlpha', 'rimAlpha']
let designed = null
let wanted = null
let isBaking = false

/**
 * Bakes the soil with other numbers, the old one drawn till it is done;
 * asked again meanwhile, the last asked is baked next.
 * @param {Object} terrain - Terrain inst (cave-terrain.js)
 * @param {Object} numbers - `isBefore`: the look before; else how many times as strong each part is as designed (1 if not given): brightness, contrast, texture, grain, macro, medium, stones, roots, shadows, edge, moss
 * @returns {Promise<void>}
 */
export async function retuneSoil(terrain, numbers) {
  wanted = numbers
  if (isBaking) return
  isBaking = true
  while (wanted) {
    const mine = wanted
    wanted = null
    apply(mine, mine.isBefore ? await before() : null)
    await Terrain.rebake(terrain)
  }
  isBaking = false
}

/**
 * Paints the background with other numbers (Backdrop.retune), or as it was
 * before.
 * @param {Object} backdrop - Backdrop inst
 * @param {Object} numbers - Those of cfg `rocks` that are changed; `isBefore`: the look before
 * @returns {Promise<void>}
 */
export async function retuneBack(backdrop, numbers) {
  await Backdrop.retune(backdrop, numbers.isBefore ? (await before()).rocks : numbers)
}

async function before() {
  return (await import('../cfg-before.js')).CAVE_BEFORE
}
//
// The numbers put where the painters read them.
//
function apply(numbers, old) {
  designed ??= structuredClone({ earth: CAVE_CFG.earth, tones: CAVE_CFG.plantTones })
  const { earth, tones } = structuredClone(old ?? designed)
  const times = key => numbers[key] ?? 1
  earth.soil.brightness = times('brightness')
  earth.soil.contrast = times('contrast')
  earth.soil.texture *= times('texture')
  earth.soil.grain *= times('grain')
  earth.soil.macro = times('macro')
  earth.soil.medium = times('medium')
  earth.stones.density *= times('stones')
  earth.stones.ao *= times('shadows')
  earth.stones.packed *= times('shadows')
  earth.stones.contact *= times('shadows')
  DEPTHS.forEach(depth => {
    earth.roots[depth].alpha = Math.min(1, earth.roots[depth].alpha * times('roots'))
    earth.roots[depth].shade *= times('shadows')
  })
  EDGE.forEach(key => (earth.detail[key] = Math.min(1, earth.detail[key] * times('edge'))))
  earth.moss.bands.concat(earth.moss.fringe).forEach(band => (band.alpha = Math.min(1, band.alpha * times('moss'))))
  PARTS.forEach(part => Object.assign(CAVE_CFG.earth[part], earth[part]))
  TONES.forEach(tone => Object.assign(CAVE_CFG.plantTones[tone], tones[tone]))
  Moss.release()
}
