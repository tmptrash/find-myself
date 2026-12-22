import * as Row from '../../../utils/panel-row.js'
//
// The soil's part of the layers panel (cave-layers.js): how strong each part
// of its look is, 1 as designed, a box to leave it out. The soil is baked
// anew at each change (cave-look.js). Only what differs from the design is
// kept.
//
const USUAL = 1
const NUMBERS = [
  { key: 'brightness', min: 0.6, max: 1.6, step: 0.02 },
  { key: 'contrast', min: 0.4, max: 1.8, step: 0.02 },
  { key: 'texture', min: 0, max: 3, step: 0.05, hasBox: true },
  { key: 'grain', min: 0, max: 3, step: 0.05, hasBox: true },
  { key: 'macro', min: 0, max: 2.5, step: 0.05, hasBox: true },
  { key: 'medium', min: 0, max: 2.5, step: 0.05, hasBox: true },
  { key: 'stones', min: 0, max: 3, step: 0.05, hasBox: true },
  { key: 'roots', min: 0, max: 1.5, step: 0.05, hasBox: true },
  { key: 'shadows', min: 0, max: 2, step: 0.05, hasBox: true },
  { key: 'edge', min: 0, max: 2, step: 0.05, hasBox: true },
  { key: 'moss', min: 0, max: 1.2, step: 0.05, hasBox: true }
]

/**
 * Builds the rows into a part of the panel.
 * @param {Object} cfg
 * @param {HTMLElement} cfg.list - The part they go in
 * @param {Object|null} cfg.kept - The numbers as told last (null: as designed)
 * @param {(soil: Object) => void} cfg.onChange - Told every number that differs from the design, at each change
 * @returns {Object} Soil panel inst: `soil` the changed numbers as they are now
 */
export function create({ list, kept, onChange }) {
  const inst = { list, onChange, soil: { ...kept } }
  addRows(inst)
  return inst
}
function addRows(inst) {
  inst.list.replaceChildren(
    ...NUMBERS.map(number => Row.numberRow(number, inst.soil[number.key] ?? USUAL, USUAL, value => setNumber(inst, number.key, value))),
    Row.button('as designed', () => putBack(inst))
  )
}
function setNumber(inst, key, value) {
  inst.soil[key] = value
  value === USUAL && delete inst.soil[key]
  inst.onChange({ ...inst.soil })
}
function putBack(inst) {
  inst.soil = {}
  addRows(inst)
  inst.onChange({})
}
