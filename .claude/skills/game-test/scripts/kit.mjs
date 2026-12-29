//
// Shared by the test scripts: a headless page of the game on a test server
// (serve.mjs), its first frame waited for, the hero put at a spot.
//
import fs from 'fs'
import os from 'os'
import path from 'path'
import puppeteer from 'puppeteer'
export const WORK_PORT = +(process.env.PORT || 3015)
export const BASE_PORT = +(process.env.BASE_PORT || 3016)
export const CAVE = 'lesson-cave.0'
export const FOREST = 'lesson-forest.0'
export const DESKTOP = { width: 1600, height: 900 }
export const PORTRAIT = { width: 402, height: 874, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
export const LANDSCAPE = { width: 874, height: 402, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
const WAIT = +(process.env.WAIT || 25000)
const TRIES = 3
const PARKED_Y = -10000
const ARGS = ['--use-angle=metal', '--mute-audio', '--autoplay-policy=no-user-gesture-required']
const OUT = process.env.OUT || path.join(os.tmpdir(), 'rootward-test')

/**
 * Runs a test on a fresh page (an empty profile: a cold load), again on
 * another one if the page hung (a headless one now and then does); the
 * browser is closed whatever happens.
 * @param {(page: Object, errors: Array<string>) => Promise<*>} test - The test
 * @param {Object} [opts]
 * @param {Object} [opts.view=DESKTOP] - Viewport
 * @param {Function} [opts.before] - Run in the page before its own scripts
 * @param {number} [opts.tries=TRIES] - How many pages may hang
 * @param {Array<string>} [opts.args=[]] - More of the browser's own flags
 * @returns {Promise<*>} What the test returned
 */
export async function run(test, { view = DESKTOP, before, tries = TRIES, args = [] } = {}) {
  for (let n = 1; ; n++) {
    const browser = await puppeteer.launch({ headless: true, args: [...ARGS, ...args], protocolTimeout: WAIT * 3 })
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      await page.setViewport(view)
      before && await page.evaluateOnNewDocument(before)
      return await test(page, errors)
    } catch (e) {
      if (n >= tries || e.name !== 'TimeoutError') throw e
      say(`the page hung, once more: ${e.message}`)
    } finally {
      browser.process()?.kill('SIGKILL')
    }
  }
}

/**
 * Opens a scene and waits till its loader is gone.
 * @param {Object} page - Page
 * @param {string} scene - Scene name ('ready', 'menu', CAVE, FOREST)
 * @param {number} [port=WORK_PORT] - Server
 * @param {number} [wait=WAIT] - How long to wait for it (ms)
 * @returns {Promise<number>} When the loader went, ms after the page began
 */
export async function open(page, scene, port = WORK_PORT, wait = WAIT) {
  await page.goto(`http://localhost:${port}/?scene=${scene}`, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__bar?.some(mark => mark[1] === 'hide'), { timeout: wait, polling: 50 })
  return page.evaluate(() => window.__bar.find(mark => mark[1] === 'hide')[0])
}

/**
 * Puts the cave's hero at a world point, let go of what he stood on (and out
 * of the hole he falls in by at the start), safe
 * from death for the rest of the test.
 * @param {Object} page - Page with the cave open
 * @param {number} x - World X
 * @param {number} y - World Y
 */
export function put(page, x, y) {
  return page.evaluate(async (x, y, PARKED_Y) => {
    const Hero = await import('/src/components/hero.js')
    const level = window.__cave
    const hero = level.heroInst.character
    Hero.letGoOfPlatform(level.heroInst)
    level.stepPlatform = null
    level.hangs = false
    level.fallsIn = false
    level.prevBottom = null
    level.step.pos = level.k.vec2(0, PARKED_Y)
    level.graceUntil = level.k.time() + 1e6
    hero.pos = level.k.vec2(x, y)
    hero.vel = level.k.vec2(0, 0)
  }, x, y, PARKED_Y)
}

/**
 * Takes a screenshot into the tests' folder (OUT).
 * @param {Object} page - Page
 * @param {string} name - File name without its extension
 * @returns {Promise<string>} Its path
 */
export async function shot(page, name) {
  const file = outFile(`${name}.png`)
  await page.screenshot({ path: file })
  return file
}
export function outFile(name) {
  fs.mkdirSync(OUT, { recursive: true })
  return path.join(OUT, name)
}

/**
 * Keeps a measured number for the before / after table (the optimize skill's stats.mjs sets STATS); without it does nothing.
 * @param {string} place - Scene, with the view after a space if there are several
 * @param {string} name - What was measured
 * @param {number} value - The number
 * @param {string} unit - Its unit
 * @param {string} [when] - 'before' or 'after' (STATS_WHEN)
 */
export function keep(place, name, value, unit, when = process.env.STATS_WHEN) {
  const { STATS, STATS_PART: part } = process.env
  STATS && fs.appendFileSync(STATS, `${JSON.stringify({ kind: 'measure', part, when, place, name, value, unit })}\n`)
}
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
export const say = text => process.stdout.write(`${text}\n`)
export const median = list => [...list].sort((a, b) => a - b)[list.length >> 1]
