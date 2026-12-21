import { CFG } from '../../../cfg.js'
import { parseHex } from '../../../utils/helper.js'
import { CAVE_CFG } from '../cfg.js'
//
// What makes the ground read as earth (cave-scene.js paints it into the
// terrain bake), laid by world coordinates, so tiles of the bake meet with
// no seam: in the mass (paintMass, before the burrows are cut and the light
// is taken off): soft darker and lighter patches (BLOT_*) and flat stones
// in groups (GROUP_*) — of many sizes, some standing out, some hardly, with
// bare stretches between. Their colours are given as they are to look;
// painted before the darkening, they are laid on brighter by as much as it
// takes off them. Nothing along the ground's edges nor round its burrows.
//
const C = CAVE_CFG.earth.crust
const SEED = 6310
const BLOT_CELL = 100
const BLOT_RATE = 0.6
const BLOT_R = [18, 46]
const BLOT_DARK_SHARE = 0.62
const BLOT_DARK_ALPHA = 0.22
const BLOT_LIGHT_ALPHA = 0.17
const BLOT_LOBES = 5
const BLOT_FLAT = 0.55
const BLOT_CORE = 0.35
const BLOT_SPREAD = 1.25
const GROUP_CELL = 170
const GROUP_RATE = 0.45
const GROUP_STONES = [2, 7]
const GROUP_SPREAD = 34
const STONE_W = [4, 17]
const STONE_BIG_POW = 2.4
const STONE_FLAT = [0.45, 0.75]
const STONE_POINTS = 8
const STONE_JAG = 0.3
const STONE_SHADE_DROP = 1.6
const FAR = 255
const HALF = 0.5
const TAU = Math.PI * 2
const HASH_X = 127.1
const HASH_Y = 311.7
const HASH_SALT = 74.7
const HASH_SCALE = 43758.5453

/**
 * The blotches and the stones in the ground's mass, over what of it is
 * painted by now.
 * @param {CanvasRenderingContext2D} ctx - World-translated context of the ground
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect painted
 * @param {(x: number, y: number) => boolean} isUnderLake - Whether a spot keeps its light (under the lake's water)
 */
export function paintMass(ctx, rect, isUnderLake) {
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  paintBlotches(ctx, rect, isUnderLake)
  paintStoneGroups(ctx, rect, isUnderLake)
  ctx.restore()
}

//
// Patches of darker and lighter earth, each a few flat round lobes laid over
// one another: whole over BLOT_CORE of a lobe, fading out to its rim (no
// corner and no edge of them shows).
//
function paintBlotches(ctx, rect, isUnderLake) {
  eachCell(rect, BLOT_CELL, BLOT_R[1] * 2, (cx, cy) => {
    if (rand(cx, cy, 1) > BLOT_RATE) return
    const x = (cx + rand(cx, cy, 2)) * BLOT_CELL
    const y = (cy + rand(cx, cy, 3)) * BLOT_CELL
    if (isUnderLake(x, y)) return
    const dark = rand(cx, cy, 4) < BLOT_DARK_SHARE
    const rgb = unshaded(dark ? C.mottleDark : C.mottleLight)
    const r = between(BLOT_R, rand(cx, cy, 5))
    const alpha = dark ? BLOT_DARK_ALPHA : BLOT_LIGHT_ALPHA
    for (let i = 0; i < BLOT_LOBES; i++) {
      const lx = x + (rand(cx, cy, 6 + i) - HALF) * r * 2
      const ly = y + (rand(cx, cy, 12 + i) - HALF) * r
      const size = r * (HALF + rand(cx, cy, 18 + i))
      softLobe(ctx, lx, ly, size * BLOT_SPREAD, rgb, alpha)
    }
  })
}
function softLobe(ctx, x, y, r, rgb, alpha) {
  const soft = ctx.createRadialGradient(0, 0, r * BLOT_CORE, 0, 0, r)
  soft.addColorStop(0, rgba(rgb, alpha))
  soft.addColorStop(1, rgba(rgb, 0))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, BLOT_FLAT)
  ctx.fillStyle = soft
  ctx.fillRect(-r, -r, r * 2, r * 2)
  ctx.restore()
}
//
// Flat stones in groups: mostly small, a few big, each a jagged oval of its
// own colour over its own shade.
//
function paintStoneGroups(ctx, rect, isUnderLake) {
  const shade = rgba(unshaded(C.stoneShade), 1)
  const colors = C.stones.map(hex => rgba(unshaded(hex), 1))
  eachCell(rect, GROUP_CELL, GROUP_SPREAD * 2, (cx, cy) => {
    if (rand(cx, cy, 21) > GROUP_RATE) return
    const x = (cx + rand(cx, cy, 22)) * GROUP_CELL
    const y = (cy + rand(cx, cy, 23)) * GROUP_CELL
    const count = Math.round(between(GROUP_STONES, rand(cx, cy, 24)))
    for (let i = 0; i < count; i++) {
      const sx = x + (rand(cx, cy, 30 + i) - HALF) * GROUP_SPREAD * 2
      const sy = y + (rand(cx, cy, 40 + i) - HALF) * GROUP_SPREAD
      if (isUnderLake(sx, sy)) continue
      const w = between(STONE_W, rand(cx, cy, 50 + i) ** STONE_BIG_POW)
      const h = w * between(STONE_FLAT, rand(cx, cy, 60 + i))
      const seed = rand(cx, cy, 70 + i)
      ctx.fillStyle = shade
      stonePath(ctx, sx, sy + STONE_SHADE_DROP, w, h, seed)
      ctx.fill()
      ctx.fillStyle = colors[Math.floor(rand(cx, cy, 80 + i) * colors.length)]
      stonePath(ctx, sx, sy, w, h, seed)
      ctx.fill()
    }
  })
}
function stonePath(ctx, x, y, w, h, seed) {
  ctx.beginPath()
  for (let i = 0; i < STONE_POINTS; i++) {
    const a = i / STONE_POINTS * TAU
    const reach = 1 - STONE_JAG * HALF + rand(i, Math.floor(seed * HASH_SCALE), 90) * STONE_JAG
    const px = x + Math.cos(a) * w * HALF * reach
    const py = y + Math.sin(a) * h * HALF * reach
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.closePath()
}
//
// Every cell of a world grid whose things (reaching `pad` px out of it) can
// touch the rect.
//
function eachCell(rect, size, pad, visit) {
  for (let cy = Math.floor((rect.y1 - pad) / size); cy <= Math.floor((rect.y2 + pad) / size); cy++) {
    for (let cx = Math.floor((rect.x1 - pad) / size); cx <= Math.floor((rect.x2 + pad) / size); cx++) visit(cx, cy)
  }
}
//
// The colour to paint before the darkening (CFG.visual.groundDarkening
// toward groundShade) so that it looks as given after it.
//
function unshaded(hex) {
  const amount = Math.min(0.95, Math.max(0, CFG.visual.groundDarkening))
  const shade = parseHex(CFG.visual.groundShade)
  return parseHex(hex).map((v, i) => Math.round(Math.max(0, Math.min(FAR, (v - shade[i] * amount) / (1 - amount)))))
}
function rgba(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}
function between([from, to], t) {
  return from + (to - from) * t
}
//
// A number 0 … 1 set by a pair of whole numbers and a salt.
//
function rand(x, y, salt) {
  const v = Math.sin(x * HASH_X + y * HASH_Y + salt * HASH_SALT) * HASH_SCALE
  return v - Math.floor(v)
}
