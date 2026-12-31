import { readFileSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer'
import { encodeAvif } from './avif.js'
import { layClose } from '../src/utils/lay-close.js'
//
// Takes the painted stalk-eyes (assets/forest/eyes.png: four of them, each in one piece) apart into what the game moves by
// itself: the stalk drawn out straight along its own line, each thorn, the four sepals under the eye, the white of the eye. The
// leaves at the foot are of another painting (assets/forest/eye_leafs.png), the same six
// for all. Writes them close together on one sheet (assets/forest/compact/stalk_eyes.webp and .avif) and where
// each lies, and how it stood on its stalk, into src/stalk-eye-kit.js.
//
//   npm run stalk-eyes
//
// All numbers here are px of the painting.
//
const SRC = 'assets/forest/eyes.png'
const LEAVES_SRC = 'assets/forest/eye_leafs.png'
const OUT = 'assets/forest/compact/stalk_eyes.webp'
const MODULE = 'src/stalk-eye-kit.js'
const SHEET_W = 1140
const GAP = 2
const QUALITY = 0.92
const LOSSLESS = 1
const KB = 1024
const PLACES = 1000
//
// Alpha under `none` is no paint, over `full` a whole one.
//
const ALPHA = { none: 10, full: 244 }
//
// The stalk is cut out STALK.half px to either side of its line, the thorns looked for THORN.reach px to either side; the line and its
// sides are the middle of what is measured over STALK.window rows (a thorn is on fewer of them than half), then smoothed over STALK.soft.
//
const STALK = { half: 24, window: 61, soft: 21, thin: 8 }
//
// A thorn: a spot of at least `least` px beyond the stalk's side. It goes `root` px on into the stalk, fading out.
//
const THORN = { reach: 46, least: 45, root: 9, seen: 90, out: 1.2, ends: 3 }
const SEPAL = { off: 2, out: 6, under: 9, to: 100, fade: 2 }
const BALL = { pad: 2 }
const RIM = 4.6
//
// The four: the middle of the eye and its radius with its dark rim (RIM px wide), across; it is painted a little lower than it is wide (`flat`: that share of it)
// and comes out round. `foot`: where the leaves meet; the stalk is bare from
// `top` down to `low`, and visible between the leaves down from there inside `gap` ([y, left, right] …). `rays`: the angles round the eye's middle (degrees,
// clockwise from the right) between its sepals and the stalk, from the left sepal round to the right one.
//
const EYES = [
  {
    ball: [234.8, 95.6], rim: 51.6, flat: 0.95, foot: [167, 1191], top: 200, low: 1100,
    gap: [[1140, 148, 180], [1158, 148, 174], [1186, 165, 168]],
    rays: [185, 139, 118, 97, 68, 20]
  },
  {
    ball: [486.2, 588], rim: 51, flat: 0.925, foot: [463.5, 1188], top: 690, low: 1100,
    gap: [[1140, 452, 481], [1162, 453, 477], [1186, 462, 465]],
    rays: [178, 131, 107.5, 82, 54, 5]
  },
  {
    ball: [781.3, 102.2], rim: 53.5, flat: 0.955, foot: [765, 1190], top: 200, low: 1100,
    gap: [[1123, 746, 782], [1153, 746, 768], [1184, 763, 766]],
    rays: [178, 122, 97, 71.5, 47, -2]
  },
  {
    ball: [1089.7, 775.1], rim: 54.4, flat: 0.925, foot: [1077, 1190.5], top: 873, low: 1100,
    gap: [[1140, 1062, 1093], [1158, 1063, 1091], [1186, 1075, 1078.5]],
    rays: [178, 128, 106, 82.5, 58, 2]
  }
]

//
// The leaves' painting: each one's rect (`within`: the part of it that is this leaf's, the next one's foot reaching into the rest)
// and in it the point it grows from. `off`: how far off the stalk's middle that stands, `side`: which way it leans. The two tallest
// stand behind the stalk; the rest grow from its far edge and lie across it, so that their lower ends hide its foot.
//
const LEAVES = [
  { rect: [604, 103, 374, 474], foot: [368, 469], off: -11.4, side: -1, isFront: false, within: [[604, 103], [978, 103], [978, 577], [760, 577], [604, 260]] },
  { rect: [1182, 98, 381, 478], foot: [6, 473], off: 11.4, side: 1, isFront: false, within: [[1182, 98], [1563, 98], [1568, 260], [1412, 577], [1182, 577]] },
  { rect: [339, 310, 380, 267], foot: [373, 262], off: 35.7, side: -1, isFront: true, within: [[339, 310], [719, 310], [719, 577], [560, 577], [339, 420]] },
  { rect: [1450, 320, 365, 256], foot: [6, 251], off: -35.7, side: 1, isFront: true, within: [[1450, 310], [1815, 310], [1815, 420], [1600, 577], [1450, 577]] },
  { rect: [35, 447, 381, 129], foot: [375, 124], off: 21.4, side: -1, isFront: true },
  { rect: [1742, 450, 391, 126], foot: [6, 121], off: -21.4, side: 1, isFront: true }
]
//
// They go on the sheet at `scale`. Painted dark, they were lost among the bushes behind them: each is laid over itself once more, as
// light on it, `light` strongly.
//
const LEAF = { scale: 0.56, light: 0.4 }

const browser = await puppeteer.launch({ headless: true })
const page = await browser.newPage()
await page.evaluate(`Object.assign(window, { ${[newCanvas, inkOf, pxAt, lineOf, medianOf, smoothed, straighten, cutStalk, cutThorns, spotsOf, cutThorn, cutSepals, cutBall, cutLeaf, pieceOf].map(fn => fn.toString()).map((code, i) => `${/function\*? (\w+)/.exec(code)[1]}: ${code}`).join(',\n')} })`)
const cuts = await page.evaluate(cutAll, { dataUrl: dataUrlOf(SRC), leavesUrl: dataUrlOf(LEAVES_SRC), eyes: EYES, leaves: LEAVES, look: { ALPHA, STALK, THORN, SEPAL, BALL, LEAF } })
const boxes = cuts.map(({ w, h }) => ({ w: w + GAP * 2, h: h + GAP * 2 }))
const size = layClose(boxes, SHEET_W)
cuts.forEach((cut, i) => Object.assign(cut, { x: boxes[i].x + GAP, y: boxes[i].y + GAP }))
const made = await page.evaluate(paintSheet, { places: cuts.map(({ x, y }) => ({ x, y })), size, quality: QUALITY, lossless: LOSSLESS })
await browser.close()
writeFileSync(OUT, Buffer.from(made.data, 'base64'))
const [avif] = encodeAvif([{ url: OUT, data: made.whole, fine: false }])
writeFileSync(MODULE, moduleOf(cuts, size))
process.stdout.write(`${cuts.length} pieces on ${size.w}x${size.h}: ${Math.round(made.data.length * 3 / 4 / KB)}K, avif ${Math.round(avif / KB)}K\n`)
function dataUrlOf(file) {
  return `data:image/png;base64,${readFileSync(file).toString('base64')}`
}
//
// The module: for each eye its pieces, by their kinds, and the leaves of them all.
//
function moduleOf(pieces, { w, h }) {
  const eyes = EYES.map(({ rim }, eye) => {
    const own = pieces.filter(piece => piece.eye === eye)
    const cellsOf = kind => own.filter(piece => piece.kind === kind).map(cellOf)
    const [stalk] = cellsOf('stalk')
    const [ball] = cellsOf('ball')
    return [
      '    {',
      `      white: ${Math.round((rim - RIM) * PLACES) / PLACES},`,
      `      stalk: ${stalk},`,
      `      ball: ${ball},`,
      ...['thorn', 'sepal'].map((kind, i) => `      ${kind}s: [\n${cellsOf(kind).map(cell => `        ${cell}`).join(',\n')}\n      ]${i ? '' : ','}`),
      '    }'
    ].join('\n')
  })
  return [
    '//',
    '// Where each part of the painted stalk-eyes lies on their sheet (assets/forest/compact/stalk_eyes.webp), px, and how it stood on its',
    '// stalk; `footX`, `footY`: the point in it that it turns about. A stalk lies foot to eye from left to right, its left side up, `long` px from',
    '// its foot to the middle of the eye; a thorn and a sepal lie the same way: a thorn stands `up` of that length up it, `off` px from its middle (left: less than 0). The leaves stand',
    '// upright and turn about their foot, `off` px right of the stalk\'s middle; `side`: which way one leans, `isFront`: it stands before the stalk.',
    '// Written by scripts/pack-stalk-eyes.js (npm run stalk-eyes): never by hand.',
    '//',
    'export const STALK_EYE_KIT = {',
    `  w: ${w},`,
    `  h: ${h},`,
    '  eyes: [',
    eyes.join(',\n'),
    '  ],',
    '  leaves: [',
    pieces.filter(({ kind }) => kind === 'leaf').map(piece => `    ${cellOf(piece)}`).join(',\n'),
    '  ]',
    '}',
    ''
  ].join('\n')
}
function cellOf({ x, y, w, h, footX, footY, own }) {
  const fields = { x, y, w, h, footX, footY, ...own }
  return `{ ${Object.entries(fields).map(([name, value]) => `${name}: ${typeof value === 'number' ? Math.round(value * PLACES) / PLACES : value}`).join(', ')} }`
}
//
// In the page, all below: every eye taken apart; the pieces' canvases wait in window.cuts.
//
async function cutAll({ dataUrl, leavesUrl, eyes, leaves, look }) {
  const [img, leavesImg] = await Promise.all([dataUrl, leavesUrl].map(async url => createImageBitmap(await (await fetch(url)).blob())))
  const ink = window.inkOf(img, look.ALPHA)
  const parts = eyes.flatMap((eye, i) => {
    const line = window.lineOf(ink, eye, look.STALK)
    return [
      window.cutStalk(ink, eye, line, look),
      ...window.cutThorns(ink, eye, line, look),
      ...window.cutSepals(ink, eye, line, look.SEPAL),
      window.cutBall(ink, eye, look.BALL)
    ].map(piece => ({ ...piece, eye: i }))
  })
  window.cuts = [...parts, ...leaves.map(leaf => window.cutLeaf(leavesImg, leaf, look.LEAF))]
  return window.cuts.map(({ canvas, ...piece }) => ({ ...piece, w: canvas.width, h: canvas.height }))
}
function paintSheet({ places, size, quality, lossless }) {
  const sheet = window.newCanvas(size.w, size.h)
  const ctx = sheet.getContext('2d')
  window.cuts.forEach(({ canvas }, i) => ctx.drawImage(canvas, places[i].x, places[i].y))
  return { data: sheet.toDataURL('image/webp', quality).split(',')[1], whole: sheet.toDataURL('image/webp', lossless).split(',')[1] }
}
function newCanvas(width, height) {
  return Object.assign(document.createElement('canvas'), { width, height })
}
//
// The painting's px, its alpha drawn out from nothing to a whole one.
//
function inkOf(img, { none, full }) {
  const ctx = window.newCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0)
  const { data, width, height } = ctx.getImageData(0, 0, img.width, img.height)
  for (let i = 3; i < data.length; i += 4) data[i] = Math.max(0, Math.min(255, (data[i] - none) * 255 / (full - none)))
  return { data, width, height }
}
//
// The painting between its px: [red, green, blue, alpha].
//
function pxAt({ data, width }, x, y) {
  const left = Math.floor(x - 0.5)
  const top = Math.floor(y - 0.5)
  const fx = x - 0.5 - left
  const fy = y - 0.5 - top
  const out = [0, 0, 0, 0]
  for (let n = 0; n < 4; n++) {
    const i = ((top + (n >> 1)) * width + left + n % 2) * 4
    const share = (n % 2 ? fx : 1 - fx) * (n >> 1 ? fy : 1 - fy) * data[i + 3]
    out[3] += share
    for (let c = 0; c < 3; c++) out[c] += data[i + c] * share
  }
  for (let c = 0; c < 3; c++) out[c] /= out[3] || 1
  return out
}
//
// A stalk's line from its foot to the middle of its eye, a point a px along it: `x`, `y`, the way it runs there (`dx`, `dy`) and how far its sides are off it (`half`).
//
function lineOf({ data, width }, { ball, foot, top, low }, { window: rows, soft }) {
  const lefts = []
  const rights = []
  let middle = null
  for (let y = low; y >= top; y--) {
    let x = middle ?? foot[0]
    while (data[(y * width + Math.round(x)) * 4 + 3] < 128) x++
    let left = Math.round(x)
    let right = left
    while (data[(y * width + left - 1) * 4 + 3] >= 128) left--
    while (data[(y * width + right + 1) * 4 + 3] >= 128) right++
    lefts.push(left)
    rights.push(right + 1)
    middle = (window.medianOf(lefts.slice(-rows)) + window.medianOf(rights.slice(-rows))) / 2
  }
  const own = [lefts, rights].map(side => window.smoothed(side.map((_, i) => window.medianOf(side.slice(Math.max(0, i - (rows >> 1)), i + (rows >> 1) + 1))), soft))
  const bare = own[0].map((left, i) => ({ x: (left + own[1][i]) / 2, y: low - i + 0.5, half: (own[1][i] - left) / 2 }))
  const rough = [{ x: foot[0], y: foot[1], half: bare[0].half }, ...bare, { x: ball[0], y: ball[1], half: bare.at(-1).half }]
  const line = []
  let gone = 0
  let next = 0
  for (let i = 1; i < rough.length; i++) {
    const a = rough[i - 1]
    const b = rough[i]
    const long = Math.hypot(b.x - a.x, b.y - a.y)
    for (; next <= gone + long; next++) {
      const t = (next - gone) / long
      line.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, half: a.half + (b.half - a.half) * t })
    }
    gone += long
  }
  const xs = window.smoothed(line.map(point => point.x), soft)
  const ys = window.smoothed(line.map(point => point.y), soft)
  return line.map(({ half }, i) => {
    const a = Math.max(0, i - 2)
    const b = Math.min(line.length - 1, i + 2)
    const long = Math.hypot(xs[b] - xs[a], ys[b] - ys[a])
    const lean = Math.abs(ys[b] - ys[a]) / long
    return { x: xs[i], y: ys[i], half: half * lean, dx: (xs[b] - xs[a]) / long, dy: (ys[b] - ys[a]) / long }
  })
}
function medianOf(list) {
  return [...list].sort((a, b) => a - b)[list.length >> 1]
}
function smoothed(list, wide) {
  const half = wide >> 1
  return list.map((_, i) => {
    const near = Math.min(half, i, list.length - 1 - i)
    const some = list.slice(i - near, i + near + 1)
    return some.reduce((sum, value) => sum + value, 0) / some.length
  })
}
//
// The painting along a line, `reach` px to either side of it: a px along it a column, its left side on top.
//
function straighten(line, reach, colourAt) {
  const canvas = window.newCanvas(line.length, reach * 2)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const image = ctx.createImageData(canvas.width, canvas.height)
  line.forEach((point, s) => {
    for (let row = 0; row < reach * 2; row++) image.data.set(colourAt(point, row + 0.5 - reach, s), (row * canvas.width + s) * 4)
  })
  ctx.putImageData(image, 0, 0)
  return canvas
}
//
// The bare stalk, drawn on under the eye and down between the leaves by its own last px there.
//
function cutStalk(ink, { ball, rim, gap }, line, { STALK }) {
  const free = line.findLastIndex(({ x, y }) => Math.hypot(x - ball[0], y - ball[1]) > rim + 2)
  const sides = y => {
    const i = gap.findIndex(([at]) => at > y)
    if (i === 0) return null
    const [a, b] = i < 0 ? [gap.at(-1), gap.at(-1)] : [gap[i - 1], gap[i]]
    const t = a === b ? 0 : (y - a[0]) / (b[0] - a[0])
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  }
  const first = line.findIndex(({ y }) => !sides(y) || sides(y)[1] - sides(y)[0] >= STALK.thin)
  const canvas = window.straighten(line, STALK.half, ({ half }, off, s) => {
    const from = line[Math.max(first, Math.min(free, s))]
    const over = Math.max(0, Math.min(1, half + 0.5 - Math.abs(off)))
    if (!over) return [0, 0, 0, 0]
    let x = from.x - from.dy * off
    const y = from.y + from.dx * off
    const seen = sides(y)
    seen && (x = Math.max(seen[0] + 2.5, Math.min(seen[1] - 2.5, x)))
    const px = window.pxAt(ink, x, y)
    return [px[0], px[1], px[2], (seen ? 255 : px[3]) * over]
  })
  return { kind: 'stalk', canvas, footX: 0, footY: STALK.half, own: { long: line.length } }
}
//
// Its thorns: the spots of paint beyond its sides, each with a root that fades into the stalk.
//
function cutThorns(ink, { top, low }, line, { THORN }) {
  const { reach, out, least, seen } = THORN
  const from = line.findIndex(({ y }) => y <= low)
  const to = line.findLastIndex(({ y }) => y >= top)
  const strip = window.straighten(line, reach, ({ x, y, dx, dy }, off) => window.pxAt(ink, x - dy * off, y + dx * off))
  const { data } = strip.getContext('2d').getImageData(0, 0, strip.width, strip.height)
  const isOut = (s, row) => s >= from && s <= to && Math.abs(row + 0.5 - reach) > line[s].half + out && data[(row * strip.width + s) * 4 + 3] > seen
  const isRooted = spot => spot.some(i => Math.abs(Math.floor(i / strip.width) + 0.5 - reach) < line[i % strip.width].half + THORN.root / 2)
  return window.spotsOf(strip.width, strip.height, isOut).filter(spot => spot.length >= least && isRooted(spot)).map(spot => window.cutThorn(strip, data, line, spot, THORN))
}
//
// The spots of a grid's marked cells that hang together, each a list of its cells' numbers.
//
function spotsOf(width, height, isMarked) {
  const done = new Uint8Array(width * height)
  const spots = []
  for (let i = 0; i < done.length; i++) {
    if (done[i] || !isMarked(i % width, Math.floor(i / width))) continue
    const spot = [i]
    done[i] = 1
    for (let n = 0; n < spot.length; n++) {
      const x = spot[n] % width
      const y = Math.floor(spot[n] / width)
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const j = ny * width + nx
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || done[j] || !isMarked(nx, ny)) continue
        done[j] = 1
        spot.push(j)
      }
    }
    spots.push(spot)
  }
  return spots
}
function cutThorn(strip, data, line, spot, { reach, root, ends }) {
  const { width } = strip
  const cells = spot.map(i => ({ s: i % width, off: Math.floor(i / width) + 0.5 - reach }))
  const side = Math.sign(cells[0].off)
  const s1 = Math.min(...cells.map(cell => cell.s)) - ends
  const s2 = Math.max(...cells.map(cell => cell.s)) + ends
  const atFoot = cells.filter(({ s, off }) => Math.abs(off) < line[s].half + root / 2)
  const foot = Math.round(atFoot.reduce((sum, cell) => sum + cell.s, 0) / atFoot.length)
  const half = line[foot].half
  const far = Math.ceil(Math.max(...cells.map(cell => Math.abs(cell.off)))) + 2
  const near = Math.floor(half - root)
  const canvas = window.newCanvas(s2 - s1 + 1, far - near)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const image = ctx.createImageData(canvas.width, canvas.height)
  const own = new Set(spot)
  const top = side > 0 ? near : -far
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const s = s1 + x
      const off = top + y + 0.5
      const i = (Math.floor(off + reach) * width + s)
      const deep = Math.abs(off) - line[s].half
      const isOwn = [0, -1, 1, -width, width, -2, 2].some(step => own.has(i + step))
      const inside = Math.max(0, Math.min(1, (deep + root) / (root * 0.7))) * Math.min(1, (x + 0.5) / ends / 1.5, (canvas.width - x - 0.5) / ends / 1.5)
      const share = deep > 0.5 ? Number(isOwn) : inside
      image.data.set([data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3] * share], (y * canvas.width + x) * 4)
    }
  }
  ctx.putImageData(image, 0, 0)
  return { kind: 'thorn', canvas, footX: foot - s1 + 0.5, footY: side * half - top, own: { up: foot / line.length, off: side * half, side } }
}
//
// The sepals: what lies between two rays from the eye's middle, outside the eye, turned so that the stalk's end runs to the right. Where the
// paint ends less than `out` px beyond the eye's dark rim it is the rim's own. Each goes on `under` px beneath the eye, by its px `off` the rim.
//
function cutSepals(ink, { ball, rays, rim, flat }, line, { off, out, under, to, fade }) {
  const { dx, dy } = line[line.length - 60]
  const isStalk = 2
  return rays.slice(1).flatMap((ray, i) => {
    if (i === isStalk) return []
    const colourAt = (across, down) => {
      const x = across * dx - down * dy
      const y = across * dy + down * dx
      const far = Math.hypot(x, y)
      const angle = (Math.atan2(y, x) * 180 / Math.PI + 450) % 360 - 90
      const edge = Math.min(rays[i] - angle, angle - ray) * Math.PI / 180 * far
      const share = Math.max(0, Math.min(1, edge / fade + 0.5)) * Math.max(0, Math.min(1, far - rim + under))
      const near = Math.max(1, (rim + off) / far)
      const beyond = 1 + out / rim
      if (!share || far > to || far < rim + out && window.pxAt(ink, ball[0] + x / far * rim * beyond, ball[1] + y / far * rim * beyond * flat)[3] < 128) return [0, 0, 0, 0]
      const px = window.pxAt(ink, ball[0] + x * near, ball[1] + y * near * flat)
      return [px[0], px[1], px[2], px[3] * share]
    }
    return [window.pieceOf('sepal', -to, -to, to, to, colourAt, 0, 0, { side: i < isStalk ? -1 : 1 })]
  })
}
function cutBall(ink, { ball, rim, flat }, { pad }) {
  const far = Math.ceil(rim + pad)
  const colourAt = (x, y) => {
    const px = window.pxAt(ink, ball[0] + x, ball[1] + y * flat)
    return [px[0], px[1], px[2], px[3] * Math.max(0, Math.min(1, rim + 0.5 - Math.hypot(x, y)))]
  }
  return window.pieceOf('ball', -far, -far, far, far, colourAt, 0, 0, {})
}
//
// One of the leaves, drawn down to the sheet's scale.
//
function cutLeaf(img, { rect, foot, off, side, isFront, within }, { scale, light }) {
  const canvas = window.newCanvas(Math.ceil(rect[2] * scale), Math.ceil(rect[3] * scale))
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  if (within) {
    ctx.beginPath()
    within.forEach(([x, y]) => ctx.lineTo((x - rect[0]) * scale, (y - rect[1]) * scale))
    ctx.clip()
  }
  ctx.drawImage(img, ...rect, 0, 0, rect[2] * scale, rect[3] * scale)
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = light
  ctx.drawImage(img, ...rect, 0, 0, rect[2] * scale, rect[3] * scale)
  return { kind: 'leaf', canvas, footX: foot[0] * scale, footY: foot[1] * scale, own: { off: off * scale, side, isFront } }
}
//
// A piece of what `colourAt` tells of a box round a point (0, 0), cropped to its paint.
//
function pieceOf(kind, x1, y1, x2, y2, colourAt, footX, footY, own) {
  const w = Math.round(x2 - x1)
  const h = Math.round(y2 - y1)
  const whole = new Uint8ClampedArray(w * h * 4)
  let [left, top, right, bottom] = [w, h, 0, 0]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = colourAt(x1 + x + 0.5, y1 + y + 0.5)
      whole.set(px, (y * w + x) * 4)
      if (px[3] < 6) continue
      left = Math.min(left, x)
      right = Math.max(right, x + 1)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y + 1)
    }
  }
  const canvas = window.newCanvas(right - left, bottom - top)
  canvas.getContext('2d').putImageData(new ImageData(whole, w, h), -left, -top)
  return { kind, canvas, footX: footX - x1 - left, footY: footY - y1 - top, own }
}
