//
// Screenshots of the cave round given world points by a camera of its own
// (the hero stays at his start): node look.mjs name,x,y [name,x,y …] — of
// the working tree, and of the last commit with BOTH=1.
//
import { BASE_PORT, CAVE, DESKTOP, WORK_PORT, open, run, say, shot, sleep } from './kit.mjs'
const SETTLE = 700
const spots = process.argv.slice(2).map(arg => arg.split(',')).map(([name, x, y]) => ({ name, x: +x, y: +y }))
const ports = process.env.BOTH ? [BASE_PORT, WORK_PORT] : [WORK_PORT]
await Promise.all(ports.map(port => run(async (page, errors) => {
  await open(page, CAVE, port)
  await page.evaluate(freeCamera, DESKTOP)
  for (const { name, x, y } of spots) {
    await page.evaluate((x, y) => (window.__at = { x, y }), x, y)
    await sleep(SETTLE)
    say(await shot(page, `${name}-${port === BASE_PORT ? 'base' : 'work'}`))
  }
  errors.length && say(`errors: ${errors.join(' | ')}`)
})))
//
// In the page: the camera and the rect the level draws held at window.__at.
//
function freeCamera({ width, height }) {
  const { k, drawView } = window.__cave
  const move = k.setCamPos.bind(k)
  k.setCamPos = (...args) => (window.__at ? move(window.__at.x, window.__at.y) : move(...args))
  const own = { ...drawView }
  const sides = { left: ['x', -width / 2], right: ['x', width / 2], top: ['y', -height / 2], bottom: ['y', height / 2] }
  Object.entries(sides).forEach(([side, [axis, off]]) => Object.defineProperty(drawView, side, {
    get: () => (window.__at ? window.__at[axis] + off : own[side]),
    set: v => (own[side] = v)
  }))
}
