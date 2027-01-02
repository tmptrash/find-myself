import * as BurstLeaf from '../utils/forest-burst-leaf.js'
//
// Now and then a leaf comes off one of the trees in sight and falls into the grass. It falls as a thin plate does in the air: the air
// holds it hard across its blade and hardly at all along it, and turns it broadside to the way it goes. All of its glides to and
// fro, stalls and swoops, and a tumble over and over of one the air steadies little, come of that alone.
//
// AIR: `across`, `along`: the hold of the air on the blade each way (1/px), `turn`: how hard it turns it broadside (1/px²); `calm`: how it
// stills its turning, small for a leaf that tumbles (`tumbles` of them), large for one that swings; GRAVITY in px/s².
// WIND: a slow breeze (px/s), the same over the whole wood, with an eddy of each leaf's own, in rad/s² on its turning.
//
const AIR = { across: 0.09, along: 0.006, turn: 0.004, still: 40 }
const CALM = { swings: { least: 0.028, range: 0.02 }, tumbles: { least: 0.012, range: 0.008 } }
const TUMBLES = 0.22
const GRAVITY = 430
const WIND = { px: 15, paces: [0.37, 0.83], eddy: 1.6, pace: 2.3 }
const STEP_MOST = 1 / 120
const FRAME_MOST = 0.1
const WAIT = { least: 4, range: 8 }
const FIRST = { least: 2, range: 4 }
const MOST = 12
//
// As big as on the tree, give or take this share.
//
const SIZE = { least: 0.92, range: 0.16 }
//
// Off the tree: so far aside of a place on its boughs (px), coming in sight in `shows` s, lying over by up to `tilt`.
//
const OFF = { aside: 22, up: 16, shows: 0.3, tilt: 1.1 }
//
// The face seen from the side: it rolls round its length as it goes (rad/s); down, it lies nearly flat.
//
const FACE = { least: 0.28, range: 0.6, pace: { least: 1.3, range: 1.6 }, lying: 0.42 }
//
// Down: it settles along the ground (`rate` a second), lies, and sinks between the blades (px) as it goes out of sight.
//
const DOWN = { rate: 9, lies: { least: 2, range: 2.5 }, sinks: 7, goes: 3.5, slope: 6, slides: 0.02 }
const SHOWN_PAD = 20
const TAU = Math.PI * 2
const QUARTER = 90
const TO_DEG = 180 / Math.PI

/**
 * Creates the falling leaves, none yet.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {Array<{spots: Array<{x: number, y: number, isShown: Function}>, kinds: Array<string>}>} cfg.trees - Places on each tree's boughs and which leaves it has (BurstLeaf.KIND), the commoner the oftener named
 * @param {(x: number) => number} cfg.groundAt - What they come down on: the ground's or the water's Y at an X
 * @returns {Object} Falling leaves inst
 */
export function create({ k, trees, groundAt }) {
  return { k, groundAt, trees: trees.filter(tree => tree.spots.length), list: [], wait: pick(FIRST), time: Math.random() * TAU, pos: k.vec2(0, 0) }
}

/**
 * Lets one go now and then, and lets them all fall, lie and go.
 * @param {Object} inst - Falling leaves inst
 * @param {{x1: number, x2: number}} view - The world X span that shows
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, view, dt) {
  const { list } = inst
  inst.time += dt
  inst.wait -= dt
  inst.wait <= 0 && letGo(inst, view)
  const wind = WIND.px * (Math.sin(inst.time * WIND.paces[0]) + Math.sin(inst.time * WIND.paces[1])) / 2
  let kept = 0
  for (const leaf of list) {
    leaf.isDown ? lie(inst, leaf, dt) : fall(inst, leaf, wind, Math.min(FRAME_MOST, dt))
    if (leaf.goes < DOWN.goes) list[kept++] = leaf
  }
  list.length = kept
}

/**
 * Draws them.
 * @param {Object} inst - Falling leaves inst
 * @param {{x1: number, x2: number}} view - The world X span that shows
 */
export function onDraw(inst, view) {
  const { k, list, pos } = inst
  for (const { x, y, angle, size, face, look, age, goes } of list) {
    if (x < view.x1 - SHOWN_PAD || x > view.x2 + SHOWN_PAD) continue
    const gone = goes / DOWN.goes
    pos.x = x
    pos.y = y + DOWN.sinks * gone * gone
    k.drawSprite({
      sprite: look.name,
      quad: look.quad,
      pos,
      anchor: 'center',
      angle: angle * TO_DEG + QUARTER,
      width: look.long * look.wide * size * face,
      height: look.long * size,
      opacity: Math.min(1, age / OFF.shows) * (1 - gone)
    })
  }
}
//
// A tree in sight by lot, then a place on it: a tree with many boughs sheds no more than another.
//
function letGo(inst, view) {
  const { k, trees, list } = inst
  inst.wait = pick(WAIT)
  const seen = trees.filter(({ spots }) => spots.some(spot => isSeen(spot, view)))
  if (!seen.length || list.length >= MOST) return
  const { spots, kinds } = anyOf(seen)
  const look = BurstLeaf.pickOf(k, anyOf(kinds))
  if (!look) return
  const { x, y } = anyOf(spots.filter(spot => isSeen(spot, view)))
  list.push({
    x: x + aside(OFF.aside),
    y: y - Math.random() * OFF.up,
    vx: 0,
    vy: 0,
    angle: aside(OFF.tilt),
    turning: 0,
    calm: pick(Math.random() < TUMBLES ? CALM.tumbles : CALM.swings),
    eddy: Math.random() * TAU,
    roll: Math.random() * TAU,
    rolls: pick(FACE.pace),
    face: FACE.least,
    size: pick(SIZE),
    look,
    age: 0,
    isDown: false,
    lies: pick(DOWN.lies),
    goes: 0
  })
}
function isSeen({ x, isShown }, view) {
  return x > view.x1 && x < view.x2 && (!isShown || isShown())
}
function anyOf(list) {
  return list[Math.floor(Math.random() * list.length)]
}
function aside(most) {
  return (Math.random() * 2 - 1) * most
}
//
// In steps short enough for the air's hold to stay steady at any frame rate.
//
function fall({ groundAt }, leaf, wind, dt) {
  const steps = Math.ceil(dt / STEP_MOST)
  for (let i = 0; i < steps; i++) glide(leaf, wind, dt / steps)
  leaf.age += dt
  leaf.roll += leaf.rolls * dt
  leaf.face = FACE.least + FACE.range * Math.abs(Math.sin(leaf.roll))
  leaf.isDown = leaf.y >= groundAt(leaf.x)
}
function glide(leaf, wind, dt) {
  const cos = Math.cos(leaf.angle)
  const sin = Math.sin(leaf.angle)
  const vx = leaf.vx - wind
  const pace = Math.hypot(vx, leaf.vy)
  const along = vx * cos + leaf.vy * sin
  const across = leaf.vy * cos - vx * sin
  const heldAlong = -AIR.along * pace * along
  const heldAcross = -AIR.across * pace * across
  leaf.vx += (heldAlong * cos - heldAcross * sin) * dt
  leaf.vy += (GRAVITY + heldAlong * sin + heldAcross * cos) * dt
  leaf.eddy += WIND.pace * dt
  leaf.turning += (WIND.eddy * Math.sin(leaf.eddy) - AIR.turn * along * across - leaf.calm * leaf.turning * (AIR.still + pace)) * dt
  leaf.angle += leaf.turning * dt
  leaf.x += leaf.vx * dt
  leaf.y += leaf.vy * dt
}
//
// It slides on a little the way it came and lies down along the ground by the shorter turn (on the water it rocks with it).
//
function lie({ groundAt }, leaf, dt) {
  const ease = Math.min(1, DOWN.rate * dt)
  leaf.vx *= DOWN.slides ** dt
  leaf.x += leaf.vx * dt
  leaf.y = groundAt(leaf.x)
  const slope = Math.atan2(groundAt(leaf.x + DOWN.slope) - groundAt(leaf.x - DOWN.slope), DOWN.slope * 2)
  const off = slope - leaf.angle
  leaf.angle += (off - Math.round(off / Math.PI) * Math.PI) * ease
  leaf.face += (FACE.lying - leaf.face) * ease
  leaf.lies -= dt
  if (leaf.lies < 0) leaf.goes += dt
}
function pick({ least, range }) {
  return least + Math.random() * range
}
