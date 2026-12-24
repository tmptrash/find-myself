import { CFG } from '../cfg.js'
import { freeOnEnd } from './audio-free.js'
import * as Halo from './halo.js'
//
// What is heard as a thing winks at the hero (halo.js): a soft warm hum, as a
// small wooden bowl barely touched — a low pure tone with its near twin, the two
// slowly beating, and a faint octave (PARTIALS: of its pitch, how loud). It
// swells and dies away in step with the wink's light: as long, by the same
// curve (CURVE). Nothing higher in it: high partials and a quick start made it
// glassy and sharp.
//
const PITCH = 523
const PARTIALS = [
  { of: 1, loud: 0.75 },
  { of: 1.004, loud: 0.35 },
  { of: 2, loud: 0.1 }
]
const CURVE_POINTS = 64
const CURVE = Array.from({ length: CURVE_POINTS + 1 }, (_, i) => Halo.strengthAt(i / CURVE_POINTS))

/**
 * Plays the hum.
 * @param {AudioContext} ctx - The page's audio context
 * @param {AudioNode} out - Where it is let out
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 */
export function play(ctx, out, near) {
  PARTIALS.forEach(partial => playPartial(ctx, out, near, partial))
}
function playPartial(ctx, out, near, { of, loud }) {
  const now = ctx.currentTime
  const most = CFG.audio.sfx.wink * near * loud
  const tone = ctx.createOscillator()
  const gain = ctx.createGain()
  tone.frequency.value = PITCH * of
  gain.gain.value = 0
  gain.gain.setValueCurveAtTime(CURVE.map(strength => strength * most), now, Halo.WINK)
  tone.connect(gain)
  gain.connect(out)
  freeOnEnd(tone, gain)
  tone.start(now)
  tone.stop(now + Halo.WINK)
}
