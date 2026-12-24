import { CFG } from '../../../cfg.js'
import { fbm2 } from '../../../utils/gradient-noise.js'
import * as Locale from '../../../utils/locale.js'
import * as TextLine from '../../../utils/text-line.js'
import { FOREST_PAL, forestRgb } from './forest-palette.js'
//
// The thought bubble with the controls (components/start-bubble.js) painted by
// code: a cream cloud with soft blue streaks and a brown crayon rim, its tail of
// three small bubbles, and three rows: the keys, an arrow, a dash, the hero
// doing what they make him do. Only the three heroes are painted ones
// (assets/forest/start_heroes.png). The game listens to where a key lies, not
// to its letter, so the letters are those that the player's language has there
// (keyLeft, keyRight, keyJump of src/locales).
//
// Everything is in px of the bubble's own SIZE square; whoever paints it
// scales the canvas to the size wanted.
//
const SIZE = 1254
//
// The cloud's lobes: each one's start (the notch before it) and the top of its
// bulge, an arc through them to the next one's start.
//
const LOBES = [
  { from: [1204, 675], over: [1161, 846] },
  { from: [978, 910], over: [864, 999] },
  { from: [712, 974], over: [551, 1031] },
  { from: [400, 953], over: [240, 954] },
  { from: [153, 843], over: [24, 734] },
  { from: [48, 570], over: [40, 390] },
  { from: [182, 267], over: [288, 107] },
  { from: [486, 100], over: [680, 16] },
  { from: [858, 128], over: [1069, 163] },
  { from: [1143, 349], over: [1247, 502] }
]
const TAIL = [
  { x: 210, y: 1010, rx: 82, ry: 67 },
  { x: 125, y: 1110, rx: 55, ry: 48 },
  { x: 68, y: 1180, rx: 38, ry: 34 }
]
//
// Its rim: short round dabs RIM_STEP px apart lying RIM_IN px inside the edge,
// RIM_WIDTH px wide give or take RIM_SWAY, between the rim's two browns, as the
// noise (RIM_GRAIN px a step) has it — a crayon's line, not a pen's.
//
const RIM_STEP = 5
const RIM_IN = 5
const RIM_WIDTH = 13
const RIM_SWAY = 7
const RIM_GRAIN = 34
const RIM_SEED = 71
//
// Its inside is worked out CELL px a dot and drawn smooth. Streaks of blue and
// of light lie along a slant (STREAK_TURN), STREAK_LONG × STREAK_THIN px; they
// come up from CLEAR of the way from the middle to the edge, so the words stand
// on plain cream.
//
const CELL = 6
const MIDDLE = { x: 630, y: 525, rx: 620, ry: 510 }
const CLEAR = 0.42
const STREAK_TURN = -0.5
const STREAK_LONG = 330
const STREAK_THIN = 135
const STREAK_OCTAVES = 3
const STREAK_SEED = 40
const LIGHT_SEED = 57
const STREAK_GAIN = 3.6
const SKY_MOST = 0.85
const LIGHT_MOST = 0.7
const RGBA = 4
const OPAQUE = 255
//
// The soft warm shade along the rim's inside, and the small bubbles' one low down.
//
const SHADE_WIDTHS = [84, 70, 56, 42, 28]
const SHADE_ALPHA = 0.08
const TAIL_SHADE_ALPHA = 0.55
const TAIL_LIGHT = { x: -0.25, y: -0.35, r: 1.35 }
//
// The words: letters of the game's font with their corners rounded by a
// round pen, HAND of their size wide, leaning SLANT px a px as a hand writes
// (not the letters written from the right).
//
const FONT = CFG.visual.fonts.regularFull
const HAND = 0.065
const SLANT = 0.12
const LETTER_SIZE = 126
const WORD_SIZE = 82
const COMMA = ','
const PEN = 19
const ARROW_HEAD = 30
const ROW_LEFT = 108
const LETTER_END = 420
const COMMA_X = 440
const ARROW = { from: 477, to: 567 }
//
// The jump's row, from the right: the word's end, then the gaps between the
// middles of what stands left of it.
//
const WORD_END = 648
const WORD_GAP = 24
const UP_GAP = 52
const UP_COMMA_GAP = 52
const UP_LETTER_GAP = 18
const UP_HALF = 38
const ROWS = {
  left: { base: 366, mid: 330, dash: [660, 706] },
  right: { base: 574, mid: 535, dash: [657, 702] },
  jump: { base: 778, mid: 742, dash: [699, 744] }
}
//
// The heroes: their boxes on the sheet and where each stands; what shows that
// he moves (streaks behind him: middle and half-length) and his shadow.
//
const HEROES = [
  { box: [2, 2, 184, 205], at: [764, 218] },
  { box: [2, 211, 179, 186], at: [796, 444] },
  { box: [2, 401, 142, 194], at: [800, 649] }
]
const STREAKS = [
  { x: 963, y: 321, rx: 30, ry: 6 },
  { x: 982, y: 352, rx: 28, ry: 6 },
  { x: 781, y: 531, rx: 24, ry: 6 },
  { x: 763, y: 562, rx: 27, ry: 6 },
  { x: 839, y: 850, rx: 5, ry: 21 },
  { x: 865, y: 850, rx: 5, ry: 21 }
]
const SHADOWS = [
  { x: 851, y: 416, rx: 86, ry: 6, alpha: 0.4 },
  { x: 881, y: 623, rx: 88, ry: 6, alpha: 0.4 },
  { x: 850, y: 892, rx: 52, ry: 9, alpha: 0.75 }
]

/**
 * The cloud as a picture of the thought bubble (thought-bubble.js): its size
 * and how it is painted.
 * @param {HTMLImageElement|HTMLCanvasElement} heroes - The sheet of the three heroes
 * @returns {{width: number, height: number, paint: Function}} paint(ctx) paints it on a context scaled to SIZE px
 */
export function create(heroes) {
  return { width: SIZE, height: SIZE, paint: ctx => paintCloud(ctx, heroes) }
}
function paintCloud(ctx, heroes) {
  const outline = cloudOutline()
  TAIL.forEach(bubble => paintTailBubble(ctx, bubble))
  paintBody(ctx, outline)
  paintRim(ctx, outline)
  paintRunRow(ctx, ROWS.left, Locale.text('keyLeft'), ARROW.to, ARROW.from)
  paintRunRow(ctx, ROWS.right, Locale.text('keyRight'), ARROW.from, ARROW.to)
  paintJumpRow(ctx)
  SHADOWS.forEach(shadow => fillOval(ctx, shadow, FOREST_PAL.startCloudShadow, shadow.alpha))
  STREAKS.forEach(streak => fillOval(ctx, streak, FOREST_PAL.startCloudRimLight, 1))
  HEROES.forEach(({ box, at }) => ctx.drawImage(heroes, ...box, ...at, box[2], box[3]))
}
//
// The cloud's edge as points RIM_STEP px apart, lobe by lobe.
//
function cloudOutline() {
  return LOBES.flatMap((lobe, i) => arcThrough(lobe.from, lobe.over, LOBES[(i + 1) % LOBES.length].from))
}
//
// The arc from a through b to c, clockwise on the screen.
//
function arcThrough([ax, ay], [bx, by], [cx, cy]) {
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
  const a = ax * ax + ay * ay
  const b = bx * bx + by * by
  const c = cx * cx + cy * cy
  const x = (a * (by - cy) + b * (cy - ay) + c * (ay - by)) / d
  const y = (a * (cx - bx) + b * (ax - cx) + c * (bx - ax)) / d
  const start = Math.atan2(ay - y, ax - x)
  const span = (Math.atan2(cy - y, cx - x) - start + Math.PI * 2) % (Math.PI * 2)
  return arcPoints(x, y, Math.hypot(ax - x, ay - y), start, span)
}
function arcPoints(x, y, r, start, span) {
  const count = Math.ceil(r * span / RIM_STEP)
  return Array.from({ length: count }, (_, i) => {
    const angle = start + span * i / count
    return { x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r, nx: Math.cos(angle), ny: Math.sin(angle) }
  })
}
function paintBody(ctx, outline) {
  const inside = new Path2D()
  outline.forEach(({ x, y }) => inside.lineTo(x, y))
  inside.closePath()
  ctx.save()
  ctx.clip(inside)
  const sky = paintSky()
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(sky, 0, 0, SIZE, SIZE)
  sky.width = 0
  ctx.strokeStyle = FOREST_PAL.startCloudWarm
  ctx.globalAlpha = SHADE_ALPHA
  SHADE_WIDTHS.forEach(width => {
    ctx.lineWidth = width
    ctx.stroke(inside)
  })
  ctx.restore()
}
//
// The cream with its streaks, a dot a CELL.
//
function paintSky() {
  const side = Math.ceil(SIZE / CELL)
  const canvas = document.createElement('canvas')
  canvas.width = side
  canvas.height = side
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(side, side)
  const colors = { cream: forestRgb('startCloud'), sky: forestRgb('startCloudSky'), light: forestRgb('startCloudLight') }
  for (let i = 0; i < side * side; i++) setSkyDot(image.data, i, (i % side) * CELL, Math.floor(i / side) * CELL, colors)
  ctx.putImageData(image, 0, 0)
  return canvas
}
function setSkyDot(data, i, x, y, { cream, sky, light }) {
  const out = Math.hypot((x - MIDDLE.x) / MIDDLE.rx, (y - MIDDLE.y) / MIDDLE.ry)
  const edge = smooth((out - CLEAR) / (1 - CLEAR))
  const along = (x * Math.cos(STREAK_TURN) + y * Math.sin(STREAK_TURN)) / STREAK_LONG
  const across = (y * Math.cos(STREAK_TURN) - x * Math.sin(STREAK_TURN)) / STREAK_THIN
  const blue = smooth(fbm2(along, across, STREAK_SEED, STREAK_OCTAVES) * STREAK_GAIN) * edge * SKY_MOST
  const lit = smooth(fbm2(along, across, LIGHT_SEED, STREAK_OCTAVES) * STREAK_GAIN) * edge * LIGHT_MOST
  const at = i * RGBA
  data[at] = mix(mix(cream.r, light.r, lit), sky.r, blue)
  data[at + 1] = mix(mix(cream.g, light.g, lit), sky.g, blue)
  data[at + 2] = mix(mix(cream.b, light.b, lit), sky.b, blue)
  data[at + 3] = OPAQUE
}
function paintTailBubble(ctx, { x, y, rx, ry }) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(rx, ry)
  const shade = ctx.createRadialGradient(TAIL_LIGHT.x, TAIL_LIGHT.y, 0, TAIL_LIGHT.x, TAIL_LIGHT.y, TAIL_LIGHT.r)
  shade.addColorStop(0, FOREST_PAL.startCloudLight)
  shade.addColorStop(TAIL_SHADE_ALPHA, FOREST_PAL.startCloud)
  shade.addColorStop(1, FOREST_PAL.startCloudSky)
  ctx.fillStyle = shade
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  paintRim(ctx, ovalOutline(x, y, rx, ry))
}
function ovalOutline(x, y, rx, ry) {
  return arcPoints(0, 0, Math.max(rx, ry), 0, Math.PI * 2).map(({ nx, ny }) => ({ x: x + nx * rx, y: y + ny * ry, nx, ny }))
}
function paintRim(ctx, outline) {
  const dark = forestRgb('startCloudRim')
  const light = forestRgb('startCloudRimLight')
  ctx.lineCap = 'round'
  outline.forEach((point, i) => {
    const next = outline[(i + 1) % outline.length]
    const tone = 0.5 + fbm2(point.x / RIM_GRAIN, point.y / RIM_GRAIN, RIM_SEED, 2)
    ctx.lineWidth = RIM_WIDTH + (tone - 0.5) * RIM_SWAY
    ctx.strokeStyle = `rgb(${mix(dark.r, light.r, tone)}, ${mix(dark.g, light.g, tone)}, ${mix(dark.b, light.b, tone)})`
    line(ctx, point.x - point.nx * RIM_IN, point.y - point.ny * RIM_IN, next.x - next.nx * RIM_IN, next.y - next.ny * RIM_IN)
  })
}
//
// A row of running: the key's letter, the arrow pointing the way he runs, a dash.
//
function paintRunRow(ctx, row, letter, tail, tip) {
  paintWord(ctx, letter, LETTER_END, row.base, LETTER_SIZE, 'right')
  paintWord(ctx, COMMA, COMMA_X, row.base, LETTER_SIZE, 'center')
  paintArrow(ctx, tail, row.mid, tip, row.mid)
  paintDash(ctx, row)
}
//
// The jump's row: its letter, the arrow up, the space bar's name — set smaller
// where it is a long one, so that the row begins no further left than ROW_LEFT.
//
function paintJumpRow(ctx) {
  const row = ROWS.jump
  const letter = Locale.text('keyJump')
  const word = Locale.text('keySpace')
  const beside = WORD_GAP + UP_GAP + UP_COMMA_GAP + UP_LETTER_GAP + TextLine.widthOf(letter, WORD_SIZE, FONT)
  const size = TextLine.fitSize([word], WORD_SIZE, FONT, WORD_END - ROW_LEFT - beside)
  paintWord(ctx, word, WORD_END, row.base, size, 'right')
  const comma = WORD_END - TextLine.widthOf(word, size, FONT) - WORD_GAP
  paintWord(ctx, COMMA, comma, row.base, WORD_SIZE, 'center')
  const up = comma - UP_GAP
  paintArrow(ctx, up, row.mid + UP_HALF, up, row.mid - UP_HALF)
  const second = up - UP_COMMA_GAP
  paintWord(ctx, COMMA, second, row.base, WORD_SIZE, 'center')
  paintWord(ctx, letter, second - UP_LETTER_GAP, row.base, WORD_SIZE, 'right')
  paintDash(ctx, row)
}
function paintWord(ctx, word, x, y, size, align) {
  ctx.font = `${size}px ${FONT}`
  ctx.direction = Locale.direction()
  ctx.textAlign = align
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  ctx.lineWidth = size * HAND
  ctx.strokeStyle = FOREST_PAL.startCloudInk
  ctx.fillStyle = FOREST_PAL.startCloudInk
  const slant = Locale.direction() === 'rtl' ? 0 : SLANT
  ctx.save()
  ctx.transform(1, 0, -slant, 1, x, y)
  ctx.strokeText(word, 0, 0)
  ctx.fillText(word, 0, 0)
  ctx.restore()
}
function paintArrow(ctx, fromX, fromY, toX, toY) {
  const long = Math.hypot(toX - fromX, toY - fromY)
  const ux = (toX - fromX) / long
  const uy = (toY - fromY) / long
  usePen(ctx)
  line(ctx, fromX, fromY, toX, toY)
  line(ctx, toX, toY, toX - (ux + uy) * ARROW_HEAD, toY - (uy - ux) * ARROW_HEAD)
  line(ctx, toX, toY, toX - (ux - uy) * ARROW_HEAD, toY - (uy + ux) * ARROW_HEAD)
}
function paintDash(ctx, { mid, dash }) {
  usePen(ctx)
  line(ctx, dash[0], mid, dash[1], mid)
}
function usePen(ctx) {
  ctx.strokeStyle = FOREST_PAL.startCloudInk
  ctx.lineWidth = PEN
  ctx.lineCap = 'round'
}
function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}
function fillOval(ctx, { x, y, rx, ry }, color, alpha) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}
function mix(a, b, share) {
  return a + (b - a) * share
}
function smooth(value) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}
