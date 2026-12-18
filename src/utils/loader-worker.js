import * as Stage from './loader-stage.js'
//
// The loader's eye drawn off the page's thread (boot-loader.js starts this
// worker and hands it a canvas of the loader's): while the page bakes a
// level in one long task — no frame of its own for seconds — the eye here
// goes on swaying, looking about and growing.
//
// The page's messages, each any of: `canvas` (once: the canvas to draw
// on), `sync` (a snapshot of the page's own stage to take over from:
// answered with `drawn` once a frame of it is on the canvas), `size` (the
// canvas's size and scale: Stage.sizeOf), `call` with `args` (a Stage
// function run on the stage here, as the page runs it on its own), `run`
// (the loader shows: frames go on; or it has gone: they stop). After each
// the eye is drawn anew, so a loader that shows again never comes up with
// its last picture. Told to the page: `ready` once this module is in and
// frames can be asked for here, and `grown` on every frame of a finish run
// whose stalk stands at its full length.
//
const inst = { stage: Stage.create(Stage.STYLE.FOREST), ctx: null, scale: 1, running: false, frame: null, lastAt: 0 }
self.onmessage = event => onMessage(event.data)
typeof self.requestAnimationFrame === 'function' && self.postMessage({ ready: true })

function onMessage(msg) {
  msg.canvas && (inst.ctx = msg.canvas.getContext('2d'))
  msg.sync && Stage.restore(inst.stage, msg.sync)
  msg.size && resize(msg.size)
  msg.call && Stage[msg.call](inst.stage, ...msg.args)
  msg.run !== undefined && run(msg.run)
  onDraw(0)
  msg.sync && self.postMessage({ drawn: true })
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
  onDraw(dt)
  inst.stage.finishing && inst.stage.shown >= Stage.FULL && self.postMessage({ grown: true })
}
function onDraw(dt) {
  inst.ctx && Stage.onDraw(inst.stage, inst.ctx, inst.scale, dt)
}
