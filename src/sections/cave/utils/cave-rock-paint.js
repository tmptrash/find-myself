import { parseHex } from '../../../utils/helper.js'
import { fbm2, perlin2 } from '../../../utils/gradient-noise.js'
import * as Plan from './cave-rock-plan.js'
//
// How the rocks behind the cave look: a piece of a layer (cave-rock-plan.js)
// painted into pixels, worked out of the place alone — two pieces side by
// side meet without a seam.
//
// First the rock's shape: the plan's lines bent by noise laid over noise
// (WARP), its columns, ceiling and first hill flowing into one another
// (smoothMax over `merge` px), the outline worn (WEAR). With it how far the
// rock comes out toward the eye: a column is round, a shelf stands out of
// it, grooves run down its face (GROOVE) and lie across it aslant (FOLD).
// Then light from the upper left (LIGHT) on that relief — under a shelf it is
// dark of itself. Then the brush: the light is taken not at the pixel but at
// the heart of the dab it lies in — dabs long down the rock, two sizes of
// them one over another (DABS) —, so it lies in flat uneven strokes as paint
// does. At last the colour: the layer's own, towards `lit` or `deep` by the
// light, towards the mist by the layer's distance and at its feet, down to
// `deep` at the ceiling; a hill is lit by its crest only (HILL_LIT px down),
// and a nearer one is darker (HILL_NEARER). The rock is solid: a farther layer never shows
// through it, the mist is in its colour.
//
const WARP = { long: 300, amp: 46, fineLong: 74, fineAmp: 11 }
const WEAR = { broad: { long: 120, amp: 30 }, chip: { long: 44, amp: 13 }, fine: { long: 11, amp: 2.4 }, drip: { long: 58, tall: 260, amp: 46, patch: 240 } }
const GROOVE = { across: 0.34, down: 330, deep: 0.16 }
const FOLD = { long: 260, thin: 62, deep: 0.085 }
const STREAK = { long: 150, thin: 15, deep: 0.03 }
const FAR_ROCK = { dark: 0.8, share: 0.85 }
const LIT_MOST = 0.9
const LIGHT = { x: -0.46, y: -0.62, z: 0.63 }
const DABS = [{ w: 26, h: 62, share: 0.3, seed: 71 }, { w: 9, h: 27, share: 0.38, seed: 83 }]
const DAB_RAGGED = 5
const FOOT_RISE = 380
const FOOT_NEAR = 250
const FOOT_DEEP = 190
const WARP_EVERY = 6
const CLOUD_EVERY = 12
const MARGIN = 26
const DOME = 110
const HILL_DOME = 170
const CEILING_SLOPE = 0.9
const OWN_FOLDS = 0.6
const HILL_SLOPE = 0.35
const HILL_FOLDS = 0.7
const HILL_LIT = 210
const HILL_NEARER = 0.42
const WEAR_MOST = 40
const RGBA = 4
const HALF = 0.5
const OPAQUE = 255

/**
 * Paints a piece of a layer.
 * @param {Object} plan - Plan inst
 * @param {number} n - Layer
 * @param {Object} at - The piece: { x, y: its corner (design px), w, h: its size (painted px), texel: design px a painted px }
 * @param {Uint8ClampedArray} out - Its RGBA pixels, written (w × h)
 * @returns {{empty: boolean, full: boolean}} Whether nothing, or all of it, is rock
 */
export function paint(plan, n, at, out) {
  const w = at.w + MARGIN * 2
  const h = at.h + MARGIN * 2
  const piece = {
    plan, n, w, h, texel: at.texel,
    x: at.x - MARGIN * at.texel,
    y: at.y - MARGIN * at.texel,
    alpha: new Float32Array(w * h),
    high: new Float32Array(w * h),
    crest: new Float32Array(w * h).fill(1e6),
    plane: new Uint8Array(w * h)
  }
  layRock(piece)
  plan.cfg.layers[n].ridges.forEach((_, r) => r > 0 && layHill(piece, r))
  const light = softened(lightOf(piece), w, h)
  const dabbed = DABS.map(dab => dabs(piece, light, dab))
  return colour(piece, light, dabbed, at, out)
}
//
// The columns, the ceiling and the first hill as one rock.
//
function layRock(piece) {
  const { plan, n, w, h, texel, x: x0, y: y0, alpha, high, crest } = piece
  const cfg = plan.cfg
  const layer = cfg.layers[n]
  const scale = layer.merge / 260
  const bend = WARP.amp * 2
  const columns = Plan.columnsIn(plan, n, x0 - layer.merge - bend, x0 + w * texel + layer.merge + bend)
  const ceiling = lineOf(x => Plan.ceilingAt(plan, n, x), x0 - bend, w * texel + bend * 2, texel)
  const hill = lineOf(x => Plan.ridgeAt(plan, n, 0, x), x0 - bend, w * texel + bend * 2, texel)
  const seed = cfg.seed + n * 101
  const bentX = coarse(piece, WARP_EVERY, (x, y) => scale * (WARP.amp * perlin2(x / WARP.long / scale, y / WARP.long / scale, seed) + WARP.fineAmp * perlin2(x / WARP.fineLong / scale, y / WARP.fineLong / scale, seed + 1)))
  const bentY = coarse(piece, WARP_EVERY, (x, y) => scale * (WARP.amp * perlin2(x / WARP.long / scale, y / WARP.long / scale, seed + 2) + WARP.fineAmp * perlin2(x / WARP.fineLong / scale, y / WARP.fineLong / scale, seed + 3)))
  for (let j = 0; j < h; j++) {
    const y = y0 + j * texel
    for (let i = 0; i < w; i++) {
      const x = x0 + i * texel
      const q = j * w + i
      const wx = x + bentX[q]
      const wy = y + bentY[q]
      const u = (wx - x0 + bend) / texel
      const ceil = lineAt(ceiling, u) - wy
      const floor = wy - lineAt(hill, u)
      let rock = Math.max(ceil, floor)
      let round = 0
      let groove = 0
      let slope = 0
      let own = 0
      for (let c = 0; c < columns.length; c++) {
        const column = columns[c]
        if (wx < column.from - layer.merge || wx > column.to + layer.merge) continue
        const cy = wy + (wx - column.x) * column.tilt
        const left = Plan.sideAt(column.left, cy)
        const right = Plan.sideAt(column.right, cy)
        const half = (right - left) * HALF
        const off = wx - (left + right) * HALF
        const inside = half - Math.abs(off)
        rock = smoothMax(rock, inside, layer.merge)
        if (inside <= 0) continue
        const z = Math.sqrt(half * half - off * off)
        const over = z > round
        round = round > 0 ? smoothMax(round, z, 50 * scale) : z
        if (!over) continue
        groove = perlin2(off / half / GROOVE.across + cy / 400 + column.seed, cy / GROOVE.down / scale, column.seed) * half
        slope = column.slope
        own = smooth(z / half / OWN_FOLDS)
      }
      if (rock < -WEAR_MOST * scale) continue
      const drips = Math.max(0, Math.min(1, 1 + (ceil + 60 * scale) / (240 * scale)))
      rock += wearAt(x, y, scale, seed, drips) * cfg.roughness
      const a = Math.max(0, Math.min(1, rock / texel + HALF))
      if (a <= 0) continue
      alpha[q] = a
      crest[q] = floor
      const relief = smoothMax(round, dome(rock, DOME * scale) * 0.8, 40 * scale)
      const folds = (own < 1 ? foldsAt(wx, wy, CEILING_SLOPE, scale, seed) * (1 - own) : 0) + (own > 0 ? foldsAt(wx, wy, slope, scale, seed) * own : 0)
      high[q] = relief + (groove * own * GROOVE.deep + folds * DOME * scale) * cfg.erosion
    }
  }
}
//
// How far the outline is worn at a point: broad blocks and chips with
// notches between them (a noise folded at 0), a fine crumble; by the ceiling
// (`drips`) points hanging down.
//
function wearAt(x, y, scale, seed, drips) {
  const { broad, chip, fine, drip } = WEAR
  const bulge = (Math.abs(perlin2(x / broad.long / scale, y / broad.long / scale, seed + 5)) - 0.25) * broad.amp
  const chips = (Math.abs(perlin2(x / chip.long / scale, y / chip.long / scale, seed + 6)) - 0.25) * chip.amp
  const crumble = perlin2(x / fine.long, y / fine.long, seed + 7) * fine.amp
  const hung = drips > 0 ? (0.26 - Math.abs(perlin2(x / drip.long / scale, y / drip.tall / scale, seed + 12))) * drip.amp * drips * smooth(HALF + perlin2(x / drip.patch / scale, 0, seed + 13) * 2) : 0
  return (bulge + chips + hung) * scale + crumble
}
//
// The folds over a rock's face and the fine streaks along them, running down
// at `slope` (their rise over their way across): ridges with soft troughs.
//
function foldsAt(x, y, slope, scale, seed) {
  const long = Math.sqrt(1 + slope * slope) * scale
  const along = (x + y * slope) / long
  const across = (y - x * slope) / long
  const bend = perlin2(along / 180, across / 120, seed + 9) * 26
  const ridge = 1 - 2 * Math.abs(perlin2(along / FOLD.long, (across + bend) / FOLD.thin, seed + 8))
  return ridge * FOLD.deep + perlin2(along / STREAK.long, (across + bend) / STREAK.thin, seed + 10) * STREAK.deep
}
//
// A nearer hill of the layer, laid over what stands behind it.
//
function layHill(piece, r) {
  const { plan, n, w, h, texel, x: x0, y: y0, alpha, high, crest, plane } = piece
  const cfg = plan.cfg
  const scale = cfg.layers[n].merge / 260
  const seed = cfg.seed + n * 101 + r * 29
  for (let i = 0; i < w; i++) {
    const x = x0 + i * texel
    const top = Plan.ridgeAt(plan, n, r, x)
    for (let j = Math.max(0, Math.floor((top - WEAR_MOST * scale - y0) / texel)); j < h; j++) {
      const y = y0 + j * texel
      const wear = wearAt(x, y, scale, seed, 0) * cfg.roughness
      const rock = y - top + wear * HALF
      if (rock < -texel) continue
      const a = Math.max(0, Math.min(1, rock / texel + HALF))
      if (a <= 0) continue
      const q = j * w + i
      alpha[q] = Math.max(alpha[q], a)
      if (a < HALF) continue
      plane[q] = r
      crest[q] = rock
      high[q] = dome(rock, HILL_DOME * scale) + foldsAt(x, y, HILL_SLOPE, scale, seed) * HILL_FOLDS * DOME * scale * cfg.erosion
    }
  }
}
//
// The light on the relief: -1 … 1, 0 where the rock faces the eye.
//
function lightOf({ w, h, texel, high, plane }) {
  const out = new Float32Array(w * h)
  const flat = LIGHT.z
  for (let j = 1; j < h - 1; j++) {
    for (let i = 1; i < w - 1; i++) {
      const q = j * w + i
      const p = plane[q]
      const l = plane[q - 1] === p ? high[q - 1] : high[q]
      const r = plane[q + 1] === p ? high[q + 1] : high[q]
      const t = plane[q - w] === p ? high[q - w] : high[q]
      const b = plane[q + w] === p ? high[q + w] : high[q]
      const dx = (l - r) / texel * HALF
      const dy = (t - b) / texel * HALF
      const long = Math.sqrt(dx * dx + dy * dy + 1)
      out[q] = (dx * LIGHT.x + dy * LIGHT.y + LIGHT.z) / long - flat
    }
  }
  return out
}
//
// The light a little blurred (each pixel with its eight neighbours).
//
function softened(light, w, h) {
  const out = new Float32Array(w * h)
  for (let j = 1; j < h - 1; j++) {
    for (let i = 1; i < w - 1; i++) {
      const q = j * w + i
      out[q] = (light[q] * 4 + (light[q - 1] + light[q + 1] + light[q - w] + light[q + w]) * 2 + light[q - w - 1] + light[q - w + 1] + light[q + w - 1] + light[q + w + 1]) / 16
    }
  }
  return out
}
//
// The light in dabs: at each pixel that of the heart of the dab it lies in.
//
function dabs({ plan, n, w, h, texel, x: x0, y: y0, plane, alpha }, light, dab) {
  const out = new Float32Array(w * h)
  const scale = plan.cfg.layers[n].merge / 260
  const dw = dab.w * scale
  const dh = dab.h * scale
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const q = j * w + i
      if (alpha[q] <= 0) continue
      const x = x0 + i * texel
      const y = y0 + j * texel
      const ragged = perlin2(x / 13, y / 13, dab.seed) * DAB_RAGGED * scale
      const sx = (x + y * 0.22 + ragged) / dw
      const sy = (y + ragged) / dh
      const cx = Math.floor(sx)
      const cy = Math.floor(sy)
      let best = 9
      let bx = 0
      let by = 0
      for (let v = cy - 1; v <= cy + 1; v++) {
        for (let u = cx - 1; u <= cx + 1; u++) {
          const hash = hashOf(u, v, dab.seed)
          const hx = u + (hash & 255) / 255
          const hy = v + (hash >>> 8 & 255) / 255
          const d = (hx - sx) * (hx - sx) + (hy - sy) * (hy - sy)
          if (d >= best) continue
          best = d
          bx = hx
          by = hy
        }
      }
      const py = by * dh
      const pi = Math.max(1, Math.min(w - 2, Math.round((bx * dw - py * 0.22 - x0) / texel)))
      const pj = Math.max(1, Math.min(h - 2, Math.round((py - y0) / texel)))
      const p = pj * w + pi
      out[q] = plane[p] === plane[q] ? light[p] : light[q]
    }
  }
  return out
}
//
// The piece's colours (see the header).
//
function colour(piece, light, dabbed, at, out) {
  const { plan, n, w, texel, y: y0, alpha, crest, plane } = piece
  const cfg = plan.cfg
  const layer = cfg.layers[n]
  const base = parseHex(layer.color)
  const lit = parseHex(cfg.colors.lit)
  const deep = parseHex(cfg.colors.deep)
  const mist = parseHex(cfg.colors.mist)
  const behind = n > 0 ? parseHex(cfg.layers[n - 1].color) : mist
  const next = parseHex(cfg.layers[Math.min(n + 1, cfg.layers.length - 1)].color)
  const cloudy = base.map((v, c) => (v + next[c]) * HALF)
  const seed = cfg.seed + n * 53
  const rise = FOOT_RISE - n / Math.max(1, cfg.layers.length - 1) * FOOT_NEAR
  const pivot = parseHex(cfg.layers[Math.floor(cfg.layers.length / 2)].color)
  const plain = 1 - dabbed.reduce((sum, _, i) => sum + DABS[i].share, 0)
  const clouds = coarse(piece, CLOUD_EVERY, (x, y) => fbm2(x / 520, y / 340, seed, 3))
  const patches = coarse(piece, CLOUD_EVERY, (x, y) => fbm2(x / 380, y / 260, seed + 3, 3))
  let empty = true
  let full = true
  for (let j = 0; j < at.h; j++) {
    for (let i = 0; i < at.w; i++) {
      const q = (j + MARGIN) * w + i + MARGIN
      const o = (j * at.w + i) * RGBA
      const y = y0 + (j + MARGIN) * texel
      const cloud = clouds[q]
      const a = n === 0 ? 1 : alpha[q]
      if (a < 1) full = false
      if (a <= 0) continue
      empty = false
      let shine = light[q] * plain
      for (let d = 0; d < DABS.length; d++) shine += dabbed[d][q] * DABS[d].share
      const patch = patches[q]
      const down = crest[q] > 0 ? 1 - 0.8 * smooth(crest[q] / HILL_LIT) : 1
      const tone = alpha[q] > 0 ? (shine > 0 ? LIT_MOST * down * Math.tanh(shine * Math.max(0.35, 1 + patch * 2.4) * 1.9) : shine * 0.62) * layer.relief * cfg.shading + patch * 0.12 : 0
      const fogged = Math.max(0, Math.min(1, (layer.haze * cfg.perspective + layer.foot * smooth((crest[q] + rise) / (rise + FOOT_DEEP)) * (0.8 + cloud * 0.9)) * cfg.fog)) * alpha[q]
      const dark = Math.max(0, Math.min(1, (-y - 60 + cloud * 240) / 430)) * 0.72
      for (let c = 0; c < 3; c++) {
        const open = mist[c] + (cloudy[c] - mist[c]) * Math.max(0, Math.min(1, 0.45 + cloud * 1.7 * (1 - smooth((y + 60) / 240)) + Math.max(-y - 40, 0) / 620))
        let v = n === 0 ? open + (base[c] * FAR_ROCK.dark - open) * alpha[q] * FAR_ROCK.share : base[c]
        v += tone > 0 ? (lit[c] - v) * Math.min(1, tone) : (v - deep[c]) * Math.max(-1, tone)
        v += (deep[c] - v) * plane[q] * HILL_NEARER
        v += (behind[c] - v) * fogged
        v += (deep[c] - v) * dark
        out[o + c] = (pivot[c] + (v - pivot[c]) * cfg.contrast) * cfg.brightness
      }
      out[o + 3] = a * OPAQUE
    }
  }
  return { empty, full }
}
//
// A slow noise over the piece, worked out at every `every`th painted px of
// the layer (counted from its own 0: the same points for every piece) and
// evened out between them.
//
function coarse({ x: x0, y: y0, w, h, texel }, every, at) {
  const px = Math.round(x0 / texel)
  const py = Math.round(y0 / texel)
  const cx = Math.floor(px / every)
  const cy = Math.floor(py / every)
  const cols = Math.floor((px + w - 1) / every) - cx + 2
  const rows = Math.floor((py + h - 1) / every) - cy + 2
  const points = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) points[j * cols + i] = at((cx + i) * every * texel, (cy + j) * every * texel)
  }
  const out = new Float32Array(w * h)
  for (let j = 0; j < h; j++) {
    const v = (py + j) / every - cy
    const row = Math.floor(v)
    const b = v - row
    for (let i = 0; i < w; i++) {
      const u = (px + i) / every - cx
      const col = Math.floor(u)
      const a = u - col
      const p = row * cols + col
      const upper = points[p] + (points[p + 1] - points[p]) * a
      out[j * w + i] = upper + (points[p + cols] + (points[p + cols + 1] - points[p + cols]) * a - upper) * b
    }
  }
  return out
}
function lineOf(at, from, long, texel) {
  return Float32Array.from({ length: Math.ceil(long / texel) + 2 }, (_, i) => at(from + i * texel))
}
function lineAt(line, u) {
  const v = Math.max(0, Math.min(line.length - 2, u))
  const i = Math.floor(v)
  return line[i] + (line[i + 1] - line[i]) * (v - i)
}
//
// How far a flat rock stands out, `d` px inside its edge: rounded over `r`.
//
function dome(d, r) {
  if (d <= 0) return 0
  return d >= r ? r : Math.sqrt(d * (2 * r - d))
}
//
// The greater of two, the change from one to the other rounded over k px.
//
function smoothMax(a, b, k) {
  const h = Math.max(0, k - Math.abs(a - b)) / k
  return Math.max(a, b) + h * h * k / 4
}
function smooth(v) {
  const t = Math.max(0, Math.min(1, v))
  return t * t * (3 - 2 * t)
}
function hashOf(x, y, seed) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 144665)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}
