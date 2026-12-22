//
// The rows of the layers panels (layers-panel.js) and of the cave's look
// groups (cave-rock-panel.js, cave-soil-panel.js): a name with a slider for a number — and a box that
// takes it to 0 and back where the thing it stands for can be left out. A
// change is told once the slider is let go: what it changes is painted anew.
//
// Every slider is as wide as any other: its value stands in a cell of one
// width (VALUE_STYLE), as x.x (DIGITS) — whole where that takes more than
// VALUE_CHARS characters —, and a row with no box keeps a box's room.
//
const DIGITS = 1
const NEGATIVE_ZERO = /^-(0\.0)$/
const VALUE_CHARS = 3
const ROW_STYLE = 'display:flex;align-items:center;gap:6px;margin:1px 0'
const NAME_STYLE = 'flex:none;width:84px'
const SLIDER_STYLE = 'flex:1;min-width:0'
const VALUE_STYLE = 'flex:none;width:4ch;text-align:right'
const HIDDEN = 'hidden'
const BUTTON_STYLE = 'font:12px monospace;cursor:pointer;padding:0 6px;margin:4px 0'

/**
 * A row: its name, then its parts.
 * @param {string} text - Name
 * @param {...HTMLElement} parts - What stands in it
 * @returns {HTMLElement}
 */
export function rowOf(text, ...parts) {
  const row = document.createElement('div')
  row.style.cssText = ROW_STYLE
  const name = document.createElement('span')
  name.style.cssText = NAME_STYLE
  name.textContent = text
  row.append(name, ...parts)
  return row
}

/**
 * A number's row.
 * @param {{key: string, min: number, max: number, step: number, hasBox: boolean|undefined}} number - What it sets
 * @param {number} value - What it is now
 * @param {number} usual - What it is as designed (its box ticked again puts it there)
 * @param {(value: number) => void} onChange - Told each new value
 * @returns {HTMLElement}
 */
export function numberRow({ key, min, max, step, hasBox }, value, usual, onChange) {
  const slider = document.createElement('input')
  slider.type = 'range'
  Object.assign(slider, { min: String(min), max: String(max), step: String(step) })
  slider.value = String(value)
  const shown = document.createElement('span')
  shown.textContent = textOf(slider.value)
  const box = hasBox ? tick(value > 0, isOn => {
    slider.value = String(isOn ? usual : 0)
    shown.textContent = textOf(slider.value)
    onChange(Number(slider.value))
  }) : null
  slider.addEventListener('input', () => (shown.textContent = textOf(slider.value)))
  slider.addEventListener('change', () => {
    box && (box.checked = Number(slider.value) > 0)
    onChange(Number(slider.value))
  })
  return sliderRow(key, box, slider, shown)
}

/**
 * A slider's row, the slider as wide as in any other.
 * @param {string} text - Name
 * @param {HTMLInputElement|null} box - Its tick box (null: none, its room left empty)
 * @param {HTMLInputElement} slider - The slider
 * @param {HTMLElement} shown - Where its value is written (textOf)
 * @returns {HTMLElement}
 */
export function sliderRow(text, box, slider, shown) {
  slider.style.cssText = SLIDER_STYLE
  shown.style.cssText = VALUE_STYLE
  return rowOf(text, box ?? noBox(), slider, shown)
}

/**
 * A slider's value as shown: x.x, or whole where that is too long (just
 * under nought it is nought).
 * @param {number|string} value - The value
 * @returns {string}
 */
export function textOf(value) {
  const text = Number(value).toFixed(DIGITS).replace(NEGATIVE_ZERO, '$1')
  return text.length > VALUE_CHARS ? Number(value).toFixed(0) : text
}

/**
 * A tick box.
 * @param {boolean} isOn - Ticked
 * @param {(isOn: boolean) => void} onChange - Told each change
 * @returns {HTMLInputElement}
 */
export function tick(isOn, onChange) {
  const box = document.createElement('input')
  box.type = 'checkbox'
  box.checked = isOn
  box.addEventListener('change', () => onChange(box.checked))
  return box
}

/**
 * A button.
 * @param {string} text - What it says
 * @param {() => void} onPress - Told each press
 * @returns {HTMLButtonElement}
 */
export function button(text, onPress) {
  const item = document.createElement('button')
  item.style.cssText = BUTTON_STYLE
  item.textContent = text
  item.addEventListener('click', onPress)
  return item
}
//
// An unseen box: the room one takes in a row.
//
function noBox() {
  const box = document.createElement('input')
  box.type = 'checkbox'
  box.disabled = true
  box.style.visibility = HIDDEN
  return box
}
