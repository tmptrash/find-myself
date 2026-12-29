import { versioned } from './asset-url.js'
import { freeOnEnd } from './audio-free.js'
//
// Recorded takes of one sound — a foot on wood, a claw sinking into wet
// mud: a few short clips of it, fetched and decoded once per audio
// context and set of clips (takesFor), played one at a time, picked at
// random and never the same one twice running, each off its own pitch by
// up to `jitter` either way. A take asked for before the clips are in is
// silent; a clip that fails to load is simply left out.
//
const takesFor = new WeakMap()
const peakFor = new WeakMap()

/**
 * The takes of a set of clips for an audio context: fetched and decoded
 * the first time they are asked for, the same object every time after.
 * @param {AudioContext} ctx - The shared audio context
 * @param {Array<string>} urls - The clips
 * @returns {{buffers: Array<AudioBuffer>, last: number}} The takes: their buffers as they come in, the one played last
 */
export function create(ctx, urls) {
  const key = urls.join('|')
  let sets = takesFor.get(ctx)
  if (!sets) {
    sets = new Map()
    takesFor.set(ctx, sets)
  }
  if (sets.has(key)) return sets.get(key)
  const inst = { buffers: [], last: -1 }
  sets.set(key, inst)
  urls.forEach(url => load(ctx, inst, url))
  return inst
}

/**
 * Plays one take, picked at random among the ones not played last time.
 * @param {Object} inst - Takes (from create)
 * @param {AudioContext} ctx - The audio context they were decoded for
 * @param {AudioNode} out - Where the take sounds
 * @param {number} gain - How loud
 * @param {number} jitter - How far off its own pitch it may be, either way (share)
 * @param {Object} [touch] - How it is played
 * @param {number} [touch.pitch=1] - Its pitch (and speed), of its own
 * @param {number} [touch.rise=0] - How long it swells in (s): a knock with no edge
 * @param {number} [touch.wait=0] - How long till it is heard (s)
 * @param {number} [touch.lead] - Played from so long (s) before its loudest moment, what is recorded before that left out (the whole clip when left out)
 */
export function play(inst, ctx, out, gain, jitter, { pitch = 1, rise = 0, wait = 0, lead = Infinity } = {}) {
  const count = inst.buffers.length
  if (!count) return
  const others = inst.last < 0 ? count : count - 1
  const pick = (inst.last + 1 + Math.floor(Math.random() * others)) % count
  const source = ctx.createBufferSource()
  const level = ctx.createGain()
  inst.last = pick
  source.buffer = inst.buffers[pick]
  source.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * jitter)
  level.gain.value = gain
  if (rise) {
    level.gain.setValueAtTime(0, ctx.currentTime)
    level.gain.linearRampToValueAtTime(gain, ctx.currentTime + rise)
  }
  source.connect(level)
  level.connect(out)
  freeOnEnd(source, level)
  source.start(ctx.currentTime + wait, lead < Infinity ? Math.max(0, peakTime(source.buffer) - lead) : 0)
}
//
// When a clip is at its loudest (s), looked for once.
//
function peakTime(buffer) {
  if (peakFor.has(buffer)) return peakFor.get(buffer)
  const data = buffer.getChannelData(0)
  let peak = 0
  for (let i = 1; i < data.length; i++) Math.abs(data[i]) > Math.abs(data[peak]) && (peak = i)
  peakFor.set(buffer, peak / buffer.sampleRate)
  return peakFor.get(buffer)
}
//
// One clip fetched and decoded into the takes (left out if it fails).
//
function load(ctx, inst, url) {
  fetch(versioned(url))
    .then(response => response.arrayBuffer())
    .then(data => ctx.decodeAudioData(data))
    .then(buffer => inst.buffers.push(buffer))
    .catch(() => {})
}
