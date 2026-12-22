import { createSeededRandom } from './seeded-random.js'
import { fbm2 } from './gradient-noise.js'
import { parseHex } from './helper.js'
//
// The ready screen's soil: earth, not stone — no blob of it has an outline,
// a lit back or a shadow. It lies in strata, each of its own tone, with
// torn seams between; crumbs of a stratum stray over its seam. In each:
// broad soft patches, damp and dry; over them the crumbs, close together,
// tiny and rough, a little darker or lighter than the earth round them, in
// drifts of either; and a few loose lumps, each only a heap of crumbs. Over
// the strata: thin rootlets. All sizes are in the design's px (see `scale`).
//
const SEED = 137
//
// The broad patches: one for so many square px, how wide, how flat, how
// strong at their middle.
//
const PATCH = { area: 2600, r: 26, rRange: 60, flat: 0.5, alpha: 0.2 }
//
// The crumbs: one for so many square px, r..+rRange px (mostly small). A
// crumb takes one of the TONES (its light: a share of the stratum's colour),
// by the noise where it lies (`x`, `y`: how broad its drifts are) and by
// chance. They are filled a square of `cell` px at a time, all of a tone at
// once: one path of them across the whole screen took seconds.
//
const CRUMB = { area: 7, r: 0.5, rRange: 1.5, corners: 5, uneven: 0.5, x: 46, y: 20, octaves: 3, drift: 1.1, chance: 0.9, cell: 48 }
const TONES = [0.68, 0.81, 0.92, 1.1, 1.24, 1.42]
//
// The lumps: a heap of `crumbs` within r..+rRange px, thickest in the middle.
//
const LUMP = { area: 5200, r: 4, rRange: 9, flat: 0.65, crumbs: 46 }
//
// How far a stratum's crumbs stray over its seam (px), ever fewer.
//
const STRAY = 9
//
// A seam has no straight bit in it: broad uneven hills (how long and how
// high; bent sideways by up to `bend` px, so no two slopes are alike), bumps
// on them, and all along it a torn edge, `tear` px long and `tearUp` high.
// Calm stretches, with only CALM of the tear, take turns with rough ones
// (`spell` px long).
//
const SEAM = { hill: 230, hillUp: 62, bend: 120, bump: 52, bumpUp: 26, tear: 11, tearUp: 13, octaves: 4, spell: 130 }
const CALM = 0.45
//
// The clots along a seam, of the earth under it and of the earth over it,
// where the two have mixed: one of each for so many px, r..+rRange px
// (mostly small), up to `off` px from the seam.
//
const CLOT = { step: 4, r: 1, rRange: 5, off: 9, corners: 11, uneven: 0.45 }
//
// Off the noise's lattice: along one of its whole lines it is nearly flat.
//
const OFF_LATTICE = 0.37
const FIBRE = { area: 3400, len: 9, lenRange: 30, bend: 0.35, bendRange: 0.5, width: 0.7, alpha: 0.22 }
const HALF = 0.5
const THIRD = 1 / 3
const FULL_TURN = Math.PI * 2

/**
 * Paints the soil over a band of the screen, edge to edge.
 * @param {CanvasRenderingContext2D} ctx - Target (view px)
 * @param {Object} band - Where and in what colours
 * @param {number} band.top - The band's top (view px)
 * @param {number} band.width - Its width
 * @param {number} band.height - Its height
 * @param {number} band.scale - View px in one px of the design
 * @param {Array<{color: string, frac: number}>} band.strata - The strata from the top down: colour and share of the depth (the last fills the rest)
 * @param {string} band.fibre - The rootlets
 */
export function paint(ctx, band) {
  const area = { w: band.width / band.scale, h: band.height / band.scale }
  const rng = createSeededRandom(SEED)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, band.top, band.width, band.height)
  ctx.clip()
  ctx.translate(0, band.top)
  ctx.scale(band.scale, band.scale)
  const seams = laidSeams(area, band.strata)
  const tones = band.strata.map(({ color }) => parseHex(color))
  tones.forEach((rgb, i) => drawStratum(ctx, area, { i, rgb, over: tones[i - 1], seam: seams[i], next: seams[i + 1] }, rng))
  drawFibres(ctx, area, band.fibre, rng)
  ctx.restore()
}
//
// Every stratum's seam and the soil's bottom under the last: each its Y in
// every px across, and its highest and lowest. The first is the flat top.
//
function laidSeams(area, strata) {
  const flat = y => ({ ys: new Float32Array(Math.ceil(area.w) + 2).fill(y), high: y, low: y })
  let top = 0
  const seams = strata.map(({ frac }, i) => {
    const seam = i ? tornSeam(area, top, i) : flat(0)
    top += area.h * frac
    return seam
  })
  return [...seams, flat(area.h)]
}
function tornSeam(area, top, i) {
  const ys = new Float32Array(Math.ceil(area.w) + 2).map((_, x) => seamPoint(x, top, i))
  return { ys, high: Math.min(...ys), low: Math.max(...ys) }
}
function seamPoint(x, top, i) {
  const lane = i + OFF_LATTICE
  const bent = x + fbm2(x / SEAM.hill, lane, SEED * 2 + i, 1) * SEAM.bend
  const hill = fbm2(bent / SEAM.hill, lane, SEED + i, SEAM.octaves) * SEAM.hillUp
  const bump = fbm2(bent / SEAM.bump, lane, SEED - i, SEAM.octaves) * SEAM.bumpUp
  const rough = Math.max(CALM, Math.min(1, HALF + fbm2(x / SEAM.spell, lane, SEED * 3 + i, 1) * 2))
  return top + hill + bump + fbm2(x / SEAM.tear, lane, SEED * 4 + i, SEAM.octaves) * SEAM.tearUp * rough
}
//
// One stratum, from its seam down to the soil's bottom: the next is painted
// over it.
//
function drawStratum(ctx, area, stratum, rng) {
  const body = new Path2D()
  stratum.seam.ys.forEach((y, x) => body.lineTo(x, y))
  body.lineTo(area.w + 1, area.h)
  body.lineTo(0, area.h)
  ctx.fillStyle = toned(stratum.rgb, 1)
  ctx.fill(body)
  ctx.save()
  ctx.clip(body)
  drawPatches(ctx, area, stratum, rng)
  ctx.restore()
  stratum.over && drawClots(ctx, area, stratum, rng)
  drawCrumbs(ctx, area, stratum, rng)
  drawLumps(ctx, area, stratum, rng)
}
//
// The clots of both earths along the seam, those of the one under it last.
//
function drawClots(ctx, area, { rgb, over, seam }, rng) {
  [over, rgb].forEach(tone => {
    const path = new Path2D()
    for (let x = 0; x < area.w; x += CLOT.step * 2 * rng()) {
      const y = seam.ys[Math.floor(x)] + (rng() - rng()) * CLOT.off
      addSpeck(path, x, y, CLOT.r + rng() ** 2 * CLOT.rRange, CLOT, rng)
    }
    ctx.fillStyle = toned(tone, 1)
    ctx.fill(path)
  })
}
//
// The stratum's colour made lighter or darker, `alpha` opaque.
//
function toned(rgb, light, alpha = 1) {
  return `rgba(${rgb.map(v => Math.round(v * light)).join(', ')}, ${alpha})`
}
function drawPatches(ctx, area, stratum, rng) {
  const from = stratum.seam.high
  const deep = stratum.next.low - from
  const last = TONES.length - 1
  for (let i = area.w * deep / PATCH.area; i > 0; i--) {
    const light = rng() < HALF ? TONES[0] : TONES[last]
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    fade.addColorStop(0, toned(stratum.rgb, light, PATCH.alpha))
    fade.addColorStop(1, toned(stratum.rgb, light, 0))
    const r = PATCH.r + rng() * PATCH.rRange
    ctx.save()
    ctx.translate(rng() * area.w, from + rng() * deep)
    ctx.scale(r, r * PATCH.flat)
    ctx.fillStyle = fade
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
}
function drawCrumbs(ctx, area, stratum, rng) {
  for (let y = stratum.seam.high - STRAY; y < stratum.next.low; y += CRUMB.cell) {
    for (let x = 0; x < area.w; x += CRUMB.cell) drawCell(ctx, area, stratum, x, y, rng)
  }
}
function drawCell(ctx, area, stratum, left, top, rng) {
  const paths = TONES.map(() => new Path2D())
  for (let i = CRUMB.cell * CRUMB.cell / CRUMB.area; i > 0; i--) {
    const x = left + rng() * CRUMB.cell
    const y = top + rng() * CRUMB.cell
    isIn(stratum, area, x, y, rng() ** 2 * STRAY) && addCrumb(paths[toneAt(x, y, stratum.i, rng)], x, y, rng)
  }
  fillTones(ctx, stratum, paths)
}
function drawLumps(ctx, area, stratum, rng) {
  const { high } = stratum.seam
  const deep = stratum.next.low - high
  for (let i = area.w * deep / LUMP.area; i > 0; i--) {
    const x = rng() * area.w
    const y = high + rng() * deep
    if (!isIn(stratum, area, x, y, 0)) continue
    const paths = TONES.map(() => new Path2D())
    addLump(paths, x, y, rng)
    fillTones(ctx, stratum, paths)
  }
}
//
// Whether a place is in the stratum: under its seam, or up to `stray` px
// over it, and not yet in the next.
//
function isIn({ i, seam, next }, area, x, y, stray) {
  const column = Math.floor(x)
  return x < area.w && y >= seam.ys[column] - (i ? stray : 0) && y < next.ys[column]
}
function fillTones(ctx, stratum, paths) {
  paths.forEach((path, i) => {
    ctx.fillStyle = toned(stratum.rgb, TONES[i])
    ctx.fill(path)
  })
}
//
// Which of the TONES a crumb takes at a place.
//
function toneAt(x, y, i, rng) {
  const drift = fbm2(x / CRUMB.x, y / CRUMB.y, SEED + i, CRUMB.octaves) * CRUMB.drift + (rng() - HALF) * CRUMB.chance
  return Math.max(0, Math.min(TONES.length - 1, Math.floor((drift + HALF) * TONES.length)))
}
function addCrumb(path, x, y, rng) {
  addSpeck(path, x, y, CRUMB.r + rng() ** 3 * CRUMB.rRange, CRUMB, rng)
}
//
// A rough speck of about r px, no two alike.
//
function addSpeck(path, x, y, r, { corners, uneven }, rng) {
  const turn = rng() * FULL_TURN
  for (let i = 0; i < corners; i++) {
    const angle = turn + i / corners * FULL_TURN
    const far = r * (1 - rng() * uneven)
    i ? path.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far) : path.moveTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far)
  }
  path.closePath()
}
//
// A lump: its crumbs lighter toward its top, darker toward its foot.
//
function addLump(paths, x, y, rng) {
  const r = LUMP.r + rng() ** 2 * LUMP.rRange
  for (let i = 0; i < LUMP.crumbs; i++) {
    const angle = rng() * FULL_TURN
    const far = rng() * r
    const down = Math.sin(angle) * far / r
    const tone = Math.floor((HALF - down * HALF) * TONES.length + rng() - HALF)
    addCrumb(paths[Math.max(0, Math.min(TONES.length - 1, tone))], x + Math.cos(angle) * far, y + down * r * LUMP.flat, rng)
  }
}
function drawFibres(ctx, area, color, rng) {
  ctx.strokeStyle = color
  ctx.lineWidth = FIBRE.width
  ctx.lineCap = 'round'
  for (let i = area.w * area.h / FIBRE.area; i > 0; i--) {
    const x = rng() * area.w
    const y = rng() * area.h
    const len = FIBRE.len + rng() * FIBRE.lenRange
    const angle = rng() * Math.PI
    const bend = (FIBRE.bend + rng() * FIBRE.bendRange) * len * (rng() < HALF ? -1 : 1)
    const [dx, dy] = [Math.cos(angle) * len, Math.sin(angle) * len]
    ctx.globalAlpha = FIBRE.alpha * rng()
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x + dx * THIRD - dy / len * bend, y + dy * THIRD + dx / len * bend, x + dx * (1 - THIRD) + dy / len * bend, y + dy * (1 - THIRD) - dx / len * bend, x + dx, y + dy)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}
