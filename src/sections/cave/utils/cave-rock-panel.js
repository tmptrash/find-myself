import { CAVE_CFG } from '../cfg.js'
//
// The rocks' part of the layers panel (cave-layers.js): which back the cave
// has (a box: the rocks drawn by code, or the painted halls), a slider for
// each number of cfg `rocks`, and for each of its layers a row with its colour
// and how fast it goes with the camera (across, down). A change is told once
// it is let go, not on the way: the rocks are painted anew for it. A button
// puts everything back as designed. Only what differs from the design is
// kept — the layers' rows not past a change of how many there are.
//
const C = CAVE_CFG.rocks
const NUMBERS = [
  { key: 'seed', min: 1, max: 9999, step: 1 },
  { key: 'layerCount', min: 1, max: C.layers.length, step: 1 },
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
  { key: 'brightness', min: 0.5, max: 1.6, step: 0.02 },
  { key: 'contrast', min: 0.4, max: 1.8, step: 0.02 },
  { key: 'resolution', min: 0.5, max: 2, step: 0.25 }
]
const PARALLAX = { min: 0, max: 1, step: 0.01 }
const AXES = ['x', 'y']
const DIGITS = 2
const ROW_STYLE = 'display:flex;align-items:center;gap:6px;margin:1px 0'
const NAME_STYLE = 'flex:none;width:84px'
const SLIDER_STYLE = 'flex:1;min-width:0'
const FIELD_STYLE = 'flex:1;min-width:0;font:12px monospace'
const COLOR_STYLE = 'flex:none;width:28px;height:18px;padding:0;border:0'
const BUTTON_STYLE = 'font:12px monospace;cursor:pointer;padding:0 6px;margin:4px 0'

/**
 * Builds the rows into a part of the panel.
 * @param {Object} cfg
 * @param {HTMLElement} cfg.list - The part they go in
 * @param {{on: boolean, rocks: Object}|null} cfg.kept - As told last (null: as designed)
 * @param {(choice: {on: boolean, rocks: Object}) => void} cfg.onChange - Told the whole choice at every change
 * @returns {Object} Rock panel inst: the choice as it is now (on, rocks)
 */
export function create({ list, kept, onChange }) {
  const inst = { list, onChange, on: kept?.on ?? C.on, rocks: { ...kept?.rocks } }
  inst.rocks.layers?.length === C.layers.length || delete inst.rocks.layers
  addRows(inst)
  return inst
}
//
// Every row as the choice is now.
//
function addRows(inst) {
  const box = document.createElement('input')
  box.type = 'checkbox'
  box.checked = inst.on
  box.addEventListener('change', () => turn(inst, box.checked))
  const reset = document.createElement('button')
  reset.style.cssText = BUTTON_STYLE
  reset.textContent = 'as designed'
  reset.addEventListener('click', () => putBack(inst))
  inst.list.replaceChildren(
    rowOf('drawn by code', box),
    ...NUMBERS.map(number => numberRow(inst, number)),
    ...C.layers.map((_, n) => layerRow(inst, n)),
    reset
  )
}
function rowOf(text, ...parts) {
  const row = document.createElement('label')
  row.style.cssText = ROW_STYLE
  const name = document.createElement('span')
  name.style.cssText = NAME_STYLE
  name.textContent = text
  row.append(name, ...parts)
  return row
}
function numberRow(inst, { key, min, max, step }) {
  const slider = document.createElement('input')
  slider.type = 'range'
  Object.assign(slider, { min: String(min), max: String(max), step: String(step) })
  slider.style.cssText = SLIDER_STYLE
  slider.value = String(inst.rocks[key] ?? C[key])
  const value = document.createElement('span')
  value.textContent = shown(slider)
  slider.addEventListener('input', () => (value.textContent = shown(slider)))
  slider.addEventListener('change', () => setNumber(inst, key, Number(slider.value)))
  return rowOf(key, slider, value)
}
function shown(slider) {
  return String(Number(Number(slider.value).toFixed(DIGITS)))
}
//
// A layer's colour and its share of the camera's way.
//
function layerRow(inst, n) {
  const layer = (inst.rocks.layers ?? C.layers)[n]
  const color = document.createElement('input')
  color.type = 'color'
  color.style.cssText = COLOR_STYLE
  color.value = layer.color.toLowerCase()
  color.addEventListener('change', () => setLayer(inst, n, { color: color.value }))
  const fields = AXES.map((axis, i) => {
    const field = document.createElement('input')
    field.type = 'number'
    Object.assign(field, { min: String(PARALLAX.min), max: String(PARALLAX.max), step: String(PARALLAX.step), title: `parallax ${axis}` })
    field.style.cssText = FIELD_STYLE
    field.value = String(layer.parallax[i])
    return field
  })
  fields.forEach(field => field.addEventListener('change', () => setLayer(inst, n, { parallax: fields.map(share) })))
  return rowOf(`layer ${n + 1}`, color, ...fields)
}
function share(field) {
  return Math.max(PARALLAX.min, Math.min(PARALLAX.max, Number(field.value) || 0))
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
function turn(inst, on) {
  inst.on = on
  tell(inst)
}
function putBack(inst) {
  inst.on = C.on
  inst.rocks = {}
  addRows(inst)
  tell(inst)
}
function tell(inst) {
  inst.onChange({ on: inst.on, rocks: { ...inst.rocks } })
}
