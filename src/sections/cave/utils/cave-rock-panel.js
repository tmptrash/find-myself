import { CAVE_CFG } from '../cfg.js'
import * as Row from '../../../utils/panel-row.js'
//
// The background's part of the layers panel (cave-layers.js): a slider for
// each number of cfg `rocks`, the haze's thickness and whether it drifts, and
// for each layer a row: whether it is drawn, its colour, its opacity and how
// fast it goes with the camera (across, down). The haze and the layers' boxes
// work at once (`live`); the rest once it is let go: the layers are painted
// anew for it. A button puts everything back as designed. Only what differs
// from the design is kept.
//
const C = CAVE_CFG.rocks
const NUMBERS = [
  { key: 'seed', min: 1, max: 9999, step: 1 },
  { key: 'density', min: 0.4, max: 2, step: 0.05 },
  { key: 'widthMin', min: 0.3, max: 2.5, step: 0.05 },
  { key: 'widthMax', min: 0.3, max: 2.5, step: 0.05 },
  { key: 'curvature', min: 0, max: 2.5, step: 0.05 },
  { key: 'irregularity', min: 0, max: 2, step: 0.05 },
  { key: 'roughness', min: 0, max: 2.5, step: 0.05 },
  { key: 'erosion', min: 0, max: 2.5, step: 0.05 },
  { key: 'shading', min: 0, max: 2, step: 0.05 },
  { key: 'fog', min: 0, max: 2, step: 0.05 },
  { key: 'perspective', min: 0, max: 3, step: 0.05 },
  { key: 'blur', min: 0, max: 3, step: 0.05 },
  { key: 'brightness', min: 0.5, max: 1.6, step: 0.02 },
  { key: 'contrast', min: 0.4, max: 1.8, step: 0.02 },
  { key: 'resolution', min: 0.5, max: 2, step: 0.25 }
]
const HAZE = [{ key: 'amount', min: 0, max: 4, step: 0.1, hasBox: true }, { key: 'moving', min: 0, max: 10, step: 0.5, hasBox: true }]
const FIELDS = [{ key: 'opacity', title: 'opacity' }, { key: 'parallax', axis: 0, title: 'parallax x' }, { key: 'parallax', axis: 1, title: 'parallax y' }]
const FIELD_STEP = 0.01
const FIELD_STYLE = 'flex:1;min-width:0;font:11px monospace'
const COLOR_STYLE = 'flex:none;width:22px;height:18px;padding:0;border:0'

/**
 * Builds the rows into a part of the panel.
 * @param {Object} cfg
 * @param {HTMLElement} cfg.list - The part they go in
 * @param {Object|null} cfg.kept - The numbers as told last (null: as designed)
 * @param {(rocks: Object) => void} cfg.onChange - Told every number that differs from the design, at each change
 * @param {(live: Object) => void} cfg.onLive - Told what needs no painting (Backdrop.setLive), at each change and once at the start
 * @returns {Object} Rock panel inst: `rocks` the changed numbers as they are now
 */
export function create({ list, kept, onChange, onLive }) {
  const inst = { list, onChange, onLive, rocks: { ...kept }, live: liveAsDesigned() }
  inst.rocks.layers?.length === C.layers.length || delete inst.rocks.layers
  addRows(inst)
  return inst
}
function liveAsDesigned() {
  return { hidden: C.layers.map(() => false), haze: { amount: C.haze.amount, moving: C.haze.moving } }
}
//
// Every row as the numbers are now.
//
function addRows(inst) {
  inst.list.replaceChildren(
    ...NUMBERS.map(number => Row.numberRow(number, inst.rocks[number.key] ?? C[number.key], C[number.key], value => setNumber(inst, number.key, value))),
    ...HAZE.map(number => Row.numberRow({ ...number, key: `haze ${number.key}` }, inst.live.haze[number.key], C.haze[number.key], value => setHaze(inst, number.key, value))),
    ...C.layers.map((_, n) => layerRow(inst, n)),
    Row.button('as designed', () => putBack(inst))
  )
  inst.onLive(inst.live)
}
function layerRow(inst, n) {
  const layer = (inst.rocks.layers ?? C.layers)[n]
  const color = document.createElement('input')
  color.type = 'color'
  color.style.cssText = COLOR_STYLE
  color.value = layer.color.toLowerCase()
  color.addEventListener('change', () => setLayer(inst, n, { color: color.value }))
  const box = Row.tick(!inst.live.hidden[n], isOn => setShown(inst, n, isOn))
  return Row.rowOf(`layer ${n + 1}`, box, color, ...FIELDS.map(field => fieldOf(inst, n, layer, field)))
}
//
// A layer's opacity or one of its shares of the camera's way.
//
function fieldOf(inst, n, layer, { key, axis, title }) {
  const field = document.createElement('input')
  field.type = 'number'
  Object.assign(field, { min: '0', max: '1', step: String(FIELD_STEP), title })
  field.style.cssText = FIELD_STYLE
  field.value = String(axis === undefined ? layer[key] : layer[key][axis])
  field.addEventListener('change', () => {
    const value = Math.max(0, Math.min(1, Number(field.value) || 0))
    const now = (inst.rocks.layers ?? C.layers)[n]
    setLayer(inst, n, { [key]: axis === undefined ? value : now[key].map((share, i) => (i === axis ? value : share)) })
  })
  return field
}
function setNumber(inst, key, value) {
  inst.rocks[key] = value
  value === C[key] && delete inst.rocks[key]
  tell(inst)
}
function setLayer(inst, n, change) {
  inst.rocks.layers = (inst.rocks.layers ?? C.layers).map((layer, i) => (i === n ? { ...layer, ...change } : layer))
  tell(inst)
}
function setShown(inst, n, isOn) {
  inst.live.hidden[n] = !isOn
  inst.onLive(inst.live)
}
function setHaze(inst, key, value) {
  inst.live.haze[key] = value
  inst.onLive(inst.live)
}
function putBack(inst) {
  inst.rocks = {}
  inst.live = liveAsDesigned()
  addRows(inst)
  tell(inst)
}
function tell(inst) {
  inst.onChange({ ...inst.rocks })
}
