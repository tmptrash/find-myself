import { getRGB } from '../../../utils/helper.js'
import * as NoMouse from '../../../utils/no-mouse.js'
import { get, set } from '../../../utils/progress.js'
import { CAVE_CFG } from '../cfg.js'
import * as Fireflies from '../components/cave-fireflies.js'
import * as Haggy from '../components/cave-haggy.js'
import * as Runner from '../components/cave-runner.js'
import * as Eco from './cave-eco.js'
import * as Layout from './cave-layout.js'
import * as Row from './cave-panel-row.js'
import * as RockPanel from './cave-rock-panel.js'
import * as SoilPanel from './cave-soil-panel.js'
//
// The layers panel (`?layers=1` in the URL, or a tap with TOGGLE_TOUCHES
// fingers: a phone's Home Screen app takes no URL — it opens the panel
// there and then, or closes it, every layer it hid shown again as with no
// panel, its boxes kept for the next time; remembered under KEY_TOUCH for
// the level's next start): a see-through panel flush in the top left
// corner over the cave level (as the perf readout sits in the top right
// one) — a box for
// each kind of animal and plant of the level that is drawn live (and for
// the surface the burrows' walkers' rays land on); the burrows' kinds with
// a field of how many there are (a new count makes or takes away animals
// at once, cave-eco.js setCount), and so do the runners, the
// grasshoppers, the flies and the fireflies (the level makes or takes them
// away: LEVEL_KINDS). Under them a list of the hero and every animal in
// the level: the one picked is watched — its state read out every
// READ_EVERY s (its own plain values, MAX_FIELDS of them at most), its
// needs (NEEDS: each 0 … its most) as sliders that set them as they are
// moved (it acts on them as it next thinks), and its skeleton drawn over
// it in the world: the line through its back's points (the middle of its
// body where it has that apart: mx, my; or each limb's; the slug's: its
// sole's, column by column)
// BONE_W px thick, every bend point a dot JOINT_R px round, its legs'
// bones hip to knee to foot — where it has none, a ring MARK_R px round.
// The panel has two parts, Layers (the boxes) and Watch (the list and
// what it reads out), each under its own title bar — the title, a leader
// of dots (LEADER_DOTS, cut off where the bar ends) and a button at the
// right that folds that part away or opens it again (FOLD: what it says
// open, folded); and so has every group of boxes in Layers (GROUPS; the
// hero's boxes and APART's in the last one, Debug). Over the boxes two buttons tick or untick every box at
// once (ALL_ON, ALL_OFF) but the lines drawn for laying the level out
// (APART: the rays' surface, the level's track — the last boxes of all,
// under the hero's). Boxes of their own put the hero
// somewhere (HERO_SPOTS): "before lake" at the level's start, unticked on
// the lake's right bank; "last corridor" by the glowing pool in the
// depths, unticked at the left end of the corridor with the thorn
// shooters (the way down into the depths) — ticking one unticks the
// other. The level's
// track (cave-track.js: what "earlier in the level" means for where he
// comes back after a death) is drawn as a line TRACK_W px wide while its
// box is ticked (unticked at first, as the rays' surface is: isOn). A
// layer unticked is
// gone for the hero too (the level: nothing of it takes, stabs or carries
// him), and its animals are left out of the list. The list is read anew every LIST_EVERY
// s. The plants painted into the cave's rock (hanging plants, the floors'
// grasses) have a box of their own: unticked, the rock is drawn baked
// again without them (cave-terrain.js); the cave's background has one
// too, and a group of its own for what it is made of (cave-rock-panel.js), as
// has the soil's look (cave-soil-panel.js); a box over the two puts both as
// they looked before. The game
// takes no mouse (no-mouse.js): the panel is let through, the cursor
// shown over it. Which boxes are ticked and which parts are folded are
// kept between loads (KEY_SAVED), written only when one of them changes.
// A need's slider follows the watched animal but while it is held down
// (a slider keeps the focus after it is let go: that is no hold). The
// climber watched, a list of its moods (Haggy.MOOD) shows the one it is
// in and puts it in another (Haggy.setMood: hunting the hero where he
// is, if he is about) — the list follows the climber but while it is
// open.
//
const URL_FLAG = 'layers'
const KEY_SAVED = 'cave.layers'
const KEY_TOUCH = 'cave.layersByTouch'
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
const TRACK_W = 2
const FOLD = ['−', '+']
//
// The places the hero's boxes put him (see the header): each one's key
// (the level's onPlace is told it) and its label.
//
export const HERO_SPOT = { BEFORE_LAKE: 'beforeLake', LAST_CORRIDOR: 'lastCorridor' }
const HERO_SPOTS = [{ key: HERO_SPOT.BEFORE_LAKE, label: 'before lake' }, { key: HERO_SPOT.LAST_CORRIDOR, label: 'last corridor' }]
const BACK_TITLE = 'Background'
const SOIL_TITLE = 'Soil'
const BEFORE_LABEL = 'old look'
const FOLD_KEY = { LAYERS: 'layers', WATCH: 'watch', GROUP: 'group.' }
const LEADER_DOTS = 80
const ALL_ON = 'check all'
const ALL_OFF = 'uncheck all'
const SLIDER_STEP = 0.01
const DIGITS = 2
const HEX_RADIX = 16
const BYTE_MAX = 255
const BYTE_DIGITS = 2
const C = CAVE_CFG.layers

/**
 * What the panel can hide: every live-drawn kind of animal and plant, the
 * plants painted into the rock, the background, and the rays' surface
 * (the burrows' kinds keep cave-eco.js's names).
 */
export const LAYER = {
  HAGGY: 'haggy',
  RUNNERS: 'runners',
  GLOW_APHID: Eco.KINDS.GLOW_APHID,
  WORM: Eco.KINDS.WORM,
  LOUSE: Eco.KINDS.LOUSE,
  BLIND_NEWT: Eco.KINDS.BLIND_NEWT,
  FISH: 'fish',
  GIANT: 'giant',
  LURKER: 'lurker',
  STRIDERS: 'striders',
  FIREFLIES: 'fireflies',
  SWARM: 'swarm',
  SLUG: 'slug',
  HOPPERS: 'hoppers',
  FLIES: 'flies',
  FRONT_PLANTS: 'frontPlants',
  ROCK_PLANTS: 'rockPlants',
  DRY_FLOWERS: 'dryFlowers',
  BACKDROP: 'backdrop',
  PADS: 'pads',
  TRUMPET: 'trumpet',
  ALGAE: 'algae',
  STALK_EYE: 'stalkEye',
  MUSHROOM: 'mushroom',
  RAY: 'ray',
  TRACK: 'track',
  HIDDEN_HERO: 'hiddenHero',
}
const GROUPS = [
  {
    title: 'Animals',
    rows: [
      { key: LAYER.HAGGY, label: 'climber' },
      { key: LAYER.RUNNERS, label: 'runners', count: true },
      { key: LAYER.GLOW_APHID, label: 'aphids', count: true },
      { key: LAYER.WORM, label: 'worms', count: true },
      { key: LAYER.LOUSE, label: 'woodlice', count: true },
      { key: LAYER.BLIND_NEWT, label: 'newts', count: true },
      { key: LAYER.FISH, label: 'fish' },
      { key: LAYER.GIANT, label: 'lake giant' },
      { key: LAYER.LURKER, label: 'lurker' },
      { key: LAYER.STRIDERS, label: 'striders' },
      { key: LAYER.FIREFLIES, label: 'fireflies', count: true },
      { key: LAYER.SWARM, label: 'swarm' },
      { key: LAYER.SLUG, label: 'slug' },
      { key: LAYER.HOPPERS, label: 'grasshoppers', count: true },
      { key: LAYER.FLIES, label: 'flies', count: true }
    ]
  },
  {
    title: 'Plants',
    rows: [
      { key: LAYER.FRONT_PLANTS, label: 'front plants' },
      { key: LAYER.ROCK_PLANTS, label: 'rock plants' },
      { key: LAYER.DRY_FLOWERS, label: 'dry flowers' },
      { key: LAYER.PADS, label: 'lily pads' },
      { key: LAYER.TRUMPET, label: 'trumpet' },
      { key: LAYER.ALGAE, label: 'algae' },
      { key: LAYER.STALK_EYE, label: 'stalk eyes' },
      { key: LAYER.MUSHROOM, label: 'mushroom' }
    ]
  },
  {
    title: 'Debug',
    rows: [
      { key: LAYER.BACKDROP, label: 'background' },
      { key: LAYER.HIDDEN_HERO, label: 'hidden hero', off: true }
    ]
  }
]
const APART = [
  { key: LAYER.RAY, label: 'red line' },
  { key: LAYER.TRACK, label: 'level track', off: true }
]
const APART_KEYS = APART.map(row => row.key)
const ECO_KEYS = [LAYER.GLOW_APHID, LAYER.WORM, LAYER.LOUSE, LAYER.BLIND_NEWT, LAYER.RAY]
//
// The kinds with a count field the level keeps itself (not cave-eco.js):
// the level's list of each.
//
const LEVEL_KINDS = { [LAYER.RUNNERS]: 'runners', [LAYER.HOPPERS]: 'hoppers', [LAYER.FLIES]: 'flies', [LAYER.FIREFLIES]: 'fireflies' }
const NEEDS = [{ key: 'energy', most: 1 }, { key: 'fear', most: 4 }]
//
// The watch list's kinds, in the order it shows them (each under its
// group's title): the name an entry takes (numbered within its kind but
// the climber and the slug, of which there is one each) and the group's.
//
const TYPES = [
  { name: 'hero', group: 'hero', one: true },
  { name: 'climber', group: 'climber', one: true },
  { name: 'runner', group: 'runners' },
  { name: 'blind newt', group: 'newts' },
  { name: 'woodlouse', group: 'woodlice' },
  { name: 'worm', group: 'worms' },
  { name: 'glowing aphid', group: 'aphids' },
  { name: 'slug', group: 'slug', one: true },
  { name: 'fly', group: 'flies' }
]
const TYPE = Object.fromEntries(TYPES.map((type, i) => [type.name, i]))
const NONE = -1
const NO_PICK = '—'
//
// The panel stands PANEL_TOP CSS px down: the row over it is the FPS
// readout's (fps-readout.js).
//
const PANEL_TOP = 32
const PANEL_STYLE = `position:fixed;left:4px;top:${PANEL_TOP}px;z-index:99998;width:210px;max-height:calc(100vh - ${PANEL_TOP + 4}px);overflow-y:auto;padding:8px 10px;border-radius:6px;font:12px monospace;color:${C.text};background:${C.panel}${alphaHex(C.panelAlpha)};user-select:none;cursor:default`
const ROW_STYLE = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin:1px 0'
const COUNT_STYLE = 'flex:none;width:48px;font:12px monospace'
const SELECT_STYLE = 'width:100%;font:12px monospace;margin:4px 0'
const MOOD_STYLE = 'flex:1;font:12px monospace'
const DEFAULT_STYLE = 'flex:none;width:28px;text-align:left;opacity:0.6;font:11px monospace'
//
// The climber's moods as the list shows them (Haggy.MOOD → words).
//
const MOOD_LABELS = { [Haggy.MOOD.EXPLORE]: 'roam (explore)', [Haggy.MOOD.STALK]: 'hunt (stalk)', [Haggy.MOOD.INVESTIGATE]: 'search (investigate)' }
const READOUT_STYLE = 'white-space:pre;margin:4px 0;line-height:1.25'
const SLIDER_STYLE = 'flex:1'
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
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {Object} cfg.level - The cave level (its eco, haggy, runners, hoppers, flies, front, stalkEyes, slug)
 * @param {() => void} cfg.onLines - Called once the hero's standing lines change (the woodlice more or fewer, a layer he may stand on shown or hidden)
 * @param {(spot: string, on: boolean) => void} cfg.onPlace - One of the hero's boxes (HERO_SPOT) ticked (put him there) or unticked (put him at its other place)
 * @param {(key: string, n: number) => void} cfg.onCount - A count field of a kind the level keeps itself set (LEVEL_KINDS: that many of it now)
 * @param {(rocks: Object) => void} cfg.onBack - The numbers of the cave's back changed (cave-rock-panel.js; `isBefore`: its look before)
 * @param {(live: Object) => void} cfg.onBackLive - What of it needs no painting changed
 * @param {(soil: Object) => void} cfg.onSoil - The numbers of the soil's look changed (cave-soil-panel.js; `isBefore`: its look before)
 * @returns {Object|null} Panel inst, null when neither asks for it
 */
export function create(cfg) {
  if (new URLSearchParams(window.location.search).get(URL_FLAG) !== FLAG_ON && !get(KEY_TOUCH, false)) return null
  return open(cfg)
}

/**
 * Opens the panel, or closes it: every layer it hid shown again (the
 * lines laid out only with it — APART — taken away), as with no panel,
 * its boxes kept as they were for the next time it opens. Remembered for
 * the level's next start (KEY_TOUCH).
 * @param {Object|null} inst - Panel inst (null: none is open)
 * @param {Object} cfg - As create's
 * @returns {Object|null} The panel open now, or null
 */
export function toggle(inst, cfg) {
  set(KEY_TOUCH, !inst)
  if (!inst) return open(cfg)
  Object.keys(inst.ticks).forEach(key => show(inst, key, !APART_KEYS.includes(key)))
  inst.onLines()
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
 * @param {string} key - LAYER
 * @returns {boolean}
 */
export function shows(inst, key) {
  return !inst || !inst.hidden[key]
}

/**
 * Whether a debug layer is drawn: only with the panel, its box ticked.
 * @param {Object|null} inst - Panel inst
 * @param {string} key - LAYER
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
  inst.readIn <= 0 && readWatched(inst)
}

/**
 * Draws the level's track while its box is ticked, and the skeleton (or
 * the ring) of the watched animal (in world space).
 * @param {Object|null} inst - Panel inst
 */
export function onDraw(inst) {
  if (!inst) return
  inst.hidden[LAYER.TRACK] || drawTrack(inst)
  const animal = inst.watched?.animal
  if (!animal) return
  if (animal.character) {
    drawHero(inst, animal)
    return
  }
  let drawn = drawChain(inst, animal.mx ?? animal.xs, animal.my ?? animal.ys) + drawChain(inst, animal.sx, animal.sy)
  for (const part of Object.values(animal)) drawn += drawLeg(inst, part)
  for (const arm of animal.arms ?? []) drawn += drawSpine(inst, arm.spine)
  animal === inst.level.slug && (drawn += drawSpine(inst, animal.cols))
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
// One part of the panel: its title bar (the title, the leader of dots,
// its fold button), then the part itself — folded away if it was so when
// last kept.
//
function addPart(inst, text, part, key, parent = inst.root) {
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
// What is kept between loads: every box's tick and the folds.
//
function save(inst) {
  inst.saved.shown = Object.fromEntries(Object.entries(inst.ticks).map(([key, box]) => [key, box.checked]))
  set(KEY_SAVED, inst.saved)
}
//
// The buttons that tick or untick every box (but APART's).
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
    if (APART_KEYS.includes(key)) continue
    box.checked = on
    show(inst, key, on)
  }
  save(inst)
  inst.onLines()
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
//
// The watched animal's back as a line through its points, a dot on each
// (how many it drew: 1, or 0 when it has no such points).
//
function drawTrack(inst) {
  inst.trackPts ??= inst.level.track.pts.map(p => inst.k.vec2(p.x, p.y))
  inst.k.drawLines({ pts: inst.trackPts, width: TRACK_W, color: inst.mark })
}
function drawChain(inst, xs, ys) {
  if (!xs || !ys || xs.length < 2) return 0
  const pts = poolOf(inst, xs.length)
  for (let i = 0; i < xs.length; i++) pts[i].set(xs[i], ys[i])
  return drawBones(inst, pts)
}
function drawSpine(inst, spine) {
  if (!spine || spine.length < 2) return 0
  const pts = poolOf(inst, spine.length)
  for (let i = 0; i < spine.length; i++) pts[i].set(spine[i].x, spine[i].y)
  return drawBones(inst, pts)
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
  const legs = hero.runPoseOn ? hero.legs : hero.standLegsOn ? hero.standLegs : null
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
// A set of legs (cave-eco-legs.js: hips, knees, feet) as bones.
//
function drawLeg(inst, legs) {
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
// A layer's box, as it was kept (else shown, or not for one `off` at
// first; the rays' surface always as cave-eco.js has it at first: off,
// whatever was kept), and — for a
// burrows' kind or one the level keeps (LEVEL_KINDS) — its count field.
//
function addRow(inst, row, list) {
  const line = document.createElement('label')
  line.style.cssText = ROW_STYLE
  const box = document.createElement('input')
  box.type = 'checkbox'
  const kept = inst.saved.shown?.[row.key]
  box.checked = keptTick(inst, row, kept)
  show(inst, row.key, box.checked)
  inst.ticks[row.key] = box
  box.addEventListener('change', () => flip(inst, row.key, box.checked))
  const name = document.createElement('span')
  name.textContent = row.label
  name.style.cssText = NAME_STYLE
  line.append(box, name)
  row.count && line.append(countField(inst, row.key), defaultOf(row.key))
  list.appendChild(line)
}
function keptTick(inst, row, kept) {
  if (row.key === LAYER.RAY) return inst.level.eco.shown.ray
  return typeof kept === 'boolean' ? kept : !row.off
}
function countField(inst, key) {
  const field = document.createElement('input')
  field.type = 'number'
  field.min = '0'
  field.style.cssText = COUNT_STYLE
  field.value = String(countOf(inst, key))
  field.addEventListener('change', () => setCount(inst, key, field))
  inst.counts[key] = field
  return field
}
//
// How many of a kind there are by default, shown after its count field.
//
function defaultOf(key) {
  const label = document.createElement('span')
  label.style.cssText = DEFAULT_STYLE
  label.textContent = String(defaultCount(key))
  return label
}
function defaultCount(key) {
  if (key === LAYER.RUNNERS) return Runner.DEFAULT_COUNT
  if (key === LAYER.HOPPERS) return Layout.HOPPER_COUNT
  if (key === LAYER.FIREFLIES) return Layout.FIREFLY_COUNT
  return key === LAYER.FLIES ? Layout.FLY_COUNT : Eco.defaultCount(key)
}
//
// A box ticked or not: the layer shown or hidden — the burrows' kinds and
// the rays' surface by cave-eco.js, the front plants and the stalk eye by
// their own modules, the rest by the level as it draws (shows); the lines
// the hero stands on and the list of animals as they are now.
//
function flip(inst, key, on) {
  show(inst, key, on)
  save(inst)
  inst.onLines()
  refreshList(inst)
}
function show(inst, key, on) {
  inst.hidden[key] = !on
  const level = inst.level
  ECO_KEYS.includes(key) && Eco.setShown(level.eco, key, on)
  key === LAYER.FRONT_PLANTS && (level.front.plants = on)
  key === LAYER.STALK_EYE && [...level.stalkEyes, ...level.shooters].forEach(plant => (plant.hidden = !on))
  key === LAYER.RUNNERS && Eco.setShown(level.eco, Eco.RUNNER_SHOWN, on)
  key === LAYER.HAGGY && Eco.setShown(level.eco, Eco.CLIMBER_SHOWN, on)
}
function setCount(inst, key, field) {
  const n = Math.max(0, Math.round(Number(field.value) || 0))
  LEVEL_KINDS[key] ? inst.onCount(key, n) : Eco.setCount(inst.level.eco, key, n)
  field.value = String(countOf(inst, key))
  key === LAYER.LOUSE && inst.onLines()
  refreshList(inst)
}
//
// How many there are of a kind with a count field: one the level keeps
// (LEVEL_KINDS: its list, the fireflies' swarm of its own), or a burrows'
// kind (cave-eco.js).
//
function countOf(inst, key) {
  if (key === LAYER.FIREFLIES) return Fireflies.count(inst.level.fireflies)
  return LEVEL_KINDS[key] ? inst.level[LEVEL_KINDS[key]].length : Eco.count(inst.level.eco, key)
}
//
// The hero's boxes, last in the Debug group (APART's boxes under it): one
// a place he is put at (HERO_SPOTS), only one ticked at a time.
//
function addHero(inst, list) {
  HERO_SPOTS.forEach(spot => {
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
// A hero's box ticked or unticked: the others unticked with it ticked,
// the level told.
//
function placeHero(inst, key, box) {
  box.checked && inst.spotBoxes.forEach(other => other !== box && (other.checked = false))
  inst.onPlace(key, box.checked)
}
//
// The look of the soil and of the cave's back: a box that puts both as they
// were before (never kept: a load starts with the look as designed), then
// a part of its own rows for each (cave-soil-panel.js, cave-rock-panel.js),
// what they were set to kept between loads and told the level as the panel
// opens.
//
function addLook(inst) {
  const box = Row.tick(false, isBefore => tellLook(inst, isBefore))
  inst.boxes.append(Row.rowOf(BEFORE_LABEL, box))
  const kept = inst.saved.look ?? {}
  const soil = document.createElement('div')
  const back = document.createElement('div')
  addPart(inst, SOIL_TITLE, soil, FOLD_KEY.GROUP + SOIL_TITLE, inst.boxes)
  addPart(inst, BACK_TITLE, back, FOLD_KEY.GROUP + BACK_TITLE, inst.boxes)
  inst.soilRows = SoilPanel.create({ list: soil, kept: kept.soil ?? null, onChange: numbers => setLook(inst, 'soil', numbers, box, inst.onSoil) })
  inst.backRows = RockPanel.create({ list: back, kept: kept.rocks ?? null, onChange: numbers => setLook(inst, 'rocks', numbers, box, inst.onBack), onLive: inst.onBackLive })
  Object.keys(inst.soilRows.soil).length && inst.onSoil({ ...inst.soilRows.soil })
  Object.keys(inst.backRows.rocks).length && inst.onBack({ ...inst.backRows.rocks })
}
function tellLook(inst, isBefore) {
  inst.onSoil(isBefore ? { isBefore } : { ...inst.soilRows.soil })
  inst.onBack(isBefore ? { isBefore } : { ...inst.backRows.rocks })
}
//
// Numbers of one of the two changed: kept, and shown at once — unless the
// look before is on.
//
function setLook(inst, key, numbers, before, tell) {
  inst.saved.look = { ...inst.saved.look, [key]: numbers }
  save(inst)
  before.checked || tell(numbers)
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
  addMood(inst)
  NEEDS.forEach(need => addSlider(inst, need))
  inst.watch.appendChild(readout)
}
//
// The climber's mood list (shown only while the climber is watched).
//
function addMood(inst) {
  const line = document.createElement('label')
  line.style.cssText = ROW_STYLE
  const name = document.createElement('span')
  name.textContent = 'mood'
  const mood = document.createElement('select')
  mood.style.cssText = MOOD_STYLE
  Object.values(Haggy.MOOD).forEach(value => {
    const option = document.createElement('option')
    option.value = value
    option.textContent = MOOD_LABELS[value] ?? value
    mood.appendChild(option)
  })
  mood.addEventListener('change', () => setMood(inst, mood.value))
  line.append(name, mood)
  line.style.display = GONE
  inst.mood = mood
  inst.moodLine = line
  inst.watch.appendChild(line)
}
function setMood(inst, mood) {
  const level = inst.level
  const hero = level.heroInst?.character
  Haggy.setMood(level.haggy, mood, !level.dead && hero?.exists?.() ? hero.pos : null)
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
  const s = { need, line, slider, value, held: false }
  slider.addEventListener('input', () => setNeed(inst, need.key, slider, value))
  slider.addEventListener('pointerdown', () => (s.held = true))
  slider.addEventListener('pointerup', () => (s.held = false))
  slider.addEventListener('pointercancel', () => (s.held = false))
  slider.addEventListener('change', () => (s.held = false))
  line.append(name, slider, value)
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
  value.textContent = animal[key].toFixed(DIGITS)
}
//
// Every animal of the level whose layer is shown as a list entry (its
// name and the animal), the list rebuilt when that changes — the one
// watched kept while it lives and is shown; the count fields brought up
// to date (not one being typed in).
//
function refreshList(inst) {
  inst.listIn = LIST_EVERY
  const level = inst.level
  const eco = level.eco
  const entries = []
  level.heroInst && entries.push({ type: TYPE.hero, animal: level.heroInst })
  inst.watched?.type === TYPE.hero && level.heroInst && (inst.watched.animal = level.heroInst)
  shows(inst, LAYER.HAGGY) && entries.push({ type: TYPE.climber, animal: level.haggy })
  shows(inst, LAYER.RUNNERS) && level.runners.forEach(runner => entries.push({ type: TYPE.runner, animal: runner }))
  addKind(inst, entries, eco.newts, Eco.KINDS.BLIND_NEWT, () => TYPE['blind newt'])
  addKind(inst, entries, eco.lice, Eco.KINDS.LOUSE, () => TYPE.woodlouse)
  addKind(inst, entries, eco.worms, Eco.KINDS.WORM, () => TYPE.worm)
  addKind(inst, entries, eco.aphids, Eco.KINDS.GLOW_APHID, () => TYPE['glowing aphid'])
  shows(inst, LAYER.SLUG) && entries.push({ type: TYPE.slug, animal: level.slug })
  shows(inst, LAYER.FLIES) && level.flies.forEach(fly => entries.push({ type: TYPE.fly, animal: fly }))
  nameEntries(entries)
  Object.entries(inst.counts).forEach(([key, field]) => document.activeElement === field || (field.value = String(countOf(inst, key))))
  const listKey = entries.map(entry => entry.name).join('|')
  if (listKey === inst.listKey) return
  inst.listKey = listKey
  inst.entries = entries
  const watched = inst.watched?.animal
  inst.select.replaceChildren(option(NO_PICK, NONE), ...groupsOf(entries))
  const at = entries.findIndex(entry => entry.animal === watched)
  inst.select.value = String(at)
  pick(inst, at)
}
//
// The animals of one of the burrows' lists, while their kind is shown,
// each of the watch list's kind `typeOf` gives it.
//
function addKind(inst, entries, list, kind, typeOf) {
  shows(inst, kind) && list.forEach(animal => entries.push({ type: typeOf(animal), animal }))
}
//
// The entries put in their kinds' order (as they were within a kind) and
// named: their kind's name and their place among their kind.
//
function nameEntries(entries) {
  entries.sort((a, b) => a.type - b.type)
  let n = 0
  entries.forEach((entry, i) => {
    const type = TYPES[entry.type]
    n = i > 0 && entries[i - 1].type === entry.type ? n + 1 : 1
    entry.name = type.one ? type.name : `${type.name} ${n}`
  })
}
//
// One group of options per kind in the list, under the kind's title.
//
function groupsOf(entries) {
  const groups = []
  entries.forEach((entry, i) => {
    if (groups[groups.length - 1]?.type !== entry.type) {
      const el = document.createElement('optgroup')
      el.label = TYPES[entry.type].group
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
  inst.moodLine.style.display = isClimber(inst) ? SHOWN : GONE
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
  isClimber(inst) && document.activeElement !== inst.mood && (inst.mood.value = animal.mood)
}
function isClimber(inst) {
  return inst.watched?.animal === inst.level.haggy
}
function syncSlider(s, animal) {
  if (s.held || typeof animal[s.need.key] !== 'number') return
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
function open(cfg) {
  const root = document.createElement('div')
  root.style.cssText = PANEL_STYLE
  root.setAttribute(LEFT_PANEL, '')
  const inst = {
    k: cfg.k,
    level: cfg.level,
    onLines: cfg.onLines,
    onPlace: cfg.onPlace,
    spotBoxes: [],
    onCount: cfg.onCount,
    onBack: cfg.onBack,
    onBackLive: cfg.onBackLive,
    onSoil: cfg.onSoil,
    soilRows: null,
    backRows: null,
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
    mark: getRGB(cfg.k, C.marker),
    joint: getRGB(cfg.k, C.joint),
    pools: new Map(),
    trackPts: null,
    boxes: document.createElement('div'),
    watch: document.createElement('div'),
    saved: get(KEY_SAVED, null) ?? { shown: {}, folds: {} },
    letGo: NoMouse.allow(root)
  }
  addPart(inst, 'Layers', inst.boxes, FOLD_KEY.LAYERS)
  addAll(inst)
  const debug = GROUPS.map(group => addGroup(inst, group)).at(-1)
  addHero(inst, debug)
  APART.forEach(row => addRow(inst, row, debug))
  addLook(inst)
  addPart(inst, 'Watch', inst.watch, FOLD_KEY.WATCH)
  addWatch(inst)
  root.addEventListener('keydown', stopKey)
  document.body.appendChild(root)
  return inst
}
