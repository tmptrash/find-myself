import { getRGB } from '../../../utils/helper.js'
import * as NoMouse from '../../../utils/no-mouse.js'
import { CAVE_CFG } from '../cfg.js'
import * as Eco from './cave-eco.js'
//
// The layers panel (`?layers=1` in the URL): a see-through panel at the
// top left over the cave level, past its corner buttons and frame count — a box for
// each kind of animal and plant of the level that is drawn live (and for
// the surface the burrows' walkers' rays land on); the burrows' kinds with
// a field of how many there are (a new count makes or takes away animals
// at once, cave-eco.js setCount). Under them a list of every animal in
// the level: the one picked is watched — its state read out every
// READ_EVERY s (its own plain values, MAX_FIELDS of them at most), its
// needs (NEEDS: each 0 … its most) as sliders that set them as they are
// moved (it acts on them as it next thinks), and a ring round it in the
// world (MARK_R px, MARK_W thick). The list is read anew every LIST_EVERY
// s. The plants painted into the cave's rock (roots, hanging plants, the
// floors' grasses) are part of its picture and stay as they are. The game
// takes no mouse (no-mouse.js): the panel is let through, the cursor
// shown over it.
//
const URL_FLAG = 'layers'
const FLAG_ON = '1'
const READ_EVERY = 0.25
const LIST_EVERY = 1
const MAX_FIELDS = 28
const MARK_R = 26
const MARK_W = 2
const COUNT_MOST = 120
const SLIDER_STEP = 0.01
const DIGITS = 2
const HEX_RADIX = 16
const BYTE_MAX = 255
const BYTE_DIGITS = 2
const C = CAVE_CFG.layers

/**
 * What the panel can hide: every live-drawn kind of animal and plant, and
 * the rays' surface (the burrows' kinds keep cave-eco.js's names).
 */
export const LAYER = {
  HAGGY: 'haggy',
  RUNNERS: 'runners',
  APHID: Eco.KINDS.APHID,
  GLOW_APHID: Eco.KINDS.GLOW_APHID,
  WORM: Eco.KINDS.WORM,
  LOUSE: Eco.KINDS.LOUSE,
  NEWT: Eco.KINDS.NEWT,
  BLIND_NEWT: Eco.KINDS.BLIND_NEWT,
  FISH: 'fish',
  GIANT: 'giant',
  LURKER: 'lurker',
  STRIDERS: 'striders',
  FIREFLIES: 'fireflies',
  SWARM: 'swarm',
  FRONT_PLANTS: 'frontPlants',
  PADS: 'pads',
  TRUMPET: 'trumpet',
  ALGAE: 'algae',
  STALK_EYE: 'stalkEye',
  MUSHROOM: 'mushroom',
  RAY: 'ray'
}
const GROUPS = [
  {
    title: 'Animals',
    rows: [
      { key: LAYER.HAGGY, label: 'climber' },
      { key: LAYER.RUNNERS, label: 'runners' },
      { key: LAYER.APHID, label: 'aphids', count: true },
      { key: LAYER.GLOW_APHID, label: 'glowing aphids', count: true },
      { key: LAYER.WORM, label: 'worms', count: true },
      { key: LAYER.LOUSE, label: 'woodlice', count: true },
      { key: LAYER.NEWT, label: 'newts', count: true },
      { key: LAYER.BLIND_NEWT, label: 'blind newts', count: true },
      { key: LAYER.FISH, label: 'fish' },
      { key: LAYER.GIANT, label: 'lake giant' },
      { key: LAYER.LURKER, label: 'lurker' },
      { key: LAYER.STRIDERS, label: 'striders' },
      { key: LAYER.FIREFLIES, label: 'fireflies' },
      { key: LAYER.SWARM, label: 'swarm' }
    ]
  },
  {
    title: 'Plants',
    rows: [
      { key: LAYER.FRONT_PLANTS, label: 'front plants' },
      { key: LAYER.PADS, label: 'lily pads' },
      { key: LAYER.TRUMPET, label: 'trumpet' },
      { key: LAYER.ALGAE, label: 'algae' },
      { key: LAYER.STALK_EYE, label: 'stalk eye' },
      { key: LAYER.MUSHROOM, label: 'mushroom' }
    ]
  },
  {
    title: 'Debug',
    rows: [
      { key: LAYER.RAY, label: 'ground rays (red line)' }
    ]
  }
]
const ECO_KEYS = [LAYER.APHID, LAYER.GLOW_APHID, LAYER.WORM, LAYER.LOUSE, LAYER.NEWT, LAYER.BLIND_NEWT, LAYER.RAY]
const NEEDS = [{ key: 'hunger', most: 1 }, { key: 'energy', most: 1 }, { key: 'fear', most: 4 }]
const NONE = -1
const NO_PICK = '—'
const PANEL_STYLE = `position:fixed;left:120px;top:8px;z-index:99998;width:250px;max-height:calc(100vh - 16px);overflow-y:auto;padding:8px 10px;border-radius:6px;font:12px monospace;color:${C.text};background:${C.panel}${alphaHex(C.panelAlpha)};user-select:none;cursor:default`
const TITLE_STYLE = 'margin:6px 0 2px;font-weight:bold'
const ROW_STYLE = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin:1px 0'
const COUNT_STYLE = 'width:48px;font:12px monospace'
const SELECT_STYLE = 'width:100%;font:12px monospace;margin:4px 0'
const READOUT_STYLE = 'white-space:pre;margin:4px 0;line-height:1.25'
const SLIDER_STYLE = 'flex:1'
const NAME_STYLE = 'flex:1'
const SHOWN = 'flex'
const GONE = 'none'

/**
 * Creates the panel when the URL asks for it (`?layers=1`).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.level - The cave level (its eco, haggy, runners, front, stalkEye)
 * @param {() => void} cfg.onLines - Called once the woodlice are more or fewer (the hero's standing lines change)
 * @returns {Object|null} Panel inst, null when the URL does not ask for it
 */
export function create(cfg) {
  if (new URLSearchParams(window.location.search).get(URL_FLAG) !== FLAG_ON) return null
  const root = document.createElement('div')
  root.style.cssText = PANEL_STYLE
  const inst = {
    k: cfg.k,
    level: cfg.level,
    onLines: cfg.onLines,
    root,
    hidden: {},
    counts: {},
    select: null,
    readout: null,
    sliders: [],
    entries: [],
    listKey: '',
    watched: null,
    readIn: 0,
    listIn: 0,
    mark: getRGB(cfg.k, C.marker),
    letGo: NoMouse.allow(root)
  }
  GROUPS.forEach(group => addGroup(inst, group))
  addWatch(inst)
  root.addEventListener('keydown', stopKey)
  document.body.appendChild(root)
  return inst
}

/**
 * Whether a layer is shown (always, with no panel).
 * @param {Object|null} inst - Panel inst
 * @param {string} key - LAYER
 * @returns {boolean}
 */
export function shows(inst, key) {
  return !inst || !inst.hidden[key]
}

/**
 * Keeps the panel current: the counts and the list of animals now and
 * then, the watched animal's readout and sliders more often.
 * @param {Object|null} inst - Panel inst
 */
export function onUpdate(inst) {
  if (!inst) return
  const dt = inst.k.dt()
  inst.listIn -= dt
  inst.readIn -= dt
  inst.listIn <= 0 && refreshList(inst)
  inst.readIn <= 0 && readWatched(inst)
}

/**
 * Draws the ring round the watched animal (in world space).
 * @param {Object|null} inst - Panel inst
 */
export function onDraw(inst) {
  const at = inst && inst.watched ? spotOf(inst.watched.animal) : null
  if (!at) return
  inst.k.drawCircle({ pos: inst.k.vec2(at.x, at.y), radius: MARK_R, fill: false, outline: { width: MARK_W, color: inst.mark } })
}

/**
 * Takes the panel off the page (the scene left, or its engine gone).
 * @param {Object|null} inst - Panel inst
 */
export function destroy(inst) {
  if (!inst) return
  inst.root.removeEventListener('keydown', stopKey)
  inst.letGo()
  inst.root.remove()
  inst.watched = null
  inst.entries.length = 0
}
//
// One group of boxes under its title.
//
function addGroup(inst, group) {
  const title = document.createElement('div')
  title.style.cssText = TITLE_STYLE
  title.textContent = group.title
  inst.root.appendChild(title)
  group.rows.forEach(row => addRow(inst, row))
}
//
// A layer's box, shown as it is now (the rays' surface as cave-eco.js
// has it), and — for a burrows' kind — its count field.
//
function addRow(inst, row) {
  const line = document.createElement('label')
  line.style.cssText = ROW_STYLE
  const box = document.createElement('input')
  box.type = 'checkbox'
  box.checked = row.key === LAYER.RAY ? inst.level.eco.shown.ray : true
  inst.hidden[row.key] = !box.checked
  box.addEventListener('change', () => flip(inst, row.key, box.checked))
  const name = document.createElement('span')
  name.textContent = row.label
  name.style.cssText = NAME_STYLE
  line.append(box, name)
  row.count && line.appendChild(countField(inst, row.key))
  inst.root.appendChild(line)
}
function countField(inst, key) {
  const field = document.createElement('input')
  field.type = 'number'
  field.min = '0'
  field.max = String(COUNT_MOST)
  field.style.cssText = COUNT_STYLE
  field.value = String(Eco.count(inst.level.eco, key))
  field.addEventListener('change', () => setCount(inst, key, field))
  inst.counts[key] = field
  return field
}
//
// A box ticked or not: the layer shown or hidden — the burrows' kinds and
// the rays' surface by cave-eco.js, the front plants and the stalk eye by
// their own modules, the rest by the level as it draws (shows).
//
function flip(inst, key, on) {
  inst.hidden[key] = !on
  const level = inst.level
  ECO_KEYS.includes(key) && Eco.setShown(level.eco, key, on)
  key === LAYER.FRONT_PLANTS && (level.front.plants = on)
  key === LAYER.STALK_EYE && (level.stalkEye.hidden = !on)
}
function setCount(inst, key, field) {
  const n = Math.max(0, Math.min(COUNT_MOST, Math.round(Number(field.value) || 0)))
  Eco.setCount(inst.level.eco, key, n)
  field.value = String(Eco.count(inst.level.eco, key))
  key === LAYER.LOUSE && inst.onLines()
  refreshList(inst)
}
//
// The watch: the list of animals, the readout, a slider per need.
//
function addWatch(inst) {
  const title = document.createElement('div')
  title.style.cssText = TITLE_STYLE
  title.textContent = 'Watch'
  const select = document.createElement('select')
  select.style.cssText = SELECT_STYLE
  select.addEventListener('change', () => pick(inst, Number(select.value)))
  const readout = document.createElement('div')
  readout.style.cssText = READOUT_STYLE
  inst.select = select
  inst.readout = readout
  inst.root.append(title, select)
  NEEDS.forEach(need => addSlider(inst, need))
  inst.root.appendChild(readout)
}
function addSlider(inst, need) {
  const line = document.createElement('label')
  line.style.cssText = ROW_STYLE
  const name = document.createElement('span')
  name.textContent = need.key
  const slider = document.createElement('input')
  slider.type = 'range'
  slider.min = '0'
  slider.max = String(need.most)
  slider.step = String(SLIDER_STEP)
  slider.style.cssText = SLIDER_STYLE
  const value = document.createElement('span')
  slider.addEventListener('input', () => setNeed(inst, need.key, slider, value))
  line.append(name, slider, value)
  line.style.display = GONE
  inst.root.appendChild(line)
  inst.sliders.push({ need, line, slider, value })
}
//
// A need set by its slider on the watched animal.
//
function setNeed(inst, key, slider, value) {
  const animal = inst.watched?.animal
  if (!animal || typeof animal[key] !== 'number') return
  animal[key] = Number(slider.value)
  value.textContent = animal[key].toFixed(DIGITS)
}
//
// Every animal of the level as a list entry (its name and the animal),
// the list rebuilt when that changes — the one watched kept while it
// lives; the count fields brought up to date (not one being typed in).
//
function refreshList(inst) {
  inst.listIn = LIST_EVERY
  const level = inst.level
  const eco = level.eco
  const entries = [{ name: 'climber', animal: level.haggy }]
  level.runners.forEach((runner, i) => entries.push({ name: `runner ${i + 1}`, animal: runner }))
  eco.newts.forEach((newt, i) => entries.push({ name: `${newt.blind ? 'blind newt' : 'newt'} ${i + 1}`, animal: newt }))
  eco.lice.forEach((louse, i) => entries.push({ name: `woodlouse ${i + 1}`, animal: louse }))
  eco.worms.forEach((worm, i) => entries.push({ name: `worm ${i + 1}`, animal: worm }))
  eco.aphids.forEach((aphid, i) => entries.push({ name: `aphid ${i + 1}`, animal: aphid }))
  Object.entries(inst.counts).forEach(([key, field]) => document.activeElement === field || (field.value = String(Eco.count(eco, key))))
  const listKey = entries.map(entry => entry.name).join('|')
  if (listKey === inst.listKey) return
  inst.listKey = listKey
  inst.entries = entries
  const watched = inst.watched?.animal
  inst.select.replaceChildren(option(NO_PICK, NONE), ...entries.map((entry, i) => option(entry.name, i)))
  const at = entries.findIndex(entry => entry.animal === watched)
  inst.select.value = String(at)
  pick(inst, at)
}
function option(name, value) {
  const el = document.createElement('option')
  el.textContent = name
  el.value = String(value)
  return el
}
//
// The animal picked in the list is watched (none: NONE).
//
function pick(inst, at) {
  inst.watched = at === NONE ? null : inst.entries[at] ?? null
  inst.sliders.forEach(s => (s.line.style.display = inst.watched && typeof inst.watched.animal[s.need.key] === 'number' ? SHOWN : GONE))
  readWatched(inst)
}
//
// The watched animal's own plain values, one a line, and its needs'
// sliders where they are (not one being dragged).
//
function readWatched(inst) {
  inst.readIn = READ_EVERY
  const animal = inst.watched?.animal
  if (!animal) {
    inst.readout.textContent = ''
    return
  }
  const lines = []
  for (const [key, value] of Object.entries(animal)) {
    if (lines.length >= MAX_FIELDS) break
    const text = plainOf(value)
    text === null || lines.push(`${key}: ${text}`)
  }
  inst.readout.textContent = lines.join('\n')
  inst.sliders.forEach(s => syncSlider(s, animal))
}
function syncSlider(s, animal) {
  if (document.activeElement === s.slider || typeof animal[s.need.key] !== 'number') return
  s.slider.value = String(animal[s.need.key])
  s.value.textContent = animal[s.need.key].toFixed(DIGITS)
}
//
// A value as the readout shows it: numbers rounded, words and yes/no as
// they are, anything else (lists, objects, functions) left out.
//
function plainOf(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value.toFixed(DIGITS).replace(/\.?0+$/, '') : String(value)
  if (typeof value === 'string' || typeof value === 'boolean') return String(value)
  return null
}
//
// Where an animal is in the world: the climber's head, a runner's place,
// a burrows' animal's own x, y.
//
function spotOf(animal) {
  if (animal.body) return animal.body
  if (animal.pos) return animal.pos
  return typeof animal.x === 'number' ? animal : null
}
//
// Keys typed into the panel stay in it (the level does not run the hero
// with them).
//
function stopKey(e) {
  e.stopPropagation()
}
function alphaHex(alpha) {
  return Math.round(alpha * BYTE_MAX).toString(HEX_RADIX).padStart(BYTE_DIGITS, '0')
}
