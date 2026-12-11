import { CFG } from '../cfg.js'
//
// How loud a sound in the world is heard by its distance from the listener
// (the hero) — one rule for every level, set in CFG.audio.hear: full right
// by him, fading as the `curve` power of what is left of the sound's reach,
// gone at its reach (each kind of sound its own, the same table). A level
// may then muffle it further by what lies between (the cave: its soil).
//
const CURVE = CFG.audio.hear.curve

/**
 * How loud a sound at (x, y) is heard at `ear` (0 … 1).
 * @param {{x: number, y: number}} ear - Where the listener is
 * @param {number} x - World X of the sound
 * @param {number} y - World Y of the sound
 * @param {number} reach - How far it carries (px)
 * @returns {number}
 */
export function nearOf(ear, x, y, reach) {
  return fade(1 - Math.hypot(x - ear.x, y - ear.y) / reach)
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
