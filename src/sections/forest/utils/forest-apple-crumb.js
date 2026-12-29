//
// What a forest animal has bitten off an apple: the piece in its mouth, drawn by whoever chews it, and the crumbs that drop from there,
// fall, lie for a while and fade. The runner birds (runner-birds.js) eat with them, and whoever eats as in forest-apple-meal.js.
//
const TAU = Math.PI * 2
const RAD_TO_DEG = 180 / Math.PI
const TINT_FULL = 255
//
// A crumb: its size (of the piece), how it flies off (px/s), falls and lies, seconds, the last `fade` of them going. No more than `most` at once.
//
const CRUMB = { size: { least: 0.22, range: 0.24 }, side: 34, up: { least: 8, range: 34 }, fall: 520, sec: { least: 1.6, range: 1.6 }, fade: 0.6, most: 40, over: 1 }

/**
 * Crumbs, none yet.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {{sprite: string, size: number}} cfg.piece - What a piece of the apple looks like, how wide it is (world px)
 * @param {(x: number) => number} cfg.groundAt - The ground's top at an X
 * @param {number} [cfg.deep=0] - How far (px) under that top some of them come to lie: the ground is seen a little from above
 * @param {Object} [cfg.tint] - Kaplay color over them (they lie in the dark)
 * @returns {Object} Crumbs inst
 */
export function create({ k, piece, groundAt, deep = 0, tint = k.rgb(TINT_FULL, TINT_FULL, TINT_FULL) }) {
  return { k, piece, groundAt, deep, tint, at: k.vec2(0, 0), crumbs: [] }
}

/**
 * A bite: 1 to `most` crumbs fly off.
 * @param {Object} inst - Crumbs inst
 * @param {number} x - World X of the mouth
 * @param {number} y - World Y of it
 * @param {number} vx - How fast the eater goes (px/s)
 * @param {number} most - Crumbs at the most
 */
export function spill(inst, x, y, vx, most) {
  const { crumbs } = inst
  const n = Math.min(CRUMB.most - crumbs.length, Math.ceil(Math.random() * most))
  for (let i = 0; i < n; i++) {
    crumbs.push({ x, y, vx: vx + (Math.random() - 0.5) * 2 * CRUMB.side, vy: -laterOf(CRUMB.up), size: laterOf(CRUMB.size), turn: Math.random() * TAU, deep: Math.random() * inst.deep, left: laterOf(CRUMB.sec) })
  }
}

/**
 * Lets them fall and fade.
 * @param {Object} inst - Crumbs inst
 * @param {number} dt - Seconds
 */
export function onUpdate(inst, dt) {
  const { crumbs } = inst
  if (!crumbs.length) return
  let kept = 0
  for (const crumb of crumbs) {
    drop(inst, crumb, dt)
    crumb.left > 0 && (crumbs[kept++] = crumb)
  }
  crumbs.length = kept
}

/**
 * Draws them.
 * @param {Object} inst - Crumbs inst
 */
export function onDraw(inst) {
  inst.crumbs.forEach(({ x, y, size, turn, left }) => drawPiece(inst, x, y, size, turn, Math.min(1, left / CRUMB.fade)))
}

/**
 * Draws a piece of the apple.
 * @param {Object} inst - Crumbs inst
 * @param {number} x - World X of its middle
 * @param {number} y - World Y of its middle
 * @param {number} size - Of a whole piece
 * @param {number} turn - Rad
 * @param {number} opacity - 0 … 1
 */
export function drawPiece({ k, piece, tint, at }, x, y, size, turn, opacity) {
  at.x = x
  at.y = y
  k.drawSprite({ sprite: piece.sprite, pos: at, width: piece.size * size, height: piece.size * size, anchor: 'center', angle: turn * RAD_TO_DEG, color: tint, opacity })
}
//
// One of them on, till it lies.
//
function drop(inst, crumb, dt) {
  crumb.left -= dt
  const floor = inst.groundAt(crumb.x) - CRUMB.over + crumb.deep
  if (crumb.vy === 0 && crumb.y >= floor) return
  crumb.vy += CRUMB.fall * dt
  crumb.x += crumb.vx * dt
  crumb.y += crumb.vy * dt
  crumb.turn += crumb.vx * dt / CRUMB.fall * TAU
  if (crumb.vy < 0 || crumb.y < floor) return
  crumb.y = floor
  crumb.vy = 0
}
function laterOf({ least, range }) {
  return least + Math.random() * range
}
