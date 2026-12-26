import * as Ink from './loader-ink.js'
//
// The twigs of the loader's stalk where it is drawn plainly (forest-loader-eye.js,
// cave-loader-eye.js): one a joint, turn about to the left and to the right, forked.
//

/**
 * The twigs out on a stalk: each one's root on it, its tip and its fork.
 * @param {Object} twig - Their shape
 * @param {number} twig.step - Px of the stalk between two of them
 * @param {number} twig.len - How long one is
 * @param {number} twig.wobble - How much longer or shorter, in turn
 * @param {number} twig.wobbleFreq - How fast that changes (rad a twig)
 * @param {number} twig.drop - How far its tip lies back toward the stalk's foot
 * @param {number} twig.grow - Px of the stalk grown past it over which it comes out
 * @param {number} twig.fork - Where it forks, of its length
 * @param {number} twig.forkBack - How far back the fork's other tine ends, of its length
 * @param {Array<Object>} line - The stalk (loader-ink.js)
 * @param {number} len - How long the stalk is
 * @returns {Array<Object>}
 */
export function along(twig, line, len) {
  const twigs = []
  for (let i = 1; i * twig.step < len; i++) twigs.push(twigAt(twig, Ink.pointOn(line, i * twig.step), i, Math.min(1, (len - i * twig.step) / twig.grow)))
  return twigs
}

/**
 * Draws one of them.
 * @param {CanvasRenderingContext2D} ctx - The loader's canvas
 * @param {Object} twig - One of along's
 * @param {string} color - Its ink
 * @param {number} w - How wide
 */
export function onDraw(ctx, { at, x, y, forkX, forkY, tineX, tineY }, color, w) {
  Ink.line(ctx, at.x, at.y, x, y, color, w)
  Ink.line(ctx, forkX, forkY, tineX, tineY, color, w)
}
function twigAt(twig, at, i, grown) {
  const out = (twig.len + Math.sin(i * twig.wobbleFreq) * twig.wobble) * grown * (i % 2 ? -1 : 1)
  const x = at.x + at.nx * out - at.tx * twig.drop
  const y = at.y + at.ny * out - at.ty * twig.drop
  const back = Math.abs(out) * twig.forkBack
  return { at, x, y, forkX: at.x + (x - at.x) * twig.fork, forkY: at.y + (y - at.y) * twig.fork, tineX: x - at.tx * back, tineY: y - at.ty * back }
}
