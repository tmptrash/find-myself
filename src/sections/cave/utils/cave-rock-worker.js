import * as Paint from './cave-rock-paint.js'
import * as Plan from './cave-rock-plan.js'
//
// The cave's back wall painted off the page's thread (cave-backdrop.js
// starts this worker for a bake and ends it with the bake's last picture):
// a second of arithmetic a load does not wait for, and no frame of the
// loader held up by it. Nothing it imports may touch the page (`window`,
// `document`).
//
// Told `ready` once this module is in. The page's one message: `cfg` and
// `inks` (cfg `rocks` and its colours parsed: Plan.create) with `pieces` (each
// its layer `n` and its place `at`: Paint.steps). Answered a piece at a time,
// as each is painted: `at` (which of them) with `data`, its RGBA pixels,
// handed over, not copied. The passes' arrays are shared by the pieces
// (the page sends the largest first), and gone with the worker.
//
const RGBA = 4
self.onmessage = event => paintAll(event.data)
self.postMessage({ ready: true })

function paintAll({ cfg, inks, pieces }) {
  const plan = Plan.create(cfg, inks)
  const scratch = {}
  pieces.forEach((piece, at) => {
    const data = new Uint8ClampedArray(piece.at.w * piece.at.h * RGBA)
    const job = Paint.steps(plan, piece.n, piece.at, data, scratch)
    while (!job.next().done) continue
    self.postMessage({ at, data: data.buffer }, [data.buffer])
  })
}
