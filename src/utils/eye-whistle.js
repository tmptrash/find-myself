import { freeOnEnd } from './audio-free.js'
import * as NoiseSweep from './noise-sweep.js'
//
// A stalk-eye tossing its head: a thin whistle of the air past it, and a squeak or more on it — each a tone
// leaping from SQUEAK.from to SQUEAK.peak Hz (up to `vary` of that off) in `up` s and falling back to `to` of the
// peak by `time` s, trilling `trill` of its pitch at `trillHz`, `share` as loud as the whistle. The first is there at
// once, the rest come within `spread` s.
//
const WHISTLE = { from: 1300, to: 3600, q: 14, attack: 0.05, time: 0.3 }
const SQUEAK = { from: 1700, peak: 3400, vary: 0.15, up: 0.035, to: 0.7, time: 0.12, trill: 0.03, trillHz: 38, share: 0.35, spread: 0.2 }
const SILENT = 0.0001

/**
 * Plays it.
 * @param {AudioContext} ctx - The page's audio context
 * @param {AudioBuffer} noise - White noise
 * @param {AudioNode} out - Where it is let out
 * @param {number} gain - How loud
 * @param {number} squeaks - How many squeaks are on it
 * @param {{to: AudioNode, share: number}|null} [echo=null] - Where some of the whistle echoes
 */
export function play(ctx, noise, out, gain, squeaks, echo = null) {
  const at = ctx.currentTime
  NoiseSweep.play(ctx, noise, at, WHISTLE, gain, out, echo)
  for (let i = 0; i < squeaks; i++) squeak(ctx, at + (i ? Math.random() * SQUEAK.spread : 0), gain * SQUEAK.share, out)
}
function squeak(ctx, at, gain, out) {
  const peak = SQUEAK.peak * (1 + (Math.random() * 2 - 1) * SQUEAK.vary)
  const tone = ctx.createOscillator()
  tone.type = 'sine'
  tone.frequency.setValueAtTime(SQUEAK.from, at)
  tone.frequency.exponentialRampToValueAtTime(peak, at + SQUEAK.up)
  tone.frequency.exponentialRampToValueAtTime(peak * SQUEAK.to, at + SQUEAK.time)
  const trill = ctx.createOscillator()
  trill.frequency.value = SQUEAK.trillHz
  const depth = ctx.createGain()
  depth.gain.value = peak * SQUEAK.trill
  const level = ctx.createGain()
  level.gain.setValueAtTime(SILENT, at)
  level.gain.linearRampToValueAtTime(gain, at + SQUEAK.up)
  level.gain.exponentialRampToValueAtTime(SILENT, at + SQUEAK.time)
  trill.connect(depth)
  depth.connect(tone.frequency)
  tone.connect(level)
  level.connect(out)
  freeOnEnd(tone, level)
  freeOnEnd(trill, depth)
  ;[tone, trill].forEach(voice => {
    voice.start(at)
    voice.stop(at + SQUEAK.time)
  })
}
