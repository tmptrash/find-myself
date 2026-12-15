//
// A one-shot sound's nodes left connected after it has sounded stay in the
// audio graph till a garbage collection: the cave made some forty of them
// a second (its rustles, drips, steps), and between a phone's or tablet's
// rare collections the audio thread walked hundreds of dead nodes every
// block — the sound crackled all over, more the longer one played (after
// a few deaths). Its source ended, they are taken out at once.
//

/**
 * Takes a one-shot sound's nodes out of the audio graph once its source
 * has ended (its stop, or its buffer's end).
 * @param {AudioScheduledSourceNode} source - The sound's source
 * @param {...AudioNode} nodes - Its own nodes after the source (its filter, its gain…), not a shared bus
 */
export function freeOnEnd(source, ...nodes) {
  source.onended = () => {
    source.disconnect()
    nodes.forEach(node => node.disconnect())
  }
}
