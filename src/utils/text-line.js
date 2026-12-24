import * as Locale from './locale.js'
import { unloadSprite } from './sprite-unload.js'
//
// One line of words baked by the browser's own text drawing, which knows every
// script (Arabic joins its letters, Hindi stacks them; Kaplay's text sets
// letters one by one), with a drop shadow, drawn as a sprite. SHADOW px right
// and down, PAD px of room round it, TALL times its size tall (some scripts
// stack marks high over their letters). New words (setText) come up through
// the old ones in CHANGE_TIME s.
//
const SHADOW = 1
const PAD = 4
const TALL = 1.6
const CHANGE_TIME = 0.25
const SPRITE_PREFIX = 'text-line'
const FULL = 1
let probe = null
let baked = 0

/**
 * Bakes a line and adds it to the scene, centred at a point.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {string} cfg.text - The line
 * @param {number} cfg.x - Its middle
 * @param {number} cfg.y - Its middle
 * @param {number} cfg.size - Font size
 * @param {string} cfg.font - Font family
 * @param {string} cfg.color - Its colour (CSS)
 * @param {string} cfg.shadowColor - Its shadow's colour (CSS)
 * @param {number} cfg.z - Draw layer
 * @param {number} [cfg.most=Infinity] - How wide it may be: a longer one is set smaller
 * @param {number} [cfg.shadow=SHADOW] - The shadow's offset right and down
 * @param {number} [cfg.rim=0] - How wide a soft rim round the letters is
 * @param {string} [cfg.rimColor] - The rim's colour (CSS)
 * @param {number} [cfg.scale=1] - Screen px to a unit of the view: under 1 it is baked at the screen's own resolution and drawn smoothly
 * @returns {Object} Line inst
 */
export function create(cfg) {
  const { k, text, x, y, z } = cfg
  const inst = { k, x, y, look: cfg, words: bake(k, cfg, text, cfg.size), old: null, change: 1, opacity: 1 }
  k.add([k.z(z), {
    update() { onUpdate(inst) },
    draw() { onDraw(inst) }
  }])
  k.onSceneLeave(() => destroy(inst))
  return inst
}

/**
 * Changes the line's words: the new ones come up as the old ones go.
 * @param {Object} inst - Line inst
 * @param {string} text - The new line
 * @param {number} [size] - The font size wanted (else as it was created)
 */
export function setText(inst, text, size = inst.look.size) {
  dropOld(inst)
  inst.old = inst.words
  inst.words = bake(inst.k, inst.look, text, size)
  inst.change = 0
}

/**
 * Sets how opaque the line is drawn.
 * @param {Object} inst - Line inst
 * @param {number} opacity - 0..1
 */
export function setOpacity(inst, opacity) {
  inst.opacity = opacity
}

/**
 * The size lines are to be set in so that the longest is no wider than it may
 * be: the size wanted, or smaller.
 * @param {Array<string>} lines - The lines
 * @param {number} size - The size wanted
 * @param {string} font - Font family
 * @param {number} most - How wide they may be
 * @returns {number}
 */
export function fitSize(lines, size, font, most) {
  const widest = Math.max(...lines.map(line => widthOf(line, size, font)))
  return widest > most ? size * most / widest : size
}

/**
 * How wide a line is.
 * @param {string} line - The line
 * @param {number} size - Font size
 * @param {string} font - Font family
 * @returns {number}
 */
export function widthOf(line, size, font) {
  probe ??= document.createElement('canvas').getContext('2d')
  probe.font = `${size}px ${font}`
  return probe.measureText(line).width
}
//
// The words baked: their sprite and its size in the view (even, so that its
// corner lies on a whole px).
//
function bake(k, look, text, wanted) {
  const { font, most = Infinity, shadow = SHADOW, rim = 0, scale = FULL } = look
  const size = fitSize([text], wanted, font, most)
  const w = evenUp(widthOf(text, size, font) + PAD * 2)
  const h = evenUp(size * TALL + PAD * 2)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / w, canvas.height / h)
  ctx.font = `${size}px ${font}`
  ctx.direction = Locale.direction()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  rim && strokeRim(ctx, look, text, w / 2, h / 2)
  ctx.fillStyle = look.shadowColor
  ctx.fillText(text, w / 2 + shadow, h / 2 + shadow)
  ctx.fillStyle = look.color
  ctx.fillText(text, w / 2, h / 2)
  const sprite = `${SPRITE_PREFIX}-${baked++}`
  k.loadSprite(sprite, canvas, { singular: true, ...(scale < FULL ? { filter: 'linear' } : {}) })
  canvas.width = 0
  canvas.height = 0
  return { sprite, w, h }
}
function strokeRim(ctx, look, text, x, y) {
  ctx.lineJoin = 'round'
  ctx.lineWidth = look.rim
  ctx.strokeStyle = look.rimColor
  ctx.strokeText(text, x, y)
}
function evenUp(px) {
  return Math.ceil(px / 2) * 2
}
function destroy(inst) {
  dropOld(inst)
  unloadSprite(inst.k, inst.words.sprite)
}
function dropOld(inst) {
  inst.old && unloadSprite(inst.k, inst.old.sprite)
  inst.old = null
}
function onUpdate(inst) {
  if (!inst.old) return
  inst.change = Math.min(1, inst.change + inst.k.dt() / CHANGE_TIME)
  inst.change === 1 && dropOld(inst)
}
function onDraw(inst) {
  inst.old && drawWords(inst, inst.old, 1 - inst.change)
  drawWords(inst, inst.words, inst.change)
}
function drawWords(inst, words, share) {
  const { k, x, y, opacity } = inst
  k.drawSprite({ sprite: words.sprite, pos: k.vec2(x, y), anchor: 'center', width: words.w, height: words.h, opacity: opacity * share })
}
