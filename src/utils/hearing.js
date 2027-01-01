import { CFG } from '../cfg.js'
import { isTouchDevice } from './touch-input.js'
//
// How loud a sound in the world is heard by its distance from the listener
// (the hero) — one rule for every level: what the screen shows is heard.
// Full right by him, it fades (the `curve` power of what is left of the
// way: CFG.audio.hear) to the screen's edge on the sound's side of him —
// across and up or down, each by its own edge, the lesser of the two
// taken — and is gone at the edge itself: on a computer nothing past the
// screen is ever heard. A phone shows so little of the world that there a
// sound is gone only PAST_EDGE of that way out, still heard faintly at the
// edge. A wider screen hears farther, a phone held upright
// less to its sides and more over and under him; with him right by an
// edge (the camera stopped at the world's end) no less than MIN_REACH px
// that way. The listener's view is his `view` (the visible world rect).
// With none known — and for a sound that carries its own distance over the
// screen (nearBy: the cave's falling drops) — it fades over the
// sound's own reach, from the same table; past the edge that is silent on a
// computer too. A level may then muffle it
// further by what lies between (the cave: its soil). Checked by the skill
// `sound-check`.
//
const CURVE = CFG.audio.hear.curve
const PAST_EDGE = 1.25
const MIN_REACH = 220

/**
 * How loud a sound at (x, y) is heard at `ear` (0 … 1): by the screen (see
 * the header), or — no view known — by its own reach.
 * @param {{x: number, y: number, view?: {left: number, top: number, right: number, bottom: number}}} ear - Where the listener is, and what the screen shows
 * @param {number} x - World X of the sound
 * @param {number} y - World Y of the sound
 * @param {number} reach - How far it carries with no view known (px)
 * @returns {number}
 */
export function nearOf(ear, x, y, reach) {
  const view = ear.view
  if (!view) return nearBy(ear, x, y, reach)
  if (isPastScreen(ear, x, y)) return 0
  const edge = isTouchDevice() ? PAST_EDGE : 1
  const dx = x - ear.x
  const dy = y - ear.y
  const across = Math.max(MIN_REACH, (dx < 0 ? ear.x - view.left : view.right - ear.x) * edge)
  const down = Math.max(MIN_REACH, (dy < 0 ? ear.y - view.top : view.bottom - ear.y) * edge)
  return fade(1 - Math.max(Math.abs(dx) / across, Math.abs(dy) / down))
}

/**
 * How loud a sound at (x, y) is heard at `ear` by its own reach (0 … 1),
 * however near the screen's edge it is.
 * @param {{x: number, y: number, view?: Object}} ear - Where the listener is, and what the screen shows
 * @param {number} x - World X of the sound
 * @param {number} y - World Y of the sound
 * @param {number} reach - How far it carries (px)
 * @returns {number}
 */
export function nearBy(ear, x, y, reach) {
  return isPastScreen(ear, x, y) ? 0 : fade(1 - Math.hypot(x - ear.x, y - ear.y) / reach)
}

/**
 * Whether a sound at (x, y) is not to be heard at all: past what the screen shows, on a computer.
 * @param {{view?: {left: number, top: number, right: number, bottom: number}}} ear - What the screen shows
 * @param {number} x - World X of the sound
 * @param {number} y - World Y of the sound
 * @returns {boolean}
 */
export function isPastScreen({ view }, x, y) {
  return Boolean(view) && !isTouchDevice() && (x < view.left || x > view.right || y < view.top || y > view.bottom)
}

/**
 * The same fall-off for a sound whose nearness is measured its own way:
 * how loud it is with `left` of its reach left (1: right by the listener,
 * 0 and less: out of earshot).
 * @param {number} left - What is left of its reach (share)
 * @returns {number}
 */
export function fade(left) {
  return Math.pow(Math.max(0, Math.min(1, left)), CURVE)
}
