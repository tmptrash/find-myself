import * as Locale from '../utils/locale.js'
import * as TextLine from '../utils/text-line.js'
import { CFG } from '../cfg.js'
import { getRGB, parseHex } from '../utils/helper.js'
import * as NoMouse from '../utils/no-mouse.js'
import { createSeededRandom } from '../utils/seeded-random.js'
import { isTouchDevice } from '../utils/touch-input.js'
import { applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import { lazyPicture, pictureOf } from '../sections/forest/utils/forest-picture.js'
//
// Global Yes / No confirm dialog, usable from any scene, drawn as a forest
// signboard: a wooden board (the plank picture assets/forest/dialog.png,
// loaded with this module) hangs on two crooked leafy vines from the top of the screen, over a vignette that darkens the
// scene's edges. The answers are small wooden tags painted on the board (the
// selected one glows gold and sprouts a leaf); a twig cross in the corner
// closes it. Colours: CFG palette `confirmDialog`.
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
// Looks: the forest signboard (default) or the cave's — a soil plate
// (cfg.paintPlate) hung on two of the cave's roots gripping it and threaded
// through it (cfg.rootArt, see ROOT_W), small plates for the answers. Each
// look has its own
// palette (CFG `confirmDialog` / `confirmDialogCave`) and its own way of
// hanging (HANGS). A note (cfg.note) may stand under the question in small
// letters (NOTE_SIZE).
//
export const LOOKS = {
  FOREST: 'forest',
  CAVE: 'cave'
}
const PALETTES = {
  [LOOKS.FOREST]: CFG.visual.colors.palette.confirmDialog,
  [LOOKS.CAVE]: CFG.visual.colors.palette.confirmDialogCave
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
// Board: its width, padding around the question and the tag row, and the
// ragged outline the tags take a share of (vertex step, chamfered
// corners). A plate
// (cfg.paintPlate) shows its face only cfg.plateFaceDrop px under its top:
// the question goes that much lower, so it has as much plate over it as
// the tags have under them (BOARD_PAD_BOTTOM).
//
const BOARD_W = 640
//
// The board never takes more than this share of the screen width, so it
// fits an upright phone.
//
const BOARD_MAX_SCREEN_SHARE = 0.92
const BOARD_PAD_TOP = 48
const BOARD_PAD_BOTTOM = 40
const BOARD_EDGE_STEP = 40
const BOARD_CHAMFER = 9
const BOARD_LIT_H = 5
const BOARD_LIT_ALPHA = 0.5
//
// The plank picture and the board's rect on it (px).
//
const BOARD_PICTURE_URL = 'forest/compact/dialog.webp'
const BOARD_PICTURE_RECT = { x: 32, y: 251, w: 1472, h: 558 }
//
// Cave board: its cross sits in the plate's top-right corner
// (PLATE_CLOSE_INSET from its right side, PLATE_CLOSE_Y under its top),
// inside its rim and right of the question; what hangs off its lower edge
// has PLATE_HANG_ROOM px more baked under the board.
//
const PLATE_CLOSE_INSET = 50
const PLATE_CLOSE_Y = 70
const PLATE_HANG_ROOM = 64
//
// How strongly a selected tag of the cave look is pulled toward the
// selected colour, how far past a tag its plate is painted before the cut
// (design px).
//
const PLATE_SELECTED_TINT = 0.35
const PLATE_TAG_BLEED = 60
const PLATE_SEED = 7131
//
// Painted question text with a dark shadow.
//
const QUESTION_SIZE = 26
const TEXT_LINE_HEIGHT = 1.15
const QUESTION_LINE_GAP = 10
const QUESTION_SHADOW = 2
const QUESTION_TO_TAGS = 34
//
// Longer words are set smaller: the question's and the note's lines no wider
// than QUESTION_MOST px, a tag's label than TAG_TEXT_MOST.
//
const QUESTION_MOST = 500
const TAG_TEXT_MOST = 130
//
// The note under the question: NOTE_SIZE letters NOTE_GAP px under it.
//
const NOTE_SIZE = 17
const NOTE_GAP = 12
//
// Answer tags.
//
const TAG_W = 150
const TAG_H = 54
const TAG_GAP = 48
const TAG_JITTER = 1.5
const TAG_CONTOUR = 2.5
const TAG_TEXT_SIZE = 24
//
// Sprout on the selected tag: two leaves from its top-left corner (offset,
// angles in radians, the second one shorter).
//
const TAG_SPROUT_LEAF = 13
const TAG_SPROUT_X = 6
const TAG_SPROUT_Y = 2
const TAG_SPROUT_ANGLES = [-2.3, -1.2]
const TAG_SPROUT_SECOND_SCALE = 0.8
const TAG_LIT_SCALE = 0.6
const TAG_CHAMFER_SCALE = 0.6
const TAG_EDGE_STEP_SCALE = 0.5
//
// Vines from the top of the screen to two nails on the board.
//
const VINE_ATTACH_FRAC = 0.36
const VINE_NAIL_Y = 8
const VINE_NAIL_R = 4
const VINE_NAIL_GLINT = 0.35
const VINE_TOP_Y = -20
const VINE_W = 5
const VINE_LIGHT_W = 2
//
// Each vine is a crooked polyline: a sideways bow plus a few waves of random
// amplitude and phase, faded to zero at both ends so it still starts above
// the screen and ends on its nail, slowly writhing. Leaves sprout from the
// vine itself, alternating sides, angled down along it.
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
const VINE_SEED = 4243
const VINE_LEAF_TS = [0.16, 0.3, 0.44, 0.58, 0.72, 0.86]
const VINE_LEAF_SCALE = 1.8
const VINE_LEAF_ANGLE = 50
//
// Cave look's roots (cfg.rootArt: cave-dialog-root.js — the cave's roots
// and the holes in the plate they go through): it hangs on
// two roots — each from ROOT_TOP px over the screen's top down to its spot
// on the board, into a hole in the plate there (rootArt.paintHole, baked
// on the plate) ROOT_HOLE_IN px under the plate's top edge (its face's
// top: painted no bigger than at full size), on inside it, out of another
// hole ROOT_HOLE_IN px over its bottom ROOT_SLANT px further out, and on
// ROOT_TAIL px under it — bound round either edge —, its tail
// swaying TAIL_SWAY px at TAIL_HZ — laid along that way as a strip ROOT_W
// px wide, VINE_SEGMENTS pieces over the board and TAIL_SEGMENTS under it,
// none where it is inside the board (its picture painted as long as that
// way is at rest, ROOT_BAKE times finer, grained: ROOT_SEED on; told
// where on it the board's edges are, for its bindings).
//
const ROOT_W = 110
const ROOT_TOP = -60
const ROOT_HOLE_IN = 24
const ROOT_SLANT = 12
const ROOT_TAIL = 130
const TAIL_SWAY = 6
const TAIL_HZ = 0.4
const TAIL_SEGMENTS = 10
const ROOT_BAKE = 2
const ROOT_SEED = 7151
//
// Twig cross in the board's top-right corner.
//
const CLOSE_SIZE = 36
const CLOSE_INSET = 14
const CLOSE_ARM = 0.32
const CLOSE_TWIG_W = 4
const CLOSE_CONTOUR = 2
const CLOSE_HOVER_TILT = 12
const CLOSE_NUB_AT = 0.3
const CLOSE_NUB_X = 0.35
const CLOSE_NUB_Y = 0.25
//
// Leaf sprites (vines, sprouts).
//
const LEAF_LEN = 16
const LEAF_W = 0.42
const LEAF_CONTOUR = 1.2
const LEAF_BULGE_AT = 0.45
const LEAF_RIB_FROM = 0.1
const LEAF_RIB_TO = 0.8
const LEAF_BAKE_PAD = 0.3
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
// How each look hangs: its tilt at rest (`sag` deg: its right end the
// lower) and its sway as it waits — `swayDeg` round and `swayX` px from
// side to side (SWAY_LAG rad after its turn), at IDLE_SWAY_SPEED: the
// forest board barely swaying, the cave's plate swinging on its roots.
//
const HANGS = {
  [LOOKS.FOREST]: { sag: 0, swayX: 0, swayDeg: IDLE_SWAY_DEG },
  [LOOKS.CAVE]: { sag: 4.5, swayX: 9, swayDeg: 1.8 }
}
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
const BAKE_PAD = 26
const SPRITE_PREFIX = 'confirm-dialog-v6'
const GRAIN_SEED = 8221
const boardPictureLoad = lazyPicture(BOARD_PICTURE_URL)
let boardPicture = null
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
 * @param {string} [cfg.look=LOOKS.FOREST] - Look of the board (forest signboard or cave plate)
 * @param {Function} [cfg.paintPlate] - Cave look: paints the board and the tags as plates,
 *   (ctx, x, y, w, h, seed, bare) filling that rect of a canvas (bare: a tag, nothing laid in it)
 * @param {number} [cfg.plateFaceDrop=0] - How far under a plate's top (px, painted at full size) its face begins
 * @param {Object} [cfg.rootArt] - Cave look: the roots it hangs on (see ROOT_W) — paintRoot(w, h, seed, shares): a picture w × h, the root going into the board, coming out of it and crossing its edges at those shares of its length; paintHole(ctx, x, y, s, seed): a hole a root goes in by or comes out of
 * @returns {Object} Dialog inst
 */
export function create(cfg) {
  const { k } = cfg
  const side = isTouchDevice() && k.width() > k.height()
  const s = Math.min(k.height() / (side ? SIDE_REF_HEIGHT : REF_HEIGHT), k.width() * BOARD_MAX_SCREEN_SHARE / BOARD_W)
  const look = cfg.look ?? LOOKS.FOREST
  const pal = PALETTES[look]
  const sprites = bakeSprites(k, cfg, s, look, pal)
  NoMouse.setFree(false)
  const inst = {
    k,
    s,
    pal,
    sprites,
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
    strips: sprites.roots ? sprites.roots.map(() => ({ top: newStrip(k, VINE_SEGMENTS), tail: newStrip(k, TAIL_SEGMENTS) })) : null
  }
  k.add([k.z(cfg.z), { update: () => onUpdate(inst), draw: () => onDraw(inst) }])
  return inst
}

/**
 * Waits for the forest board's plank picture (once per page): a dialog is
 * created only after it.
 * @returns {Promise<void>}
 */
export async function loadConfirmDialogArt() {
  boardPicture ??= await pictureOf(boardPictureLoad)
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
// Board angle: its look's sag and idle sway on top of the pendulum
// (degrees; see HANGS).
//
function boardAngle(inst) {
  return inst.angle + inst.hang.sag + Math.sin(inst.time * IDLE_SWAY_SPEED) * inst.hang.swayDeg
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
  const half = CLOSE_SIZE * inst.s / 2
  return Math.abs(p.x - c.x) <= half && Math.abs(p.y - c.y) <= half
}
function tagUnderPointer(inst) {
  const p = toLocal(inst, inst.k.mousePos())
  const halfW = TAG_W * inst.s / 2
  const halfH = TAG_H * inst.s / 2
  const index = inst.sprites.tagsAt.findIndex(t => Math.abs(p.x - t.x) <= halfW && Math.abs(p.y - t.y) <= halfH)
  return index < 0 ? null : index
}
//
// Veil, vines (lines), then every sprite: vine leaves, board, tags, twig
// cross. The cave's roots come down over its plate instead.
//
function onDraw(inst) {
  if (inst.phase === PHASE_CLOSED && inst.veil === 0) return
  const { k, sprites } = inst
  inst.veil > 0 && k.drawSprite({
    sprite: sprites.vignette,
    pos: k.vec2(0, 0),
    width: k.width(),
    height: k.height(),
    opacity: inst.veil * VEIL_OPACITY
  })
  const hanging = inst.phase === PHASE_OPEN || inst.phase === PHASE_OUT
  hanging && !sprites.roots && drawVines(inst)
  inst.phase !== PHASE_CLOSED && drawBoard(inst)
  hanging && sprites.roots && drawRoots(inst)
}
//
// Two crooked vines from above the screen to the board's nails: a dark stem
// with a lighter core, and leaves growing out of the stem.
//
function drawVines(inst) {
  const { k, s, sprites } = inst
  const vine = getRGB(k, inst.pal.vine)
  const vineLight = getRGB(k, inst.pal.vineLight)
  const paths = sprites.nailsAt.map((nail, i) => {
    const bottom = toWorld(inst, nail)
    return vinePath(inst, inst.vines[i], { x: inst.pivotX + nail.x, y: VINE_TOP_Y * s }, bottom)
  })
  paths.forEach(path => k.drawLines({ pts: path.map(p => k.vec2(p.x, p.y)), width: VINE_W * s, color: vine, join: 'round' }))
  paths.forEach(path => k.drawLines({ pts: path.map(p => k.vec2(p.x, p.y)), width: VINE_LIGHT_W * s, color: vineLight, join: 'round' }))
  const leafScale = k.vec2(VINE_LEAF_SCALE, VINE_LEAF_SCALE)
  paths.forEach((path, side) => VINE_LEAF_TS.forEach((t, i) => {
    const at = pointOnPath(path, t)
    const out = (i + side) % 2 === 0 ? 1 : -1
    k.drawSprite({
      sprite: sprites.leaves[i % sprites.leaves.length],
      pos: k.vec2(at.x, at.y),
      anchor: k.vec2(sprites.leafStemAnchorX, 0),
      angle: at.angle / DEG + out * VINE_LEAF_ANGLE,
      scale: leafScale
    })
  }))
}
//
// The two roots it hangs on (see ROOT_W): each from over the screen into
// the board at its spot on it, and out of it again at its other spot — its
// picture's part over the board on the first, its part under it on the
// second (the part between inside the board).
//
function drawRoots(inst) {
  const { k, s, sprites } = inst
  const half = ROOT_W * s * HALF
  sprites.nailsAt.forEach((nail, i) => {
    const tex = k.getSprite(sprites.roots[i])?.data?.frames?.[0]?.tex
    if (!tex) return
    const strips = inst.strips[i]
    const top = { x: inst.pivotX + nail.x, y: ROOT_TOP * s }
    layStrip(strips.top, vinePath(inst, inst.vines[i], top, toWorld(inst, nail)), half, 0, sprites.rootShares.entry)
    layStrip(strips.tail, tailPath(inst, sprites.exitsAt[i], i), half, sprites.rootShares.exit, 1)
    k.drawPolygon({ pts: strips.top.pts, uv: strips.top.uv, indices: strips.top.indices, tex })
    k.drawPolygon({ pts: strips.tail.pts, uv: strips.tail.uv, indices: strips.tail.indices, tex })
  })
}
//
// A root's way under the board: from where it comes out of it down to
// ROOT_TAIL px under the board, its tail swaying (see TAIL_SWAY), on the
// screen.
//
function tailPath(inst, exit, i) {
  const { s, sprites } = inst
  const pts = []
  const long = sprites.boardH + ROOT_TAIL * s - exit.y
  for (let n = 0; n <= TAIL_SEGMENTS; n++) {
    const t = n / TAIL_SEGMENTS
    const sway = Math.sin(inst.time * TAIL_HZ * Math.PI * 2 + i * Math.PI) * TAIL_SWAY * s * t * t
    pts.push(toWorld(inst, { x: exit.x + sway, y: exit.y + long * t }))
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
// its picture from v1 to v2 of its length along it (by the way's length).
//
function layStrip(strip, path, half, v1, v2) {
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
    const v = v1 + (v2 - v1) * run / (total || 1)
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
    const off = (shape.bow + wave + kink) * envelope * s
    pts.push({ x: top.x + dx * t + nx * off, y: top.y + dy * t + ny * off })
  }
  return pts
}
//
// Point and direction (radians) at fraction t along a polyline's points.
//
function pointOnPath(pts, t) {
  const f = t * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  const u = f - i
  const a = pts[i]
  const b = pts[i + 1]
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, angle: Math.atan2(b.y - a.y, b.x - a.x) }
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
    anchor: k.vec2(0, sprites.boardAnchorY),
    angle,
    opacity
  })
  sprites.tagsAt.forEach((at, i) => {
    const selected = i === inst.selected
    const pulse = selected ? SELECTED_PULSE_AMP * Math.sin(inst.time * SELECTED_PULSE_SPEED) : 0
    const scale = 1 + pulse + inst.pops[i] * SELECT_POP
    const p = toWorld(inst, at)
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
// Every bake (board with the question and its note, tag states, cross
// states, leaves, roots, vignette), once per k, scale and text; plus the
// board-local spots of the tags, the cross and the vine nails.
//
function bakeSprites(k, cfg, s, look, pal) {
  const cave = look === LOOKS.CAVE
  const lines = cfg.question.split('\n')
  const lineH = Math.ceil(QUESTION_SIZE * TEXT_LINE_HEIGHT)
  const note = cfg.note ?? ''
  const noteH = note ? NOTE_GAP + Math.ceil(NOTE_SIZE * TEXT_LINE_HEIGHT) : 0
  const text = { lines, lineH, note }
  const questionH = lines.length * lineH + (lines.length - 1) * QUESTION_LINE_GAP + noteH
  const plate = cfg.paintPlate
  const top = cave ? BOARD_PAD_BOTTOM + (cfg.plateFaceDrop ?? 0) * Math.min(1, s) / s : BOARD_PAD_TOP
  const boardH = (top + questionH + QUESTION_TO_TAGS + TAG_H + BOARD_PAD_BOTTOM) * s
  const key = `${SPRITE_PREFIX}-${look}-${Math.round(s * 1000)}-${Locale.language()}-${cfg.question.length}-${note.length}`
  const load = (name, bake) => {
    k.getSprite(name) || k.loadSprite(name, bake())
    return name
  }
  const pad = BAKE_PAD * s
  const hangRoom = cave ? PLATE_HANG_ROOM * s : 0
  const attachX = BOARD_W * VINE_ATTACH_FRAC * s
  const art = cfg.rootArt
  const nailY = cave ? (cfg.plateFaceDrop ?? 0) * Math.min(1, s) + ROOT_HOLE_IN * s : VINE_NAIL_Y * s
  const nailsAt = [{ x: -attachX, y: nailY }, { x: attachX, y: nailY }]
  const exitsAt = nailsAt.map(nail => ({ x: nail.x + Math.sign(nail.x) * ROOT_SLANT * s, y: boardH - ROOT_HOLE_IN * s }))
  const board = load(`${key}-board`, () => (cave ? bakePlateBoard(text, s, boardH, hangRoom, pal, plate, top, art, [...nailsAt, ...exitsAt]) : bakeBoard(text, s, boardH, pal)))
  const tagsY = (top + questionH + QUESTION_TO_TAGS + TAG_H / 2) * s
  const tagHalfGap = (TAG_W + TAG_GAP) / 2 * s
  const tags = [cfg.yesLabel, cfg.noLabel].map((label, i) => ({
    normal: load(`${key}-tag-${i}`, () => (cave ? bakePlateTag(label, s, false, pal, plate) : bakeTag(label, s, false, pal))),
    selected: load(`${key}-tag-${i}-selected`, () => (cave ? bakePlateTag(label, s, true, pal, plate) : bakeTag(label, s, true, pal)))
  }))
  const close = {
    normal: load(`${key}-close`, () => bakeClose(s, false, pal)),
    hovered: load(`${key}-close-hovered`, () => bakeClose(s, true, pal))
  }
  const leaves = cave ? null : pal.leaf.map((hex, i) => load(`${key}-leaf-${i}`, () => bakeLeaf(s, hex, pal)))
  const leafPad = BAKE_PAD * s * LEAF_BAKE_PAD
  const leafW = Math.ceil(LEAF_LEN * s + leafPad * 2)
  const vignette = load(`${SPRITE_PREFIX}-${look}-vignette-${k.width()}x${k.height()}`, () => bakeVignette(k.width(), k.height(), pal))
  const rootShares = cave ? sharesOf(k, s, boardH, nailY) : null
  const roots = cave ? nailsAt.map((_, i) => loadRoot(k, `${key}-root-${i}`, art.paintRoot, s, rootShares, i)) : null
  const closeX = (BOARD_W / 2 - (cave ? PLATE_CLOSE_INSET : CLOSE_INSET + CLOSE_SIZE / 2)) * s
  const closeY = (cave ? PLATE_CLOSE_Y : CLOSE_INSET + CLOSE_SIZE / 2) * s
  return {
    board,
    tags,
    close,
    leaves,
    roots,
    rootShares,
    exitsAt,
    leafStemAnchorX: (2 * leafPad) / leafW - 1,
    vignette,
    boardH,
    boardAnchorY: (2 * pad) / (boardH + pad * 2 + hangRoom) - 1,
    tagsAt: [{ x: -tagHalfGap, y: tagsY }, { x: tagHalfGap, y: tagsY }],
    closeAt: { x: closeX, y: closeY },
    nailsAt
  }
}
//
// How long a root's way is at rest (see ROOT_W: the board hanging still at
// its rest height) and where on it, as shares of that, it goes into the
// board, comes out of it, and crosses the plate's top edge and its
// bottom edge (each ROOT_HOLE_IN px off a hole).
//
function sharesOf(k, s, boardH, nailY) {
  const over = k.height() / 2 - boardH / 2 + nailY - ROOT_TOP * s
  const inside = boardH - ROOT_HOLE_IN * s - nailY
  const long = over + inside + (ROOT_HOLE_IN + ROOT_TAIL) * s
  return { long, entry: over / long, exit: (over + inside) / long, top: (over - ROOT_HOLE_IN * s) / long, bottom: (over + inside + ROOT_HOLE_IN * s) / long }
}
//
// A root it hangs on (see ROOT_W), painted and loaded on this k once:
// ROOT_W px wide, as long as its way at rest, ROOT_BAKE times finer,
// grained, a texture of its own (laid on a strip: its picture's
// coordinates are the texture's own).
//
function loadRoot(k, name, paint, s, shares, i) {
  if (k.getSprite(name)) return name
  const canvas = paint(ROOT_W * s * ROOT_BAKE, shares.long * ROOT_BAKE, ROOT_SEED + i, shares)
  applyForestFilmGrainToCanvas(canvas, ROOT_SEED + i)
  k.loadSprite(name, canvas, { singular: true, filter: 'linear' })
  return name
}
//
// The signboard: the plank picture, nails for the vines and the painted
// question.
//
function bakeBoard(text, s, boardH, pal) {
  const pad = BAKE_PAD * s
  const w = BOARD_W * s
  const canvas = newCanvas(w + pad * 2, boardH + pad * 2)
  const ctx = canvas.getContext('2d')
  paintBoardPicture(ctx, pad, w, boardH)
  const attachX = w * VINE_ATTACH_FRAC
  const nails = [-attachX, attachX]
  nails.forEach(dx => paintNail(ctx, pad + w / 2 + dx, pad + VINE_NAIL_Y * s, s, pal))
  paintQuestion(ctx, text, pad, w, s, pal)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
}
//
// The plank picture stretched over the board's rect (nothing, should it
// have failed to load).
//
function paintBoardPicture(ctx, pad, w, boardH) {
  if (!boardPicture) return
  const r = BOARD_PICTURE_RECT
  ctx.save()
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(boardPicture, r.x, r.y, r.w, r.h, pad, pad, w, boardH)
  ctx.restore()
}
//
// The cave board: a plate (painted by the caller) with its roots' holes
// (`holes`: board-local spots, painted by `art`) and the painted question.
//
function bakePlateBoard(text, s, boardH, hangRoom, pal, plate, top, art, holes) {
  const pad = BAKE_PAD * s
  const w = BOARD_W * s
  const canvas = newCanvas(w + pad * 2, boardH + pad * 2 + hangRoom)
  const ctx = canvas.getContext('2d')
  paintScaledPlate(ctx, plate, pad, pad, w, boardH, s, PLATE_SEED)
  holes.forEach((at, i) => art.paintHole(ctx, pad + w / 2 + at.x, pad + at.y, s, ROOT_SEED + i))
  paintQuestion(ctx, text, pad, w, s, pal, top)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  return canvas
}
//
// A plate painted as on a full-size board and drawn `s` as big on a
// smaller one (painted at a small board's own size, its soil pieces stayed
// full size: its sides hung down past it); on a bigger one painted at its
// size (never blown up blurry).
//
function paintScaledPlate(ctx, plate, x, y, w, h, s, seed, bare = false) {
  const f = Math.min(1, s)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(f, f)
  plate(ctx, 0, 0, w / f, h / f, seed, bare)
  ctx.restore()
}
//
// The question painted over the board, with a dark shadow, its first
// line `top` design px under the board's top; its note under it in small
// letters (NOTE_SIZE, NOTE_GAP under its last line, the look's `note`
// colour).
//
function paintQuestion(ctx, text, pad, w, s, pal, top = BOARD_PAD_TOP) {
  const { lines, lineH, note } = text
  setFont(ctx, lines, QUESTION_SIZE, QUESTION_MOST, s)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  lines.forEach((line, i) => paintLine(ctx, line, pad + w / 2, pad + (top + i * (lineH + QUESTION_LINE_GAP)) * s, s, pal.text, pal))
  if (!note) return
  setFont(ctx, [note], NOTE_SIZE, QUESTION_MOST, s)
  paintLine(ctx, note, pad + w / 2, pad + (top + lines.length * lineH + (lines.length - 1) * QUESTION_LINE_GAP + NOTE_GAP) * s, s, pal.note, pal)
}
//
// The font for some lines: `size` design px, or as much smaller as makes the
// longest no wider than `most`.
//
function setFont(ctx, lines, size, most, s) {
  const family = CFG.visual.fonts.regularFull
  ctx.font = `${Math.round(TextLine.fitSize(lines, size, family, most) * s)}px ${family}`
  ctx.direction = Locale.direction()
}
//
// One line of text in the font set, over its dark shadow.
//
function paintLine(ctx, line, x, y, s, color, pal) {
  ctx.fillStyle = pal.textShadow
  ctx.fillText(line, x + QUESTION_SHADOW * s, y + QUESTION_SHADOW * s)
  ctx.fillStyle = color
  ctx.fillText(line, x, y)
}
function paintNail(ctx, x, y, s, pal) {
  ctx.fillStyle = pal.contour
  ctx.beginPath()
  ctx.arc(x, y, VINE_NAIL_R * s, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = pal.woodLight
  ctx.beginPath()
  const glint = VINE_NAIL_R * s * VINE_NAIL_GLINT
  ctx.arc(x - glint, y - glint, glint, 0, Math.PI * 2)
  ctx.fill()
}
//
// One answer tag of the forest look: a small ragged plank, dark — or in the selected colour, with a sprout of two leaves on its
// corner — and its painted label.
//
function bakeTag(label, s, selected, pal) {
  const pad = BAKE_PAD * s
  const w = TAG_W * s
  const h = TAG_H * s
  const canvas = newCanvas(w + pad * 2, h + pad * 2)
  const ctx = canvas.getContext('2d')
  const rng = createSeededRandom(GRAIN_SEED + label.length)
  const outline = raggedRectPath(pad, pad, w, h, BOARD_CHAMFER * s * TAG_CHAMFER_SCALE, BOARD_EDGE_STEP * s * TAG_EDGE_STEP_SCALE, TAG_JITTER * s, rng)
  ctx.fillStyle = selected ? pal.tagSelected : pal.tag
  ctx.fill(outline)
  ctx.save()
  ctx.clip(outline)
  ctx.globalAlpha = BOARD_LIT_ALPHA
  ctx.fillStyle = pal.woodLight
  ctx.fillRect(pad, pad, w, BOARD_LIT_H * s * TAG_LIT_SCALE)
  ctx.restore()
  ctx.strokeStyle = pal.tagContour
  ctx.lineWidth = TAG_CONTOUR * s
  ctx.lineJoin = 'round'
  ctx.stroke(outline)
  if (selected) {
    TAG_SPROUT_ANGLES.forEach((angle, i) => paintLeaf(ctx, pad + TAG_SPROUT_X * s, pad + TAG_SPROUT_Y * s, angle,
      TAG_SPROUT_LEAF * s * (i === 0 ? 1 : TAG_SPROUT_SECOND_SCALE), pal.leaf[i + 1], s, pal))
  }
  setFont(ctx, [label], TAG_TEXT_SIZE, TAG_TEXT_MOST, s)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = selected ? pal.tagSelectedText : pal.text
  ctx.fillText(label, pad + w / 2, pad + h / 2)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + label.length + (selected ? 1 : 0))
  return canvas
}
//
// One answer tag as a small plate: the caller's plate painted larger than
// the tag and cut to the tag's ragged outline (a plate's edge pieces are
// bigger than a tag), pulled toward the selected colour when selected, a
// thin contour round it, a sprout of two leaves on its corner when
// selected, and its painted label.
//
function bakePlateTag(label, s, selected, pal, plate) {
  const pad = BAKE_PAD * s
  const w = TAG_W * s
  const h = TAG_H * s
  const bleed = PLATE_TAG_BLEED * s
  const canvas = newCanvas(w + pad * 2, h + pad * 2)
  const ctx = canvas.getContext('2d')
  const rng = createSeededRandom(GRAIN_SEED + label.length)
  const outline = raggedRectPath(pad, pad, w, h, BOARD_CHAMFER * s * TAG_CHAMFER_SCALE, BOARD_EDGE_STEP * s * TAG_EDGE_STEP_SCALE, TAG_JITTER * s, rng)
  ctx.save()
  ctx.clip(outline)
  paintScaledPlate(ctx, plate, pad - bleed, pad - bleed, w + bleed * 2, h + bleed * 2, s, PLATE_SEED + label.length, true)
  if (selected) {
    ctx.globalAlpha = PLATE_SELECTED_TINT
    ctx.fillStyle = pal.tagSelected
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.restore()
  ctx.strokeStyle = pal.tagContour
  ctx.lineWidth = TAG_CONTOUR * s
  ctx.lineJoin = 'round'
  ctx.stroke(outline)
  if (selected) {
    TAG_SPROUT_ANGLES.forEach((angle, i) => paintLeaf(ctx, pad + TAG_SPROUT_X * s, pad + TAG_SPROUT_Y * s, angle,
      TAG_SPROUT_LEAF * s * (i === 0 ? 1 : TAG_SPROUT_SECOND_SCALE), pal.leaf[i + 1], s, pal))
  }
  setFont(ctx, [label], TAG_TEXT_SIZE, TAG_TEXT_MOST, s)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = selected ? pal.tagSelectedText : pal.text
  ctx.fillText(label, pad + w / 2, pad + h / 2)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + label.length + (selected ? 1 : 0))
  return canvas
}
//
// Two crossed twigs with a dark contour and a small side nub each.
//
function bakeClose(s, hovered, pal) {
  const size = CLOSE_SIZE * s
  const pad = BAKE_PAD * s
  const canvas = newCanvas(size + pad * 2, size + pad * 2)
  const ctx = canvas.getContext('2d')
  const c = pad + size / 2
  const arm = size * CLOSE_ARM
  const twigs = [
    [c - arm, c - arm, c + arm, c + arm],
    [c + arm, c - arm, c - arm, c + arm]
  ]
  ctx.lineCap = 'round'
  const stroke = (color, width) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    twigs.forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      const nx = x1 + (x2 - x1) * CLOSE_NUB_AT
      const ny = y1 + (y2 - y1) * CLOSE_NUB_AT
      ctx.moveTo(nx, ny)
      ctx.lineTo(nx + arm * CLOSE_NUB_X, ny - arm * CLOSE_NUB_Y)
      ctx.stroke()
    })
  }
  stroke(pal.contour, (CLOSE_TWIG_W + CLOSE_CONTOUR * 2) * s)
  stroke(hovered ? pal.twigHover : pal.twig, CLOSE_TWIG_W * s)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED + (hovered ? 2 : 3))
  return canvas
}
//
// One leaf sprite, pointing right from its stem at the left edge.
//
function bakeLeaf(s, fill, pal) {
  const len = LEAF_LEN * s
  const pad = BAKE_PAD * s * LEAF_BAKE_PAD
  const canvas = newCanvas(len + pad * 2, len * LEAF_W * 2 + pad * 2)
  const ctx = canvas.getContext('2d')
  paintLeaf(ctx, pad, canvas.height / 2, 0, len, fill, s, pal)
  return canvas
}
//
// Teardrop leaf from (x, y) along `angle`, with a dark contour and midrib.
//
function paintLeaf(ctx, x, y, angle, len, fill, s, pal) {
  const half = len * LEAF_W
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(len * LEAF_BULGE_AT, -half, len, 0)
  ctx.quadraticCurveTo(len * LEAF_BULGE_AT, half, 0, 0)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = pal.contour
  ctx.lineWidth = LEAF_CONTOUR * s
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(len * LEAF_RIB_FROM, 0)
  ctx.lineTo(len * LEAF_RIB_TO, 0)
  ctx.stroke()
  ctx.restore()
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
//
// Rectangle outline with chamfered corners and jittered edge vertices, so
// the plank reads hand-cut rather than drawn with a ruler.
//
function raggedRectPath(x, y, w, h, chamfer, step, jitter, rng) {
  const corners = [
    [x + chamfer, y], [x + w - chamfer, y], [x + w, y + chamfer], [x + w, y + h - chamfer],
    [x + w - chamfer, y + h], [x + chamfer, y + h], [x, y + h - chamfer], [x, y + chamfer]
  ]
  const path = new Path2D()
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length]
    const segs = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step))
    for (let j = 0; j < segs; j++) {
      const t = j / segs
      const jx = j === 0 ? 0 : (rng() - 0.5) * 2 * jitter
      const jy = j === 0 ? 0 : (rng() - 0.5) * 2 * jitter
      const px = ax + (bx - ax) * t + jx
      const py = ay + (by - ay) * t + jy
      i === 0 && j === 0 ? path.moveTo(px, py) : path.lineTo(px, py)
    }
  })
  path.closePath()
  return path
}
function newCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  return canvas
}
