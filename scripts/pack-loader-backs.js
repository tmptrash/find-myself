import { writeFileSync } from 'node:fs'
import puppeteer from 'puppeteer'
import { createServer } from 'vite'
import { encodeAvif } from './avif.js'
//
// Makes the ready backdrops of the levels' loaders (BACKDROP_STILLS in
// src/utils/boot-loader.js) with the game itself: the menu is opened on each
// level and left for it, and the frame it hands its loader — the level's
// backdrop, darkened and softened — is written as
// assets/{forest,cave0}/compact/loader_back.webp with its AVIF.
//
//   npm run loader-backs
//
// To be run again whenever a level's backdrop in the menu changes its look.
//
const LEVELS = [
  { lesson: 'lesson-forest.0', url: 'assets/forest/compact/loader_back.webp' },
  { lesson: 'lesson-cave.0', url: 'assets/cave0/compact/loader_back.webp' }
]
const PROGRESS_KEY = 'rootward'
const MENU = '?scene=menu'
const ENTER_KEY = 'Space'
const VIEW = { width: 1600, height: 900 }
//
// The picture's width: it is blurred, so no more of it could be seen.
//
const WIDTH = 960
const QUALITY = 0.8
const LOSSLESS = 1
const KB = 1024
const WAIT_MS = 90000
const POLL_MS = 50
//
// The menu fades in, then its backdrop lives a moment (ms).
//
const SETTLE_MS = 4000

const server = await createServer({ logLevel: 'error', server: { port: 0, hmr: false } })
await server.listen()
const browser = await puppeteer.launch({ headless: true, args: ['--use-angle=metal', '--mute-audio'], protocolTimeout: WAIT_MS })
try {
  for (const level of LEVELS) await pack(level)
} finally {
  await browser.close()
  await server.close()
}
//
// One level's backdrop, taken in a page of its own.
//
async function pack({ lesson, url }) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  await page.setViewport(VIEW)
  await page.evaluateOnNewDocument(keepProgress, PROGRESS_KEY, lesson)
  await page.goto(server.resolvedUrls.local[0] + MENU, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(isLoaderGone, { timeout: WAIT_MS, polling: POLL_MS })
  await new Promise(done => setTimeout(done, SETTLE_MS))
  await page.keyboard.press(ENTER_KEY)
  await page.waitForFunction(hasMenuFrame, { timeout: WAIT_MS, polling: POLL_MS })
  const made = await page.evaluate(packInPage, WIDTH, QUALITY, LOSSLESS)
  await context.close()
  const data = Buffer.from(made.data, 'base64')
  writeFileSync(url, data)
  const [avif] = encodeAvif([{ url, data: made.whole, fine: false }])
  process.stdout.write(`${url} ${made.w}x${made.h} ${Math.round(data.length / KB)}K, avif ${Math.round(avif / KB)}K\n`)
}
//
// In the page, before its own scripts: a player who has reached every level
// and played this one last.
//
function keepProgress(key, lastLesson) {
  localStorage.setItem(key, JSON.stringify({ sounds: {}, lastLesson, forest: { reached: true, completed: true }, cave: { reached: true } }))
}
function isLoaderGone() {
  return document.getElementById('loader')?.style.display === 'none'
}
//
// In the page: the loader is up on the frame the menu gave it (a data URL,
// never a ready picture made here before).
//
function hasMenuFrame() {
  const loader = document.getElementById('loader')
  return loader.style.display === 'flex' && loader.style.backgroundImage.includes('url("data:')
}
//
// In the page: that frame scaled down, as base64 of a WebP and of one without
// losses (for the AVIF).
//
async function packInPage(width, quality, lossless) {
  const img = new Image()
  img.src = document.getElementById('loader').style.backgroundImage.match(/url\("(.*)"\)/)[1]
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round(width * img.height / img.width)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const [data, whole] = [quality, lossless].map(q => canvas.toDataURL('image/webp', q).split(',')[1])
  return { data, whole, w: canvas.width, h: canvas.height }
}
