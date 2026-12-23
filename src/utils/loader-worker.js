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
// once a style, so a page busy with a level never holds it back), `kit` (the
// same for the pieces of its stalk-eye), `sync`
// (a snapshot of the page's own stage to take over from: answered with
// `drawn` once a frame of it is on the canvas), `size` (the canvas's size
// and scale: Stage.sizeOf), `call` with `args` (a Stage
// function run on the stage here, as the page runs it on its own), `run`
// (the loader shows: frames go on; or it has gone: they stop), `seen`
// (the page has got to a frame drawn here), `heard` (a port to the loader's
// sound: told with every frame drawn how loud the stalk's growth is,
// Stage.heardGrowth). After each but the last
// the eye is drawn anew, so a loader that shows again never comes up with
// its last picture. Told to the page: `ready` once this module is in and
// frames can be asked for here, `pictured` (its style) once a level eye's
// picture is drawn, `kitted` once its stalk-eye's pieces are, and `grown` on every frame of a finish run whose stalk
// stands at its full length.
//
// Every frame drawn here is a whole picture handed to the page, and Safari's
// engine keeps them all till the page has a moment for them: through a
// level's long bakes they piled up to gigabytes, and a phone killed the tab
// (every browser of an iPhone runs on it: PILES_UP). There the page answers
// every frame (`frame`, `seen`), and no more of them than AHEAD_BYTES of
// pictures are drawn past its last answer: AHEAD_FREE at full pace, then
// one every BUSY_GAP ms, so the eye goes on moving through a long bake.
// Past that its motion goes on unseen, drawn again as the page comes back.
//
const SMOOTHING = 'high'
const PILES_UP = /AppleWebKit\//.test(self.navigator.userAgent) && !/Chrome\//.test(self.navigator.userAgent)
const AHEAD_BYTES = 380e6
const AHEAD_FREE = 8
const BUSY_GAP = 30
const BYTES_PER_PX = 4
const inst = { stage: Stage.create(Stage.STYLE.FOREST), ctx: null, scale: 1, running: false, frame: null, lastAt: 0, ahead: 0, drawnAt: 0, heard: null, asked: new Set() }
self.onmessage = event => onMessage(event.data)
typeof self.requestAnimationFrame === 'function' && self.postMessage({ ready: true })

function onMessage(msg) {
  if (msg.seen) {
    inst.ahead--
    return
  }
  msg.heard && (inst.heard = msg.heard)
  msg.canvas && (inst.ctx = msg.canvas.getContext('2d'))
  msg.picture && load(msg.picture, takePicture)
  msg.kit && load(msg.kit, takeKit)
  msg.sync && Stage.restore(inst.stage, msg.sync)
  msg.size && resize(msg.size)
  msg.call && Stage[msg.call](inst.stage, ...msg.args)
  msg.run !== undefined && run(msg.run)
  onDraw(0)
  msg.sync && self.postMessage({ drawn: true })
}
//
// A picture fetched and handed to who asked for it. One that fails is asked
// for again the next time; the loader goes without it meanwhile.
//
async function load({ style, url, compact }, take) {
  if (inst.asked.has(url)) return
  inst.asked.add(url)
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${response.status} ${url}`)
    const img = await createImageBitmap(await response.blob())
    const told = take(style, img, compact)
    onDraw(0)
    self.postMessage(told)
  } catch {
    inst.asked.delete(url)
  }
}
//
// A level eye's picture: drawn back at its original's size (as the page's
// loads are: forest-picture.js) and cut.
//
function takePicture(style, img, compact) {
  const whole = compact ? expand(img, compact) : img
  Stage.setPicture(inst.stage, style, cutSheet(whole, newCanvas))
  img.close()
  return { pictured: style }
}
function takeKit(style, img, compact) {
  Stage.setKit(inst.stage, style, { img, x: compact.x, y: compact.y })
  return { kitted: style }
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
// Whether a frame may be drawn now (see AHEAD_BYTES).
//
function mayDraw(ts) {
  if (!PILES_UP || inst.ahead < AHEAD_FREE) return true
  const { width, height } = inst.ctx.canvas
  return ts - inst.drawnAt >= BUSY_GAP && inst.ahead * width * height * BYTES_PER_PX < AHEAD_BYTES
}
function drawFrame(ts, dt) {
  inst.drawnAt = ts
  onDraw(dt)
  inst.heard?.postMessage(Stage.heardGrowth(inst.stage))
  if (!PILES_UP) return
  inst.ahead++
  self.postMessage({ frame: true })
}
function onDraw(dt) {
  inst.ctx && Stage.onDraw(inst.stage, inst.ctx, inst.scale, dt)
}
