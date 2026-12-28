//
// Where the page's time goes in a scene (the cave, else the one named): node
// profile.mjs cold | warm | play [scene] — the functions by their own time, then by all they call.
//
import { CAVE, WORK_PORT, open, run, say, sleep } from './kit.mjs'
const KEEP = 5000
const PLAY = 8000
const TOP = 35
//
// A page under the profiler hangs every other time: given up on soon, and
// tried more often.
//
const HANG = 12000
const TRIES = 6
const kind = process.argv[2] ?? 'cold'
const scene = process.argv[3] ?? CAVE
await run(async page => {
  kind === 'cold' || await open(page, scene)
  kind === 'cold' || await sleep(KEEP)
  kind === 'play' || await page.goto(`http://localhost:${WORK_PORT}/cursor.css`)
  const cdp = await page.createCDPSession()
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 })
  await cdp.send('Profiler.start')
  kind === 'play' ? await sleep(PLAY) : say(`loader gone at ${await open(page, scene, WORK_PORT, HANG)} ms (slower under the profiler)`)
  const { profile } = await soon(cdp.send('Profiler.stop'))
  report(profile)
}, { tries: TRIES })
//
// What it waits for, or a TimeoutError after HANG ms: run() tries again then.
//
function soon(promise) {
  const late = Object.assign(new Error('the profiler did not stop'), { name: 'TimeoutError' })
  return Promise.race([promise, sleep(HANG).then(() => Promise.reject(late))])
}
function report({ nodes, samples, timeDeltas }) {
  const byId = new Map(nodes.map(node => [node.id, node]))
  const parent = new Map(nodes.flatMap(node => (node.children ?? []).map(child => [child, node.id])))
  const own = new Map()
  const all = new Map()
  samples.forEach((id, i) => {
    const ms = timeDeltas[i] / 1000
    add(own, nameOf(byId.get(id)), ms)
    const seen = new Set()
    for (let at = id; at !== undefined; at = parent.get(at)) seen.add(nameOf(byId.get(at)))
    seen.forEach(name => add(all, name, ms))
  })
  say(`-- own ms\n${table(own)}\n-- with all they call\n${table(all)}`)
}
function add(map, name, ms) {
  map.set(name, (map.get(name) ?? 0) + ms)
}
function table(map) {
  return [...map].sort((a, b) => b[1] - a[1]).slice(0, TOP).map(([name, ms]) => `${ms.toFixed(1).padStart(9)}  ${name}`).join('\n')
}
function nameOf({ callFrame: { functionName, url, lineNumber } }) {
  return `${functionName || '(anonymous)'} ${url.split('/').pop().split('?')[0]}:${lineNumber + 1}`
}
