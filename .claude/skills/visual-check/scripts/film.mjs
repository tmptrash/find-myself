import fs from 'node:fs'
import { outFile, say } from '../../game-test/scripts/kit.mjs'
const COLUMNS = 3
const SHEET_W = 1620
const WAIT = 60000

/**
 * Takes a series of pictures of one place of the world, by the game's own time, and lays them on one sheet, each with its time.
 * @param {Object} page - Page with a scene open (kit.mjs: open)
 * @param {string} name - The sheet's file name without its extension
 * @param {Object} opts
 * @param {() => ({x: number, y: number})} [opts.at] - Run in the page before each picture: the world point in its middle (none: the whole screen)
 * @param {{w: number, h: number}} [opts.size] - How much of the screen round it (CSS px)
 * @param {Array<number>} [opts.times=[0]] - When, s of the game's time from the start
 * @param {() => void} [opts.start] - Run in the page at the start: brings about what is looked at
 * @param {number} [opts.slow=1] - The game's pace meanwhile
 * @returns {Promise<string>} The sheet's path
 */
export async function film(page, name, { at, size = { w: 480, h: 300 }, times = [0], start, slow = 1 }) {
  await page.evaluate(wind, slow)
  start && await page.evaluate(start)
  const shots = []
  for (const time of times) {
    await page.waitForFunction(time => window.__filmed >= time, { polling: 'raf', timeout: WAIT }, time)
    const clip = at && await page.evaluate(boxRound, await page.evaluate(at), size)
    clip?.isOff && say(`${name}: at ${time} s the place is off the screen, the picture shows another one`)
    shots.push({ time, src: `data:image/png;base64,${await page.screenshot({ encoding: 'base64', ...(clip && { clip: clip.box }) })}` })
  }
  const file = outFile(`${name}.png`)
  fs.writeFileSync(file, await sheetOf(page.browser(), shots))
  say(file)
  return file
}
//
// In the page: the series' clock set to 0, the game's pace.
//
function wind(slow) {
  const { k } = window.__forest ?? window.__cave ?? window.__menu ?? window.__ready
  window.__filmed === undefined && k.onUpdate(() => (window.__filmed += k.dt()))
  window.__filmed = 0
  k.debug.timeScale = slow
}
//
// In the page: the box of the screen round a world point, kept on the screen.
//
function boxRound({ x, y }, { w, h }) {
  const { k } = window.__forest ?? window.__cave ?? window.__menu ?? window.__ready
  const css = window.innerHeight / k.height()
  const mid = k.toScreen(k.vec2(x, y))
  const width = Math.min(w, window.innerWidth)
  const height = Math.min(h, window.innerHeight)
  const keep = (from, long, all) => Math.max(0, Math.min(all - long, from))
  const isOff = mid.x < 0 || mid.y < 0 || mid.x > k.width() || mid.y > k.height()
  return { isOff, box: { x: keep(mid.x * css - width / 2, width, window.innerWidth), y: keep(mid.y * css - height / 2, height, window.innerHeight), width, height } }
}
async function sheetOf(browser, shots) {
  const page = await browser.newPage()
  await page.setViewport({ width: SHEET_W, height: 600 })
  const columns = Math.min(COLUMNS, shots.length)
  const cells = shots.map(({ time, src }) => `<figure><img src="${src}"><figcaption>${time} s</figcaption></figure>`).join('')
  await page.setContent(`<style>body{margin:0;background:#f0f;display:grid;gap:6px;grid-template-columns:repeat(${columns},1fr)}figure{margin:0;position:relative}img{width:100%;display:block}figcaption{position:absolute;left:0;top:0;padding:2px 6px;background:#000;color:#fff;font:16px sans-serif}</style>${cells}`)
  const sheet = await page.screenshot({ fullPage: true })
  await page.close()
  return sheet
}
