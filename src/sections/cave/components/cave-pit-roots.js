import { applyForestFilmGrainToCanvas } from '../../forest/utils/forest-parallax-grain.js'
import { CAVE_CFG } from '../cfg.js'
import * as Burrow from '../utils/cave-burrow.js'
import * as Art from '../utils/cave-eye-roots-art.js'
import * as Surface from '../utils/cave-surface.js'
//
// The roots of the depths' stalk-eye, as painted (eye_roots.png's roots:
// cave-eye-roots-art.js), spread in the soil under its foot round the pit
// the woodlice are shut in — the roots they gnaw (gnawSpot: where, the
// root's own pixel nearest the pit's chamber; cave-eco.js setPitRoot).
// The picture is drawn SCALE world px a picture px, its trunk's flat top
// SINK px under the stalk's foot and faded out into the soil over its
// top rows, pulled toward the soil's deep red (CAVE_CFG.rootEye
// rootsShade of the way to rootsDark); only what lies in the soil is
// kept, and across a burrow's hollow BORE_SHOW of it (but for the pit's:
// the roots run through it — Burrow.cutBores) — the other roots' way.
// Drawn just over the soil, behind all that lives in the cave (as those
// roots are). Gnawed through, the eye withers and its roots dry with it
// (setDry): a dry copy (Art.dryOut) drawn over them as far as they have
// dried.
// Baked once per live k (film grain as on every bake), the two copies on
// one atlas; a pixel at least SOLID opaque counts as a root's.
//
const SPRITE = 'cave0-pit-roots'
const SCALE = 0.26
const SINK = 8
const BORE_SHOW = 0.3
const GRAIN_SEED = 9530
const ATLAS_GAP = 2
const SOLID = 200
const RGBA = 4
const HALF = 0.5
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
    dried: k.quad(bake.dried.x, bake.dried.y, bake.dried.w, bake.dried.h)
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
