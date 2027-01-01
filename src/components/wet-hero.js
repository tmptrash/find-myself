import * as PolyBatch from '../utils/poly-batch.js'
import * as Hero from './hero.js'
//
// Water on the hero. A drop that falls on him bursts where it strikes him, and what does not fly off runs down him in beads, by
// fits and starts, and gathers on the leg it came to; a big one that bursts at his feet wets the legs in its reach at once.
// Standing with nothing else to do he looks at the wet leg and shakes it, as he shakes an ant off it (Hero.shakeLeg). The water holds on while
// the leg swings out and lets go as it is pulled back: each bead flies on the way, and as fast, as the foot was going then, a string of them a kick,
// falls in an arc, breaks on the ground into a few specks, and its wet spot dries.
// If he runs or jumps instead, they are left behind him one after another.
//
const PHASE = { WAIT: 0, SHAKE: 1 }
//
// A bead: its radius (px); RUN: how fast it goes down him (shares of his height a second), `stuck` of the time at a stand; it comes to rest so high.
//
const BEAD = { least: 1.2, range: 1.2 }
const RUN = { least: 0.8, range: 0.6, stuck: 0.35, pace: 9 }
const RESTS = { least: 0.02, range: 0.13 }
const LEG_SIDE = { least: 0.35, most: 0.95, rate: 5 }
const MOST = 14
//
// How many beads a small drop leaves on him, and a big one at his feet on each leg (up to `up` of his height).
//
const LEAVES = { drop: 5, burst: 6, up: 0.17 }
const DROP_REACH = 46
const FIND = { rows: 24, least: 0.01 }
//
// He looks at the leg for so long before he shakes it (s); the water not shaken off for DRIES s is gone.
//
const LOOKS = 0.45
const DRIES = { from: 9, sec: 3 }
//
// Off the leg: once the foot has gone THROW px/s or faster and slows down; so much of its pace goes with a bead, `stray` of it at random, `up`
// px/s more upwards; a kick takes about a third of them, the last one all. Running, one is lost every `gap` s.
//
const THROW = { from: 28, gain: 1.5, range: 0.9, up: 55, strayUp: 75, stray: 22, share: 0.45, lastFrom: 0.62 }
const LOSE = { gap: 0.07, keeps: 0.45, stray: 30 }
const SHAKE_SEC = 0.85
//
// In the air: px/s², what the air leaves of its pace after a second, how long it is drawn out by its pace (px per px/s).
//
const AIR = { gravity: 900, holds: 0.55, long: 0.012, longMost: 5, lives: 4 }
//
// On the ground: a bead breaks into `specks`, each so much of it, thrown so fast (px/s); its wet spot, `wide` of its radius each way, dries in `dries` s.
//
const HIT = { specks: 2, size: 0.5, out: 45, up: 70, least: 0.9, wide: 2.1, flat: 0.55, dries: 1.6 }
const GLINT = { off: 0.3, size: 0.38, least: 1.2 }

/**
 * Creates it, dry.
 * @param {Object} cfg
 * @param {Object} cfg.k - Kaplay inst
 * @param {(x: number, y: number) => number|null} cfg.groundAt - The Y of what lies under a place (null: nothing)
 * @returns {Object} Wet hero inst
 */
export function create({ k, groundAt }) {
  return {
    k, groundAt,
    beads: [],
    flying: [],
    spots: [],
    shape: Hero.newShape(),
    at: { x: 0, y: 0 },
    look: { x: 0, y: 0 },
    foot: { leg: -1, x: 0, y: 0, pace: 0, vx: 0, vy: 0, isGoing: false },
    phase: PHASE.WAIT,
    leg: 0,
    t: 0,
    lost: 0,
    batch: PolyBatch.create()
  }
}

/**
 * Where a small drop falling from one height to another strikes him: if it does, he is wet there.
 * @param {Object} inst - Wet hero inst
 * @param {Object|null} hero - Hero inst (null: he is not there)
 * @param {number} x - World X of the drop
 * @param {number} from - World Y it was at
 * @param {number} to - World Y it has come to
 * @param {{drop: Object, shine: Object}} colors - The drop's (Kaplay colours)
 * @returns {number|null} The world Y it struck him at (null: it has not)
 */
export function strike(inst, hero, x, from, to, colors) {
  const pos = hero?.character?.pos
  if (!pos || Math.abs(pos.x - x) > DROP_REACH || to < pos.y - DROP_REACH * 2 || from > pos.y + DROP_REACH * 2) return null
  const { shape } = inst
  Hero.shapeNow(hero, shape)
  const found = placeAt(inst, x)
  if (!found || found.y < from || found.y > to) return null
  for (let i = 0; i < LEAVES.drop; i++) addBead(inst, found.up, found.side * shape.facing, colors)
  return found.y
}

/**
 * A big drop has burst on the ground: his legs in its reach are wet.
 * @param {Object} inst - Wet hero inst
 * @param {Object|null} hero - Hero inst (null: he is not there)
 * @param {number} x - World X of its middle
 * @param {number} y - World Y of the ground there
 * @param {number} reach - How far it splashes either way (px)
 * @param {{drop: Object, shine: Object}} colors - The water's (Kaplay colours)
 */
export function splash(inst, hero, x, y, reach, colors) {
  if (!hero?.character?.pos) return
  const { shape, at } = inst
  Hero.shapeNow(hero, shape)
  ;[-1, 1].forEach(side => {
    Hero.spotOnShape(shape, 0, side, at)
    if (Math.abs(at.x - x) > reach || Math.abs(at.y - y) > reach) return
    for (let i = 0; i < LEAVES.burst; i++) addBead(inst, Math.random() * LEAVES.up, side * shape.facing * (LEG_SIDE.least + Math.random() * (LEG_SIDE.most - LEG_SIDE.least)), colors)
  })
}

/**
 * Runs the water on.
 * @param {Object} inst - Wet hero inst
 * @param {Object|null} hero - Hero inst (null: he is not there, or is under water: dry again)
 * @param {number} dt - Frame delta
 */
export function onUpdate(inst, hero, dt) {
  flyOn(inst, dt)
  dry(inst, dt)
  if (!hero) inst.beads.length = 0
  if (!inst.beads.length) {
    inst.phase = PHASE.WAIT
    inst.t = 0
    return
  }
  Hero.shapeNow(hero, inst.shape)
  inst.beads.forEach(bead => runDown(inst, bead, dt))
  inst.beads = inst.beads.filter(bead => bead.age < DRIES.from + DRIES.sec)
  if (inst.phase === PHASE.SHAKE) shake(inst, hero, dt)
  else if (Hero.standsStill(hero)) waitToShake(inst, hero, dt)
  else lose(inst, hero, dt)
}

/**
 * What he looks at: the wet leg, once the water has run down to it.
 * @param {Object|null} inst - Wet hero inst
 * @returns {{x: number, y: number}|null} World position
 */
export function lookAt(inst) {
  return inst?.beads.length && inst.t > 0 ? inst.look : null
}

/**
 * Draws the beads on him, those in the air and the wet spots on the ground.
 * @param {Object} inst - Wet hero inst
 */
export function onDraw(inst) {
  const { k, batch, spots, beads, flying } = inst
  if (!spots.length && !beads.length && !flying.length) return
  spots.forEach(spot => drawSpot(k, spot))
  beads.forEach(({ x, y, r, age, colors }) => addDrop(batch, x, y, r * Math.min(1, (DRIES.from + DRIES.sec - age) / DRIES.sec), 0, 0, colors))
  flying.forEach(({ x, y, r, vx, vy, colors }) => addDrop(batch, x, y, r, vx, vy, colors))
  PolyBatch.flush(batch, k)
}
//
// The topmost place of him over an X: on his body, else on the leg that sticks out from under it.
//
function placeAt({ shape, at }, x) {
  for (let i = FIND.rows; i >= 0; i--) {
    const up = i / FIND.rows
    const isLeg = Hero.isLegHigh(up)
    const found = isLeg ? sideAt(shape, at, up, -1, -FIND.least, x) ?? sideAt(shape, at, up, FIND.least, 1, x) : sideAt(shape, at, up, -1, 1, x)
    if (found !== null) return { up, side: found, y: at.y }
  }
  return null
}
function sideAt(shape, at, up, from, to, x) {
  const x1 = Hero.spotOnShape(shape, up, from, at).x
  const x2 = Hero.spotOnShape(shape, up, to, at).x
  return x < x1 || x > x2 || x1 >= x2 ? null : from + (to - from) * (x - x1) / (x2 - x1)
}
function addBead({ beads }, up, side, colors) {
  beads.length >= MOST && beads.shift()
  beads.push({
    up, side, colors,
    x: 0,
    y: 0,
    r: BEAD.least + Math.random() * BEAD.range,
    pace: RUN.least + Math.random() * RUN.range,
    rests: RESTS.least + Math.random() * RESTS.range,
    sticks: Math.random() * Math.PI * 2,
    leg: LEG_SIDE.least + Math.random() * (LEG_SIDE.most - LEG_SIDE.least),
    age: 0
  })
}
//
// Down his side, held up now and then, on to the leg under it.
//
function runDown({ shape, at }, bead, dt) {
  bead.age += dt
  bead.sticks += RUN.pace * dt
  if (bead.up > bead.rests) {
    Math.sin(bead.sticks) > RUN.stuck * 2 - 1 && (bead.up = Math.max(bead.rests, bead.up - bead.pace * dt))
    bead.side += (Math.sign(bead.side || 1) * bead.leg - bead.side) * Math.min(1, LEG_SIDE.rate * dt)
  }
  Hero.spotOnShape(shape, bead.up, bead.side * shape.facing, at)
  bead.x = at.x
  bead.y = at.y
}
//
// Which of his legs (HeroLegs) a bead is on or over.
//
function legOf({ side }) {
  return side < 0 ? 0 : 1
}
function isOnLeg({ up, rests }) {
  return up <= rests
}
//
// He stands: once the water has come down to a leg he looks at it, then shakes it, as soon as he is free to.
//
function waitToShake(inst, hero, dt) {
  const { beads, look } = inst
  const first = beads.find(isOnLeg)
  if (!first) return
  inst.leg = legOf(first)
  look.x = first.x
  look.y = first.y
  inst.t += dt
  Hero.stayAtEase(hero)
  if (inst.t < LOOKS) return
  if (!Hero.shakeLeg(hero, inst.leg)) return
  inst.phase = PHASE.SHAKE
  inst.t = 0
  inst.foot.leg = -1
}
//
// The leg kicks: how fast its foot goes is told by where its water is from one frame to the next.
//
function shake(inst, hero, dt) {
  const { foot, look, shape, at, leg } = inst
  inst.t += dt
  Hero.spotOnShape(shape, 0, (leg ? 1 : -1) * shape.facing, at)
  look.x = at.x
  look.y = at.y
  const isFirst = foot.leg !== leg || dt <= 0
  const vx = isFirst ? 0 : (at.x - foot.x) / dt
  const vy = isFirst ? 0 : (at.y - foot.y) / dt
  const pace = Math.hypot(vx, vy)
  const out = Math.sign(at.x - shape.x) || 1
  if (pace < foot.pace && foot.isGoing && foot.pace > THROW.from && foot.vx * out > 0) {
    throwOff(inst, foot.vx, foot.vy, inst.t > SHAKE_SEC * THROW.lastFrom ? 1 : THROW.share)
    foot.isGoing = false
  } else if (pace > foot.pace) foot.isGoing = true
  Object.assign(foot, { leg, x: at.x, y: at.y, vx, vy, pace })
  if (inst.t < SHAKE_SEC && Hero.isShaking(hero)) return
  inst.phase = PHASE.WAIT
  inst.t = 0
}
function throwOff(inst, vx, vy, share) {
  inst.beads = inst.beads.filter(bead => {
    if (legOf(bead) !== inst.leg || !isOnLeg(bead) || Math.random() > share) return true
    const gain = THROW.gain + Math.random() * THROW.range
    letFly(inst, bead, vx * gain + stray(THROW.stray), vy * gain - THROW.up - Math.random() * THROW.strayUp)
    return false
  })
}
//
// On the move he leaves them behind: each goes on a little with what it has of his pace.
//
function lose(inst, { character }, dt) {
  inst.t = 0
  inst.lost += dt
  if (inst.lost < LOSE.gap) return
  inst.lost = 0
  const bead = inst.beads.shift()
  letFly(inst, bead, (character.vel?.x ?? 0) * LOSE.keeps + stray(LOSE.stray), (character.vel?.y ?? 0) * LOSE.keeps - Math.random() * LOSE.stray)
}
function letFly({ flying }, { x, y, r, colors }, vx, vy) {
  flying.push({ x, y, r, colors, vx, vy, left: AIR.lives, isSpeck: false })
}
function flyOn(inst, dt) {
  const { flying, groundAt } = inst
  const held = AIR.holds ** dt
  let kept = 0
  const count = flying.length
  for (let i = 0; i < count; i++) {
    const one = flying[i]
    one.left -= dt
    one.vx *= held
    one.vy += AIR.gravity * dt
    one.x += one.vx * dt
    one.y += one.vy * dt
    const ground = one.vy > 0 ? groundAt(one.x, one.y) : null
    if (ground !== null && one.y >= ground) breakUp(inst, one, ground)
    else if (one.left > 0) flying[kept++] = one
  }
  for (let i = count; i < flying.length; i++) flying[kept++] = flying[i]
  flying.length = kept
}
function breakUp({ flying, spots }, one, ground) {
  spots.push({ x: one.x, y: ground, r: one.r, color: one.colors.drop, left: HIT.dries })
  if (one.isSpeck || one.r < HIT.least) return
  for (let i = 0; i < HIT.specks; i++) {
    flying.push({ x: one.x, y: ground, r: one.r * HIT.size, colors: one.colors, vx: one.vx * HIT.size + stray(HIT.out), vy: -Math.random() * HIT.up, left: AIR.lives, isSpeck: true })
  }
}
function dry({ spots }, dt) {
  let kept = 0
  for (const spot of spots) {
    spot.left -= dt
    if (spot.left > 0) spots[kept++] = spot
  }
  spots.length = kept
}
function drawSpot(k, { x, y, r, color, left }) {
  k.drawEllipse({ pos: k.vec2(x, y), radiusX: r * HIT.wide, radiusY: r * HIT.flat, color, opacity: left / HIT.dries })
}
//
// A bead, drawn out back along its way by its pace: a round with a point behind it, and a glint on a big one.
//
function addDrop(batch, x, y, r, vx, vy, { drop, shine }) {
  const pace = Math.hypot(vx, vy)
  const long = Math.min(AIR.longMost, pace * AIR.long)
  PolyBatch.addDisc(batch, x, y, r, drop)
  if (long > r) {
    const ux = vx / pace
    const uy = vy / pace
    PolyBatch.addTriangle(batch, x - uy * r, y + ux * r, x + uy * r, y - ux * r, x - ux * (r + long), y - uy * (r + long), drop)
  }
  r > GLINT.least && PolyBatch.addDisc(batch, x - r * GLINT.off, y - r * GLINT.off, r * GLINT.size, shine)
}
function stray(most) {
  return (Math.random() * 2 - 1) * most
}
