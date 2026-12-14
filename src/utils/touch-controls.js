import { CFG } from '../cfg.js'
import { isTouchDevice } from './touch-input.js'
import { hiddenBottom, pageHeight, pageWidth } from './page-size.js'
import { applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'

//
// Virtual movement state — read by hero each frame
//
const virtualLeft = { active: false }
const virtualRight = { active: false }
const virtualJump = { active: false }
let jumpHandler = null
let jumpPulse = false
//
// Shared scene state (one set of listeners for the whole game)
//
let activeInst = null
//
// Held movement fingers: touch id -> 'left' | 'right'. Jump is a one-shot pulse, not stored
//
const movementSlots = new Map()
//
// Kaplay event hooks; cancelled and re-registered on every scene mount
//
let touchStartHook = null
let touchEndHook = null
let touchMoveHook = null
let mouseDownHook = null
let mouseUpHook = null
//
// On-screen control layout (50% larger than base, a clear gap between left/right)
//
const ARROW_SIZE = 108
const JUMP_ARROW_MARGIN_X = 36
const CIRCLE_RADIUS = 62
//
// Levels fill the whole screen: the buttons sit this far above its bottom
// edge (and ARROW_MARGIN_X / JUMP_ARROW_MARGIN_X in from its sides) — above
// what of the page a browser's bar covers there (see page-size.js).
//
const CONTROL_BOTTOM_MARGIN = 36
//
// The run arrows stand side by side at the left, ARROW_PAIR_GAP apart and
// only ARROW_MARGIN_X in from the screen's side, the jump button at the
// right; the arrows' hit areas reach only halfway to each other. The
// layout is laid out in CSS px for the screen's short side, so a device
// turned on its side shows its buttons at the very spots, of the very size,
// they have held upright: a short side narrower than CONTROLS_FULL_W
// shrinks the whole layout — sizes, margins, gaps and hit areas — by short
// side / CONTROLS_FULL_W (then turned into the engine's units, whose CSS
// px a world px is differs by orientation: game-engine.js).
//
const ARROW_MARGIN_X = 8
const ARROW_PAIR_GAP = 24
const ARROW_CENTER_GAP = CIRCLE_RADIUS * 2 + ARROW_PAIR_GAP
const CONTROLS_FULL_W = 500
//
// Touch hit area is much larger than the visible circle (especially horizontally)
// so fingers can land near a button without missing it. Vertical padding stays
// modest to avoid stealing taps from the play area above/below.
//
const HIT_HALF_WIDTH = 112
const HIT_HALF_HEIGHT = 90
//
// Buttons in the look of the corner HUD buttons (fullscreen.js; cfg
// colors.touchControls), baked once per live k: a barely-there green-black
// disc (DISC_ALPHA) with film grain and no rim, and a flat cream arrow
// (ARROW_BAKE_SCALE of the hit arrow's size) ringed by a thin green-black
// contour, well see-through itself (ARROW_ALPHA).
//
const DISC_ALPHA = 0.1
const ARROW_ALPHA = 0.45
const ARROW_CONTOUR_W = 3
const ARROW_BAKE_SCALE = 0.72
const BAKE_PAD = 2
const BUTTON_TYPES = ['left', 'right', 'jump']
const BUTTON_SPRITE_PREFIX = 'touch-control'
const BUTTON_GRAIN_SEED = 9100
const bakedForK = new WeakSet()
//
// Under the level's entry fade (ui + 100, transition.js), so the buttons
// fade in with the level's picture instead of showing over the black.
//
const CONTROL_Z = CFG.visual.zIndex.ui + 90
//
// Sentinel identifier for the desktop mouse fallback slot
//
const MOUSE_SLOT_ID = 'mouse'

/**
 * True when the device likely has no keyboard (phones, tablets)
 * @returns {boolean}
 */
export function needsTouchControls() {
  return isTouchDevice()
}

/**
 * Registers hero jump handler so the virtual jump button can trigger it
 * @param {Function} fn - Jump action from hero setupControls
 */
export function registerVirtualJumpHandler(fn) {
  jumpHandler = fn
}

/**
 * Processes a queued virtual jump press once per frame
 */
export function processVirtualJump() {
  if (!jumpPulse || !jumpHandler) return
  jumpPulse = false
  jumpHandler()
}

/**
 * True when virtual controls emulate a pressed movement key
 * @param {string} key - Kaplay key name or physical Key* code
 * @returns {boolean}
 */
export function isVirtualKeyDown(key) {
  const leftKeys = CFG.controls.moveLeft
  const rightKeys = CFG.controls.moveRight
  if (leftKeys.includes(key) && virtualLeft.active) return true
  if (rightKeys.includes(key) && virtualRight.active) return true
  return false
}

/**
 * True while the on-screen left run button is held
 * @returns {boolean}
 */
export function isMoveLeftHeld() {
  return virtualLeft.active
}

/**
 * True while the on-screen right run button is held
 * @returns {boolean}
 */
export function isMoveRightHeld() {
  return virtualRight.active
}

/**
 * True while the on-screen jump button is held (a jump fires once on the
 * touch; held, it steers up: the cave's flies carrying the hero)
 * @returns {boolean}
 */
export function isJumpHeld() {
  return virtualJump.active
}

/**
 * Shows or hides the on-screen run/jump buttons. Hidden buttons also stop
 * accepting taps so pre-level transition text doesn't leak into gameplay.
 * Safe to call when no controls exist (e.g. desktop) — it becomes a no-op.
 * @param {boolean} visible
 */
export function setVisible(visible) {
  if (!activeInst) return
  activeInst.visible = visible
  if (!visible) {
    //
    // Release any held fingers so the hero stops moving while controls are
    // hidden during the pre-level overlay.
    //
    movementSlots.clear()
    jumpPulse = false
    syncVirtualMovement()
  }
}

/**
 * Creates the run and jump buttons along the bottom of the screen on touch
 * devices (screen space: the levels fill the whole window), hidden: the level
 * shows them with setVisible(true) once its picture is built
 * @param {Object} k - Kaplay instance
 * @param {Object} [opts]
 * @param {number} [opts.opacity=1] - The buttons' opacity (a level may make them see-through)
 * @returns {Object|null} Touch controls instance
 */
export function create(k, opts = {}) {
  if (!needsTouchControls()) return null
  //
  // Canvas-level CSS so the browser never scrolls/zooms on game touches
  //
  k.canvas && (k.canvas.style.touchAction = 'none')
  const cssPerUnit = pageWidth() / k.width()
  const scale = Math.min(1, Math.min(pageWidth(), pageHeight()) / CONTROLS_FULL_W) / cssPerUnit
  const centerY = k.height() * (1 - hiddenBottom() / pageHeight()) - (CONTROL_BOTTOM_MARGIN + CIRCLE_RADIUS) * scale
  const leftX = (ARROW_MARGIN_X + CIRCLE_RADIUS) * scale
  const rightX = leftX + ARROW_CENTER_GAP * scale
  const arrowHalfW = Math.min(HIT_HALF_WIDTH, ARROW_CENTER_GAP / 2)
  const jumpX = k.width() - (JUMP_ARROW_MARGIN_X + CIRCLE_RADIUS) * scale
  //
  // Fresh scene mount — clear stale fingers. The jump handler stays: levels
  // create their hero (which registers it) before these controls, and every
  // new hero registers its own.
  //
  movementSlots.clear()
  virtualLeft.active = false
  virtualRight.active = false
  virtualJump.active = false
  jumpPulse = false
  activeInst = {
    k,
    buttons: [],
    leftX,
    rightX,
    jumpX,
    centerY,
    scale,
    opacity: opts.opacity ?? 1,
    visible: false
  }
  bakeButtonSprites(k)
  activeInst.buttons.push(createArrowButton(k, leftX, centerY, 'left', scale, arrowHalfW))
  activeInst.buttons.push(createArrowButton(k, rightX, centerY, 'right', scale, arrowHalfW))
  activeInst.buttons.push(createArrowButton(k, jumpX, centerY, 'jump', scale, HIT_HALF_WIDTH))
  registerKaplayHandlers(k)
  return activeInst
}

//
// Creates one virtual arrow button drawable
//
function createArrowButton(k, x, y, type, scale, hitHalfW) {
  const drawScale = k.vec2(scale, scale)
  k.add([
    k.z(CONTROL_Z),
    k.fixed(),
    {
      draw() {
        drawControlButton(k, x, y, type, drawScale)
      }
    }
  ])
  return { x, y, halfW: hitHalfW * scale, halfH: HIT_HALF_HEIGHT * scale, type }
}

//
// Draws one baked button.
//
function drawControlButton(k, cx, cy, type, scale) {
  if (!activeInst?.visible) return
  k.drawSprite({
    sprite: buttonSpriteName(type),
    pos: k.vec2(cx, cy),
    anchor: 'center',
    scale,
    opacity: activeInst.opacity
  })
}
function buttonSpriteName(type) {
  return `${BUTTON_SPRITE_PREFIX}-${type}`
}
//
// Bakes the three button sprites once per live k (a fresh engine has an
// empty sprite registry).
//
function bakeButtonSprites(k) {
  if (bakedForK.has(k)) return
  bakedForK.add(k)
  BUTTON_TYPES.forEach((type, i) => k.loadSprite(buttonSpriteName(type), bakeButton(type, BUTTON_GRAIN_SEED + i)))
}
function bakeButton(type, seed) {
  const colors = CFG.visual.colors.touchControls
  const size = (CIRCLE_RADIUS + BAKE_PAD) * 2
  const c = size / 2
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.globalAlpha = DISC_ALPHA
  ctx.fillStyle = colors.disc
  ctx.beginPath()
  ctx.arc(c, c, CIRCLE_RADIUS, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  applyForestFilmGrainToCanvas(canvas, seed)
  paintArrow(ctx, c, type, colors)
  return canvas
}
//
// The arrow: its contour stroked, then the flat cream fill over it.
//
function paintArrow(ctx, c, type, colors) {
  const pts = arrowPoints(type).map(([x, y]) => [c + x, c + y])
  ctx.globalAlpha = ARROW_ALPHA
  ctx.lineJoin = 'round'
  ctx.lineWidth = ARROW_CONTOUR_W
  ctx.strokeStyle = colors.contour
  traceArrow(ctx, pts)
  ctx.stroke()
  ctx.fillStyle = colors.arrow
  ctx.fill()
  ctx.globalAlpha = 1
}
function traceArrow(ctx, pts) {
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
}
//
// Arrow corners round the button's centre (left, right, or up for jump).
//
function arrowPoints(type) {
  const half = ARROW_SIZE / 2 * ARROW_BAKE_SCALE
  if (type === 'left') return [[half * 0.35, -half], [-half * 0.55, 0], [half * 0.35, half]]
  if (type === 'right') return [[-half * 0.35, -half], [half * 0.55, 0], [-half * 0.35, half]]
  return [[-half, half * 0.35], [0, -half * 0.55], [half, half * 0.35]]
}

//
// Re-binds Kaplay touch/mouse hooks each scene mount.
// Using Kaplay's API (instead of raw DOM events) avoids the letterbox coordinate
// offset bug and guarantees proper multitouch dispatch on iOS / Android.
//
function registerKaplayHandlers(k) {
  touchStartHook?.cancel?.()
  touchEndHook?.cancel?.()
  mouseDownHook?.cancel?.()
  mouseUpHook?.cancel?.()
  touchStartHook = k.onTouchStart(onKaplayTouchStart)
  touchEndHook = k.onTouchEnd(onKaplayTouchEnd)
  touchMoveHook?.cancel?.()
  touchMoveHook = k.onTouchMove(onKaplayTouchMove)
  mouseDownHook = k.onMousePress(onKaplayMousePress)
  mouseUpHook = k.onMouseRelease(onKaplayMouseRelease)
}

//
// Each new finger maps to a movement button (held) or fires the jump pulse (one-shot)
//
function onKaplayTouchStart(pos, touch) {
  updateMovementSlotFromTouch(pos, touch, true)
}

//
// Maps a touch to a held slot (a run button, or the jump button — a
// one-shot jump pulse on its first touch, held for steering up after)
//
function updateMovementSlotFromTouch(pos, touch, allowJump) {
  const inst = activeInst
  if (!inst) return
  const btn = hitVirtualButton(inst, pos.x, pos.y)
  const id = touch?.identifier ?? touch?.id ?? MOUSE_SLOT_ID
  if (!btn) {
    movementSlots.delete(id)
    syncVirtualMovement()
    return
  }
  if (btn.type === 'jump') {
    allowJump && (jumpPulse = true)
    movementSlots.set(id, btn.type)
    syncVirtualMovement()
    return
  }
  movementSlots.set(id, btn.type)
  syncVirtualMovement()
}

//
// A finger sliding between the run buttons switches the direction it holds
//
function onKaplayTouchMove(pos, touch) {
  updateMovementSlotFromTouch(pos, touch)
}

//
// Only the finger that lifted clears its slot — other fingers stay held
//
function onKaplayTouchEnd(_pos, touch) {
  const id = touch?.identifier ?? touch?.id ?? MOUSE_SLOT_ID
  movementSlots.delete(id)
  syncVirtualMovement()
}

//
// Desktop / devtools mouse: single-pointer fallback
//
function onKaplayMousePress() {
  const inst = activeInst
  if (!inst) return
  const pos = inst.k.mousePos()
  const btn = hitVirtualButton(inst, pos.x, pos.y)
  if (!btn) return
  if (btn.type === 'jump') {
    jumpPulse = true
    return
  }
  movementSlots.set(MOUSE_SLOT_ID, btn.type)
  syncVirtualMovement()
}

function onKaplayMouseRelease() {
  movementSlots.delete(MOUSE_SLOT_ID)
  syncVirtualMovement()
}

//
// Applies combined left/right state from all held movement fingers
//
function syncVirtualMovement() {
  let left = false
  let right = false
  let jump = false
  for (const type of movementSlots.values()) {
    if (type === 'left') left = true
    else if (type === 'right') right = true
    else if (type === 'jump') jump = true
  }
  virtualLeft.active = left
  virtualRight.active = right
  virtualJump.active = jump
}

//
// Returns the virtual button under a game-space point, if any
//
function hitVirtualButton(inst, x, y) {
  if (!inst.visible) return null
  for (const btn of inst.buttons) {
    if (Math.abs(x - btn.x) < btn.halfW && Math.abs(y - btn.y) < btn.halfH) return btn
  }
  return null
}
