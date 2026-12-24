//
// The pauses a load makes between its long steps. A frame alone is not one in
// Safari's engine (every browser of an iPhone): with a step in every frame
// its queue is never looked at — no timer, no message, none of the loader's
// frames let go — for the whole load, tens of seconds and gigabytes. So a
// pause is a frame and then a turn of the queue. Work in many short steps
// pauses only once they have taken BUSY_MS (pauseWhenDue): a pause costs a
// frame, and what comes ready out of a store takes less than that a step.
//
const BUSY_MS = 40

/**
 * Resolves once the page has drawn and its queue has had a turn.
 * @param {number} [frames=1] - Frames to let by
 * @returns {Promise<void>}
 */
export async function pause(frames = 1) {
  for (let i = 0; i < frames; i++) await new Promise(resolve => requestAnimationFrame(resolve))
  await turn()
}

/**
 * Lets the page's queue have a turn, with no frame waited for.
 * @returns {Promise<void>}
 */
export function turn() {
  return new Promise(resolve => setTimeout(resolve))
}

/**
 * Resolves after a while.
 * @param {number} ms - How long
 * @returns {Promise<void>}
 */
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * A pause, if the work since the last one has taken long enough for it.
 * @param {{at: number}} clock - When the last one was (performance.now()), kept here
 * @returns {Promise<void>}
 */
export async function pauseWhenDue(clock) {
  if (performance.now() - clock.at < BUSY_MS) return
  await pause()
  clock.at = performance.now()
}
