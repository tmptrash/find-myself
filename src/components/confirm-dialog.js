import * as Locale from '../utils/locale.js'
import * as TextLine from '../utils/text-line.js'
import * as CrispWords from '../utils/crisp-words.js'
import { CFG } from '../cfg.js'
import * as DialogArt from '../utils/dialog-art.js'
import { parseHex } from '../utils/helper.js'
import * as NoMouse from '../utils/no-mouse.js'
import { createSeededRandom } from '../utils/seeded-random.js'
import { isTouchDevice } from '../utils/touch-input.js'
import { applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import { PLAN as FOREST_PLAN } from '../sections/forest/utils/forest-dialog-plan.js'
import { PLAN as CAVE_PLAN } from '../sections/cave/utils/cave-dialog-plan.js'
//
// Global Yes / No confirm dialog, usable from any scene: a board hangs on two roots
// from the top of the screen, over a vignette that darkens
// the scene's edges. The answers are two planks on the board, the chosen
// one in a colour of its own; a cross in the corner closes it.
//
// Looks: the forest's signboard of wood in a frame of living branches (default) and the cave's
// slab of soil. Each is a painting cut in pieces (utils/dialog-art.js) by its own plan of
// what lies where, with its palette (CFG `confirmDialog` / `confirmDialogCave`) and its way of hanging (HANGS).
//
// Motion: the board drops in on its vines with a springy bounce and a
// pendulum swing, sways a little while waiting and jolts on every change of
// choice. "No" (Esc, the cross) gives the camera a light shake and pulls the
// board back up; "Yes" shakes the camera hard and lets the board fall, its
// board thrown up a little first (BREAK_UP) — the action runs once that has
// played.
//
// The game takes no mouse (utils/no-mouse.js), but while the board hangs
// open it is let through: the cursor shows, a tag under it is highlighted
// and a click answers; the keys work as ever.
//
// It opens on "Yes". Arrows / WASD move the choice, Enter / Space confirm it; on a touch screen a touch
// sliding over a tag selects it and a tap confirms it (the game takes no
// mouse). Every piece is baked once per live k and
// window scale. Sizes are design px at REF_HEIGHT — on a phone or a
// tablet held on its side at SIDE_REF_HEIGHT: its screen is low, and at
// the desktop's share of it the board was too small to read and to tap.
//
export const LOOKS = {
  FOREST: 'forest',
  CAVE: 'cave'
}
const PALETTES = {
  [LOOKS.FOREST]: CFG.visual.colors.palette.confirmDialog,
  [LOOKS.CAVE]: CFG.visual.colors.palette.confirmDialogCave
}
const ARTS = {
  [LOOKS.FOREST]: DialogArt.create(FOREST_PLAN, PALETTES[LOOKS.FOREST]),
  [LOOKS.CAVE]: DialogArt.create(CAVE_PLAN, PALETTES[LOOKS.CAVE])
}
const REF_HEIGHT = 1080
const SIDE_REF_HEIGHT = 620
const CHOICE_YES = 0
const CHOICE_COUNT = 2
const PHASE_CLOSED = 'closed'
const PHASE_OPEN = 'open'
const PHASE_OUT = 'out'
const PHASE_BREAK = 'break'
//
// The board never takes more than this share of the screen width, so it
// fits an upright phone.
//
const BOARD_MAX_SCREEN_SHARE = 0.98
//
// Each of the two roots it hangs on is laid along a crooked way: a sideways bow plus a few waves of random
// amplitude and phase, faded to zero at both ends so it still starts above
// the screen and ends on the board, slowly writhing.
//
const VINE_SEGMENTS = 24
const VINE_BOW_MAX = 10
const VINE_WAVE_AMP_MIN = 3
const VINE_WAVE_AMP_RANGE = 4
const VINE_WAVE_COUNT_MIN = 1.5
const VINE_WAVE_COUNT_RANGE = 1.5
const VINE_KINK_AMP = 1.5
const VINE_KINK_COUNT = 7
const VINE_WRITHE_SPEED = 0.6
//
// A root's picture is as
// long as its way at rest from VINE_TOP px over the screen's top, painted ROOT_BAKE times
// finer, but no longer than HANGING_MOST px, a texture's most.
//
const VINE_TOP = -60
const VINE_SEED = 4243
const ROOT_BAKE = 2
const HANGING_MOST = 2048
//
// The roots' tails under the board, laid in TAIL_SEGMENTS pieces, their ends swaying TAIL_SWAY px at TAIL_HZ.
//
const TAIL_SEED = 7151
const TAIL_SWAY = 6
const TAIL_HZ = 0.4
const TAIL_SEGMENTS = 10
const TAU = Math.PI * 2
//
// The words: rounded letters swollen by a rim (swell), set apart, over their own dark shade, `deep` under
// them, `dim` strong; all but the size they are set at are shares of it. `wide`: how many of their gaps
// a word's width holds to its letters.
//
const WORDS = { swell: 0.035, apart: 0.045, wide: 1.7, deep: 0.075, dim: 0.75 }
//
// The words are drawn over the game's canvas, as sharp as the screen can (crisp-words.js): the room
// for a line of them, by its size.
//
const LINE_ROOM = 0.8
const JOINED = /[\p{Script=Arabic}\p{Script=Devanagari}]/u
//
// How far the cross under the cursor tilts (degrees).
//
const CLOSE_HOVER_TILT = 12
//
// Motion: the board's spring toward its rest / exit height, its pendulum
// swing (degrees), the idle sway, the veil fade (VEIL_SPEED a second; none
// of it left under VEIL_GONE) and the break fall.
//
const SPRING_K = 140
const SPRING_DAMP = 11
const DROP_EXTRA = 120
const EXIT_EXTRA = 160
const SWING_K = 60
const SWING_DAMP = 4.5
const OPEN_SWING_DEG = 6
//
// Angular kick (deg/s) on a change of choice and on the pull back up.
//
const SWING_KICK = 15
const IDLE_SWAY_DEG = 0.7
const IDLE_SWAY_SPEED = 1.3
//
// How each look sways as it waits: `swayDeg` round and `swayX` px from
// side to side (SWAY_LAG rad after its turn), at IDLE_SWAY_SPEED: the
// forest board barely, the cave's slab swinging on its roots.
//
const HANGS = {
  [LOOKS.FOREST]: { swayX: 0, swayDeg: IDLE_SWAY_DEG },
  [LOOKS.CAVE]: { swayX: 9, swayDeg: 1.8 }
}
//
// How much of a vine's own shape (VINE_WAVE_AMP_MIN on) the roots take: they
// are painted winding already, their side roots broken by any more of it.
//
const BEND = 0.25
const SWAY_LAG = 0.6
const VEIL_SPEED = 6
const VEIL_OPACITY = 1
const VEIL_GONE = 0.01
const BREAK_DURATION = 1
const BREAK_FALL_GRAVITY = 1800
const BREAK_FADE = 0.55
const BREAK_SPIN = 40
const BREAK_UP = 160
const MAX_DT = 1 / 30
//
// Camera jolts and the tag pop on a change of choice.
//
const YES_SHAKE = 14
const NO_SHAKE = 4
const SELECT_POP = 0.14
const SELECT_POP_DECAY = 9
const SELECTED_PULSE_AMP = 0.03
const SELECTED_PULSE_SPEED = 4
//
// Vignette veil: the scene behind darkened (to the look's `veil`, a near
// black: its darks never lifted to grey), more at the edges, baked at a
// fraction of the screen and stretched (it is a soft gradient).
//
const VIGNETTE_SCALE = 0.25
const VIGNETTE_INNER = 0.25
const VIGNETTE_CENTER_ALPHA = 0.95
const VIGNETTE_EDGE_ALPHA = 0.99
const SPRITE_PREFIX = 'confirm-dialog-v11'
const GRAIN_SEED = 8221
const DEG = Math.PI / 180
const HALF = 0.5

/**
 * Creates a closed confirm dialog layer.
 * @param {Object} cfg - Configuration
 * @param {Object} cfg.k - Kaplay inst
 * @param {string} cfg.question - Question text ('\n' breaks lines)
 * @param {string} [cfg.note] - A line in small letters under the question
 * @param {string} cfg.yesLabel - Label of the confirming tag
 * @param {string} cfg.noLabel - Label of the cancelling tag
 * @param {Function} cfg.onYes - Called once "Yes" has played its break
 * @param {Function} [cfg.onNo] - Called when "No" is chosen (not for the cross or Esc)
 * @param {Function} [cfg.onSelect] - Called when the highlighted tag changes
 * @param {number} cfg.z - Draw layer
 * @param {string} [cfg.look=LOOKS.FOREST] - Look of the board (LOOKS)
 * @returns {Object} Dialog inst
 */
export function create(cfg) {
  const { k } = cfg
  const side = isTouchDevice() && k.width() > k.height()
  const look = cfg.look ?? LOOKS.FOREST
  const s = Math.min(k.height() / (side ? SIDE_REF_HEIGHT : REF_HEIGHT), k.width() * BOARD_MAX_SCREEN_SHARE / ARTS[look].layout.picture.w)
  const pal = PALETTES[look]
  const sprites = bakeSprites(k, cfg, s, look, pal)
  NoMouse.setFree(false)
  const inst = {
    k,
    s,
    pal,
    sprites,
    words: paintDialogWords(k, cfg, s, look, pal),
    onYes: cfg.onYes,
    onNo: cfg.onNo,
    onSelect: cfg.onSelect,
    phase: PHASE_CLOSED,
    selected: CHOICE_YES,
    closeHovered: false,
    lastMouse: null,
    pivotX: k.width() / 2,
    restY: k.height() / 2 - sprites.boardH / 2,
    y: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    veil: 0,
    boardAlpha: 1,
    breakT: 0,
    onGone: null,
    time: 0,
    pops: [0, 0],
    vines: buildVineShapes(),
    hang: HANGS[look],
    roots: sprites.roots.map(() => newStrip(k, VINE_SEGMENTS)),
    tails: sprites.tails.map(() => newStrip(k, TAIL_SEGMENTS))
  }
  k.add([k.z(cfg.z), { update: () => onUpdate(inst), draw: () => onDraw(inst), destroy: () => CrispWords.release() }])
  return inst
}

/**
 * Waits for the pictures a look is painted with (once per page): a
 * dialog of it is created only after it.
 * @param {string} look - Look of the board (LOOKS)
 * @returns {Promise<void>}
 */
export function loadConfirmDialogArt(look) {
  return DialogArt.load(ARTS[look])
}

/**
 * Drops the board in on its vines with "Yes" highlighted.
 * @param {Object} inst - Dialog inst
 */
export function open(inst) {
  if (inst.phase !== PHASE_CLOSED) return
  inst.phase = PHASE_OPEN
  inst.selected = CHOICE_YES
  inst.closeHovered = false
  inst.y = -inst.sprites.boardH - DROP_EXTRA * inst.s
  inst.vy = 0
  inst.angle = (Math.random() < 0.5 ? -1 : 1) * OPEN_SWING_DEG
  inst.angVel = 0
  inst.boardAlpha = 1
  inst.pops = [0, 0]
  inst.lastMouse = { x: inst.k.mousePos().x, y: inst.k.mousePos().y }
  NoMouse.setFree(true)
}

/**
 * Pulls the board back up without acting.
 * @param {Object} inst - Dialog inst
 */
export function close(inst) {
  if (inst.phase !== PHASE_OPEN) return
  inst.phase = PHASE_OUT
  inst.angVel += SWING_KICK
  NoMouse.setFree(false)
}

/**
 * @param {Object} inst - Dialog inst
 * @returns {boolean} True while the dialog is on screen (including its
 *   enter / exit motion) and while something waits for it to be gone
 *   (whenGone), so the scene keeps its own input off
 */
export function isOpen(inst) {
  return inst.phase !== PHASE_CLOSED || Boolean(inst.onGone)
}

/**
 * @param {Object} inst - Dialog inst
 * @returns {boolean} True while the board hangs open, waiting for its answer
 */
export function isHanging(inst) {
  return inst.phase === PHASE_OPEN
}

/**
 * Calls fn once nothing of the dialog is left on screen — its board up or
 * broken and its veil lifted: at once when that is so already. What must
 * not be seen over the dialog (a loader coming in over the scene's last
 * frame) starts from here. Till fn is called the dialog counts as open
 * (isOpen).
 * @param {Object} inst - Dialog inst
 * @param {Function} fn - Called once (a later ask replaces one still waiting)
 */
export function whenGone(inst, fn) {
  if (!isShown(inst)) return fn()
  inst.onGone = fn
}

/**
 * Moves the highlight to the other tag (two tags, so any step wraps).
 * @param {Object} inst - Dialog inst
 * @param {number} delta - Step (sign only)
 */
export function moveSelection(inst, delta) {
  if (inst.phase !== PHASE_OPEN) return
  select(inst, (inst.selected + delta + CHOICE_COUNT) % CHOICE_COUNT)
}

/**
 * Confirms the highlighted tag: "Yes" breaks the board (it falls, spinning
 * and fading; the action follows), "No" jolts the camera lightly, pulls
 * the board up and calls onNo.
 * @param {Object} inst - Dialog inst
 */
export function confirm(inst) {
  if (inst.phase !== PHASE_OPEN) return
  if (inst.selected === CHOICE_YES) {
    breakBoard(inst)
    return
  }
  inst.k.shake(NO_SHAKE)
  close(inst)
  inst.onNo?.()
}

/**
 * Mouse movement over a tag highlights it; the twig cross lights up while
 * hovered.
 * @param {Object} inst - Dialog inst
 * @returns {boolean} True when the pointer is over a tag or the cross
 */
export function updatePointer(inst) {
  if (inst.phase !== PHASE_OPEN) return false
  const mouse = inst.k.mousePos()
  const moved = !inst.lastMouse || mouse.x !== inst.lastMouse.x || mouse.y !== inst.lastMouse.y
  inst.lastMouse = { x: mouse.x, y: mouse.y }
  const hit = tagUnderPointer(inst)
  moved && hit != null && select(inst, hit)
  inst.closeHovered = isPointerOverClose(inst)
  return hit != null || inst.closeHovered
}

/**
 * A click on the twig cross closes the dialog, a click on a tag confirms
 * it; a click elsewhere is swallowed.
 * @param {Object} inst - Dialog inst
 */
export function click(inst) {
  if (inst.phase !== PHASE_OPEN) return
  if (isPointerOverClose(inst)) {
    inst.k.shake(NO_SHAKE)
    close(inst)
    return
  }
  const hit = tagUnderPointer(inst)
  if (hit == null) return
  inst.selected = hit
  confirm(inst)
}
function select(inst, index) {
  if (index === inst.selected) return
  inst.selected = index
  inst.pops[index] = 1
  inst.angVel += (index === CHOICE_YES ? -1 : 1) * SWING_KICK
  inst.onSelect?.()
}
//
// "Yes": hard camera jolt, then the board — thrown up a little — drops,
// spins and fades (no leaves fly off it); onYes runs when that has played.
//
function breakBoard(inst) {
  inst.phase = PHASE_BREAK
  inst.breakT = 0
  inst.vy = -BREAK_UP * inst.s
  inst.angVel = (Math.random() < 0.5 ? -1 : 1) * BREAK_SPIN
  inst.k.shake(YES_SHAKE)
  NoMouse.setFree(false)
}
function onUpdate(inst) {
  const dt = Math.min(inst.k.dt(), MAX_DT)
  updateVeil(inst, dt)
  if (inst.phase === PHASE_CLOSED) return tellGone(inst)
  inst.time += dt
  updateBoard(inst, dt)
  inst.pops = inst.pops.map(p => p * Math.exp(-SELECT_POP_DECAY * dt))
}
//
// Whether anything of the dialog is drawn: its board, or its veil still
// lifting after it.
//
function isShown(inst) {
  return inst.phase !== PHASE_CLOSED || inst.veil > 0
}
//
// The one who waits for the dialog to be gone (whenGone) is told, once the
// veil has lifted after the board.
//
function tellGone(inst) {
  if (!inst.onGone || isShown(inst)) return
  const fn = inst.onGone
  inst.onGone = null
  fn()
}
//
// The veil comes over the scene while the board hangs open and lifts off
// it otherwise — on after the board is gone too, down to nothing (the
// board is up off the screen sooner than the veil has lifted: eased only
// while the board moved, the veil stopped part way and the scene behind
// stayed darkened for good).
//
function updateVeil(inst, dt) {
  const open = inst.phase === PHASE_OPEN
  if (!open && inst.veil === 0) return
  inst.veil += ((open ? 1 : 0) - inst.veil) * Math.min(1, dt * VEIL_SPEED)
  !open && inst.veil < VEIL_GONE && (inst.veil = 0)
}
//
// Spring toward the rest height (or above the screen while leaving), damped
// pendulum swing; while breaking the board falls, spins and fades instead.
//
function updateBoard(inst, dt) {
  if (inst.phase === PHASE_CLOSED) return
  inst.angVel += (-inst.angle * SWING_K - inst.angVel * SWING_DAMP) * dt
  inst.angle += inst.angVel * dt
  if (inst.phase === PHASE_BREAK) {
    inst.vy += BREAK_FALL_GRAVITY * inst.s * dt
    inst.y += inst.vy * dt
    inst.angle += inst.angVel * dt
    inst.boardAlpha = Math.max(0, inst.boardAlpha - dt / BREAK_FADE)
    inst.breakT += dt
    if (inst.breakT < BREAK_DURATION) return
    inst.phase = PHASE_CLOSED
    inst.onYes()
    return
  }
  const hiddenY = -inst.sprites.boardH - EXIT_EXTRA * inst.s
  const target = inst.phase === PHASE_OUT ? hiddenY : inst.restY
  inst.vy += ((target - inst.y) * SPRING_K - inst.vy * SPRING_DAMP) * dt
  inst.y += inst.vy * dt
  inst.phase === PHASE_OUT && inst.y <= hiddenY + 1 && (inst.phase = PHASE_CLOSED)
}
//
// Board angle: its look's idle sway on top of the pendulum
// (degrees; see HANGS).
//
function boardAngle(inst) {
  return inst.angle + Math.sin(inst.time * IDLE_SWAY_SPEED) * inst.hang.swayDeg
}
//
// The X of the board's top middle, swung from side to side (see HANGS).
//
function boardX(inst) {
  return inst.pivotX + Math.sin(inst.time * IDLE_SWAY_SPEED - SWAY_LAG) * inst.hang.swayX * inst.s
}
//
// Board-local point (origin at the top centre of the plank) → screen.
//
function toWorld(inst, local) {
  const a = boardAngle(inst) * DEG
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  return {
    x: boardX(inst) + local.x * cos - local.y * sin,
    y: inst.y + local.x * sin + local.y * cos
  }
}
function toLocal(inst, point) {
  const a = boardAngle(inst) * DEG
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const dx = point.x - boardX(inst)
  const dy = point.y - inst.y
  return { x: dx * cos + dy * sin, y: -dx * sin + dy * cos }
}
function isPointerOverClose(inst) {
  const p = toLocal(inst, inst.k.mousePos())
  const c = inst.sprites.closeAt
  const half = inst.sprites.closeSize * inst.s / 2
  return Math.abs(p.x - c.x) <= half && Math.abs(p.y - c.y) <= half
}
function tagUnderPointer(inst) {
  const p = toLocal(inst, inst.k.mousePos())
  const { w, h } = inst.sprites.tagSize
  const halfW = w * inst.s / 2
  const halfH = h * inst.s / 2
  const index = inst.sprites.tagsAt.findIndex(t => Math.abs(p.x - t.x) <= halfW && Math.abs(p.y - t.y) <= halfH)
  return index < 0 ? null : index
}
//
// Veil, the roots it hangs on and their tails, then the board, tags and cross over them (the
// roots' ends are bound on it).
//
function onDraw(inst) {
  inst.phase === PHASE_CLOSED && hideWords(inst)
  if (!isShown(inst)) return
  const { k, sprites } = inst
  inst.veil > 0 && k.drawSprite({
    sprite: sprites.vignette,
    pos: k.vec2(0, 0),
    width: k.width(),
    height: k.height(),
    opacity: inst.veil * VEIL_OPACITY
  })
  if (inst.phase === PHASE_CLOSED) return
  inst.phase !== PHASE_BREAK && drawRoots(inst)
  drawTails(inst)
  drawBoard(inst)
}
//
// The two roots it hangs on, each from over the screen to its tie on the
// board. Its picture lies from the tie up, as long as at rest: while
// the board comes down, the root comes down with it, never squeezed.
//
function drawRoots(inst) {
  const { k, s, sprites } = inst
  sprites.tiesAt.forEach((tie, i) => {
    const bottom = toWorld(inst, tie)
    const top = { x: inst.pivotX + tie.x, y: VINE_TOP * s }
    if (bottom.y <= top.y) return
    const shown = Math.min(1, (bottom.y - top.y) / sprites.rootLong)
    layStrip(inst.roots[i], vinePath(inst, inst.vines[i], top, bottom), sprites.rootHalf, 1 - shown)
    drawStrip(k, inst.roots[i], sprites.roots[i], 1)
  })
}
//
// The roots' tails, hanging out from under the board and falling with it.
//
function drawTails(inst) {
  const { k, sprites } = inst
  sprites.tailTiesAt.forEach((tie, i) => {
    layStrip(inst.tails[i], tailPath(inst, tie, i), sprites.tailHalf, 0)
    drawStrip(k, inst.tails[i], sprites.tails[i], inst.boardAlpha)
  })
}
function drawStrip(k, { pts, uv, indices }, sprite, opacity) {
  const tex = textureOf(k, sprite)
  tex && k.drawPolygon({ pts, uv, indices, tex, opacity })
}
function textureOf(k, name) {
  return k.getSprite(name)?.data?.frames?.[0]?.tex
}
//
// A tail's way from its tie down, swaying the more the lower (see TAIL_SWAY), on the
// screen.
//
function tailPath(inst, tie, i) {
  const { s, sprites } = inst
  const pts = []
  for (let n = 0; n <= TAIL_SEGMENTS; n++) {
    const t = n / TAIL_SEGMENTS
    const sway = Math.sin(inst.time * TAIL_HZ * TAU + i * Math.PI) * TAIL_SWAY * s * t * t
    pts.push(toWorld(inst, { x: tie.x + sway, y: tie.y + sprites.tailLong * t }))
  }
  return pts
}
//
// A strip along a way of `segments` pieces: its two sides' points, its
// picture's coordinates on them (across it, along it), its triangles.
//
function newStrip(k, segments) {
  const pts = []
  const uv = []
  const indices = []
  for (let i = 0; i <= segments; i++) {
    pts.push(k.vec2(0, 0), k.vec2(0, 0))
    uv.push(k.vec2(0, i / segments), k.vec2(1, i / segments))
    const a = i * 2
    i < segments && indices.push(a, a + 1, a + 3, a, a + 3, a + 2)
  }
  return { pts, uv, indices }
}
//
// A strip laid along a way's points, `half` px either side of it (square
// to it at each point: its way there between the points either side),
// its picture from v1 of its length to its end along it (by the way's length).
//
function layStrip(strip, path, half, v1) {
  let total = 0
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y)
  let run = 0
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(path.length - 1, i + 1)]
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = -(b.y - a.y) / long * half
    const ny = (b.x - a.x) / long * half
    i > 0 && (run += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y))
    const v = v1 + (1 - v1) * run / (total || 1)
    strip.pts[i * 2].x = path[i].x + nx
    strip.pts[i * 2].y = path[i].y + ny
    strip.pts[i * 2 + 1].x = path[i].x - nx
    strip.pts[i * 2 + 1].y = path[i].y - ny
    strip.uv[i * 2].y = v
    strip.uv[i * 2 + 1].y = v
  }
}
//
// Fixed random shape of each vine (bow, waves, kinks), seeded so it never
// changes between visits.
//
function buildVineShapes() {
  const rng = createSeededRandom(VINE_SEED)
  return [0, 1].map(() => ({
    bow: (rng() - 0.5) * 2 * VINE_BOW_MAX,
    amp: VINE_WAVE_AMP_MIN + rng() * VINE_WAVE_AMP_RANGE,
    waves: VINE_WAVE_COUNT_MIN + rng() * VINE_WAVE_COUNT_RANGE,
    phase: rng() * Math.PI * 2,
    kinkPhase: rng() * Math.PI * 2
  }))
}
//
// Polyline of one vine between its top and its nail: sideways offset (bow,
// waves, small kinks) under a sin envelope so both ends stay pinned.
//
function vinePath(inst, shape, top, bottom) {
  const { s } = inst
  const dx = bottom.x - top.x
  const dy = bottom.y - top.y
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const writhe = inst.time * VINE_WRITHE_SPEED
  const pts = []
  for (let i = 0; i <= VINE_SEGMENTS; i++) {
    const t = i / VINE_SEGMENTS
    const envelope = Math.sin(t * Math.PI)
    const wave = Math.sin(t * Math.PI * 2 * shape.waves + shape.phase + writhe) * shape.amp
    const kink = Math.sin(t * Math.PI * 2 * VINE_KINK_COUNT + shape.kinkPhase) * VINE_KINK_AMP
    const off = (shape.bow + wave + kink) * envelope * BEND * s
    pts.push({ x: top.x + dx * t + nx * off, y: top.y + dy * t + ny * off })
  }
  return pts
}
//
// Board, tags (selected pulses, a change of choice pops it) and the cross,
// all following the board's position and angle.
//
function drawBoard(inst) {
  const { k, sprites } = inst
  const angle = boardAngle(inst)
  const opacity = inst.boardAlpha
  k.drawSprite({
    sprite: sprites.board,
    pos: k.vec2(boardX(inst), inst.y),
    anchor: k.vec2(sprites.boardAnchorX, sprites.boardAnchorY),
    angle,
    opacity
  })
  CrispWords.show(inst.words.board, { x: boardX(inst), y: inst.y }, angle, 1, opacity)
  sprites.tagsAt.forEach((at, i) => {
    const selected = i === inst.selected
    const pulse = selected ? SELECTED_PULSE_AMP * Math.sin(inst.time * SELECTED_PULSE_SPEED) : 0
    const scale = 1 + pulse + inst.pops[i] * SELECT_POP
    const p = toWorld(inst, at)
    const { normal, selected: chosen } = inst.words.tags[i]
    CrispWords.show(selected ? chosen : normal, p, angle, scale, opacity)
    CrispWords.hide(selected ? normal : chosen)
    k.drawSprite({
      sprite: selected ? sprites.tags[i].selected : sprites.tags[i].normal,
      pos: k.vec2(p.x, p.y),
      anchor: 'center',
      angle,
      scale: k.vec2(scale, scale),
      opacity
    })
  })
  const c = toWorld(inst, sprites.closeAt)
  k.drawSprite({
    sprite: inst.closeHovered ? sprites.close.hovered : sprites.close.normal,
    pos: k.vec2(c.x, c.y),
    anchor: 'center',
    angle: angle + (inst.closeHovered ? CLOSE_HOVER_TILT : 0),
    opacity
  })
}
//
// Every bake (board, tag states, cross states, what it hangs on, vignette),
// once per k and scale; plus the
// board-local spots of the tags, the cross and where it hangs.
//
function bakeSprites(k, cfg, s, look, pal) {
  const art = ARTS[look]
  const { boardH, picture, tags, crossAt, crossW, ties, tailTies, root, tail } = art.layout
  const key = `${SPRITE_PREFIX}-${look}-${Math.round(s * 1000)}`
  const load = (name, bake) => {
    k.getSprite(name) || k.loadSprite(name, bake(), { singular: true, filter: 'linear' })
    return name
  }
  const rootLong = k.height() * HALF - boardH * s * HALF + (ties[0].y - VINE_TOP) * s
  return {
    vignette: load(`${SPRITE_PREFIX}-${look}-vignette-${k.width()}x${k.height()}`, () => bakeVignette(k.width(), k.height(), pal)),
    board: load(`${key}-board`, () => bakeBoard(art, s)),
    tags: [cfg.yesLabel, cfg.noLabel].map((label, i) => ({
      normal: load(`${key}-tag-${i}`, () => bakeTag(art, label, s, false)),
      selected: load(`${key}-tag-${i}-selected`, () => bakeTag(art, label, s, true))
    })),
    close: {
      normal: load(`${key}-close`, () => bakeCross(art, s, false)),
      hovered: load(`${key}-close-hovered`, () => bakeCross(art, s, true))
    },
    roots: ties.map((_, i) => load(`${key}-root-${k.height()}-${i}`, () => bakeRoot(art, s, rootLong, i))),
    rootLong,
    rootHalf: root.w * s * HALF,
    tiesAt: ties.map(tie => scaled(tie, s)),
    tails: tailTies.map((_, i) => load(`${key}-tail-${i}`, () => bakeTail(art, s, i))),
    tailLong: tail && tail.h * s,
    tailHalf: tail && tail.w * s * HALF,
    tailTiesAt: tailTies.map(tie => scaled(tie, s)),
    boardH: boardH * s,
    boardAnchorX: -picture.x / picture.w * 2 - 1,
    boardAnchorY: -picture.y / picture.h * 2 - 1,
    tagsAt: tags.at.map(at => scaled(at, s)),
    tagSize: tags,
    closeAt: scaled(crossAt, s),
    closeSize: crossW
  }
}
function scaled({ x, y }, s) {
  return { x: x * s, y: y * s }
}
//
// A root it hangs on, `long` px of it (a texture of its own: its strip's
// coordinates are the texture's own).
//
function bakeRoot(art, s, long, i) {
  const fine = Math.min(ROOT_BAKE, HANGING_MOST / long)
  const canvas = newCanvas(art.layout.root.w * s * fine, long * fine)
  const ctx = canvas.getContext('2d')
  ctx.scale(s * fine, s * fine)
  DialogArt.paintRoot(art, ctx, long / s, i)
  applyForestFilmGrainToCanvas(canvas, VINE_SEED + i)
  return canvas
}
//
// A root's tail, painted as fine.
//
function bakeTail(art, s, i) {
  const { w, h } = art.layout.tail
  const canvas = newCanvas(w * s * ROOT_BAKE, h * s * ROOT_BAKE)
  const ctx = canvas.getContext('2d')
  ctx.scale(s * ROOT_BAKE, s * ROOT_BAKE)
  DialogArt.paintTail(art, ctx, i)
  applyForestFilmGrainToCanvas(canvas, TAIL_SEED + i)
  return canvas
}
//
// The board.
//
function bakeBoard(art, s) {
  const { picture } = art.layout
  const canvas = newCanvas(picture.w * s, picture.h * s)
  const ctx = canvas.getContext('2d')
  ctx.scale(s, s)
  DialogArt.paintBoard(art, ctx)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
}
//
// The dialog's words on sheets of their own: the question with the note under it, and each answer
// as it is chosen and as it is not.
//
function paintDialogWords(k, cfg, s, look, pal) {
  const { question: head, note: small, tags: { size, most } } = ARTS[look].layout
  const wide = Math.max(head.most, small.most)
  const top = head.y - head.size * LINE_ROOM
  const board = { x: -wide * HALF, y: top, w: wide, h: small.y + small.size * LINE_ROOM - top }
  const tag = { x: -most * HALF, y: -size * LINE_ROOM, w: most, h: size * LINE_ROOM * 2 }
  const paintLabel = (label, color, shade) => CrispWords.create(k, tag, s, ctx => paintWords(ctx, label, 0, { y: 0, size, most }, color, shade))
  return {
    board: CrispWords.create(k, board, s, ctx => {
      paintWords(ctx, cfg.question, 0, head, pal.text, pal.textShadow)
      cfg.note && paintWords(ctx, cfg.note, 0, small, pal.note, pal.textShadow)
    }),
    tags: [cfg.yesLabel, cfg.noLabel].map(label => ({ normal: paintLabel(label, pal.text, pal.textShadow), selected: paintLabel(label, pal.tagSelectedText, pal.tagSelectedShadow) }))
  }
}
function hideWords({ words }) {
  CrispWords.hide(words.board)
  words.tags.forEach(({ normal, selected }) => {
    CrispWords.hide(normal)
    CrispWords.hide(selected)
  })
}
//
// Words (see WORDS), their middle at x and `y`, `size` design px or as
// much smaller as makes them no wider than `most`. Letters that join (Arabic, Hindi) are set close.
//
function paintWords(ctx, words, x, { y, size, most }, color, shade) {
  const family = CFG.visual.fonts.dialog
  const apart = JOINED.test(words) ? 0 : WORDS.apart
  const px = TextLine.fitSize([words], size, family, most * (1 - apart * WORDS.wide))
  ctx.save()
  ctx.font = `${px}px ${family}`
  ctx.letterSpacing = `${px * apart}px`
  ctx.direction = Locale.direction()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = px * WORDS.swell
  ctx.strokeStyle = ctx.fillStyle = shade
  ctx.globalAlpha = WORDS.dim
  ctx.strokeText(words, x, y + px * WORDS.deep)
  ctx.fillText(words, x, y + px * WORDS.deep)
  ctx.globalAlpha = 1
  ctx.strokeStyle = ctx.fillStyle = color
  ctx.strokeText(words, x, y)
  ctx.fillText(words, x, y)
  ctx.restore()
}
//
// One answer's plank.
//
function bakeTag(art, label, s, selected) {
  const { plank: { w, h } } = art.layout
  const canvas = newCanvas(w * s, h * s)
  const ctx = canvas.getContext('2d')
  ctx.scale(s, s)
  ctx.translate(w * HALF, h * HALF)
  DialogArt.paintTag(art, ctx, selected)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + label.length + (selected ? 1 : 0))
  return canvas
}
//
// The cross.
//
function bakeCross(art, s, hovered) {
  const size = art.layout.crossW * s
  const canvas = newCanvas(size, size)
  const ctx = canvas.getContext('2d')
  ctx.translate(size * HALF, size * HALF)
  ctx.scale(s, s)
  DialogArt.paintCross(art, ctx, hovered)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + (hovered ? 2 : 3))
  return canvas
}
//
// Soft radial veil: light in the middle, dark toward the edges.
//
function bakeVignette(width, height, pal) {
  const w = Math.max(1, Math.round(width * VIGNETTE_SCALE))
  const h = Math.max(1, Math.round(height * VIGNETTE_SCALE))
  const canvas = newCanvas(w, h)
  const ctx = canvas.getContext('2d')
  const radius = Math.hypot(w, h) / 2
  const gradient = ctx.createRadialGradient(w / 2, h / 2, radius * VIGNETTE_INNER, w / 2, h / 2, radius)
  const [r, g, b] = parseHex(pal.veil)
  gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${VIGNETTE_CENTER_ALPHA})`)
  gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${VIGNETTE_EDGE_ALPHA})`)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
  return canvas
}
function newCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  return canvas
}
