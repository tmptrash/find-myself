//
// The loader's sound let through only while its stalk grows
// (loader-sound.js): a processor of the audio thread, so it follows the
// stalk while the page itself is busy baking a level. Told how loud (0 … 1)
// with every frame of the loader that is drawn — by the page through its own
// port, by the loader's worker (loader-worker.js) through a `port` handed to
// it —, it eases there over EASE_SEC; told nothing for HOLD_SEC (no frames:
// the stalk stands), it falls silent. `end` lets it go for good. Runs in the
// audio thread's own scope: it imports nothing and touches nothing of the
// page.
//
const HOLD_SEC = 0.15
const EASE_SEC = 0.045
//
// The audio thread takes nothing but a class here.
//
class LoaderGate extends AudioWorkletProcessor {
  constructor() {
    super()
    this.goal = 0
    this.level = 0
    this.toldAt = 0
    this.ended = false
    this.port.onmessage = event => onMessage(this, event.data)
  }
  process(inputs, outputs) {
    return letThrough(this, inputs[0], outputs[0])
  }
}
registerProcessor('loader-gate', LoaderGate)
function onMessage(inst, data) {
  if (data.port) data.port.onmessage = event => take(inst, event.data)
  else if (data.end) inst.ended = true
  else take(inst, data.loud)
}
function take(inst, loud) {
  inst.goal = loud
  inst.toldAt = currentTime
}
function letThrough(inst, input, output) {
  const goal = currentTime - inst.toldAt > HOLD_SEC ? 0 : inst.goal
  const ease = 1 - Math.exp(-1 / (EASE_SEC * sampleRate))
  const long = output[0].length
  for (let i = 0; i < long; i++) {
    inst.level += (goal - inst.level) * ease
    for (let c = 0; c < output.length; c++) output[c][i] = (input[c]?.[i] ?? 0) * inst.level
  }
  return !inst.ended
}
