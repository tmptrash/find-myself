import { CAVE_CFG } from '../cfg.js'
//
// Sand settled on a bed under water (the upper lake's, the pool's), seen
// cut away from the side (CAVE_CFG.colors.sand). Its `look`: `h` px deep
// over the bed, swelling in drifts `drift` px more every `driftLen` px,
// rippled `ripple` px every `rippleLen` px, none where the bed is steeper
// than `steep` (its slope read SLOPE_DX px either side), its top never
// over `least` (world Y; none: any). It lies on down `under` px into the
// soil (UNDER if not given: a bed drawn under the soil hides it there);
// its crest is lit RIM px thick (only where it lies RIM px deep at least:
// no lit line along a bare steep bed), GRAINS dark and light grains a px
// of its length speckled over it; its outline a point every STEP px.
//
const C = CAVE_CFG.colors.sand
const SLOPE_DX = 6
const UNDER = 6
const RIM = 1.5
const GRAINS = 0.6
const STEP = 2
const TAU = Math.PI * 2
const HALF = 0.5

/**
 * The sand's top at a world X over a bed (the bed itself where it is too
 * steep for any to lie on it).
 * @param {{h: number, drift: number, driftLen: number, ripple: number, rippleLen: number, steep: number, least?: number, under?: number}} look - Its look (see the module's note)
 * @param {(x: number) => number} bedAt - The bed's world Y at a world X
 * @param {number} x - World X
 * @returns {number} World Y
 */
export function topAt(look, bedAt, x) {
  const bed = bedAt(x)
  const slope = Math.abs(bedAt(x + SLOPE_DX) - bedAt(x - SLOPE_DX)) / (2 * SLOPE_DX)
  const lies = Math.max(0, 1 - slope / look.steep)
  const swell = (Math.sin(TAU * x / look.driftLen) * HALF + HALF) * look.drift + Math.sin(TAU * x / look.rippleLen) * look.ripple
  return Math.min(bed, Math.max(look.least ?? -Infinity, bed - (look.h + swell) * lies))
}

/**
 * Paints the sand over a bed between two world X's: its body down into
 * the soil, its lit crest, its grains.
 * @param {CanvasRenderingContext2D} ctx - World-translated context
 * @param {() => number} rng - Random numbers for its grains
 * @param {Object} look - Its look (see topAt)
 * @param {(x: number) => number} bedAt - The bed's world Y at a world X
 * @param {number} x1 - World X it starts at
 * @param {number} x2 - World X it ends at
 */
export function paint(ctx, rng, look, bedAt, x1, x2) {
  const tops = []
  for (let x = x1; x <= x2; x += STEP) tops.push({ x, y: topAt(look, bedAt, x) })
  ctx.fillStyle = C.sand
  ctx.beginPath()
  tops.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)))
  const under = look.under ?? UNDER
  for (let i = tops.length - 1; i >= 0; i--) ctx.lineTo(tops[i].x, bedAt(tops[i].x) + under)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = C.light
  ctx.lineWidth = RIM
  ctx.beginPath()
  let pen = false
  for (const pt of tops) {
    const lies = bedAt(pt.x) - pt.y > RIM
    lies && (pen ? ctx.lineTo(pt.x, pt.y + RIM * HALF) : ctx.moveTo(pt.x, pt.y + RIM * HALF))
    pen = lies
  }
  ctx.stroke()
  const grains = Math.round((x2 - x1) * GRAINS)
  for (let i = 0; i < grains; i++) {
    const x = x1 + rng() * (x2 - x1)
    const top = topAt(look, bedAt, x) + RIM
    const deep = bedAt(x) + under - top
    ctx.fillStyle = rng() < HALF ? C.dark : C.light
    deep > 1 && ctx.fillRect(Math.round(x), Math.round(top + rng() * deep), 1, 1)
  }
}
