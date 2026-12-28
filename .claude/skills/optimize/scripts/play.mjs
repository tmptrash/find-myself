//
// The game played for a minute by its own keys, each step ok or FAIL:
// the ready screen left for the menu, a level opened from the menu, the hero runs, jumps, dies and is back,
// goes out to the menu; then the cave, the same way. Ends with 1 if
// anything failed. Beside smoke.mjs, which only opens the scenes.
//
import { CAVE, open, run, say, shot, sleep } from '../../game-test/scripts/kit.mjs'
import { watchPage } from './hooks.mjs'
const STEP = 25000
const POLL = 100
const RUN_MS = 900
const LEAST_RUN = 60
const LEAST_JUMP = 30
const ANTHILL_UP = 90
let failed = 0
await Promise.all([run(forest, { before: watchPage }), run(cave, { before: watchPage })])
process.exit(failed ? 1 : 0)
async function forest(page, errors) {
  await open(page, 'ready')
  await step('ready: a key opens the menu', async () => {
    await pressTill(page, 'Enter', () => window.__menu)
  })
  await sleep(1500)
  await step('menu: the level chosen opens', async () => {
    await pressTill(page, 'Space', () => window.__forest?.heroInst?.character)
  })
  await sleep(2500)
  await runs(page, '__forest', 'forest')
  await step('forest: the hero dies on the anthill and is back', async () => {
    await page.evaluate(up => {
      const { anthill, heroInst, floorY } = window.__forest
      window.__died = heroInst.character
      heroInst.character.pos.x = anthill.x
      heroInst.character.pos.y = floorY - up
    }, ANTHILL_UP)
    await page.waitForFunction(() => {
      const now = window.__forest.heroInst?.character
      return now && now !== window.__died && now.exists()
    }, { timeout: STEP, polling: POLL })
  })
  await leaves(page, 'forest')
  noErrors('forest', errors)
}
async function cave(page, errors) {
  await open(page, CAVE)
  await sleep(1000)
  await page.keyboard.press('Space')
  await sleep(2500)
  await runs(page, '__cave', 'cave')
  await leaves(page, 'cave')
  noErrors('cave', errors)
}
//
// He runs one way or the other (a wall may stand on one side), and jumps.
//
async function runs(page, inst, name) {
  await step(`${name}: the hero runs`, async () => {
    const from = await where(page, inst)
    let far = 0
    for (const key of ['ArrowRight', 'ArrowLeft']) {
      await page.keyboard.down(key)
      await sleep(RUN_MS)
      far = Math.max(far, Math.abs((await where(page, inst)).x - from.x))
      await page.keyboard.up(key)
    }
    if (far < LEAST_RUN) throw new Error(`${far.toFixed(0)} px in ${RUN_MS} ms`)
  })
  await sleep(700)
  await step(`${name}: the hero jumps`, async () => {
    const { y } = await where(page, inst)
    await page.keyboard.down('Space')
    let high = 0
    for (let i = 0; i < 12; i++) {
      await sleep(40)
      high = Math.max(high, y - (await where(page, inst)).y)
    }
    await page.keyboard.up('Space')
    if (high < LEAST_JUMP) throw new Error(`${high.toFixed(0)} px up`)
  })
  await sleep(700)
  say(`      ${await shot(page, `play-${name}`)}`)
}
function leaves(page, name) {
  return step(`${name}: Escape opens the menu`, async () => {
    await page.evaluate(() => (window.__menu = null))
    await pressTill(page, 'Escape', () => window.__menu)
    await sleep(1500)
  })
}
function where(page, inst) {
  return page.evaluate(inst => ({ x: window[inst].heroInst.character.pos.x, y: window[inst].heroInst.character.pos.y }), inst)
}
//
// A key pressed again and again till it has done what it is to do: a scene takes none while it is coming in.
//
async function pressTill(page, key, isDone) {
  const until = Date.now() + STEP
  while (Date.now() < until) {
    await page.keyboard.press(key)
    const isThere = await page.waitForFunction(isDone, { timeout: 3000, polling: POLL }).catch(() => null)
    if (isThere) return
  }
  throw new Error(`${key} did nothing for ${STEP} ms`)
}
function noErrors(name, errors) {
  errors.length ? fail(`${name}: errors`, errors.join(' | ')) : say(`ok    ${name}: no errors`)
}
async function step(name, does) {
  await does().then(() => say(`ok    ${name}`), e => fail(name, e.message))
}
function fail(name, what) {
  failed++
  say(`FAIL  ${name}: ${what}`)
}
