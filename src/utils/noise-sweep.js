import { freeOnEnd } from './audio-free.js'
//
// Air rushing past: noise in a narrow band that slides from one pitch to another, swelling and dying away.
//
const SILENT = 0.0001

/**
 * Plays one.
 * @param {AudioContext} ctx - The page's audio context
 * @param {AudioBuffer} noise - White noise, longer than the sound
 * @param {number} at - When it begins (the context's clock, s)
 * @param {{from: number, to: number, q: number, attack: number, time: number}} way - The band's pitches (Hz) and narrowness, how fast it comes in and when it is gone (s)
 * @param {number} gain - How loud
 * @param {AudioNode} out - Where it is let out
 * @param {{to: AudioNode, share: number}|null} [echo=null] - Where some of it echoes
 */
export function play(ctx, noise, at, { from, to, q, attack, time }, gain, out, echo = null) {
  const source = ctx.createBufferSource()
  source.buffer = noise
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + time)
  filter.Q.value = q
  const level = ctx.createGain()
  level.gain.setValueAtTime(SILENT, at)
  level.gain.linearRampToValueAtTime(gain, at + attack)
  level.gain.exponentialRampToValueAtTime(SILENT, at + time)
  source.connect(filter)
  filter.connect(level)
  level.connect(out)
  freeOnEnd(source, filter, level, ...echoOf(ctx, level, echo))
  source.start(at, Math.random() * Math.max(0, Math.min(noise.duration / 2, noise.duration - time)), time * 2)
}
function echoOf(ctx, level, echo) {
  if (!echo) return []
  const send = ctx.createGain()
  send.gain.value = echo.share
  level.connect(send)
  send.connect(echo.to)
  return [send]
}
