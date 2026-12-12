import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import { createSeededRandom } from '../../../utils/seeded-random.js'
import * as Burrow from '../utils/cave-burrow.js'
import * as Art from '../utils/cave-eye-roots-art.js'
import * as Surface from '../utils/cave-surface.js'
//
// The roots of the depths' stalk-eye, as painted (eye_roots.png's roots:
// cave-eye-roots-art.js), spread in the soil under its foot round the pit
// the woodlice crawl into — the roots they gnaw (gnawSpot: where, the
// root's own pixel nearest the pit's chamber; cave-eco.js setPitRoot).
// The picture is drawn SCALE world px a picture px, its trunk's flat top
// SINK px under the stalk's foot and faded out into the soil over its
// top rows, pulled toward the soil's deep red (CAVE_CFG.rootEye
// rootsShade of the way to rootsDark); only what lies in the soil is
// kept, and across a burrow's hollow BORE_SHOW of it (Burrow.cutBores) —
// the other roots' way; across the pit's own (its V and chamber, which
// lie in front of them) they show dark: PIT_SHADE of the way to the
// bore's deep colour, PIT_FADE of them gone (Burrow.shadePitBores).
// Drawn just over the soil, behind all that lives in the cave (as those
// roots are). The woodlice gnawing them bite pieces off (bite): the root
// nearest a woodlouse's mouth (within BITE.reach px) loses a bite BITE.r..
// +range px round there, a few crumbs (BITE.crumbs, BITE.crumbR px, up to
// BITE.spread of the bite off it) round its edge — gnawed through, the
// roots stay so (chewThrough: BITE.through bites round the spot, BITE.seed
// their places). Gnawed through, the eye withers and its roots dry with
// it (setDry): a dry copy (Art.dryOut) drawn over them as far as they
// have dried. Baked once per live k (film grain as on every bake; baked
// anew for a scene once bitten), the two copies on one atlas — a bite
// taken out of both, only its rect sent to the GPU again; a pixel at
// least SOLID opaque counts as a root's.
//
const SPRITE = 'cave0-pit-roots'
const SCALE = 0.26
const SINK = 8
const BORE_SHOW = 0.3
const PIT_SHADE = 0.5
const PIT_FADE = 0.2
const GRAIN_SEED = 9530
const ATLAS_GAP = 2
const SOLID = 200
const BITE = { r: 2.4, range: 1.4, reach: 9, crumbs: 3, crumbR: 1.1, spread: 1.6, through: 14, seed: 9541 }
const RGBA = 4
const HALF = 0.5
const TAU = Math.PI * 2
const C = CAVE_CFG.rootEye
const bakedFor = new WeakMap()

/**
 * The roots under a stalk-eye's foot (baked on this k if they are not
 * yet).
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay instance
 * @param {number} cfg.x - The stalk's foot X (world)
 * @param {number} cfg.y - Its foot Y (the ground line)
 * @param {number} cfg.z - Draw layer (just over the soil)
 * @param {() => {left: number, top: number, right: number, bottom: number}} cfg.getView - Visible world rect
 * @param {() => boolean} [cfg.isShown] - Whether its stalk-eye is shown (the layers panel)
 * @returns {Object} Roots inst
 */
export function create(cfg) {
  const { k } = cfg
  const [bx1, by1] = Art.ROOTS.box
  const x = Math.round(cfg.x - (Art.ROOTS.trunk.x - bx1) * SCALE)
  const y = Math.round(cfg.y + SINK - (Art.ROOTS.trunk.y - by1) * SCALE)
  bakedFor.get(k)?.bitten && bakedFor.delete(k)
  const bake = bakeOf(k, x, y)
  const inst = {
    k,
    x,
    y,
    bake,
    dry: 0,
    getView: cfg.getView,
    isShown: cfg.isShown ?? null,
    draw: { sprite: SPRITE, quad: k.quad(bake.living.x, bake.living.y, bake.living.w, bake.living.h), pos: k.vec2(x, y), width: bake.w, height: bake.h, opacity: 1 },
    living: null,
    dried: k.quad(bake.dried.x, bake.dried.y, bake.dried.w, bake.dried.h),
    at: { x: 0, y: 0 }
  }
  inst.living = inst.draw.quad
  k.add([k.z(cfg.z), { draw: () => onDraw(inst) }])
  return inst
}

/**
 * How far the roots have dried (as far as their eye has withered).
 * @param {Object} inst - Roots inst
 * @param {number} share - 0 … 1
 */
export function setDry(inst, share) {
  inst.dry = share
}

/**
 * A woodlouse bites a piece off the roots at its mouth (world x, y): out
 * of the root nearest it (see BITE) — none within reach, nothing.
 * @param {Object} inst - Roots inst
 * @param {number} x - World X of its mouth
 * @param {number} y - World Y
 */
export function bite(inst, x, y) {
  const at = nearestRoot(inst, x - inst.x, y - inst.y, BITE.reach)
  at && chew(inst, at.x, at.y, BITE.r + Math.random() * BITE.range, Math.random)
}

/**
 * Whether a root lies at a woodlouse's mouth (world x, y): one within its
 * bite's reach (see BITE) — what it bites a piece off.
 * @param {Object} inst - Roots inst
 * @param {number} x - World X of its mouth
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function touches(inst, x, y) {
  return nearestRoot(inst, x - inst.x, y - inst.y, BITE.reach) !== null
}

/**
 * The roots gnawed through at a world point already (kept so): BITE.through
 * bites round it, their places seeded.
 * @param {Object} inst - Roots inst
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function chewThrough(inst, x, y) {
  const rng = createSeededRandom(BITE.seed)
  for (let i = 0; i < BITE.through; i++) {
    const a = rng() * TAU
    const d = rng() * BITE.reach
    const at = nearestRoot(inst, x - inst.x + Math.cos(a) * d, y - inst.y + Math.sin(a) * d, BITE.reach)
    at && chew(inst, at.x, at.y, BITE.r + rng() * BITE.range, rng)
  }
}

/**
 * The roots' own pixel nearest a world point (written to out): where the
 * woodlice gnaw them from there.
 * @param {Object} inst - Roots inst
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {{x: number, y: number}} out - Written
 * @returns {{x: number, y: number}} out
 */
export function gnawSpot(inst, x, y, out) {
  const { w, h, solid } = inst.bake
  let best = Infinity
  out.x = x
  out.y = y
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (!solid[j * w + i]) continue
      const d = Math.hypot(inst.x + i + HALF - x, inst.y + j + HALF - y)
      if (d >= best) continue
      best = d
      out.x = inst.x + i + HALF
      out.y = inst.y + j + HALF
    }
  }
  return out
}
//
// The root's pixel (bake px) nearest a bake point within `reach` px of it
// (null: none).
//
function nearestRoot(inst, px, py, reach) {
  const { w, h, solid } = inst.bake
  let best = reach
  let found = null
  for (let j = Math.max(0, Math.floor(py - reach)); j <= Math.min(h - 1, Math.ceil(py + reach)); j++) {
    for (let i = Math.max(0, Math.floor(px - reach)); i <= Math.min(w - 1, Math.ceil(px + reach)); i++) {
      if (!solid[j * w + i]) continue
      const d = Math.hypot(i + HALF - px, j + HALF - py)
      if (d >= best) continue
      best = d
      found = inst.at
      found.x = i + HALF
      found.y = j + HALF
    }
  }
  return found
}
//
// A bite `r` px round a bake point taken out of both copies (and a few
// crumbs round its edge), no longer a root's there; its rect sent to the
// GPU again.
//
function chew(inst, px, py, r, rng) {
  const bake = inst.bake
  const ctx = bake.ctx
  const reach = r * (1 + BITE.spread) + BITE.crumbR + 1
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = C.rootsDark
  for (const ox of bake.copies) {
    ctx.beginPath()
    ctx.arc(ox + px, ATLAS_GAP + py, r, 0, TAU)
    ctx.fill()
  }
  for (let i = 0; i < BITE.crumbs; i++) {
    const a = rng() * TAU
    const d = r * (1 + rng() * BITE.spread)
    for (const ox of bake.copies) {
      ctx.beginPath()
      ctx.arc(ox + px + Math.cos(a) * d, ATLAS_GAP + py + Math.sin(a) * d, BITE.crumbR, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()
  unsolid(bake, px, py, r)
  bake.bitten = true
  const tex = inst.k.getSprite(SPRITE)?.data?.frames?.[0]?.tex
  if (!tex) return
  for (const ox of bake.copies) {
    const x1 = Math.max(0, Math.floor(ox + px - reach))
    const y1 = Math.max(0, Math.floor(ATLAS_GAP + py - reach))
    const x2 = Math.min(bake.atlas.width, Math.ceil(ox + px + reach))
    const y2 = Math.min(bake.atlas.height, Math.ceil(ATLAS_GAP + py + reach))
    tex.update(ctx.getImageData(x1, y1, x2 - x1, y2 - y1), x1, y1)
  }
}
//
// The pixels within `r` px of a bake point no longer a root's.
//
function unsolid(bake, px, py, r) {
  const { w, h, solid } = bake
  for (let j = Math.max(0, Math.floor(py - r)); j <= Math.min(h - 1, Math.ceil(py + r)); j++) {
    for (let i = Math.max(0, Math.floor(px - r)); i <= Math.min(w - 1, Math.ceil(px + r)); i++) {
      Math.hypot(i + HALF - px, j + HALF - py) <= r && (solid[j * w + i] = 0)
    }
  }
}
//
// The roots in view (none while the stalk-eyes are hidden), their dry
// copy over them as far as they have dried.
//
function onDraw(inst) {
  if (inst.isShown && !inst.isShown()) return
  const view = inst.getView()
  const { x, y, bake } = inst
  if (x > view.right || x + bake.w < view.left || y > view.bottom || y + bake.h < view.top) return
  const draw = inst.draw
  draw.quad = inst.living
  draw.opacity = 1
  inst.k.drawSprite(draw)
  if (inst.dry <= 0) return
  draw.quad = inst.dried
  draw.opacity = inst.dry
  inst.k.drawSprite(draw)
}
//
// The roots' bake on this k (see the header): the picture cut and toned,
// faded in at its top, kept to the soil and cut by the burrows, its dry
// copy beside it; film-grained; loaded. Which pixels are a root's
// (`solid`) is read before the grain.
//
function bakeOf(k, x, y) {
  const own = bakedFor.get(k)
  if (own) return own
  const { canvas, ctx } = Art.cut(Art.ROOTS, SCALE)
  const w = canvas.width
  const h = canvas.height
  Art.toneToward(ctx, C.rootsDark, C.rootsShade)
  fadeTop(ctx, w, Art.ROOTS.fade * SCALE)
  const image = ctx.getImageData(0, 0, w, h)
  const solid = keepToSoil(image.data, w, h, x, y)
  ctx.putImageData(image, 0, 0)
  ctx.save()
  ctx.translate(-x, -y)
  Burrow.cutBores(ctx, { x1: x, y1: y, x2: x + w, y2: y + h }, BORE_SHOW)
  Burrow.shadePitBores(ctx, { x1: x, y1: y, x2: x + w, y2: y + h }, PIT_SHADE, PIT_FADE)
  ctx.restore()
  const atlas = document.createElement('canvas')
  atlas.width = w * 2 + ATLAS_GAP * 3
  atlas.height = h + ATLAS_GAP * 2
  const actx = atlas.getContext('2d', { willReadFrequently: true })
  actx.drawImage(canvas, ATLAS_GAP, ATLAS_GAP)
  actx.drawImage(canvas, w + ATLAS_GAP * 2, ATLAS_GAP)
  Art.dryOut(actx, w + ATLAS_GAP * 2, ATLAS_GAP, w, h)
  applyForestFilmGrainToCanvas(atlas, GRAIN_SEED)
  k.loadSprite(SPRITE, atlas, { singular: true, filter: 'linear' })
  canvas.width = 0
  canvas.height = 0
  const bake = {
    w,
    h,
    solid,
    atlas,
    ctx: actx,
    copies: [ATLAS_GAP, w + ATLAS_GAP * 2],
    bitten: false,
    living: { x: ATLAS_GAP / atlas.width, y: ATLAS_GAP / atlas.height, w: w / atlas.width, h: h / atlas.height },
    dried: { x: (w + ATLAS_GAP * 2) / atlas.width, y: ATLAS_GAP / atlas.height, w: w / atlas.width, h: h / atlas.height }
  }
  bakedFor.set(k, bake)
  return bake
}
//
// The picture faded in over its top `fade` px (the trunk's flat top goes
// into the soil).
//
function fadeTop(ctx, w, fade) {
  const g = ctx.createLinearGradient(0, 0, 0, fade)
  g.addColorStop(0, 'rgba(0, 0, 0, 1)')
  g.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, fade)
  ctx.restore()
}
//
// Every pixel out of the soil cleared (its top left at world x, y); which
// of those left are a root's (at least SOLID opaque).
//
function keepToSoil(data, w, h, x, y) {
  const solid = new Uint8Array(w * h)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const p = j * w + i
      if (!data[p * RGBA + 3]) continue
      if (!Surface.isSoil(x + i + HALF, y + j + HALF)) {
        data[p * RGBA + 3] = 0
        continue
      }
      solid[p] = data[p * RGBA + 3] >= SOLID ? 1 : 0
    }
  }
  return solid
}
