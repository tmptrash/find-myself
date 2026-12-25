import { writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer'
import { createServer } from 'vite'
import { encodeAvif } from './avif.js'
//
// Paints the forest's glimpse of the cave with the game's own code
// (src/sections/cave/utils/cave-peek-picture.js) into what the game loads:
// assets/cave0/compact/peek.webp with its AVIF, and where the hero lands in it
// (src/cave-peek-start.js). Painted by the game itself it took half of the
// forest's first loading.
//
//   npm run cave-peek
//
// To be run again whenever the cave's start changes its look or its shape:
// soil, moss, background, lake, lantern, layout.
//
const PICTURE = 'assets/cave0/compact/peek.webp'
const MODULE = 'src/cave-peek-start.js'
const PAINTER = '/src/sections/cave/utils/cave-peek-picture.js'
const BLANK = '/cave-peek-blank'
const QUALITY = 0.92
const LOSSLESS = 1
const KB = 1024
const PAINT_MS = 120000

const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false }, plugins: [blankPage()] })
await server.listen()
const browser = await puppeteer.launch({ headless: true, protocolTimeout: PAINT_MS })
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0].replace(/\/$/, '') + BLANK)
  const made = await page.evaluate(paintInPage, PAINTER, QUALITY, LOSSLESS)
  const data = Buffer.from(made.data, 'base64')
  writeFileSync(PICTURE, data)
  const [avif] = encodeAvif([{ url: PICTURE, data: made.whole, fine: false }])
  writeFileSync(MODULE, startModule(made.start))
  process.stdout.write(`${PICTURE} ${made.w}x${made.h} ${Math.round(data.length / KB)}K, avif ${Math.round(avif / KB)}K\n`)
} finally {
  await browser.close()
  await server.close()
}
//
// A page with nothing on it, to run the painter in.
//
function blankPage() {
  return {
    name: 'cave-peek-blank',
    configureServer(dev) {
      dev.middlewares.use(BLANK, serveBlank)
    }
  }
}
function serveBlank(request, response) {
  response.setHeader('Content-Type', 'text/html')
  response.end('<!doctype html>')
}
//
// In the page: the picture painted, as base64 of a WebP and of one without
// losses (for the AVIF).
//
async function paintInPage(painter, quality, lossless) {
  const { canvas, start } = await (await import(painter)).paint()
  const packed = []
  for (const q of [quality, lossless]) {
    const blob = await new Promise(done => canvas.toBlob(done, 'image/webp', q))
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let text = ''
    for (let i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i])
    packed.push(btoa(text))
  }
  return { data: packed[0], whole: packed[1], w: canvas.width, h: canvas.height, start }
}
function startModule({ x, y }) {
  return `//
// Where the hero lands in the forest's glimpse of the cave (cave coordinates):
// standing on the cave's start. Written by scripts/pack-cave-peek.js (npm run
// cave-peek): never by hand.
//
export const CAVE_PEEK_START = { x: ${x}, y: ${y} }
`
}
