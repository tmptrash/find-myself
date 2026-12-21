import * as Stage from './loader-stage.js'
import { cutSheet } from './eye-sheet.js'
//
// The loader's eye drawn off the page's thread (boot-loader.js starts this
// worker and hands it a canvas of the loader's): while the page bakes a
// level in one long task — no frame of its own for seconds — the eye here
// goes on swaying, looking about and growing.
//
// The page's messages, each any of: `canvas` (once: the canvas to draw
// on), `picture` (a level eye's picture to fetch and cut for its loader:
// its style, address and compact crop, src/compact-assets.js — done here,
// once a style, so a page busy with a level never holds it back), `sync`
// (a snapshot of the page's own stage to take over from: answered with
// `drawn` once a frame of it is on the canvas), `size` (the canvas's size
// and scale: Stage.sizeOf), `call` with `args` (a Stage
// function run on the stage here, as the page runs it on its own), `run`
// (the loader shows: frames go on; or it has gone: they stop), `alive` (the
// page has had a frame of its own). After each but the last
// the eye is drawn anew, so a loader that shows again never comes up with
// its last picture. Told to the page: `ready` once this module is in and
// frames can be asked for here, `pictured` (its style) once a level eye's
// picture is drawn, and `grown` on every frame of a finish run whose stalk
// stands at its full length.
//
// Every frame drawn here is a whole picture handed to the page, and Safari's
// engine keeps them all till the page has a frame of its own: through a
// level's long bakes they piled up to gigabytes, and a phone killed the tab
// (every browser of an iPhone runs on it: PILES_UP). There, with the page silent, the eye is drawn only every SILENT_GAP ms, and no
// more than AHEAD_MOST frames past the page's last word (`alive`): its
// motion goes on unseen then, and is drawn again as the page comes back.
//
const SMOOTHING = 'high'
const PILES_UP = /AppleWebKit\//.test(self.navigator.userAgent) && !/Chrome\//.test(self.navigator.userAgent)
const AHEAD_MOST = 30
const AHEAD_FREE = 3
const SILENT_GAP = 200
const inst = { stage: Stage.create(Stage.STYLE.FOREST), ctx: null, scale: 1, running: false, frame: null, lastAt: 0, ahead: 0, drawnAt: 0, asked: new Set() }
self.onmessage = event => onMessage(event.data)
typeof self.requestAnimationFrame === 'function' && self.postMessage({ ready: true })

function onMessage(msg) {
  if (msg.alive) {
    inst.ahead = 0
    return
  }
  msg.canvas && (inst.ctx = msg.canvas.getContext('2d'))
  msg.picture && loadPicture(msg.picture)
  msg.sync && Stage.restore(inst.stage, msg.sync)
  msg.size && resize(msg.size)
  msg.call && Stage[msg.call](inst.stage, ...msg.args)
  msg.run !== undefined && run(msg.run)
  onDraw(0)
  msg.sync && self.postMessage({ drawn: true })
}
//
// A level eye's picture: fetched, drawn back at its original's size (as
// the page's loads are: forest-picture.js) and cut. One that fails is
// asked for again the next time; the loader goes without it meanwhile.
//
async function loadPicture({ style, url, compact }) {
  if (inst.asked.has(style)) return
  inst.asked.add(style)
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${response.status} ${url}`)
    const img = await createImageBitmap(await response.blob())
    const whole = compact ? expand(img, compact) : img
    Stage.setPicture(inst.stage, style, cutSheet(whole, newCanvas))
    img.close()
    onDraw(0)
    self.postMessage({ pictured: style })
  } catch {
    inst.asked.delete(style)
  }
}
function expand(img, compact) {
  const canvas = newCanvas(compact.w, compact.h)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = SMOOTHING
  ctx.drawImage(img, compact.x, compact.y, compact.cw, compact.ch)
  return canvas
}
function newCanvas(width, height) {
  return new OffscreenCanvas(width, height)
}
//
// The canvas at its new size (cleared by it: drawn anew right after).
//
function resize(size) {
  inst.ctx.canvas.width = size.width
  inst.ctx.canvas.height = size.height
  inst.scale = size.scale
}
//
// Frames on (one chain of them at a time) or off.
//
function run(on) {
  inst.running = on
  if (!on || inst.frame !== null) return
  inst.lastAt = performance.now()
  inst.frame = self.requestAnimationFrame(onFrame)
}
function onFrame(ts) {
  inst.frame = null
  if (!inst.running) return
  inst.frame = self.requestAnimationFrame(onFrame)
  const dt = Stage.frameSeconds(ts - inst.lastAt)
  inst.lastAt = ts
  Stage.onUpdate(inst.stage, dt)
  mayDraw(ts) && drawFrame(ts, dt)
  inst.stage.finishing && inst.stage.shown >= Stage.FULL && self.postMessage({ grown: true })
}
//
// Whether a frame may be drawn now (see AHEAD_MOST).
//
function mayDraw(ts) {
  return !PILES_UP || inst.ahead < AHEAD_FREE || (inst.ahead < AHEAD_MOST && ts - inst.drawnAt >= SILENT_GAP)
}
function drawFrame(ts, dt) {
  inst.ahead++
  inst.drawnAt = ts
  onDraw(dt)
}
function onDraw(dt) {
  inst.ctx && Stage.onDraw(inst.stage, inst.ctx, inst.scale, dt)
}
