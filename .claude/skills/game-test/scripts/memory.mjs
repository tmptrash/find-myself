//
// The 2D canvases alive through a cold load of a scene on an emulated phone
// — their peak, and what is left after a GC — and the heap. The scene as
// the argument (the cave by default); the last commit's beside it where its
// server runs.
//
import { BASE_PORT, CAVE, PORTRAIT, WORK_PORT, keep, open, run, say, sleep } from './kit.mjs'
const SETTLE = 4000
const MB = 1048576
const scene = process.argv[2] ?? CAVE
for (const port of [BASE_PORT, WORK_PORT]) await measure(port).catch(e => say(`${port}: ${e.message}`))
async function measure(port) {
  await run(async page => {
    await open(page, scene, port)
    await sleep(SETTLE)
    const peak = await page.evaluate(() => window.__peak)
    const cdp = await page.createCDPSession()
    await cdp.send('HeapProfiler.collectGarbage')
    await sleep(300)
    const left = await page.evaluate(() => window.__canvases())
    const { usedSize } = await cdp.send('Runtime.getHeapUsage')
    keep(scene, 'peak', peak / MB, 'МБ', port === BASE_PORT ? 'before' : 'after')
    say(`${port === BASE_PORT ? 'base' : 'work'}  ${scene}: canvases peak ${mb(peak)} MB, after GC ${mb(left)} MB, heap ${mb(usedSize)} MB`)
  }, { view: PORTRAIT, before: countCanvases })
}
function mb(bytes) {
  return Math.round(bytes / MB)
}
//
// In the page: every canvas made is kept by a weak reference, their sizes
// summed every 100 ms and as pixels are read (a bake is one long task).
//
function countCanvases() {
  const made = []
  const create = document.createElement.bind(document)
  document.createElement = (tag, ...rest) => {
    const el = create(tag, ...rest)
    String(tag).toLowerCase() === 'canvas' && made.push(new WeakRef(el))
    return el
  }
  window.__peak = 0
  window.__canvases = () => made.reduce((sum, ref) => sum + (ref.deref()?.width ?? 0) * (ref.deref()?.height ?? 0) * 4, 0)
  const sample = () => (window.__peak = Math.max(window.__peak, window.__canvases()))
  const read = CanvasRenderingContext2D.prototype.getImageData
  let last = 0
  CanvasRenderingContext2D.prototype.getImageData = function (...args) {
    performance.now() - last > 40 && (last = performance.now(), sample())
    return read.apply(this, args)
  }
  setInterval(sample, 100)
}
