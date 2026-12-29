//
// A long play on one level: the hero runs to and fro for MINUTES of the game's time
// (`node stay.mjs [scene] [minutes]`: the forest, 10), its clock hurried: frames follow one another without a wait,
// each FRAME_MS long for the game. MARKS times on the way what is alive is read, after a GC: the heap, the canvases, the
// pictures on the GPU, listeners, the engine's objects, the frame's time, and how long each list of the
// level's state is. What goes on growing after the first mark by about as much a mark is a leak, and the lists that grew name it.
// The sounds begun a second of play are counted, not weighed: a GC takes away just what they hold outside the heap till
// one comes by itself (a tab once grew to 9 GB by them). What hangs on timers of the browser goes at its own pace here.
//
import { CAVE, FOREST, keep, open, run, say, sleep } from '../../game-test/scripts/kit.mjs'
import { MB, SCENE_INST, mb, watchPage } from './hooks.mjs'
const scene = process.argv[2] ?? FOREST
const MINUTES = +(process.argv[3] ?? 10)
const MARKS = 5
const FRAME_MS = 1000 / 30
const LEG_MS = 5000
const JUMP_EVERY = 3
const HOUR = 60
const SETTLE = 2500
const POLL = 50
const LONGEST_LEG = 120000
const MOST_LISTS = 12
const KEYS = ['ArrowRight', 'ArrowLeft']
if (![CAVE, FOREST].includes(scene)) throw new Error(`stay.mjs ${FOREST} | ${CAVE} [minutes]`)
await run(async (page, errors) => {
  await open(page, scene)
  await sleep(SETTLE)
  const cdp = await page.createCDPSession()
  await cdp.send('Performance.enable')
  await page.evaluate(hurry, FRAME_MS)
  const marks = [await read(page, cdp)]
  say(`== ${scene}, ${MINUTES} minutes of play\n${line(marks[0])}`)
  const legs = Math.ceil(MINUTES * 60000 / MARKS / LEG_MS)
  for (let n = 0; n < MARKS; n++) {
    for (let leg = 0; leg < legs; leg++) await runLeg(page, leg)
    marks.push(await read(page, cdp))
    say(line(marks.at(-1)))
  }
  report(marks)
  errors.length && say(`errors: ${[...new Set(errors)].join(' | ')}`)
}, { before: watchPage, tries: 1 })
//
// One way, then the other, a jump now and then.
//
async function runLeg(page, leg) {
  const key = KEYS[leg % KEYS.length]
  const until = await page.evaluate(ms => window.__stay.now + ms, LEG_MS)
  await page.keyboard.down(key)
  leg % JUMP_EVERY === 0 && await page.keyboard.press('Space', { delay: POLL })
  await page.waitForFunction(until => window.__stay.now >= until, { timeout: LONGEST_LEG, polling: POLL }, until)
  await page.keyboard.up(key)
}
//
// The first mark is left out: by it the caches are full.
//
function report(marks) {
  const [first, last] = [marks[1], marks.at(-1)]
  const minutes = last.minute - first.minute
  const anHour = key => (last[key] - first[key]) / minutes * HOUR
  say(`an hour adds: heap ${mb(anHour('heap'))} MB, canvases ${mb(anHour('canvases'))} MB, pictures on the GPU ${mb(anHour('bytes'))} MB, listeners ${anHour('listeners').toFixed(0)}, objects ${anHour('objects').toFixed(0)}`)
  const sounds = (last.sounds - first.sounds) / minutes / 60
  say(`sounds begun a second of play: ${sounds.toFixed(1)}`)
  const place = `stay ${scene}`
  const numbers = [['heapHour', anHour('heap') / MB, 'МБ'], ['gpuHour', anHour('bytes') / MB, 'МБ'], ['objectsHour', anHour('objects'), ''], ['sounds', sounds, ''], ['frameLater', last.frame - first.frame, 'мс']]
  numbers.forEach(([name, value, unit]) => keep(place, name, value, unit))
  const sizes = marks.slice(1).map(({ lists }) => lists)
  const grown = Object.keys(sizes.at(-1)).map(path => ({ path, sizes: sizes.map(lists => lists[path] ?? 0) }))
    .filter(({ sizes }) => sizes.at(-1) > sizes[0] && sizes.every((size, i) => !i || size >= sizes[i - 1]))
    .sort((a, b) => b.sizes.at(-1) - b.sizes[0] - a.sizes.at(-1) + a.sizes[0]).slice(0, MOST_LISTS)
  say(`-- lists that only grew: ${grown.length || 'none'}`)
  grown.forEach(({ path, sizes }) => say(`   ${sizes.join(' → ')}  ${path}`))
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
  return { heap: of('JSHeapUsedSize'), listeners: of('JSEventListeners'), ...await page.evaluate(alive, SCENE_INST) }
}
function line({ minute, heap, listeners, objects, canvases, textures, bytes, frame }) {
  return `${minute.toFixed(1).padStart(5)} min  heap ${mb(heap)} MB, listeners ${listeners}, objects ${objects}, canvases ${mb(canvases)} MB, pictures on the GPU ${textures} (${mb(bytes)} MB), a frame ${frame.toFixed(2)} ms`
}
//
// In the page: the frames by a clock of our own from now on, and the sounds counted.
//
function hurry(frameMs) {
  const stay = window.__stay = { now: performance.now(), sounds: 0, spent: 0, frames: 0 }
  stay.from = stay.now
  let queue = new Map()
  let last = 0
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => {
    const due = queue
    queue = new Map()
    stay.now += frameMs
    const from = performance.now()
    due.forEach(fn => fn(stay.now))
    stay.spent += performance.now() - from
    stay.frames++
    port2.postMessage(null)
  }
  window.requestAnimationFrame = fn => {
    queue.set(--last, fn)
    return last
  }
  const cancel = window.cancelAnimationFrame.bind(window)
  window.cancelAnimationFrame = id => id < 0 ? queue.delete(id) : cancel(id)
  const { start } = AudioScheduledSourceNode.prototype
  for (const Source of [AudioScheduledSourceNode, AudioBufferSourceNode]) {
    const begin = Object.hasOwn(Source.prototype, 'start') ? Source.prototype.start : start
    Source.prototype.start = function (...args) {
      stay.sounds++
      return begin.apply(this, args)
    }
  }
  port2.postMessage(null)
}
//
// In the page: what is alive now. The level's lists are found by a walk over its state, the engine and the DOM left out;
// a list in every one of many things alike is summed under one name.
//
function alive(sceneInst) {
  const DEEPEST = 6
  const { __opt: opt, __stay: stay } = window
  const inst = window.eval(sceneInst)
  const seen = new Set([inst.k])
  const lists = {}
  walk(inst, '', 0)
  const pictures = [...opt.textures.values()]
  const frame = stay.frames ? stay.spent / stay.frames : 0
  Object.assign(stay, { spent: 0, frames: 0 })
  return {
    minute: (stay.now - stay.from) / 60000, sounds: stay.sounds, frame, lists, objects: inst.k.get('*', { recursive: true }).length,
    canvases: opt.canvasBytes(), textures: pictures.length, bytes: pictures.reduce((sum, t) => sum + t.w * t.h * 4, 0)
  }
  function walk(thing, path, depth) {
    if (!thing || typeof thing !== 'object' || seen.has(thing) || depth > DEEPEST) return
    seen.add(thing)
    if (ArrayBuffer.isView(thing) || thing instanceof EventTarget || thing instanceof WeakRef) return
    const isList = Array.isArray(thing) || thing instanceof Map || thing instanceof Set
    if (!isList) {
      Object.keys(thing).forEach(key => Object.getOwnPropertyDescriptor(thing, key).get || walk(thing[key], path ? `${path}.${key}` : key, depth + 1))
      return
    }
    lists[path] = (lists[path] ?? 0) + (thing.length ?? thing.size)
    thing.forEach(item => walk(item, `${path}[]`, depth + 1))
  }
}
