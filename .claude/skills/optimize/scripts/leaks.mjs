//
// What stays in memory after a scene is left: one page goes round menu,
// forest, menu, cave, menu ROUNDS times (3; `node leaks.mjs 5`), and what is
// alive in the menu is read after every round, a GC before it: the heap, the page's listeners and
// nodes, the canvases, the pictures on the GPU. The first round fills
// caches; what goes on growing after it by about as much a round is a leak.
//
import { CAVE, FOREST, keep, open, run, say, sleep } from '../../game-test/scripts/kit.mjs'
import { MB, mb, watchPage } from './hooks.mjs'
const ROUNDS = +(process.argv[2] ?? 3)
const ROUTE = [FOREST, 'menu', CAVE, 'menu']
const STAY = 2500
const TRIP = 60000
await run(async (page, errors) => {
  await open(page, 'menu')
  await sleep(STAY)
  const cdp = await page.createCDPSession()
  await cdp.send('Performance.enable')
  const marks = [await read(page, cdp)]
  say(line('at first', marks[0]))
  for (let n = 1; n <= ROUNDS; n++) {
    for (const scene of ROUTE) await go(page, scene)
    marks.push(await read(page, cdp))
    say(line(`round ${n}`, marks[n]))
  }
  const [was, now] = marks.slice(-2)
  say(line('the last round added', Object.fromEntries(Object.keys(now).map(key => [key, now[key] - was[key]]))))
  const numbers = [['heap', now.heap / MB, 'МБ'], ['canvases', now.canvases / MB, 'МБ'], ['gpu', now.bytes / MB, 'МБ'], ['listeners', now.listeners, ''], ['heapGrowth', growth(marks, 'heap') / MB, 'МБ'], ['gpuGrowth', growth(marks, 'bytes') / MB, 'МБ']]
  numbers.forEach(([name, value, unit]) => keep('trips', name, value, unit))
  errors.length && say(`errors: ${errors.join(' | ')}`)
}, { before: watchPage, tries: 1 })
//
// By how much a round it grew, the first one (it fills caches) left out: one round alone differs from the next by a MB or two.
//
function growth(marks, key) {
  return marks.length < 3 ? 0 : (marks.at(-1)[key] - marks[1][key]) / (marks.length - 2)
}
async function go(page, scene) {
  await page.evaluate(async scene => {
    const { goAfterPreparingAssets } = await import('/src/utils/lesson-assets.js')
    const { getActiveEngine } = await import('/src/utils/engine-switch.js')
    const BootLoader = await import('/src/utils/boot-loader.js')
    await goAfterPreparingAssets(getActiveEngine(), scene)
    BootLoader.hideLoader()
  }, scene, { timeout: TRIP })
  await sleep(STAY)
}
//
// Collected twice: what the first round of it lets go of holds more.
//
async function read(page, cdp) {
  for (let i = 0; i < 2; i++) {
    await cdp.send('HeapProfiler.collectGarbage')
    await sleep(300)
  }
  const { metrics } = await cdp.send('Performance.getMetrics')
  const of = name => metrics.find(metric => metric.name === name).value
  const { canvases, textures, bytes } = await page.evaluate(() => {
    const all = [...window.__opt.textures.values()]
    return { canvases: window.__opt.canvasBytes(), textures: all.length, bytes: all.reduce((sum, t) => sum + t.w * t.h * 4, 0) }
  })
  return { heap: of('JSHeapUsedSize'), listeners: of('JSEventListeners'), nodes: of('Nodes'), canvases, textures, bytes }
}
function line(name, { heap, listeners, nodes, canvases, textures, bytes }) {
  return `${name.padEnd(21)} heap ${mb(heap)} MB, listeners ${listeners}, nodes ${nodes}, canvases ${mb(canvases)} MB, pictures on the GPU ${textures} (${mb(bytes)} MB)`
}
