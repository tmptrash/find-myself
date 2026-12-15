//
// How far the pictures asked for have come in: every picture load goes
// through track (forest-picture.js loadPictureImage), and the loader's bar
// follows the share come in (loaded or failed) of what was still to come
// at a mark — and what has been asked for since —, so on a slow line the
// bar moves as they come, never standing still at its start for minutes.
//
const counts = { asked: 0, done: 0 }

/**
 * Counts a picture's load: asked for now, in once it settles.
 * @param {Promise<*>} load - The picture's load
 * @returns {Promise<*>} The same load
 */
export function track(load) {
  counts.asked++
  load.then(settle, settle)
  return load
}

/**
 * Where the counts stand now: a mark to measure a stretch of loading
 * from.
 * @returns {{done: number}}
 */
export function mark() {
  return { done: counts.done }
}

/**
 * The share come in of the pictures still to come at a mark and asked
 * for since (0 … 1; 0 while there are none).
 * @param {{done: number}} from - A mark (see mark)
 * @returns {number}
 */
export function shareSince(from) {
  const left = counts.asked - from.done
  return left > 0 ? Math.min(1, (counts.done - from.done) / left) : 0
}
function settle() {
  counts.done++
}
