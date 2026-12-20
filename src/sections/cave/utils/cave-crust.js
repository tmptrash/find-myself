import { CFG } from '../../../cfg.js'
import { parseHex } from '../../../utils/helper.js'
import { noise2 } from '../../../utils/value-noise.js'
import { CAVE_CFG } from '../cfg.js'
import * as Burrow from './cave-burrow.js'
//
// What makes the ground read as earth (cave-scene.js paints it into the
// terrain bake), all of it laid by world coordinates, so tiles of the bake
// meet with no seam:
// - in the mass (paintMass, before the burrows are cut and the light is
//   taken off): ragged darker and lighter patches (BLOT_*) and flat stones in
//   groups (GROUP_*) — of many sizes, some standing out, some hardly, with
//   bare stretches between. Their colours are given as they are to look;
//   painted before the darkening, they are laid on brighter by as much as
//   it takes off them;
// - along its edges (paintEdge, after the darkening): the top layer — a
//   sharp, uneven crust along the very outline of what was painted, its
//   thickness wandering (TOP_T thick on a floor, less and broken on walls
//   and undersides: SIDE_T, UNDER_T, GAP_*), muted grey-brown, grey-olive
//   and ochre in patches, grainy, a dark line under it on a floor — and by
//   it, one spot a CELL px cell of the outline: crumbs, pebbles half out of
//   it, old moss on a floor, thin rootlets (down into a floor's soil,
//   hanging from an underside). The walls of what is dug into the soil get
//   the same broken crust (a hollow is painted into the ground: it has no
//   air to be found by). Nothing by the lake's water (isUnderLake).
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
const BLOT_JAG = 0.8
const BLOT_POINTS = 14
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
const SOLID = 128
const STEP_ORTHO = 3
const STEP_DIAG = 4
const FAR = 255
const PROBE = 7
const TOP_T = [2, 8]
const SIDE_T = [1, 4]
const UNDER_T = [1, 3.4]
const THICK_LEN = 26
const THICK_FINE_LEN = 4
const THICK_FINE_SHARE = 0.4
const GAP_LEN = 26
const GAP_UNDER = 0.34
const TONE_LEN = 17
const GRAIN = 0.28
const LIP_LIGHT = 1.18
const CRUST_ALPHA = { top: 0.96, side: 0.8, under: 0.72 }
const SHADE_PX = 3
const SHADE_ALPHA = 0.5
const CELL = 7
const CRUMB_RATE = 0.7
const CRUMB_DEPTH = [3, 22]
const PEBBLE_RATE = { top: 0.09, side: 0.04, under: 0.03 }
const PEBBLE_W = [3, 7]
const MOSS_RATE = 0.08
const MOSS_LEN = [6, 15]
const ROOT_RATE = { top: 0.07, side: 0.03, under: 0.08 }
const ROOT_LEN = [7, 24]
const ROOT_STEP = 2
const ROOT_BEND = 1.6
const ROOT_ALPHA = 0.85
const NORMAL_REACH = 3
const BURROW_T = [0.8, 2.8]
const BURROW_CRUMB_RATE = 0.12
const BURROW_CRUMB_OFF = 5
const HALF = 0.5
const TAU = Math.PI * 2
const HASH_X = 127.1
const HASH_Y = 311.7
const HASH_SALT = 74.7
const HASH_SCALE = 43758.5453
const RGBA = 4
const SIDE = { TOP: 'top', SIDE: 'side', UNDER: 'under' }
const THICK = { top: TOP_T, side: SIDE_T, under: UNDER_T }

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

/**
 * The crust along the ground's edges.
 * @param {CanvasRenderingContext2D} ctx - World-translated context of the ground
 * @param {HTMLCanvasElement} ground - The ground's canvas (its alpha: where the soil is), its corner at the rect's
 * @param {{x1: number, y1: number, x2: number, y2: number}} rect - World rect painted
 * @param {(x: number, y: number) => boolean} isUnderLake - Whether a spot lies under the lake's water
 */
export function paintEdge(ctx, ground, rect, isUnderLake) {
  const map = mapOf(ground, rect)
  paintCrust(ctx, map, isUnderLake)
  paintLitter(ctx, map, isUnderLake)
  paintBurrowEdges(ctx, rect, isUnderLake)
}
//
// Ragged patches of darker and lighter earth, a few flat lobes each laid over
// one another.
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
    ctx.fillStyle = rgba(rgb, dark ? BLOT_DARK_ALPHA : BLOT_LIGHT_ALPHA)
    for (let i = 0; i < BLOT_LOBES; i++) {
      const lx = x + (rand(cx, cy, 6 + i) - HALF) * r * 2
      const ly = y + (rand(cx, cy, 12 + i) - HALF) * r
      const size = r * (HALF + rand(cx, cy, 18 + i))
      stonePath(ctx, lx, ly, size * 2, size * 2 * BLOT_FLAT, rand(cx, cy, 24 + i), BLOT_JAG, BLOT_POINTS)
      ctx.fill()
    }
  })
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
function stonePath(ctx, x, y, w, h, seed, jag = STONE_JAG, points = STONE_POINTS) {
  ctx.beginPath()
  for (let i = 0; i < points; i++) {
    const a = i / points * TAU
    const reach = 1 - jag * HALF + rand(i, Math.floor(seed * HASH_SCALE), 90) * jag
    const px = x + Math.cos(a) * w * HALF * reach
    const py = y + Math.sin(a) * h * HALF * reach
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
  }
  ctx.closePath()
}
//
// Where the soil is on its canvas and how far each of its pixels lies from
// the air (chamfer distance, STEP_ORTHO a px; past the canvas counts as
// soil: no edge is drawn along a tile's own border).
//
function mapOf(ground, rect) {
  const w = ground.width
  const h = ground.height
  const alpha = ground.getContext('2d').getImageData(0, 0, w, h).data
  const dist = new Uint8Array(w * h)
  for (let i = 0; i < dist.length; i++) dist[i] = alpha[i * RGBA + RGBA - 1] >= SOLID ? FAR : 0
  sweep(dist, w, h, 1)
  sweep(dist, w, h, -1)
  return { w, h, dist, x0: rect.x1, y0: rect.y1 }
}
//
// One pass of the distance transform, from the top left (way 1) or the
// bottom right (way -1).
//
function sweep(dist, w, h, way) {
  const fromY = way > 0 ? 0 : h - 1
  const fromX = way > 0 ? 0 : w - 1
  for (let y = fromY; y >= 0 && y < h; y += way) {
    const prevY = y - way
    const hasPrevY = prevY >= 0 && prevY < h
    for (let x = fromX; x >= 0 && x < w; x += way) {
      const i = y * w + x
      let d = dist[i]
      if (!d) continue
      const prevX = x - way
      prevX >= 0 && prevX < w && (d = Math.min(d, dist[i - way] + STEP_ORTHO))
      if (hasPrevY) {
        const up = prevY * w + x
        d = Math.min(d, dist[up] + STEP_ORTHO)
        x > 0 && (d = Math.min(d, dist[up - 1] + STEP_DIAG))
        x < w - 1 && (d = Math.min(d, dist[up + 1] + STEP_DIAG))
      }
      dist[i] = d
    }
  }
}
//
// Which way an edge pixel faces: the air over it (a floor), under it (a
// ceiling, a ledge's underside) or neither (a wall).
//
function sideAt(map, x, y) {
  if (y >= PROBE && !map.dist[(y - PROBE) * map.w + x]) return SIDE.TOP
  return y + PROBE < map.h && !map.dist[(y + PROBE) * map.w + x] ? SIDE.UNDER : SIDE.SIDE
}
//
// The crust itself, worked out pixel by pixel on a layer of its own.
//
function paintCrust(ctx, map, isUnderLake) {
  const { w, h, dist, x0, y0 } = map
  const layer = new ImageData(w, h)
  const tones = C.tones.map(parseHex)
  const shade = parseHex(C.mottleDark)
  const reach = (TOP_T[1] + SHADE_PX) * STEP_ORTHO
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!dist[i] || dist[i] > reach) continue
      const wx = x0 + x
      const wy = y0 + y
      const side = sideAt(map, x, y)
      if (side !== SIDE.TOP && noise2(wx / GAP_LEN, wy / GAP_LEN, SEED) < GAP_UNDER) continue
      const n = noise2(wx / THICK_LEN, wy / THICK_LEN, SEED + 1) * (1 - THICK_FINE_SHARE) + noise2(wx / THICK_FINE_LEN, wy / THICK_FINE_LEN, SEED + 2) * THICK_FINE_SHARE
      const thick = between(THICK[side], n)
      const deep = dist[i] / STEP_ORTHO
      if (deep > thick) {
        side === SIDE.TOP && deep <= thick + SHADE_PX && !isUnderLake(wx, wy) && put(layer, i, shade, 1, SHADE_ALPHA)
        continue
      }
      if (isUnderLake(wx, wy)) continue
      const tone = tones[Math.min(tones.length - 1, Math.floor(noise2(wx / TONE_LEN, wy / TONE_LEN, SEED + 3) * tones.length))]
      const grain = 1 - GRAIN * HALF + rand(wx, wy, 100) * GRAIN
      put(layer, i, tone, side === SIDE.TOP && deep <= 1 ? grain * LIP_LIGHT : grain, CRUST_ALPHA[side])
    }
  }
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').putImageData(layer, 0, 0)
  ctx.drawImage(canvas, x0, y0)
  canvas.width = 0
}
function put(layer, i, rgb, light, alpha) {
  const at = i * RGBA
  layer.data[at] = rgb[0] * light
  layer.data[at + 1] = rgb[1] * light
  layer.data[at + 2] = rgb[2] * light
  layer.data[at + 3] = alpha * FAR
}
//
// What lies by the outline, one spot a cell of it at the most of each kind.
//
function paintLitter(ctx, map, isUnderLake) {
  const rect = { x1: map.x0, y1: map.y0, x2: map.x0 + map.w, y2: map.y0 + map.h }
  eachCell(rect, CELL, 0, (cx, cy) => {
    const at = edgeIn(map, cx, cy)
    if (!at || isUnderLake(at.x, at.y)) return
    rand(cx, cy, 111) < CRUMB_RATE && crumb(ctx, at, cx, cy)
    rand(cx, cy, 112) < PEBBLE_RATE[at.side] && pebble(ctx, at, cx, cy)
    at.side === SIDE.TOP && rand(cx, cy, 113) < MOSS_RATE && moss(ctx, at, cx, cy)
    rand(cx, cy, 114) < ROOT_RATE[at.side] && rootlet(ctx, at, cx, cy)
  })
}
//
// The first pixel of the outline in a cell (looked for from a column of its
// own), with the way into the soil from it.
//
function edgeIn(map, cx, cy) {
  const { w, h, dist, x0, y0 } = map
  const left = cx * CELL - x0
  const top = cy * CELL - y0
  const shift = Math.floor(rand(cx, cy, 110) * CELL)
  for (let n = 0; n < CELL; n++) {
    const x = left + (n + shift) % CELL
    if (x < NORMAL_REACH || x >= w - NORMAL_REACH) continue
    for (let y = Math.max(NORMAL_REACH, top); y < Math.min(h - NORMAL_REACH, top + CELL); y++) {
      const i = y * w + x
      if (!dist[i] || dist[i] > STEP_DIAG) continue
      const nx = dist[i + NORMAL_REACH] - dist[i - NORMAL_REACH]
      const ny = dist[i + NORMAL_REACH * w] - dist[i - NORMAL_REACH * w]
      const long = Math.hypot(nx, ny)
      if (!long) continue
      return { x: x0 + x, y: y0 + y, nx: nx / long, ny: ny / long, side: sideAt(map, x, y) }
    }
  }
  return null
}
function crumb(ctx, at, cx, cy) {
  const deep = between(CRUMB_DEPTH, rand(cx, cy, 120) ** 2)
  const slide = (rand(cx, cy, 121) - HALF) * CELL
  const size = 1 + Math.floor(rand(cx, cy, 122) * 2.4)
  ctx.fillStyle = C.tones[Math.floor(rand(cx, cy, 123) * C.tones.length)]
  ctx.globalAlpha = 1 - deep / CRUMB_DEPTH[1] * HALF
  ctx.fillRect(Math.round(at.x + at.nx * deep - at.ny * slide), Math.round(at.y + at.ny * deep + at.nx * slide), size, size)
  ctx.globalAlpha = 1
}
//
// A pebble half out of the soil, its underside shaded.
//
function pebble(ctx, at, cx, cy) {
  const w = between(PEBBLE_W, rand(cx, cy, 130))
  const h = w * between(STONE_FLAT, rand(cx, cy, 131))
  const x = at.x + at.nx
  const y = at.y + at.ny
  const seed = rand(cx, cy, 132)
  ctx.fillStyle = C.stoneShade
  stonePath(ctx, x, y + 1, w + 1, h + 1, seed)
  ctx.fill()
  ctx.fillStyle = C.stones[Math.floor(rand(cx, cy, 133) * C.stones.length)]
  stonePath(ctx, x, y, w, h, seed)
  ctx.fill()
}
//
// A tuft of old moss along a floor's edge, a px or two over it.
//
function moss(ctx, at, cx, cy) {
  const long = between(MOSS_LEN, rand(cx, cy, 140))
  for (let i = 0; i < long; i++) {
    const along = i - long * HALF
    const rise = Math.round(rand(cx, cy, 150 + i) * 3 * Math.sin((i + HALF) / long * Math.PI))
    ctx.fillStyle = C.moss[Math.floor(rand(cx, cy, 170 + i) * C.moss.length)]
    ctx.fillRect(Math.round(at.x - at.ny * along - at.nx * rise), Math.round(at.y + at.nx * along - at.ny * rise), 2, 2)
  }
}
//
// A thin crooked root: down into the soil from a floor or a wall, out of an
// underside into the air, hanging.
//
function rootlet(ctx, at, cx, cy) {
  const hangs = at.side === SIDE.UNDER
  let x = at.x
  let y = at.y
  let dx = hangs ? 0 : at.nx
  let dy = hangs ? 1 : at.ny
  const steps = Math.round(between(ROOT_LEN, rand(cx, cy, 190)) / ROOT_STEP)
  ctx.strokeStyle = C.rootlet
  ctx.lineWidth = 1
  ctx.globalAlpha = ROOT_ALPHA
  ctx.beginPath()
  ctx.moveTo(x, y)
  for (let i = 0; i < steps; i++) {
    const turn = (rand(cx, cy, 200 + i) - HALF) * ROOT_BEND
    const c = Math.cos(turn)
    const s = Math.sin(turn)
    x += (dx * c - dy * s) * ROOT_STEP
    y += (dx * s + dy * c) * ROOT_STEP
    ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.globalAlpha = 1
}
//
// The broken crust along the walls of what is dug into the soil.
//
function paintBurrowEdges(ctx, rect, isUnderLake) {
  Burrow.innerEdges().forEach(line => {
    for (let n = 1; n < line.length; n++) {
      const a = line[n - 1]
      const b = line[n]
      if (Math.max(a.x, b.x) < rect.x1 || Math.min(a.x, b.x) > rect.x2 || Math.max(a.y, b.y) < rect.y1 || Math.min(a.y, b.y) > rect.y2) continue
      const long = Math.hypot(b.x - a.x, b.y - a.y)
      for (let s = 0; s < long; s++) burrowSpot(ctx, a.x + (b.x - a.x) * s / long, a.y + (b.y - a.y) * s / long, isUnderLake)
    }
  })
}
function burrowSpot(ctx, x, y, isUnderLake) {
  const px = Math.round(x)
  const py = Math.round(y)
  if (noise2(px / GAP_LEN, py / GAP_LEN, SEED + 4) < GAP_UNDER || isUnderLake(px, py)) return
  const thick = Math.round(between(BURROW_T, noise2(px / THICK_LEN, py / THICK_LEN, SEED + 5) * (1 - THICK_FINE_SHARE) + noise2(px / THICK_FINE_LEN, py / THICK_FINE_LEN, SEED + 6) * THICK_FINE_SHARE))
  ctx.fillStyle = C.tones[Math.min(C.tones.length - 1, Math.floor(noise2(px / TONE_LEN, py / TONE_LEN, SEED + 7) * C.tones.length))]
  ctx.fillRect(px - Math.floor(thick * HALF), py - Math.floor(thick * HALF), thick, thick)
  if (rand(px, py, 210) > BURROW_CRUMB_RATE) return
  const off = (rand(px, py, 211) - HALF) * BURROW_CRUMB_OFF * 2
  ctx.fillRect(Math.round(px + off), Math.round(py + (rand(px, py, 212) - HALF) * BURROW_CRUMB_OFF * 2), 1 + Math.floor(rand(px, py, 213) * 2), 1)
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
