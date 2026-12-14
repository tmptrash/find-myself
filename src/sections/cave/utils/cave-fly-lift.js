import * as Fly from '../components/cave-fly.js'
//
// The flies lifting the hero (all of them sat on him: cave-level.js) and
// flying him where he steers them. They lift him off first, RISE px up
// over RISE_TIME s (eased: slow to leave the ground); from then on the
// arrows steer them (steer: `want` -1 … 1 across and down) — across at up
// to SPEED px/s, up and down at up to CLIMB px/s, each eased toward it at
// EASE a second (they are many small wings: no jolt); let be, they sink
// slowly (SINK px/s: on a touch screen, with no down button, the jump
// button holds them up). They never carry him through soil: a move that
// would take his body into it (`blocked`) is not made that way, the speed
// that way lost — and one down that his feet alone would take into it
// (`underFeet`: onto the ground, not into a ledge's side by him) sets him
// down there (steer: `landed`). His middle goes by whole px: he is drawn on whole px
// (hero.js rounds his place every frame), and the flies, that stay where
// they sat on him (Fly.carry: by this same point), must go exactly as he
// does — at fractions of a px they slid to and fro over him. They let go
// of him at the level's word (release): set down on the ground they stay
// on him — he shakes them off with a jump —, his mud worn off in the air
// they drop him.
//
const RISE = 24
const RISE_TIME = 0.6
const SPEED = 170
const CLIMB = 120
const SINK = 12
const EASE = 5

/**
 * The lift, idle.
 * @returns {Object} Lift inst
 */
export function create() {
  return { on: false, t: 0, x: 0, y: 0, fromY: 0, vx: 0, vy: 0, anchor: { x: 0, y: 0 }, flies: [] }
}

/**
 * The flies on the hero lift him off (see RISE).
 * @param {Object} inst - Lift inst
 * @param {number} x - World X of his middle
 * @param {number} y - World Y of his middle
 * @param {Array<Object>} flies - The flies on him
 */
export function start(inst, x, y, flies) {
  inst.on = true
  inst.t = 0
  inst.x = x
  inst.y = y
  inst.fromY = y
  inst.vx = 0
  inst.vy = 0
  inst.anchor.x = Math.round(x)
  inst.anchor.y = Math.round(y)
  inst.flies = flies
  flies.forEach(fly => Fly.carry(fly, inst.anchor))
}

/**
 * On by a frame: lifting him off, then where he steers them (see the
 * header) — never into soil.
 * @param {Object} inst - Lift inst
 * @param {number} dt - Frame time (s)
 * @param {{x: number, y: number}} want - Where he steers: -1 … 1 across (right +) and down (+)
 * @param {(x: number, y: number) => boolean} blocked - Whether his body with its middle there would lie in soil
 * @param {(x: number, y: number) => boolean} underFeet - Whether his feet with his middle there would stand in soil
 * @returns {{landed: boolean}} landed: a move down met the ground under his feet
 */
export function steer(inst, dt, want, blocked, underFeet) {
  const result = { landed: false }
  if (!inst.on) return result
  inst.t += dt
  if (inst.t < RISE_TIME) {
    const u = inst.t / RISE_TIME
    const y = inst.fromY - RISE * u * u * (3 - 2 * u)
    blocked(inst.x, y) || (inst.y = y)
    return place(inst, result)
  }
  const ease = Math.min(1, EASE * dt)
  inst.vx += (want.x * SPEED - inst.vx) * ease
  inst.vy += ((want.y !== 0 ? want.y * CLIMB : SINK) - inst.vy) * ease
  const x = inst.x + inst.vx * dt
  if (blocked(x, inst.y)) inst.vx = 0
  else inst.x = x
  const y = inst.y + inst.vy * dt
  if (!blocked(inst.x, y)) inst.y = y
  else {
    result.landed = inst.vy > 0 && underFeet(inst.x, y)
    inst.vy = 0
  }
  return place(inst, result)
}

/**
 * The flies let go of him (set down, or his mud worn off: see the
 * header).
 * @param {Object} inst - Lift inst
 */
export function release(inst) {
  inst.on = false
  inst.flies = []
}

/**
 * Whether it carries him now.
 * @param {Object} inst - Lift inst
 * @returns {boolean}
 */
export function isOn(inst) {
  return inst.on
}

/**
 * Where his middle is now (whole px): the point the flies on him go by.
 * @param {Object} inst - Lift inst
 * @returns {{x: number, y: number}}
 */
export function anchorOf(inst) {
  return inst.anchor
}

/**
 * The flies carrying him (cave-fly.js: each by the anchor).
 * @param {Object} inst - Lift inst
 * @returns {Array<Object>}
 */
export function fliesOf(inst) {
  return inst.flies
}
//
// His middle laid on whole px (the anchor the flies go by).
//
function place(inst, result) {
  inst.anchor.x = Math.round(inst.x)
  inst.anchor.y = Math.round(inst.y)
  return result
}
