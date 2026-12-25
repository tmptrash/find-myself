import * as Bark from './loader-bark.js'
import * as Ink from './loader-ink.js'
//
// A level's loader stalk in the pieces of the owner's painting of it: the
// forest's living branch, the cave's thorny root (forest-loader-branch.js,
// cave-loader-branch.js: their plans). In the painting it is grown full circle.
// Here its bark is laid along the line the loader grows, and what stands on it
// comes out behind the eye as it goes on. All of it goes by the stalk's length
// alone, so whoever draws the loader draws the same. Nothing of the page is
// used: it is drawn off its thread too (loader-worker.js).
//
// A plan is in px of its sheet:
//   bark: the strip of bark as long as the whole circle, cut into `rows` (their
//     tops on the sheet) of `long` px, each running on a little past its end;
//     `tall`: how high it is; `tip`: how wide the stalk is at the eye, of its foot
//   lid: the bark a lid is covered with: strips of it side by side, the first cut
//     `from` px along it, each next one `apart` px further on, `edge` px off each
//     side of them
//   pieces: [x, y, w, h, and where in it (px from its left, from its top) it is
//     set]; it lies as on a stalk going right, its outer side up; the eye's are
//     set on the eye's middle
//   eye: the pieces the eye is made of, the farthest first; iris: the piece
//     that looks about
//   grown: what stands on it, the farthest first: `at` px along the circle, `off`
//     px out from its middle line; `out`: when it comes out, `from` px of the
//     stalk past its place, whole `over` px later; `gone`: when it goes again (a bud
//     opening into leaves); `spin`: rad it comes round by; `stirs`: it stirs a
//     little all the time; `flip`: mirrored
//
// The painting's circle: its radius (px of the sheet), and that of the loader's
// (units: loader-ring.js).
//
const PAINTED_R = 461.5
const RING_R = 92
//
// The bark is laid in short cuts across the stalk, each lapping LAP px over the
// next one.
//
const LAP = 3
//
// What comes out swells BACK past its size and settles.
//
const BACK = 1.4
const STIR = { by: 0.045, speed: 1.7, apart: 0.021 }
//
// A lid is a shell round the ball. Its strips of bark run from pole to pole, laid
// in LID_SLICES cuts, each lapping LID_LAP of the ball's radius over the next. Its
// thick lip, LID_LIP rad wide, is lit along its middle, with a groove LID_GROOVE
// rad wide behind it and a dark rim LID_RIM rad wide; it casts a shadow LID_CAST
// rad wide on the ball. Soft ones are laid in SOFT_STEPS layers.
//
const LID_SLICES = 24
const LID_LAP = 0.03
const LID_LIP = 0.24
const LID_GROOVE = 0.12
const LID_RIM = 0.05
const LID_CAST = 0.36
const SOFT_STEPS = 5
//
// The light on it: a lit spot LIT_OFF of the radius toward the sun, gone by
// LIT_END of the way to its dark limb, which is LIMB_R of the radius from there.
//
const LIT_OFF = 0.42
const LIT_END = 0.42
const LIMB_R = 1.45
//
// How strong each of them is (a soft one: its every layer), as the last two
// digits of a hex colour.
//
const ALPHA = { none: '00', lit: '70', limb: 'd8', lip: '1e', groove: '2c', rim: 'b0', cast: '24' }
const HALF = 0.5
const QUARTER = Math.PI / 2

/**
 * A sheet of pieces made ready to be drawn from.
 * @param {CanvasImageSource} img - The sheet's compact copy
 * @param {{x: number, y: number, cw: number}} crop - Its crop (src/compact-assets.js)
 * @returns {{img: CanvasImageSource, x: number, y: number, share: number}} The kit; `share`: its px a px of the sheet
 */
export function kitOf(img, { x, y, cw }) {
  return { img, x, y, share: img.width / cw }
}

/**
 * Draws the stalk along its line with all that stands on it.
 * @param {Object} plan - The level's plan
 * @param {Object} kit - Its pieces (kitOf)
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, in the look's px
 * @param {Array<Object>} line - The stalk's line (loader-ink.js)
 * @param {number} len - Its length (the look's px)
 * @param {number} px - Units of the loader's picture a px of the look
 * @param {number} time - The loader's time (s)
 */
export function onDraw(plan, kit, ctx, line, len, px, time) {
  const size = sizeOf(px)
  const long = len / size
  drawBark(plan.bark, kit, ctx, line, long, size)
  for (const thing of plan.grown) drawThing(plan, kit, ctx, line, long, size, thing, time)
}

/**
 * Lays the plan's bark along any line, evenly thick, for a branch that is no
 * loader's (the forest's dialog).
 * @param {Object} plan - The level's plan
 * @param {Object} kit - Its pieces (kitOf)
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Array<Object>} line - The branch's line (loader-ink.js: points Ink.STEP apart)
 * @param {number} size - The context's px a px of the sheet
 * @param {number} from - Where on the strip of bark it begins (px of the sheet)
 */
export function layBark(plan, kit, ctx, line, size, from) {
  drawBark({ ...plan.bark, tip: 1 }, kit, ctx, line, (line.length - 1) * Ink.STEP / size, size, from)
}

/**
 * Sets one of the plan's pieces on a point of a line, as on a stalk.
 * @param {Object} plan - The level's plan
 * @param {Object} kit - Its pieces (kitOf)
 * @param {CanvasRenderingContext2D} ctx - Canvas context
 * @param {Object} at - The line's point
 * @param {string} name - The piece
 * @param {number} size - The context's px a px of the sheet
 * @param {number} [off=0] - How far out from the line (px of the sheet)
 * @param {number} [spin=0] - Turned by (rad)
 */
export function setPiece(plan, kit, ctx, at, name, size, off = 0, spin = 0) {
  ctx.save()
  standAt(ctx, at, size)
  ctx.translate(0, -off)
  ctx.rotate(spin)
  drawPiece(kit, ctx, plan.pieces[name])
  ctx.restore()
}

/**
 * Draws the eye round the origin.
 * @param {Object} plan - The level's plan
 * @param {Object} kit - Its pieces (kitOf)
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, in the look's px
 * @param {number} px - Units of the loader's picture a px of the look
 * @param {number} lookX - How far its iris looks aside (the look's px)
 * @param {number} lookY - How far down
 */
export function drawEye(plan, kit, ctx, px, lookX, lookY) {
  const size = sizeOf(px)
  ctx.save()
  ctx.scale(size, size)
  plan.eye.forEach(name => drawPiece(kit, ctx, plan.pieces[name]))
  ctx.translate(lookX / size, lookY / size)
  drawPiece(kit, ctx, plan.pieces[plan.iris])
  ctx.restore()
}

/**
 * Draws a lid of bark, round as the ball it slides over.
 * @param {Object} plan - The level's plan
 * @param {Object} kit - Its pieces (kitOf)
 * @param {CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D} ctx - Canvas context, in the look's px, the eye round its origin
 * @param {Object} lid - The lid
 * @param {number} lid.px - Units of the loader's picture a px of the look
 * @param {number} lid.r - The ball's radius (the look's px)
 * @param {number} lid.edge - Where its edge is, rad round the ball: -PI / 2 open, 0 over the middle, PI / 2 all shut
 * @param {number} [lid.turn] - The side it comes from: 0 the left, PI / 2 the top (rad)
 * @param {{light: string, contour: string}} lid.ink - Its light and its dark
 */
export function drawLid(plan, kit, ctx, { px, r, edge, turn = 0, ink }) {
  ctx.save()
  ctx.rotate(turn)
  fillSoft(ctx, r, edge, edge, edge + LID_CAST, ink.contour + ALPHA.cast)
  traceLune(ctx, r, -QUARTER, edge)
  ctx.clip()
  layLidBark(plan, kit, ctx, sizeOf(px), r, edge)
  ctx.rotate(-turn)
  ctx.fillStyle = roundLight(ctx, r, ink)
  ctx.fillRect(-r, -r, r * 2, r * 2)
  ctx.rotate(turn)
  fillSoft(ctx, r, edge - LID_LIP - LID_GROOVE, edge - LID_LIP, edge - LID_LIP, ink.contour + ALPHA.groove)
  fillSoft(ctx, r, edge - LID_LIP, edge - LID_LIP * HALF, edge, ink.light + ALPHA.lip)
  fillLune(ctx, r, edge - LID_RIM, edge, ink.contour + ALPHA.rim)
  ctx.restore()
}
//
// The strips of bark side by side back from the lid's edge, each narrowing to the
// poles and foreshortened toward the ball's limb, its cuts slanted along it.
//
function layLidBark({ bark, lid }, kit, ctx, size, r, edge) {
  const tall = bark.tall - lid.edge * 2
  const wide = tall * size / r
  const cut = Math.PI * r / size / LID_SLICES
  ctx.save()
  ctx.rotate(QUARTER)
  for (let strip = 0; edge - strip * wide > -QUARTER; strip++) {
    const near = Math.sin(edge - strip * wide)
    const far = Math.sin(Math.max(-QUARTER, edge - (strip + 1) * wide))
    for (let i = 0; i < LID_SLICES; i++) {
      const from = i / LID_SLICES * Math.PI
      const to = (i + 1) / LID_SLICES * Math.PI
      const top = -Math.cos(from) * r
      const high = (Math.cos(from) - Math.cos(to)) * r
      const half = (Math.sin(from) + Math.sin(to)) * HALF * r
      const slant = (Math.sin(from) - Math.sin(to)) * r / high * (near + far) * HALF
      ctx.save()
      ctx.transform(1, slant, 0, 1, 0, -slant * (top + high * HALF))
      drawCut(kit, ctx, lid.from + strip * lid.apart + i * cut, bark.rows[0] + lid.edge, cut, tall, top, -near * half, high + LID_LAP * r, (near - far) * half + LID_LAP * r)
      ctx.restore()
    }
  }
  ctx.restore()
}
//
// A ball's light: a lit spot toward the sun, its limb dark.
//
function roundLight(ctx, r, { light, contour }) {
  const x = Bark.SUN.x * r * LIT_OFF
  const y = Bark.SUN.y * r * LIT_OFF
  const shade = ctx.createRadialGradient(x, y, 0, x, y, r * LIMB_R)
  shade.addColorStop(0, light + ALPHA.lit)
  shade.addColorStop(LIT_END, light + ALPHA.none)
  shade.addColorStop(LIT_END, contour + ALPHA.none)
  shade.addColorStop(1, contour + ALPHA.limb)
  return shade
}
//
// A soft one: layers narrowing onto the line `core`, where it is the strongest.
//
function fillSoft(ctx, r, from, core, to, color) {
  for (let i = 1; i <= SOFT_STEPS; i++) {
    const share = i / SOFT_STEPS
    fillLune(ctx, r, core + (from - core) * share, core + (to - core) * share, color)
  }
}
function fillLune(ctx, r, from, to, color) {
  traceLune(ctx, r, from, to)
  ctx.fillStyle = color
  ctx.fill()
}
//
// The path round what lies on a ball between two of its lines from pole to pole,
// each given by its angle round it, kept on its near half.
//
function traceLune(ctx, r, from, to) {
  const a = Math.sin(Math.max(-QUARTER, Math.min(QUARTER, from)))
  const b = Math.sin(Math.max(-QUARTER, Math.min(QUARTER, to)))
  ctx.beginPath()
  ctx.ellipse(0, 0, Math.abs(a) * r, r, 0, -QUARTER, QUARTER, a < 0)
  ctx.ellipse(0, 0, Math.abs(b) * r, r, 0, QUARTER, -QUARTER, b > 0)
  ctx.closePath()
}
//
// The look's px a px of the sheet.
//
function sizeOf(px) {
  return RING_R / PAINTED_R / px
}
//
// The strip begins `from` px along; a branch longer than it goes round to its
// beginning.
//
function drawBark({ rows, long: rowLong, tall, tip }, kit, ctx, line, long, size, from = 0) {
  const step = Ink.STEP / size
  for (let i = 0; i < line.length - 1; i++) {
    const past = i * step
    const s = (from + past) % (rowLong * rows.length)
    const row = Math.floor(s / rowLong)
    ctx.save()
    standAt(ctx, line[i], size)
    ctx.scale(1, Ink.widthAt(1, tip, past / long))
    drawCut(kit, ctx, s - row * rowLong, rows[row], Math.min(step, long - past) + LAP, tall, 0, -tall / 2)
    ctx.restore()
  }
}
function drawThing({ pieces }, kit, ctx, line, long, size, { at, off = 0, piece, out, gone, spin = 0, stirs, flip }, time) {
  const past = long - at
  const come = shareOf(past, out)
  const grown = swell(come) * (gone ? 1 - shareOf(past, gone) : 1)
  if (come <= 0 || grown <= 0) return
  ctx.save()
  standAt(ctx, Ink.pointOn(line, at * size), size)
  ctx.translate(0, -off)
  ctx.rotate(spin * (1 - come) + (stirs ? Math.sin(time * STIR.speed + at * STIR.apart) * STIR.by : 0))
  ctx.scale(flip ? -grown : grown, grown)
  drawPiece(kit, ctx, pieces[piece])
  ctx.restore()
}
//
// Sheet px from here on, from a point of the stalk: x along it, y in.
//
function standAt(ctx, { x, y, tx, ty }, size) {
  ctx.transform(tx * size, ty * size, -ty * size, tx * size, x, y)
}
function drawPiece(kit, ctx, [x, y, w, h, midX, midY]) {
  drawCut(kit, ctx, x, y, w, h, -midX, -midY)
}
//
// A cut of the sheet, only as much of it as is in the picture: the compact copy is
// cropped, and of a cut that reaches past an ImageBitmap's edge, by half a px even,
// Safari draws nothing (the page's loader is drawn from one, loader-worker.js:
// half of the cave's root was missing on an iPhone).
//
function drawCut({ img, x: cropX, y: cropY, share }, ctx, x, y, w, h, toX, toY, toW = w, toH = h) {
  const left = Math.max(0, (x - cropX) * share)
  const top = Math.max(0, (y - cropY) * share)
  const wide = Math.min(img.width, (x - cropX + w) * share) - left
  const high = Math.min(img.height, (y - cropY + h) * share) - top
  if (wide <= 0 || high <= 0) return
  const kx = toW / w
  const ky = toH / h
  ctx.drawImage(img, left, top, wide, high, toX + (left / share + cropX - x) * kx, toY + (top / share + cropY - y) * ky, wide / share * kx, high / share * ky)
}
function shareOf(past, { from, over }) {
  return Math.max(0, Math.min(1, (past - from) / over))
}
//
// 0 … 1, a little past 1 on its way.
//
function swell(share) {
  const left = share - 1
  return 1 + (BACK + 1) * left ** 3 + BACK * left ** 2
}
