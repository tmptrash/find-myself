import { getResizeRebootCount } from './window-resize.js'
import { lastLoadMs, GAME_CANVASES } from './boot-loader.js'
import { CFG } from '../cfg.js'
import { fullscreenRequests } from './fullscreen.js'
import * as BakeCache from './bake-cache.js'
//
// URL flag that turns the readout on (e.g. /?scene=lesson-forest.0&perf=1)
// for that page only (any of FLAG_OFF: perf=0, off) — nothing else in the
// URL (scene, layers …) touches it, and it is not remembered. (A tap with
// three fingers opens the cave's layers panel, not this.)
//
const URL_FLAG = 'perf'
//
// Marks the readout: while it is up alone, the plain one is not shown (fps-readout.js).
//
const PERF_READOUT = 'data-perf-readout'
const FLAG_OFF = ['0', 'false', 'off']
const STANDALONE_QUERY = '(display-mode: standalone), (display-mode: fullscreen)'
const DISPLAY_MODES = ['fullscreen', 'standalone', 'minimal-ui', 'browser']
const WINDOW_MS = 3000
const REFRESH_MS = 500
const MS_PER_SEC = 1000
const P50 = 0.5
const P95 = 0.95
//
// A frame DROPPED_SHARE of the usual one long, or longer, missed a screen
// refresh. A heap GC_DROP_BYTES smaller than a frame before was collected.
// Long tasks are the browser's own count of them (50 ms and over).
//
const DROPPED_SHARE = 1.5
//
// Its key numbers coloured (COLOR: cfg.js visual.colors.perf) — the frames
// green while none are missed, the missed ones and the long tasks red once
// there are any —, the rest of it white; each line a run of parts (text
// and colour, null: white), drawn as spans (no HTML parsed: the GPU's name
// comes from outside).
//
const COLOR = CFG.visual.colors.perf
const SEP = '  '
const GC_DROP_BYTES = 1e6
const BYTES_PER_MB = 1e6
const MS_PER_MIN = 60000
const LONG_TASK = 'longtask'
//
// Whether the last load came from the caches or was a first one: the
// bakes of the scene opened last (bake-cache.js usage: taken from the
// browser's file store, baked anew), and the game's files so far (the
// browser's resource timings: none of a file's bytes came over the
// network — transferSize 0 — it came from the HTTP cache; fewer bytes came
// than its body has — only the headers of a 304, which the browser reports
// as its cached copy's 200 —: the server was asked and said the cached copy
// is current; the rest came over the network). The browser keeps RESOURCE_ROOM timings while the
// readout is on (250 by default: the count stopped there).
//
const RESOURCE = 'resource'
const RESOURCE_ROOM = 5000
//
// Its box: never wider than the window less its margins (a long line
// wraps instead, at a space or, a long word, anywhere), its font a
// little smaller on a phone's narrow screen (FONT: CSS clamp).
//
const FONT = 'clamp(8px, 2.6vw, 11px)'
const STYLE = `position:fixed;top:4px;right:4px;z-index:99999;box-sizing:border-box;max-width:calc(100vw - 8px);background:#000a;color:#fff;font:${FONT} monospace;padding:4px 6px;border-radius:4px;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none`

/**
 * Debug readout (with `?perf=1`): where a
 * frame's time goes in this very browser, over the last seconds —
 * - the frames: how many a second, their length (p50 / p95 / longest) and
 *   how many a second missed a screen refresh;
 * - the page's own share: the time its frame callbacks ran (js) and how
 *   long after the frame's start they began (late: the main thread was
 *   busy with something else, or the browser handed the frame over late).
 *   Few js and late ms with frames still missed: the wait is on the GPU's
 *   or the browser's side, not in the page's code;
 * - memory: the heap (typed arrays and image data count in it, canvases
 *   and textures do not), the smallest it has been since the page loaded
 *   and how long ago that load was — a heap many times its smallest is
 *   leaking, and the two tell how fast — then how fast it grows between
 *   collections, collections a second and long tasks so far; and how long
 *   the last load took (the loader on screen till it went; the page's
 *   first, from its start: load, in seconds and milliseconds), and
 *   whether it came from the caches (bakes, files: see RESOURCE);
 * - what the browser gives the page (window size, pixel ratio, canvas
 *   buffer and CSS size, fullscreen and the display mode, how the page's
 *   fullscreen requests went, the GPU it draws with).
 * A DOM element outside the canvas. While it is on, the page's frame
 * callbacks are timed (requestAnimationFrame is wrapped).
 * @returns {Object} Readout inst
 */
export function create() {
  const el = document.createElement('div')
  el.style.cssText = STYLE
  el.setAttribute(PERF_READOUT, '')
  const inst = { el, samples: [], lastT: 0, lastShow: 0, on: false, raf: null, frameT: -1, js: 0, late: 0, heap: 0, heapMin: Infinity, longTasks: 0, gl: null }
  const flag = new URLSearchParams(window.location.search).get(URL_FLAG)
  flag !== null && !FLAG_OFF.includes(flag) && turnOn(inst)
  return inst
}
function turnOn(inst) {
  if (inst.on) return
  inst.on = true
  performance.setResourceTimingBufferSize?.(RESOURCE_ROOM)
  inst.samples.length = 0
  inst.lastT = 0
  document.body.appendChild(inst.el)
  watchFrames(inst)
  inst.raf(t => onFrame(inst, t))
}
//
// Times the page's frame callbacks from now on (once): every callback
// asked for goes through timeCallback; the readout's own loop keeps to
// the browser's plain requestAnimationFrame, out of the count. Long tasks
// are counted where the browser reports them.
//
function watchFrames(inst) {
  if (inst.raf) return
  inst.raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = cb => inst.raf(t => timeCallback(inst, cb, t))
  if (!window.PerformanceObserver?.supportedEntryTypes?.includes(LONG_TASK)) return
  new PerformanceObserver(list => countLongTasks(inst, list)).observe({ entryTypes: [LONG_TASK] })
}
function countLongTasks(inst, list) {
  inst.longTasks += list.getEntries().length
}
//
// One frame callback of the page: the frame's first one notes how late it
// began; each adds its time to the frame's.
//
function timeCallback(inst, cb, t) {
  const start = performance.now()
  if (t !== inst.frameT) {
    inst.frameT = t
    inst.late = start - t
    inst.js = 0
  }
  cb(t)
  inst.js += performance.now() - start
}
//
// Samples one frame (its length, the page's time in it and how late that
// began, the heap), drops old samples and refreshes the text twice a
// second.
//
function onFrame(inst, t) {
  if (!inst.on) return
  const heap = performance.memory?.usedJSHeapSize ?? 0
  inst.lastT && inst.samples.push({ t, dt: t - inst.lastT, js: inst.js, late: inst.late, grown: heap - inst.heap })
  inst.lastT = t
  inst.heap = heap
  heap > 0 && heap < inst.heapMin && (inst.heapMin = heap)
  while (inst.samples.length && inst.samples[0].t < t - WINDOW_MS) inst.samples.shift()
  t - inst.lastShow > REFRESH_MS && show(inst, t)
  inst.raf(next => onFrame(inst, next))
}
//
// Writes the frame stats, the page's share of them, memory and the page /
// canvas geometry: `name:value` pairs (a value's unit right after it), two
// spaces between two.
//
function show(inst, t) {
  inst.lastShow = t
  if (!inst.samples.length) return
  const secs = (t - inst.samples[0].t + inst.samples[0].dt) / MS_PER_SEC
  const dt = sortedOf(inst, 'dt')
  const js = sortedOf(inst, 'js')
  const late = sortedOf(inst, 'late')
  const dropped = inst.samples.filter(s => s.dt > at(dt, P50) * DROPPED_SHARE).length
  const grown = inst.samples.reduce((sum, s) => sum + Math.max(0, s.grown), 0)
  const collected = inst.samples.filter(s => s.grown < -GC_DROP_BYTES).length
  const canvas = document.querySelector(GAME_CANVASES)
  const rect = canvas?.getBoundingClientRect()
  inst.gl ??= glRenderer(canvas)
  const fs = fullscreenRequests()
  const missed = dropped / secs
  render(inst.el, [
    [...part('fps', (inst.samples.length / secs).toFixed(0), missed > 0 ? COLOR.warn : COLOR.good), ...part('p50', `${at(dt, P50).toFixed(1)}ms`), ...part('p95', `${at(dt, P95).toFixed(1)}ms`, COLOR.frame), ...part('max', `${at(dt, 1).toFixed(1)}ms`), ...part('missed', `${missed.toFixed(1)}/s`, missed > 0 ? COLOR.bad : COLOR.good)],
    [...part('js.p50', `${at(js, P50).toFixed(1)}ms`), ...part('js.p95', `${at(js, P95).toFixed(1)}ms`, COLOR.js), ...part('js.max', `${at(js, 1).toFixed(1)}ms`), ...part('late.p50', `${at(late, P50).toFixed(1)}ms`), ...part('late.p95', `${at(late, P95).toFixed(1)}ms`, COLOR.late), ...part('late.max', `${at(late, 1).toFixed(1)}ms`)],
    [...part('heap', `${(inst.heap / BYTES_PER_MB).toFixed(0)}MB`, COLOR.heap), ...part('heap.lowest', `${(inst.heapMin / BYTES_PER_MB).toFixed(0)}MB`), ...part('up', `${(t / MS_PER_MIN).toFixed(1)}min`), ...part('load', loadText(), COLOR.load)],
    [...bakesPart(), ...filesPart()],
    [...part('heap.growth', `+${(grown / BYTES_PER_MB / secs).toFixed(0)}MB/s`, COLOR.growth), ...part('gc', `${(collected / secs).toFixed(1)}/s`, COLOR.growth), ...part('long.tasks', String(inst.longTasks), inst.longTasks > 0 ? COLOR.bad : null)],
    [...part('win', `${window.innerWidth}x${window.innerHeight}`), ...part('dpr', String(window.devicePixelRatio))],
    [...part('canvas.buf', `${canvas?.width}x${canvas?.height}`), ...part('canvas.css', `${rect?.width.toFixed(0)}x${rect?.height.toFixed(0)}`)],
    [...part('fullscreen', String(Boolean(document.fullscreenElement))), ...part('app', String(isApp())), ...part('mode', displayMode()), ...part('reboots', String(getResizeRebootCount()))],
    [...part('fs.asked', String(fs.asked)), ...part('fs.granted', String(fs.granted)), ...part('fs.refused', fs.refused || '-')],
    part('gl', inst.gl ?? 'n/a')
  ])
}
//
// One labelled number as parts (see COLOR): its label white, its value in
// `color`, two spaces after it.
//
function part(label, value, color = null) {
  return [[`${label}:`, null], [value, color], [SEP, null]]
}
//
// The lines drawn into the box, a row each, each part a span (its colour,
// if it has one). The spans stay from one writing to the next and only what
// has changed is written: made anew they cost the very frames they tell of.
//
function render(el, lines) {
  while (el.children.length < lines.length) el.appendChild(document.createElement('div'))
  lines.forEach((line, i) => renderLine(el.children[i], line))
}
function renderLine(row, line) {
  while (row.children.length > line.length) row.lastChild.remove()
  while (row.children.length < line.length) row.appendChild(document.createElement('span'))
  line.forEach(([text, color], i) => {
    const span = row.children[i]
    span.textContent === text || (span.textContent = text)
    if (span.shade === color) return
    span.shade = color
    span.style.color = color ?? ''
  })
}
//
// The last load's time (boot-loader.js lastLoadMs) in whole seconds and
// milliseconds; '-' before the first is over.
//
function loadText() {
  const ms = lastLoadMs()
  if (ms === null) return '-'
  const whole = Math.round(ms)
  return `${Math.floor(whole / MS_PER_SEC)}s${whole % MS_PER_SEC}ms`
}
//
// The bakes of the scene opened last: all taken from the store (cache),
// none (first: its first load, each baked anew), some of each, or all in
// memory from an earlier build of the page (memory); off with no store.
//
function bakesPart() {
  const use = BakeCache.usage()
  if (!use) return part('bakes', '-')
  const label = `bakes.${use.scope}`
  if (!use.on) return part(label, 'off', COLOR.bad)
  if (!use.taken && !use.baked) return part(label, 'memory', COLOR.cached)
  if (!use.baked) return part(label, `cache ${use.taken}`, COLOR.cached)
  if (!use.taken) return part(label, `first ${use.baked}`, COLOR.fresh)
  return part(label, `cache ${use.taken} new ${use.baked}`, COLOR.fresh)
}
//
// The page's files so far: how many came from the HTTP cache, how many
// the server said were current there (checked), how many over the
// network.
//
function filesPart() {
  const files = performance.getEntriesByType(RESOURCE)
  const cached = files.filter(f => f.transferSize === 0 && f.decodedBodySize > 0).length
  const checked = files.filter(f => f.transferSize > 0 && f.transferSize < f.encodedBodySize).length
  const fetched = files.length - cached - checked
  return part('files', `cache ${cached} checked ${checked} net ${fetched}`, fetched ? COLOR.fresh : COLOR.cached)
}
function sortedOf(inst, key) {
  return inst.samples.map(s => s[key]).sort((a, b) => a - b)
}
function at(sorted, q) {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))]
}
//
// The display mode the browser reports (an installed app's, or the
// fullscreen the API gives).
//
function displayMode() {
  return DISPLAY_MODES.find(mode => window.matchMedia(`(display-mode: ${mode})`).matches) ?? '?'
}
// True when started from the Home Screen / installed as an app
function isApp() {
  return navigator.standalone === true || window.matchMedia(STANDALONE_QUERY).matches
}
//
// The GPU the page really draws with (a software renderer explains a
// crawl); asked once the canvas is there — the question itself goes to
// the GPU, it is not one to ask twice a second.
//
function glRenderer(canvas) {
  const gl = canvas?.getContext('webgl2') ?? canvas?.getContext('webgl')
  const info = gl?.getExtension('WEBGL_debug_renderer_info')
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null
}
