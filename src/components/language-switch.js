import * as Locale from '../utils/locale.js'
import * as TextLine from '../utils/text-line.js'
import { applyForestFilmGrainToCanvas } from '../sections/forest/utils/forest-parallax-grain.js'
import { CFG } from '../cfg.js'
//
// The language switch: the language's own name between two arrows, each of
// them two leaves grown from one bud, as the sprouts on the title are. An
// arrow pressed springs out the way it points (NUDGE px, dying away) and the
// next language's name comes up at once; the words follow as soon as they
// are in. The arrows stand as far apart as the longest name needs, so that
// they stay under the finger from one language to the next, and stir a
// little all the while (STIR px): they are alive, and can be pressed.
//
const PREVIOUS = -1
const NEXT = 1
const ARROW_SPRITE = 'language-arrow'
//
// An arrow pointing right, as drawn, in its own px: the bud at its tip, the
// two leaves' ends behind it — the lower one a little shorter —, how far a
// leaf's edges bulge to either side; ARROW_H px high it stands ARROW_TALL
// times the name's size tall.
//
const ARROW_W = 40
const ARROW_H = 52
const ARROW_TALL = 1.6
const BUD = { x: 32, y: 26, r: 3 }
const LEAVES = [
  { x: 9, y: 6, bulge: 7.5 },
  { x: 12, y: 45, bulge: 6.5 }
]
const LEAF_BELLY = 0.45
const VEIN_FROM = 0.1
const VEIN_TO = 0.82
const VEIN_W = 1.2
const CONTOUR_W = 4
const GRAIN_SEED = 7411
//
// Baked this many times as big as it is drawn: a small picture moved by parts
// of a pixel stays smooth.
//
const FINE = 2
const ARROW_GAP = 14
const PRESS_ROOM = 26
const NUDGE = 9
const NUDGE_TIME = 0.45
const NUDGE_SWINGS = 1.5
const STIR = 1.3
const STIR_PACE = 1.7
const HALF = 0.5

/**
 * Creates the switch (the arrows baked once on this live k).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - Its middle
 * @param {number} cfg.y - Its middle
 * @param {number} cfg.z - Draw layer
 * @param {number} cfg.size - The name's font size
 * @param {number} cfg.pressH - How tall the part that takes a press is
 * @param {string} cfg.shadowColor - The name's shadow (CSS)
 * @param {number} [cfg.scale=1] - Screen px to a unit of the view
 * @param {function(): void} cfg.onSwitch - Called once the words are in the language chosen
 * @returns {Object} Language switch inst
 */
export function create(cfg) {
  const { k, x, y, z, size, pressH, shadowColor, scale = 1, onSwitch } = cfg
  const font = CFG.visual.fonts.regularFull
  const code = Locale.language()
  const widest = Math.max(...Locale.languages().map(one => TextLine.widthOf(Locale.nameOf(one), size, font)))
  const h = size * ARROW_TALL
  const w = h * ARROW_W / ARROW_H
  const inst = {
    k,
    x,
    y,
    w,
    h,
    pressH,
    code,
    aside: widest * HALF + ARROW_GAP + w * HALF,
    name: TextLine.create({ k, text: Locale.nameOf(code), x, y, z, size, font, color: CFG.visual.colors.ready.text, shadowColor, scale }),
    time: 0,
    pressed: NEXT,
    since: NUDGE_TIME,
    opacity: 1,
    onSwitch
  }
  k.getSprite(ARROW_SPRITE) || loadArrow(k, h * scale / ARROW_H)
  k.add([k.z(z), {
    update() { onUpdate(inst) },
    draw() { onDraw(inst) }
  }])
  return inst
}

/**
 * Which arrow a point presses: each takes its own half of the switch.
 * @param {Object} inst - Language switch inst
 * @param {number} x - View X
 * @param {number} y - View Y
 * @returns {number} -1 the previous language, 1 the next, 0 the point is off the switch or the switch does not show
 */
export function wayAt(inst, x, y) {
  if (!isShown(inst)) return 0
  const reach = inst.aside + inst.w * HALF + PRESS_ROOM
  if (Math.abs(x - inst.x) > reach || Math.abs(y - inst.y) > inst.pressH * HALF) return 0
  return x < inst.x ? PREVIOUS : NEXT
}

/**
 * Sets how opaque the switch is drawn.
 * @param {Object} inst - Language switch inst
 * @param {number} opacity - 0..1
 */
export function setOpacity(inst, opacity) {
  inst.opacity = opacity
  TextLine.setOpacity(inst.name, opacity)
}

/**
 * Whether anything of the switch is seen: one all gone takes no press.
 * @param {Object} inst - Language switch inst
 * @returns {boolean}
 */
export function isShown({ opacity }) {
  return opacity > 0
}

/**
 * Goes on to the next language or back to the previous one, round and round.
 * @param {Object} inst - Language switch inst
 * @param {number} way - 1 or -1
 */
export function turn(inst, way) {
  inst.pressed = way
  inst.since = 0
  show(inst, beside(inst.code, way))
  bringWords(inst, way)
}
//
// The words of the language shown: painted by the owner once they are in, the
// next ones that way fetched meanwhile. Where they never come, the name goes
// back to the language the words are in.
//
async function bringWords(inst, way) {
  const { code } = inst
  const isIn = await Locale.choose(code)
  if (inst.code !== code) return
  isIn ? inst.onSwitch() : show(inst, Locale.language())
  Locale.fetchAhead(beside(code, way))
}
function show(inst, code) {
  inst.code = code
  TextLine.setText(inst.name, Locale.nameOf(code))
}
function beside(code, way) {
  const all = Locale.languages()
  return all[(all.indexOf(code) + way + all.length) % all.length]
}
function onUpdate(inst) {
  const dt = inst.k.dt()
  inst.time += dt
  inst.since = Math.min(NUDGE_TIME, inst.since + dt)
}
function onDraw(inst) {
  drawArrow(inst, PREVIOUS)
  drawArrow(inst, NEXT)
}
function drawArrow(inst, way) {
  const { k, x, y, w, h, aside, opacity } = inst
  const left = 1 - inst.since / NUDGE_TIME
  const nudge = way === inst.pressed ? NUDGE * left * left * Math.abs(Math.sin(Math.PI * NUDGE_SWINGS * (1 - left))) : 0
  const stir = STIR * Math.sin(inst.time * STIR_PACE)
  k.drawSprite({
    sprite: ARROW_SPRITE,
    pos: k.vec2(x + way * (aside + stir + nudge), y),
    anchor: 'center',
    width: w,
    height: h,
    flipX: way === PREVIOUS,
    opacity
  })
}
//
// The arrow pointing right, `size` screen px to one of its own.
//
function loadArrow(k, size) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(ARROW_W * size * FINE)
  canvas.height = Math.ceil(ARROW_H * size * FINE)
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / ARROW_W, canvas.height / ARROW_H)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  LEAVES.forEach(leaf => contourLeaf(ctx, leaf))
  paintBud(ctx, BUD.r + CONTOUR_W * HALF, CFG.visual.colors.ready.arrowLeafContour)
  LEAVES.forEach(leaf => paintLeaf(ctx, leaf))
  paintBud(ctx, BUD.r, CFG.visual.colors.ready.arrowLeafVein)
  applyForestFilmGrainToCanvas(canvas, GRAIN_SEED)
  k.loadSprite(ARROW_SPRITE, canvas, { singular: true, filter: 'linear' })
  canvas.width = 0
  canvas.height = 0
}
function paintBud(ctx, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(BUD.x, BUD.y, r, 0, Math.PI * 2)
  ctx.fill()
}
function contourLeaf(ctx, leaf) {
  ctx.strokeStyle = CFG.visual.colors.ready.arrowLeafContour
  ctx.lineWidth = CONTOUR_W
  ctx.beginPath()
  edgeOf(ctx, leaf, 1)
  edgeOf(ctx, leaf, -1)
  ctx.stroke()
}
//
// A leaf from the bud to its end: the half on the arrow's outer side lit, the
// inner one in shade, its vein between them.
//
function paintLeaf(ctx, leaf) {
  const { arrowLeafLit, arrowLeafShade, arrowLeafVein } = CFG.visual.colors.ready
  const outer = leaf.y < BUD.y ? 1 : -1
  paintHalf(ctx, leaf, outer, arrowLeafLit)
  paintHalf(ctx, leaf, -outer, arrowLeafShade)
  ctx.strokeStyle = arrowLeafVein
  ctx.lineWidth = VEIN_W
  ctx.beginPath()
  ctx.moveTo(BUD.x + (leaf.x - BUD.x) * VEIN_FROM, BUD.y + (leaf.y - BUD.y) * VEIN_FROM)
  ctx.lineTo(BUD.x + (leaf.x - BUD.x) * VEIN_TO, BUD.y + (leaf.y - BUD.y) * VEIN_TO)
  ctx.stroke()
}
function paintHalf(ctx, leaf, side, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  edgeOf(ctx, leaf, side)
  ctx.closePath()
  ctx.fill()
}
//
// One edge of a leaf, bulging to a side of the line from the bud to its end,
// the most nearer to the bud.
//
function edgeOf(ctx, leaf, side) {
  const dx = leaf.x - BUD.x
  const dy = leaf.y - BUD.y
  const long = Math.hypot(dx, dy)
  const out = side * leaf.bulge * 2 / long
  ctx.moveTo(BUD.x, BUD.y)
  ctx.quadraticCurveTo(BUD.x + dx * LEAF_BELLY - dy * out, BUD.y + dy * LEAF_BELLY + dx * out, leaf.x, leaf.y)
}
