import * as BakeCache from '../../../utils/bake-cache.js'
import * as Lantern from '../components/cave-lantern.js'
import * as Pads from '../components/cave-pads.js'
import * as Atlas from './cave-atlas.js'
import * as Front from './cave-front.js'
import * as Layout from './cave-layout.js'
import * as Surface from './cave-surface.js'
//
// What is solid to the climber (cave-haggy.js, cave-haggy-nav.js): the
// platforms' soil and the solid things on it — the stones in front of
// the hero (with their joints) and the dry mushroom — and the pad
// plant's crown of leaves lying on the lake. Plants are not: it goes
// through them as the hero does. Its hands hold all of that, its limbs
// and head keep out of all of it. One mask, built once per page (the
// first time it is asked) from those things' own pictures. The hero's
// and the small creatures' ground is the soil's mask alone
// (cave-surface.js). Kept between visits (MASK_BAKE its bits, SPAN_BAKE the
// pad crown's span; bake-cache.js: keepBakes): read from the store, none of
// those pictures is read for it.
//
const MASK_BAKE = 'haggy-mask'
const SPAN_BAKE = 'haggy-pads'
let solid = null
let solidFromStore = false

/**
 * Whether a world point is solid to the climber (soil, or a thing on it).
 * Whole numbers pass without garbage.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function isSolid(x, y) {
  solid ??= kept() ?? build()
  return Surface.isSoilIn(solid.mask, x, y)
}

/**
 * The runs round everything solid to the climber (cave-surface.js runs,
 * traced once per page).
 * @returns {Array<Object>} Runs, as Surface.crawlRuns()
 */
export function runs() {
  solid ??= kept() ?? build()
  return Surface.climbRunsOf(solid.mask)
}

/**
 * Whether a world point is over the pad plant's crown (above the lake's
 * surface, within the crown's span): no water there to keep out of.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @returns {boolean}
 */
export function isOverPads(x, y) {
  solid ??= kept() ?? build()
  return y < Layout.LAKE_SURFACE_Y && x >= solid.padsX1 && x <= solid.padsX2
}
/**
 * Keeps the climber's mask and the pad crown's span for the next visit
 * (see MASK_BAKE) — once built, not when read from the store itself.
 * @param {string} scope - The bake store's folder (Layout.BAKE_SCOPE)
 */
export function keepBakes(scope) {
  if (!solid || solidFromStore) return
  BakeCache.keepBytes(scope, MASK_BAKE, Surface.bitsOf(solid.mask))
  BakeCache.keepJson(scope, SPAN_BAKE, { padsX1: finite(solid.padsX1), padsX2: finite(solid.padsX2) })
}
//
// The mask and the span as kept (Infinity, which JSON has not, as null),
// or null.
//
function kept() {
  const span = BakeCache.json(Layout.BAKE_SCOPE, SPAN_BAKE)
  const bits = span && BakeCache.bytes(Layout.BAKE_SCOPE, MASK_BAKE)
  if (!bits) return null
  solidFromStore = true
  return { mask: Surface.maskOfBits(bits), padsX1: span.padsX1 ?? Infinity, padsX2: span.padsX2 ?? -Infinity }
}
function finite(x) {
  return Number.isFinite(x) ? x : null
}
//
// The mask, and the pad crown's span.
//
function build() {
  const crown = Pads.crownLayer()
  return {
    mask: Surface.maskWith([...Front.stoneLayers(), lanternLayer(), crown].filter(Boolean)),
    padsX1: crown ? crown.x : Infinity,
    padsX2: crown ? crown.x + crown.canvas.width : -Infinity
  }
}
//
// The dry mushroom's picture standing on its platform (as cave-level.js
// sets it).
//
function lanternLayer() {
  const src = Atlas.piece(Lantern.LANTERN_PIECE)
  if (!src) return null
  const p = Layout.PLATFORMS.find(q => q.id === Layout.LANTERN.on)
  const w = Atlas.widthAt(Lantern.LANTERN_PIECE, Lantern.LANTERN_H)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w)
  canvas.height = Lantern.LANTERN_H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(src, 0, 0, w, Lantern.LANTERN_H)
  return { canvas, ctx, x: Layout.LANTERN.x - w / 2, y: Lantern.footYOn(p, Layout.LANTERN.x) - Lantern.LANTERN_H }
}
