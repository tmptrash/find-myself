import { CFG } from '../cfg.js'
import { READY_KIT } from '../ready-kit.js'
import { parseHex } from './helper.js'
import { createSeededRandom } from './seeded-random.js'
import * as Plan from './ready-forest-plan.js'
import * as Soil from './ready-soil.js'
import { drawFiltered } from './canvas-filter.js'
import { loadPictureImage, letGoOfImage } from '../sections/forest/utils/forest-picture.js'
//
// The ready screen's scenery, put together from painted pieces: the moon,
// three rows of trees with mist between them, the two big trees at the
// edges under their leaves, plants, boulders, moss and roots. Which piece
// stands where is ready-forest-plan.js's; the pieces lie on one sheet
// (READY_KIT, packed by scripts/pack-ready-kit.js). The soil between the
// stones and the roots is painted by ready-soil.js.
//
// It fits any screen: what belongs to a side keeps its distance from that
// edge, the rows between run on across the middle, and the crowns go on up.
//
const KIT_URL = './ready/compact/kit.webp'
const SKY_URL = './ready/compact/sky.webp'
//
// The scenery stands on the screen's ground line (GROUND_SHARE of its height
// from the top) as tall as the design's sky is there, but no wider than
// leaves NARROW_SHARE of it to a screen's width: on one held upright it is
// drawn smaller, and its sides moved apart past the edges (NARROW_OUT px at
// the most), so the middle stays open for the title and the eye. SKY_PAST: the
// sky is drawn this far past where the soil begins (px).
//
const GROUND_SHARE = 0.66
const SKY_PAST = 2
const NARROW_SHARE = 0.5
const NARROW_OUT = 130
const SIDES_W = 1296
//
// The rows' own colours give way to the air between (cfg `ready.air`): by
// `share`, the farther the more. The mist lies from `top` (design px) down
// to the ground, thickest at MIST_PEAK of the way.
//
const FAR = { share: 0.86, alpha: 0.75 }
const MID = { share: 0.5, alpha: 0.95 }
const NEAR = { share: 0.12, alpha: 1 }
const HEDGE = { share: 0.72, alpha: 0.85 }
const BUSH = { share: 0.3, alpha: 1 }
const MISTS = { far: { top: 300, alpha: 0.42 }, mid: { top: 380, alpha: 0.4 }, near: { top: 500, alpha: 0.3 } }
const MIST_PEAK = 0.72
//
// The moon's glow: how far it reaches (its radii), how strong it is at the
// moon's rim, and what is left of that on the way out.
//
const GLOW = { reach: 3.2, alpha: 0.34, stops: [[0, 1], [0.31, 1], [0.42, 0.55], [0.56, 0.25], [0.76, 0.07], [1, 0]] }
//
// The crown going up behind the low leaves is darker, by CROWN_SHADE.
//
const CROWN_SHADE = 0.6
//
// Stones behind the roots are pulled to the soil's colour, those before them
// keep their own; each darkens what lies round it (px of the design).
//
const STONE_SHADE = 0.16
const STONE_SHADOW = { blur: 7, down: 3 }
//
// All the roots are pale and close to the soil's own colour (cfg
// `ready.rootAir`): they sink into it by `share` and let it through by
// `alpha`, the more and the softer (`blur`: px of the design) the farther they
// are, as the trees do in the air.
//
const FAR_ROOT = { share: 0.78, alpha: 0.52, blur: 1.7 }
const MID_ROOT = { share: 0.72, alpha: 0.6, blur: 0.8 }
const NEAR_ROOT = { share: 0.64, alpha: 0.68, blur: 0 }
//
// The soil darkens with depth, and the roots with it: by ROOT_DEEP of the way
// to its deepest earth at the screen's bottom.
//
const ROOT_DEEP = 0.6
//
// The roots fade toward the words lying over them (CALM.share of the way in
// the middle), in an ellipse CALM.spread times the words' own size, whole
// again at its rim from CALM.core of the way out.
//
const CALM = { share: 0.72, core: 0.55, spread: 1.5 }
//
// The walked ground (the hero, the newt) is the moss's top, read once off
// the strips as they lie here: in each column the highest pixel at least
// WALK_ALPHA opaque between WALK_UP px over the ground line and WALK_DOWN px
// under it (the ground line where there is none), evened out over WALK_EVEN
// px either way and WALK_SINK px into the moss.
//
const WALK_UP = 60
const WALK_DOWN = 40
const WALK_ALPHA = 128
const WALK_EVEN = 24
const WALK_SINK = 5
const RGBA = 4
const ALPHA = 3
const OPAQUE = 255
//
// What is hidden behind what is read off a layer so fine (px in one of the view); a bird among the trees needs so much
// room about it free of that (px of the design to either side and up).
//
const COVER_DENSE = 0.5
const COVER_CELL = 6
const COVER_MOST = 9
const PERCH_ROOM = { wide: 16, high: 30, covered: 0.1 }
const HALF = 0.5
const CLEAR = 'rgba(0, 0, 0, 0)'
const MOSS_NAME = 'moss'
//
// The pictures, once loaded.
//
const art = { kit: null, sky: null }
let width = CFG.visual.screen.width
let height = CFG.visual.screen.height
let scale = 1
let out = 0

export let GROUND_Y = Math.round(height * GROUND_SHARE)

/**
 * Loads the scenery's pictures. Call before painting.
 * @returns {Promise<void>}
 */
export async function load() {
  [art.kit, art.sky] = await Promise.all([loadPictureImage(KIT_URL), loadPictureImage(SKY_URL)])
}

/**
 * Lets the scenery's pictures go (once painted: the bakes are kept instead).
 */
export function release() {
  letGoOfImage(art.kit)
  letGoOfImage(art.sky)
  art.kit = null
  art.sky = null
}

/**
 * Works out the ground line and how big the scenery is drawn for a view.
 * Call before anything reads GROUND_Y or paints.
 * @param {number} w - The view's width (px)
 * @param {number} h - Its height
 */
export function recomputeLayout(w, h) {
  width = w
  height = h
  GROUND_Y = Math.round(h * GROUND_SHARE)
  scale = Math.min(GROUND_Y / Plan.DESIGN.ground, w / (Plan.DESIGN.w * NARROW_SHARE))
  out = Math.min(NARROW_OUT, Math.max(0, SIDES_W * scale - w) * HALF)
}

/**
 * Paints the night sky, from the screen's top down to where the soil begins.
 * @param {CanvasRenderingContext2D} ctx - Target (view px)
 */
export function paintSky(ctx) {
  ctx.imageSmoothingQuality = 'high'
  art.sky && ctx.drawImage(art.sky, 0, 0, width, soilTop())
}

/**
 * How far down the screen the sky's picture reaches: the soil covers the rest.
 * @returns {number} Share of the view's height
 */
export function skyShare() {
  return Math.min(1, (soilTop() + SKY_PAST) / height)
}

/**
 * Paints the scenery on a transparent canvas (view px), see-through where
 * the sky is open.
 * @param {CanvasRenderingContext2D} ctx - Target
 * @param {function(CanvasRenderingContext2D): void} shadeSoil - Called once the soil is laid, before the roots: darkens it at the corners
 * @param {Array<{x: number, y: number, w: number, h: number}>} texts - Where words lie over the soil (their middles and sizes, view px): the roots fade there (see CALM), and no stone lies there
 */
export function paint(ctx, shadeSoil, texts) {
  const colors = CFG.visual.colors.ready
  drawMoon(ctx)
  drawPlane(ctx, drawFarTrees, colors.air, FAR)
  drawMist(ctx, MISTS.far)
  drawPlane(ctx, layer => drawSides(layer, Plan.MID_TREES), colors.air, MID)
  drawPlane(ctx, layer => drawAlong(layer, Plan.FAR_BUSHES), colors.air, HEDGE)
  drawMist(ctx, MISTS.mid)
  drawPlane(ctx, layer => drawSides(layer, Plan.NEAR_TREES), colors.air, NEAR)
  drawPlane(ctx, layer => drawSides(layer, Plan.BUSHES), colors.air, BUSH)
  drawMist(ctx, MISTS.near)
  drawSides(ctx, Plan.TRUNKS)
  drawCrowns(ctx)
  drawSides(ctx, Plan.PLANTS)
  drawAlong(ctx, Plan.GRASS)
  const stones = laidStones(texts)
  drawSoil(ctx, shadeSoil, stones.filter(stone => !stone.front))
  drawRoots(ctx, texts)
  drawStones(ctx, stones.filter(stone => stone.front), shadeSoil)
  drawMoss(ctx)
}

/**
 * Paints what stands in front of who walks the ground: the boulders and the
 * grass before them. The moss goes over their feet, there only, just as it
 * lies in the picture behind: they sit in it.
 * @param {CanvasRenderingContext2D} ctx - Target (view px, transparent)
 */
export function paintFront(ctx) {
  drawSides(ctx, Plan.BOULDERS)
  ctx.globalCompositeOperation = 'source-atop'
  drawMoss(ctx)
  ctx.globalCompositeOperation = 'source-over'
}

/**
 * The ground a creature walks (see WALK_UP).
 * @returns {Float32Array} Its Y in each column of the view
 */
export function walkedGround() {
  const band = newLayer(width, WALK_UP + WALK_DOWN)
  const ctx = band.getContext('2d', { willReadFrequently: true })
  const top = GROUND_Y - WALK_UP
  ctx.translate(0, -top)
  drawMoss(ctx)
  const { width: w, height: h } = band
  const data = ctx.getImageData(0, 0, w, h).data
  const tops = new Float32Array(w).fill(GROUND_Y)
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (data[(y * w + x) * RGBA + ALPHA] < WALK_ALPHA) continue
      tops[x] = top + y
      break
    }
  }
  band.width = 0
  band.height = 0
  return evened(tops)
}

/**
 * What the fireflies rest on, as it stands in the view: each piece's middle, foot and size.
 * @returns {{trunks: Array<Object>, plants: Array<Object>, front: Array<Object>}} Pieces {s, x, y, w, h, flip}: the big trees, what grows at their feet and along the ground, the boulders with the grass before them
 */
export function laidPieces() {
  return {
    trunks: laidSides(Plan.TRUNKS),
    plants: [...laidSides(Plan.PLANTS).filter(({ s }) => !s.startsWith(MOSS_NAME)), ...laidAlong(Plan.GRASS).map(withHeight)],
    front: laidSides(Plan.BOULDERS)
  }
}

/**
 * What of the big trees the leaves and what grows at their feet hide.
 * @returns {(x: number, y: number) => number} How much of a view point: 0 … 1
 */
export function overTrunks() {
  return coverOf(ctx => {
    drawLeaves(ctx)
    drawSides(ctx, Plan.PLANTS)
    drawAlong(ctx, Plan.GRASS)
  })
}

/**
 * What hides the trees behind.
 * @returns {Array<(x: number, y: number) => number>} How much of a view point, 0 … 1: before the near trees, before the middle ones
 */
export function overRows() {
  return [overTrees(false), overTrees(true)]
}

/**
 * Where birds may sit on the trees behind: on their branches (Plan.PERCHES), those that show, tree by tree.
 * @param {Array<Function>} over - overRows()
 * @returns {Array<Array<Array<{x: number, y: number}>>>} The near trees' and the middle ones'
 */
export function laidPerches(over) {
  return [Plan.NEAR_TREES, Plan.MID_TREES].map((plan, i) => laidSides(plan)
    .map(piece => perchesOn(piece, Plan.PERCHES))
    .map(tree => tree.filter(({ x, y }) => isClear(over[i], x, y)))
    .filter(tree => tree.length))
}

/**
 * The same coverings as plain data, to be kept: a digit a cell of COVER_CELL px, row by row, down to the ground.
 * @param {Array<Function>} over - overRows()
 * @returns {Array<{across: number, cells: string}>}
 */
export function laidCovers(over) {
  const across = Math.ceil(width / COVER_CELL)
  const count = across * Math.ceil(GROUND_Y / COVER_CELL)
  return over.map(coveredAt => ({
    across,
    cells: Array.from({ length: count }, (_, i) => Math.round(coveredAt((i % across + HALF) * COVER_CELL, (Math.floor(i / across) + HALF) * COVER_CELL) * COVER_MOST)).join('')
  }))
}

/**
 * How much of a view point such a covering hides.
 * @param {{across: number, cells: string}} cover - One of laidCovers()
 * @param {number} x - View X
 * @param {number} y - View Y
 * @returns {number} 0 … 1
 */
export function coveredAt({ across, cells }, x, y) {
  const column = Math.max(0, Math.min(across - 1, Math.floor(x / COVER_CELL)))
  return (cells[Math.max(0, Math.floor(y / COVER_CELL)) * across + column] ?? 0) / COVER_MOST
}

/**
 * Where a bird may sit on the big trees' boughs (Plan.FRONT_PERCHES), where the view reaches, tree by tree.
 * @returns {Array<Array<{x: number, y: number}>>}
 */
export function laidFrontPerches() {
  return laidSides(Plan.TRUNKS).map(piece => perchesOn(piece, Plan.FRONT_PERCHES).filter(({ x, y }) => isInView(x, y)))
}

/**
 * How big the scenery is drawn: px of the view in one of the design.
 * @returns {number}
 */
export function size() {
  return scale
}

/**
 * A painted piece alone, as big as it lies on the sheet.
 * @param {string} s - Its name
 * @returns {HTMLCanvasElement}
 */
export function cutOf(s) {
  const [x, y, w, h] = READY_KIT[s]
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d', { willReadFrequently: true }).drawImage(art.kit, x, y, w, h, 0, 0, w, h)
  return canvas
}
//
// How much of a view point is hidden before the trees behind: by the big ones and their leaves, for the middle row by the near one too.
//
function overTrees(isMid) {
  return coverOf(ctx => {
    isMid && drawSides(ctx, Plan.NEAR_TREES)
    drawSides(ctx, Plan.TRUNKS)
    drawLeaves(ctx)
  })
}
//
// Reads off how opaque some pieces are, drawn alone on a layer COVER_DENSE as fine as the view.
//
function coverOf(draw) {
  const layer = newLayer(Math.ceil(width * COVER_DENSE), Math.ceil(height * COVER_DENSE))
  const { width: w, height: h } = layer
  const ctx = layer.getContext('2d', { willReadFrequently: true })
  ctx.scale(COVER_DENSE, COVER_DENSE)
  draw(ctx)
  const { data } = ctx.getImageData(0, 0, w, h)
  const covers = Uint8Array.from({ length: w * h }, (_, i) => data[i * RGBA + ALPHA])
  layer.width = 0
  layer.height = 0
  return (x, y) => {
    const column = Math.max(0, Math.min(w - 1, Math.floor(x * COVER_DENSE)))
    const line = Math.max(0, Math.min(h - 1, Math.floor(y * COVER_DENSE)))
    return covers[line * w + column] / OPAQUE
  }
}
//
// The big trees' leaves alone: how light they are is of no matter there.
//
function drawLeaves(ctx) {
  ['left', 'right'].forEach((side, i) => {
    drawCrownUp(ctx, side, createSeededRandom(Plan.CROWN.seed + i))
    drawSide(ctx, side, Plan.LEAVES[side])
  })
}
//
// Whether a bird with its feet there shows whole: nothing over it and round it, and all of it in the view.
//
function isClear(coveredAt, x, y) {
  const wide = PERCH_ROOM.wide * scale
  const high = PERCH_ROOM.high * scale
  return isInView(x, y) && [-1, 0, 1].every(across => [0, HALF, 1].every(up => coveredAt(x + across * wide, y - up * high) < PERCH_ROOM.covered))
}
function isInView(x, y) {
  const wide = PERCH_ROOM.wide * scale
  return x > wide && x < width - wide && y > PERCH_ROOM.high * scale
}
//
// The perches of a piece as it stands.
//
function perchesOn({ s, x, y, w, h, flip }, perches) {
  return perches[s].map(([across, down]) => ({ x: x + (across - HALF) * w * (flip ? -1 : 1), y: y - h + down * h }))
}
//
// Each column's mean over WALK_EVEN px either way: no step at every leaf.
//
function evened(tops) {
  return tops.map((_, x) => {
    const near = tops.subarray(Math.max(0, x - WALK_EVEN), x + WALK_EVEN + 1)
    return near.reduce((sum, y) => sum + y, 0) / near.length + WALK_SINK * scale
  })
}
//
// Where a height of the design lies on the screen.
//
function groundUp(y) {
  return GROUND_Y + (y - Plan.DESIGN.ground) * scale
}
//
// Where the soil begins on the screen (a whole px: no seam).
//
function soilTop() {
  return Math.round(groundUp(Plan.DESIGN.soil))
}
//
// Where a place across the design lies on the screen, on the side it keeps
// to (each side keeps its distance from its own edge).
//
function across(side, x) {
  return side === 'left' ? x * scale - out : width - (Plan.DESIGN.w - x) * scale + out
}
//
// One piece, its middle at `x` and its foot at `y` of the screen, `w` wide.
//
function drawPiece(ctx, piece, x, y, w) {
  const [sx, sy, sw, sh] = READY_KIT[piece.s]
  const h = w * sh / sw
  if (!art.kit || y < 0 || x + w < 0 || x - w > width) return
  ctx.save()
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(x, y - h * HALF)
  ctx.rotate(piece.turn ?? 0)
  ctx.scale(piece.flip ? -1 : 1, 1)
  ctx.drawImage(art.kit, sx, sy, sw, sh, -w * HALF, -h * HALF, w, h)
  ctx.restore()
}
function withHeight(piece) {
  const [, , w, h] = READY_KIT[piece.s]
  return { ...piece, h: piece.w * h / w }
}
function laidSides(plan) {
  return ['left', 'right'].flatMap(side => plan[side].map(({ s, x, y, w, flip }) => withHeight({ s, x: across(side, x), y: groundUp(y), w: w * scale, flip })))
}
function drawSide(ctx, side, pieces) {
  pieces.forEach(piece => drawPiece(ctx, piece, across(side, piece.x), groundUp(piece.y), piece.w * scale))
}
function drawSides(ctx, plan) {
  drawSide(ctx, 'left', plan.left)
  drawSide(ctx, 'right', plan.right)
}
//
// A row of pieces on a layer of its own, pulled to a colour by `share`, laid
// down `alpha` opaque and, if asked, blurred.
//
function drawPlane(ctx, draw, color, look) {
  const layer = layerLike(ctx)
  draw(layer)
  tint(layer, color, look.share)
  ctx.globalAlpha = look.alpha
  compose(ctx, layer, look.blur)
  ctx.globalAlpha = 1
}
function tint(ctx, color, share) {
  ctx.globalCompositeOperation = 'source-atop'
  ctx.globalAlpha = share
  ctx.fillStyle = color
  ctx.fillRect(0, 0, width, height)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
}
//
// The moon and its glow, behind every branch.
//
function drawMoon(ctx) {
  const { x, y, w } = Plan.MOON
  const r = w * HALF * scale
  const cx = across('right', x)
  const cy = groundUp(y) - r
  const [red, green, blue] = parseHex(CFG.visual.colors.ready.moonGlow)
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * GLOW.reach)
  GLOW.stops.forEach(([at, left]) => glow.addColorStop(at, `rgba(${red}, ${green}, ${blue}, ${GLOW.alpha * left})`))
  ctx.fillStyle = glow
  ctx.fillRect(cx - r * GLOW.reach, cy - r * GLOW.reach, r * GLOW.reach * 2, r * GLOW.reach * 2)
  drawPiece(ctx, Plan.MOON, cx, cy + r, r * 2)
}
//
// Mist from a height of the design down to the soil.
//
function drawMist(ctx, mist) {
  const [r, g, b] = parseHex(CFG.visual.colors.ready.mist)
  const top = groundUp(mist.top)
  const fade = ctx.createLinearGradient(0, top, 0, soilTop())
  fade.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`)
  fade.addColorStop(MIST_PEAK, `rgba(${r}, ${g}, ${b}, ${mist.alpha})`)
  fade.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${mist.alpha})`)
  ctx.fillStyle = fade
  ctx.fillRect(0, top, width, soilTop() - top)
}
//
// The farthest row: each side's trees, and on a wide screen more of them
// between the two (Plan.GAP).
//
function drawFarTrees(ctx) {
  drawSides(ctx, Plan.FAR_TREES)
  const { pieces, from, step, clear, y, w } = Plan.GAP
  const last = width * HALF / scale - clear
  for (let x = from, i = 0; x < last; x += step, i++) {
    const s = pieces[i % pieces.length]
    drawPiece(ctx, { s }, x * scale, groundUp(y), w * scale)
    drawPiece(ctx, { s, flip: true }, width - x * scale, groundUp(y), w * scale)
  }
}
//
// Pieces in turn along the whole ground, unevenly apart and big.
//
function drawAlong(ctx, row) {
  laidAlong(row).forEach(piece => drawPiece(ctx, piece, piece.x, piece.y, piece.w))
}
function laidAlong(row) {
  const rng = createSeededRandom(row.seed)
  const laid = []
  for (let x = 0, i = 0; x < width; x += (row.step + rng() * row.range) * scale, i++) {
    const piece = { s: row.pieces[i % row.pieces.length], flip: rng() < HALF }
    laid.push({ ...piece, x, y: groundUp(row.y), w: (row.w + rng() * (row.wRange ?? 0)) * scale })
  }
  return laid
}
//
// The leaves over the big trees: the low clusters as planned, and over them
// the crown going up, the lower rows first, each lying over the last.
//
function drawCrowns(ctx) {
  ['left', 'right'].forEach((side, i) => {
    const back = layerLike(ctx)
    drawCrownUp(back, side, createSeededRandom(Plan.CROWN.seed + i))
    tint(back, CFG.visual.colors.ready.leafShade, CROWN_SHADE)
    compose(ctx, back)
    drawSide(ctx, side, Plan.LEAVES[side])
  })
}
function drawCrownUp(ctx, side, rng) {
  const { pieces, from, top, reach, edge, stepX, stepY, w, jitter, turn } = Plan.CROWN
  for (let y = from; y > top; y -= stepY) {
    const wide = reach * (1 - rng() * edge) * Math.sqrt(1 - Math.min(1, (y - from) / (top - from)) ** 2)
    for (let x = 0; x < wide; x += stepX) {
      const at = x + (rng() - HALF) * jitter
      const piece = { s: pieces[Math.floor(rng() * pieces.length)], flip: rng() < HALF, turn: (rng() - HALF) * turn }
      drawPiece(ctx, piece, across(side, side === 'left' ? at : Plan.DESIGN.w - at), groundUp(y + (rng() - HALF) * jitter), w * scale)
    }
  }
}
//
// The soil with the stones behind the roots.
//
function drawSoil(ctx, shadeSoil, stones) {
  const { soilLayers: strata } = CFG.visual.colors.ready
  const top = soilTop()
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, top, width, height - top)
  ctx.clip()
  Soil.paint(ctx, { top, width, height: height - top, scale, strata })
  sinkDeep(ctx, shadeSoil)
  ctx.restore()
  drawStones(ctx, stones, layer => sinkStones(layer, shadeSoil))
}
//
// The stones behind the roots pulled to the soil's colour, then sunk with it.
//
function sinkStones(layer, shadeSoil) {
  layer.globalAlpha = STONE_SHADE
  layer.fillStyle = CFG.visual.colors.ready.soil
  layer.fillRect(0, 0, width, height)
  layer.globalAlpha = 1
  sinkDeep(layer, shadeSoil)
}
//
// What lies in the soil sunk toward the deep's colour (cfg `ready.soil`),
// the deeper the more: none at its top, `soilDeepShade` of the way at the
// screen's bottom; then the corners darkened.
//
function sinkDeep(ctx, shadeSoil) {
  const { soil, soilDeepShade } = CFG.visual.colors.ready
  darkenDown(ctx, soil, soilDeepShade)
  shadeSoil(ctx)
}
//
// A colour laid under the ground line, none of it at the soil's top, `share`
// at the screen's bottom.
//
function darkenDown(ctx, color, share) {
  const top = soilTop()
  const [r, g, b] = parseHex(color)
  const fade = ctx.createLinearGradient(0, top, 0, height)
  fade.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`)
  fade.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${share})`)
  ctx.fillStyle = fade
  ctx.fillRect(0, top, width, height - top)
}
//
// Where the soil's stones lie (see Plan.STONES), in the design's px.
//
function laidStones(texts) {
  const { pieces, from, stepX, stepY, bare, front, w, wRange, turn, seed } = Plan.STONES
  const rng = createSeededRandom(seed)
  const stones = []
  for (let y = from; groundUp(y) < height + stepY * scale; y += stepY) {
    for (let x = 0; x * scale < width; x += stepX) {
      const kept = rng() >= bare
      const stone = {
        s: pieces[Math.floor(rng() * pieces.length)],
        flip: rng() < HALF,
        turn: (rng() - HALF) * turn * 2,
        x: x + rng() * stepX,
        y: y + rng() * stepY,
        w: w + rng() ** 2 * wRange,
        front: rng() < front
      }
      kept && !isUnderWords(stone, texts) && stones.push(stone)
    }
  }
  return stones
}
//
// A stone is taken as wide as high here: turned, it still keeps clear.
//
function isUnderWords(stone, texts) {
  const reach = (stone.w * HALF + Plan.STONES.clear) * scale
  const x = stone.x * scale
  const y = groundUp(stone.y - stone.w * HALF * HALF)
  return texts.some(text => Math.abs(x - text.x) < text.w * HALF + reach && Math.abs(y - text.y) < text.h * HALF + reach)
}
//
// Stones on a layer of their own, darkened there by `shade`, laid down with
// their shadow.
//
function drawStones(ctx, stones, shade) {
  const layer = layerLike(ctx)
  stones.forEach(stone => drawPiece(layer, stone, stone.x * scale, groundUp(stone.y), stone.w * scale))
  layer.globalCompositeOperation = 'source-atop'
  shade(layer)
  layer.globalCompositeOperation = 'source-over'
  const fine = finenessOf(ctx)
  ctx.save()
  ctx.shadowColor = CFG.visual.colors.ready.soil
  ctx.shadowBlur = STONE_SHADOW.blur * fine
  ctx.shadowOffsetY = STONE_SHADOW.down * fine
  compose(ctx, layer)
  ctx.restore()
}
//
// The roots, the farthest first, faded under the words.
//
function drawRoots(ctx, texts) {
  const { rootAir, soilLayers } = CFG.visual.colors.ready
  const layer = layerLike(ctx)
  drawPlane(layer, far => drawSides(far, Plan.FAR_ROOTS), rootAir, FAR_ROOT)
  drawPlane(layer, mid => drawSides(mid, Plan.MID_ROOTS), rootAir, MID_ROOT)
  drawPlane(layer, near => drawSides(near, Plan.ROOTS), rootAir, NEAR_ROOT)
  layer.globalCompositeOperation = 'source-atop'
  darkenDown(layer, soilLayers[soilLayers.length - 1].color, ROOT_DEEP)
  layer.globalCompositeOperation = 'destination-out'
  texts.forEach(text => fadeUnder(layer, text))
  compose(ctx, layer)
}
function fadeUnder(ctx, text) {
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, `rgba(0, 0, 0, ${CALM.share})`)
  fade.addColorStop(CALM.core, `rgba(0, 0, 0, ${CALM.share})`)
  fade.addColorStop(1, CLEAR)
  ctx.save()
  ctx.translate(text.x, text.y)
  ctx.scale(text.w * HALF * CALM.spread, text.h * HALF * CALM.spread)
  ctx.fillStyle = fade
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}
//
// The moss from edge to edge: its strips in turn, their thin ends lapped.
//
function drawMoss(ctx) {
  const { pieces, y, w, lap } = Plan.MOSS
  for (let x = -lap, i = 0; x * scale < width; x += w - lap, i++) {
    drawPiece(ctx, { s: pieces[i % pieces.length] }, (x + w * HALF) * scale, groundUp(y), w * scale)
  }
}
function newLayer(w, h) {
  const layer = document.createElement('canvas')
  layer.width = w
  layer.height = h
  return layer
}
//
// An empty layer just as fine as the target, drawn on in the same px.
//
function layerLike(ctx) {
  const layer = newLayer(ctx.canvas.width, ctx.canvas.height).getContext('2d')
  layer.setTransform(ctx.getTransform())
  return layer
}
//
// The canvas's px in one px of the design.
//
function finenessOf(ctx) {
  return ctx.getTransform().a * scale
}
//
// Lays such a layer onto its target, blurred by so many px of the design,
// then lets it go.
//
function compose(ctx, layer, blur = 0) {
  const soft = blur * finenessOf(ctx)
  ctx.save()
  ctx.resetTransform()
  soft ? drawFiltered(ctx, { blur: soft }, layer.canvas, 0, 0) : ctx.drawImage(layer.canvas, 0, 0)
  ctx.restore()
  layer.canvas.width = 0
  layer.canvas.height = 0
}
