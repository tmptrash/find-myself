import { fbm2, perlin2 } from '../../../utils/gradient-noise.js'
import * as Plan from './cave-rock-plan.js'
//
// How the rocks behind the cave look: a piece of a layer (cave-rock-plan.js)
// painted into pixels, worked out of the place alone.
//
// First the rock's shape: the plan's lines bent by a slow noise (WARP), its
// columns, ceiling and first hill flowing into one another (smoothMax over
// `merge` px). Then its face (faceAt), one and the same for all of a layer's
// rock, so it runs on from a column into the ceiling and the hill: LEDGES
// aslant across it — the rock swells out slowly on the way down and turns
// in under a blunt nose —, scars where pieces broke off (SCAR, CHIP: hollows
// with sharp ridges between), furrows the water ran down (FURROWS). The face
// both moves the outline and stands out toward the eye: a ledge is seen at the
// column's side and across it. What the outline's wear cut off from the rest is
// dropped (dropLoose): no rock hangs in the air. Then light from the upper
// left (LIGHT) on the relief: a ledge's back is lit, the face under it lies
// in its shade. Then the brush: the light is taken not at the pixel but at
// the heart of the dab it lies in — dabs long down the rock, two sizes of
// them one over another (DABS) —, so it lies in flat uneven strokes as paint
// does. At last the colour: the layer's own, towards `lit` or `deep` by the
// light, towards the mist by the layer's distance and at its feet, down to
// `deep` at the ceiling; a hill is lit by its crest only (HILL_LIT px down),
// and a nearer one is darker (HILL_NEARER). The rock is solid: a farther layer never shows
// through it, the mist is in its colour. Last, the whole picture is made softer
// by the layer's `blur`, its outline with it.
//
// A piece is painted in passes over all of it, each ROWS rows at a time
// (steps): who runs them may pause between two (the page), or run them
// through (a worker: cave-rock-worker.js — nothing here or in what it imports
// touches the page, and the colours come parsed with the plan: plan.inks).
// What the passes hand on to each other lies in typed arrays as large as the
// piece (MARGIN px more a side: the light looks at a pixel's neighbours),
// kept in the caller's `scratch` from one piece to the next. The slow noises
// (the bends, the mist's clouds) are worked out at every WARP_EVERY-th or
// CLOUD_EVERY-th px and evened out between (coarse, fieldAt).
//
// The face's numbers, in design px of the nearest layer (a farther one's are
// smaller by its scale). LEDGE: `every` how far apart, `tilt`, `wave`, `chip`
// the noises its edge runs by (how far each moves it: `amp`), `up` how far above
// the edge it begins to swell, `nose` its rounded end, `out` how far it moves the
// outline, `high` how far it stands out, `shade` how far down its shadow
// reaches, `dark` and `lit` how strong the shadow and the light on its back
// are, `patch` how long a stretch of it is before it fades. NECK: rock
// thinner than twice this holds nothing.
//
const WARP = { long: 340, amp: 34, fineLong: 90, fineAmp: 7 }
const LEDGE = { every: 270, up: 190, nose: 24, out: 27, high: 150, shade: 130, dark: 0.75, lit: 0.44, patch: 250 }
const LEDGE_RUN = { tilt: { long: 700, tall: 1000, amp: 340 }, wave: { long: 170, tall: 170, amp: 40 }, chip: { long: 46, tall: 90, amp: 20 } }
const LEDGE_SEED = { tilt: 21, wave: 22, chip: 23, patch: 24, place: 5 }
const LEDGE_PLACE = [0.1, 0.8]
const LEDGE_EASE = 60
const LEDGE_SHARE = { usual: 0.65, vary: 1.5, apart: 7.31 }
const SCAR = { wide: 84, tall: 120, out: 18, high: 30, seed: 41, middle: 0.3 }
const CHIP = { long: 46, tall: 62, out: 15, high: 13, seed: 6, middle: 0.25 }
const CRUMBLE = { long: 15, amp: 3, seed: 7 }
const FURROWS = [{ long: 120, tall: 420, deep: 34, seed: 8 }, { long: 34, tall: 240, deep: 5, seed: 10 }]
const FURROW_LEAN = 0.3
const NECK = 7
const LOOSE_EVERY = 60000
const SIDES = 4
const FAR_ROCK = { dark: 0.9, share: 0.85 }
const LIT_MOST = 0.9
const LIGHT = { x: -0.46, y: -0.62, z: 0.63 }
const DABS = [{ w: 21, h: 36, share: 0.32, seed: 71 }, { w: 9, h: 16, share: 0.36, seed: 83 }]
const DAB_SLANT = 0.32
const DAB_RAGGED = 4
const FOOT_RISE = 380
const FOOT_NEAR = 250
const FOOT_DEEP = 190
const WARP_EVERY = 6
const CLOUD_EVERY = 12
const MARGIN = 3
const ROWS = 24
const MERGE_UNIT = 260
const KERNEL_REACH = 2.5
const KERNEL_LEAST = 0.2
const FAR = 1e6
const DOME = 110
const ROUND_MOST = 120
const HILL_DOME = 170
const HILL_LIT = 210
const HILL_NEARER = 0.42
const WEAR_MOST = 60
const RGBA = 4
const HALF = 0.5
const OPAQUE = 255
const RGB = 3

/**
 * Paints a piece of a layer, a few rows of a pass at a time.
 * @param {Object} plan - Plan inst (its `inks`: the colours parsed)
 * @param {number} n - Layer
 * @param {Object} at - The piece: { x, y: its corner (design px), w, h: its size (painted px), texel: design px a painted px }
 * @param {Uint8ClampedArray} out - Its RGBA pixels, written (w × h)
 * @param {Object} [scratch] - The passes' arrays, kept by the caller for its next piece
 * @yields {undefined} After each step: a moment to pause at
 */
export function* steps(plan, n, at, out, scratch = {}) {
  const piece = pieceOf(plan, n, at, scratch)
  yield* inBands(piece, layRock)
  yield* dropLoose(piece)
  for (let r = 1; r < plan.cfg.layers[n].ridges.length; r++) yield* inBands(piece, layHill, hillOf(piece, r))
  yield* inBands(piece, lightUp)
  piece.soft.fill(0, 0, piece.w * piece.h)
  yield* inBands(piece, soften)
  yield* inBands(piece, colour, at, out)
  const kernel = kernelOf(plan.cfg.layers[n].blur * plan.cfg.blur / at.texel)
  if (kernel.length < 2) return
  for (let i = 0; i < at.h; i += ROWS) {
    blurLines(out, kernel, { from: i, to: Math.min(at.h, i + ROWS), step: at.w, long: at.w, next: 1 })
    yield
  }
  for (let i = 0; i < at.w; i += ROWS) {
    blurLines(out, kernel, { from: i, to: Math.min(at.w, i + ROWS), step: 1, long: at.h, next: at.w })
    yield
  }
}
//
// One pass over the piece, ROWS rows a step.
//
function* inBands(piece, pass, ...rest) {
  for (let j = 0; j < piece.h; j += ROWS) {
    pass(piece, j, Math.min(piece.h, j + ROWS), ...rest)
    yield
  }
}
//
// The piece with its margin, and all the passes share: the arrays (alpha:
// how much of a pixel is rock, high: how far it stands out, shade: how much
// darker its face is (faceAt), way: the pixels dropLoose goes by, crest: how far
// under its hill's top it lies, plane: which hill it is of, light; `soft`,
// the light evened out, takes high's room once the light is worked out),
// the layer's columns and lines there, the slow noises.
//
function pieceOf(plan, n, at, scratch) {
  const { cfg } = plan
  const layer = cfg.layers[n]
  const w = at.w + MARGIN * 2
  const h = at.h + MARGIN * 2
  const { texel } = at
  const x = at.x - MARGIN * texel
  const y = at.y - MARGIN * texel
  const scale = layer.merge / MERGE_UNIT
  const bend = WARP.amp * 2
  const seed = cfg.seed + n * 101
  const tint = cfg.seed + n * 53
  const place = { x, y, w, h, texel }
  const high = roomIn(scratch, 'high', Float32Array, w * h, 0)
  return {
    plan, n, w, h, x, y, texel, scale, bend, seed,
    alpha: roomIn(scratch, 'alpha', Float32Array, w * h, 0),
    high,
    soft: high,
    crest: roomIn(scratch, 'crest', Float32Array, w * h, FAR),
    shade: roomIn(scratch, 'shade', Float32Array, w * h, 0),
    way: roomIn(scratch, 'way', Int32Array, w * h, 0),
    light: roomIn(scratch, 'light', Float32Array, w * h, 0),
    plane: roomIn(scratch, 'plane', Uint8Array, w * h, 0),
    columns: Plan.columnsIn(plan, n, x - layer.merge - bend, x + w * texel + layer.merge + bend),
    ceiling: lineOf(lx => Plan.ceilingAt(plan, n, lx), x - bend, w * texel + bend * 2, texel),
    hill: lineOf(lx => Plan.ridgeAt(plan, n, 0, lx), x - bend, w * texel + bend * 2, texel),
    bentX: coarse(place, WARP_EVERY, (px, py) => scale * (WARP.amp * perlin2(px / WARP.long / scale, py / WARP.long / scale, seed) + WARP.fineAmp * perlin2(px / WARP.fineLong / scale, py / WARP.fineLong / scale, seed + 1))),
    bentY: coarse(place, WARP_EVERY, (px, py) => scale * (WARP.amp * perlin2(px / WARP.long / scale, py / WARP.long / scale, seed + 2) + WARP.fineAmp * perlin2(px / WARP.fineLong / scale, py / WARP.fineLong / scale, seed + 3))),
    clouds: coarse(place, CLOUD_EVERY, (px, py) => fbm2(px / 520, py / 340, tint, 3)),
    patches: coarse(place, CLOUD_EVERY, (px, py) => fbm2(px / 380, py / 260, tint + 3, 3))
  }
}
//
// An array of the scratch, at least `count` long (made, or made longer, when
// it is not), its first `count` set to `value`.
//
function roomIn(scratch, key, Type, count, value) {
  scratch[key]?.length >= count || (scratch[key] = new Type(count))
  return scratch[key].fill(value, 0, count)
}
//
// The columns, the ceiling and the first hill as one rock (rows j0 … j1).
//
function layRock(piece, j0, j1) {
  const { plan, n, w, texel, x: x0, y: y0, scale, bend, seed, alpha, high, shade, light, crest, columns, ceiling, hill, bentX, bentY } = piece
  const cfg = plan.cfg
  const layer = cfg.layers[n]
  const face = { out: 0, ledge: 0, high: 0, shade: 0 }
  for (let j = j0; j < j1; j++) {
    const y = y0 + j * texel
    for (let i = 0; i < w; i++) {
      const x = x0 + i * texel
      const q = j * w + i
      const wx = x + fieldAt(bentX, i, j)
      const wy = y + fieldAt(bentY, i, j)
      const u = (wx - x0 + bend) / texel
      const ceil = lineAt(ceiling, u) - wy
      const floor = wy - lineAt(hill, u)
      let rock = Math.max(ceil, floor)
      let round = 0
      for (let c = 0; c < columns.length; c++) {
        const column = columns[c]
        if (wx < column.from - layer.merge || wx > column.to + layer.merge) continue
        const left = Plan.sideAt(column.left, wy)
        const right = Plan.sideAt(column.right, wy)
        const half = (right - left) * HALF
        const off = wx - (left + right) * HALF
        const inside = half - Math.abs(off)
        rock = smoothMax(rock, inside, layer.merge)
        if (inside > 0) round = smoothMax(round, Math.min(ROUND_MOST * scale, Math.sqrt(half * half - off * off)), 50 * scale)
      }
      if (rock < -WEAR_MOST * scale) continue
      faceAt(face, x, y, scale, seed)
      rock += (face.out + face.ledge * smooth((rock - floor) / LEDGE_EASE / scale)) * cfg.roughness
      const a = Math.max(0, Math.min(1, rock / texel + HALF))
      if (a <= 0) continue
      alpha[q] = a
      crest[q] = floor
      shade[q] = face.shade
      light[q] = rock
      high[q] = smoothMax(round, dome(rock, DOME * scale) * 0.8, 40 * scale) + face.high * cfg.erosion
    }
  }
}
//
// Rock that hangs in the air dropped: only what holds on to the piece's
// edge (the ceiling, the ground, a column going on past it) by rock at least
// NECK deep is kept, with the thin rock along its outline. `light` holds how
// deep in the rock a pixel lies here, `plane` marks what is kept: both are
// cleared after.
//
function* dropLoose({ w, h, texel, scale, alpha, high, shade, crest, light, plane, way }) {
  const neck = NECK * scale
  let end = seedEdge({ w, h, light, plane, way }, neck)
  let at = 0
  for (; at < end; at++) {
    at % LOOSE_EVERY || (yield)
    end = spread({ w, h, alpha, light, plane, way }, way[at], end, neck, Infinity)
  }
  //
  // The outline's thin rock, a pixel farther each time; what is deeper past
  // a thin neck was not held: it goes
  //
  at = 0
  for (let step = Math.ceil(neck / texel) + 2; step > 0; step--) {
    for (const stop = end; at < stop; at++) end = spread({ w, h, alpha, light, plane, way }, way[at], end, -Infinity, neck)
    yield
  }
  for (let q = 0; q < w * h; q++) {
    if (plane[q]) continue
    alpha[q] = 0
    high[q] = 0
    shade[q] = 0
    crest[q] = FAR
  }
  plane.fill(0, 0, w * h)
  light.fill(0, 0, w * h)
}
//
// The rock at the piece's edge kept: where the rest is held from. Returns how
// many pixels are on the way.
//
function seedEdge({ w, h, light, plane, way }, neck) {
  let end = 0
  for (let j = 0; j < h; j++) {
    const step = j === 0 || j === h - 1 ? 1 : w - 1
    for (let i = 0; i < w; i += step) {
      const q = j * w + i
      if (light[q] < neck) continue
      plane[q] = 1
      way[end++] = q
    }
  }
  return end
}
//
// A kept pixel's four neighbours kept, those with rock in them from `least` to
// `most` deep. Returns the way's new end.
//
function spread({ w, h, alpha, light, plane, way }, q, end, least, most) {
  const i = q % w
  for (let side = 0; side < SIDES; side++) {
    if (side === 0 && i === 0 || side === 1 && i === w - 1) continue
    const p = q + (side === 0 ? -1 : side === 1 ? 1 : side === 2 ? -w : w)
    if (p < 0 || p >= w * h || plane[p] || alpha[p] <= 0 || light[p] < least || light[p] >= most) continue
    plane[p] = 1
    way[end++] = p
  }
  return end
}
//
// The rock's face at a point, written into `face`: `out` how far its scars
// move the outline, `ledge` how far its ledges do (sideways only: a hill's top
// has none, LEDGE_EASE), `high` how far it stands out toward the eye, `shade` how much
// darker it is for the ledge above it (less than 0: lit, a ledge's back).
// `down` is the height with the ledges' run laid flat: each edge is a line
// of it.
//
function faceAt(face, x, y, scale, seed) {
  const sx = x / scale
  const sy = y / scale
  const down = sy + runAt(LEDGE_RUN.tilt, LEDGE_SEED.tilt, sx, sy, seed) + runAt(LEDGE_RUN.wave, LEDGE_SEED.wave, sx, sy, seed) + Math.abs(runAt(LEDGE_RUN.chip, LEDGE_SEED.chip, sx, sy, seed))
  let i = Math.floor(down / LEDGE.every)
  down < edgeOf(i, seed) && i--
  const under = down - edgeOf(i, seed)
  const above = edgeOf(i + 1, seed) - down
  const ledge = swellAt(above) * shareOf(sx, i + 1, seed)
  const scar = scarAt(sx, sy, seed + SCAR.seed)
  const chip = CHIP.middle - Math.abs(perlin2(sx / CHIP.long, sy / CHIP.tall, seed + CHIP.seed))
  let furrow = 0
  for (let f = 0; f < FURROWS.length; f++) furrow += Math.abs(perlin2((sx + down * FURROW_LEAN) / FURROWS[f].long, sy / FURROWS[f].tall, seed + FURROWS[f].seed)) * FURROWS[f].deep
  face.ledge = ledge * LEDGE.out * scale
  face.out = (scar * SCAR.out + chip * CHIP.out) * scale + perlin2(x / CRUMBLE.long, y / CRUMBLE.long, seed + CRUMBLE.seed) * CRUMBLE.amp
  face.high = (ledge * LEDGE.high + scar * SCAR.high + chip * CHIP.high - furrow) * scale
  face.shade = shareOf(sx, i, seed) * Math.exp(-under / LEDGE.shade) * LEDGE.dark * (1 - ledge) - ledge * smooth(above / LEDGE.nose) * LEDGE.lit
}
function runAt({ long, tall, amp }, own, x, y, seed) {
  return perlin2(x / long, y / tall, seed + own) * amp
}
//
// Where a ledge's edge lies (`down` of faceAt): one in each `every` px, not in
// its middle.
//
function edgeOf(i, seed) {
  return (i + LEDGE_PLACE[0] + (hashOf(i, LEDGE_SEED.place, seed) & 255) / 255 * LEDGE_PLACE[1]) * LEDGE.every
}
//
// How much of a ledge there is at an X (0 … 1): it fades and comes again.
//
function shareOf(x, i, seed) {
  return smooth(LEDGE_SHARE.usual + perlin2(x / LEDGE.patch, i * LEDGE_SHARE.apart, seed + LEDGE_SEED.patch) * LEDGE_SHARE.vary)
}
//
// How far a ledge has swelled out (0 … 1), `above` px over its edge.
//
function swellAt(above) {
  if (above >= LEDGE.up) return 0
  if (above < LEDGE.nose) return Math.sqrt(1 - (1 - above / LEDGE.nose) ** 2)
  return 1 - smooth((above - LEDGE.nose) / (LEDGE.up - LEDGE.nose))
}
//
// The scars of broken-off rock: a hollow round each of the points strewn over
// the face, a sharp ridge where two meet (the way to the nearest, squared).
//
function scarAt(x, y, seed) {
  const sx = x / SCAR.wide
  const sy = y / SCAR.tall
  const cx = Math.floor(sx)
  const cy = Math.floor(sy)
  let best = Infinity
  for (let v = cy - 1; v <= cy + 1; v++) {
    for (let u = cx - 1; u <= cx + 1; u++) {
      const hash = hashOf(u, v, seed)
      const dx = sx - u - (hash & 255) / 255
      const dy = sy - v - (hash >>> 8 & 255) / 255
      best = Math.min(best, dx * dx + dy * dy)
    }
  }
  return best - SCAR.middle
}
//
// A nearer hill of the layer (`r`: which): its top over each column of the
// piece, the first row it may reach there.
//
function hillOf(piece, r) {
  const { plan, n, w, texel, x: x0, y: y0, scale } = piece
  const tops = Float32Array.from({ length: w }, (_, i) => Plan.ridgeAt(plan, n, r, x0 + i * texel))
  return { r, seed: piece.seed + r * 29, tops, from: Int32Array.from(tops, top => Math.floor((top - WEAR_MOST * scale - y0) / texel)) }
}
//
// That hill laid over what stands behind it (rows j0 … j1).
//
function layHill(piece, j0, j1, { r, seed, tops, from }) {
  const { plan, w, texel, x: x0, y: y0, scale, alpha, high, shade, crest, plane } = piece
  const cfg = plan.cfg
  const face = { out: 0, ledge: 0, high: 0, shade: 0 }
  for (let j = j0; j < j1; j++) {
    const y = y0 + j * texel
    for (let i = 0; i < w; i++) {
      if (j < from[i]) continue
      const x = x0 + i * texel
      faceAt(face, x, y, scale, seed)
      const rock = y - tops[i] + face.out * cfg.roughness * HALF
      if (rock < -texel) continue
      const a = Math.max(0, Math.min(1, rock / texel + HALF))
      if (a <= 0) continue
      const q = j * w + i
      alpha[q] = Math.max(alpha[q], a)
      if (a < HALF) continue
      plane[q] = r
      crest[q] = rock
shade[q] = face.shade
      high[q] = dome(rock, HILL_DOME * scale) + face.high * cfg.erosion
    }
  }
}
//
// The light on the relief: -1 … 1, 0 where the rock faces the eye (rows
// j0 … j1, none of the piece's outermost).
//
function lightUp({ w, h, texel, high, shade, plane, light }, j0, j1) {
  const flat = LIGHT.z
  for (let j = Math.max(1, j0); j < Math.min(h - 1, j1); j++) {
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
      light[q] = (dx * LIGHT.x + dy * LIGHT.y + LIGHT.z) / long - flat - shade[q]
    }
  }
}
//
// The light a little blurred (each pixel with its eight neighbours).
//
function soften({ w, h, light, soft }, j0, j1) {
  for (let j = Math.max(1, j0); j < Math.min(h - 1, j1); j++) {
    for (let i = 1; i < w - 1; i++) {
      const q = j * w + i
      soft[q] = (light[q] * 4 + (light[q - 1] + light[q + 1] + light[q - w] + light[q + w]) * 2 + light[q - w - 1] + light[q - w + 1] + light[q + w - 1] + light[q + w + 1]) / 16
    }
  }
}
//
// The light of the dab a pixel lies in: that at the dab's heart (a dab of
// another hill's rock is not this pixel's).
//
function dabLight({ w, h, texel, x: x0, y: y0, scale, soft, plane }, dab, q, x, y) {
  const dw = dab.w * scale
  const dh = dab.h * scale
  const ragged = perlin2(x / 13, y / 13, dab.seed) * DAB_RAGGED * scale
  const sx = (x + y * DAB_SLANT + ragged) / dw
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
  const pi = Math.max(1, Math.min(w - 2, Math.round((bx * dw - py * DAB_SLANT - x0) / texel)))
  const pj = Math.max(1, Math.min(h - 2, Math.round((py - y0) / texel)))
  const p = pj * w + pi
  return plane[p] === plane[q] ? soft[p] : soft[q]
}
//
// The piece's colours (see the header), rows j0 … j1 of it with its margin.
//
function colour(piece, j0, j1, at, out) {
  const { plan, n, w, h, texel, x: x0, y: y0, alpha, crest, plane, soft, clouds, patches } = piece
  const cfg = plan.cfg
  const layer = cfg.layers[n]
  const inks = plan.inks
  const base = inks.layers[n]
  const { lit, deep, mist } = inks
  const behind = n > 0 ? inks.layers[n - 1] : mist
  const next = inks.layers[Math.min(n + 1, cfg.layers.length - 1)]
  const cloudy = base.map((v, c) => (v + next[c]) * HALF)
  const rise = FOOT_RISE - n / Math.max(1, cfg.layers.length - 1) * FOOT_NEAR
  const pivot = inks.layers[Math.floor(cfg.layers.length / 2)]
  const plain = 1 - DABS.reduce((sum, dab) => sum + dab.share, 0)
  for (let j = Math.max(MARGIN, j0); j < Math.min(h - MARGIN, j1); j++) {
    const y = y0 + j * texel
    const clear = 1 - smooth((y + 60) / 240)
    const upper = Math.max(-y - 40, 0) / 620
    for (let i = MARGIN; i < w - MARGIN; i++) {
      const q = j * w + i
      const a = n === 0 ? 1 : alpha[q]
      if (a <= 0) continue
      const o = ((j - MARGIN) * at.w + i - MARGIN) * RGBA
      const cloud = fieldAt(clouds, i, j)
      const patch = fieldAt(patches, i, j)
      const rocky = alpha[q] > 0
      let shine = rocky ? soft[q] * plain : 0
      for (let d = 0; rocky && d < DABS.length; d++) shine += dabLight(piece, DABS[d], q, x0 + i * texel, y) * DABS[d].share
      const down = crest[q] > 0 ? 1 - 0.8 * smooth(crest[q] / HILL_LIT) : 1
      const tone = rocky ? (shine > 0 ? LIT_MOST * down * Math.tanh(shine * Math.max(0.35, 1 + patch * 2.4) * 1.9) : shine * 0.62) * layer.relief * cfg.shading + patch * 0.12 : 0
      const fogged = Math.max(0, Math.min(1, (layer.haze * cfg.perspective + layer.foot * smooth((crest[q] + rise) / (rise + FOOT_DEEP)) * (0.8 + cloud * 0.9)) * cfg.fog)) * alpha[q]
      const dark = Math.max(0, Math.min(1, (-y - 60 + cloud * 240) / 430)) * 0.72
      const air = n === 0 ? Math.max(0, Math.min(1, 0.45 + cloud * 1.7 * clear + upper)) : 0
      for (let c = 0; c < RGB; c++) {
        const open = mist[c] + (cloudy[c] - mist[c]) * air
        let v = n === 0 ? open + (base[c] * FAR_ROCK.dark - open) * alpha[q] * FAR_ROCK.share : base[c]
        v += tone > 0 ? (lit[c] - v) * Math.min(1, tone) : (v - deep[c]) * Math.max(-1, tone)
        v += (deep[c] - v) * plane[q] * HILL_NEARER
        v += (behind[c] - v) * fogged
        v += (deep[c] - v) * dark
        out[o + c] = (pivot[c] + (v - pivot[c]) * cfg.contrast) * cfg.brightness
      }
      out[o + RGB] = a * OPAQUE
    }
  }
}
//
// A Gaussian's weights from its middle out to KERNEL_REACH times its spread
// (px), their sum over both sides 1; only the middle for none.
//
function kernelOf(spread) {
  if (spread < KERNEL_LEAST) return [1]
  const weights = Array.from({ length: Math.ceil(spread * KERNEL_REACH) + 1 }, (_, i) => Math.exp(-i * i / (2 * spread * spread)))
  const sum = weights.reduce((all, weight, i) => all + (i ? weight * 2 : weight), 0)
  return weights.map(weight => weight / sum)
}
//
// Lines of the picture blurred in place: line `from` … `to`, the first px of
// each `step` px from the last one's, its `long` px `next` apart. A clear px
// lends no colour (each counts by how much of it is there), and past an end
// the last px goes on.
//
function blurLines(out, kernel, { from, to, step, long, next }) {
  const line = new Float32Array(long * RGBA)
  for (let l = from; l < to; l++) {
    const start = l * step
    for (let i = 0; i < long; i++) {
      const o = (start + i * next) * RGBA
      const a = out[o + RGB]
      for (let c = 0; c < RGB; c++) line[i * RGBA + c] = out[o + c] * a
      line[i * RGBA + RGB] = a
    }
    for (let i = 0; i < long; i++) {
      const q = i * RGBA
      let r = line[q] * kernel[0]
      let g = line[q + 1] * kernel[0]
      let b = line[q + 2] * kernel[0]
      let a = line[q + RGB] * kernel[0]
      for (let k = 1; k < kernel.length; k++) {
        const before = Math.max(0, i - k) * RGBA
        const after = Math.min(long - 1, i + k) * RGBA
        r += (line[before] + line[after]) * kernel[k]
        g += (line[before + 1] + line[after + 1]) * kernel[k]
        b += (line[before + 2] + line[after + 2]) * kernel[k]
        a += (line[before + RGB] + line[after + RGB]) * kernel[k]
      }
      const o = (start + i * next) * RGBA
      out[o] = a > 0 ? r / a : 0
      out[o + 1] = a > 0 ? g / a : 0
      out[o + 2] = a > 0 ? b / a : 0
      out[o + RGB] = a
    }
  }
}
//
// A slow noise over the piece, worked out at every `every`th painted px of
// the layer (counted from its own 0: the same points wherever the piece
// lies): the points, to be evened out between (fieldAt).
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
  return { points, cols, every, px, py, cx, cy }
}
//
// Such a noise at a pixel of the piece (column i, row j).
//
function fieldAt({ points, cols, every, px, py, cx, cy }, i, j) {
  const u = (px + i) / every - cx
  const v = (py + j) / every - cy
  const col = Math.floor(u)
  const row = Math.floor(v)
  const p = row * cols + col
  const upper = points[p] + (points[p + 1] - points[p]) * (u - col)
  return upper + (points[p + cols] + (points[p + cols + 1] - points[p + cols]) * (u - col) - upper) * (v - row)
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
