//
// What a frame of a scene costs, and what of it is for nothing:
//   node frame.mjs [ready|menu|lesson-forest.0|lesson-cave.0] [portrait|landscape]
// The page's time a frame, the draw calls, the heap's growth and what it holds after a GC; the pieces drawn off the screen, those
// drawn unseen (no opacity) and how many times over the screen is painted, each
// with the code that draws it; the pictures on the GPU, the biggest of them,
// the emptiest, and those not drawn once meanwhile.
// In a level the hero runs to and fro, so that the camera moves.
//
import { DESKTOP, FOREST, LANDSCAPE, PORTRAIT, keep, median, open, run, say, sleep } from '../../game-test/scripts/kit.mjs'
import { MB, SCENE_INST, mb, watchPage } from './hooks.mjs'
const SETTLE = 3500
const PLAIN_SEC = 6
const LOOK_SEC = 8
const LEG = 1500
const TOP = 12
const VIEWS = { desktop: DESKTOP, portrait: PORTRAIT, landscape: LANDSCAPE }
const P95 = 0.95
const EMPTY_FROM = 0.6
const EMPTY_BYTES = 1e6
const scene = process.argv[2] ?? FOREST
const view = process.argv[3] ?? 'desktop'
const isLevel = scene.startsWith('lesson-')
await run(async (page, errors) => {
  await open(page, scene)
  await sleep(SETTLE)
  await page.evaluate(startPlain)
  await play(page, PLAIN_SEC)
  const plain = await page.evaluate(endPlain)
  plain.heap = await heldHeap(page)
  await page.evaluate(nameTextures, SCENE_INST)
  await page.evaluate(startLook, SCENE_INST)
  await play(page, LOOK_SEC)
  const look = await page.evaluate(endLook)
  report(plain, look)
  errors.length && say(`errors: ${errors.join(' | ')}`)
}, { view: VIEWS[view], before: watchPage })
async function play(page, sec) {
  const until = Date.now() + sec * 1000
  for (let key = 'ArrowRight'; Date.now() < until; key = key === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight') {
    isLevel && await page.keyboard.down(key)
    await sleep(LEG)
    isLevel && await page.keyboard.up(key)
  }
}
//
// The heap after a GC (twice: what the first round of it lets go of holds more).
//
async function heldHeap(page) {
  const cdp = await page.createCDPSession()
  await cdp.send('HeapProfiler.collectGarbage')
  await cdp.send('HeapProfiler.collectGarbage')
  const { usedSize } = await cdp.send('Runtime.getHeapUsage')
  await cdp.detach()
  return usedSize
}
function report({ frames, draws, grown, sec, heap }, { n, pushes, triangles, off, clear, over, by, textures }) {
  const sorted = [...frames].sort((a, b) => a - b)
  say(`== ${scene}`)
  say(`the page's time a frame: ${median(frames).toFixed(2)} ms, one in twenty over ${sorted[Math.floor(sorted.length * P95)].toFixed(2)}; draw calls ${(draws / frames.length).toFixed(0)}; the heap grows ${(grown / sec / 1e6).toFixed(1)} MB a second and holds ${mb(heap)} MB`)
  say(`drawn a frame: ${avg(pushes)} pieces, ${avg(triangles)} triangles; off the screen ${avg(off)} pieces, with no opacity ${avg(clear)}; the screen is painted ${(over / n).toFixed(1)} times over`)
  table('off the screen (pieces a frame)', 'off', q => (q / n).toFixed(1))
  table('with no opacity (pieces a frame)', 'clear', q => (q / n).toFixed(1))
  table('painting the most (screens a frame)', 'area', q => (q / n).toFixed(2))
  table('the most triangles a frame', 'triangles', q => (q / n).toFixed(0))
  const bytes = list => list.reduce((sum, t) => sum + t.w * t.h * 4, 0)
  const idle = textures.filter(t => !t.binds)
  const empty = textures.filter(t => t.empty >= EMPTY_FROM && t.w * t.h * 4 > EMPTY_BYTES)
  say(`-- pictures on the GPU: ${textures.length}, ${mb(bytes(textures))} MB; not drawn meanwhile ${idle.length}, ${mb(bytes(idle))} MB`)
  say(`   made from: ${Object.entries(Object.groupBy(textures, t => t.kind)).map(([kind, list]) => `${kind} ${list.length} (${mb(bytes(list))} MB)`).join(', ')}`)
  const place = `${scene} ${view}`
  const numbers = [
    ['frame', median(frames), 'мс'], ['p95', sorted[Math.floor(sorted.length * P95)], 'мс'], ['draws', draws / frames.length, ''], ['garbage', grown / sec / MB, 'МБ'], ['heap', heap / MB, 'МБ'],
    ['pieces', pushes / n, ''], ['triangles', triangles / n, ''], ['off', off / n, ''], ['clear', clear / n, ''], ['over', over / n, ''],
    ['textures', textures.length, ''], ['gpu', bytes(textures) / MB, 'МБ'], ['idle', bytes(idle) / MB, 'МБ']
  ]
  numbers.forEach(([name, value, unit]) => keep(place, name, value, unit))
  list('the biggest', textures)
  list('not drawn meanwhile', idle)
  list('mostly empty', empty)
  function avg(q) {
    return (q / n).toFixed(0)
  }
  function table(title, key, shown) {
    const rows = Object.entries(by).filter(([, row]) => row[key] / n > 0.05).sort((a, b) => b[1][key] - a[1][key]).slice(0, TOP)
    rows.length && say(`-- ${title}\n${rows.map(([who, row]) => `${shown(row[key]).padStart(9)}  ${who}`).join('\n')}`)
  }
}
function list(title, textures) {
  const rows = [...textures].sort((a, b) => b.w * b.h - a.w * a.h).slice(0, TOP)
  rows.length && say(`   ${title}\n${rows.map(t => `${mb(t.w * t.h * 4).padStart(9)} MB  ${t.w}x${t.h}${t.empty === null ? '' : `, ${Math.round(t.empty * 100)}% empty`}  ${t.pieces > 1 ? `a page of ${t.pieces} packed pictures` : t.name ?? t.by}`).join('\n')}`)
}
//
// In the page: the plain run, with nothing but the counters.
//
function startPlain() {
  const opt = window.__opt
  opt.frames = []
  opt.draws = 0
  opt.isTiming = true
  opt.from = performance.now()
  opt.grown = 0
  let last = performance.memory.usedJSHeapSize
  opt.heapTimer = setInterval(() => {
    const now = performance.memory.usedJSHeapSize
    now > last && (opt.grown += now - last)
    last = now
  }, 50)
}
function endPlain() {
  const opt = window.__opt
  opt.isTiming = false
  clearInterval(opt.heapTimer)
  return { frames: opt.frames, draws: opt.draws, grown: opt.grown, sec: (performance.now() - opt.from) / 1000 }
}
//
// In the page: whose each picture is, by the names of the sprites (Kaplay lays them on the GPU later than they
// are asked for, so the code that asked is no longer on the stack).
//
function nameTextures(sceneInst) {
  const { k } = window.eval(sceneInst)
  const { textures } = window.__opt
  k._k.assets.sprites.assets.forEach(({ data }, name) => {
    const known = textures.get(data?.frames?.[0]?.tex?.glTex)
    known && (known.name = name)
  })
}
//
// In the page: every EVERY-th frame each piece given to Kaplay's renderer is
// looked at — where on the screen it comes, who drew it. (`verts`: x, y, u, v, r, g,
// b, a a corner; those of a `fixed` piece are the screen's own.)
//
function startLook(sceneInst) {
  const EVERY = 20
  const STRIDE = 8
  const { k } = window.eval(sceneInst)
  const { renderer } = k._k.gfx
  const opt = window.__opt
  const look = opt.look = { n: 0, pushes: 0, triangles: 0, off: 0, clear: 0, over: 0, by: {} }
  opt.textures.forEach(texture => (texture.binds = 0))
  const push = renderer.push
  let isOn = false
  let frame = 0
  opt.unlook = () => (renderer.push = push)
  const tick = () => {
    isOn = ++frame % EVERY === 0
    isOn && look.n++
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  renderer.push = function (...args) {
    isOn && note(args)
    return push.apply(this, args)
  }
  function note([, verts, indices, , , , , , , isFixed]) {
    const w = k.width()
    const h = k.height()
    const cam = isFixed ? { x: w / 2, y: h / 2 } : k.getCamPos()
    const scale = isFixed ? { x: 1, y: 1 } : k.getCamScale()
    let x1 = Infinity
    let y1 = Infinity
    let x2 = -Infinity
    let y2 = -Infinity
    let opacity = 0
    for (let i = 0; i < verts.length; i += STRIDE) {
      const x = (verts[i] - cam.x) * scale.x + w / 2
      const y = (verts[i + 1] - cam.y) * scale.y + h / 2
      x1 = Math.min(x1, x)
      x2 = Math.max(x2, x)
      y1 = Math.min(y1, y)
      y2 = Math.max(y2, y)
      opacity = Math.max(opacity, verts[i + 7])
    }
    let area = 0
    for (let i = 0; i + 2 < indices.length; i += 3) {
      const [a, b, c] = [indices[i] * STRIDE, indices[i + 1] * STRIDE, indices[i + 2] * STRIDE]
      area += Math.abs((verts[b] - verts[a]) * (verts[c + 1] - verts[a + 1]) - (verts[c] - verts[a]) * (verts[b + 1] - verts[a + 1])) / 2 * scale.x * scale.y
    }
    const seenW = Math.min(w, x2) - Math.max(0, x1)
    const seenH = Math.min(h, y2) - Math.max(0, y1)
    const isOff = seenW <= 0 || seenH <= 0
    const isClear = opacity <= 0
    const share = isOff ? 0 : seenW * seenH / Math.max(1e-6, (x2 - x1) * (y2 - y1))
    const screens = area * share / (w * h)
    const who = opt.makers() || '(the engine itself)'
    const row = look.by[who] ??= { pushes: 0, triangles: 0, off: 0, clear: 0, area: 0 }
    const triangles = indices.length / 3
    look.pushes++
    look.triangles += triangles
    look.over += screens
    row.pushes++
    row.triangles += triangles
    row.area += screens
    isOff && (look.off++, row.off++)
    isClear && !isOff && (look.clear++, row.clear++)
  }
}
function endLook() {
  const { look, textures, unlook } = window.__opt
  unlook()
  return { ...look, textures: [...textures.values()] }
}
