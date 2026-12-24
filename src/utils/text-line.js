import * as Locale from './locale.js'
//
// One line of words baked by the browser's own text drawing, which knows every
// script (Arabic joins its letters, Hindi stacks them; Kaplay's text sets
// letters one by one), with a drop shadow, drawn as a sprite. SHADOW px right
// and down, PAD px of room round it.
//
const SHADOW = 1
const PAD = 4
const SPRITE_PREFIX = 'text-line'
const FULL = 1
let probe = null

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
 * @param {number} [cfg.scale=1] - Screen px to a unit of the view: under 1 it is baked at the screen's own resolution and drawn smoothly
 * @returns {Object} Line inst
 */
export function create(cfg) {
  const { k, text, x, y, z, font, most = Infinity, shadow = SHADOW, scale = FULL } = cfg
  const size = fitSize([text], cfg.size, font, most)
  const w = Math.ceil(widthOf(text, size, font)) + PAD * 2
  const h = Math.ceil(size) + PAD * 2
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / w, canvas.height / h)
  ctx.font = `${size}px ${font}`
  ctx.direction = Locale.direction()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = cfg.shadowColor
  ctx.fillText(text, w / 2 + shadow, h / 2 + shadow)
  ctx.fillStyle = cfg.color
  ctx.fillText(text, w / 2, h / 2)
  const sprite = `${SPRITE_PREFIX}-${text}`
  k.loadSprite(sprite, canvas, scale < FULL ? { filter: 'linear' } : {})
  canvas.width = 0
  canvas.height = 0
  const inst = { k, sprite, x, y, w, h, opacity: 1 }
  k.add([k.z(z), { draw() { onDraw(inst) } }])
  return inst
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
function onDraw(inst) {
  const { k, sprite, x, y, w, h, opacity } = inst
  k.drawSprite({ sprite, pos: k.vec2(x, y), anchor: 'center', width: w, height: h, opacity })
}
