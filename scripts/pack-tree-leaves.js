import { readFileSync, writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer'
import { encodeAvif } from './avif.js'
import { layClose } from '../src/utils/lay-close.js'
//
// Cuts the leaves that come down in the forest out of the very pictures of its trees (assets/forest/left_tree.png, right_tree.png,
// bombs.png): a few whole ones of each tree, nothing of its neighbours left on them. Writes them close together on one sheet
// (assets/forest/compact/tree_leaves.webp and .avif) and where each lies into src/tree-leaf-kit.js.
//
//   npm run tree-leaves
//
// All numbers here are px of the paintings.
//
const SHEETS = { left: 'assets/forest/left_tree.png', right: 'assets/forest/right_tree.png', bombs: 'assets/forest/bombs.png' }
const OUT = 'assets/forest/compact/tree_leaves.webp'
const MODULE = 'src/tree-leaf-kit.js'
const SHEET_W = 160
const GAP = 3
const QUALITY = 0.95
const LOSSLESS = 1
const KB = 1024
//
// A leaf of the big trees lies on other, darker ones: it is all that is lighter than `over` round `at` within `box` [x1, y1, x2, y2]
// and hangs together with it, its edge softened by SOFT px. One of the bomb trees has a contour and hangs free: it is cut along `line`.
// `turn`: how it is turned on the sheet (degrees), its tip up.
//
const SOFT = 0.6
const LEAVES = [
  { tree: 'left', from: 'left', at: [383, 516], box: [366, 501, 400, 532], over: 128 },
  { tree: 'left', from: 'left', at: [339, 329], box: [320, 312, 360, 348], over: 152 },
  { tree: 'right', from: 'right', at: [526, 346], box: [512, 328, 543, 351], over: 178 },
  { tree: 'right', from: 'right', at: [494, 384], box: [486, 368, 515, 393], over: 178 },
  { tree: 'right', from: 'right', at: [430, 336], box: [418, 322, 447, 352], over: 138 },
  { tree: 'leaf', from: 'bombs', turn: 32, line: [[917, 378], [926, 380.5], [933, 386.5], [936.5, 394], [935.5, 401], [931.5, 405], [924.5, 403.5], [918.5, 399.5], [914.5, 393], [914.5, 385]] },
  { tree: 'leaf', from: 'bombs', turn: 105, line: [[895.5, 419.5], [901, 411], [907, 406.5], [914, 405.5], [920.5, 407.5], [924.5, 412], [924.5, 415.5], [921, 420.5], [914, 424.5], [906, 424.5], [900, 422]] },
  { tree: 'leaf', from: 'bombs', turn: -16, line: [[1047.5, 451], [1050.5, 458], [1050.5, 466], [1046.5, 473], [1040.5, 477], [1034, 471.5], [1032.5, 463], [1035.5, 456], [1041, 453.5]] },
  { tree: 'petal', from: 'bombs', turn: 0, line: [[214.5, 106.5], [218.8, 113.5], [221.5, 122], [221, 131], [216.5, 138.5], [212.3, 136.5], [208.6, 130], [208.2, 121], [210.5, 113.5]] },
  { tree: 'petal', from: 'bombs', turn: 70, line: [[255, 203], [261, 200.3], [268, 199.6], [275.5, 202.8], [280.5, 207.5], [279.5, 213], [273, 213.5], [264.5, 211.5], [259, 207.5]] },
  { tree: 'petal', from: 'bombs', turn: -5, line: [[305, 162.5], [311.8, 172], [311.5, 181], [308, 190], [302, 196], [296.5, 188.5], [294.6, 179], [297, 170.5]] }
]

const browser = await puppeteer.launch({ headless: true })
const page = await browser.newPage()
await page.evaluate(`Object.assign(window, { ${[newCanvas, cutLight, cutLine, trimmed].map(one => one.name).join(', ')} })\n${[newCanvas, cutLight, cutLine, trimmed].map(String).join('\n')}`)
const urls = Object.fromEntries(Object.entries(SHEETS).map(([name, file]) => [name, `data:image/png;base64,${readFileSync(file).toString('base64')}`]))
const cuts = await page.evaluate(cutAll, { urls, leaves: LEAVES, soft: SOFT })
const boxes = cuts.map(({ w, h }) => ({ w: w + GAP * 2, h: h + GAP * 2 }))
const size = layClose(boxes, SHEET_W)
const cells = cuts.map((cut, i) => ({ tree: LEAVES[i].tree, x: boxes[i].x + GAP, y: boxes[i].y + GAP, w: cut.w, h: cut.h }))
const made = await page.evaluate(paintSheet, { places: cells, size, quality: QUALITY, lossless: LOSSLESS })
await browser.close()
writeFileSync(OUT, Buffer.from(made.data, 'base64'))
const [avif] = encodeAvif([{ url: OUT, data: made.whole, fine: true }])
writeFileSync(MODULE, moduleOf(cells, size))
process.stdout.write(`${cells.length} leaves on ${size.w}x${size.h}: ${Math.round(made.data.length * 3 / 4 / KB)}K, avif ${Math.round(avif / KB)}K\n`)
function moduleOf(leaves, { w, h }) {
  const trees = [...new Set(leaves.map(({ tree }) => tree))]
  const listOf = tree => leaves.filter(leaf => leaf.tree === tree).map(leaf => `{ x: ${leaf.x}, y: ${leaf.y}, w: ${leaf.w}, h: ${leaf.h} }`).join(', ')
  return [
    '//',
    '// Where each leaf cut out of the trees\' pictures lies on its sheet (assets/forest/compact/tree_leaves.webp), px: those of the left',
    '// big tree, of the right one, the bomb trees\' leaves and their petals, each with its tip up.',
    '//',
    '// Written by scripts/pack-tree-leaves.js (npm run tree-leaves): never by hand.',
    '//',
    'export const TREE_LEAF_KIT = {',
    `  w: ${w},`,
    `  h: ${h},`,
    trees.map(tree => `  ${tree}: [${listOf(tree)}]`).join(',\n'),
    '}',
    ''
  ].join('\n')
}
//
// In the page, all below: the leaves' canvases wait in window.cuts.
//
async function cutAll({ urls, leaves, soft }) {
  const images = {}
  for (const [name, url] of Object.entries(urls)) images[name] = await createImageBitmap(await (await fetch(url)).blob())
  window.cuts = leaves.map(leaf => window.trimmed(leaf.line ? window.cutLine(images[leaf.from], leaf) : window.cutLight(images[leaf.from], leaf, soft)))
  return window.cuts.map(({ width, height }) => ({ w: width, h: height }))
}
//
// What is lighter than `over` and hangs together with the point `at`.
//
function cutLight(img, { at, box: [x1, y1, x2, y2], over }, soft) {
  const [w, h] = [x2 - x1, y2 - y1]
  const canvas = window.newCanvas(w, h)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, -x1, -y1)
  const { data } = ctx.getImageData(0, 0, w, h)
  const mask = new ImageData(w, h)
  const left = [[at[0] - x1, at[1] - y1]]
  while (left.length) {
    const [x, y] = left.pop()
    const i = (y * w + x) * 4
    if (x < 0 || y < 0 || x >= w || y >= h || mask.data[i + 3] || data[i] * 0.5 + data[i + 1] * 0.45 + data[i + 2] * 0.05 <= over) continue
    mask.data[i + 3] = 255
    left.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  const stencil = window.newCanvas(w, h)
  stencil.getContext('2d').putImageData(mask, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.filter = `blur(${soft}px)`
  ctx.drawImage(stencil, 0, 0)
  return canvas
}
function cutLine(img, { line, turn }) {
  const middle = [0, 1].map(axis => line.reduce((sum, point) => sum + point[axis], 0) / line.length)
  const room = Math.ceil(Math.max(...line.map(([x, y]) => Math.hypot(x - middle[0], y - middle[1])))) + 2
  const canvas = window.newCanvas(room * 2, room * 2)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(room, room)
  ctx.rotate(turn * Math.PI / 180)
  ctx.translate(-middle[0], -middle[1])
  ctx.beginPath()
  line.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(img, 0, 0)
  return canvas
}
//
// Without the empty rows and columns round it.
//
function trimmed(canvas) {
  const { width, height } = canvas
  const { data } = canvas.getContext('2d').getImageData(0, 0, width, height)
  let [x1, y1, x2, y2] = [width, height, 0, 0]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 8) continue
      x1 = Math.min(x1, x)
      y1 = Math.min(y1, y)
      x2 = Math.max(x2, x + 1)
      y2 = Math.max(y2, y + 1)
    }
  }
  const own = window.newCanvas(x2 - x1, y2 - y1)
  own.getContext('2d').drawImage(canvas, -x1, -y1)
  return own
}
function paintSheet({ places, size, quality, lossless }) {
  const sheet = window.newCanvas(size.w, size.h)
  const ctx = sheet.getContext('2d')
  window.cuts.forEach((canvas, i) => ctx.drawImage(canvas, places[i].x, places[i].y))
  return { data: sheet.toDataURL('image/webp', quality).split(',')[1], whole: sheet.toDataURL('image/webp', lossless).split(',')[1] }
}
function newCanvas(width, height) {
  return Object.assign(document.createElement('canvas'), { width, height })
}
