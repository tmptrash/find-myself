import { CFG } from '../cfg.js'
import * as Halo from './halo.js'
import * as Takes from './sound-takes.js'
//
// What is heard as a thing winks at the hero (halo.js), a recording of flatline's
// sketch of it, the same for all of them: leaves rustling.
//
const TAKES = ['./sounds/wink_rustle.wav']

/**
 * Has the recording brought in, so that the first wink is heard.
 * @param {AudioContext} ctx - The page's audio context
 */
export function load(ctx) {
  Takes.create(ctx, TAKES)
}

/**
 * Plays a wink's sound, at its beat of the wink that begins now.
 * @param {AudioContext} ctx - The page's audio context
 * @param {AudioNode} out - Where it is let out
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 */
export function play(ctx, out, near) {
  Takes.play(Takes.create(ctx, TAKES), ctx, out, CFG.audio.sfx.wink * near, 0, { wait: Halo.SOUND_IN })
}
