import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import puppeteer from 'puppeteer'
import { encodeAvif } from './avif.js'
import * as Plan from '../src/utils/ready-forest-plan.js'
//
// Packs the ready scene's painted pieces (assets/ready/kit/*.png, a file a
// piece) into what the game loads: one sheet (assets/ready/compact/kit.webp)
// and where each piece lies on it (src/ready-kit.js), and the sky beside it.
// Only what the scene's plan (src/utils/ready-forest-plan.js) names is packed:
// run it again when a piece comes into the plan.
// The stones in the soil are not the kit's: they are cut from the cave's
// sheet (BURIED), so none looks like the boulders over the ground.
//
//   npm run ready-kit
//
// Every piece is scaled to the largest size the scene shows it at
// (SCALES, by the piece's kind: its name without the number) and its
// see-through edges are cut off. The scene's film grain lightens what lies
// under it (a colour v is seen as v * GRAIN.gain + GRAIN.add), so the
// colours are taken down by as much here. Before that they are brought to
// the design picture's night: each kind times its SHADES (red, green, blue;
// measured against the picture), a kind of FEET ever darker down to its
// foot, by that much there.
//
const KIT = 'assets/ready/kit'
const OUT = 'assets/ready/compact'
const MODULE = 'src/ready-kit.js'
const SHEET_W = 2048
const GAP = 3
const QUALITY = 0.85
const LOSSLESS = 1
const GRAIN = { add: 12, gain: 0.95 }
const SKY_SCALE = 0.5
const KB = 1024
const SCALES = {
  trunk: 0.67,
  roots: 0.52,
  'root-far': 0.36,
  'tree-near': 1,
  'tree-mid': 0.75,
  'tree-far': 0.55,
  bush: 0.6,
  foliage: 0.67,
  'moss-edge': 0.6,
  moon: 0.32,
  rock: 0.36,
  plant: 0.45,
  sprout: 0.45,
  flower: 0.45,
  moss: 0.4,
  grass: 0.32,
  tuft: 0.32,
  blade: 0.25
}
const SHADES = {
  trunk: [0.64, 0.67, 0.75],
  roots: [0.68, 0.72, 0.8],
  'root-far': [0.8, 0.84, 0.92],
  'tree-near': [0.68, 0.71, 0.75],
  foliage: [0.74, 0.77, 0.82],
  'moss-edge': [1.1, 1.07, 1],
  rock: [0.78, 0.77, 0.79],
  plant: [0.86, 0.87, 0.9],
  sprout: [0.8, 0.81, 0.86],
  flower: [0.9, 0.84, 0.88],
  grass: [0.75, 0.77, 0.85],
  tuft: [0.75, 0.77, 0.85],
  blade: [0.75, 0.77, 0.85],
  moss: [0.8, 0.8, 0.8]
}
//
// The soil's stones: their rects on the cave's sheet (each with clear space
// round it), the width they are packed at (px) and their shade.
//
const BURIED = {
  sheet: 'assets/cave0/stones_all.png',
  w: 120,
  shade: [0.68, 0.8, 0.98],
  rects: [
    [835, 67, 227, 92], [301, 24, 242, 155], [282, 198, 246, 152], [531, 241, 249, 105],
    [1015, 222, 241, 120], [10, 374, 181, 88], [740, 389, 168, 75], [1262, 380, 153, 82],
    [191, 487, 191, 73], [758, 489, 157, 78], [552, 577, 165, 90], [1056, 580, 161, 84]
  ]
}
const FEET = { 'moss-edge': 0.5, moss: 0.6 }
const AS_IS = [1, 1, 1]
//
// How many of each kind there are (the two trunks and the two big roots go
// by their side, the moon is one).
//
const COUNTS = { 'root-far': 6, 'tree-near': 4, 'tree-mid': 4, 'tree-far': 4, bush: 5, foliage: 4, 'moss-edge': 2, rock: 4, plant: 5, sprout: 6, flower: 3, moss: 6, grass: 10, tuft: 7, blade: 5 }
const SINGLES = ['trunk-left', 'trunk-right', 'roots-left', 'roots-right', 'moon']

const planned = JSON.stringify(Object.values(Plan))
const names = [...SINGLES, ...Object.entries(COUNTS).flatMap(([kind, count]) => Array.from({ length: count }, (_, i) => `${kind}-0${i + 1}`.replace('-010', '-10')))].filter(name => planned.includes(`"${name}"`))
const pieces = names.map(name => ({ name, ...lookOf(name.replace(/-(\d+|left|right)$/, '')), dataUrl: dataUrlOf(name) }))
pieces.push(...buriedStones())
const browser = await puppeteer.launch({ headless: true })
const page = await browser.newPage()
await page.evaluate(`window.newCanvas = ${newCanvas}; window.cutPiece = ${cutPiece}; window.darken = ${darken}`)
const made = await page.evaluate(packSheet, { pieces, sheetW: SHEET_W, gap: GAP, quality: QUALITY, lossless: LOSSLESS, grain: GRAIN })
const sky = await page.evaluate(packSky, { dataUrl: dataUrlOf('sky'), scale: SKY_SCALE, quality: QUALITY, lossless: LOSSLESS, grain: GRAIN })
await browser.close()
mkdirSync(OUT, { recursive: true })
save('kit.webp', made.data)
save('sky.webp', sky.data)
encodeAvif([{ name: 'kit.webp', data: made.whole }, { name: 'sky.webp', data: sky.whole }].map(({ name, data }) => ({ url: join(OUT, name), data, fine: false })))
writeFileSync(MODULE, moduleOf(made.frames))
process.stdout.write(`${pieces.length} pieces on ${made.w}x${made.h}\n`)
//
// How a kind is packed: its scale, its shade, how dark its foot is.
//
function lookOf(kind) {
  return { scale: SCALES[kind], shade: SHADES[kind] ?? AS_IS, foot: FEET[kind] ?? 1 }
}
//
// The soil's stones as pieces: buried-01 and on.
//
function buriedStones() {
  const dataUrl = pngUrl(BURIED.sheet)
  return BURIED.rects.map((rect, i) => ({
    name: `buried-${String(i + 1).padStart(2, '0')}`,
    scale: Math.min(1, BURIED.w / rect[2]),
    shade: BURIED.shade,
    foot: 1,
    rect,
    dataUrl
  }))
}
//
// A piece's file for the page.
//
function dataUrlOf(name) {
  return pngUrl(join(KIT, `${name}.png`))
}
function pngUrl(path) {
  return `data:image/png;base64,${readFileSync(path).toString('base64')}`
}
function save(file, base64) {
  const bytes = Buffer.from(base64, 'base64')
  writeFileSync(join(OUT, file), bytes)
  process.stdout.write(`${file} ${Math.round(bytes.length / KB)}K\n`)
}
//
// The module naming each piece's rect on the sheet.
//
function moduleOf(frames) {
  return [
    '//',
    '// Where each painted piece of the ready scene lies on its sheet',
    '// (assets/ready/compact/kit.webp): [x, y, w, h]. Written by',
    '// scripts/pack-ready-kit.js (npm run ready-kit): never by hand.',
    '//',
    'export const READY_KIT = {',
    frames.map(({ name, rect }) => `  '${name}': [${rect.join(', ')}]`).join(',\n'),
    '}',
    ''
  ].join('\n')
}
//
// In the page: every piece cut and scaled, laid in rows from the tallest
// down, the sheet as WebP.
//
async function packSheet(job) {
  const cuts = []
  for (const piece of job.pieces) cuts.push({ name: piece.name, canvas: await window.cutPiece(piece, job.grain) })
  cuts.sort((a, b) => b.canvas.height - a.canvas.height)
  let x = 0
  let y = 0
  let row = 0
  for (const cut of cuts) {
    if (x + cut.canvas.width > job.sheetW) {
      x = 0
      y += row + job.gap
      row = 0
    }
    cut.rect = [x, y, cut.canvas.width, cut.canvas.height]
    x += cut.canvas.width + job.gap
    row = Math.max(row, cut.canvas.height)
  }
  const sheet = window.newCanvas(job.sheetW, y + row)
  const ctx = sheet.getContext('2d')
  cuts.forEach(cut => ctx.drawImage(cut.canvas, cut.rect[0], cut.rect[1]))
  return { data: sheet.toDataURL('image/webp', job.quality).split(',')[1], whole: sheet.toDataURL('image/webp', job.lossless).split(',')[1], w: sheet.width, h: sheet.height, frames: cuts.map(({ name, rect }) => ({ name, rect })) }
}
async function packSky(job) {
  const img = await createImageBitmap(await (await fetch(job.dataUrl)).blob())
  const sky = window.newCanvas(Math.round(img.width * job.scale), Math.round(img.height * job.scale))
  const ctx = sky.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, sky.width, sky.height)
  window.darken(ctx, { shade: [1, 1, 1], foot: 1 }, job.grain)
  return { data: sky.toDataURL('image/webp', job.quality).split(',')[1], whole: sky.toDataURL('image/webp', job.lossless).split(',')[1] }
}
//
// In the page: one piece (its `rect` of the picture, or all of it) without
// its see-through edges, scaled, its colours taken down (see the header).
//
async function cutPiece(piece, grain) {
  const SEEN = 8
  const blob = await (await fetch(piece.dataUrl)).blob()
  const img = await (piece.rect ? createImageBitmap(blob, ...piece.rect) : createImageBitmap(blob))
  const whole = window.newCanvas(img.width, img.height)
  const wctx = whole.getContext('2d', { willReadFrequently: true })
  wctx.drawImage(img, 0, 0)
  const { data } = wctx.getImageData(0, 0, img.width, img.height)
  let [x1, y1, x2, y2] = [img.width, img.height, 0, 0]
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < SEEN) continue
    const x = (i >> 2) % img.width
    const y = Math.floor((i >> 2) / img.width)
    x1 = Math.min(x1, x)
    x2 = Math.max(x2, x + 1)
    y1 = Math.min(y1, y)
    y2 = Math.max(y2, y + 1)
  }
  const cut = window.newCanvas(Math.round((x2 - x1) * piece.scale), Math.round((y2 - y1) * piece.scale))
  const ctx = cut.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(whole, x1, y1, x2 - x1, y2 - y1, 0, 0, cut.width, cut.height)
  window.darken(ctx, piece, grain)
  return cut
}
function darken(ctx, look, grain) {
  const { width, height } = ctx.canvas
  const image = ctx.getImageData(0, 0, width, height)
  for (let i = 0; i < image.data.length; i++) {
    if (i % 4 === 3) continue
    const down = Math.floor(i / 4 / width) / height
    const seen = image.data[i] * look.shade[i % 4] * (1 - down * (1 - look.foot))
    image.data[i] = (seen - grain.add) / grain.gain
  }
  ctx.putImageData(image, 0, 0)
}
function newCanvas(width, height) {
  return Object.assign(document.createElement('canvas'), { width, height })
}
