import { CFG } from '../cfg.js'
import * as Halo from './halo.js'
import * as Takes from './sound-takes.js'
//
// What is heard as a thing winks at the hero (halo.js), the two recordings of
// flatline's sketch of it: leaves rustling as one that hangs begins to swing, a soft
// low spring as one that stands jumps up on its foot.
//
const TAKES = {
  [Halo.WAY.HANGS]: ['./sounds/wink_rustle.wav'],
  [Halo.WAY.STANDS]: ['./sounds/wink_spring.wav']
}

/**
 * Has the recordings brought in, so that the first wink is heard.
 * @param {AudioContext} ctx - The page's audio context
 */
export function load(ctx) {
  Object.values(TAKES).forEach(urls => Takes.create(ctx, urls))
}

/**
 * Plays a wink's sound, at its beat of the wink that begins now.
 * @param {AudioContext} ctx - The page's audio context
 * @param {AudioNode} out - Where it is let out
 * @param {number} near - How loud it is heard: 0 (far) … 1 (right by the hero)
 * @param {string} way - Whether the thing hangs or stands (Halo.WAY)
 */
export function play(ctx, out, near, way) {
  Takes.play(Takes.create(ctx, TAKES[way]), ctx, out, CFG.audio.sfx.wink * near, 0, { wait: Halo.soundIn(way) })
}
