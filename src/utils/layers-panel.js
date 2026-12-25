import * as Halo from './halo.js'
import { getRGB } from './helper.js'
import * as NoMouse from './no-mouse.js'
import * as Row from './panel-row.js'
import { get, set } from './progress.js'
//
// The layers panel of a level (`?layers=1` in the URL, or a tap with
// TOGGLE_TOUCHES fingers: a phone's Home Screen app takes no URL — it opens
// the panel there and then, or closes it, every layer it hid shown again as
// with no panel, its boxes kept for the next time; remembered under the
// spec's `touchKey` for the level's next start): a see-through panel flush in
// the top left corner over the level (as the perf readout sits in the top
// right one). What stands in it is the section's own (its spec: the cave's in
// cave-layers.js, the forest's in forest-layers.js); this is the panel
// itself:
// - Layers: a box for each layer in groups (`groups`), some with a field of
//   how many there are; two buttons over them tick or untick every box at
//   once (ALL_ON, ALL_OFF) but the ones apart (`apart`: lines drawn for
//   laying the level out, last of all); boxes of their own put the hero
//   somewhere (`spots`: ticking one unticks the others). At the top of the
//   last group (Debug) stands which of the things that wink at the hero has
//   its turn now and which comes after it (TURN_NAME; halo.js turnOf),
//   `now -> next`, by the names the section gives them (`things`), read anew
//   every READ_EVERY s.
// - Watch: a list of the hero and the level's animals; the one picked is
//   watched — its state read out every READ_EVERY s (its own plain values,
//   MAX_FIELDS of them at most), its needs (`needs`: each 0 … its most) as
//   sliders that set them as they are moved, a list of its moods where it
//   has them (`mood`), and its skeleton drawn over it in the world: BONE_W px
//   thick, every bend point a dot JOINT_R px round — where it has none, a
//   ring MARK_R px round. The list is read anew every LIST_EVERY s.
// Every part and group stands under its own title bar — the title, a leader
// of dots (LEADER_DOTS, cut off where the bar ends) and a button at the right
// that folds it away or opens it again (FOLD: what it says open, folded).
// The game takes no mouse (no-mouse.js): the panel is let through, the
// cursor shown over it. Which boxes are ticked and which parts are folded
// are kept between loads (`savedKey`), written only when one of them changes.
// A need's slider follows the watched animal but while it is held down (a
// slider keeps the focus after it is let go: that is no hold), a mood's list
// but while it is open.
//
const URL_FLAG = 'layers'
//
// The tap that opens the panel: TOGGLE_TOUCHES fingers down together, all
// landed within GATHER_MS of each other. A finger held longer (on a run
// button, a resting palm) is not one of them: counted, it made two more
// fingers enough, and three that landed at once too many. From the second
// finger of a tap on, the browser's own gestures are refused (the
// listeners are not passive).
//
const TOGGLE_TOUCHES = 3
const GATHER_MS = 1000
const REFUSE_TOUCHES = 2
const TOUCH_EVENTS = { start: 'touchstart', end: 'touchend', cancel: 'touchcancel' }
const TOUCH_OPTS = { capture: true, passive: false }
const FLAG_ON = '1'
const READ_EVERY = 0.25
const LIST_EVERY = 1
const MAX_FIELDS = 28
const MARK_R = 26
const MARK_W = 2
const BONE_W = 1.5
const JOINT_R = 1.6
const LEG_PTS = 3
//
// The hero's skeleton (watched): his spine from HERO_HEAD px over his
// middle down to the middle between his hips, on to each hip, and each
// leg hip to knee to foot (his legs as they stand or run now).
//
const HERO_HEAD = 22
const SPINE_PTS = 3
const HERO_LEG_PTS = 4
const FOLD = ['−', '+']
const FOLD_KEY = { LAYERS: 'layers', WATCH: 'watch', GROUP: 'group.' }
const LEADER_DOTS = 80
const ALL_ON = 'check all'
const ALL_OFF = 'uncheck all'
const SLIDER_STEP = 0.01
const DIGITS = 2
const HEX_RADIX = 16
const BYTE_MAX = 255
const BYTE_DIGITS = 2
const NONE = -1
const NO_PICK = '—'
const TURN_NAME = 'highlight'
const TURN_ARROW = ' -> '
//
// The panel stands PANEL_TOP CSS px down: the row over it is the FPS
// readout's (fps-readout.js).
//
const PANEL_TOP = 32
const PANEL_STYLE = `position:fixed;left:4px;top:${PANEL_TOP}px;z-index:99998;width:210px;max-height:calc(100vh - ${PANEL_TOP + 4}px);overflow-y:auto;padding:8px 10px;border-radius:6px;font:12px monospace;user-select:none;cursor:default`
const ROW_STYLE = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin:1px 0'
const COUNT_STYLE = 'flex:none;width:48px;font:12px monospace'
const SELECT_STYLE = 'width:100%;font:12px monospace;margin:4px 0'
const MOOD_STYLE = 'flex:1;font:12px monospace'
const DEFAULT_STYLE = 'flex:none;width:28px;text-align:left;opacity:0.6;font:11px monospace'
const READOUT_STYLE = 'white-space:pre;margin:4px 0;line-height:1.25'
const NAME_STYLE = 'flex:1'
const BAR_STYLE = 'display:flex;align-items:center;gap:6px'
const HEAD_STYLE = 'display:flex;align-items:baseline;gap:4px;margin:4px 0 2px'
const HEAD_TITLE_STYLE = 'font-weight:bold'
const LEADER_STYLE = 'flex:1;min-width:0;overflow:hidden;white-space:nowrap;opacity:0.55'
const BUTTON_STYLE = 'font:12px monospace;cursor:pointer;padding:0 6px'
const SHOWN = 'flex'
//
// Marks the panel as the one in the top left corner: the FPS readout
// (fps-readout.js) stands right of it while it is open.
//
const LEFT_PANEL = 'data-left-panel'
const GONE = 'none'

/**
 * Creates the panel when the URL asks for it (`?layers=1`) or it was
 * opened by touch (toggle) and not closed since.
 * @param {Object} spec - What stands in the panel (the section's own)
 * @param {string} spec.savedKey - localStorage key of the boxes and folds
 * @param {string} spec.touchKey - localStorage key of "opened by touch"
 * @param {{text: string, panel: string, panelAlpha: number, marker: string, joint: string}} spec.colors - Its colours
 * @param {Array<{title: string, rows: Array<{key: string, label: string, count?: boolean, off?: boolean}>}>} spec.groups - The boxes (`count`: with a field of how many; `off`: unticked at first)
 * @param {Array<Object>} spec.apart - Boxes last of all in the last group, left alone by the two buttons
 * @param {Object<string, string>} spec.things - The names of what winks at the hero (halo.js), by what the level calls it
 * @param {Array<{key: string, label: string}>} spec.spots - The places the hero's boxes put him at
 * @param {Array<{label: string, onPress: (inst: Object) => void}>} [spec.buttons] - Buttons of the section's own under those
 * @param {Array<{name: string, group: string, one?: boolean}>} spec.types - The watch list's kinds in their order (`one`: there is only one, not numbered)
 * @param {Array<{key: string, most: number}>} spec.needs - The watched animal's needs with a slider
 * @param {(inst: Object) => Array<{type: number, animal: Object}>} spec.entriesOf - The animals now shown (`type`: index in types)
 * @param {(inst: Object, key: string, on: boolean) => void} spec.onShow - A layer shown or hidden
 * @param {(inst: Object, row: Object, kept: boolean|undefined) => boolean} [spec.tickOf] - Whether a box starts ticked
 * @param {{of: Function, set: Function, usual: Function}} [spec.counts] - The count fields: how many now (inst, key), a new number (inst, key, n), the number as designed (inst, key)
 * @param {{values: Array<{value: string, label: string}>, isFor: Function, set: Function}} [spec.mood] - A mood list: its moods, whether the animal has it (inst, animal), a new one picked (inst, value)
 * @param {(inst: Object) => void} [spec.addMore] - Adds the section's own parts under the groups (addPart)
 * @param {(inst: Object) => void} [spec.onDraw] - Draws the section's own lines in the world
 * @param {(inst: Object, animal: Object) => number} [spec.drawBones] - Draws an animal's skeleton (drawChain, drawSpine, drawLeg); how much of it it drew
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.level - The level
 * @param {() => void} cfg.onLines - Called once what the hero may stand on changes
 * @param {(spot: string, on: boolean) => void} cfg.onPlace - One of the hero's boxes ticked (put him there) or unticked (put him at its other place)
 * @returns {Object|null} Panel inst (`cfg`: all that was given), null when neither asks for it
 */
export function create(spec, cfg) {
  if (new URLSearchParams(window.location.search).get(URL_FLAG) !== FLAG_ON && !get(spec.touchKey, false)) return null
  return open(spec, cfg)
}

/**
 * Opens the panel, or closes it: every layer it hid shown again (the ones
 * apart taken away), as with no panel, its boxes kept as they were for the
 * next time it opens. Remembered for the level's next start.
 * @param {Object} spec - As create's
 * @param {Object|null} inst - Panel inst (null: none is open)
 * @param {Object} cfg - As create's
 * @returns {Object|null} The panel open now, or null
 */
export function toggle(spec, inst, cfg) {
  set(spec.touchKey, !inst)
  if (!inst) return open(spec, cfg)
  Object.keys(inst.ticks).forEach(key => show(inst, key, !isApart(inst, key)))
  inst.cfg.onLines()
  destroy(inst)
  return null
}

/**
 * Listens for a tap with TOGGLE_TOUCHES fingers anywhere on the page (see
 * GATHER_MS): once a tap, however long its fingers stay down.
 * @param {() => void} onTap - Called on each
 * @returns {() => void} Stops listening
 */
export function onToggleTap(onTap) {
  const tap = { onTap, landed: new Map(), used: new Set() }
  const listeners = [
    [TOUCH_EVENTS.start, e => onFingerDown(tap, e)],
    [TOUCH_EVENTS.end, e => onFingerUp(tap, e)],
    [TOUCH_EVENTS.cancel, e => onFingerCancel(tap, e)]
  ]
  listeners.forEach(([type, listener]) => window.addEventListener(type, listener, TOUCH_OPTS))
  return () => listeners.forEach(([type, listener]) => window.removeEventListener(type, listener, TOUCH_OPTS))
}

/**
 * Whether a layer is shown (always, with no panel).
 * @param {Object|null} inst - Panel inst
 * @param {string} key - The layer
 * @returns {boolean}
 */
export function shows(inst, key) {
  return !inst || !inst.hidden[key]
}

/**
 * Whether a debug layer is drawn: only with the panel, its box ticked.
 * @param {Object|null} inst - Panel inst
 * @param {string} key - The layer
 * @returns {boolean}
 */
export function isOn(inst, key) {
  return Boolean(inst) && !inst.hidden[key]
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
  if (inst.readIn > 0) return
  readTurn(inst)
  readWatched(inst)
}

/**
 * Draws the section's own lines and the skeleton (or the ring) of the
 * watched animal (in world space).
 * @param {Object|null} inst - Panel inst
 */
export function onDraw(inst) {
  if (!inst) return
  inst.spec.onDraw?.(inst)
  const animal = inst.watched?.animal
  if (!animal) return
  if (animal.character) {
    drawHero(inst, animal)
    return
  }
  const drawn = inst.spec.drawBones?.(inst, animal) ?? 0
  const at = spotOf(animal)
  drawn || !at || inst.k.drawCircle({ pos: inst.k.vec2(at.x, at.y), radius: MARK_R, fill: false, outline: { width: MARK_W, color: inst.mark } })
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

/**
 * Adds a part of the panel under a title bar with a fold button.
 * @param {Object} inst - Panel inst
 * @param {string} text - Its title
 * @param {HTMLElement} part - The part itself
 * @param {string} key - What its fold is kept under
 * @param {HTMLElement} [parent] - Where it goes (the panel itself)
 */
export function addPart(inst, text, part, key, parent = inst.root) {
  const bar = document.createElement('div')
  bar.style.cssText = HEAD_STYLE
  const title = document.createElement('span')
  title.style.cssText = HEAD_TITLE_STYLE
  title.textContent = text
  const leader = document.createElement('span')
  leader.style.cssText = LEADER_STYLE
  leader.textContent = '.'.repeat(LEADER_DOTS)
  const el = button(FOLD[0])
  el.addEventListener('click', () => foldSaved(inst, key, part, el, FOLD))
  bar.append(title, leader, el)
  parent.append(bar, part)
  inst.saved.folds?.[key] && fold(part, el, FOLD)
}

/**
 * Keeps what is kept between loads: every box's tick, the folds and
 * whatever the section put into inst.saved.
 * @param {Object} inst - Panel inst
 */
export function save(inst) {
  inst.saved.shown = Object.fromEntries(Object.entries(inst.ticks).map(([key, box]) => [key, box.checked]))
  set(inst.spec.savedKey, inst.saved)
}

/**
 * An animal's back as a line through its points, a dot on each.
 * @param {Object} inst - Panel inst
 * @param {ArrayLike<number>|undefined} xs - World xs
 * @param {ArrayLike<number>|undefined} ys - World ys
 * @returns {number} 1, or 0 when it has no such points
 */
export function drawChain(inst, xs, ys) {
  if (!xs || !ys || xs.length < 2) return 0
  const pts = poolOf(inst, xs.length)
  for (let i = 0; i < xs.length; i++) pts[i].set(xs[i], ys[i])
  return drawBones(inst, pts)
}

/**
 * The same through points of their own.
 * @param {Object} inst - Panel inst
 * @param {Array<{x: number, y: number}>|undefined} spine - World points
 * @returns {number} 1, or 0 when there are none
 */
export function drawSpine(inst, spine) {
  if (!spine || spine.length < 2) return 0
  const pts = poolOf(inst, spine.length)
  for (let i = 0; i < spine.length; i++) pts[i].set(spine[i].x, spine[i].y)
  return drawBones(inst, pts)
}

/**
 * A set of legs as bones hip to knee to foot.
 * @param {Object} inst - Panel inst
 * @param {{hx: number[], hy: number[], kx: number[], ky: number[], fx: number[], fy: number[]}|undefined} legs - World points
 * @returns {number} 1, or 0 when these are no legs
 */
export function drawLeg(inst, legs) {
  if (!legs || !legs.hx || !legs.kx || !legs.fx) return 0
  const pts = poolOf(inst, LEG_PTS)
  for (let i = 0; i < legs.hx.length; i++) {
    pts[0].set(legs.hx[i], legs.hy[i])
    pts[1].set(legs.kx[i], legs.ky[i])
    pts[2].set(legs.fx[i], legs.fy[i])
    drawBones(inst, pts)
  }
  return 1
}
//
// A finger (or several) down: those landed within GATHER_MS and still on
// the screen are counted — and those the system took away in that time
// (see onFingerCancel). Enough of them, none part of a tap already told,
// make a tap. The fingers on the screen are read off e.touches rather than
// trusted to be told as they lift: a finger on the panel as it is taken
// away sends its touchend to a node no longer in the page.
//
function onFingerDown(tap, e) {
  const down = new Set(Array.from(e.touches, touch => touch.identifier))
  for (const [id, finger] of tap.landed) {
    const old = e.timeStamp - finger.at > GATHER_MS
    if (old || (!finger.taken && !down.has(id))) tap.landed.delete(id)
  }
  for (const id of tap.used) down.has(id) || tap.used.delete(id)
  Array.from(e.changedTouches).forEach(touch => {
    tap.used.delete(touch.identifier)
    tap.landed.set(touch.identifier, { at: e.timeStamp, taken: false })
  })
  tap.landed.size >= REFUSE_TOUCHES && e.cancelable && e.preventDefault()
  if (tap.landed.size < TOGGLE_TOUCHES || tap.used.size > 0) return
  tap.used = new Set(tap.landed.keys())
  tap.landed.clear()
  tap.onTap()
}
//
// A finger lifted is no part of a tap any more.
//
function onFingerUp(tap, e) {
  Array.from(e.changedTouches).forEach(touch => {
    tap.landed.delete(touch.identifier)
    tap.used.delete(touch.identifier)
  })
}
//
// A finger the system took for a gesture of its own (touchcancel) still
// counts for GATHER_MS: the fingers that landed before the one that made
// the system act would otherwise be lost to the tap.
//
function onFingerCancel(tap, e) {
  Array.from(e.changedTouches).forEach(touch => {
    const finger = tap.landed.get(touch.identifier)
    finger && (finger.taken = true)
    tap.used.delete(touch.identifier)
  })
}
//
// A part folded or opened by its button, and kept so.
//
function foldSaved(inst, key, part, el, words) {
  fold(part, el, words)
  inst.saved.folds ??= {}
  inst.saved.folds[key] = part.style.display === GONE
  save(inst)
}
//
// The buttons that tick or untick every box (but the ones apart).
//
function addAll(inst) {
  const bar = document.createElement('div')
  bar.style.cssText = BAR_STYLE
  const on = button(ALL_ON)
  const off = button(ALL_OFF)
  on.addEventListener('click', () => setAll(inst, true))
  off.addEventListener('click', () => setAll(inst, false))
  bar.append(on, off)
  inst.boxes.appendChild(bar)
}
function setAll(inst, on) {
  for (const [key, box] of Object.entries(inst.ticks)) {
    if (isApart(inst, key)) continue
    box.checked = on
    show(inst, key, on)
  }
  save(inst)
  inst.cfg.onLines()
  refreshList(inst)
}
function button(text) {
  const el = document.createElement('button')
  el.style.cssText = BUTTON_STYLE
  el.textContent = text
  return el
}
//
// A part of the panel folded away or opened again, its button saying
// which it will do next.
//
function fold(part, el, words) {
  const open = part.style.display === GONE
  part.style.display = open ? '' : GONE
  el.textContent = words[open ? 0 : 1]
}
function drawBones(inst, pts) {
  inst.k.drawLines({ pts, width: BONE_W, color: inst.mark })
  for (let i = 0; i < pts.length; i++) inst.k.drawCircle({ pos: pts[i], radius: JOINT_R, color: inst.joint })
  return 1
}
//
// The hero's skeleton (see HERO_HEAD), while he is about.
//
function drawHero(inst, hero) {
  const ch = hero.character
  if (!ch?.exists?.()) return
  const legs = hero.airPoseOn ? hero.airLegs : hero.runPoseOn ? hero.legs : hero.standLegsOn ? hero.standLegs : null
  const dy = legs?.bodyDy ?? 0
  const set = legs?.legs ?? []
  const hipY = set.length ? set.reduce((sum, leg) => sum + leg.hy, 0) / set.length : ch.pos.y + dy
  const spine = poolOf(inst, SPINE_PTS)
  spine[0].set(ch.pos.x, ch.pos.y + dy - HERO_HEAD)
  spine[1].set(ch.pos.x, ch.pos.y + dy)
  spine[2].set(ch.pos.x, hipY)
  drawBones(inst, spine)
  set.forEach(leg => {
    const pts = poolOf(inst, HERO_LEG_PTS)
    pts[0].set(ch.pos.x, hipY)
    pts[1].set(leg.hx, leg.hy)
    pts[2].set(leg.kx, leg.ky)
    pts[3].set(leg.fx, leg.fy)
    drawBones(inst, pts)
  })
}
//
// n points to lay a line in (kept for each length, made once).
//
function poolOf(inst, n) {
  inst.pools.has(n) || inst.pools.set(n, Array.from({ length: n }, () => inst.k.vec2(0, 0)))
  return inst.pools.get(n)
}
//
// One group of boxes under its title bar, folded as a part is (addPart):
// the list the boxes go in.
//
function addGroup(inst, group) {
  const list = document.createElement('div')
  addPart(inst, group.title, list, FOLD_KEY.GROUP + group.title, inst.boxes)
  group.rows.forEach(row => addRow(inst, row, list))
  return list
}
//
// A layer's box, as it was kept (else ticked, or not for one `off` at
// first), and its count field where it has one.
//
function addRow(inst, row, list) {
  const line = document.createElement('label')
  line.style.cssText = ROW_STYLE
  const box = document.createElement('input')
  box.type = 'checkbox'
  const kept = inst.saved.shown?.[row.key]
  box.checked = inst.spec.tickOf?.(inst, row, kept) ?? (typeof kept === 'boolean' ? kept : !row.off)
  show(inst, row.key, box.checked)
  inst.ticks[row.key] = box
  box.addEventListener('change', () => flip(inst, row.key, box.checked))
  const name = document.createElement('span')
  name.textContent = row.label
  name.style.cssText = NAME_STYLE
  line.append(box, name)
  row.count && line.append(countField(inst, row.key), defaultOf(inst, row.key))
  list.appendChild(line)
}
function countField(inst, key) {
  const field = document.createElement('input')
  field.type = 'number'
  field.min = '0'
  field.style.cssText = COUNT_STYLE
  field.value = String(inst.spec.counts.of(inst, key))
  field.addEventListener('change', () => setCount(inst, key, field))
  inst.counts[key] = field
  return field
}
//
// How many of a kind there are by default, shown after its count field.
//
function defaultOf(inst, key) {
  const label = document.createElement('span')
  label.style.cssText = DEFAULT_STYLE
  label.textContent = String(inst.spec.counts.usual(inst, key))
  return label
}
//
// A box ticked or not: the layer shown or hidden, what the hero stands on
// and the list of animals as they are now.
//
function flip(inst, key, on) {
  show(inst, key, on)
  save(inst)
  inst.cfg.onLines()
  refreshList(inst)
}
function show(inst, key, on) {
  inst.hidden[key] = !on
  inst.spec.onShow(inst, key, on)
}
function isApart(inst, key) {
  return inst.spec.apart.some(row => row.key === key)
}
function setCount(inst, key, field) {
  const n = Math.max(0, Math.round(Number(field.value) || 0))
  inst.spec.counts.set(inst, key, n)
  field.value = String(inst.spec.counts.of(inst, key))
  refreshList(inst)
}
//
// The hero's boxes, last in the last group (the ones apart under them): one
// a place he is put at, only one ticked at a time.
//
function addHero(inst, list) {
  inst.spec.spots.forEach(spot => {
    const line = document.createElement('label')
    line.style.cssText = ROW_STYLE
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.addEventListener('change', () => placeHero(inst, spot.key, box))
    const name = document.createElement('span')
    name.textContent = spot.label
    name.style.cssText = NAME_STYLE
    line.append(box, name)
    list.append(line)
    inst.spotBoxes.push(box)
  })
}
//
// The section's own buttons, last of all in the last group.
//
function addButtons(inst, list) {
  const bar = document.createElement('div')
  bar.style.cssText = BAR_STYLE
  inst.spec.buttons?.forEach(({ label, onPress }) => {
    const el = button(label)
    el.addEventListener('click', () => onPress(inst))
    bar.append(el)
  })
  list.append(bar)
}
//
// A hero's box ticked or unticked: the others unticked with it ticked,
// the level told.
//
function placeHero(inst, key, box) {
  box.checked && inst.spotBoxes.forEach(other => other !== box && (other.checked = false))
  inst.cfg.onPlace(key, box.checked)
}
//
// The watch: the list of animals, the readout, a slider per need.
//
function addWatch(inst) {
  const select = document.createElement('select')
  select.style.cssText = SELECT_STYLE
  select.addEventListener('change', () => pick(inst, Number(select.value)))
  const readout = document.createElement('div')
  readout.style.cssText = READOUT_STYLE
  inst.select = select
  inst.readout = readout
  inst.watch.append(select)
  inst.spec.mood && addMood(inst)
  inst.spec.needs.forEach(need => addSlider(inst, need))
  inst.watch.appendChild(readout)
}
//
// The mood list (shown only while an animal that has it is watched).
//
function addMood(inst) {
  const line = document.createElement('label')
  line.style.cssText = ROW_STYLE
  const name = document.createElement('span')
  name.textContent = 'mood'
  const mood = document.createElement('select')
  mood.style.cssText = MOOD_STYLE
  inst.spec.mood.values.forEach(({ value, label }) => {
    const option = document.createElement('option')
    option.value = value
    option.textContent = label
    mood.appendChild(option)
  })
  mood.addEventListener('change', () => inst.spec.mood.set(inst, mood.value))
  line.append(name, mood)
  line.style.display = GONE
  inst.mood = mood
  inst.moodLine = line
  inst.watch.appendChild(line)
}
function addSlider(inst, need) {
  const slider = document.createElement('input')
  slider.type = 'range'
  slider.min = '0'
  slider.max = String(need.most)
  slider.step = String(SLIDER_STEP)
  const value = document.createElement('span')
  const line = Row.sliderRow(need.key, null, slider, value)
  const s = { need, line, slider, value, held: false }
  slider.addEventListener('input', () => setNeed(inst, need.key, slider, value))
  slider.addEventListener('pointerdown', () => (s.held = true))
  slider.addEventListener('pointerup', () => (s.held = false))
  slider.addEventListener('pointercancel', () => (s.held = false))
  slider.addEventListener('change', () => (s.held = false))
  line.style.display = GONE
  inst.watch.appendChild(line)
  inst.sliders.push(s)
}
//
// A need set by its slider on the watched animal.
//
function setNeed(inst, key, slider, value) {
  const animal = inst.watched?.animal
  if (!animal || typeof animal[key] !== 'number') return
  animal[key] = Number(slider.value)
  value.textContent = Row.textOf(animal[key])
}
//
// Every animal of the level whose layer is shown as a list entry (its
// name and the animal), the list rebuilt when that changes — the one
// watched kept while it lives and is shown; the count fields brought up
// to date (not one being typed in).
//
function refreshList(inst) {
  inst.listIn = LIST_EVERY
  const entries = inst.spec.entriesOf(inst)
  nameEntries(inst, entries)
  Object.entries(inst.counts).forEach(([key, field]) => document.activeElement === field || (field.value = String(inst.spec.counts.of(inst, key))))
  const listKey = entries.map(entry => entry.name).join('|')
  if (listKey === inst.listKey) return
  inst.listKey = listKey
  inst.entries = entries
  const watched = inst.watched?.animal
  inst.select.replaceChildren(option(NO_PICK, NONE), ...groupsOf(inst, entries))
  const at = entries.findIndex(entry => entry.animal === watched)
  inst.select.value = String(at)
  pick(inst, at)
}
//
// The entries put in their kinds' order (as they were within a kind) and
// named: their kind's name and their place among their kind.
//
function nameEntries(inst, entries) {
  entries.sort((a, b) => a.type - b.type)
  let n = 0
  entries.forEach((entry, i) => {
    const type = inst.spec.types[entry.type]
    n = i > 0 && entries[i - 1].type === entry.type ? n + 1 : 1
    entry.name = type.one ? type.name : `${type.name} ${n}`
  })
}
//
// One group of options per kind in the list, under the kind's title.
//
function groupsOf(inst, entries) {
  const groups = []
  entries.forEach((entry, i) => {
    if (groups[groups.length - 1]?.type !== entry.type) {
      const el = document.createElement('optgroup')
      el.label = inst.spec.types[entry.type].group
      groups.push({ type: entry.type, el })
    }
    groups[groups.length - 1].el.appendChild(option(entry.name, i))
  })
  return groups.map(group => group.el)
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
  inst.moodLine && (inst.moodLine.style.display = hasMood(inst) ? SHOWN : GONE)
  readWatched(inst)
}
//
// Whose turn it is to wink (none before the level has its halo).
//
function readTurn(inst) {
  const { halo } = inst.level
  if (!halo) return
  const { now, next } = Halo.turnOf(halo)
  const text = nameOf(inst, now) + TURN_ARROW + nameOf(inst, next)
  inst.turn.textContent === text || (inst.turn.textContent = text)
}
function nameOf(inst, thing) {
  return inst.spec.things[thing] ?? thing ?? NO_PICK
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
  hasMood(inst) && document.activeElement !== inst.mood && (inst.mood.value = animal.mood)
}
function hasMood(inst) {
  return Boolean(inst.spec.mood && inst.watched && inst.spec.mood.isFor(inst, inst.watched.animal))
}
function syncSlider(s, animal) {
  if (s.held || typeof animal[s.need.key] !== 'number') return
  s.slider.value = String(animal[s.need.key])
  s.value.textContent = Row.textOf(animal[s.need.key])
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
// Where an animal is in the world: the hero's body, the climber's head, a
// runner's place, a burrows' animal's own x, y.
//
function spotOf(animal) {
  if (animal.character) return animal.character.exists?.() ? animal.character.pos : null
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
//
// The panel made and put on the page: its two parts, every box as it was
// kept.
//
function open(spec, cfg) {
  const root = document.createElement('div')
  root.style.cssText = `${PANEL_STYLE};color:${spec.colors.text};background:${spec.colors.panel}${alphaHex(spec.colors.panelAlpha)}`
  root.setAttribute(LEFT_PANEL, '')
  const inst = {
    k: cfg.k,
    level: cfg.level,
    spec,
    cfg,
    spotBoxes: [],
    root,
    hidden: {},
    ticks: {},
    counts: {},
    select: null,
    mood: null,
    moodLine: null,
    readout: null,
    sliders: [],
    entries: [],
    listKey: '',
    watched: null,
    readIn: 0,
    listIn: 0,
    mark: getRGB(cfg.k, spec.colors.marker),
    joint: getRGB(cfg.k, spec.colors.joint),
    pools: new Map(),
    turn: document.createElement('span'),
    boxes: document.createElement('div'),
    watch: document.createElement('div'),
    saved: get(spec.savedKey, null) ?? { shown: {}, folds: {} },
    letGo: NoMouse.allow(root)
  }
  addPart(inst, 'Layers', inst.boxes, FOLD_KEY.LAYERS)
  addAll(inst)
  const debug = spec.groups.map(group => addGroup(inst, group)).at(-1)
  debug.prepend(Row.rowOf(TURN_NAME, inst.turn))
  addHero(inst, debug)
  spec.apart.forEach(row => addRow(inst, row, debug))
  addButtons(inst, debug)
  spec.addMore?.(inst)
  addPart(inst, 'Watch', inst.watch, FOLD_KEY.WATCH)
  addWatch(inst)
  root.addEventListener('keydown', stopKey)
  document.body.appendChild(root)
  return inst
}
