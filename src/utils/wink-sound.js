import { CFG } from '../cfg.js'
import { freeOnEnd } from './audio-free.js'
//
// What is heard as a thing winks at the hero (halo.js): a soft glassy glint, as
// a fingertip barely touching a thin glass — a few pure tones (PARTIALS: of its
// pitch, how loud, how long each rings), swelling softly over ATTACK s and dying
// away within RING s.
//
const PITCH = 988
const PARTIALS = [
  { of: 1, loud: 1, rings: 1 },
  { of: 2.01, loud: 0.3, rings: 0.6 },
  { of: 3.98, loud: 0.09, rings: 0.3 }
]
const ATTACK = 0.07
const RING = 0.75
const SILENT = 0.0001

/**
 * Plays the glint.
 * @param {AudioContext} ctx - The page's audio context
 * @param {AudioNode} out - Where it is let out
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 */
export function play(ctx, out, near) {
  PARTIALS.forEach(partial => playPartial(ctx, out, near, partial))
}
function playPartial(ctx, out, near, { of, loud, rings }) {
  const now = ctx.currentTime
  const end = now + ATTACK + RING * rings
  const tone = ctx.createOscillator()
  const gain = ctx.createGain()
  tone.frequency.value = PITCH * of
  gain.gain.setValueAtTime(SILENT, now)
  gain.gain.linearRampToValueAtTime(Math.max(SILENT, CFG.audio.sfx.wink * near * loud), now + ATTACK)
  gain.gain.exponentialRampToValueAtTime(SILENT, end)
  tone.connect(gain)
  gain.connect(out)
  freeOnEnd(tone, gain)
  tone.start(now)
  tone.stop(end)
}
